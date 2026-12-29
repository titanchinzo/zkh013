import { STRIDE, type HORSES } from "@/components/festive/scene/animals";
import { blend, blink, cheering, fist, rider, walking } from "@/components/festive/scene/moves";
import { at, clamp, curve, dot, during, ease, glow, line, loop, mix, poly, pulse, rand, shape, star, TAU, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Hold, type Look, type Pose } from "@/components/festive/scene/people";
import { GROUND, K, person } from "@/components/festive/scene/scene";

// Тулаантай зургуудын хуваалцах хэсэг: сэлэм, буу, буун дуу, дэлбэрэлт, мориноос буулгүй сэлэмдэх хоёр, буучид, их буу. Албан
// ёсны сайт, хүүхэд ч үзнэ: цус, цогцос байхгүй — дайсан зэвсгээ алдаж зугтана; нүүрээ далдалсан, аль ч улсын тэмдэггүй.

type Coat = keyof typeof HORSES;
/** Газар, шидэгдэх шороо, морины тоос: цастай ба хуурай */
export type Field = { shade: string; dirt: readonly string[]; puff: string };
export const SNOW: Field = { shade: "rgba(58,82,140,.26)", dirt: ["#ffffff", "#c9d8f3", "#8a7a6a"], puff: "255,255,255" };
export const STEPPE: Field = { shade: "rgba(60,46,20,.28)", dirt: ["#8a6a3c", "#b48c50", "#5e4526"], puff: "214,190,140" };

// ---------- Зэвсэг ----------

const BLADE = 47;
/** Сэлэм: (x, y) — бариул, angle — үзүүр нь хаашаа (0 — баруун, −π/2 — дээш); from — өмнөх өнцөг: савсан мөр нь цайрна */
export function sabre(c: Ctx, x: number, y: number, angle: number, from = angle, long = BLADE) {
  const sweep = clamp(angle - from, -2.2, 2.2);
  c.save();
  c.translate(x, y);
  if (Math.abs(sweep) > 0.1) {
    c.fillStyle = "rgba(255,255,255,.16)";
    for (let i = 0; i < 4; i++) {
      const a = angle - sweep * (1 - i / 4);
      c.beginPath();
      c.arc(0, 0, long, a, angle, sweep < 0);
      c.arc(0, 0, long * (0.34 + i * 0.1), angle, a, sweep > 0);
      c.closePath();
      c.fill();
    }
  }
  c.rotate(angle);
  c.scale(long / BLADE, 1);
  c.fillStyle = "#6f7a8d";
  shape(c, "M4 2.3 Q30 3.8 47 -8 Q30 0.8 4 0.2 Z");
  c.fillStyle = "#f4f8ff";
  shape(c, "M4 -1.8 Q30 -2.2 47 -8 Q30 2.2 4 1 Z");
  line(c, "#d9a63a", 2.2, [3.6, -3.6], [4.4, 0], [3, 4]);
  line(c, "#4a2c1a", 2.6, [-5, 0.6], [2.6, 0]);
  c.fillStyle = "#d9a63a";
  dot(c, -5.6, 0.8, 1.7);
  c.restore();
}

/** Эвэр нум: (x, y) — бариул, (nx, ny) — хөвчний онь; d — татсан хэмжээ */
export function warBow(c: Ctx, x: number, y: number, nx: number, ny: number, d: number) {
  const tips = [-1, 1].map((s): Pt => [x - 11 - d * 7, y + s * (43 - d * 4)]);
  c.strokeStyle = "#fff6e0";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(...tips[0]);
  c.lineTo(nx, ny);
  c.lineTo(...tips[1]);
  c.stroke();
  const half = (s: number): Pt[] => [[x, y], [x + 2.6, y + s * 10], [x + 1.6 - d * 2, y + s * 23], [x - 5 - d * 5, y + s * (34 - d * 2)], [x - 9 - d * 7, y + s * (39 - d * 3)], tips[s < 0 ? 0 : 1]];
  for (const [color, width] of [["#5b2c18", 3.4], ["#a8562c", 2]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    curve(c, half(-1));
    curve(c, half(1));
    c.stroke();
  }
  line(c, "#ffd34d", 3.6, [x + 0.6, y - 4], [x + 0.6, y + 4]);
}
export const arrow = (c: Ctx, x: number, y: number, long = 47) => {
  line(c, "#e8c98a", 1.2, [x, y], [x + long, y]);
  c.fillStyle = "#c22a34";
  poly(c, [[x, y - 0.4], [x + 7, y - 0.4], [x + 4, y - 2.4], [x - 2, y - 2.4]]);
  poly(c, [[x, y + 0.4], [x + 7, y + 0.4], [x + 4, y + 2.4], [x - 2, y + 2.4]]);
  c.fillStyle = "#59636f";
  poly(c, [[x + long, y - 1.8], [x + long + 5, y], [x + long, y + 1.8]]);
};

export type Gun = "old" | "modern";
/** Буу: (0, 0) — гохны бариул, баруун тийш онилсон; хуучны винтов эсвэл орчин үеийн автомат */
export function rifle(c: Ctx, kind: Gun) {
  if (kind === "old") {
    line(c, "#2f333b", 1.8, [-2, -2.6], [47, -2.6]);
    c.fillStyle = "#6f3f22";
    shape(c, "M-20 0.6 L-19.4 8 L-7 3.2 L4 2.4 L35 1 L35 -1.8 L-3 -2 L-8 -1.4 Z");
    c.fillStyle = "#a5683a";
    shape(c, "M-20 0.6 L-19.8 3 L-8 0.6 L35 -0.7 L35 -1.8 L-3 -2 L-8 -1.4 Z");
    for (const x of [16, 32]) line(c, "#c9a25e", 1.1, [x, -3.2], [x, 1.2]);
    line(c, "#59606b", 1.6, [-3, -3.2], [4, -3.2]);
    line(c, "#2f333b", 0.8, [45.6, -3], [45.6, -5]);
    return;
  }
  line(c, "#23262b", 1.8, [10, -2], [43, -2]);
  c.fillStyle = "#23262b";
  shape(c, "M-20 -1.6 L-20 6 L-16.4 6 L-8 2.4 L-6 8.6 L-2.6 8.6 L-2 2.4 L13 2.4 L13 -4.4 L-9 -4.4 L-9 -2.4 Z");
  shape(c, "M4 2 L10 2 Q11 8.4 15 13 L10.6 14.8 Q5.4 9 4 2 Z");
  shape(c, "M13 -4 L27 -3.8 L27 0.8 L13 1.8 Z", "#5a4630");
  line(c, "#4b5059", 0.9, [-8, -3.4], [12, -3.4]);
  line(c, "#23262b", 1.1, [37, -2], [37, -6]);
}

/** Нэг бөөн утаа: дугуйнуудынх нь зааг харагдахгүй */
function puffs(c: Ctx, color: string, list: readonly (readonly [x: number, y: number, r: number])[]) {
  c.fillStyle = color;
  c.beginPath();
  for (const [x, y, r] of list) {
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, TAU);
  }
  c.fill();
}

/** Буун дуу: s — буудсанаас хойшх секунд, dir — ам нь хаашаа (рад); галын хэл, утаа */
export function shot(c: Ctx, x: number, y: number, s: number, size = 1, dir = 0) {
  if (s < 0 || s > 1.6) return;
  c.save();
  c.translate(x, y);
  c.rotate(dir);
  c.scale(size, size);
  const q = s / 1.6;
  const far = 1 - (1 - q) ** 3;
  const cloud = (k: number, up: number) => [0, 1, 2, 3, 4, 5].map((i) => [5 + far * (9 + i * 4.6), (rand(i + 4) - 0.5) * 7 * far - q * q * 14 - up, (2 + far * (4 + rand(i + 2) * 3.4)) * k] as const);
  puffs(c, `rgba(214,220,232,${0.7 * (1 - q) * Math.min(1, s * 14)})`, cloud(1, 0));
  puffs(c, `rgba(255,255,255,${0.5 * (1 - q) * Math.min(1, s * 14)})`, cloud(0.66, 1.4));
  if (s < 0.1) {
    glow(c, 6, 0, 24, "rgba(255,214,120,.85)", "rgba(255,170,60,0)");
    c.fillStyle = "#ffb63d";
    poly(c, [[0, -2], [7, -5.4], [10, -1.8], [23, 0], [10, 1.8], [7, 5.4], [0, 2]]);
    c.fillStyle = "#fffbe0";
    poly(c, [[0, -1.2], [8, -1.8], [15, 0], [8, 1.8], [0, 1.2]]);
  }
  c.restore();
}

/** Ир ирээ мөргөлдөхөд үсрэх оч: s — секунд */
export function sparks(c: Ctx, x: number, y: number, s: number, size = 1) {
  if (s < 0 || s > 0.4) return;
  const q = s / 0.4;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  if (q < 0.5) {
    glow(c, 0, 0, 13 * (1 - q), "rgba(255,240,180,.9)", "rgba(255,200,90,0)");
    c.fillStyle = "#ffffff";
    star(c, 0, 0, 9 * (1 - q * 1.6), 0.3, 0.2, 4);
  }
  for (let i = 0; i < 9; i++) {
    const a = rand(i) * TAU;
    const near = q * 15 * (0.5 + rand(i + 3));
    const far = near + 4 * (1 - q);
    const drop = q * q * 9;
    line(c, `rgba(255,${200 + ((i * 17) % 50)},110,${1 - q})`, 0.9, [Math.cos(a) * near, Math.sin(a) * near + drop], [Math.cos(a) * far, Math.sin(a) * far + drop]);
  }
  c.restore();
}

/** Дэлбэрэлт: s — секунд, dirt — шидэгдэх цас, шороо; seed — хэлбэр нь */
export function blast(c: Ctx, x: number, y: number, s: number, size = 1, dirt = SNOW.dirt, seed = 0) {
  if (s < 0 || s > 2.6) return;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  // Газар дээрх хар толбо
  c.fillStyle = `rgba(50,46,52,${0.34 * (1 - clamp((s - 1.4) / 1.2)) * clamp(s * 8)})`;
  dot(c, 0, 0, 17, 3.2);
  // Утаа: дээш хөөрч, тэлж, сарнина
  const gone = s / 2.6;
  const up = 1 - (1 - gone) ** 2.6;
  const cloud = (k: number, dx: number, dy: number) => Array.from({ length: 8 }, (_, i) => [(rand(i + seed + 7) - 0.5) * 24 * (0.4 + up) + gone * 8 + dx, -5 - up * (15 + i * 4.6) + dy, (4 + up * (7 + rand(i + seed + 5) * 6)) * k] as const);
  puffs(c, `rgba(62,64,80,${0.7 * (1 - gone) * clamp(s * 9)})`, cloud(1, 0, 0));
  puffs(c, `rgba(128,132,148,${0.5 * (1 - gone) * clamp(s * 5)})`, cloud(0.62, -2.4, -3));
  if (s < 0.34) {
    const q = s / 0.34;
    glow(c, 0, -9, 42 * (0.6 + q * 0.6), `rgba(255,190,90,${0.85 * (1 - q)})`, "rgba(255,140,40,0)");
    c.fillStyle = `rgba(255,${150 + 60 * (1 - q)},50,${1 - q * q})`;
    star(c, 0, -8 - q * 9, 12 + q * 13, seed, 0.56, 9);
    c.fillStyle = `rgba(255,248,205,${1 - q})`;
    star(c, 0, -7 - q * 6, 7 + q * 7, seed + 0.4, 0.6, 8);
  }
  // Шидэгдсэн цас, хөлдүү шороо
  for (let i = 0; i < 20; i++) {
    const v = 0.55 + rand(i * 3 + seed) * 0.75;
    const a = -Math.PI / 2 + (rand(i * 5 + seed) - 0.5) * 2.1;
    const q = s / (0.75 + v * 0.42);
    if (q > 1) continue;
    c.fillStyle = dirt[i % dirt.length];
    dot(c, Math.cos(a) * v * 44 * q, Math.sin(a) * v * 106 * q * (1 - q) - 2, (1 + rand(i + seed + 1) * 1.7) * (1 - q * 0.4));
  }
  c.restore();
}

/** Алсад ар араасаа дэлбэрэх сум */
export function barrage(c: Ctx, w: number, t: number, field = SNOW) {
  const every = 5.6;
  for (let i = 0; i < Math.ceil(w / 150); i++) {
    const turn = t / every + rand(i + 3);
    const n = Math.floor(turn);
    blast(c, (i + rand(n * 7 + i)) * 150, 93, (turn - n) * every, 0.5, field.dirt, i + n);
  }
}

// ---------- Үйлдэл ----------

/** Тулааны гол мөч: [секунд, байрлал, ирний өнцөг, урагшилсан зай, морь цоройсон (0–1)] */
export type Beat = readonly [at: number, pose: Pose, blade?: number, shift?: number, rear?: number];
export type Moment = { pose: Pose; blade: number; shift: number; rear: number };
/** Гол мөчүүдийн хооронд зөөлөн шилжинэ: байрлал, ир, урагшилсан зай нь хамт */
export function act(t: number, beats: readonly Beat[]): Moment {
  let i = 0;
  while (i < beats.length - 1 && beats[i + 1][0] <= t) i++;
  const [a, b] = [beats[i], beats[Math.min(beats.length - 1, i + 1)]];
  const k = a === b ? 0 : ease((t - a[0]) / (b[0] - a[0]));
  const value = (n: 2 | 3 | 4) => mix(a[n] ?? 0, b[n] ?? 0, k);
  return { pose: k ? blend(a[1], b[1], k) : a[1], blade: value(2), shift: value(3), rear: value(4) };
}
/** Савсан мөрийг зурахад: ир нь хормын өмнө хаана байсан */
const TRAIL = 0.07;

/** Гараас мултарсан сэлэм: эргэлдэн нисээд газарт шаагдана; s — секунд, (x, y) — мултарсан цэг, far — хэр хол унах */
export function lost(c: Ctx, x: number, y: number, s: number, k: number, far = 22) {
  if (s < 0 || s > 2.9) return;
  const q = clamp(s / 0.85);
  c.globalAlpha = 1 - clamp((s - 2.3) / 0.6);
  at(c, x + far * q, mix(y, GROUND + 2 - 33 * k, q * q) - Math.sin(q * Math.PI) * 12, k, () => {
    const turn = mix(-1, 1.36 + TAU * 2, q);
    sabre(c, 0, 0, turn, q < 1 ? turn - 0.5 : turn, 40);
  });
  c.globalAlpha = 1;
}

// ---------- Морьтой сэлэмдэх хоёр ----------

/** Морин дээрээс тулалдах хүн; face — 1 баруун, −1 зүүн тийш, хооронд нь морио эргүүлж байгаа; blade — null бол зэвсэггүй, go — давхисан зай */
export function mounted(c: Ctx, look: Look, coat: Coat, x: number, y: number, k: number, face: number, m: Omit<Moment, "blade"> & { blade: number | null; from?: number }, t: number, go = 0, field = SNOW) {
  const { pose, blade, from, shift, rear } = m;
  const run = go !== 0;
  const phase = run ? go / (STRIDE.canter * k) : shift / (STRIDE.walk * k) + 0.12;
  c.save();
  c.translate(x + shift * Math.sign(face), y);
  c.fillStyle = field.shade;
  dot(c, rear * -8 * k * face, 1, (46 - rear * 12) * k, 5 * k);
  c.scale((Math.abs(face) < 0.16 ? 0.16 * (Math.sign(face) || 1) : face) * k, k);
  if (run)
    for (let j = 0; j < 6; j++) {
      const q = loop(phase + j / 6, 1);
      c.fillStyle = `rgba(${field.puff},${0.75 * (1 - q)})`;
      dot(c, -34 - q * 44 - (j % 2) * 12, -q * 15, 2.6 + q * 7.4);
    }
  const hold: Hold | null = blade === null ? null : (hx, hy) => sabre(c, hx, hy, blade, from);
  rider(c, look, coat, { phase, kind: run ? "canter" : "walk", rear: rear > 0.01 ? [rear, t * 1.5] : undefined }, { ...pose, hold: [hold ?? fist, fist] });
  c.restore();
}

// Өргөсөн сэлэм туузын дээд ирмэгээс (y = 0) гарч тасрахгүй байх ёстой: ирийг нь урагш налуулна (гараа урагш өргөвөл царайгаа халхална).
// Байрлалууд баруун тийш харсан хүнд; баруун гар (0) нь сэлэмтэй, зүүн гараараа жолоогоо барина
const REIN = [-0.05, -0.36, 0.56] as const;
const seat = (arm: readonly [number, number, number, number?], more: Pose = {}): Pose => ({ bow: 0.08, ...more, arms: [arm, REIN] });
const GUARD = seat([0.12, -0.3, 0.62]);
const WIND = seat([0.26, 0.66, -0.4], { twist: -0.42, look: 0.26, bow: -0.06 });
const HACK = seat([0.02, 0.34, 0.9], { twist: 0.2, bow: 0.24, shout: true });
const THROUGH = seat([-0.2, -0.42, 0.78], { twist: 0.4, bow: 0.34 });
const BLOCK = seat([0.06, 0.52, 0.66], { bow: -0.06, lean: -0.06 });
const LOW = seat([0, -0.24, 0.92], { twist: 0.16, bow: 0.22 });
const SWEPT = seat([0.5, 0.62, -0.1], { bow: -0.32, lean: -0.14, twist: -0.3, shout: true });
const AWAY = seat([0.02, -0.4, 0.5], { bow: 0.42, nod: -0.2 });
const HURRAH = seat([0.28, 0.88, -0.04], { bow: -0.02, shout: true });

/** Морьтой тулааны нэг давталт (секунд) */
export const DUEL = 9;
const HERO: Beat[] = [
  [0, GUARD, -0.9], [0.42, WIND, -2.5, -3], [0.72, HACK, -0.62, 0], [0.86, HACK, -0.5, 1], [1.05, THROUGH, 0.5, 3], [1.3, GUARD, -0.8, 3], [1.62, BLOCK, -0.5, 1, 0.12], [1.85, BLOCK, -0.36, 1, 0.2], [2.2, WIND, -2.3, 0], [2.5, LOW, 0.02, 3], [2.62, LOW, 0.08, 3], [2.8, THROUGH, 0.55, 4],
  [3.1, GUARD, -1.1, 0], [3.42, WIND, -2.7, 2, 0.32], [3.72, HACK, -0.55, 8], [3.98, THROUGH, 0.7, 8], [4.6, GUARD, -0.7, 5], [5.2, HURRAH, -0.4, 2, 0.48], [6.3, HURRAH, -0.52, 1, 0.55], [7, GUARD, -1.2], [DUEL, GUARD, -0.9],
];
const RIVAL: Beat[] = [
  [0, GUARD, -1], [0.44, WIND, -2.3, -3], [0.72, HACK, -0.75, 0], [0.86, HACK, -0.62, 1], [1.1, GUARD, -0.5, 2], [1.34, WIND, -2.6, 3], [1.62, HACK, -0.5, 6], [1.86, HACK, -0.3, 6], [2.16, GUARD, -0.6, 0], [2.5, LOW, 0.5, -1], [2.62, LOW, 0.56, -1], [2.85, GUARD, -0.3, -2],
  [3.2, WIND, -2.2, -1], [3.72, BLOCK, -0.9], [3.86, SWEPT, -1.6, -5, 0.3], [4.3, SWEPT, -1.6, -8, 0.85], [4.72, AWAY, 0, -8, 0.1], [DUEL, AWAY],
];
/** Ир мөргөлдөх мөч, газар */
const CLASHES = [[0.72, 1, 38], [1.62, -10, 26], [2.5, 3, 53], [3.72, 15, 29]] as const;
/** Дайсан зэвсгээ алдах, морио эргүүлэх, зугтах; дараагийнх нь давхин ирэх мөч */
const [LOSES, WHEELS, FLEES, GONE, NEXT] = [3.74, 4.45, 4.8, 6.8, 7.3];

/** Хоёр морьтон сэлэмдэнэ: манайх нь сэлмийг нь цохин унагаж, дайсан зугтана; удалгүй дараагийнх нь давхин ирнэ. w ≈ 100 */
export const duel = (hero: Look, coat: Coat, foe: Look, foeCoat: Coat, k = 0.55, field = SNOW, shift = 0) => (c: Ctx, time: number) => {
  const t = loop(time + shift, DUEL);
  const come = clamp((t - NEXT) / (DUEL - NEXT));
  const flee = clamp((t - FLEES) / (GONE - FLEES));
  if (t < GONE || come) {
    const far = come ? 1 - come : flee * flee;
    const rival = act(t, RIVAL);
    c.globalAlpha = 1 - clamp((far - 0.55) / 0.45);
    const face = come ? -1 : mix(-1, 1, during(t, WHEELS, WHEELS + 0.45));
    const m = come ? { pose: blend(AWAY, GUARD, ease(come * 2 - 1)), blade: mix(-1.9, -1, come), shift: 0, rear: 0 } : { ...rival, blade: t > LOSES ? null : rival.blade, from: act(t - TRAIL, RIVAL).blade };
    mounted(c, foe, foeCoat, 27 + far * 74, GROUND - 3 - far * 7, k * (1 - far * 0.4), face, m, time, come || flee ? (come ? come * 100 : 0.01 + far * 105) : 0, field);
    c.globalAlpha = 1;
  }
  lost(c, 14, 24, t - LOSES, k, 16);
  mounted(c, hero, coat, -27, GROUND + 3, k, 1, { ...act(t, HERO), from: act(t - TRAIL, HERO).blade }, time, 0, field);
  for (const [when, x, y] of CLASHES) sparks(c, x, y, t - when);
};

// ---------- Буучид ----------

const AIM: Pose = { turn: 0.84, bow: 0.08, nod: 0.12, tilt: 0.06, feet: [[0.04, -0.2, 0], [0.04, 0.16, 0]] };
export const KNEEL: Pose = { ...AIM, bow: 0.12, squat: 0.47, feet: [[0, -0.46, 0.1, 1.2], [0, 0.26, 0]] };
type Fire = { gun?: Gun; kneel?: boolean; flip?: boolean; /** Хэдэн секунд тутам, аль мөчүүдэд буудах */ every?: number; shots?: readonly number[] };

/** Онилж байгаа байрлал ба буу: s — сүүлд буудсанаас хойшх секунд */
function aiming(c: Ctx, look: Look, s: number, { gun = "old", kneel = false }: Fire): { pose: Pose; muzzle: Pt; turn: number } {
  const kick = s < 0.45 ? (1 - s / 0.45) ** 2 : 0;
  // Хуучны буу: буудсаны дараа замгаа татаж сумлана
  const bolt = gun === "old" ? pulse(s, 0.55, 1.35, 0.24) : 0;
  const [x, y, turn] = [16.5 - kick * 4.5, (kneel ? -64 : -87) - kick * 1.4 + bolt * 3, bolt * 0.2 - kick * 0.1];
  const on = (d: number, z: number) => [x + Math.cos(turn) * d, y + Math.sin(turn) * d, z] as const;
  const draw = () => { c.save(); c.translate(x, y); c.rotate(turn); rifle(c, gun); c.restore(); };
  const base = kneel ? KNEEL : AIM;
  return {
    pose: { ...base, bow: base.bow! - kick * 0.08, nod: base.nod! + bolt * 0.12, grab: [[x - bolt * 6 * Math.abs(Math.sin(s * 9)), y - bolt * 3, 8], on(19, 1)], touch: 1, hold: [draw, fist] },
    muzzle: [x + Math.cos(turn) * 47, y + Math.sin(turn) * 47 - 2.6],
    turn,
  };
}
/** Онилон буудах хүн: (x, y) — хөл нь */
export function shooter(c: Ctx, look: Look, x: number, y: number, k: number, time: number, fire: Fire = {}, field = SNOW) {
  const { every = 3.2, shots = [0.8], flip = false } = fire;
  const s = Math.min(9, ...shots.map((v) => loop(time - v, every)));
  at(c, x, y, k, () => {
    const { pose, muzzle, turn } = aiming(c, look, s, fire);
    person(c, look, 0, 0, 1, { ...pose, blink: s < 0.14 || blink(time, x) }, field.shade);
    if (fire.gun !== "modern") return shot(c, ...muzzle, s, 1, turn);
    // Автомат цуваагаар буудна: сум бүрийн гал, утаа тусдаа, гэрэлт сум нь гялс өнгөрнө
    for (const v of shots) shot(c, ...muzzle, loop(time - v, every), 0.72, turn);
    if (s < 0.13) line(c, `rgba(255,236,170,${0.9 - s * 5})`, 1.3, [muzzle[0] + 24 + s * 900, muzzle[1]], [muzzle[0] + 52 + s * 1000, muzzle[1]]);
  }, flip);
}
/** Буугаа хоёр гараараа бариад гүйх, зогсох байрлал дээр бууг нь нэмнэ */
export function armed(c: Ctx, look: Look, p: Pose, gun: Gun = "old"): Pose {
  const pose: Pose = { ...p, arms: [[-0.06, -0.56, 0.34], [-0.1, -0.2, 0.5]] };
  const [a, b] = [grip(look, pose, 0), grip(look, pose, 1)];
  return { ...pose, hold: [() => { c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); rifle(c, gun); c.restore(); }, fist] };
}

/** Бүлгийн тулааны нэг давталт; манайхан харвах, буудах мөч, сум нь дайсанд хүрэх мөч */
export const SIEGE = 7.4;
export const [FIRED, HIT] = [1.3, 1.85];
const STAGGER: Pose = { turn: 0.84, bow: -0.42, nod: -0.2, squat: 0.06, shout: true, arms: [[0.5, 0.5, 0.2], [0.5, 0.42, 0.3]], feet: [[0.06, -0.3, 0], [0.06, 0.02, 0.1, -0.2]] };

/** Дайсны зэвсэг: тулалдах нь (зүүн тийш харна), гүйх, байраа эзлэх байрлал, хаясан зүйл */
export type Kit = {
  fight: (c: Ctx, look: Look, x: number, y: number, t: number, i: number, field: Field) => void;
  run: (c: Ctx, look: Look, pose: Pose) => Pose;
  set: (c: Ctx, look: Look, i: number) => Pose;
  drop: (c: Ctx) => void;
};
/** Буу: урд нь өвдөглөсөн, ард нь зогсоо */
export const guns = (gun: Gun): Kit => ({
  fight: (c, look, x, y, t, i, field) => shooter(c, look, x, y, K, t, { gun, kneel: !i, flip: true, every: SIEGE, shots: i ? [0.25, 1.05] : [0.7] }, field),
  run: (c, look, pose) => armed(c, look, pose, gun),
  set: (c, look, i) => aiming(c, look, 9, { gun, kneel: !i }).pose,
  drop: (c) => rifle(c, gun),
});
/** Нисэж ирээд дэлбэрэх сум; s — дэлбэрснээс хойшх секунд */
const shell = (c: Ctx, s: number, field: Field) => {
  const fly = (s + 0.16) / 0.16;
  if (fly > 0 && fly < 1) line(c, "rgba(255,240,200,.9)", 1.6, [-26 - (1 - fly) * 60, GROUND - (1 - fly) * 84], [-26 - (1 - fly) * 44, GROUND - (1 - fly) * 62]);
  blast(c, -25, GROUND + 3, s, 0.92, field.dirt);
};

/** Дайсны хоёр: дэргэд нь strike (сум дэлбэрэх г.м) болоход зэвсгээ хаяад зугтана; дараа нь шинээр ирнэ. w ≈ 56 */
export const foes = (look: Look, kit = guns("old"), field = SNOW, strike = shell) => (c: Ctx, time: number) => {
  const t = loop(time, SIEGE);
  const one = (i: number) => {
    const [x, y] = i ? [11, GROUND - 2] : [-7, GROUND + 3];
    const late = i * 0.12;
    const s = t - HIT - late;
    if (s < 0) return kit.fight(c, look, x, y, t, i, field);
    // Хаясан зэвсэг
    if (s < 2.4) {
      const q = clamp(s / 0.6);
      c.globalAlpha = 1 - clamp((s - 1.8) / 0.6);
      at(c, x - 6 - q * 8, mix(y - 50, y - 2, q * q) - Math.sin(q * Math.PI) * 14, K, () => { c.rotate(q * (5.9 + i)); kit.drop(c); }, true);
      c.globalAlpha = 1;
    }
    if (s < 0.5) return at(c, x + ease(s * 2) * 4, y, K, () => person(c, look, 0, 0, 1, STAGGER, field.shade), true);
    const run = clamp((s - 0.5) / 1.7);
    if (run < 1) {
      const go = 4 + run * 66;
      c.globalAlpha = 1 - clamp((run - 0.6) / 0.4);
      person(c, look, x + go, y - run * 5, K * (1 - run * 0.16), { ...walking(look, K, go * 1.5, i, 1.35), bow: 0.3, arms: cheering(t * 1.6, i) }, field.shade);
      c.globalAlpha = 1;
      return;
    }
    // Дараагийнх нь бөхийн гүйж ирээд байраа эзэлнэ
    const come = clamp((t - 4.6 - late) / 1.6);
    if (!come) return;
    c.globalAlpha = clamp(come * 3);
    const go = (1 - come) * 62;
    const ready = during(t, 6.1 + late, 6.6 + late);
    at(c, x + go, y - (1 - come) * 4, K, () => {
      const p = kit.run(c, look, { ...walking(look, K, -go * 1.5, i, 1.3 * (1 - during(come, 0.85, 1))), bow: 0.34 });
      if (!ready) return person(c, look, 0, 0, 1, p, field.shade);
      const pose = kit.set(c, look, i);
      person(c, look, 0, 0, 1, { ...blend({ ...p, walk: undefined }, pose, ready), hold: ready > 0.5 ? pose.hold : p.hold }, field.shade);
    }, true);
    c.globalAlpha = 1;
  };
  one(1);
  one(0);
  strike(c, t - HIT, field);
};

// ---------- Их буу ----------

/** Хээрийн их буу: (0, 0) — дугуйны доорх газар; kick — ухралт (0–1) */
function cannon(c: Ctx, kick: number) {
  c.save();
  c.translate(-kick * 3, -kick * 1.4);
  c.fillStyle = "rgba(40,50,80,.24)";
  dot(c, -8, 1, 36, 4);
  line(c, "#4d5a3c", 4, [-3, -17], [-40, 0]);
  line(c, "#66764f", 1.6, [-3, -18], [-40, -1]);
  c.save();
  c.translate(-2, -25);
  c.rotate(-0.2);
  c.translate(-kick * 7, 0);
  c.fillStyle = "#3b4336";
  c.beginPath();
  c.roundRect(-15, -4, 30, 8, 2);
  c.fill();
  c.fillStyle = "#59654c";
  poly(c, [[12, -3], [47, -2], [47, 1.8], [12, 3]]);
  c.fillStyle = "#7d8a6c";
  poly(c, [[12, -3], [47, -2], [47, -1], [12, -1]]);
  c.fillStyle = "#3b4336";
  c.fillRect(44, -2.9, 5, 5.6);
  c.restore();
  // Хамгаалах хаалт
  c.fillStyle = "#6f7d5c";
  poly(c, [[5, -44], [10, -43], [12, -9], [6, -8]]);
  c.fillStyle = "#8a9974";
  poly(c, [[3.6, -44], [6, -44], [7.4, -8], [5, -8]]);
  // Дугуй
  c.strokeStyle = "#3a2a1c";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, -16, 15, 0, TAU);
  c.stroke();
  c.lineWidth = 1.7;
  c.strokeStyle = "#7a5634";
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI - kick * 0.2;
    c.moveTo(Math.cos(a) * 14, -16 + Math.sin(a) * 14);
    c.lineTo(-Math.cos(a) * 14, -16 - Math.sin(a) * 14);
  }
  c.stroke();
  c.fillStyle = "#c9a25e";
  dot(c, 0, -16, 3);
  c.restore();
}

const STAND: Pose = { turn: 0.8, feet: [[0.05, -0.1, 0], [0.05, 0.1, 0]] };
const RAISED: Pose = { ...STAND, arms: [[0.3, 0.84, -0.06], null], shout: true };
const ORDER: Pose = { ...STAND, bow: 0.1, arms: [[0, 0.1, 0.94], null], shout: true };
const WATCH: Pose = { ...STAND, arms: [[0.1, -0.7, 0.3], null] };
const SCOUT: Pose = { ...STAND, arms: [[0.1, -0.7, 0.3], [0.05, 0.3, 0.3]] };
const COMMAND: Beat[] = [[0, WATCH, -1], [0.55, RAISED, -0.24], [1.05, RAISED, -0.36], [1.3, ORDER, 0.02], [2.5, ORDER, 0], [3.1, SCOUT, 0.9], [5.6, SCOUT, 0.9], [6.4, WATCH, -1], [SIEGE, WATCH, -1]];
const DUCK: Pose = { turn: 0.84, squat: 0.44, bow: 0.4, nod: 0.3, blink: true, arms: [[-0.12, 0.32, 0.12], [-0.12, 0.32, 0.12]], feet: [[0, -0.44, 0.1, 1.2], [0, 0.24, 0]] };
const LOAD: Pose = { turn: 0.84, squat: 0.2, bow: 0.4, arms: [[0, -0.26, 0.72], [0, -0.26, 0.72]], feet: [[0.04, -0.22, 0], [0.04, 0.22, 0]] };
const FETCH: Pose = { ...LOAD, squat: 0.36, bow: 0.8, turn: 0.5, arms: [[-0.05, -0.8, 0.4], [-0.05, -0.8, 0.4]] };
const CREW: Beat[] = [[0, LOAD], [0.6, DUCK], [2, DUCK], [2.6, FETCH], [3.1, FETCH], [3.9, LOAD], [4.4, { ...LOAD, bow: 0.52, arms: [[0, -0.2, 0.94], [0, -0.2, 0.94]] }], [5, LOAD], [SIEGE, LOAD]];

/** Их буу, сэлмээрээ команд өгөх дарга, сумлагч. w ≈ 92; дэлбэрэлт нь foes-тэй нэг мөчид */
export const battery = (chief: Look, gunner: Look) => (c: Ctx, time: number) => {
  const t = loop(time, SIEGE);
  const s = t - FIRED;
  const kick = s > 0 && s < 0.9 ? (1 - s / 0.9) ** 2 : 0;
  const [a, from] = [act(t, COMMAND), act(t - TRAIL, COMMAND).blade];
  person(c, chief, -31, GROUND - 1, K, { ...a.pose, hold: [(x, y) => sabre(c, x, y, a.blade, from), null], open: "flat", blink: blink(time) }, SNOW.shade);
  at(c, 12, GROUND + 3, 1, () => cannon(c, kick));
  shot(c, 57 - kick * 9, GROUND - 32, s, 1.55, -0.2);
  const p = act(t, CREW).pose;
  const shell = t > 2.9 && t < 4.4;
  person(c, gunner, -13, GROUND + 5, K, { ...p, hold: shell ? [(x, y) => { line(c, "#d9a63a", 5, [x - 4, y + 1], [x + 9, y - 1]); line(c, "#8a8f9a", 4, [x + 10, y - 1.2], [x + 15, y - 2]); }, fist] : undefined }, SNOW.shade);
};

// ---------- Явган сэлэмдэх хоёр ----------

const FOOT: Pose = { turn: 0.84, squat: 0.07, bow: 0.1, feet: [[0.05, -0.2, 0], [0.05, 0.2, 0]], arms: [[0.1, -0.34, 0.6], [0.4, -0.5, -0.4]] };
const F_WIND: Pose = { ...FOOT, twist: -0.4, look: 0.24, bow: -0.06, arms: [[0.24, 0.68, -0.36], [0.2, -0.3, 0.5]], feet: [[0.05, -0.26, 0], [0.05, 0.14, 0.04]] };
const F_HACK: Pose = { ...FOOT, squat: 0.12, twist: 0.2, bow: 0.26, arms: [[0, 0.3, 0.9], [0.4, -0.5, -0.4]], feet: [[0.05, -0.3, 0.03, 0.5], [0.05, 0.32, 0]], shout: true };
const F_BLOCK: Pose = { ...FOOT, squat: 0.14, bow: -0.08, arms: [[0.06, 0.5, 0.64], [0.4, -0.3, -0.4]], feet: [[0.05, -0.32, 0], [0.05, 0.14, 0]] };
const F_POINT: Pose = { ...FOOT, squat: 0.02, arms: [[0.02, 0.02, 0.94], [0.36, -0.56, 0.02, 0.4]] };
const F_HURRAH: Pose = { turn: 0.6, arms: [[0.3, 0.84, -0.06], [0.42, -0.5, 0.02, 0.4]], shout: true };
const F_YIELD: Pose = { turn: 0.84, bow: -0.12, arms: [[0.32, 0.7, 0.3], [0.32, 0.7, 0.3]], feet: [[0.05, -0.2, 0], [0.05, 0.12, 0]] };
const F_BEG: Pose = { turn: 0.84, squat: 0.55, bow: 0.04, nod: -0.1, arms: [[0.3, 0.74, 0.3], [0.3, 0.74, 0.3]], feet: [[0, -0.5, 0.1, 1.3], [0, -0.46, 0.1, 1.3]] };
const BOUT = 9.6;
const WINNER: Beat[] = [[0, FOOT, -0.9], [0.5, F_WIND, -2.5, 1], [0.8, F_HACK, -0.6, 4], [1.2, FOOT, -0.7, 2], [1.6, F_BLOCK, -0.5, 0], [1.9, F_BLOCK, -0.4, 0], [2.3, F_WIND, -2.6, 2], [2.62, F_HACK, -0.4, 6], [2.9, { ...F_HACK, bow: 0.34 }, 0.6, 6], [3.6, F_POINT, -0.12, 3], [5.9, F_POINT, -0.12, 3], [6.5, F_HURRAH, -0.26, 0], [7.8, F_HURRAH, -0.38, 0], [8.5, FOOT, -1], [BOUT, FOOT, -0.9]];
const LOSER: Beat[] = [[0, FOOT, -1], [0.5, F_WIND, -2.3, 1], [0.8, F_HACK, -0.75, 4], [1.2, F_WIND, -2.6, 2], [1.6, F_HACK, -0.5, 5], [1.9, F_HACK, -0.3, 5], [2.3, FOOT, -0.8, 0], [2.62, F_BLOCK, -0.9, 0], [2.85, F_YIELD, -1.6, -4], [3.5, F_YIELD, 0, -4], [4, F_BEG, 0, -4], [5.6, F_BEG, 0, -4], [6.1, F_YIELD, 0, -4], [BOUT, F_YIELD, 0, -4]];

/** Явган хоёр сэлэмдэнэ: дайсан сэлмээ алдаж, гараа өргөн бууж өгөөд зугтана. w ≈ 64 */
export const bout = (hero: Look, foe: Look, field = SNOW, shift = 0) => (c: Ctx, time: number) => {
  const t = loop(time + shift, BOUT);
  const [run, come] = [clamp((t - 6.2) / 1.7), clamp((t - 8.1) / (BOUT - 8.1))];
  const rival = act(t, LOSER);
  if (come) {
    const go = (1 - come) * 58;
    c.globalAlpha = clamp(come * 3);
    at(c, 17 + go, GROUND + 1, K, () => person(c, foe, 0, 0, 1, { ...blend({ ...walking(foe, K, -go * 1.5, 1, 1.3), bow: 0.2, arms: [[0.24, 0.3, -0.2], null] }, FOOT, during(come, 0.8, 1)), hold: [(x, y) => sabre(c, x, y, mix(-2.7, -1, come)), null] }, field.shade), true);
  } else if (run < 1) {
    const go = run * 66;
    c.globalAlpha = 1 - clamp((run - 0.6) / 0.4);
    if (run) person(c, foe, 21 + go, GROUND + 1, K, { ...walking(foe, K, go * 1.5, 0, 1.35), bow: 0.26, arms: cheering(t * 1.5) }, field.shade);
    else at(c, 17 - rival.shift, GROUND + 1, K, () => person(c, foe, 0, 0, 1, { ...rival.pose, open: t > 2.7, blink: blink(time, 1), hold: t < 2.64 ? [(x, y) => sabre(c, x, y, rival.blade, act(t - TRAIL, LOSER).blade), fist] : undefined }, field.shade), true);
  }
  c.globalAlpha = 1;
  lost(c, 3, 40, t - 2.64, K, 26);
  const { pose, blade, shift: ahead } = act(t, WINNER);
  person(c, hero, -17 + ahead, GROUND + 3, K, { ...pose, blink: blink(time), hold: [(x, y) => sabre(c, x, y, blade, act(t - TRAIL, WINNER).blade), null] }, field.shade);
  for (const [when, x, y] of [[0.8, 1, 44], [1.6, 0, 40], [2.62, 2, 42]] as const) sparks(c, x, y, t - when, 0.9);
};
