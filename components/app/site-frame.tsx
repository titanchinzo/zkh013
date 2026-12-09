"use client";

import { PenSquare } from "lucide-react";
import { APP_FRAME_NAME } from "@/lib/in-app";

// Аппын «Сайт»: ангийн вэб сайтыг утсан дээр харагддаг шигээ — дэлгэц дүүрэн, доод цэсний дээр. Сайт iframe-ийн
// нэрээр (window.name) апп дотор байгаагаа мэдэж Дурсамж, Апп татах, Админыг нууна (lib/in-app.ts). Нэг удаа нээгдсэн
// бол өөр хэсэг рүү шилжихэд нуугдаж үлдэнэ — буцаж ороход уншиж байсан хуудас, байрлал нь хэвээр.

// Доод цэс: 3.5rem (h-14) + дээд хүрээ 1px + iPhone-ий доод зураас
const ABOVE_NAV = "calc(3.5rem + 1px + env(safe-area-inset-bottom))";

export function SiteFrame({
  shown,
  manage,
  pending,
  onManage,
}: {
  shown: boolean;
  // Мэдээ хянагч, нийтлэгч — «Мэдээ удирдах» (хянах, бичих)
  manage: boolean;
  // Хяналт хүлээж буй мэдээ (хянагчид)
  pending: number;
  onManage: () => void;
}) {
  return (
    <div className={shown ? "" : "hidden"} data-site-frame>
      <div className="fixed inset-x-0 top-0 z-30 bg-background" style={{ bottom: ABOVE_NAV }}>
        <iframe name={APP_FRAME_NAME} src="/" title="Ангийн вэб сайт" className="block h-full w-full border-0" />
      </div>
      {manage && (
        <button
          onClick={onManage}
          className="fixed right-4 z-40 flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/40"
          style={{ bottom: `calc(${ABOVE_NAV} + 0.75rem)` }}
        >
          <PenSquare className="size-4" aria-hidden />
          Мэдээ удирдах
          {pending > 0 && (
            <span className="rounded-full bg-red-500 px-1.5 text-xs font-bold text-white" aria-label={`${pending} хянах мэдээ`}>
              {pending}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
