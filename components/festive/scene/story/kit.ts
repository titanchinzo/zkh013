import { STRIDE, type HORSES } from "@/components/festive/scene/animals";
import { blink, idle, rider } from "@/components/festive/scene/moves";
import { at, clamp, dot, ease, fade, glow, line, loop, mix, poly, rand, replay, shape, star, TAU, tone, veil, type Box, type Ctx, type Pt } from "@/components/festive/scene/pen";
import type { Look, Pose } from "@/components/festive/scene/people";
import { cloud, flame, ger, grass } from "@/components/festive/scene/props";
import { HEIGHT, K, meadow, mountains, person, sky, snowfield, stars, type Act, type Env, type Scene } from "@/components/festive/scene/scene";
import { palace, soyombo } from "@/components/festive/scene/winter";

// Түүхийн бүлгүүдийн зургууд (stories.ts) хуваалцах хэсэг: тал, цаст тал, Хүрээ, талбай, танхим, гэрийн дотор; сүм, сэнтий, туг,
// түүдэг, бичиг; бөөн хүмүүс. Эдгээр зураг зөвхөн карт дотор гардаг тул тэнгэр нь үргэлж хамт зурагдана.

/** Хөрсний өнгөнд таарсан сүүдэр */
export const SHADE = { snow: "rgba(58,82,140,.26)", grass: "rgba(20,50,40,.24)", dry: "rgba(60,46,20,.28)", floor: "rgba(40,14,10,.32)", night: "rgba(4,6,24,.42)" } as const;

export type Backdrop = Required<Pick<Scene, "sky" | "ground">>;
/** Голд нь тавих гол үйл явдал; w — эзлэх өргөн (утасны картад 208 нэгж багтана) */
export const main = (w: number, act: Omit<Act, "w" | "rank">): Act => ({ w, rank: 1, ...act });
/** Өргөн дэлгэцэнд л багтах хажуугийнх */
export const side = (rank: number, w: number, act: Omit<Act, "w" | "rank">): Act => ({ w, rank: rank + 1, ...act });

// ================= Гадаа =================

type Hills = readonly [color: string, tall: number, step: number, snow?: string];
type Land = {
  sky: readonly string[];
  far?: Hills;
  near?: Hills;
  /** Цас эсвэл өвстэй газар: [ард, дээд, доод] өнгө */
  ground: "snow" | readonly [string, string, string];
  tuft?: string;
  clouds?: readonly [string, string];
  /** Оддын доод хязгаар */
  stars?: number;
  /** Шөнийн цас: бүхэлд нь бараантуулна */
  dim?: string;
  seed?: number;
  /** Тэнгэрт, газар дээр нэмж зурах хөдлөхгүй зүйлс */
  heaven?: (c: Ctx, w: number) => void;
  deco?: (c: Ctx, w: number, env: Env) => void;
};
export const land = ({ sky: colors, far, near, ground, tuft, clouds, stars: low, dim, seed = 5, heaven, deco }: Land): Backdrop => ({
  sky: (c, w) => {
    sky(c, w, ...colors);
    if (low) stars(c, w, Math.round(w / 5), low);
    heaven?.(c, w);
    if (clouds) {
      cloud(c, w * 0.17, 25, 52, ...clouds);
      cloud(c, w * 0.86, 18, 42, ...clouds);
    }
    if (far) mountains(c, w, far[0], far[1], far[2], far[3], 93, seed);
    if (near) mountains(c, w, near[0], near[1], near[2], near[3], 94, seed + 8);
  },
  ground: (c, w, env) => {
    if (ground === "snow") snowfield(c, w);
    else meadow(c, w, ...ground);
    if (tuft) for (let i = 0, x = 5; x < w; i++, x += 13 + rand(i) * 18) grass(c, x, 107 + rand(i + 2) * 9, 6, tuft);
    deco?.(c, w, env);
    if (dim) shadeOver(c, w, dim);
  },
});
/** Энэ давхарт аль хэдийн зурсан зүйлсийг бүхэлд нь өнгөөр бүрхэнэ (шөнө, үдэш) */
function shadeOver(c: Ctx, w: number, color: string) {
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = color;
  c.fillRect(-w, -20, w * 3, HEIGHT + 40);
  c.globalCompositeOperation = "source-over";
}

const SUMMER: Land = { sky: ["#1f7fe0", "#74c0f7", "#e6f7ff"], clouds: ["#ffffff", "#d6ecfb"], far: ["#7aa7c9", 38, 130], near: ["#5f9a6e", 22, 100], ground: ["#5fa04e", "#a5d65f", "#58a64b"], tuft: "#4d9a3f" };
const AUTUMN: Land = { sky: ["#2a68b4", "#8bbde8", "#ffe6bd"], clouds: ["#ffffff", "#e7e6ee"], far: ["#8b9cc0", 44, 140, "#fbf6ea"], near: ["#a08a58", 22, 100], ground: ["#a8924a", "#d6b356", "#a5833a"], tuft: "#8f7a2e" };
const SUNSET: Land = { sky: ["#2b1f5c", "#b1506e", "#ffb861"], far: ["#6b4a78", 40, 130], near: ["#4f3b5c", 22, 96], ground: ["#6b4c46", "#b07f4c", "#6d4a3a"], tuft: "#6a4a30" };
const NIGHT: Land = { sky: ["#070d2e", "#16265c", "#3b4a86"], stars: 64, far: ["#22305f", 46, 130], near: ["#182348", 26, 96], ground: ["#131d3c", "#2a3d64", "#141d3a"], tuft: "#33496f" };
const WINTER: Land = { sky: ["#2f63b8", "#8fb8ea", "#fbe6cc"], far: ["#7fa3d2", 46, 120, "#ffffff"], near: ["#8fa9dc", 24, 84, "#f4f8ff"], ground: "snow" };
const FROST_NIGHT: Land = { sky: ["#0a1238", "#233370", "#5c6cae"], stars: 60, far: ["#33427c", 40, 120, "#8fa0d8"], ground: "snow", dim: "rgba(22,32,98,.46)" };
/** Бэлэн газрууд; нэмэлт өгвөл түүгээр нь солино */
export const summer = (more: Partial<Land> = {}) => land({ ...SUMMER, ...more });
export const autumn = (more: Partial<Land> = {}) => land({ ...AUTUMN, ...more });
export const sunset = (more: Partial<Land> = {}) => land({ ...SUNSET, ...more });
export const night = (more: Partial<Land> = {}) => land({ ...NIGHT, ...more });
export const winter = (more: Partial<Land> = {}) => land({ ...WINTER, ...more });
export const frostNight = (more: Partial<Land> = {}) => land({ ...FROST_NIGHT, ...more });

/** Сар: k — хэдий хэмжээний хавирга (1 — тэргэл) */
export function moon(c: Ctx, x: number, y: number, r: number, k = 1) {
  glow(c, x, y, r * 3.4, "rgba(255,246,214,.5)", "rgba(255,246,214,0)");
  c.save();
  if (k < 1) {
    c.beginPath();
    c.rect(x - r * 2, y - r * 2, r * 4, r * 4);
    c.arc(x + r * 0.5, y - r * 0.22, r * 0.92, 0, TAU);
    c.clip("evenodd");
  }
  c.fillStyle = "#fff6d8";
  dot(c, x, y, r);
  c.restore();
}

/** Хүрээ — сүм, гэрүүд алсад; Богд уул ард нь */
export function khuree(c: Ctx, w: number, snow = false, y = 95) {
  for (let i = 0, x = 8; x < w; i++, x += 19 + rand(i + 4) * 9) {
    if (i % 5 === 2) temple(c, x + 8, y + 0.6, 40 + rand(i) * 8, { tiers: 2, snow });
    else ger(c, x, y + rand(i + 9) * 2, 15 + rand(i + 1) * 6, snow);
    if (i % 5 === 2) x += 18;
  }
}

/** Чулуун талбай (Сүхбаатарын талбай) */
function paving(c: Ctx, w: number, light = "#dfe6f2", dark = "#aebbd2", y = 91) {
  c.fillStyle = fade(c, 0, y, 0, HEIGHT, light, dark);
  c.fillRect(0, y, w, HEIGHT - y + 1);
  c.strokeStyle = tone(dark, -0.24);
  c.globalAlpha = 0.4;
  c.lineWidth = 0.8;
  c.beginPath();
  for (const row of [96, 104, 113]) {
    c.moveTo(0, row);
    c.lineTo(w, row);
  }
  for (let x = loop(w / 2, 26) - 78; x < w + 60; x += 26) {
    c.moveTo(w / 2 + (x - w / 2) * 0.86, y);
    c.lineTo(w / 2 + (x - w / 2) * 1.12, HEIGHT + 1);
  }
  c.stroke();
  c.globalAlpha = 1;
}
type Square = { sky: readonly string[]; dim?: string; /** Цонхны гэрэл */ lit?: boolean; now?: boolean; snow?: boolean; stars?: number };
/** Сүхбаатарын талбай, ард нь Төрийн ордон */
export const square = ({ sky: colors, dim, lit, now = true, snow, stars: low }: Square): Backdrop => ({
  sky: (c, w) => {
    sky(c, w, ...colors);
    if (low) stars(c, w, Math.round(w / 6), low);
    mountains(c, w, dim ? "#33406f" : "#7fa9d8", 30, 130, snow ? (dim ? "#8b9ad0" : "#ffffff") : undefined, 92, 2);
  },
  ground: (c, w) => {
    paving(c, w, ...(snow ? (["#f4f8ff", "#c3d2ec"] as const) : []));
    at(c, w / 2, 93, 0.82, () => palace(c, now));
    if (dim) shadeOver(c, w, dim);
    if (!lit) return;
    c.fillStyle = "#ffd98a";
    for (let i = 0; i < 20; i++) for (const y of [58, 72]) if ((!now || Math.abs(i - 9.5) > 3) && rand(i * 3 + y) > 0.16) c.fillRect(w / 2 + (-103.6 + i * 10.6) * 0.82, 93 + (y - 92) * 0.82, 4.8, 6);
    if (!now) return;
    c.fillStyle = "rgba(255,226,150,.75)";
    c.fillRect(w / 2 - 24, 57, 48, 30);
    c.fillStyle = "#4b3b34";
    dot(c, w / 2, 73.4, 5, 4.2);
    dot(c, w / 2, 67.6, 2.9);
    c.fillRect(w / 2 - 7, 77, 14, 10);
  },
});

/** Байшин: цонхтой хана; lit — асаалттай гэрлийн хувь */
export function block(c: Ctx, x: number, y: number, w: number, h: number, wall: string, { roof, lit = 0, glass = "#8fb4d8", step = [7, 8], seed = 1 }: { roof?: string; lit?: number; glass?: string; step?: Pt; seed?: number } = {}) {
  c.fillStyle = fade(c, x, 0, x + w, 0, tone(wall, 0.1), wall, tone(wall, -0.16));
  c.fillRect(x, y - h, w, h);
  if (roof) {
    c.fillStyle = roof;
    poly(c, [[x - 2, y - h], [x + 2.4, y - h - 5], [x + w - 2.4, y - h - 5], [x + w + 2, y - h]]);
  }
  const [nx, ny] = [Math.floor((w - 3) / step[0]), Math.floor((h - 4) / step[1])];
  const left = x + (w - nx * step[0]) / 2;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      c.fillStyle = rand(i * 7 + j * 13 + seed) < lit ? "#ffd98a" : glass;
      c.fillRect(left + i * step[0] + step[0] * 0.2, y - h + 4 + j * step[1], step[0] * 0.6, step[1] * 0.56);
    }
}

// ================= Дотор =================

type Room = {
  wall: readonly string[];
  floor: readonly [string, string];
  pillar?: string;
  /** Дам нурууны будаг: [гол өнгө, хээ, хээ] */
  beam?: readonly [string, string, string];
  /** Багана хоорондын зай: эхнийх нь голоос */
  span?: Pt;
  deco?: (c: Ctx, w: number, env: Env) => void;
};
/** Танхим: хана, баганууд, хээтэй дам нуруу, гялгар шал */
export const room = ({ wall, floor, pillar, beam, span = [94, 62], deco }: Room): Backdrop => ({
  sky: () => {},
  ground: (c, w, env) => {
    c.fillStyle = fade(c, 0, 0, 0, 90, ...wall);
    c.fillRect(0, 0, w, 91);
    const g = c.createRadialGradient(w / 2, 46, 40, w / 2, 46, Math.max(120, w * 0.62));
    g.addColorStop(0, "rgba(255,226,170,.16)");
    g.addColorStop(0.4, "rgba(255,226,170,0)");
    g.addColorStop(1, "rgba(16,4,14,.5)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, 91);
    deco?.(c, w, env);
    c.fillStyle = fade(c, 0, 89, 0, HEIGHT, ...floor);
    c.fillRect(0, 89, w, 32);
    c.strokeStyle = tone(floor[1], -0.3);
    c.globalAlpha = 0.42;
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = -14; i <= 14; i++) {
      c.moveTo(w / 2 + i * 15, 89);
      c.lineTo(w / 2 + i * 27, HEIGHT + 1);
    }
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = tone(floor[1], -0.34);
    c.fillRect(0, 88, w, 1.8);
    if (pillar)
      for (let d = span[0]; d < w / 2 + 8; d += span[1])
        for (const s of [-1, 1]) {
          const x = w / 2 + d * s;
          c.fillStyle = "rgba(20,6,10,.3)";
          dot(c, x + 3, 92, 9, 2);
          c.fillStyle = fade(c, x - 5, 0, x + 5, 0, tone(pillar, 0.2), pillar, tone(pillar, -0.36));
          c.fillRect(x - 5, 6, 10, 84);
          c.fillStyle = "#c9b9a8";
          c.fillRect(x - 7, 88, 14, 4);
          c.fillStyle = "#ffcf5a";
          for (const [y, h] of [[13, 1.4], [18, 1.4], [82, 1.4]]) c.fillRect(x - 5, y, 10, h);
        }
    if (!beam) return;
    c.fillStyle = beam[0];
    c.fillRect(0, 0, w, 11);
    for (let x = loop(w / 2, 24) - 24; x < w; x += 24) {
      c.fillStyle = beam[1];
      poly(c, [[x + 4, 5.5], [x + 12, 1.6], [x + 20, 5.5], [x + 12, 9.4]]);
      c.fillStyle = beam[2];
      dot(c, x + 12, 5.5, 2.6, 2);
      dot(c, x, 5.5, 1.5);
    }
    c.fillStyle = "#ffcf5a";
    c.fillRect(0, 10.6, w, 1.2);
  },
});

/** Гэрийн дотор: хана, унь, тооноор тусах гэрэл, хивс. lamp — шөнө (тооно харанхуй, зуухны гэрэл) */
export const gerInside = (dark = false, deco?: (c: Ctx, w: number, env: Env) => void): Backdrop => ({
  sky: () => {},
  ground: (c, w, env) => {
    const x = w / 2;
    c.fillStyle = fade(c, 0, 0, 0, 90, "#d8b27a", "#e9cf9f", "#c79a62");
    c.fillRect(0, 0, w, 91);
    // Унь: тооноос хананы толгой хүртэл
    for (let i = -22; i <= 22; i++) {
      const [a, b] = [x + i * 3.1, x + i * 17];
      line(c, "#b9481f", 2.3, [a, -3], [b, 44]);
      line(c, "#f0924a", 0.7, [a - 0.4, -3], [b - 0.5, 44]);
    }
    // Тооно
    c.fillStyle = dark ? "#101a44" : "#dff2ff";
    dot(c, x, -6, 37, 13);
    c.strokeStyle = "#c2432c";
    c.lineWidth = 3.4;
    c.beginPath();
    c.ellipse(x, -6, 38, 14, 0, 0, TAU);
    c.stroke();
    for (const dx of [-15, 0, 15]) line(c, "#c2432c", 1.8, [x + dx * 0.5, -6], [x + dx * 1.3, 7 - Math.abs(dx) * 0.1]);
    // Хана: нэвт сараалж
    c.save();
    c.beginPath();
    c.rect(0, 44, w, 46);
    c.clip();
    c.fillStyle = "rgba(255,246,226,.5)";
    c.fillRect(0, 44, w, 46);
    c.strokeStyle = "#a9562c";
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = -6; i < w / 9 + 6; i++)
      for (const s of [-1, 1]) {
        c.moveTo(loop(x, 9) + i * 9, 44);
        c.lineTo(loop(x, 9) + i * 9 + s * 34, 90);
      }
    c.stroke();
    c.restore();
    c.fillStyle = "#b5402f";
    c.fillRect(0, 42, w, 5);
    c.fillStyle = "#ffcf5a";
    for (let px = loop(x, 8) - 8; px < w; px += 8) dot(c, px, 44.5, 1.3);
    const g = c.createRadialGradient(x, 52, 40, x, 52, Math.max(120, w * 0.6));
    g.addColorStop(0, "rgba(255,236,190,.2)");
    g.addColorStop(0.45, "rgba(255,230,180,0)");
    g.addColorStop(1, dark ? "rgba(18,8,26,.72)" : "rgba(50,20,10,.42)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, 91);
    // Шал, хивс
    c.fillStyle = fade(c, 0, 88, 0, HEIGHT, "#a8683f", "#6d3a24");
    c.fillRect(0, 88, w, 33);
    c.fillStyle = "#a82f34";
    poly(c, [[x - 86, 93], [x + 86, 93], [x + 108, HEIGHT + 1], [x - 108, HEIGHT + 1]]);
    c.strokeStyle = "#ffcf5a";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x - 104, HEIGHT + 1);
    c.lineTo(x - 82, 95);
    c.lineTo(x + 82, 95);
    c.lineTo(x + 104, HEIGHT + 1);
    c.stroke();
    deco?.(c, w, env);
    if (!dark) {
      // Тооноор тусах гэрэл
      c.fillStyle = fade(c, 0, 0, 0, 112, "rgba(255,250,225,.5)", "rgba(255,246,210,.06)");
      poly(c, [[x - 24, 0], [x + 20, 0], [x + 52, 112], [x - 30, 112]]);
    }
  },
});

/** Улбар шар авдар, дээр нь толь, зул */
export function chest(c: Ctx, x: number, y: number, w = 42) {
  const h = w * 0.62;
  c.fillStyle = SHADE.floor;
  dot(c, x, y, w * 0.56, 2.6);
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, "#ef8a3c", "#dc6a26", "#a84a18");
  c.fillRect(x - w / 2, y - h, w, h);
  c.strokeStyle = "#ffd34d";
  c.lineWidth = 1;
  c.strokeRect(x - w / 2 + 2, y - h + 2, w - 4, h - 4);
  for (const s of [-1, 1]) {
    c.fillStyle = "#2f7fd0";
    poly(c, [[x + s * w * 0.24, y - h * 0.82], [x + s * w * 0.36, y - h * 0.5], [x + s * w * 0.24, y - h * 0.18], [x + s * w * 0.12, y - h * 0.5]]);
    c.fillStyle = "#ffd34d";
    dot(c, x + s * w * 0.24, y - h * 0.5, 1.8);
  }
  c.fillStyle = "#ffd34d";
  dot(c, x, y - h * 0.54, 2.4, 3);
}

// ================= Эд зүйлс =================

type Temple = { tiers?: number; roof?: string; wall?: string; gold?: string; snow?: boolean };
/** Сүм: (x, y) — суурийн голд, w — доод дээврийн өргөн; tiers — хэдэн давхар */
export function temple(c: Ctx, x: number, y: number, w: number, { tiers = 2, roof = "#3c8a66", wall = "#b23a30", gold = "#ffcf5a", snow = false }: Temple = {}) {
  at(c, x, y, w / 100, () => {
    c.fillStyle = "rgba(20,20,40,.24)";
    dot(c, 4, 0, 52, 4);
    c.fillStyle = fade(c, -44, 0, 44, 0, "#e9e1d6", "#d3c8ba", "#a99d92");
    c.fillRect(-44, -7, 88, 8);
    c.fillStyle = "#f4eee4";
    c.fillRect(-46, -8.4, 92, 2.2);
    c.fillRect(-9, -5, 18, 1.4);
    c.fillRect(-10, -2.4, 20, 1.4);
    let floor = -8;
    for (let i = 0; i < tiers; i++) {
      const s = 1 - i * 0.25;
      const [half, h, eave] = [33 * s, i ? 11 : 24, 50 * s];
      c.fillStyle = fade(c, -half, 0, half, 0, tone(wall, 0.12), wall, tone(wall, -0.3));
      c.fillRect(-half, floor - h, half * 2, h);
      if (!i) {
        // Хаалга, цонх, баганууд
        c.fillStyle = "#5a1a1c";
        c.fillRect(-7, floor - 18, 14, 18);
        c.fillStyle = gold;
        c.fillRect(-7, floor - 19.4, 14, 1.4);
        c.fillRect(-0.4, floor - 18, 0.8, 18);
        for (const wx of [-24, 13]) {
          c.fillStyle = "#ffe2a0";
          c.fillRect(wx, floor - 17, 11, 10);
          c.fillStyle = "#7c2622";
          for (let j = 1; j < 4; j++) c.fillRect(wx + j * 2.75 - 0.3, floor - 17, 0.7, 10);
          c.fillRect(wx, floor - 12.4, 11, 0.7);
        }
        c.fillStyle = tone(wall, -0.34);
        for (const px of [-33, -11, 9, 31]) c.fillRect(px, floor - h, 2.2, h);
      } else {
        c.fillStyle = "#ffe2a0";
        for (let j = -1; j <= 1; j++) c.fillRect(j * half * 0.56 - 2.6, floor - h + 2.4, 5.2, 6);
      }
      // Хээтэй дам нуруу
      const top = floor - h;
      c.fillStyle = "#2a62a8";
      c.fillRect(-half - 3, top - 3.6, half * 2 + 6, 4);
      c.fillStyle = gold;
      for (let px = -half; px <= half; px += 5) dot(c, px, top - 1.6, 0.95);
      // Дээвэр: дээш эргэсэн булантай
      const [low, up, ridgeHalf] = [top - 3, top - 3 - 15 * s, half * (i === tiers - 1 ? 0.5 : 0.78)];
      const eaves = () => {
        c.beginPath();
        c.moveTo(-eave, low - 5.4 * s);
        c.quadraticCurveTo(-eave * 0.84, low + 1.2, -eave * 0.62, low + 1.6);
        c.lineTo(eave * 0.62, low + 1.6);
        c.quadraticCurveTo(eave * 0.84, low + 1.2, eave, low - 5.4 * s);
        c.quadraticCurveTo(eave * 0.66, low - 5 * s, ridgeHalf, up);
        c.lineTo(-ridgeHalf, up);
        c.quadraticCurveTo(-eave * 0.66, low - 5 * s, -eave, low - 5.4 * s);
        c.closePath();
      };
      eaves();
      c.fillStyle = fade(c, 0, up, 0, low, tone(roof, 0.18), roof, tone(roof, -0.3));
      c.fill();
      c.strokeStyle = tone(roof, -0.4);
      c.globalAlpha = 0.5;
      c.lineWidth = 0.6;
      c.beginPath();
      for (let j = -7; j <= 7; j++) {
        c.moveTo((j / 7) * ridgeHalf, up + 0.6);
        c.quadraticCurveTo((j / 7) * eave * 0.5, low - 5 * s, (j / 7) * eave * 0.72, low + 1.2);
      }
      c.stroke();
      c.globalAlpha = 1;
      if (snow) {
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.moveTo(-eave, low - 5.8 * s);
        c.quadraticCurveTo(-eave * 0.66, low - 5.6 * s, -ridgeHalf, up - 1.4);
        c.lineTo(ridgeHalf, up - 1.4);
        c.quadraticCurveTo(eave * 0.66, low - 5.6 * s, eave, low - 5.8 * s);
        c.quadraticCurveTo(eave * 0.6, low - 2.4 * s, ridgeHalf * 0.9, up + 5 * s);
        c.quadraticCurveTo(0, up + 7.6 * s, -ridgeHalf * 0.9, up + 5 * s);
        c.quadraticCurveTo(-eave * 0.6, low - 2.4 * s, -eave, low - 5.8 * s);
        c.fill();
      }
      c.strokeStyle = gold;
      c.lineWidth = 1.3;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-eave, low - 5.4 * s);
      c.quadraticCurveTo(-eave * 0.84, low + 1.2, -eave * 0.62, low + 1.6);
      c.lineTo(eave * 0.62, low + 1.6);
      c.quadraticCurveTo(eave * 0.84, low + 1.2, eave, low - 5.4 * s);
      c.moveTo(-ridgeHalf - 1.4, up);
      c.lineTo(ridgeHalf + 1.4, up);
      c.stroke();
      floor = up;
    }
    // Ганжир
    at(c, 0, floor, 1, () => shape(c, "M0 -13 Q1.6 -8 1.2 -6 Q4.6 -4.6 3 -1.6 L4.4 0.4 L-4.4 0.4 L-3 -1.6 Q-4.6 -4.6 -1.2 -6 Q-1.6 -8 0 -13 Z", gold));
  });
}

/** Алтан сэнтий: (x, y) — доод ирмэг; суудал нь 24·k өндөрт */
export function throne(c: Ctx, x: number, y: number, k = 1, cushion = "#c2303a") {
  at(c, x, y, k, () => {
    c.fillStyle = SHADE.floor;
    dot(c, 0, 1, 46, 4);
    for (const [half, top, h, color] of [[42, -5, 6, "#8f1f24"], [34, -10, 5.6, "#b3303a"]] as const) {
      c.fillStyle = fade(c, -half, 0, half, 0, tone(color, 0.14), color, tone(color, -0.3));
      c.fillRect(-half, top, half * 2, h);
      c.fillStyle = "#ffcf5a";
      c.fillRect(-half, top, half * 2, 1);
    }
    const gold = fade(c, -26, 0, 26, 0, "#fff0ae", "#f0b63e", "#a8701c");
    c.fillStyle = gold;
    shape(c, "M-21 -12 L-25 -58 Q-27 -66 -19 -67 Q-13 -78 0 -83 Q13 -78 19 -67 Q27 -66 25 -58 L21 -12 Z");
    c.fillStyle = fade(c, 0, -76, 0, -14, "#d8404a", cushion, tone(cushion, -0.3));
    shape(c, "M-16 -14 L-19 -56 Q-14 -62 -12 -64 Q-8 -72 0 -75 Q8 -72 12 -64 Q14 -62 19 -56 L16 -14 Z");
    c.strokeStyle = "#ffdf86";
    c.lineWidth = 1.2;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(s * 3, -52);
      c.bezierCurveTo(s * 15, -52, s * 14, -36, s * 6, -38);
      c.bezierCurveTo(s * 1, -40, s * 4, -46, s * 8, -44);
    }
    c.stroke();
    c.fillStyle = "#ffdf86";
    dot(c, 0, -62, 4.4);
    c.fillStyle = "#3f9df0";
    dot(c, 0, -62, 2.6);
    // Суудал, түшлэг
    c.fillStyle = gold;
    c.fillRect(-28, -23, 56, 5);
    c.fillStyle = "#f2b93c";
    c.beginPath();
    c.roundRect(-24, -27, 48, 5.6, 2.6);
    c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = gold;
      c.beginPath();
      c.roundRect(s * 26 - 3, -39, 6, 28, 2.4);
      c.fill();
      dot(c, s * 26, -40, 4.4);
    }
  });
}

/** Бүтээлэгтэй ширээ: (x, y) — голынх нь доод ирмэг */
export function desk(c: Ctx, x: number, y: number, w: number, h: number, cloth = "#a8262f", hem = "#ffcf5a") {
  c.fillStyle = SHADE.floor;
  dot(c, x, y + 0.6, w * 0.54, 3);
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, tone(cloth, 0.1), cloth, tone(cloth, -0.26));
  poly(c, [[x - w / 2, y - h], [x + w / 2, y - h], [x + w / 2 + 1.6, y], [x - w / 2 - 1.6, y]]);
  c.strokeStyle = tone(cloth, -0.34);
  c.lineWidth = 0.8;
  c.globalAlpha = 0.5;
  c.beginPath();
  for (let i = 1; i < 6; i++) {
    c.moveTo(x - w / 2 + (i * w) / 6, y - h + 4);
    c.lineTo(x - w / 2 + (i * w) / 6 + (i - 3) * 0.6, y - 1);
  }
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = tone(cloth, 0.2);
  c.beginPath();
  c.roundRect(x - w / 2 - 1.4, y - h - 1.6, w + 2.8, 4, 1.8);
  c.fill();
  c.fillStyle = hem;
  c.fillRect(x - w / 2 - 1.6, y - 2.6, w + 3.2, 1.2);
}

/** Модон ширээ, сандал */
export function plank(c: Ctx, x: number, y: number, w: number, h: number, wood = "#9a6238") {
  c.fillStyle = SHADE.floor;
  dot(c, x, y + 0.6, w * 0.52, 2.4);
  for (const s of [-1, 1]) line(c, tone(wood, -0.24), 2.6, [x + s * w * 0.42, y - h], [x + s * w * 0.44, y]);
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, tone(wood, 0.16), wood, tone(wood, -0.2));
  c.beginPath();
  c.roundRect(x - w / 2, y - h - 1.6, w, 3.6, 1.2);
  c.fill();
}

/** Нээлттэй цаас: (x, y) — голд нь; бичээстэй */
export function sheet(c: Ctx, x: number, y: number, w: number, h: number, turn = 0, paper = "#fff8e6", ink = "#6b4a2e") {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = "rgba(60,30,10,.24)";
  c.fillRect(-w / 2 + 0.6, -h / 2 + 0.8, w, h);
  c.fillStyle = paper;
  c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = ink;
  c.globalAlpha = 0.6;
  const n = Math.max(2, Math.floor(w / 2.2));
  for (let i = 1; i < n; i++) c.fillRect(-w / 2 + (i * w) / n - 0.3, -h / 2 + h * 0.12, 0.6, h * (0.76 - rand(i + w) * 0.26));
  c.globalAlpha = 1;
  c.restore();
}

/** Хуйлсан зарлиг: дээд, доод талдаа модтой; k — хэдий дэлгэсэн (0–1) */
export function edict(c: Ctx, x: number, y: number, w: number, h: number, k = 1) {
  const open = h * k;
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, "#f7cf5e", "#ffe9a0", "#e0a83a");
  c.fillRect(x - w / 2, y, w, open);
  c.strokeStyle = "#c2303a";
  c.lineWidth = 0.9;
  c.strokeRect(x - w / 2 + 1.4, y + 1.4, w - 2.8, Math.max(0, open - 2.8));
  if (k > 0.3) for (let i = 1; i < 5; i++) script(c, x - w / 2 + (i * w) / 5, y + 3.4, (open - 7) * (i === 4 ? 0.6 : 1), "#7a2a1c", i, 0.5);
  for (const row of [y, y + open]) {
    line(c, "#8a4a24", 2.6, [x - w / 2 - 2, row], [x + w / 2 + 2, row]);
    c.fillStyle = "#ffcf5a";
    for (const s of [-1, 1]) dot(c, x + s * (w / 2 + 2.6), row, 1.7);
  }
}

/** Монгол бичгийн хэлбэртэй босоо мөр: (x, y) — эхлэл, h — урт, seed — үсгүүд нь, s — хэмжээ; k — хэдийг нь бичсэн */
export function script(c: Ctx, x: number, y: number, h: number, color: string, seed = 0, s = 1, k = 1) {
  c.strokeStyle = color;
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = 1.15 * s;
  const step = 3.1 * s;
  const n = Math.floor(h / step);
  let word = 0;
  for (let i = 0; i < Math.round(n * k); i++) {
    const top = y + i * step;
    const r = rand(seed * 31 + i * 7);
    // Үг хооронд нь зай, үгийн төгсгөлд сүүл
    if (word > 3 && r > 0.62) {
      c.beginPath();
      c.moveTo(x, top - 0.4 * s);
      c.quadraticCurveTo(x + 0.6 * s, top + 1.6 * s, x + 3.4 * s, top + 0.6 * s);
      c.stroke();
      word = 0;
      continue;
    }
    word++;
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x, top + step * 0.96);
    if (r < 0.42) {
      c.moveTo(x, top + 0.8 * s);
      c.lineTo(x - 2.1 * s, top + 0.1 * s);
    } else if (r < 0.62) {
      c.moveTo(x, top + 0.4 * s);
      c.quadraticCurveTo(x - 3.2 * s, top + 0.4 * s, x - 2.2 * s, top + 2 * s);
      c.quadraticCurveTo(x - 1.2 * s, top + 2.6 * s, x, top + 1.9 * s);
    } else if (r < 0.74) {
      c.moveTo(x, top + 1.6 * s);
      c.lineTo(x + 2 * s, top + 0.4 * s);
    }
    c.stroke();
  }
}

/** Түүдэг: гуалин, дөл, оч */
export function campfire(c: Ctx, x: number, y: number, s: number, t: number) {
  glow(c, x, y - s * 0.5, s * 4.6, `rgba(255,170,70,${0.3 + 0.05 * Math.sin(t * 7)})`, "rgba(255,150,50,0)");
  for (const [dx, turn] of [[-0.2, 0.34], [0.2, -0.34], [0, 0]] as const) {
    c.save();
    c.translate(x + dx * s, y);
    c.rotate(turn);
    line(c, "#5b3420", s * 0.18, [-s * 0.62, 0], [s * 0.62, 0]);
    line(c, "#c2602c", s * 0.05, [-s * 0.5, -s * 0.04], [s * 0.4, -s * 0.04]);
    c.restore();
  }
  flame(c, x - s * 0.28, y - s * 0.02, s * 0.7, t + 1.7);
  flame(c, x + s * 0.26, y - s * 0.02, s * 0.76, t + 0.6);
  flame(c, x, y, s * 1.12, t);
  embers(c, x, y - s * 0.6, t, 9, s * 0.7, s * 3.2);
}
/** Дээш хөөрөх оч */
export function embers(c: Ctx, x: number, y: number, t: number, n: number, wide: number, high: number, rgb = "255,196,90") {
  for (let i = 0; i < n; i++) {
    const q = loop(t / (1.7 + rand(i) * 1.6) + rand(i + 3), 1);
    c.fillStyle = `rgba(${rgb},${Math.sin(q * Math.PI)})`;
    dot(c, x + (rand(i + 7) - 0.5) * wide * (0.6 + q) + Math.sin(q * 7 + i) * wide * 0.14, y - q * high, 0.8 - q * 0.3);
  }
}
/** Уугиж буй хүж, утаа: нимгэн судал */
export function incense(c: Ctx, x: number, y: number, h: number, t: number) {
  c.lineCap = "round";
  for (const [i, a] of [[0, 0.5], [1, 0.3]] as const) {
    c.strokeStyle = `rgba(255,255,255,${a})`;
    c.lineWidth = 1.2;
    c.beginPath();
    for (let j = 0; j <= 10; j++) c.lineTo(x + Math.sin(j * 0.7 - t * 1.6 + i * 2) * j * 0.42, y - (j / 10) * h);
    c.stroke();
  }
}
/** Нэг буудалт: s — дэлбэрснээс хойшх секунд */
export function firework(c: Ctx, x: number, y: number, s: number, r: number, rgb: string, seed = 0) {
  if (s < -0.7 || s > 2) return;
  if (s < 0) {
    const q = 1 + s / 0.7;
    line(c, `rgba(255,236,190,${0.8 * q})`, 1.1, [x, mix(104, y, ease(q))], [x, mix(104, y, ease(q)) + 9 * (1 - q) + 2]);
    return;
  }
  const q = s / 2;
  const far = 1 - (1 - q) ** 3;
  const gone = clamp((1 - q) * 1.9);
  glow(c, x, y, r * 1.35, `rgba(${rgb},${0.4 * (1 - q) ** 2})`, `rgba(${rgb},0)`);
  c.lineCap = "round";
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU + seed;
    const d = r * far * [1, 0.72, 0.42][i % 3] * (0.94 + rand(i + seed) * 0.12);
    const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d + q * q * r * 0.5];
    // Мөр нь төв рүүгээ сунаж, үзүүр нь гялалзана
    const tail = r * 0.34 * (1 - q) * (d / r);
    c.strokeStyle = `rgba(${rgb},${gone})`;
    c.lineWidth = 1.5 - q * 0.6;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(px - Math.cos(a) * tail, py - Math.sin(a) * tail);
    c.stroke();
    c.fillStyle = `rgba(255,255,255,${gone * (q < 0.5 || Math.sin(s * 34 + i * 2) > 0 ? 0.95 : 0.2)})`;
    dot(c, px, py, 0.95 - q * 0.3);
  }
}

// ---------- Туг, далбаа ----------

const cloths = new Map<string, HTMLCanvasElement>();
type Cloth = "yellow" | "red" | "star" | "un";
/**
 * Түүхэн далбаа (240 × 120) — props.flag-д өгнө: yellow — 1911 оны шар, red — 1920-иод оны улаан, star — 1992 он хүртэлх таван
 * хошуут одтой (одоогийн далбааны зургаас), un — НҮБ-ын (хялбаршуулсан)
 */
export function cloth(id: Cloth, now?: CanvasImageSource | null): CanvasImageSource | null {
  if (id === "star" && !now) return null;
  const old = cloths.get(id);
  if (old) return old;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [240, 120];
  const c = canvas.getContext("2d")!;
  if (id === "star") {
    c.drawImage(now!, 0, 0, 240, 120);
    c.fillStyle = "#ffd23f";
    star(c, 40, 9.4, 9);
  } else if (id === "un") {
    c.fillStyle = "#4b92db";
    c.fillRect(0, 0, 240, 120);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 2.4;
    for (const r of [12, 22, 32]) { c.beginPath(); c.arc(120, 56, r, 0, TAU); c.stroke(); }
    for (let i = 0; i < 4; i++) line(c, "#ffffff", 1.8, [120 + Math.cos((i * Math.PI) / 4) * 32, 56 + Math.sin((i * Math.PI) / 4) * 32], [120 - Math.cos((i * Math.PI) / 4) * 32, 56 - Math.sin((i * Math.PI) / 4) * 32]);
    c.fillStyle = "#ffffff";
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = Math.PI / 2 + s * (0.2 + i * 0.24); dot(c, 120 + Math.cos(a) * 43, 56 + Math.sin(a) * 43, 7, 2.8, a + s * 1.1); }
  } else {
    const red = id === "red";
    c.fillStyle = red ? "#c8202f" : "#f3c02f";
    c.fillRect(0, 0, 240, 120);
    if (!red) {
      c.strokeStyle = "#c8202f";
      c.lineWidth = 9;
      c.strokeRect(4, 4, 232, 112);
    }
    c.drawImage(red ? soyombo() : tint(soyombo(), "#a8262c"), red ? 28 : 94, red ? 10 : 12, 50, 100);
  }
  cloths.set(id, canvas);
  return canvas;
}
/** Дүрсийг нэг өнгөөр будна */
export function tint(image: HTMLCanvasElement, color: string) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [image.width, image.height];
  const c = canvas.getContext("2d")!;
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = color;
  c.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

// ================= Хүмүүс =================

/** Зогсож буй хүн; pose — нэмэлт байрлал */
export const stand = (c: Ctx, t: number, look: Look, x: number, y: number, i: number, pose: Pose = {}, shade: string = SHADE.grass, k = K) => person(c, look, x, y, k, { ...idle(t, i), ...pose }, shade);
/** Морьтой хүн; go — явсан зай (зогсоо бол 0), flip — зүүн тийш */
export function horseman(c: Ctx, look: Look, coat: keyof typeof HORSES, x: number, y: number, k: number, go: number, { pose, kind = "walk", flip = false, shade = SHADE.grass }: { pose?: Pose; kind?: "walk" | "canter" | "stand"; flip?: boolean; shade?: string } = {}) {
  at(c, x, y, k, () => {
    c.fillStyle = shade;
    dot(c, 0, 1, 46, 5);
    rider(c, look, coat, { phase: go / (STRIDE[kind] * k) + 0.12, kind }, pose);
  }, flip);
}
/** Нэг өвдөг, хоёр өвдөг дээрээ сөгдсөн; завилан суусан (дээлтэй хүн) */
export const KNEELING: Pose = { turn: 0.84, squat: 0.55, bow: 0.05, feet: [[0, -0.5, 0.1, 1.3], [0, -0.46, 0.1, 1.3]] };
export const SITTING: Pose = { squat: 0.77, bow: 0.06, feet: [[0.02, 0.34, 0.02], [0.02, 0.3, 0.02]], arms: [[0.02, -0.62, 0.42], [0.02, -0.62, 0.42]] };

export type Mood = "cheer" | "clap" | "raise" | "listen" | "wave";
/** Нэг эргэлтээрээ давтагдах байрлалууд: q — 0–2π; box — малгай, өргөсөн гартайгаа багтах хүрээ (илүү нь утасны санах ойг эзэлнэ) */
const MOODS: Record<Mood, { seconds: number; box: Box; pose: (q: number) => Pose }> = {
  cheer: { seconds: 1.05, box: [-41, -124, 39, 8], pose: (q) => ({ arms: [[0.5 - Math.sin(q) * 0.08, 0.68, 0.36], [0.5 + Math.sin(q) * 0.08, 0.68, 0.36]], jump: (1 - Math.cos(q)) * 2.6, nod: -0.06, open: true, smile: true }) },
  clap: { seconds: 0.55, box: [-28, -112, 28, 8], pose: (q) => { const out = -0.2 + (1 + Math.cos(q)) * 0.09; return { arms: [[out, -0.16, 0.5], [out, -0.16, 0.5]], open: "flat", smile: true }; } },
  raise: { seconds: 3.4, box: [-22, -126, 22, 8], pose: (q) => ({ arms: [null, [0.16 + Math.sin(q) * 0.02, 0.93, 0.06]], open: "flat", lean: Math.sin(q) * 0.012 }) },
  listen: { seconds: 4.4, box: [-22, -112, 22, 8], pose: (q) => ({ lean: Math.sin(q) * 0.014, sway: Math.sin(q) * 0.012, tilt: Math.sin(q + 1) * 0.04 }) },
  wave: { seconds: 0.95, box: [-22, -118, 36, 8], pose: (q) => ({ arms: [null, [0.4 + Math.sin(q) * 0.17, 0.68, 0.18]], open: true, smile: true }) },
};
const names = new WeakMap<Look, number>();
let named = 0;
const nameOf = (look: Look) => { let id = names.get(look); if (id === undefined) names.set(look, (id = named++)); return id; };
export type Member = readonly [look: Look, x: number, y: number, k: number, turn?: number];
/** Цугларсан олон: хүн бүрийн нэг эргэлтийг хадгалж хуулна — олон байсан ч хямд. Толин тусгал (at flip) дотор дуудахгүй */
export function crowd(c: Ctx, t: number, people: readonly Member[], mood: Mood, shade: string = SHADE.grass) {
  const { seconds, box, pose } = MOODS[mood];
  people.forEach(([look, x, y, k, turn = 0], i) => {
    const phase = t / seconds + rand(i + 2);
    replay(c, `${mood}${nameOf(look)}/${turn}`, x, y, k, phase, box, (own, q) => person(own, look, 0, 0, 1, { turn, ...pose(q * TAU), blink: q < 0.05 && seconds > 2 }, shade));
  });
}

/** 0 → 1 → 0: from–to хооронд зөөлөн */
export const between = (t: number, from: number, to: number, edge = 0.5) => clamp(Math.min((t - from) / edge, (to - t) / edge));

/** Алхаж яваа морьтон: нэг алхааных нь кадрыг хадгалж хуулна (цуваа олон морьтонд); go — явсан зай, i — хэдэн үеэр зөрөх */
export function trot(c: Ctx, id: string, look: Look, coat: keyof typeof HORSES, x: number, y: number, k: number, go: number, i: number, { pose, box = [-60, -144, 76, 8], shade = SHADE.grass }: { pose?: (c: Ctx, q: number) => Pose; box?: Box; shade?: string } = {}) {
  replay(c, id, x, y, k, go / (STRIDE.walk * k) + i * 0.37, box, (own, turn) => {
    own.fillStyle = shade;
    dot(own, 0, 1, 46, 5);
    rider(own, look, coat, { phase: turn, kind: "walk" }, pose?.(own, turn * TAU));
  });
}

type Line = {
  /** Эхэнд нь хүрэх цэг, хүмүүсийн хоорондын зай, нэг хүний хугацаа */
  stop: number;
  gap: number;
  seconds: number;
  count: number;
  y: number;
  k?: number;
  shade?: string;
  /** Урдаа ирээд хийх үйлдэл: q — 0–1 */
  act: (look: Look, q: number) => Pose;
  /** Хийчихээд цааш явах зам (нэгжээр) */
  away?: number;
};
/** Дараалал: зүүнээс нэг нэгээрээ урагшилж, эхэнд нь үйлдлээ хийгээд баруун тийш явна. Хэд дэх хүн хийж байгаа, q-г буцаана */
export function queue(c: Ctx, t: number, looks: readonly Look[], { stop, gap, seconds, count, y, k = K, shade = SHADE.grass, act, away = 60 }: Line) {
  const turn = t / seconds;
  const n = Math.floor(turn);
  const q = turn - n;
  // Эхний 62% — эхнийх нь үйлдлээ хийнэ, үлдсэнд нь бүгд нэг алхам урагшилна
  const step = clamp((q - 0.62) / 0.38);
  for (let j = count; j >= -2; j--) {
    const look = looks[loop(n + j, looks.length)];
    const go = j < 0 ? -j - 1 + q : 0;
    // Гарсан хүн зогсолтгүй явсаар замхарна
    const x = j < 0 ? stop + gap + go * gap * 1.1 : stop - (j - step) * gap;
    if (j < 0 && x > stop + away) continue;
    const moving = j < 0 || (step > 0 && step < 1);
    const pose: Pose = moving ? { turn: 0.86, walk: x / (LAP * k), pace: 1, blink: blink(t, n + j) } : j === 0 ? { turn: 0.86, blink: blink(t, n), ...act(look, q / 0.62) } : { ...idle(t, n + j), turn: 0.84 };
    veil(c, j < 0 ? clamp((stop + away - x) / 16) : j === count ? step : 1, (own) => person(own, look, x, y, k, pose, shade));
  }
  return { n, q: clamp(q / 0.62) };
}
/** Насанд хүрсэн хүний нэг эргэлт алхах зай (moves.ts walking) */
const LAP = 50.2;

/** Утасны шон: (x, y) — ёроол; хөндлөвчтэй, шаазангуудтай */
export function telegraph(c: Ctx, x: number, y: number, h: number, wood = "#7a5636") {
  line(c, tone(wood, -0.2), h * 0.036, [x, y], [x, y - h]);
  line(c, wood, h * 0.02, [x - h * 0.006, y], [x - h * 0.006, y - h]);
  for (const [up, half] of [[0.95, 0.13], [0.85, 0.1]]) {
    line(c, tone(wood, -0.12), h * 0.024, [x - h * half, y - h * up], [x + h * half, y - h * up]);
    for (const s of [-1, 1]) {
      c.fillStyle = "#eef4f7";
      c.fillRect(x + s * h * half * 0.86 - h * 0.011, y - h * (up + 0.042), h * 0.022, h * 0.036);
    }
  }
}
/** Хоёр цэгийн хооронд унжсан утас; pulse — утсаар гүйх гэрлийн үе (0–1), байхгүй бол гэрэлгүй */
export function wire(c: Ctx, a: Pt, b: Pt, sag: number, color = "#2c2f38", width = 0.8, pulses: readonly number[] = []) {
  const at = (k: number): Pt => [mix(a[0], b[0], k), mix(a[1], b[1], k) + 4 * k * (1 - k) * sag];
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  for (let i = 0; i <= 14; i++) c.lineTo(...at(i / 14));
  c.stroke();
  for (const q of pulses) {
    if (q < 0 || q > 1) continue;
    const [x, y] = at(q);
    glow(c, x, y, 7, "rgba(255,226,130,.95)", "rgba(255,200,80,0)");
    c.fillStyle = "#fffbe4";
    dot(c, x, y, 1.3);
  }
}
/** Хоёр дугуйтай муутуу тэрэг: (0, 0) — дугуйных нь доорх газар; баруун тийш */
export function wagon(c: Ctx, go: number, cover = "#3f5f8a") {
  c.fillStyle = "rgba(30,40,70,.22)";
  dot(c, 0, 1, 36, 4);
  line(c, "#6b4326", 3, [-24, -22], [66, -30]);
  c.fillStyle = fade(c, 0, -66, 0, -20, tone(cover, 0.18), cover, tone(cover, -0.3));
  shape(c, "M-26 -22 L-26 -54 Q-24 -68 0 -68 Q24 -68 26 -54 L26 -22 Z");
  c.fillStyle = "#2a2320";
  shape(c, "M10 -24 L10 -50 Q14 -58 22 -54 L22 -24 Z");
  line(c, "#ffcf5a", 1.4, [-27, -54], [27, -54]);
  c.strokeStyle = "#4a2f1a";
  c.lineWidth = 3.4;
  c.beginPath();
  c.arc(0, -17, 16, 0, TAU);
  c.stroke();
  c.lineWidth = 1.7;
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + go / 17;
    c.moveTo(Math.cos(a) * 15, -17 + Math.sin(a) * 15);
    c.lineTo(-Math.cos(a) * 15, -17 - Math.sin(a) * 15);
  }
  c.stroke();
}
