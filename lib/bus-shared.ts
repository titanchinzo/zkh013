// Автобусны байршил — сервер, апп хоёулаа ашиглана (lib/bus.ts, components/app/bus.tsx, components/hr/bus-panel.tsx)

export const BUS_LIMITS = { name: 60, plate: 20, note: 160 } as const;

// Явсан замын цэгийг 2 хоног хадгална (BusPoint-ийн TTL)
export const BUS_TRAIL_KEEP_S = 2 * 24 * 60 * 60;
// Газрын зураг дээр сүүлийн 30 минутын замыг зурна
export const BUS_TRAIL_MS = 30 * 60_000;
// Үүнээс удаан байршил ирээгүй бол «Холболтгүй» (төхөөрөмж унтарсан, сүлжээгүй газар г.м)
export const BUS_OFFLINE_MS = 10 * 60_000;
// Үүнээс бага хурдтай бол зогсож байна (GPS зогсож байхдаа ч бага зэрэг «хөдөлдөг»)
export const BUS_MOVING_KMH = 5;

export type BusPosition = { lat: number; lon: number; speed: number | null; course: number | null; at: string };

/** /api/app/bus-ийн хариу */
export type BusView = {
  id: string;
  name: string;
  plate: string;
  note: string;
  last: BusPosition | null;
  // Сүүлийн 30 минутын зам, хуучнаас шинэ рүү: [өргөрөг, уртраг][]
  trail: [number, number][];
  // Сүүлийн 5 минутын дундаж хурд, км/ц — буудал хүрэх хугацааг тооцоход (мэдэгдэхгүй бол null)
  pace: number | null;
};

export type BusStatus = "none" | "offline" | "moving" | "stopped";

export function busStatus(last: BusPosition | null, now = Date.now()): BusStatus {
  if (!last) return "none";
  if (now - new Date(last.at).getTime() > BUS_OFFLINE_MS) return "offline";
  return (last.speed ?? 0) >= BUS_MOVING_KMH ? "moving" : "stopped";
}

export const BUS_STATUS_LABEL: Record<BusStatus, string> = {
  none: "Байршил ирээгүй",
  offline: "Холболтгүй",
  moving: "Явж байна",
  stopped: "Зогсож байна",
};

/** «дөнгөж сая», «5 мин өмнө», «2 цагийн өмнө», «3 өдрийн өмнө» */
export function agoLabel(at: string | Date, now = Date.now()): string {
  const min = Math.floor((now - new Date(at).getTime()) / 60_000);
  if (min < 1) return "дөнгөж сая";
  if (min < 60) return `${min} мин өмнө`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} цагийн өмнө`;
  return `${Math.floor(hours / 24)} өдрийн өмнө`;
}

/** «Явж байна · 42 км/ц · дөнгөж сая» */
export function busStatusLine(last: BusPosition | null, now = Date.now()): string {
  const status = busStatus(last, now);
  if (!last) return BUS_STATUS_LABEL.none;
  const parts: string[] = [BUS_STATUS_LABEL[status]];
  if (status === "moving" && last.speed != null) parts.push(`${Math.round(last.speed)} км/ц`);
  parts.push(agoLabel(last.at, now));
  return parts.join(" · ");
}
