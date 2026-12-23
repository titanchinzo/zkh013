// «Автобус» хэсэг: GPS төхөөрөмжөөс анхны байршил ирэх хүртэл «Тун удахгүй» — шинэ жилийн хөдөлгөөнт зураг (цастай
// шөнө, гэрэлтэй автобус зам дагуу явж, ард нь гацуур, цасан хүн, гэр өнгөрнө). Зураг SVG + CSS — гаднаас юу ч ачаалахгүй.
// Шинэ жилийн чимэглэл (гэрэл, малгай, хэлхээ, мэндчилгээ) зөвхөн баярын өдрүүдэд (lib/festive.ts) — бусад үед цастай
// замаар явж буй энгийн автобус. «Хөдөлгөөн багасгах» тохиргоотой утсанд хөдөлгөөнгүй.

import { isNewYearSeason } from "@/lib/festive";

const W = 360;

// Цасан ширхэг — санамсаргүй мэт боловч тогтмол (рендер бүрд ижил)
const FLAKES = Array.from({ length: 28 }, (_, i) => {
  const dur = 6 + ((i * 5) % 7);
  return { x: (i * 137.5) % W, r: 1 + ((i * 7) % 3) * 0.6, dur, delay: -((i * 1.7) % dur), dx: ((i % 5) - 2) * 7 };
});

// Тэнгэрт татсан гэрлэн чимэглэл: хоёр нуман утас, утас бүрд 6 гэрэл
const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6"];
const BULBS = [0, 180].flatMap((offset) =>
  [1, 2, 3, 4, 5].map((k) => {
    const t = k / 6;
    return { x: offset + 180 * t, y: 14 + 40 * t * (1 - t) };
  })
);

const STARS = [
  [28, 40], [70, 22], [118, 48], [160, 30], [214, 52], [250, 26], [300, 44], [338, 64], [96, 76], [190, 70],
];

const CSS = `
.ny-scene .ny-fall { animation: ny-fall linear infinite; }
@keyframes ny-fall { from { transform: translate(0, -10px); } to { transform: translate(var(--dx), 232px); } }
.ny-scene .ny-scroll { animation: ny-scroll 14s linear infinite; }
@keyframes ny-scroll { to { transform: translateX(-${W}px); } }
.ny-scene .ny-road { animation: ny-road .5s linear infinite; }
@keyframes ny-road { to { stroke-dashoffset: 26; } }
.ny-scene .ny-bob { animation: ny-bob .7s ease-in-out infinite; }
@keyframes ny-bob { 50% { transform: translateY(-1.6px); } }
.ny-scene .ny-spin { transform-box: fill-box; transform-origin: center; animation: ny-spin .55s linear infinite; }
@keyframes ny-spin { to { transform: rotate(360deg); } }
.ny-scene .ny-blink { animation: ny-blink 1.2s ease-in-out infinite; }
@keyframes ny-blink { 50% { opacity: .2; } }
.ny-scene .ny-twinkle { animation: ny-blink 2.6s ease-in-out infinite; }
.ny-scene .ny-puff { transform-box: fill-box; transform-origin: center; animation: ny-puff 1.4s ease-out infinite; }
@keyframes ny-puff { from { transform: translate(0, 0) scale(.4); opacity: .75; } to { transform: translate(-26px, -10px) scale(1.6); opacity: 0; } }
.ny-scene .ny-smoke { transform-box: fill-box; transform-origin: center; animation: ny-smoke 3s ease-out infinite; }
@keyframes ny-smoke { from { transform: translate(0, 0) scale(.5); opacity: .6; } to { transform: translate(6px, -22px) scale(1.5); opacity: 0; } }
.ny-scene .ny-beam { animation: ny-beam 1.6s ease-in-out infinite; }
@keyframes ny-beam { 50% { opacity: .25; } }
.ny-title { background: linear-gradient(90deg, #22c55e, #facc15, #ef4444, #22c55e); background-size: 300% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent; animation: ny-shine 6s linear infinite; }
@keyframes ny-shine { to { background-position: 300% 0; } }
@media (prefers-reduced-motion: reduce) { .ny-scene *, .ny-title { animation: none !important; } }
`;

/** Зам дагуух гацуур (цастай) */
function Pine({ x, y, s = 1, lights = false }: { x: number; y: number; s?: number; lights?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-2} y={-2} width={4} height={6} fill="#78350f" />
      <path d="M0 -36 L14 -14 L-14 -14 Z M0 -26 L17 -2 L-17 -2 Z" fill="#166534" />
      <path d="M0 -36 L6 -27 L-6 -27 Z M-8 -14 L8 -14 L5 -18 L-5 -18 Z" fill="#f8fafc" opacity={0.9} />
      {lights && (
        <>
          <path d="M-10 -10 Q0 -6 11 -12" fill="none" stroke="#fde68a" strokeWidth={0.6} />
          {[
            [-9, -10, 0], [-3, -8, 1], [3, -8.5, 2], [9, -11, 3], [-6, -20, 1], [0, -19, 3], [6, -21, 0],
          ].map(([cx, cy, c], i) => (
            <circle key={i} cx={cx} cy={cy} r={1.5} fill={BULB_COLORS[c]} className="ny-blink" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
          ))}
          <path d="M0 -42 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.6 -3.3 -1.9 -3.3 1.9 .8 -3.6 -2.8 -2.5 3.7 -.4 Z" fill="#facc15" />
        </>
      )}
    </g>
  );
}

function Snowman({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy={-8} r={9} fill="#f8fafc" />
      <circle cy={-22} r={6.5} fill="#f8fafc" />
      <rect x={-5} y={-33} width={10} height={6} rx={1} fill="#1f2937" />
      <rect x={-7} y={-28} width={14} height={2} fill="#1f2937" />
      <circle cx={-2.2} cy={-23.5} r={0.9} fill="#1f2937" />
      <circle cx={2.2} cy={-23.5} r={0.9} fill="#1f2937" />
      <path d="M0 -21.5 l5 1 -5 1 Z" fill="#f97316" />
      <path d="M-6 -16.5 h12 v2.5 h-12 Z M3 -14 h3 v6 h-3 Z" fill="#ef4444" />
    </g>
  );
}

/** Монгол гэр, яндангаас утаа гарна */
function Ger({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx={2} cy={-30} r={3} fill="#cbd5e1" className="ny-smoke" />
      <circle cx={2} cy={-30} r={3} fill="#cbd5e1" className="ny-smoke" style={{ animationDelay: "1.5s" }} />
      <rect x={0.5} y={-30} width={3} height={8} fill="#64748b" />
      <path d="M-22 -10 Q-20 -24 0 -26 Q20 -24 22 -10 Z" fill="#f8fafc" />
      <rect x={-22} y={-11} width={44} height={11} fill="#e2e8f0" />
      <path d="M-22 -8 h44" stroke="#ef4444" strokeWidth={1.4} />
      <rect x={-5} y={-9} width={10} height={9} fill="#ea580c" />
      <path d="M0 -9 v9" stroke="#9a3412" strokeWidth={0.8} />
    </g>
  );
}

/** Ард өнгөрөх зүйлс — хоёр давтагдаж тасралтгүй гүйнэ */
function Scenery({ party }: { party: boolean }) {
  return (
    <>
      <Pine x={22} y={162} s={0.9} />
      <Ger x={80} y={164} />
      <Pine x={140} y={160} s={1.15} lights={party} />
      <Pine x={168} y={163} s={0.75} />
      <Snowman x={228} y={165} />
      <Pine x={290} y={161} s={1} />
      <Pine x={322} y={164} s={0.7} lights={party} />
    </>
  );
}

function Bus({ party }: { party: boolean }) {
  return (
    <g transform="translate(118 126)">
      {/* Яндангийн утаа */}
      <circle cx={-4} cy={44} r={4} fill="#cbd5e1" className="ny-puff" />
      <circle cx={-4} cy={44} r={4} fill="#cbd5e1" className="ny-puff" style={{ animationDelay: ".7s" }} />
      {/* Гэрлийн туяа */}
      <path d="M120 36 L176 26 L176 50 Z" fill="#fde68a" opacity={0.45} className="ny-beam" />
      <g className="ny-bob">
        <rect x={0} y={0} width={122} height={46} rx={10} fill="#22c55e" />
        <path d="M0 32 H122 V36 Q122 46 112 46 H10 Q0 46 0 36 Z" fill="#15803d" />
        {/* Дээвэр дээрх цас */}
        <path d="M6 1 Q4 -5 12 -5 H110 Q118 -5 116 1 Q112 4 108 1 Q104 5 98 1 Q92 4 86 1 H16 Q11 4 6 1 Z" fill="#f8fafc" />
        {/* Цонхнууд, хаалга */}
        {[8, 31, 54, 77].map((x) => (
          <rect key={x} x={x} y={8} width={19} height={15} rx={3} fill="#dbeafe" />
        ))}
        <rect x={100} y={8} width={17} height={20} rx={3} fill="#bfdbfe" />
        <circle cx={119} cy={40} r={2.6} fill="#fde68a" />
        {party && (
          <g data-festive="bus">
            {/* Урд талын цэцгийн хэлхээ (гацуур) */}
            <circle cx={109} cy={36} r={5} fill="none" stroke="#166534" strokeWidth={2.4} />
            <circle cx={109} cy={31.5} r={1.4} fill="#ef4444" />
            {/* Дээврийн гэрлэн чимэглэл */}
            <path d="M8 4 Q22 9 36 4 T64 4 T92 4 T116 4" fill="none" stroke="#334155" strokeWidth={0.7} />
            {[12, 24, 36, 48, 60, 72, 84, 96, 108].map((x, i) => (
              <circle key={x} cx={x} cy={5.5 + (i % 2) * 1.2} r={1.9} fill={BULB_COLORS[i % 4]} className="ny-blink" style={{ animationDelay: `${(i % 3) * 0.4}s` }} />
            ))}
            {/* Өвлийн өвгөний малгай */}
            <g transform="translate(96 -6) rotate(14)">
              <path d="M0 0 Q8 -16 22 -10 L18 0 Z" fill="#ef4444" />
              <rect x={-2} y={-1} width={22} height={4} rx={2} fill="#f8fafc" />
              <circle cx={23} cy={-10} r={2.6} fill="#f8fafc" />
            </g>
          </g>
        )}
        <text x={56} y={41} textAnchor="middle" fontSize={7} fontWeight={700} fill="#f0fdf4" fontFamily="system-ui, sans-serif">
          013
        </text>
      </g>
      {/* Дугуйнууд */}
      {[26, 94].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={48} r={9} fill="#111827" />
          <g className="ny-spin">
            <circle cx={cx} cy={48} r={4.2} fill="#9ca3af" />
            <path d={`M${cx - 4} 48 H${cx + 4} M${cx} 44 V52`} stroke="#4b5563" strokeWidth={1.2} />
          </g>
        </g>
      ))}
    </g>
  );
}

export function BusComingSoon({ now }: { now: number }) {
  // Баярын өдрүүдэд (lib/festive.ts) мэндчилгээ
  const party = isNewYearSeason(now);
  return (
    <section className="space-y-5" aria-label="Тун удахгүй">
      <style>{CSS}</style>
      <div className="ny-scene overflow-hidden rounded-2xl border border-border shadow-lg">
        <svg
          viewBox={`0 0 ${W} 220`}
          className="block h-auto w-full"
          role="img"
          aria-label={party ? "Шинэ жилийн чимэглэлтэй автобус цастай замаар явж байна" : "Автобус цастай замаар явж байна"}
        >
          <defs>
            <linearGradient id="ny-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b1a33" />
              <stop offset="1" stopColor="#1e3a5f" />
            </linearGradient>
          </defs>
          <rect width={W} height={220} fill="url(#ny-sky)" />
          {STARS.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.4 : 0.9} fill="#e0f2fe" className="ny-twinkle" style={{ animationDelay: `${(i % 5) * 0.5}s` }} />
          ))}
          {/* Сар */}
          <circle cx={318} cy={34} r={14} fill="#fef9c3" />
          <circle cx={324} cy={29} r={12} fill="#13294a" />
          {/* Гэрлэн чимэглэл */}
          {party && (
            <g data-festive="sky">
              <path d="M0 14 Q90 34 180 14 T360 14" fill="none" stroke="#64748b" strokeWidth={0.8} />
              {BULBS.map((b, i) => (
                <ellipse key={i} cx={b.x} cy={b.y + 3} rx={2.4} ry={3.2} fill={BULB_COLORS[i % 4]} className="ny-blink" style={{ animationDelay: `${(i % 4) * 0.3}s` }} />
              ))}
            </g>
          )}
          {/* Цастай толгод */}
          <path d="M0 158 Q50 136 110 152 T230 146 T360 156 V220 H0 Z" fill="#dbe4ee" />
          <g className="ny-scroll">
            <Scenery party={party} />
            <g transform={`translate(${W} 0)`}>
              <Scenery party={party} />
            </g>
          </g>
          {/* Зам */}
          <rect y={170} width={W} height={32} fill="#334155" />
          <path d={`M0 171 H${W} M0 201 H${W}`} stroke="#e2e8f0" strokeWidth={1.5} />
          <path d={`M0 186 H${W + 30}`} stroke="#facc15" strokeWidth={2} strokeDasharray="14 12" className="ny-road" />
          <rect y={202} width={W} height={18} fill="#e2e8f0" />
          <Bus party={party} />
          {FLAKES.map((f, i) => (
            <circle
              key={i}
              cx={f.x}
              cy={0}
              r={f.r}
              fill="#ffffff"
              opacity={0.85}
              className="ny-fall"
              style={{ animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--dx" as string]: `${f.dx}px` }}
            />
          ))}
        </svg>
      </div>
      <div className="space-y-3 text-center">
        {party && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-3 py-1 text-xs font-semibold text-red-300">
            🎄 Шинэ оны мэнд хүргэе!
          </p>
        )}
        <h2 className="ny-title text-3xl font-extrabold">Тун удахгүй</h2>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">
          Автобусанд GPS төхөөрөмж суурилуулж байна. Удахгүй автобус хаана явж байгаа, буудалд хэдэн минутад ирэхийг эндээс харна.
        </p>
        <ul className="flex flex-wrap justify-center gap-2 pt-1 text-xs font-semibold text-foreground" aria-label="Удахгүй нэмэгдэх">
          {["🚌 Шууд байршил", "⏱ Буудал хүрэх хугацаа", "🔔 Ойртоход мэдэгдэнэ", "🗓 Хуваарь"].map((t) => (
            <li key={t} className="rounded-full border border-border bg-card px-3 py-1.5">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
