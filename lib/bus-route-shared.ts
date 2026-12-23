// Автобусны чиглэл (буудлууд, зам, хуваарь) — сервер, утасны апп, хүний нөөцийн хэсэг хамтдаа ашиглана.
// Автобус чиглэлийн аль хэсэгт явааг, дараагийн буудал хүртэл хэдэн минут болохыг утсан дээр тооцно.
import { BUS_STATUS_LABEL, agoLabel, busStatus, type BusStatus, type BusView } from "@/lib/bus-shared";

export const ROUTE_LIMITS = { code: 6, name: 60, note: 300, stop: 60, stops: 60, path: 600, times: 24, routes: 30 } as const;

// Чиглэлийн өнгө — газрын зураг дээрх шугам, дугаарын тэмдэг
export const ROUTE_COLORS = [
  { value: "#22c55e", label: "Ногоон" },
  { value: "#3b82f6", label: "Цэнхэр" },
  { value: "#f59e0b", label: "Шар" },
  { value: "#ef4444", label: "Улаан" },
  { value: "#a855f7", label: "Ягаан" },
  { value: "#06b6d4", label: "Цайвар цэнхэр" },
] as const;

export type LatLon = [number, number];
export type RouteStop = { name: string; lat: number; lon: number };

/** /api/app/bus-ийн routes */
export type RouteView = {
  id: string;
  // Чиглэлийн дугаар (тэмдэг дээр), жишээ нь «1»
  code: string;
  name: string;
  color: string;
  note: string;
  // Явах дарааллаар (эхний буудлаас эцсийн буудал хүртэл)
  stops: RouteStop[];
  // Зам дагуух шугам — хоосон бол буудлуудыг шулуунаар холбоно
  path: LatLon[];
  // Эхний буудлаас явах цаг, эцсийн буудлаас буцах цаг ("07:30", Улаанбаатарын цагаар)
  times: string[];
  returnTimes: string[];
  // Энэ чиглэлээр явдаг автобус (идэвхгүй бол null)
  busId: string | null;
};

const EARTH_M = 6371000;
const RAD = Math.PI / 180;

/** Хоёр цэгийн зай, метр (хот, аймгийн хэмжээнд хангалттай нарийн) */
export function distanceM(a: LatLon, b: LatLon): number {
  const x = (b[1] - a[1]) * RAD * Math.cos(((a[0] + b[0]) / 2) * RAD);
  const y = (b[0] - a[0]) * RAD;
  return Math.hypot(x, y) * EARTH_M;
}

/** Газрын зураг дээр зурах шугам */
export function routeLine(route: Pick<RouteView, "stops" | "path">): LatLon[] {
  return route.path.length >= 2 ? route.path : route.stops.map((s) => [s.lat, s.lon] as LatLon);
}

type Measured = { pts: LatLon[]; cum: number[] };

function measure(pts: LatLon[]): Measured {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + distanceM(pts[i - 1], pts[i]));
  return { pts, cum };
}

/** Цэгийг шугам дээр буулгана: шугамын эхнээс хэдэн метрт, шугамаас хэр хол. minAlong — үүнээс өмнөх хэсгийг үл тооно */
function project(line: Measured, p: LatLon, minAlong = 0): { along: number; offset: number } {
  let best = { along: minAlong, offset: Infinity };
  for (let i = 1; i < line.pts.length; i++) {
    if (line.cum[i] < minAlong) continue;
    const a = line.pts[i - 1];
    const b = line.pts[i];
    // a цэгээс хэмжсэн хавтгай координат, метр
    const k = Math.cos(a[0] * RAD) * RAD * EARTH_M;
    const bx = (b[1] - a[1]) * k;
    const by = (b[0] - a[0]) * RAD * EARTH_M;
    const px = (p[1] - a[1]) * k;
    const py = (p[0] - a[0]) * RAD * EARTH_M;
    const len2 = bx * bx + by * by;
    const t = len2 ? Math.max(0, Math.min(1, (px * bx + py * by) / len2)) : 0;
    const offset = Math.hypot(px - t * bx, py - t * by);
    if (offset < best.offset) best = { along: Math.max(minAlong, line.cum[i - 1] + t * (line.cum[i] - line.cum[i - 1])), offset };
  }
  return best;
}

export type RouteGeometry = { line: Measured; stopAlong: number[] };

/** Шугам, буудал бүр шугамын эхнээс хэдэн метрт байгаа (дарааллаараа — тойрог замд ч зөв) */
export function routeGeometry(route: Pick<RouteView, "stops" | "path">): RouteGeometry {
  const line = measure(routeLine(route));
  if (route.path.length < 2) return { line, stopAlong: line.cum };
  const stopAlong: number[] = [];
  let prev = 0;
  for (const s of route.stops) {
    prev = project(line, [s.lat, s.lon], prev).along;
    stopAlong.push(prev);
  }
  return { line, stopAlong };
}

/** Улаанбаатарын цагаар өдрийн хэд дэх минут */
export function ubMinutes(now: number): number {
  const d = new Date(now + 8 * 3600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

type Trip = { time: string; reverse: boolean };

function trips(route: Pick<RouteView, "times" | "returnTimes">): Trip[] {
  return [
    ...route.times.map((time) => ({ time, reverse: false })),
    ...route.returnTimes.map((time) => ({ time, reverse: true })),
  ].sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

/** Дараагийн хөдлөх цаг — өнөөдөр үлдээгүй бол маргаашийн эхнийх */
export function nextDeparture(route: Pick<RouteView, "times" | "returnTimes">, now: number): (Trip & { tomorrow: boolean }) | null {
  const all = trips(route);
  if (!all.length) return null;
  const m = ubMinutes(now);
  const next = all.find((t) => toMinutes(t.time) >= m);
  return next ? { ...next, tomorrow: false } : { ...all[0], tomorrow: true };
}

/** Сүүлийн 3 цагийн дотор хөдөлсөн аялал — автобус аль зүг рүү явахыг таана */
function currentTrip(route: Pick<RouteView, "times" | "returnTimes">, now: number): Trip | null {
  const m = ubMinutes(now);
  let best: Trip | null = null;
  let bestAgo = Infinity;
  for (const t of trips(route)) {
    const ago = (m - toMinutes(t.time) + 1440) % 1440;
    if (ago <= 180 && ago < bestAgo) {
      best = t;
      bestAgo = ago;
    }
  }
  return best;
}

// Автобус шугамаас үүнээс хол бол энэ чиглэлээр явахгүй байна
export const ROUTE_NEAR_M = 250;
// Буудлаас үүнээс ойр бол «буудал дээр»
const AT_STOP_M = 60;
// Хөдөлж буй чигийг тогтооход сүүлийн замаас ядаж ийм зай явсан байх
const DIRECTION_M = 80;
// Дундаж хурд мэдэгдэхгүй үед (хотын замд, гэрлэн дохио, буудлын зогсолттой)
const DEFAULT_KMH = 20;

export type RouteProgress = {
  status: BusStatus;
  // Автобус чиглэлийн шугам дээр байна (холбогдсон эсэхээс үл хамааран сүүлийн байршлаар)
  onRoute: boolean;
  // Буцах зүгт (эцсийн буудлаас эхний буудал руу) явж байна — хуваарь эсвэл автобусны хөдөлгөөнөөр
  reverse: boolean;
  // Зогсож буй буудал (stops-ийн индекс)
  atStop: number | null;
  // Дараагийн буудал; эцсийн буудалд хүрсэн бол null
  nextStop: number | null;
  // Өнгөрсөн буудлууд
  passed: boolean[];
  // Буудал хүртэл үлдсэн минут — автобус холбогдсон, чиглэл дээрээ явж байхад л (өнгөрсөнд null)
  eta: (number | null)[];
  // Холболт тасарсан автобус хамгийн сүүлд аль буудлын ойролцоо байсан
  nearStop: number | null;
};

/** Сүүлийн замаас (хуучнаас шинэ рүү) автобус шугамын дагуу аль зүг рүү явааг: true — буцах зүгт, null — мэдэгдэхгүй */
function travelReverse(geo: RouteGeometry, trail: LatLon[], along: number): boolean | null {
  for (let i = trail.length - 1; i >= 0; i--) {
    const p = project(geo.line, trail[i]);
    if (p.offset > ROUTE_NEAR_M) return null;
    const moved = along - p.along;
    if (Math.abs(moved) > DIRECTION_M) return moved < 0;
  }
  return null;
}

/** Автобус чиглэлийн аль хэсэгт явж байгаа, буудал бүр хүртэл хэдэн минут */
export function routeProgress(route: RouteView, geo: RouteGeometry, bus: BusView | null, now: number): RouteProgress {
  const n = route.stops.length;
  const status = busStatus(bus?.last ?? null, now);
  const trip = currentTrip(route, now) ?? nextDeparture(route, now);
  const result: RouteProgress = {
    status,
    onRoute: false,
    reverse: trip?.reverse ?? false,
    atStop: null,
    nextStop: null,
    passed: Array(n).fill(false),
    eta: Array(n).fill(null),
    nearStop: null,
  };
  if (!bus?.last) return result;
  const pos: LatLon = [bus.last.lat, bus.last.lon];
  if (status === "offline") {
    let best = Infinity;
    route.stops.forEach((s, i) => {
      const d = distanceM(pos, [s.lat, s.lon]);
      if (d < 300 && d < best) {
        best = d;
        result.nearStop = i;
      }
    });
    return result;
  }
  const { along, offset } = project(geo.line, pos);
  if (offset > ROUTE_NEAR_M) return result;
  result.onRoute = true;
  const moving = travelReverse(geo, bus.trail, along);
  if (moving !== null) result.reverse = moving;
  const sign = result.reverse ? -1 : 1;
  // Буудал хүртэлх зай явах зүгт (эерэг — урд байна)
  const ahead = geo.stopAlong.map((a) => (a - along) * sign);

  let closest = Infinity;
  ahead.forEach((d, i) => {
    const s = route.stops[i];
    if (Math.abs(d) <= AT_STOP_M && Math.abs(d) < closest && distanceM(pos, [s.lat, s.lon]) <= AT_STOP_M * 2) {
      closest = Math.abs(d);
      result.atStop = i;
    }
  });
  const kmh = bus.pace != null && bus.pace >= 8 ? Math.min(60, Math.max(15, bus.pace)) : DEFAULT_KMH;
  let nextDist = Infinity;
  ahead.forEach((d, i) => {
    if (i === result.atStop) {
      result.eta[i] = 0;
      return;
    }
    if (d <= 0) {
      result.passed[i] = true;
      return;
    }
    result.eta[i] = Math.max(1, Math.round(d / (kmh / 3.6) / 60));
    if (d < nextDist) {
      nextDist = d;
      result.nextStop = i;
    }
  });
  return result;
}

/** «4 мин», «1 ц 05 мин» */
export function etaLabel(min: number): string {
  if (min < 60) return `${Math.max(1, min)} мин`;
  return `${Math.floor(min / 60)} ц ${String(min % 60).padStart(2, "0")} мин`;
}

/** Явах зүгийн дагуух буудлуудын дараалал (индексүүд) */
export function stopOrder(route: Pick<RouteView, "stops">, reverse: boolean): number[] {
  const order = route.stops.map((_, i) => i);
  return reverse ? order.reverse() : order;
}

export type RouteTone = "live" | "idle" | "off";

/** Чиглэлийн жагсаалт, дэлгэрэнгүй дээрх нэг мөр: «“Нарантуул” руу · ~4 мин» */
export function routeStatusLine(route: RouteView, bus: BusView | null, p: RouteProgress, now: number): { text: string; tone: RouteTone } {
  if (!bus) return { text: "Автобус оноогоогүй", tone: "off" };
  if (p.status === "none") return { text: "GPS төхөөрөмж холбогдоогүй", tone: "off" };
  if (p.status === "offline") {
    const near = p.nearStop !== null ? ` · сүүлд «${route.stops[p.nearStop].name}»-ийн ойролцоо` : "";
    return { text: `Холболтгүй · ${agoLabel(bus.last!.at, now)}${near}`, tone: "off" };
  }
  if (!p.onRoute) return { text: `${BUS_STATUS_LABEL[p.status]} · чиглэлээс гадуур`, tone: "idle" };
  const last = stopOrder(route, p.reverse).at(-1);
  if (p.atStop !== null) {
    return { text: `«${route.stops[p.atStop].name}» буудал дээр${p.atStop === last ? " · эцсийн буудал" : ""}`, tone: "live" };
  }
  if (p.nextStop === null) return { text: "Эцсийн буудалд хүрсэн", tone: "idle" };
  const next = `«${route.stops[p.nextStop].name}» руу · ~${etaLabel(p.eta[p.nextStop] ?? 1)}`;
  return { text: p.status === "moving" ? next : `Зогсож байна · ${next}`, tone: "live" };
}

// --- «Автобус ойртлоо» мэдэгдэл: алба хаагч чиглэл бүрд нэг буудлаа сонгоно ---

/** Буудалд ирэхээс хэдэн минутын өмнө мэдэгдэх */
export const WATCH_LEADS = [3, 5, 10] as const;
export const WATCH_LEAD_DEFAULT = 5;
/** Аль зүгт явахад мэдэгдэх: хоёуланд, эхний → эцсийн буудал руу, эцсийн → эхний буудал руу */
export type WatchDir = "both" | "forward" | "reverse";
export const WATCH_DIRS: readonly WatchDir[] = ["both", "forward", "reverse"];

/** Миний буудал — stop нь одоогийн буудлуудын индекс (хүний нөөц буудлыг устгасан бол null) */
export type BusWatchView = { route: string; stop: number | null; stopName: string; lead: number; dir: WatchDir; notifiedAt: string | null };

/** Хадгалсан буудлыг олно — хүний нөөц буудлуудын дарааллыг өөрчилсөн ч нэрээр нь */
export function watchStopIndex(route: Pick<RouteView, "stops">, name: string, index: number): number | null {
  if (route.stops[index]?.name === name) return index;
  const i = route.stops.findIndex((s) => s.name === name);
  return i >= 0 ? i : null;
}

/** Зогсоолд (шөнө, эцсийн буудалд) хүлээж буй автобусанд мэдэгдэхгүй — сүүлийн 5 минутын дундаж эсвэл одоогийн хурд */
const APPROACH_MIN_KMH = 5;

/**
 * Мэдэгдэх цаг болсон бол буудал хүртэлх минут (0 — буудал дээр ирсэн), үгүй бол null. Автобус холбогдсон, чиглэл дээрээ,
 * сонгосон зүгт хөдөлж явна; буудал нь явах зүгийн эхний буудал биш (тэндээс хөдөлдөг); үлдсэн хугацаа lead-ээс ихгүй.
 */
export function approachEta(
  route: Pick<RouteView, "stops">,
  bus: BusView,
  p: RouteProgress,
  stop: number,
  lead: number,
  dir: WatchDir
): number | null {
  if ((p.status !== "moving" && p.status !== "stopped") || !p.onRoute) return null;
  if (dir !== "both" && p.reverse !== (dir === "reverse")) return null;
  if (stopOrder(route, p.reverse)[0] === stop) return null;
  if ((bus.pace ?? 0) < APPROACH_MIN_KMH && (bus.last?.speed ?? 0) < APPROACH_MIN_KMH) return null;
  const eta = p.eta[stop];
  return eta !== null && eta <= lead ? eta : null;
}

/** «1 · Зүүн чиглэл: «Их дэлгүүр» буудалд ~5 минутын дараа ирнэ» */
export function approachText(route: Pick<RouteView, "code" | "name">, stopName: string, eta: number): string {
  const name = [route.code, route.name].filter(Boolean).join(" · ");
  const when = eta <= 0 ? "буудал дээр ирлээ" : eta === 1 ? "буудалд 1 минутын дотор ирнэ" : `буудалд ~${eta} минутын дараа ирнэ`;
  return `${name}: «${stopName}» ${when}`;
}
