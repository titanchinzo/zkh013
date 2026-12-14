"use client";

import { useEffect, useRef, useState } from "react";
import { PenSquare } from "lucide-react";
import { APP_FRAME_NAME } from "@/lib/in-app";

// Аппын «Сайт»: ангийн вэб сайтыг утсан дээр харагддаг шигээ — дэлгэц дүүрэн, доод цэсний дээр. Сайт iframe-ийн
// нэрээр (window.name) апп дотор байгаагаа мэдэж Апп татах, Админыг нууна (lib/in-app.ts). Нэг удаа нээгдсэн
// бол өөр хэсэг рүү шилжихэд нуугдаж үлдэнэ — буцаж ороход уншиж байсан хуудас, байрлал нь хэвээр.

// Мэдэгдлээс тодорхой хуудсаар нээх (/app?tab=news&page=/ahmad) — зөвхөн өөрийн сайтын хуудас (өөр сайт апп дотор
// нээгдэхээс сэргийлнэ: «//evil», «/\\evil» г.м-ийг URL-ээр шалгана)
function sitePath(page: string | null) {
  if (typeof window === "undefined" || !page?.startsWith("/")) return null;
  try {
    const url = new URL(page, window.location.origin);
    return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

// Доод цэс: 3.5rem (h-14) + дээд хүрээ 1px + iPhone-ий доод зураас
const ABOVE_NAV = "calc(3.5rem + 1px + env(safe-area-inset-bottom))";

export function SiteFrame({
  shown,
  page,
  manage,
  pending,
  onManage,
}: {
  shown: boolean;
  // Нээх хуудас (мэдэгдлээс) — нээгээд URL-ээс арилгана, ингэснээр дараагийн мэдэгдэл дахин нээж чадна
  page: string | null;
  // Мэдээ хянагч, нийтлэгч — «Мэдээ удирдах» (хянах, бичих)
  manage: boolean;
  // Хяналт хүлээж буй мэдээ (хянагчид)
  pending: number;
  onManage: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Анх нээхэд мэдэгдлийн хуудсаас шууд эхэлнэ (нүүрийг ачаалаад дараа нь шилжихгүй)
  const [src] = useState(() => sitePath(page) ?? "/");
  const mounting = useRef(true);

  useEffect(() => {
    const first = mounting.current;
    mounting.current = false;
    if (!page) return;
    const target = sitePath(page);
    // iframe анхнаасаа энэ хуудсаар нээгдсэн бол дахин ачаалахгүй
    if (target && !(first && target === src)) frame.current?.contentWindow?.location.assign(target);
    window.history.replaceState(null, "", "/app?tab=news");
  }, [page, src]);

  return (
    <div className={shown ? "" : "hidden"} data-site-frame>
      {/* Компьютерийн апп: зүүн цэсний (w-20) баруун талд, цонхны доод хүртэл */}
      <div className="fixed inset-x-0 top-0 bottom-(--above-nav) z-30 bg-background desktop:left-20 desktop:bottom-0" style={{ "--above-nav": ABOVE_NAV } as React.CSSProperties}>
        <iframe ref={frame} name={APP_FRAME_NAME} src={src} title="Ангийн вэб сайт" className="block h-full w-full border-0" />
      </div>
      {manage && (
        <button
          onClick={onManage}
          className="fixed right-4 bottom-[calc(var(--above-nav)+0.75rem)] z-40 flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/40 desktop:right-6 desktop:bottom-6"
          style={{ "--above-nav": ABOVE_NAV } as React.CSSProperties}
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
