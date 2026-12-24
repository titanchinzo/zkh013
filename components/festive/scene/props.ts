import { at, dot, fade, glow, heart, line, loop, poly, shape, star, TAU, type Ctx } from "@/components/festive/scene/pen";

// Баярын зураг, «Цасны тулаан»-ы эд зүйлс: гэр, мод, цасан хүн, далбаа, цэцэг, утаа… (x, y) — газарт тулсан цэг, h — өндөр.

// ---------- Гэр, мод ----------

/** Гацуур; snow — мөчирт нь цастай */
export function pine(c: Ctx, x: number, y: number, h: number, tone = 0, snow = true) {
  c.fillStyle = "rgba(58,82,140,.22)";
  dot(c, x + h * 0.1, y, h * 0.34, h * 0.07);
  c.fillStyle = "#5b4032";
  c.fillRect(x - h * 0.035, y - h * 0.14, h * 0.07, h * 0.15);
  const greens = [
    ["#1f5a50", "#2a7364"],
    ["#1b4d52", "#25666a"],
    ["#28635a", "#358071"],
  ][tone % 3];
  for (let i = 0; i < 3; i++) {
    const base = y - h * (0.1 + i * 0.25);
    const half = h * (0.31 - i * 0.075);
    const tip = base - h * 0.42;
    c.fillStyle = greens[0];
    c.beginPath();
    c.moveTo(x, tip);
    c.quadraticCurveTo(x + half * 0.45, base - h * 0.12, x + half, base);
    c.quadraticCurveTo(x, base + h * 0.06, x - half, base);
    c.quadraticCurveTo(x - half * 0.45, base - h * 0.12, x, tip);
    c.fill();
    c.fillStyle = greens[1];
    c.beginPath();
    c.moveTo(x, tip);
    c.quadraticCurveTo(x - half * 0.45, base - h * 0.12, x - half, base);
    c.quadraticCurveTo(x - half * 0.4, base + h * 0.03, x - half * 0.15, base + h * 0.025);
    c.quadraticCurveTo(x - half * 0.1, base - h * 0.2, x, tip);
    c.fill();
    if (!snow) continue;
    c.fillStyle = "#f7fbff";
    c.beginPath();
    c.moveTo(x, tip - h * 0.012);
    c.quadraticCurveTo(x + half * 0.38, base - h * 0.2, x + half * 0.62, base - h * 0.12);
    c.quadraticCurveTo(x + half * 0.3, base - h * 0.13, x + half * 0.12, base - h * 0.19);
    c.quadraticCurveTo(x - half * 0.1, base - h * 0.1, x - half * 0.32, base - h * 0.17);
    c.quadraticCurveTo(x - half * 0.5, base - h * 0.08, x - half * 0.72, base - h * 0.09);
    c.quadraticCurveTo(x - half * 0.36, base - h * 0.22, x, tip - h * 0.012);
    c.fill();
  }
}

/** Навчит мод: дугуй титэм (зун ногоон, намар шар) */
export function tree(c: Ctx, x: number, y: number, h: number, leaf: string, dark: string) {
  c.fillStyle = "rgba(20,40,30,.2)";
  dot(c, x + h * 0.06, y, h * 0.3, h * 0.05);
  line(c, "#6b4a36", h * 0.07, [x, y], [x, y - h * 0.5]);
  line(c, "#6b4a36", h * 0.035, [x, y - h * 0.34], [x + h * 0.13, y - h * 0.52]);
  const crown = (color: string, dx: number, dy: number, k: number) => {
    c.fillStyle = color;
    for (const [px, py, r] of [[-0.17, -0.52, 0.15], [0.17, -0.54, 0.16], [0, -0.44, 0.15], [0, -0.62, 0.17], [-0.1, -0.7, 0.17], [0.1, -0.72, 0.17], [0, -0.86, 0.13]])
      dot(c, x + (px + dx) * h, y + (py + dy) * h, r * h * k);
  };
  crown(dark, 0.015, 0.02, 1);
  crown(leaf, -0.02, -0.015, 0.86);
}

/** Монгол гэр: гэрэлтсэн хаалга; w — өргөн. snow — дээврээ цастай, үгүй бол хээтэй цагаан эсгий */
export function ger(c: Ctx, x: number, y: number, w: number, snow = true) {
  const h = w * 0.3;
  c.fillStyle = snow ? "rgba(58,82,140,.25)" : "rgba(20,50,30,.22)";
  dot(c, x + w * 0.08, y, w * 0.56, w * 0.07);
  // Хана
  c.fillStyle = fade(c, x - w / 2, 0, x + w / 2, 0, "#fdf6e8", "#efe3cd", "#cdbfae");
  c.beginPath();
  c.moveTo(x - w * 0.47, y - h);
  c.lineTo(x - w * 0.47, y - w * 0.02);
  c.quadraticCurveTo(x, y + w * 0.05, x + w * 0.47, y - w * 0.02);
  c.lineTo(x + w * 0.47, y - h);
  c.closePath();
  c.fill();
  // Бүслүүр
  c.strokeStyle = "#c1443c";
  c.lineWidth = Math.max(w > 60 ? 1 : 0.6, w * 0.022);
  for (const k of [0.36, 0.72]) {
    c.beginPath();
    c.moveTo(x - w * 0.47, y - h * k);
    c.quadraticCurveTo(x, y - h * k + w * 0.05, x + w * 0.47, y - h * k);
    c.stroke();
  }
  // Дээвэр, өрх
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.moveTo(x - w * 0.52, y - h * 0.96);
  c.quadraticCurveTo(x - w * 0.3, y - h * 1.75, x - w * 0.09, y - h * 1.95);
  c.lineTo(x + w * 0.09, y - h * 1.95);
  c.quadraticCurveTo(x + w * 0.3, y - h * 1.75, x + w * 0.52, y - h * 0.96);
  c.quadraticCurveTo(x, y - h * 0.78, x - w * 0.52, y - h * 0.96);
  c.fill();
  c.fillStyle = snow ? "rgba(140,164,214,.4)" : "rgba(170,160,140,.35)";
  c.beginPath();
  c.moveTo(x + w * 0.09, y - h * 1.95);
  c.quadraticCurveTo(x + w * 0.3, y - h * 1.75, x + w * 0.52, y - h * 0.96);
  c.quadraticCurveTo(x + w * 0.35, y - h * 0.88, x + w * 0.2, y - h * 0.88);
  c.quadraticCurveTo(x + w * 0.18, y - h * 1.5, x + w * 0.09, y - h * 1.95);
  c.fill();
  if (!snow) {
    // Дээврийн цэнхэр хээ
    c.strokeStyle = "#2f7fd0";
    c.lineWidth = w * 0.02;
    c.beginPath();
    c.moveTo(x - w * 0.47, y - h * 1.08);
    c.quadraticCurveTo(x, y - h * 0.9, x + w * 0.47, y - h * 1.08);
    c.stroke();
    c.fillStyle = "#2f7fd0";
    for (const k of [-0.26, 0, 0.26]) poly(c, [[x + k * w, y - h * (1.36 - Math.abs(k) * 0.35)], [x + (k + 0.05) * w, y - h * 1.18], [x + k * w, y - h * 1.02], [x + (k - 0.05) * w, y - h * 1.18]]);
  }
  c.fillStyle = "#8d4a34";
  c.fillRect(x - w * 0.09, y - h * 2.03, w * 0.18, h * 0.12);
  // Хаалга
  c.fillStyle = "#b5402f";
  c.fillRect(x - w * 0.11, y - h * 0.86, w * 0.22, h * 0.88);
  c.fillStyle = "#ffd36b";
  c.fillRect(x - w * 0.075, y - h * 0.76, w * 0.15, h * 0.4);
  c.fillStyle = "#e98b32";
  c.fillRect(x - w * 0.075, y - h * 0.28, w * 0.15, h * 0.2);
  if (!snow) return;
  // Цонхны гэрэл цасан дээр
  c.save();
  c.translate(x, y + w * 0.03);
  c.scale(1, 0.35);
  glow(c, 0, 0, w * 0.34, "rgba(255,205,110,.55)", "rgba(255,205,110,0)");
  c.restore();
}

// ---------- Шинэ жил ----------

/** wave — баруун гараа даллах өнцөг */
export function snowman(c: Ctx, x: number, y: number, h: number, wave = 0) {
  c.fillStyle = "rgba(58,82,140,.25)";
  dot(c, x + h * 0.08, y, h * 0.32, h * 0.07);
  const ball = (cy: number, r: number) => {
    const g = c.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.1, x, cy, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.7, "#eef4ff");
    g.addColorStop(1, "#b4c8ea");
    c.fillStyle = g;
    dot(c, x, cy, r);
  };
  ball(y - h * 0.22, h * 0.24);
  ball(y - h * 0.54, h * 0.18);
  ball(y - h * 0.79, h * 0.14);
  const twig = Math.max(h > 50 ? 1 : 0.6, h * 0.022);
  line(c, "#6b4a36", twig, [x - h * 0.16, y - h * 0.58], [x - h * 0.34, y - h * 0.74]);
  const hand = [x + h * (0.16 + 0.21 * Math.cos(0.6 + wave)), y - h * (0.58 + 0.21 * Math.sin(0.6 + wave))] as const;
  line(c, "#6b4a36", twig, [x + h * 0.16, y - h * 0.58], hand);
  c.fillStyle = "#d8333f";
  c.beginPath();
  c.roundRect(x - h * 0.15, y - h * 0.7, h * 0.3, h * 0.06, h * 0.03);
  c.roundRect(x + h * 0.04, y - h * 0.68, h * 0.06, h * 0.2, h * 0.02);
  c.fill();
  c.fillStyle = "#26324f";
  dot(c, x - h * 0.05, y - h * 0.82, h * 0.018);
  dot(c, x + h * 0.05, y - h * 0.82, h * 0.018);
  dot(c, x, y - h * 0.55, h * 0.017);
  dot(c, x, y - h * 0.47, h * 0.017);
  c.fillStyle = "#f08a35";
  poly(c, [[x, y - h * 0.795], [x + h * 0.13, y - h * 0.775], [x, y - h * 0.76]]);
  // Ангийн ногоон малгай
  c.fillStyle = "#2f7d4f";
  c.beginPath();
  c.ellipse(x, y - h * 0.9, h * 0.13, h * 0.09, 0, Math.PI, 0);
  c.fill();
  c.fillStyle = "#1f5a38";
  c.fillRect(x - h * 0.15, y - h * 0.905, h * 0.3, h * 0.03);
}

/** Сүлд модны гэрлүүдийн байрлал (0–1: өндөр, хажуу тийш) */
const BULBS = [
  [0.2, -0.62], [0.17, -0.1], [0.21, 0.5], [0.31, 0.72], [0.36, 0.15], [0.33, -0.36], [0.46, -0.58], [0.5, 0.42], [0.54, -0.12],
  [0.64, 0.5], [0.68, -0.42], [0.77, 0.1], [0.85, -0.2],
] as const;
const BULB_COLORS = ["#ff5964", "#ffd84d", "#5ad1ff", "#7de38b", "#ff9ff3"];
const spread = (k: number) => 0.36 * (1 - k) + 0.02;

export type Tree = { x: number; y: number; h: number };

/** Сүлд мод; гэрлүүд нь тусдаа (drawTreeLights) — тэд анивчина */
export function newYearTree(c: Ctx, { x, y, h }: Tree) {
  pine(c, x, y, h, 0);
  c.strokeStyle = "rgba(255,225,140,.55)";
  c.lineWidth = Math.max(h > 80 ? 0.8 : 0.5, h * 0.009);
  for (const [k, tilt] of [[0.2, 0.05], [0.4, -0.05], [0.58, 0.045], [0.74, -0.035]]) {
    const half = spread(k) * h * 0.86;
    c.beginPath();
    c.moveTo(x - half, y - h * (k + tilt));
    c.quadraticCurveTo(x, y - h * (k - 0.09), x + half, y - h * (k - tilt));
    c.stroke();
  }
}

/** Анивчих гэрэл, оройн од; time — мс */
export function drawTreeLights(c: Ctx, { x, y, h }: Tree, time: number) {
  BULBS.forEach(([k, side], i) => {
    const lit = Math.sin(time / 420 + i * 2.1) > -0.25;
    const bx = x + side * spread(k) * h;
    const by = y - k * h;
    c.fillStyle = BULB_COLORS[i % BULB_COLORS.length];
    if (lit) {
      c.globalAlpha = 0.3;
      dot(c, bx, by, h * 0.045);
    }
    c.globalAlpha = lit ? 1 : 0.55;
    dot(c, bx, by, h * 0.019);
  });
  c.globalAlpha = 0.28 + 0.14 * Math.sin(time / 500);
  c.fillStyle = "#ffe58a";
  dot(c, x, y - h * 1.02, h * 0.11);
  c.globalAlpha = 1;
  c.fillStyle = "#ffd23f";
  star(c, x, y - h * 1.02, h * 0.066);
}

export function gift(c: Ctx, x: number, y: number, s: number, color: string, ribbon: string) {
  c.fillStyle = "rgba(58,82,140,.2)";
  dot(c, x, y, s * 0.62, s * 0.12);
  c.fillStyle = color;
  c.fillRect(x - s / 2, y - s * 0.72, s, s * 0.72);
  c.fillStyle = "rgba(0,0,0,.12)";
  c.fillRect(x + s * 0.16, y - s * 0.72, s * 0.34, s * 0.72);
  c.fillStyle = color;
  c.fillRect(x - s * 0.56, y - s * 0.86, s * 1.12, s * 0.22);
  c.fillStyle = ribbon;
  c.fillRect(x - s * 0.09, y - s * 0.86, s * 0.18, s * 0.86);
  dot(c, x - s * 0.17, y - s * 0.95, s * 0.17, s * 0.1, 0.5);
  dot(c, x + s * 0.17, y - s * 0.95, s * 0.17, s * 0.1, -0.5);
}

// ---------- Утаа, уур, гэрэл ----------

/** Дээш хөөрч сарних утаа; hearts — зүрх хэлбэртэй */
export function smoke(c: Ctx, x: number, y: number, size: number, t: number, color = "236,238,255", hearts = false) {
  const n = hearts ? 4 : 6;
  for (let i = 0; i < n; i++) {
    const k = loop(t / 6 + i / n, 1);
    const a = (hearts ? 0.85 : 0.34) * (1 - k) * Math.min(1, k * 6);
    c.fillStyle = `rgba(${color},${a})`;
    const [px, py] = [x + Math.sin(k * 4 + i) * size * 0.05 + k * size * 0.16, y - k * size * 0.6];
    if (hearts) heart(c, px, py, size * (0.035 + k * 0.055));
    else dot(c, px, py, size * (0.022 + k * 0.06));
  }
}

/** Халуун цай, буузны уур: зөөлөн долгионтой гурван судал */
export function steam(c: Ctx, x: number, y: number, h: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const k = loop(t / 2.4 + i / 3, 1);
    c.strokeStyle = `rgba(255,255,255,${0.65 * Math.sin(k * Math.PI)})`;
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.beginPath();
    for (let j = 0; j <= 6; j++) c.lineTo(x + (i - 1) * 4.5 + Math.sin(j * 1.1 + t * 2 + i * 2) * 1.6, y - k * h * 0.5 - (j / 6) * h * 0.5);
    c.stroke();
  }
}

/** Мэлмэлзэх дөл */
export function flame(c: Ctx, x: number, y: number, h: number, t: number) {
  const k = 1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 23) * 0.05;
  const lean = Math.sin(t * 5) * h * 0.06;
  glow(c, x, y - h * 0.5, h * 1.7, "rgba(255,190,80,.42)", "rgba(255,170,60,0)");
  for (const [size, color] of [[1, "#ff9d2e"], [0.62, "#ffe27a"]] as const) {
    const s = h * size;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + lean, y - s * k);
    c.bezierCurveTo(x + s * 0.12 + lean, y - s * 0.62, x + s * 0.34, y - s * 0.42, x + s * 0.24, y - s * 0.14);
    c.quadraticCurveTo(x, y + s * 0.08, x - s * 0.24, y - s * 0.14);
    c.bezierCurveTo(x - s * 0.34, y - s * 0.42, x - s * 0.12 + lean, y - s * 0.62, x + lean, y - s * k);
    c.fill();
  }
}

/** Төвөөсөө цацарсан туяа (эргэнэ) */
export function rays(c: Ctx, x: number, y: number, r: number, n: number, color: string, turn: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},.5)`);
  g.addColorStop(1, `rgba(${color},0)`);
  c.fillStyle = g;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + turn;
    c.moveTo(x, y);
    c.arc(x, y, r, a, a + TAU / n / 2.2);
  }
  c.fill();
}

/** Гялалзаа: дөрвөн талт од */
export function twinkle(c: Ctx, x: number, y: number, r: number, k: number) {
  if (k <= 0) return;
  star(c, x, y, r * k, 0, 0.22, 4);
}

// ---------- Далбаа, туг ----------

/** Салхинд намирах далбаа: (x, y) — ишний талын дээд булан, w — өргөн (өндөр нь хагас). image — public/holiday/flag-mn.svg */
export function flag(c: Ctx, image: CanvasImageSource | null, x: number, y: number, w: number, t: number, dir: 1 | -1 = 1) {
  const n = Math.max(8, Math.round(w / 3.5));
  const h = w / 2;
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const loose = Math.min(1, k * 2.4);
    const wave = Math.sin(t * 5 - k * 6) * w * 0.045 * loose;
    const slope = Math.cos(t * 5 - k * 6) * loose;
    const wide = w / n + 0.3;
    if (image) c.drawImage(image, k * 240, 0, 240 / n, 120, k * w, wave, wide, h);
    else {
      c.fillStyle = k < 1 / 3 || k >= 2 / 3 ? "#da2031" : "#0066b2";
      c.fillRect(k * w, wave, wide, h);
    }
    c.fillStyle = slope > 0 ? `rgba(0,0,30,${slope * 0.16})` : `rgba(255,255,255,${-slope * 0.13})`;
    c.fillRect(k * w, wave, wide, h);
  }
  c.restore();
}

export function pole(c: Ctx, x: number, y: number, h: number, width = 1.6, top = "#ffcf4a") {
  line(c, "#d9dde6", width, [x, y], [x, y - h]);
  line(c, "rgba(60,70,95,.45)", width * 0.4, [x + width * 0.25, y], [x + width * 0.25, y - h]);
  c.fillStyle = top;
  dot(c, x, y - h, width * 1.15);
}

/** Гартаа барьсан жижиг далбаа: (x, y) — гар */
export function handFlag(c: Ctx, image: CanvasImageSource | null, x: number, y: number, t: number, size = 40) {
  line(c, "#e8c98a", 2.4, [x, y + 7], [x, y - size * 1.12]);
  flag(c, image, x, y - size * 1.12, size, t);
}

/** Сүлд (туг): гурвалсан үзүүр, хялгасан дэлбээ. hair — цагаан (энхийн) эсвэл хар */
export function banner(c: Ctx, x: number, y: number, h: number, t: number, hair = "#f6f1e6", shade = "#cfc4ae") {
  line(c, "#8a5a34", 1.7, [x, y], [x, y - h]);
  const top = y - h;
  // Сэрээн үзүүр
  c.fillStyle = "#e8b53a";
  shape3(c, x, top);
  c.fillStyle = "#c98f22";
  dot(c, x, top + 1.5, h * 0.075, h * 0.026);
  // Хялгас
  const sway = Math.sin(t * 2.2 + x) * h * 0.02;
  for (const [color, k] of [[shade, 1], [hair, 0.86]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x - h * 0.065 * k, top + 2);
    c.bezierCurveTo(x - h * 0.13 * k, top + h * 0.12, x - h * 0.1 * k + sway, top + h * 0.25, x - h * 0.075 * k + sway * 2, top + h * 0.37);
    for (let i = 0; i <= 6; i++) c.lineTo(x + (i / 6 - 0.5) * h * 0.15 * k + sway * 2, top + h * (0.37 + (i % 2 ? 0.045 : 0)) * (k === 1 ? 1 : 0.95));
    c.bezierCurveTo(x + h * 0.1 * k + sway, top + h * 0.25, x + h * 0.13 * k, top + h * 0.12, x + h * 0.065 * k, top + 2);
    c.fill();
  }
}
function shape3(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  shape(c, "M0 -9 Q2.4 -5 1 -1 L-1 -1 Q-2.4 -5 0 -9 Z M-1 -1 Q-5 -2 -4.4 -6.4 Q-2.6 -4 -.6 -2.4 Z M1 -1 Q5 -2 4.4 -6.4 Q2.6 -4 .6 -2.4 Z");
  c.restore();
}

// ---------- Цэцэг, навч ----------

/** Алтанзул; open — дэлгэрсэн хэмжээ (0–1), sway — найгалт */
export function tulip(c: Ctx, x: number, y: number, h: number, color: string, dark: string, open = 1, sway = 0) {
  const top = [x + sway * h * 0.2, y - h * (0.35 + 0.65 * open)] as const;
  c.strokeStyle = "#3f9a55";
  c.lineWidth = h * 0.055;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x, y - h * 0.4, top[0], top[1] + h * 0.1);
  c.stroke();
  c.fillStyle = "#4cb066";
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + side * h * 0.2, y - h * 0.18, x + side * h * 0.17, y - h * 0.5 * (0.5 + open / 2));
    c.quadraticCurveTo(x + side * h * 0.03, y - h * 0.26, x, y);
    c.fill();
  }
  const s = h * 0.2 * (0.55 + 0.45 * open);
  const [tx, ty] = top;
  const flare = 0.62 + 0.38 * open;
  c.fillStyle = dark;
  c.beginPath();
  c.moveTo(tx, ty + s * 0.9);
  c.bezierCurveTo(tx - s * 1.1, ty + s * 0.8, tx - s * flare, ty - s * 0.5, tx - s * flare * 0.95, ty - s);
  c.lineTo(tx, ty - s * 0.3);
  c.lineTo(tx + s * flare * 0.95, ty - s);
  c.bezierCurveTo(tx + s * flare, ty - s * 0.5, tx + s * 1.1, ty + s * 0.8, tx, ty + s * 0.9);
  c.fill();
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(tx, ty + s * 0.9);
  c.bezierCurveTo(tx - s * 0.75, ty + s * 0.4, tx - s * 0.5, ty - s * 0.6, tx, ty - s * 1.15);
  c.bezierCurveTo(tx + s * 0.5, ty - s * 0.6, tx + s * 0.75, ty + s * 0.4, tx, ty + s * 0.9);
  c.fill();
}

/** Жижиг цэцэг (таван дэлбээтэй) */
export function blossom(c: Ctx, x: number, y: number, r: number, color: string, heart = "#ffd34d", turn = 0) {
  c.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + turn;
    dot(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5);
  }
  c.fillStyle = heart;
  dot(c, x, y, r * 0.36);
}

/** Гартаа барьсан баглаа цэцэг */
export function bouquet(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = "#4cb066";
  for (const a of [-0.8, -0.3, 0.3, 0.8]) dot(c, x + Math.sin(a) * s * 0.85, y - Math.cos(a) * s * 0.75, s * 0.2, s * 0.42, a);
  poly(c, [[x - s * 0.42, y - s * 0.3], [x + s * 0.42, y - s * 0.3], [x, y + s * 0.75]]);
  c.fillStyle = "#fff4fb";
  poly(c, [[x - s * 0.5, y - s * 0.36], [x, y - s * 0.1], [x + s * 0.5, y - s * 0.36], [x + s * 0.12, y + s * 0.8], [x - s * 0.12, y + s * 0.8]]);
  c.fillStyle = "#e8467c";
  c.fillRect(x - s * 0.2, y + s * 0.18, s * 0.4, s * 0.13);
  for (const [dx, dy, color] of [[-0.42, -0.62, "#ff7fae"], [0.42, -0.62, "#ffd34d"], [0, -0.88, "#ff5d8f"], [-0.12, -0.45, "#ffffff"], [0.2, -0.42, "#c78bff"]] as const)
    blossom(c, x + dx * s, y + dy * s, s * 0.3, color, color === "#ffd34d" ? "#e8743a" : "#ffd34d");
}

/** Чихмэл баавгай: (x, y) — голд нь, s — өндөр */
export function teddy(c: Ctx, x: number, y: number, s: number) {
  at(c, x, y, s / 40, () => {
    c.fillStyle = "#a9703a";
    for (const side of [-1, 1]) {
      dot(c, side * 8, -16, 4.6);
      dot(c, side * 7.6, 15, 5.6, 5);
      dot(c, side * 10.5, 2.5, 3.8, 6.4, side * -0.75);
    }
    c.fillStyle = "#c98a4b";
    dot(c, 0, 7, 9.6, 10.4);
    dot(c, 0, -9, 10.8, 9.6);
    c.fillStyle = "#f3d6a8";
    dot(c, 0, 8.6, 5.8, 6.6);
    dot(c, 0, -5.4, 5, 3.8);
    for (const side of [-1, 1]) {
      dot(c, side * 8, -16, 2.2);
      dot(c, side * 7.8, 15.4, 2.8);
    }
    c.fillStyle = "#3a2420";
    dot(c, 0, -7, 1.9, 1.4);
    for (const side of [-1, 1]) dot(c, side * 4.4, -11, 1.4);
    c.fillStyle = "#e8467c";
    for (const side of [-1, 1]) poly(c, [[0, 0.6], [side * 6.4, -2.4], [side * 6.4, 3.6]]);
    dot(c, 0, 0.6, 1.8);
  });
}

/** Өвсний бөөгнөрөл */
export function grass(c: Ctx, x: number, y: number, h: number, color: string, sway = 0) {
  c.strokeStyle = color;
  c.lineWidth = h * 0.16;
  c.lineCap = "round";
  c.beginPath();
  for (const [dx, k] of [[-0.45, 0.7], [-0.15, 1], [0.15, 0.9], [0.45, 0.65]]) {
    c.moveTo(x + dx * h * 0.4, y);
    c.quadraticCurveTo(x + dx * h * 0.5, y - h * k * 0.5, x + dx * h * 0.9 + sway * h * 0.3 * k, y - h * k);
  }
  c.stroke();
}

export function leaf(c: Ctx, x: number, y: number, r: number, turn: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 0.85, -r * 0.1, 0, r);
  c.quadraticCurveTo(-r * 0.85, -r * 0.1, 0, -r);
  c.fill();
  line(c, "rgba(90,40,10,.4)", r * 0.12, [0, -r * 0.7], [0, r * 1.35]);
  c.restore();
}

// ---------- Бусад ----------

/** Хөөсөрсөн үүл; color — биеийн өнгө, shade — доод тал */
export function cloud(c: Ctx, x: number, y: number, w: number, color = "#ffffff", shade = "#dfe8f7") {
  for (const [tone, dy] of [[shade, 0.03], [color, 0]] as const) {
    c.fillStyle = tone;
    for (const [dx, up, r] of [[-0.3, 0.02, 0.13], [-0.12, 0.09, 0.18], [0.1, 0.11, 0.2], [0.29, 0.03, 0.15]]) dot(c, x + dx * w, y - up * w + dy * w, r * w);
    c.beginPath();
    c.roundRect(x - w * 0.43, y - w * 0.07 + dy * w, w * 0.86, w * 0.15, w * 0.075);
    c.fill();
  }
}

/** Хий дүүргэсэн бөмбөлөг, утас нь (tx, ty) гарт */
export function balloon(c: Ctx, x: number, y: number, r: number, color: string, tx: number, ty: number) {
  c.strokeStyle = "rgba(255,255,255,.75)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(x, y + r * 1.25);
  c.quadraticCurveTo((x + tx) / 2 + 2, (y + ty) / 2 + 5, tx, ty);
  c.stroke();
  c.fillStyle = color;
  dot(c, x, y, r, r * 1.18);
  poly(c, [[x - r * 0.2, y + r * 1.35], [x + r * 0.2, y + r * 1.35], [x, y + r * 1.08]]);
  c.fillStyle = "rgba(255,255,255,.5)";
  dot(c, x - r * 0.36, y - r * 0.45, r * 0.18, r * 0.32, 0.5);
}

/** Нот */
export function note(c: Ctx, x: number, y: number, s: number, color: string, pair = false) {
  c.fillStyle = color;
  dot(c, x, y, s * 0.28, s * 0.2, -0.4);
  line(c, color, s * 0.11, [x + s * 0.24, y - s * 0.05], [x + s * 0.24, y - s]);
  if (pair) {
    c.fillStyle = color;
    dot(c, x + s * 0.7, y - s * 0.1, s * 0.28, s * 0.2, -0.4);
    line(c, color, s * 0.11, [x + s * 0.94, y - s * 0.15], [x + s * 0.94, y - s * 1.1]);
    line(c, color, s * 0.2, [x + s * 0.24, y - s], [x + s * 0.94, y - s * 1.1]);
  } else line(c, color, s * 0.13, [x + s * 0.24, y - s], [x + s * 0.5, y - s * 0.66]);
}

/** Хоёр гар дээр дэлгэсэн хадаг: a, b — гарууд */
export function hadag(c: Ctx, a: readonly [number, number], b: readonly [number, number], t: number, color = "#4aa8f0", dark = "#2b7fc8") {
  const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const drop = 16 + Math.sin(t * 2.4) * 1.2;
  c.lineCap = "round";
  for (const [tone, dy, width] of [[dark, 1.4, 4.4], [color, 0, 3.6]] as const) {
    c.strokeStyle = tone;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(a[0] - 1 + Math.sin(t * 2) * 1.6, a[1] + drop + dy);
    c.quadraticCurveTo(a[0] - 1, a[1] + 5 + dy, a[0], a[1] - 1 + dy);
    c.quadraticCurveTo(mx, my + 5 + dy, b[0], b[1] - 1 + dy);
    c.quadraticCurveTo(b[0] + 1, b[1] + 5 + dy, b[0] + 1 + Math.sin(t * 2 + 1) * 1.6, b[1] + drop + dy);
    c.stroke();
  }
}
