// Шинэ жилийн баяр: жил бүр эдгээр өдрүүдэд (Улаанбаатарын цагаар) утасны апп, сайт өөрөө шинэ жилийн төрхтэй болно —
// цас орж, гэрлэн чимэглэл анивчиж, шинэ он хүртэлх хоног, ард нь шинэ жилийн дуу намуухан эгшиглэнэ. Хугацаа дуусахад
// өөрөө унтарна, дараа жил мөн өдрүүдэд дахин асна (components/new-year.tsx, components/app/new-year.tsx). Өдрийг энд өөрчилнө.
export const NEW_YEAR_SEASON = { start: { month: 12, day: 15 }, end: { month: 1, day: 15 } } as const;

// Ард нь тоглох дуу (components/new-year-music.tsx). Файл нь зохиогчийн эрхтэй тул нийтийн GitHub репод орохгүй
// (.gitignore) — сервер дээр public/music-д гараар хуулна. Хөтөч нэг жил хадгалдаг тул дуу солих бол шинэ нэртэй файл тавина.
export const NEW_YEAR_SONG = { src: "/music/shine-jil-1.mp3", title: "Шинэ жил", artist: "Хурд" } as const;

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

/** Мэндчилгээ: «Шинэ 2027 он хүртэл 9 хоног», 12-р сарын 31-нд «Өнөө шөнө шинэ 2027 он!», 1-р сард «Шинэ 2027 оны мэнд хүргэе!» */
export function newYearTitle(now = Date.now()): string {
  const year = newYearOf(now);
  const days = daysToNewYear(now);
  return days === null ? `Шинэ ${year} оны мэнд хүргэе!` : days <= 1 ? `Өнөө шөнө шинэ ${year} он!` : `Шинэ ${year} он хүртэл ${days} хоног`;
}
