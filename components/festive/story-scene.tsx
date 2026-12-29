"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SceneId } from "@/components/festive/scene/story/stories";
import { cn } from "@/lib/utils";

// Бүх бүлгийн зургийн код зөвхөн түүхийн хуудсанд, тусад нь ачаалагдана
const StoryCanvas = dynamic(() => import("@/components/festive/scene/story/canvas").then((m) => m.StoryCanvas), { ssr: false });

/** Хурдан гүйлгэхэд дундах бүлгүүдийн зургийг зурахгүй: энэ хугацаанд нэг бүлэг дээр тогтвол солино */
const SETTLE_MS = 140;

/** Хуудас, эсвэл аппын цонхны (screen.tsx) аль нь гүйлгэгдэж байгаа */
function scrollerOf(element: HTMLElement): Element {
  for (let box = element.parentElement; box; box = box.parentElement) if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box;
  return document.scrollingElement ?? document.documentElement;
}

/**
 * Баярын түүхийн хөдөлгөөнт зураг: уншиж байгаа бүлгийн үйл явдлыг үзүүлнэ. Ойрын [data-bayar=story] дотор бүлэг бүр
 * [data-part]-тай (эхнийх нь гарчиг — баярын өөрийнх нь зураг), уншиж байгаа нь data-now болно.
 * scenes — хэсэг бүрийн зураг, marks — зураг дээр гарах он
 */
export function StoryScene({ scenes, marks, className }: { scenes: readonly SceneId[]; marks?: readonly string[]; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const picture = ref.current!;
    const story = picture.closest("[data-bayar=story]")!;
    const parts = [...story.querySelectorAll("[data-part]")];
    // Монгол бичгийн горимд бүлгүүд хажуу тийш урсана (mgl-scroller.tsx)
    const aside = story.querySelector(".mgl-scroll");
    const scroller = scrollerOf(picture);
    let next = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request = 0;

    /** Унших шугамыг давсан сүүлийн хэсэг */
    const passed = (line: number, edge: (box: DOMRect) => number) => {
      let found = 0;
      parts.forEach((part, i) => { if (edge(part.getBoundingClientRect()) <= line) found = i; });
      return found;
    };
    const find = () => {
      if (aside) {
        // Гүйлгэсэн хэмжээгээр зүүн захаас баруун зах руу шилжинэ: эхний, сүүлийн бүлэгт ч ээлж нь ирнэ
        const { left, width } = aside.getBoundingClientRect();
        const long = aside.scrollWidth - aside.clientWidth;
        return passed(left + 1 + (long > 0 ? (aside.scrollLeft / long) * width : 0), (box) => box.left);
      }
      // Зургийн доороос эхлээд гүйлгэх тусам уншиж байгаа мөр хүртэл доошилно: өндөр дэлгэцэнд ч бүлэг алгасахгүй
      const top = Math.max(0, picture.getBoundingClientRect().bottom);
      return passed(top + Math.min((window.innerHeight - top) * 0.35, scroller.scrollTop), (box) => box.top);
    };
    const show = () => {
      setNow(next);
      parts.forEach((part, i) => part.toggleAttribute("data-now", i === next));
    };
    const read = () => {
      request = 0;
      const found = find();
      if (found === next) return;
      next = found;
      clearTimeout(timer);
      timer = setTimeout(show, SETTLE_MS);
    };
    const onMove = () => { request ||= requestAnimationFrame(read); };

    // scroll нь дээш дамждаггүй тул capture: хуудас, цонх, хажуу тийш гүйлгэгчийн алинд нь ч
    document.addEventListener("scroll", onMove, { capture: true, passive: true });
    window.addEventListener("resize", onMove);
    onMove();
    return () => {
      document.removeEventListener("scroll", onMove, { capture: true });
      window.removeEventListener("resize", onMove);
      cancelAnimationFrame(request);
      clearTimeout(timer);
    };
  }, []);

  const mark = now > 0 && marks?.[now - 1];
  return (
    <div ref={ref} aria-hidden data-bayar="scene" data-scene={scenes[now]} className={cn("pointer-events-none overflow-hidden", className)}>
      <StoryCanvas scene={scenes[now]} />
      {mark && (
        <span key={mark} className="absolute bottom-2 left-3 rounded-full border border-gold/60 bg-[#10234a]/75 px-2.5 py-0.5 text-xs font-bold tabular-nums text-gold transition-opacity duration-500 starting:opacity-0">
          {mark}
        </span>
      )}
    </div>
  );
}
