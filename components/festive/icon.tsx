import Image from "next/image";
import type { HolidayId } from "@/lib/festive";
import { THEMES } from "@/components/festive/themes";

/** Мэндчилгээний өмнөх дүрс (Цагаан сард тухайн жилийн амьтан) */
export function FestiveIcon({ festive }: { festive: { id: HolidayId; year?: number } }) {
  const { icon } = THEMES[festive.id];
  if (typeof icon === "object") return <Image src={icon.src} alt="" width={icon.w} height={icon.h} className="h-5 w-auto shrink-0 rounded-[2px]" />;
  return <span aria-hidden>{typeof icon === "function" ? icon(festive.year) : icon}</span>;
}
