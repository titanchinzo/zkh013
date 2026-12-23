import { isValidObjectId } from "mongoose";
import { ROUTE_COLORS, ROUTE_LIMITS, type LatLon, type RouteStop } from "@/lib/bus-route-shared";

export type RouteFields = {
  code?: string;
  name?: string;
  color?: string;
  note?: string;
  stops?: RouteStop[];
  path?: LatLon[];
  times?: string[];
  returnTimes?: string[];
  bus?: string | null;
  active?: boolean;
};

const BAD = { error: "Буруу хүсэлт" };
const round = (n: number) => Math.round(n * 1e6) / 1e6;

function coord(lat: unknown, lon: unknown): LatLon | null {
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return [round(lat), round(lon)];
}

/** "7:30" → "07:30"; буруу бол null */
function time(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(value.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

/** Хүний нөөцийн маягтаас ирсэн чиглэл. create — шинээр үүсгэхэд нэр, буудал заавал */
export function routeFields(body: unknown, create: boolean): RouteFields | { error: string } {
  if (!body || typeof body !== "object") return BAD;
  const o = body as Record<string, unknown>;
  const out: RouteFields = {};
  for (const key of ["code", "name", "note"] as const) {
    if (o[key] === undefined) continue;
    if (typeof o[key] !== "string") return BAD;
    const value = o[key].trim();
    if (value.length > ROUTE_LIMITS[key]) return { error: `Хэт урт (${ROUTE_LIMITS[key]} тэмдэгтээс ихгүй)` };
    out[key] = value;
  }
  if ((create || out.name !== undefined) && !out.name) return { error: "Чиглэлийн нэрийг бичнэ үү" };

  if (o.color !== undefined) {
    if (!ROUTE_COLORS.some((c) => c.value === o.color)) return BAD;
    out.color = o.color as string;
  }

  if (o.stops !== undefined || create) {
    if (!Array.isArray(o.stops)) return { error: "Хамгийн багадаа 2 буудал нэмнэ үү" };
    if (o.stops.length < 2) return { error: "Хамгийн багадаа 2 буудал нэмнэ үү" };
    if (o.stops.length > ROUTE_LIMITS.stops) return { error: `Хэт олон буудал (${ROUTE_LIMITS.stops}-аас ихгүй)` };
    const stops: RouteStop[] = [];
    for (const s of o.stops) {
      if (!s || typeof s !== "object") return BAD;
      const { name, lat, lon } = s as Record<string, unknown>;
      if (typeof name !== "string") return BAD;
      const n = name.trim();
      if (!n) return { error: "Буудлын нэрийг бичнэ үү" };
      if (n.length > ROUTE_LIMITS.stop) return { error: `Буудлын нэр хэт урт (${ROUTE_LIMITS.stop} тэмдэгтээс ихгүй)` };
      const c = coord(lat, lon);
      if (!c) return BAD;
      stops.push({ name: n, lat: c[0], lon: c[1] });
    }
    out.stops = stops;
  }

  if (o.path !== undefined) {
    if (!Array.isArray(o.path) || o.path.length > ROUTE_LIMITS.path) return BAD;
    const path: LatLon[] = [];
    for (const p of o.path) {
      const c = Array.isArray(p) ? coord(p[0], p[1]) : null;
      if (!c) return BAD;
      path.push(c);
    }
    // Ганц цэг шугам болохгүй
    out.path = path.length >= 2 ? path : [];
  }

  for (const key of ["times", "returnTimes"] as const) {
    if (o[key] === undefined) continue;
    const list = o[key];
    if (!Array.isArray(list) || list.length > ROUTE_LIMITS.times) return BAD;
    const times = new Set<string>();
    for (const t of list) {
      const v = time(t);
      if (!v) return { error: "Цагийг 07:30 гэх мэтээр бичнэ үү" };
      times.add(v);
    }
    out[key] = [...times].sort();
  }

  if (o.bus !== undefined) {
    if (o.bus === null || o.bus === "") out.bus = null;
    else if (typeof o.bus === "string" && isValidObjectId(o.bus)) out.bus = o.bus;
    else return BAD;
  }
  if (o.active !== undefined) {
    if (typeof o.active !== "boolean") return BAD;
    out.active = o.active;
  }
  return out;
}
