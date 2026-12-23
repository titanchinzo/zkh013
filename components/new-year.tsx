"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { isNewYearSeason } from "@/lib/festive";
import { NewYearMusic } from "@/components/new-year-music";
import { cn } from "@/lib/utils";

// Шинэ жилийн төрх — жил бүр баярын өдрүүдэд (lib/festive.ts) өөрөө асна. Энд апп, сайтын хуваалцах хэсгүүд: цас, гэрлэн
// чимэглэл, сайтын бүх хуудсанд (app/layout.tsx) цас ба шинэ жилийн дуу. Утасны аппын бусад хэсэг: components/app/new-year.tsx.
// Компьютерийн аппын цонхонд (desktop:) харагдахгүй. «Хөдөлгөөн багасгах» тохиргоотой бол цас орохгүй, гэрэл анивчихгүй.

const subscribe = () => () => {};

/** Баярын өдрүүд эсэх — зөвхөн хөтөч дээр тооцно (сервер дээр false — hydration зөрөхгүй) */
export function useNewYearSeason() {
  return useSyncExternalStore(subscribe, () => isNewYearSeason(), () => false);
}

// Цас: тусдаа ширхэг бүрийг хөдөлгөхгүй — цасан хээтэй хоёр давхарга (хол, ойр) хээний өндрөөр доош гулсаж тасралтгүй
// давтагдана. Утсанд хөнгөн (зөвхөн transform, хоёрхон давхарга), том дэлгэцэнд хээ нь давтагдаж нягтрал хэвээр.
type SnowLayer = { name: string; w: number; h: number; dur: number; alpha: number; dots: [number, number, number][] };
const SNOW: SnowLayer[] = [
  {
    name: "far",
    w: 170,
    h: 190,
    dur: 26,
    alpha: 0.55,
    dots: [[18, 22, 1.2], [96, 48, 1], [150, 12, 1.3], [60, 104, 1.1], [132, 130, 1], [30, 160, 1.2], [110, 176, 0.9]],
  },
  {
    name: "near",
    w: 240,
    h: 300,
    dur: 13,
    alpha: 0.85,
    dots: [[30, 40, 2.2], [180, 70, 1.8], [110, 150, 2.4], [220, 210, 2], [60, 250, 1.9], [150, 284, 2.1]],
  },
];
const snowImage = (l: SnowLayer) =>
  l.dots.map(([x, y, r]) => `radial-gradient(circle at ${x}px ${y}px, rgba(255,255,255,${l.alpha}) ${r}px, transparent ${r + 0.8}px)`).join(",");

const SNOW_CSS = `
.ny-snow-layer { position: absolute; left: 0; right: 0; background-repeat: repeat; animation: linear infinite; will-change: transform; }
${SNOW.map((l) => `@keyframes ny-snow-${l.name} { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, ${l.h}px, 0); } }`).join("\n")}
@media (prefers-reduced-motion: reduce) { .ny-snow { display: none; } }
`;

/** Унаж буй цас — товшилтод саад болохгүй; цэс (z-40, z-50), нээсэн бүтэн дэлгэцийн хэсгийн доор */
export function NewYearSnow() {
  return (
    <div className="ny-snow pointer-events-none fixed inset-0 z-30 overflow-hidden desktop:hidden" aria-hidden data-new-year="snow">
      <style>{SNOW_CSS}</style>
      {SNOW.map((l) => (
        <div
          key={l.name}
          className="ny-snow-layer"
          style={{
            top: -l.h,
            height: `calc(100% + ${l.h}px)`,
            backgroundImage: snowImage(l),
            backgroundSize: `${l.w}px ${l.h}px`,
            animationName: `ny-snow-${l.name}`,
            animationDuration: `${l.dur}s`,
          }}
        />
      ))}
    </div>
  );
}

// Гэрлэн чимэглэл (сайт): нэг нуман утас, 6 гэрэлтэй хээ хэвтээ давтагдана — дэлгэц хэр өргөн ч гэрэл сунаж
// гажихгүй. Гурван давхарга: утас ба бүдэг гэрлүүд; тэгш, сондгой гэрлүүдийн гэрэлтэлт — сүүлийн хоёр нь ээлжлэн
// бүдгэрнэ (зөвхөн opacity — SVG дахин зурагдахгүй, батерейд хөнгөн).
const LW = 140;
const LH = 26;
const LIGHT_COLORS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#e879f9", "#fb923c"];
const LIGHTS = LIGHT_COLORS.map((c, i) => {
  const t = (i + 1) / 7;
  return { x: LW * t, y: Number((3 + 28 * t * (1 - t)).toFixed(2)), c };
});
const svgImage = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LW}" height="${LH}" viewBox="0 0 ${LW} ${LH}">${body}</svg>`
  )}")`;
const LIGHTS_WIRE = svgImage(
  `<path d="M0 3Q${LW / 2} 17 ${LW} 3" fill="none" stroke="#64748b" stroke-width="1.2"/>` +
    LIGHTS.map(
      (l) =>
        `<rect x="${l.x - 1.4}" y="${l.y - 0.6}" width="2.8" height="3" rx=".6" fill="#334155"/>` +
        `<ellipse cx="${l.x}" cy="${l.y + 5}" rx="2.6" ry="3.6" fill="${l.c}" opacity=".3"/>`
    ).join("")
);
const litImage = (half: 0 | 1) =>
  svgImage(
    `<defs><filter id="g" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="2.2"/></filter></defs>` +
      LIGHTS.filter((_, i) => i % 2 === half)
        .map(
          (l) =>
            `<circle cx="${l.x}" cy="${l.y + 5}" r="4.5" fill="${l.c}" opacity=".75" filter="url(#g)"/>` +
            `<ellipse cx="${l.x}" cy="${l.y + 5}" rx="2.6" ry="3.6" fill="${l.c}"/>`
        )
        .join("")
  );
const LIGHTS_A = litImage(0);
const LIGHTS_B = litImage(1);

const LIGHTS_CSS = `
.ny-lights > div { position: absolute; inset: 0; background-repeat: repeat-x; background-size: ${LW}px ${LH}px; background-position: 50% 0; }
.ny-lights-a, .ny-lights-b { animation: ny-lights 1.6s ease-in-out infinite alternate; will-change: opacity; }
.ny-lights-b { animation-direction: alternate-reverse; }
@keyframes ny-lights { from { opacity: 1; } to { opacity: 0.1; } }
@media (prefers-reduced-motion: reduce) { .ny-lights-a, .ny-lights-b { animation: none; } }
`;

/** Унжсан гэрлэн чимэглэл (баярын өдрүүдэд) — байрлалыг className-ээр өгнө: «absolute inset-x-0 top-full» г.м */
export function NewYearLights({ className }: { className: string }) {
  const season = useNewYearSeason();
  if (!season) return null;
  return (
    <div aria-hidden data-new-year="lights" className={cn("ny-lights pointer-events-none desktop:hidden", className)} style={{ height: LH }}>
      <style>{LIGHTS_CSS}</style>
      <div style={{ backgroundImage: LIGHTS_WIRE }} />
      <div className="ny-lights-a" style={{ backgroundImage: LIGHTS_A }} />
      <div className="ny-lights-b" style={{ backgroundImage: LIGHTS_B }} />
    </div>
  );
}

/** Сайтын бүх хуудсанд (app/layout.tsx): цас, шинэ жилийн дуу. Утасны апп (/app) өөрийнхийгөө харуулна. */
export function SiteNewYear() {
  const pathname = usePathname();
  const season = useNewYearSeason();
  if (!season || pathname === "/app" || pathname.startsWith("/app/")) return null;
  return (
    <>
      <NewYearSnow />
      <NewYearMusic placement="corner" />
    </>
  );
}
