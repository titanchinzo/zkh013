"use client";

import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { useFestive } from "@/lib/use-festive";
import { FestiveMusic } from "@/components/festive/music";
import { THEMES, type SkyLayer } from "@/components/festive/themes";
import { cn } from "@/lib/utils";

// Баярын чимэглэл — апп, сайтын хуваалцах хэсэг: тэнгэрт хөдлөх давхарга (цас, дэлбээ, бөмбөлөг, үүл…), салют, унжсан
// чимэглэл. Аль баяр, хэзээ: lib/festive.ts; зураг, өнгө: themes.ts; утасны аппын бусад хэсэг: app.tsx. Батерейд хөнгөн
// байлгахын тулд ширхэг бүрийг биш, давтагдах хээтэй давхаргыг бүхэлд нь хөдөлгөнө (зөвхөн transform, opacity).
// «Хөдөлгөөн багасгах» тохиргоотой бол тэнгэр хоосон, чимэглэл хөдлөхгүй.
// Компьютерийн апп өдөржин нээлттэй тул тэнд секундэд 30 удаа л шилжинэ: удаан хөдөлгөөнд нүдэнд ялгагдахгүй атлаа
// процессор, видео картын ачаалал 3 дахин бага (144 Гц дэлгэцэнд хэмжсэн). Утсанд хэрэглэхгүй — iPhone steps()-ийг
// видео картаар биш, үндсэн процессороор тооцдог.
const DESKTOP_FPS = 30;
const desktopSteps = (selector: string, seconds: number) =>
  `html[data-desktop-app] ${selector} { animation-timing-function: steps(${Math.round(seconds * DESKTOP_FPS)}); }`;

const SKY_CSS = `
.bayar-sky-layer { position: absolute; background-repeat: repeat; animation: bayar-sky linear infinite; will-change: transform; }
@keyframes bayar-sky { to { transform: translate3d(var(--dx), var(--dy), 0); } }
html[data-desktop-app] .bayar-sky-layer { animation-timing-function: steps(var(--frames)); }
.bayar-burst { position: absolute; translate: -50% -50%; background: center / contain no-repeat; opacity: 0; animation: bayar-burst 7s ease-out infinite; }
@keyframes bayar-burst { 0% { transform: scale(.05); opacity: 0; } 3% { opacity: 1; } 18% { transform: scale(1); opacity: .9; } 30%, 100% { transform: translateY(14px) scale(1.06); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .bayar-sky { display: none; } }
`;

function skyStyle({ src, w, h, dur, x, y, top }: SkyLayer): CSSProperties {
  // Нэг хээгээр гулсахад захаасаа хоосон харагдахгүйн тулд хөдөлж ирэх тал руугаа нэг хээгээр илүү
  return {
    backgroundImage: `url(${src})`,
    backgroundSize: `${w}px ${h}px`,
    left: x === 1 ? -w : 0,
    width: x ? `calc(100% + ${w}px)` : "100%",
    top: top ?? (y === 1 ? -h : 0),
    height: top === undefined ? `calc(100% + ${h}px)` : h,
    animationDuration: `${dur}s`,
    "--frames": dur * DESKTOP_FPS,
    "--dx": `${(x ?? 0) * w}px`,
    "--dy": `${(y ?? 0) * h}px`,
  } as CSSProperties;
}

// Салют — голын бичгийг тойрсон: өнгө, байрлал (%), хэмжээ (px), эхлэх хугацаа (с)
const BURSTS = [
  ["gold", 14, 24, 200, 0],
  ["red", 85, 20, 230, 1.4],
  ["blue", 30, 14, 160, 2.8],
  ["gold", 93, 48, 160, 4.2],
  ["red", 6, 52, 170, 5.6],
] as const;

/** Тэнгэр — товшилтод саад болохгүй; цэс (z-40, z-50), нээсэн бүтэн дэлгэцийн хэсгийн доор. fireworks — баярын өдрөө салюттай */
export function FestiveSky({ fireworks }: { fireworks: boolean }) {
  const festive = useFestive();
  if (!festive) return null;
  const theme = THEMES[festive.id];
  return (
    <div className="bayar-sky pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden data-bayar="sky">
      <style>{SKY_CSS}</style>
      {theme.sky.map((layer) => (
        <div key={layer.src} className="bayar-sky-layer" style={skyStyle(layer)} />
      ))}
      {fireworks &&
        theme.fireworks &&
        festive.today &&
        BURSTS.map(([color, left, top, size, delay]) => (
          <div
            key={delay}
            className="bayar-burst"
            style={{ backgroundImage: `url(/holiday/burst-${color}.svg)`, left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${delay}s` }}
          />
        ))}
    </div>
  );
}

const GARLAND_CSS = `
.bayar-garland-layer { position: absolute; inset: 0; background-repeat: repeat-x; background-position: 50% 0; }
.bayar-blink { animation: bayar-blink 1.6s ease-in-out infinite alternate; will-change: opacity; }
.bayar-blink:last-child { animation-direction: alternate-reverse; }
@keyframes bayar-blink { from { opacity: 1; } to { opacity: .1; } }
.bayar-swing { inset: 0 -12px; transform-origin: 50% 0; animation: bayar-swing 3.6s ease-in-out infinite alternate; will-change: transform; }
@keyframes bayar-swing { from { transform: skewX(-5deg); } to { transform: skewX(5deg); } }
.bayar-shine { width: 180px; right: auto; background-image: linear-gradient(90deg, transparent, rgba(255,244,200,.55), transparent); background-size: 100% 100%; animation: bayar-shine 9s linear infinite; }
@keyframes bayar-shine { from { transform: translateX(-180px); } 55%, to { transform: translateX(100vw); } }
${desktopSteps(".bayar-blink", 1.6)}
${desktopSteps(".bayar-swing", 3.6)}
${desktopSteps(".bayar-shine", 9 * 0.55)}
@media (prefers-reduced-motion: reduce) { .bayar-blink, .bayar-swing { animation: none; } .bayar-shine { display: none; } }
`;

/** Унжсан чимэглэл — байрлалыг className-ээр өгнө: «absolute inset-x-0 top-full» г.м. Дэлгэц хэр өргөн ч хээ нь сунахгүй */
export function FestiveGarland({ className }: { className: string }) {
  const festive = useFestive();
  if (!festive) return null;
  const { src, w, h, blink, move } = THEMES[festive.id].garland;
  const image = (url: string) => ({ backgroundImage: `url(${url})`, backgroundSize: `${w}px ${h}px` });
  return (
    <div aria-hidden data-bayar="garland" className={cn("pointer-events-none overflow-hidden", className)} style={{ height: h }}>
      <style>{GARLAND_CSS}</style>
      <div className={cn("bayar-garland-layer", move === "swing" && "bayar-swing")} style={image(src)} />
      {move === "shine" && <div className="bayar-garland-layer bayar-shine" />}
      {blink?.map((url) => (
        <div key={url} className="bayar-garland-layer bayar-blink" style={image(url)} />
      ))}
    </div>
  );
}

/** Сайт, админы бүх хуудсанд (app/layout.tsx): тэнгэр, баярын дуу; салют нүүр хуудсанд. Апп (/app), тоглоом (/togloom) өөрсдийнхөө. */
export function SiteFestive() {
  const pathname = usePathname();
  if (pathname === "/app" || pathname.startsWith("/app/") || pathname === "/togloom") return null;
  return (
    <>
      <FestiveSky fireworks={pathname === "/"} />
      <FestiveMusic placement="corner" />
    </>
  );
}
