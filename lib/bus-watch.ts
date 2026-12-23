import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import BusRoute from "@/lib/models/BusRoute";
import BusWatch from "@/lib/models/BusWatch";
import { listBusesForApp, toRouteView, type RouteDoc } from "@/lib/bus";
import {
  approachEta,
  approachText,
  routeGeometry,
  routeProgress,
  watchStopIndex,
  type BusWatchView,
  type RouteProgress,
  type RouteView,
  type WatchDir,
} from "@/lib/bus-route-shared";
import { pushToDevices } from "@/lib/push";

// «Автобус ойртлоо»: GPS төхөөрөмжөөс шинэ байршил ирэх бүрд (app/api/bus/[token]) тэр автобусны чиглэлүүдээр буудлаа
// сонгосон хүмүүсийг шалгаж, автобус буудалд нь lead минутын зайд ирэхэд утсанд нь нэг удаа мэдэгдэнэ.

// Мэдэгдсэний дараа дахин мэдэгдэхэд бэлэн болох хамгийн богино хугацаа (буудал дээр GPS хэлбэлзэхэд давтахгүй) —
// BUS_WATCH_REARM_MS-ээр өөрчилж болно (туршилтад)
const REARM_MS = Number(process.env.BUS_WATCH_REARM_MS) || 10 * 60_000;
// Үүнээс хойш ямар ч нөхцөлд дахин бэлэн
const REARM_ALWAYS_MS = 3 * 3600_000;
// Хэн ч хүлээгээгүй хуучин мэдэгдэл хэрэггүй — утас сүлжээгүй бол 5 минут л хүлээнэ
const PUSH_TTL_S = 5 * 60;

type WatchDoc = {
  _id: unknown;
  userId: string;
  route: unknown;
  stop: string;
  index: number;
  lead: number;
  dir: WatchDir;
  armed: boolean;
  notifiedAt: Date | null;
  notifiedReverse: boolean;
};

/** Хүний сонгосон буудлууд — зөвхөн аппад харагдаж буй (идэвхтэй) чиглэлүүдийнх */
export async function listWatches(userId: string, routes: RouteView[]): Promise<BusWatchView[]> {
  await connectToDatabase();
  const docs = await BusWatch.find({ userId }).lean<WatchDoc[]>();
  return docs.flatMap((w) => {
    const route = routes.find((r) => r.id === String(w.route));
    if (!route) return [];
    return [{ route: route.id, stop: watchStopIndex(route, w.stop, w.index), stopName: w.stop, lead: w.lead, dir: w.dir, notifiedAt: w.notifiedAt?.toISOString() ?? null }];
  });
}

/** Мэдэгдсэний дараа: автобус буудлыг өнгөрсөн, эсрэг зүгт эргэсэн эсвэл чиглэлээс гарсан бол дахин бэлэн */
function rearm(p: RouteProgress, stop: number, w: WatchDoc, now: number) {
  const since = now - (w.notifiedAt?.getTime() ?? 0);
  if (since >= REARM_ALWAYS_MS) return true;
  if (since < REARM_MS) return false;
  return !p.onRoute || p.reverse !== w.notifiedReverse || p.passed[stop];
}

/** Автобусны шинэ байршлаар буудал руу нь ойртсон хүмүүст мэдэгдэнэ. Илгээсэн мэдэгдлийн тоо. */
export async function notifyApproach(busId: unknown, now = Date.now()): Promise<number> {
  await connectToDatabase();
  const routes = await BusRoute.find({ bus: busId, active: true }).lean<RouteDoc[]>();
  if (!routes.length) return 0;
  const watches = await BusWatch.find({ route: { $in: routes.map((r) => r._id) } }).lean<WatchDoc[]>();
  if (!watches.length) return 0;
  const [bus] = await listBusesForApp(busId);
  if (!bus?.last) return 0;

  let sent = 0;
  for (const doc of routes) {
    const route = toRouteView(doc, new Set([bus.id]));
    const progress = routeProgress(route, routeGeometry(route), bus, now);
    for (const w of watches) {
      if (String(w.route) !== route.id) continue;
      const stop = watchStopIndex(route, w.stop, w.index);
      if (stop === null) continue;
      if (!w.armed) {
        if (!rearm(progress, stop, w, now)) continue;
        await BusWatch.updateOne({ _id: w._id, armed: false }, { $set: { armed: true } });
      }
      const eta = approachEta(route, bus, progress, stop, w.lead, w.dir);
      if (eta === null) continue;
      // Эхлээд «мэдэгдсэн» гэж тэмдэглэнэ — зэрэг ирсэн GPS цэгүүдээр давхардахгүй
      const { modifiedCount } = await BusWatch.updateOne(
        { _id: w._id, armed: true },
        { $set: { armed: false, notifiedAt: new Date(now), notifiedReverse: progress.reverse } }
      );
      if (!modifiedCount) continue;
      await pushToDevices(
        {
          title: "🚌 Автобус ойртлоо",
          body: approachText(route, route.stops[stop].name, eta),
          url: `/app?route=${route.id}`,
          tag: `bus-${route.id}`,
          kind: "bus",
        },
        [w.userId],
        undefined,
        // Компьютер дээр автобус ойртлоо гэх нь утгагүй — зөвхөн утас руу
        { ttl: PUSH_TTL_S, desktop: false }
      );
      sent++;
    }
  }
  return sent;
}
