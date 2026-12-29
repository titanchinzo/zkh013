"use client";

import { useEffect, useRef } from "react";
import type { HolidayId } from "@/lib/festive";
import { Painter } from "@/components/festive/scene/painter";
import { forget } from "@/components/festive/scene/pen";
import type { Env } from "@/components/festive/scene/scene";
import { SCENES } from "@/components/festive/scene/scenes";

// Батерей, процессор хэмнэнэ: секундэд 30 кадр, дэлгэц дээр харагдахгүй (гүйлгэсэн, өөр таб) үед зогсоно
const FRAME_MS = 1000 / 30;

const pictures = new Map<string, Promise<HTMLCanvasElement>>();
/** SVG-г нэг удаа зургаар бэлдэнэ — кадр бүрд вектороос нь тооцохгүй */
function load(src: string, w: number, h: number) {
  let picture = pictures.get(src);
  if (!picture) {
    picture = (async () => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [w, h];
      canvas.getContext("2d")!.drawImage(image, 0, 0, w, h);
      return canvas;
    })();
    pictures.set(src, picture);
    // Сүлжээ тасарсан байсан бол дараагийн удаа дахин оролдоно
    picture.catch(() => pictures.delete(src));
  }
  return picture;
}

export type SceneProps = {
  id: HolidayId;
  /** Баярын он (Цагаан сарын жилийн амьтан); өгөхгүй бол энэ он */
  year?: number;
  /** card — тэнгэртэй нь (карт дотор); strip — сайтын нүүрний доод ирмэгт, гэрэл зургийн дээр зөвхөн газар, дүрүүд */
  kind: "card" | "strip";
};

/** Баярын хөдөлгөөнт зураг — эцгийнхээ хэмжээгээр. Зөвхөн components/festive/scene.tsx-ээс (тусдаа багцаар ачаална) */
export function SceneCanvas({ id, year, kind }: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const scene = SCENES[id];
    const env: Env = { flag: null, picture: null, year: year ?? new Date().getFullYear(), card: kind === "card" };
    const painter = new Painter(canvas, scene, env);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let sized = false;
    let seen = false;
    let request = 0;
    let last = 0;
    // Зогсоод үргэлжлэхэд үсрэхгүйн тулд өөрийн цагтай
    let time = scene.pose ?? 1;

    const paint = () => {
      if (!sized) return;
      painter.frame(time);
      canvas.style.opacity = "1";
    };
    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 3) return;
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      paint();
    };
    const update = () => {
      cancelAnimationFrame(request);
      request = 0;
      if (!seen || document.visibilityState !== "visible") return;
      last = performance.now();
      if (calm.matches) paint();
      else request = requestAnimationFrame(tick);
    };

    const size = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      sized = width > 0 && height > 0;
      if (!sized) return;
      // Өргөн дэлгэцэнд туузны голд слайдын цэгүүд, мэдээний гарчиг байрлана (hero-slideshow.tsx)
      const hole = kind === "strip" && width >= 1024 ? Math.min(620, width * 0.42) : 0;
      painter.resize(width, height, Math.min(2, window.devicePixelRatio || 1), hole);
      paint();
    });
    size.observe(canvas);
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    sight.observe(canvas);
    document.addEventListener("visibilitychange", update);
    calm.addEventListener("change", update);

    let gone = false;
    const show = () => {
      if (gone || !sized) return;
      painter.base();
      paint();
    };
    load("/holiday/flag-mn.svg", 240, 120).then((flag) => { env.flag = flag; show(); }, () => {});
    if (scene.picture) load(scene.picture.src, scene.picture.w, scene.picture.h).then((picture) => { env.picture = picture; show(); }, () => {});

    return () => {
      gone = true;
      cancelAnimationFrame(request);
      size.disconnect();
      sight.disconnect();
      document.removeEventListener("visibilitychange", update);
      calm.removeEventListener("change", update);
      forget();
    };
  }, [id, year, kind]);

  return <canvas ref={ref} className="absolute inset-0 size-full opacity-0 transition-opacity duration-500" />;
}
