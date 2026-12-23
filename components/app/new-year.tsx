"use client";

import { useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { daysToNewYear, isNewYearSeason, newYearOf } from "@/lib/festive";

// Утасны аппын шинэ жилийн төрх — жил бүр баярын өдрүүдэд (lib/festive.ts) өөрөө асна: цас орно (нээсэн хэсэг, доод
// цэсний доор — уншихад саад болохгүй), дээд талд гэрлэн чимэглэл, доод цэсэн дээр цас, «Нүүр»-т шинэ он хүртэлх хоног.
// Компьютерийн апп-д харагдахгүй (desktop:hidden). «Хөдөлгөөн багасгах» тохиргоотой утсанд цас орохгүй, гэрэл анивчихгүй.

const subscribe = () => () => {};

/** Баярын өдрүүд эсэх — зөвхөн утсан дээр тооцно (сервер дээр false — hydration зөрөхгүй) */
export function useNewYearSeason() {
  return useSyncExternalStore(subscribe, () => isNewYearSeason(), () => false);
}

const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#e879f9"];

// Цас: тусдаа ширхэг бүрийг хөдөлгөхгүй — цасан хээтэй хоёр давхарга (хол, ойр) хээний өндрөөр доош гулсаж тасралтгүй
// давтагдана. Утсанд хөнгөн (зөвхөн transform, хоёрхон давхарга).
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

const CSS = `
.ny-snow-layer { position: absolute; left: 0; right: 0; background-repeat: repeat; animation: linear infinite; will-change: transform; }
${SNOW.map((l) => `@keyframes ny-snow-${l.name} { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(0, ${l.h}px, 0); } }`).join("\n")}
.ny-garland-b { animation: ny-garland 1.8s ease-in-out infinite alternate; will-change: opacity; }
@keyframes ny-garland { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ny-snow { display: none; } .ny-garland-b { animation: none; } }
`;

/** Унаж буй цас — нээсэн бүтэн дэлгэцийн хэсэг (чат г.м, z-50), доод цэс (z-40) дээгүүр биш */
export function NewYearSnow() {
  return (
    <div className="ny-snow pointer-events-none fixed inset-0 z-30 overflow-hidden desktop:hidden" aria-hidden data-new-year="snow">
      <style>{CSS}</style>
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

const GW = 390;
const GSPAN = GW / 3;
const GARLAND_BULBS = [0, 1, 2].flatMap((s) =>
  [1, 2, 3, 4, 5, 6].map((k) => {
    const t = k / 7;
    return { x: s * GSPAN + GSPAN * t, y: 3 + 16 * t * (1 - t) * 2 };
  })
);

/** Гэрлэн чимэглэлийн нэг төлөв: lit — аль хагас нь (тэгш/сондгой) асаалттай */
function GarlandFrame({ lit }: { lit: 0 | 1 }) {
  return (
    <svg viewBox={`0 0 ${GW} 24`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <path
        d={[0, 1, 2].map((s) => `M${s * GSPAN} 2 Q${s * GSPAN + GSPAN / 2} 18 ${(s + 1) * GSPAN} 2`).join(" ")}
        fill="none"
        stroke="#475569"
        strokeWidth={1}
      />
      {GARLAND_BULBS.map((b, i) => (
        <ellipse key={i} cx={b.x} cy={b.y + 3} rx={2.6} ry={3.6} fill={BULB_COLORS[i % BULB_COLORS.length]} opacity={i % 2 === lit ? 1 : 0.3} />
      ))}
    </svg>
  );
}

/**
 * Дээд талын гэрлэн чимэглэл — гурван нуман утас, утас бүрд 6 гэрэл, ээлжлэн анивчина. Гэрэл бүрийг тусад нь хөдөлгөхгүй
 * (SVG-г секунд бүр 60 удаа дахин зурж утасны батерейг иднэ) — хоёр бэлэн төлөвийг бүдгэрүүлж солино (зөвхөн opacity).
 */
export function NewYearGarland() {
  return (
    <div className="pointer-events-none relative -mx-4 -mt-6 mb-1 h-6 overflow-hidden desktop:hidden" aria-hidden data-new-year="garland">
      <style>{CSS}</style>
      <GarlandFrame lit={0} />
      <div className="ny-garland-b absolute inset-0 bg-background">
        <GarlandFrame lit={1} />
      </div>
    </div>
  );
}

/** Доод цэсний дээд ирмэг дээрх цас */
export function NavSnowCap() {
  return (
    <svg
      viewBox="0 0 390 10"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 -top-[7px] h-2.5 w-full desktop:hidden"
      aria-hidden
      data-new-year="nav"
    >
      <path
        d="M0 10 V6 Q10 1 22 5 T48 4 T76 6 T104 3 T132 6 T160 4 T190 6 T218 3 T246 5 T274 4 T302 6 T330 3 T358 5 T390 4 V10 Z"
        fill="#f1f5f9"
        opacity={0.92}
      />
    </svg>
  );
}

/** Жижиг гацуур — картын зурагт */
function Tree() {
  return (
    <svg viewBox="0 0 64 72" className="h-16 w-14 shrink-0" aria-hidden>
      <path d="M32 6 l3 6 6.5 .7 -4.9 4.4 1.4 6.4 -6 -3.4 -6 3.4 1.4 -6.4 -4.9 -4.4 6.5 -.7 Z" fill="#facc15" />
      <path d="M32 18 L48 40 H16 Z M32 30 L54 60 H10 Z" fill="#16a34a" />
      <path d="M20 40 Q32 46 44 38 M15 58 Q32 64 50 56" fill="none" stroke="#fde68a" strokeWidth={1.2} />
      {[
        [24, 41, 0], [32, 43, 1], [41, 39, 2], [18, 57, 3], [28, 60, 4], [38, 59, 0], [47, 56, 1],
      ].map(([cx, cy, c], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.4} fill={BULB_COLORS[c]} />
      ))}
      <rect x={28} y={60} width={8} height={8} rx={1} fill="#92400e" />
    </svg>
  );
}

const HIDE_KEY = (year: number) => `zkh-ny-card-${year}`;

/** «Нүүр»: шинэ он хүртэлх хоног (12-р сард), мэндчилгээ (1-р сард). Хаасан бол энэ баярт дахин гарахгүй. */
export function NewYearCard() {
  const [now] = useState(() => Date.now());
  const year = newYearOf(now);
  // Баярын өдрүүдэд л (утсан дээр) гарах тул localStorage-ийг шууд уншиж болно
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(HIDE_KEY(year)) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const days = daysToNewYear(now);
  const title =
    days === null ? `Шинэ ${year} оны мэнд хүргэе!` : days <= 1 ? `Өнөө шөнө шинэ ${year} он!` : `Шинэ ${year} он хүртэл ${days} хоног`;
  const text =
    days === null
      ? "Энэ жил эрүүл энх, амжилт бүтээлээр дүүрэн байхыг хүсье."
      : "Ирж буй шинэ оны баярын мэнд хүргэе! Эрүүл энх, амжилт хүсье.";
  const hide = () => {
    try {
      localStorage.setItem(HIDE_KEY(year), "1");
    } catch {}
    setHidden(true);
  };
  return (
    <section
      className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-red-500/30 bg-gradient-to-br from-emerald-950 via-emerald-900/70 to-red-950/80 p-4 desktop:hidden"
      aria-label="Шинэ оны мэнд"
    >
      <style>{CSS}</style>
      <Tree />
      <div className="min-w-0 flex-1">
        <p className="text-base font-extrabold text-white">🎄 {title}</p>
        <p className="mt-0.5 text-sm text-emerald-100/80">{text}</p>
      </div>
      <button
        onClick={hide}
        aria-label="Мэндчилгээг хаах"
        className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full text-white/60 active:bg-white/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </section>
  );
}
