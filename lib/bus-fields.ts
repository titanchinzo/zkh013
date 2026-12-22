import { BUS_LIMITS } from "@/lib/bus-shared";

type Fields = { name?: string; plate?: string; note?: string; active?: boolean };

/** Хүний нөөцийн маягтаас ирсэн автобусны мэдээлэл. requireName — шинээр нэмэхэд нэр заавал */
export function busFields(body: unknown, requireName: boolean): Fields | { error: string } {
  if (!body || typeof body !== "object") return { error: "Буруу хүсэлт" };
  const o = body as Record<string, unknown>;
  const out: Fields = {};
  for (const key of ["name", "plate", "note"] as const) {
    if (o[key] === undefined) continue;
    if (typeof o[key] !== "string") return { error: "Буруу хүсэлт" };
    const value = o[key].trim();
    if (value.length > BUS_LIMITS[key]) return { error: `Хэт урт (${BUS_LIMITS[key]} тэмдэгтээс ихгүй)` };
    out[key] = value;
  }
  if (o.active !== undefined) {
    if (typeof o.active !== "boolean") return { error: "Буруу хүсэлт" };
    out.active = o.active;
  }
  if ((requireName || out.name !== undefined) && !out.name) return { error: "Автобусны нэрийг бичнэ үү" };
  return out;
}
