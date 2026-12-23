import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusPoint from "@/lib/models/BusPoint";
import BusRoute from "@/lib/models/BusRoute";
import { BUS_TRAIL_KEEP_S, BUS_TRAIL_MS, type BusPosition, type BusView } from "@/lib/bus-shared";
import { ROUTE_LIMITS, distanceM, type LatLon, type RouteView } from "@/lib/bus-route-shared";

// Автобусны GPS төхөөрөмж байршлаа https://unit013.mn/api/bus/<түлхүүр> руу илгээнэ (app/api/bus/[token]/route.ts).
// Сервер Cloudflare Tunnel-ийн ард тул зөвхөн HTTP(S)-ээр хүлээж авна. Ойлгодог хэлбэрүүд:
//  - OsmAnd (Traccar Client-ийн хуучин хувилбар, олон GPS апп, HTTP-ээр илгээдэг трекер):
//    ?id=..&lat=47.9&lon=106.9&timestamp=1735700000&speed=12.5(knot)&bearing=90 — query эсвэл form body
//  - Traccar Client-ийн шинэ JSON: { location: { timestamp, coords: { latitude, longitude, speed(м/с), heading } } }
//    (location нь массив ч байж болно — сүлжээгүй үед хуримтлагдсаныг нэг дор)
//  - Traccar серверийн дамжуулалт (forward.json): { position: { latitude, longitude, speed(knot), course, fixTime } }
//    — TCP протоколоор ярьдаг трекерийг Traccar сервер хүлээн авч энд дамжуулна.

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newBusToken() {
  const token = randomBytes(24).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export async function findBusByToken(token: string) {
  if (!/^[\w-]{20,100}$/.test(token)) return null;
  await connectToDatabase();
  return Bus.findOne({ tokenHash: hashToken(token), active: true })
    .select("_id last")
    .lean<{ _id: unknown; last?: { at?: Date } }>();
}

type Point = { lat: number; lon: number; speed: number | null; course: number | null; at: Date };

const KNOT_KMH = 1.852;
// Нэг хүсэлтэд хүлээж авах цэгийн дээд тоо (хуримтлагдсан цэгүүд)
const MAX_POINTS = 200;
// GPS-ийн цаг серверийнхээс түрүүлсэн бол (цаг буруу) одоогийн цагаар авна
const FUTURE_SLACK_MS = 5 * 60_000;

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Unix секунд, миллисекунд эсвэл ISO / "yyyy-MM-dd HH:mm:ss" (UTC) */
function parseTime(value: unknown): Date | null {
  const n = num(value);
  if (n !== null) return new Date(n > 1e12 ? n : n * 1000);
  if (typeof value !== "string") return null;
  let s = value.trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s = `${s.replace(" ", "T")}Z`;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t);
}

function makePoint(lat: unknown, lon: unknown, speedKmh: number | null, course: unknown, time: unknown, now: number): Point | null {
  const la = num(lat);
  const lo = num(lon);
  if (la === null || lo === null || Math.abs(la) > 90 || Math.abs(lo) > 180) return null;
  // GPS дохио бариагүй трекер 0,0 илгээдэг
  if (Math.abs(la) < 0.0001 && Math.abs(lo) < 0.0001) return null;
  let at = parseTime(time)?.getTime() ?? now;
  if (at > now + FUTURE_SLACK_MS) at = now;
  if (at < now - BUS_TRAIL_KEEP_S * 1000) return null;
  const c = num(course);
  return {
    lat: la,
    lon: lo,
    speed: speedKmh !== null && speedKmh >= 0 && speedKmh < 300 ? Math.round(speedKmh * 10) / 10 : null,
    course: c !== null && c >= 0 ? Math.round(c % 360) : null,
    at: new Date(at),
  };
}

const knots = (v: unknown) => {
  const n = num(v);
  return n === null ? null : n * KNOT_KMH;
};

/** OsmAnd-ын параметрүүд (query эсвэл form) */
function fromParams(p: URLSearchParams | Record<string, unknown>, now: number): Point | null {
  const get = (k: string) => (p instanceof URLSearchParams ? p.get(k) : p[k]);
  let lat = get("lat") ?? get("latitude");
  let lon = get("lon") ?? get("lng") ?? get("longitude");
  // OsmAnd апп: location=47.9,106.9
  const location = get("location");
  if ((lat == null || lon == null) && typeof location === "string" && location.includes(",")) [lat, lon] = location.split(",");
  return makePoint(lat, lon, knots(get("speed")), get("bearing") ?? get("heading") ?? get("course"), get("timestamp") ?? get("time"), now);
}

/** Хүсэлтийн биеэс уншсан JSON-оос цэгүүд */
function fromJson(body: unknown, now: number): Point[] {
  if (!body || typeof body !== "object") return [];
  const o = body as Record<string, unknown>;
  // Traccar серверийн дамжуулалт
  if (o.position && typeof o.position === "object") {
    const p = o.position as Record<string, unknown>;
    if (p.valid === false) return [];
    const point = makePoint(p.latitude, p.longitude, knots(p.speed), p.course, p.fixTime ?? p.deviceTime, now);
    return point ? [point] : [];
  }
  // Traccar Client-ийн шинэ хувилбар
  if (o.location && typeof o.location === "object") {
    const list = Array.isArray(o.location) ? o.location : [o.location];
    return list.flatMap((l) => {
      const loc = (l ?? {}) as Record<string, unknown>;
      const c = (loc.coords ?? {}) as Record<string, unknown>;
      const mps = num(c.speed);
      const point = makePoint(c.latitude, c.longitude, mps === null || mps < 0 ? null : mps * 3.6, c.heading, loc.timestamp, now);
      return point ? [point] : [];
    });
  }
  const point = fromParams(o, now);
  return point ? [point] : [];
}

/** Хүсэлтээс байршлын цэгүүд — query, form, JSON аль нь ч байж болно */
export async function readPoints(req: Request): Promise<Point[]> {
  const now = Date.now();
  const url = new URL(req.url);
  const points: Point[] = [];
  const fromQuery = fromParams(url.searchParams, now);
  if (fromQuery) points.push(fromQuery);
  if (req.method === "POST") {
    const type = req.headers.get("content-type") ?? "";
    const text = await req.text().catch(() => "");
    if (text.length > 0 && text.length < 200_000) {
      if (type.includes("json") || /^\s*[[{]/.test(text)) {
        try {
          const parsed = JSON.parse(text);
          for (const item of Array.isArray(parsed) ? parsed : [parsed]) points.push(...fromJson(item, now));
        } catch {}
      } else {
        const form = fromParams(new URLSearchParams(text), now);
        if (form) points.push(form);
      }
    }
  }
  return points.slice(0, MAX_POINTS);
}

/** Цэгүүдийг хадгалж, хамгийн шинэ нь өмнөхөөс шинэ бол «сүүлийн байршил»-ыг шинэчилнэ */
export async function recordPoints(busId: unknown, points: Point[]) {
  await connectToDatabase();
  const now = new Date();
  if (points.length) await BusPoint.insertMany(points.map((p) => ({ bus: busId, ...p })), { ordered: false });
  const newest = points.reduce<Point | null>((a, p) => (!a || p.at > a.at ? p : a), null);
  if (newest) {
    const last = { lat: newest.lat, lon: newest.lon, speed: newest.speed ?? undefined, course: newest.course ?? undefined, at: newest.at };
    const { matchedCount } = await Bus.updateOne(
      { _id: busId, $or: [{ "last.at": { $exists: false } }, { "last.at": { $lt: newest.at } }] },
      { $set: { last, receivedAt: now } }
    );
    if (matchedCount) return;
  }
  await Bus.updateOne({ _id: busId }, { $set: { receivedAt: now } });
}

type LastDoc = { lat?: number; lon?: number; speed?: number; course?: number; at?: Date };

export function toPosition(last: LastDoc | undefined | null): BusPosition | null {
  if (!last || last.lat == null || last.lon == null || !last.at) return null;
  return { lat: last.lat, lon: last.lon, speed: last.speed ?? null, course: last.course ?? null, at: last.at.toISOString() };
}

// Газрын зураг дээрх замын цэгийн дээд тоо (5 секунд тутам илгээвэл 30 минутад 360 цэг)
const TRAIL_MAX = 150;
// Дундаж хурдыг сүүлийн 5 минутын замаас
const PACE_MS = 5 * 60_000;

type TrailPoint = { lat: number; lon: number; at: Date };

/** Сүүлийн 5 минутад явсан зай / хугацаа, км/ц (1 минутаас бага зам бол null) */
function pace(points: TrailPoint[]): number | null {
  const end = points.at(-1);
  if (!end) return null;
  const recent = points.filter((p) => end.at.getTime() - p.at.getTime() <= PACE_MS);
  const span = end.at.getTime() - recent[0].at.getTime();
  if (span < 60_000) return null;
  let meters = 0;
  for (let i = 1; i < recent.length; i++) meters += distanceM([recent[i - 1].lat, recent[i - 1].lon], [recent[i].lat, recent[i].lon]);
  return Math.round((meters / span) * 3600 * 10) / 10;
}

/** Аппад: идэвхтэй автобусууд, сүүлийн байршил, сүүлийн 30 минутын зам */
export async function listBusesForApp(): Promise<BusView[]> {
  await connectToDatabase();
  const buses = await Bus.find({ active: true })
    .sort({ createdAt: 1 })
    .select("name plate note last")
    .lean<{ _id: unknown; name: string; plate?: string; note?: string; last?: LastDoc }[]>();
  if (!buses.length) return [];
  const points = await BusPoint.find({ bus: { $in: buses.map((b) => b._id) }, at: { $gte: new Date(Date.now() - BUS_TRAIL_MS) } })
    .sort({ at: 1 })
    .select("bus lat lon at")
    .lean<(TrailPoint & { bus: unknown })[]>();
  const trails = new Map<string, TrailPoint[]>();
  for (const p of points) {
    const key = String(p.bus);
    const list = trails.get(key) ?? [];
    list.push(p);
    trails.set(key, list);
  }
  return buses.map((b) => {
    const all = trails.get(String(b._id)) ?? [];
    // Олон цэгтэй бол жигд сийрэгжүүлнэ (сүүлийн цэгийг үлдээнэ)
    const step = Math.ceil(all.length / TRAIL_MAX);
    const trail = (step > 1 ? all.filter((_, i) => i % step === 0 || i === all.length - 1) : all).map((p) => [p.lat, p.lon] as LatLon);
    return { id: String(b._id), name: b.name, plate: b.plate ?? "", note: b.note ?? "", last: toPosition(b.last), trail, pace: pace(all) };
  });
}

type RouteDoc = {
  _id: unknown;
  code?: string;
  name: string;
  color?: string;
  note?: string;
  stops?: { name: string; lat: number; lon: number }[];
  path?: number[][];
  times?: string[];
  returnTimes?: string[];
  bus?: unknown;
  active?: boolean;
};

export function toRouteView(r: RouteDoc, activeBuses: Set<string> | null): RouteView {
  const bus = r.bus ? String(r.bus) : null;
  return {
    id: String(r._id),
    code: r.code ?? "",
    name: r.name,
    color: r.color ?? "",
    note: r.note ?? "",
    stops: (r.stops ?? []).map((s) => ({ name: s.name, lat: s.lat, lon: s.lon })),
    path: (r.path ?? []).map((p) => [p[0], p[1]] as LatLon),
    times: r.times ?? [],
    returnTimes: r.returnTimes ?? [],
    busId: bus && (!activeBuses || activeBuses.has(bus)) ? bus : null,
  };
}

/** Аппад: идэвхтэй чиглэлүүд — автобус нь унтраалттай бол busId = null */
export async function listRoutesForApp(buses: BusView[]): Promise<RouteView[]> {
  await connectToDatabase();
  const routes = await BusRoute.find({ active: true }).sort({ createdAt: 1 }).limit(ROUTE_LIMITS.routes).lean<RouteDoc[]>();
  const active = new Set(buses.map((b) => b.id));
  return routes.map((r) => toRouteView(r, active));
}

/** «Автобус» хэсэг аппын цэсэнд харагдах эсэх — идэвхтэй автобус эсвэл чиглэл байвал */
export async function hasBusContent(): Promise<boolean> {
  await connectToDatabase();
  return Boolean((await Bus.exists({ active: true })) || (await BusRoute.exists({ active: true })));
}

/** Douglas–Peucker: шугамын хэлбэрийг хадгалж цэгийг цөөлнө (tolerance — метр) */
function simplify(pts: LatLon[], tolerance: number): LatLon[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const k = Math.cos(pts[a][0] * (Math.PI / 180));
    const ax = pts[a][1] * k;
    const bx = pts[b][1] * k;
    const len = Math.hypot(bx - ax, pts[b][0] - pts[a][0]);
    let worst = -1;
    let worstD = 0;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][1] * k;
      // Шулуунаас хэр хол (градусаар), дараа нь метр рүү
      const d = len
        ? Math.abs((bx - ax) * (pts[a][0] - pts[i][0]) - (ax - px) * (pts[b][0] - pts[a][0])) / len
        : Math.hypot(px - ax, pts[i][0] - pts[a][0]);
      if (d > worstD) {
        worstD = d;
        worst = i;
      }
    }
    if (worst > 0 && worstD * 111_195 > tolerance) {
      keep[worst] = 1;
      stack.push([a, worst], [worst, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Хүний нөөц: автобусны тухайн хугацаанд явсан зам — чиглэлийн шугам болгоно (цэгийн тоог хязгаарт багтаана) */
export async function busTrack(busId: unknown, from: Date, to: Date): Promise<LatLon[]> {
  await connectToDatabase();
  const points = await BusPoint.find({ bus: busId, at: { $gte: from, $lte: to } })
    .sort({ at: 1 })
    .limit(20_000)
    .select("lat lon")
    .lean<{ lat: number; lon: number }[]>();
  const all = points.map((p) => [Math.round(p.lat * 1e6) / 1e6, Math.round(p.lon * 1e6) / 1e6] as LatLon);
  let tolerance = 6;
  let out = simplify(all, tolerance);
  while (out.length > ROUTE_LIMITS.path) {
    tolerance *= 1.6;
    out = simplify(all, tolerance);
  }
  return out;
}
