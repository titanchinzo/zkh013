// Шинэ жилийн баяр: жил бүр эдгээр өдрүүдэд (Улаанбаатарын цагаар) утасны апп өөрөө шинэ жилийн төрхтэй болно — цас
// орж, дээд талд гэрлэн чимэглэл анивчиж, «Нүүр»-т шинэ он хүртэлх хоног, «Автобус»-ын «Тун удахгүй»-д мэндчилгээ.
// Хугацаа дуусахад өөрөө унтарна, дараа жил мөн өдрүүдэд дахин асна (components/app/new-year.tsx). Өдрийг энд өөрчилнө.
export const NEW_YEAR_SEASON = { start: { month: 12, day: 15 }, end: { month: 1, day: 15 } } as const;

const UB_OFFSET_MS = 8 * 3600_000;
const ub = (now: number) => new Date(now + UB_OFFSET_MS);
const key = (month: number, day: number) => month * 100 + day;

/** Шинэ жилийн баярын өдрүүд эсэх (12-р сарын 15 – 1-р сарын 15 г.м, оны заагийг давж болно) */
export function isNewYearSeason(now = Date.now()): boolean {
  const d = ub(now);
  const today = key(d.getUTCMonth() + 1, d.getUTCDate());
  const start = key(NEW_YEAR_SEASON.start.month, NEW_YEAR_SEASON.start.day);
  const end = key(NEW_YEAR_SEASON.end.month, NEW_YEAR_SEASON.end.day);
  return start <= end ? today >= start && today <= end : today >= start || today <= end;
}

/** Угтаж буй (оны хоёрдугаар хагаст) эсвэл дөнгөж угтсан шинэ он */
export function newYearOf(now = Date.now()): number {
  const d = ub(now);
  return d.getUTCMonth() >= 6 ? d.getUTCFullYear() + 1 : d.getUTCFullYear();
}

/** Шинэ он хүртэл үлдсэн хоног (12-р сарын 31 — 1); шинэ он болчихсон бол null */
export function daysToNewYear(now = Date.now()): number | null {
  const d = ub(now);
  if (d.getUTCMonth() < 6) return null;
  const today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((Date.UTC(d.getUTCFullYear() + 1, 0, 1) - today) / 86400_000);
}
