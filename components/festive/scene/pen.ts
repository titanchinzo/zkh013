// Баярын хөдөлгөөнт зураг, «Цасны тулаан»-ы хуваалцах энгийн зураасууд (canvas).

export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

/** Дугуй, зууван */
export function dot(c: Ctx, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, TAU);
  c.fill();
}

export function poly(c: Ctx, points: readonly (readonly [number, number])[]) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** Дугуй үзүүртэй зураас */
export function line(c: Ctx, color: string, width: number, ...points: readonly (readonly [number, number])[]) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

/** Нэг цэгээс angle өнцгөөр (0 — доош, хажуу тийш нэмэгдэнэ) гарсан мөч; үзүүрийг нь буцаана */
export function limb(c: Ctx, x: number, y: number, angle: number, length: number, width: number, color: string) {
  const end = [x + Math.sin(angle) * length, y + Math.cos(angle) * length] as const;
  line(c, color, width, [x, y], end);
  return end;
}

const shapes = new Map<string, Path2D>();
/** SVG замаар (d) дүүргэнэ */
export function shape(c: Ctx, d: string, color?: string | CanvasGradient) {
  let path = shapes.get(d);
  if (!path) shapes.set(d, (path = new Path2D(d)));
  if (color) c.fillStyle = color;
  c.fill(path);
}

export function star(c: Ctx, x: number, y: number, r: number, turn = 0, inner = 0.44, points = 5) {
  c.beginPath();
  for (let j = 0; j < points * 2; j++) {
    const a = (j * Math.PI) / points - Math.PI / 2 + turn;
    const k = j % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
}

export function heart(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r, y - r * 1.65, x, y - r * 0.65);
  c.bezierCurveTo(x + r, y - r * 1.65, x + r * 1.9, y - r * 0.3, x, y + r);
  c.fill();
}

/** (x, y) цэгт k дахин томруулж зурна; flip — толин тусгал */
export function at(c: Ctx, x: number, y: number, k: number, draw: () => void, flip = false) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -k : k, k);
  draw();
  c.restore();
}

/** Дээрээс доош (эсвэл заасан чиглэлд) шилжих өнгө */
export function fade(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...stops: string[]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  return g;
}
export function glow(c: Ctx, x: number, y: number, r: number, color: string, clear: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, clear);
  c.fillStyle = g;
  dot(c, x, y, r);
}

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 → 1 зөөлөн */
export const ease = (k: number) => { const v = clamp(k); return v * v * (3 - 2 * v); };
/** a → b хугацаанд 0 → 1 */
export const during = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** a-аас b хүртэл гарч ирээд арилна */
export const pulse = (t: number, a: number, b: number, edge = 0.4) => Math.min(during(t, a, a + edge), 1 - during(t, b - edge, b));
export const loop = (v: number, size: number) => ((v % size) + size) % size;
/** i дугаартай зүйлийн тогтмол «санамсаргүй» тоо (0–1) */
export const rand = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
