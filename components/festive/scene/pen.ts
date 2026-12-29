// Баярын хөдөлгөөнт зураг, «Цасны тулаан»-ы хуваалцах энгийн зураасууд (canvas).

export type Ctx = CanvasRenderingContext2D;
export type Pt = readonly [number, number];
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

/** Цэгүүдийг дайрсан гөлгөр муруйг замд нэмнэ; start — шинээр эхлэх, үгүй бол одоогийн цэгээс залгана */
export function curve(c: Ctx, points: readonly Pt[], start = true) {
  if (start) c.moveTo(...points[0]);
  else c.lineTo(...points[0]);
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
}
/** Цэгүүдийг дайрсан гөлгөр битүү хэлбэр */
export function blob(c: Ctx, points: readonly Pt[]) {
  const n = points.length;
  const p = (i: number) => points[(i + n) % n];
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 0; i < n; i++) c.bezierCurveTo(p(i)[0] + (p(i + 1)[0] - p(i - 1)[0]) / 6, p(i)[1] + (p(i + 1)[1] - p(i - 1)[1]) / 6, p(i + 1)[0] - (p(i + 2)[0] - p(i)[0]) / 6, p(i + 1)[1] - (p(i + 2)[1] - p(i)[1]) / 6, ...p(i + 1));
  c.closePath();
}

const tones = new Map<string, string>();
/** Өнгийг цайруулах (k > 0), бараантуулах (k < 0); зөвхөн #rrggbb */
export function tone(color: string, k: number) {
  if (!k || color.length !== 7) return color;
  const key = color + k;
  let made = tones.get(key);
  if (!made) {
    // Сүүдэр нь хар биш, гүн хүрэн ягаан тийшээ
    const to = k > 0 ? [255, 250, 240] : [30, 16, 40];
    const mixed = [1, 3, 5].map((i, j) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - Math.abs(k)) + to[j] * Math.abs(k)));
    tones.set(key, (made = `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`));
  }
  return made;
}

/** Хоёр үзүүр нь өөр бүдүүн мөч: гэрэл зүүн дээрээс тусаж, нөгөө тал нь сүүдэртэй. ends — үзүүрүүд нь хэр дугуй (0 — тэгш, 1 — бөөрөнхий) */
export function bone(c: Ctx, a: Pt, ra: number, b: Pt, rb: number, color: string, dark = tone(color, -0.24), ends: readonly [number, number] = [1, 1], lit = tone(color, 0.12)) {
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  let [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
  if (nx * 0.75 + ny * 0.66 > 0) [nx, ny] = [-nx, -ny];
  const r = Math.max(ra, rb);
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const g = c.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
  g.addColorStop(0, lit);
  g.addColorStop(0.45, color);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(a[0], a[1], ra * ends[0], ra, angle, Math.PI / 2, Math.PI * 1.5);
  c.ellipse(b[0], b[1], rb * ends[1], rb, angle, -Math.PI / 2, Math.PI / 2);
  c.closePath();
  c.fill();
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

/** Зурах хүрээ: [зүүн, дээд, баруун, доод] — (x, y)-ээс, k-гаар томруулахын өмнөх нэгжээр */
export type Box = readonly [left: number, top: number, right: number, bottom: number];
/** Нэг эргэлтийг хэдэн кадраар */
const STEPS = 16;
export type Cells = Map<string, HTMLCanvasElement>;
let cells: Cells = new Map();
/** Хадгалсан кадрууд зураг (Painter) бүрд тусдаа: нэг нь хаагдахад нөгөөгийнх нь арилахгүй. Кадр бүрийн эхэнд */
export const keepIn = (own: Cells) => { cells = own; };
/** iOS хаагдсан canvas-ийн санах ойг удтал барьдаг тул шууд чөлөөлнө */
export const release = (canvases: Iterable<HTMLCanvasElement>) => { for (const canvas of canvases) canvas.width = canvas.height = 0; };
/**
 * Ард нь давхих, гүйх олон дүр: нэг эргэлтийн (turn 0–1) кадруудыг анх хэрэг болоход нь зурж хадгалаад, дараа нь зөвхөн хуулна.
 * Кадр бүрд шинээр зурвал зургийн ачааллын тал нь эндээс гардаг. draw зөвхөн turn-аас хамаарна, id — дүр бүрд өөр;
 * толин тусгалтай (at-ийн flip) дотор хэрэглэхгүй.
 */
export function replay(c: Ctx, id: string, x: number, y: number, k: number, turn: number, [left, top, right, bottom]: Box, draw: (c: Ctx, turn: number) => void) {
  const { a, d, e, f } = c.getTransform();
  const size = a * k;
  const step = Math.floor(loop(turn, 1) * STEPS);
  const key = `${id} ${step} ${size.toFixed(3)}`;
  let cell = cells.get(key);
  if (!cell) {
    // Цонхны хэмжээ өөрчлөгдөх бүрд шинээр зурагдана: хуучнууд нь санах ойд хуримтлагдахгүй
    if (cells.size >= 300) {
      release(cells.values());
      cells.clear();
    }
    cell = document.createElement("canvas");
    [cell.width, cell.height] = [Math.ceil((right - left) * size), Math.ceil((bottom - top) * size)];
    const own = cell.getContext("2d")!;
    own.scale(size, size);
    own.translate(-left, -top);
    draw(own, step / STEPS);
    cells.set(key, cell);
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  // Бүтэн пиксел дээр тавина: бүдгэрэхгүй
  c.drawImage(cell, Math.round(e + (x + left * k) * a), Math.round(f + (y + top * k) * d));
  c.restore();
}

/** Олон хэсэгтэй дүрийг бүхэлд нь тунгалагжуулна (давхцсан хэсгүүд нь нэвт харагдахгүй): тусад нь зураад нэг зураг болгож тавина */
export function veil(c: Ctx, alpha: number, draw: (c: Ctx) => void) {
  if (alpha <= 0) return;
  if (alpha >= 1) {
    draw(c);
    return;
  }
  let cell = cells.get("veil");
  if (!cell) cells.set("veil", (cell = document.createElement("canvas")));
  const { width, height } = c.canvas;
  if (cell.width !== width || cell.height !== height) [cell.width, cell.height] = [width, height];
  const own = cell.getContext("2d")!;
  own.setTransform(1, 0, 0, 1, 0, 0);
  own.clearRect(0, 0, width, height);
  own.setTransform(c.getTransform());
  draw(own);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = alpha;
  c.drawImage(cell, 0, 0);
  c.restore();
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
