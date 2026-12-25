import { dot, fade, loop, rand, type Ctx } from "@/components/festive/scene/pen";
import { drawPerson, type Look, type Pose } from "@/components/festive/scene/people";
import { BUILDS } from "@/components/festive/scene/skeleton";

// Баярын үзэгдэл: доод ирмэгээрээ газартай, урт тууз — сайтын нүүрний доод хэсэгт, аппын мэндчилгээний дээд талд. Өндөр нь
// үргэлж 120 нэгж, газар нь GROUND дээр; өргөн нь дэлгэцээ дагана: өргөн байх тусам олон «тоглолт» (act) багтана.

export const HEIGHT = 120;
export const GROUND = 101;

export type Env = {
  /** Төрийн далбаа (240 × 120), ачаалж амжаагүй бол null */
  flag: CanvasImageSource | null;
  /** Үзэгдлийн өөрийн зураг (Scene.picture) */
  picture: CanvasImageSource | null;
  /** Баярын он (Цагаан сарын амьтан) */
  year: number;
  /** Карт дотор — тэнгэр нь хамт зурагдана; сайтын нүүрэнд гэрэл зургийн дээр тул зөвхөн газар, дүрүүд */
  card: boolean;
};

/** Нэг тоглолт: x = 0 — эзлэх зайныхаа голд. rank — бага нь түрүүлж багтана. side — дэлгэцийн төв баруун талд нь бол 1, зүүнд бол −1.
 *  still — хөдлөхгүй эд зүйлс, live — хүмүүс, over — хүмүүсийн урдуур гарах хөдлөхгүй зүйлс (ширээ, өвс) */
export type Act = {
  w: number;
  rank: number;
  still?: (c: Ctx, env: Env, side: 1 | -1) => void;
  live?: (c: Ctx, t: number, env: Env, side: 1 | -1) => void;
  over?: (c: Ctx, env: Env, side: 1 | -1) => void;
};

type Moving = (c: Ctx, w: number, t: number, env: Env) => void;

export type Scene = {
  /** Зөвхөн карт дотор */
  sky?: (c: Ctx, w: number, env: Env) => void;
  /** Хөдлөхгүй газар, алсын дүр зураг */
  ground: (c: Ctx, w: number, env: Env) => void;
  acts: Act[];
  /** Ачаалж Env.picture-ээр өгөх зураг, зурах хэмжээ нь (px) */
  picture?: { src: string; w: number; h: number };
  /** Картын голд тоглолтгүй үлдээх зай */
  middle?: number;
  /** Бүх өргөнөөр хөдлөх зүйлс (t — секунд): back — газрын ард (нар, шувуу), mid — тоглолтын ард, front — урд нь */
  back?: Moving;
  mid?: Moving;
  front?: Moving;
  /** «Хөдөлгөөн багасгах» тохиргоотой үед зогсох мөч */
  pose?: number;
};

export type Placed = { act: Act; x: number };

/** Багтах тоглолтуудыг жигд зайтай байрлуулна. hole — голд нь хоосон үлдээх зай (сайтын зургийн цэгүүд, мэдээний гарчиг) */
export function place(acts: Act[], w: number, hole = 0): Placed[] {
  const sides = hole ? [{ from: 0, room: (w - hole) / 2 }, { from: (w + hole) / 2, room: (w - hole) / 2 }] : [{ from: 0, room: w }];
  const taken = sides.map(() => [] as Act[]);
  const left = sides.map((s) => s.room - 8);
  for (const act of [...acts].sort((a, b) => a.rank - b.rank)) {
    // Илүү зайтай талд нь
    const side = left.indexOf(Math.max(...left));
    if (act.w > left[side] && taken.some((list) => list.length)) continue;
    taken[side].push(act);
    left[side] -= act.w + 6;
  }
  return sides.flatMap(({ from, room }, i) => {
    const list = acts.filter((act) => taken[i].includes(act));
    const gap = (room - list.reduce((sum, act) => sum + act.w, 0)) / (list.length + 1);
    let x = from;
    return list.map((act) => {
      x += gap + act.w;
      // Талдаа багтахгүй ганц тоглолт дэлгэцийн захад тасрахгүй, гол руугаа шахагдана
      const half = Math.min(w, act.w) / 2;
      return { act, x: Math.min(Math.max(x - act.w / 2, half), w - half) };
    });
  });
}

/** Урд эгнээний хүний хэмжээ: эрэгтэй хүний өндөр 72 нэгж. Хүүхэд биеэрээ намхан тул мөн адил */
export const K = 0.72;

/** Нэг хүн: (x, y) — хөл нь, k — хэмжээ */
export function person(c: Ctx, look: Look, x: number, y: number, k: number, pose: Pose = {}, shadow = "rgba(20,30,60,.24)") {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  if (!pose.ride) {
    const { limb, leg } = BUILDS[look.build];
    const up = Math.max(0.35, 1 - (pose.jump ?? 0) / 55);
    // Алхаж байхад сүүдэр нь хөлтэйгөө хамт сунана
    const long = pose.walk === undefined ? 0 : Math.abs(Math.cos(pose.walk * Math.PI * 2)) * leg[0] * 0.5 * (pose.pace ?? 1);
    c.fillStyle = shadow;
    dot(c, (pose.sway ?? 0) * 30, 0.5, (12 + limb * 7 + long) * up, (2.6 + limb * 1.6) * up);
  }
  drawPerson(c, look, pose);
  c.restore();
}

// ---------- Газар ----------

/** Долгиотой ирмэг: [дээд y, хэлбэлзэл, долгионы урт, үе] */
export function ridge(c: Ctx, w: number, color: string | CanvasGradient, y: number, amp: number, long: number, phase: number) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, HEIGHT + 1);
  for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y + Math.sin(x / long + phase) * amp + Math.sin(x / (long * 0.41) + phase * 2.3) * amp * 0.35);
  c.lineTo(w, HEIGHT + 1);
  c.closePath();
  c.fill();
}

export function snowfield(c: Ctx, w: number) {
  ridge(c, w, fade(c, 0, 78, 0, HEIGHT, "#c9d8f3", "#aac0e8"), 88, 5, 90, 0.7);
  ridge(c, w, fade(c, 0, 90, 0, HEIGHT, "#ffffff", "#d5e2f8"), 95, 2.6, 62, 2.2);
}

export function meadow(c: Ctx, w: number, back = "#4f9d5a", from = "#8ad06c", to = "#4fa656") {
  ridge(c, w, back, 85, 6, 105, 1.4);
  ridge(c, w, fade(c, 0, 90, 0, HEIGHT, from, to), 94, 2.4, 70, 0.4);
}

/** Алсын уулс; snow — оройдоо цастай */
export function mountains(c: Ctx, w: number, color: string, tall: number, step: number, snow?: string, base = 92, seed = 1) {
  for (let i = 0, x = -step * 0.4; x < w + step; i++, x += step * (0.7 + rand(i + seed) * 0.45)) {
    const h = tall * (0.62 + rand(i * 3 + seed) * 0.5);
    const half = step * (0.6 + rand(i * 7 + seed) * 0.3);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - half, base + 1);
    c.quadraticCurveTo(x - half * 0.35, base - h * 0.55, x, base - h);
    c.quadraticCurveTo(x + half * 0.4, base - h * 0.5, x + half, base + 1);
    c.fill();
    if (!snow) continue;
    c.fillStyle = snow;
    c.beginPath();
    c.moveTo(x, base - h - 0.4);
    c.quadraticCurveTo(x + half * 0.16, base - h * 0.82, x + half * 0.27, base - h * 0.66);
    c.lineTo(x + half * 0.1, base - h * 0.74);
    c.lineTo(x, base - h * 0.62);
    c.lineTo(x - half * 0.1, base - h * 0.75);
    c.lineTo(x - half * 0.23, base - h * 0.68);
    c.quadraticCurveTo(x - half * 0.14, base - h * 0.84, x, base - h - 0.4);
    c.fill();
  }
}

export function sky(c: Ctx, w: number, ...colors: string[]) {
  c.fillStyle = fade(c, 0, 0, 0, 98, ...colors);
  c.fillRect(0, 0, w, HEIGHT);
}
export function stars(c: Ctx, w: number, n = 40, low = 60) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(255,255,255,${0.35 + rand(i + 9) * 0.6})`;
    dot(c, rand(i) * w, rand(i + 50) * low, 0.35 + rand(i + 99) * 0.55);
  }
}

/** Жагсаал, уралдаан: зүүнээс баруун тийш урсаж, тасралтгүй эргэнэ (өргөн дэлгэцэнд хэд хэдэн цуваа). items — [байрлал, зурах], long — цувааны урт */
export function stream(w: number, t: number, speed: number, items: readonly (readonly [number, (x: number) => void])[], long: number, margin = 60) {
  const lap = Math.max(long + 40, w + margin * 2);
  const groups = Math.max(1, Math.floor(lap / (long * 1.08)));
  for (const [at, draw] of items)
    for (let i = 0; i < groups; i++) {
      const x = loop(at + (i * lap) / groups + t * speed, lap) - margin;
      if (x < w + margin) draw(x);
    }
}
