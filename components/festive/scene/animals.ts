import { dot, limb, line, poly, shape, TAU, type Ctx } from "@/components/festive/scene/pen";

// Баярын зургийн амьтад: хажуугаасаа, баруун тийш харсан. (0, 0) — биеийн доорх газар. phase — алхааны үе (рад), pace — 0
// зогсоо, 0.5 алхаа, 1 давхиа.

type Coat = { body: string; dark: string; light: string; legs: string; hoof: string };

/** Хоёр үетэй хөл: hip — ташаа, swing — урагш хойш, bend — өвдөг */
function leg(c: Ctx, x: number, y: number, long: number, width: number, swing: number, bend: number, coat: Coat, far: boolean) {
  const color = far ? coat.dark : coat.legs;
  const [kx, ky] = limb(c, x, y, swing, long * 0.52, width * 1.25, color);
  const [hx, hy] = limb(c, kx, ky, swing - bend, long * 0.46, width, color);
  c.fillStyle = coat.hoof;
  c.save();
  c.translate(hx, hy);
  c.rotate(-(swing - bend));
  c.beginPath();
  c.roundRect(-width * 0.62, -width * 0.2, width * 1.35, width * 0.85, width * 0.25);
  c.fill();
  c.restore();
}

type Gait = { phase: number; pace: number };
/** Дөрвөн хөл: far — цаад талынх. Давхихад урд, хойд хос хөл ээлжилнэ, алхахад зөрүүлж */
function legs(c: Ctx, coat: Coat, { phase, pace }: Gait, front: number, hind: number, y: number, width: number, far: boolean) {
  const run = pace > 0.6;
  const reach = run ? 0.85 : 0.42 * Math.min(1, pace * 2);
  const at = (shift: number) => {
    const a = phase + shift;
    return [Math.sin(a) * reach, Math.max(0, Math.cos(a)) * (run ? 1.25 : 0.75) * Math.min(1, pace * 2)] as const;
  };
  const shift = far ? (run ? 0.55 : Math.PI) : 0;
  const [f, fb] = at(shift);
  const [h, hb] = at(shift + (run ? Math.PI * 0.82 : Math.PI * 0.5));
  const dx = far ? 4.5 : 0;
  leg(c, hind + dx, y, -y, width, h * 0.9, hb * 0.9, coat, far);
  leg(c, front + dx, y, -y, width, f, fb, coat, far);
}

const bob = ({ phase, pace }: Gait) => (pace > 0.6 ? Math.sin(phase * 1) * 3 - 3.5 : -Math.abs(Math.sin(phase)) * 1.2 * pace);

export type HorseLook = Coat & { mane: string; blaze?: boolean; saddle?: string; cloth?: string };
const horse = (body: string, dark: string, light: string, mane: string, legs = body, extra: Partial<HorseLook> = {}): HorseLook => ({ body, dark, light, mane, legs, hoof: "#3a2c26", saddle: "#b5402f", cloth: "#2f6fc4", ...extra });
export const HORSES = {
  bay: horse("#a9643a", "#7c4526", "#c98558", "#35231c", "#8a4f2e"),
  dun: horse("#e2b56c", "#b98c48", "#f3d49b", "#4a3428", "#c79a55", { cloth: "#c2343c", saddle: "#8a4a2a" }),
  grey: horse("#eef0f4", "#b9c0cc", "#ffffff", "#c7ccd6", "#d9dde5", { cloth: "#2f6fc4" }),
  black: horse("#4a4450", "#2f2b35", "#6a6372", "#221f28", "#3b3642", { blaze: true, cloth: "#d8a332" }),
  chestnut: horse("#c8743a", "#9a5226", "#e39a63", "#f0cf94", "#b5652f", { blaze: true, cloth: "#38966a" }),
};

/** Монгол адуу; rider — нуруун дээр нь зурах зүйл: (x, y) — эмээлийн төв */
export function drawHorse(c: Ctx, look: HorseLook, gait: Gait, rider?: () => void, flow = 1) {
  const run = gait.pace > 0.6;
  c.save();
  c.translate(0, bob(gait));
  if (run) c.rotate(Math.sin(gait.phase + 0.9) * 0.05);
  legs(c, look, gait, 15, -17, -25, 5.6, true);
  // Сүүл
  const wind = Math.sin(gait.phase * (run ? 1 : 0.5)) * 3 * flow;
  c.fillStyle = look.mane;
  c.beginPath();
  if (run) {
    c.moveTo(-22, -42);
    c.bezierCurveTo(-34, -50 + wind, -44, -40 + wind, -52, -30 + wind);
    c.bezierCurveTo(-44, -30 + wind, -36, -30, -27, -31);
  } else {
    c.moveTo(-23, -41);
    c.bezierCurveTo(-34, -42, -35 + wind * 0.4, -24, -33 + wind, -9);
    c.bezierCurveTo(-29 + wind, -14, -26, -22, -25, -31);
  }
  c.fill();
  // Их бие
  c.fillStyle = look.body;
  dot(c, -14, -33, 14, 13.4);
  dot(c, 13, -33, 13, 13);
  c.beginPath();
  c.roundRect(-16, -45, 30, 23.5, 9);
  c.fill();
  c.fillStyle = look.dark;
  c.globalAlpha = 0.4;
  dot(c, -1, -22.5, 20, 3.4);
  c.globalAlpha = 1;
  legs(c, look, gait, 16, -16, -25, 6, false);
  // Хүзүү, толгой
  c.save();
  c.translate(15, -38);
  c.rotate(run ? 0.2 + Math.sin(gait.phase + 0.5) * 0.07 : Math.sin(gait.phase * 2) * 0.03 * gait.pace);
  c.fillStyle = look.body;
  poly(c, [[-9, 1], [6, -24], [19, -18], [10, 12]]);
  c.fillStyle = look.dark;
  poly(c, [[8.5, -29], [10.5, -35.5], [14, -28]]);
  // Толгой: дух, хоншоор
  c.fillStyle = look.body;
  dot(c, 14, -23.5, 9.2, 8.2);
  c.beginPath();
  c.moveTo(9, -29);
  c.quadraticCurveTo(22, -28, 29.5, -17);
  c.quadraticCurveTo(31, -10, 24.5, -9);
  c.quadraticCurveTo(15, -12, 9, -16);
  c.fill();
  c.fillStyle = look.light;
  dot(c, 26, -13.4, 4.8, 4.2, 0.5);
  if (look.blaze) {
    c.fillStyle = "#ffffff";
    shape(c, "M15.4 -30 Q24 -26 28.4 -17.6 Q23 -21.6 15 -27 Z");
  }
  c.fillStyle = "#2c1d17";
  dot(c, 27.6, -14.6, 0.9, 1.3, 0.4);
  dot(c, 17, -22.4, 1.9, 2.6);
  c.fillStyle = "#fff";
  dot(c, 17.6, -23.4, 0.8);
  line(c, "#2c1d17", 0.9, [24.2, -10.4], [26.6, -10.9]);
  c.fillStyle = look.body;
  poly(c, [[11, -30], [13.6, -37], [17, -29]]);
  // Дэл
  const lift = run ? 5 + wind * 0.6 : 0;
  c.fillStyle = look.mane;
  c.beginPath();
  c.moveTo(16, -31.5);
  c.quadraticCurveTo(8, -36 - lift * 0.4, 2, -28 - lift);
  c.quadraticCurveTo(-8 - lift, -18 - lift * 0.7, -12 - lift, -3 - lift * 0.3);
  c.quadraticCurveTo(-4, -4, -1, -9);
  c.quadraticCurveTo(5, -12, 6, -20);
  c.quadraticCurveTo(10, -24, 16, -31.5);
  c.fill();
  poly(c, [[12, -32], [19, -30], [16.5, -25.5]]);
  // Хазаар, цулбуур
  line(c, "#c2343c", 1.2, [20.4, -24.6], [22, -11.4]);
  line(c, "#c2343c", 1, [22.4, -15], [2, -8]);
  c.restore();
  // Тохош, эмээл
  if (look.cloth) {
    c.fillStyle = look.cloth;
    c.beginPath();
    c.roundRect(-10.5, -47, 18, 15, 3);
    c.fill();
    c.fillStyle = "#ffd34d";
    c.fillRect(-10.5, -34.6, 18, 1.8);
    c.fillStyle = look.saddle!;
    shape(c, "M-10 -46 Q-10 -52 -7 -52 Q-4 -46.6 -1.5 -46.6 Q2 -46.6 4.6 -53 Q8 -52 7.4 -45.6 Q-1 -43 -10 -46 Z");
  }
  rider?.();
  c.restore();
}

// ---------- Үхэр, буга, нохой ----------

/** Сарлаг, үхэр: тэрэг татна */
export function drawOx(c: Ctx, gait: Gait, coat: Coat = { body: "#4d4148", dark: "#322a30", light: "#d8cbb8", legs: "#40353b", hoof: "#241d1f" }) {
  c.save();
  c.translate(0, bob(gait));
  legs(c, coat, gait, 15, -18, -20, 6, true);
  const tail = Math.sin(gait.phase * 0.7) * 3;
  line(c, coat.dark, 2, [-28, -36], [-32 + tail * 0.4, -20]);
  c.fillStyle = coat.light;
  dot(c, -32 + tail * 0.6, -14, 3.4, 6.4);
  c.fillStyle = coat.body;
  dot(c, 0, -30, 29, 14.5);
  dot(c, 14, -37, 12, 10);
  // Сэгсгэр хэвлий
  c.fillStyle = coat.dark;
  c.beginPath();
  c.moveTo(-26, -24);
  for (let i = 0; i <= 10; i++) c.lineTo(-26 + i * 5, i % 2 ? -10.5 : -15);
  c.quadraticCurveTo(26, -24, 24, -26);
  c.fill();
  legs(c, coat, gait, 16, -17, -20, 6.4, false);
  // Толгой
  c.save();
  c.translate(28, -34);
  c.rotate(0.12 + Math.sin(gait.phase * 2) * 0.03 * gait.pace);
  c.fillStyle = coat.body;
  dot(c, 1, 0, 10, 9.4);
  dot(c, 7, 6, 7.4, 6.4, 0.5);
  c.fillStyle = coat.light;
  dot(c, 9.6, 8, 5.4, 4.4, 0.5);
  c.strokeStyle = "#efe4cf";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-2, -7);
  c.bezierCurveTo(-10, -9, -11, -16, -6, -20);
  c.moveTo(5, -7);
  c.bezierCurveTo(13, -9, 14, -16, 9.5, -20);
  c.stroke();
  c.fillStyle = coat.light;
  dot(c, 1.4, -6, 4, 2.6);
  c.fillStyle = "#1c1416";
  dot(c, 4.4, -1, 1.7, 2.3);
  dot(c, 12, 7, 0.9);
  c.fillStyle = "#fff";
  dot(c, 5, -1.8, 0.7);
  c.fillStyle = coat.dark;
  dot(c, -8, -2, 4.6, 2.4, 0.5);
  c.restore();
  c.restore();
}

const DEER: Coat = { body: "#b77b4d", dark: "#8c5832", light: "#f2dcc0", legs: "#9c653c", hoof: "#3d2a22" };
/** Цаа буга; nose — улаан хамартай (хөтлөгч) */
export function drawDeer(c: Ctx, gait: Gait, nose = false) {
  c.save();
  c.translate(0, bob(gait));
  legs(c, DEER, gait, 12, -13, -23, 4, true);
  c.fillStyle = DEER.light;
  dot(c, -20, -37, 4, 5, 0.7);
  c.fillStyle = DEER.body;
  dot(c, -1, -31, 20, 10.6);
  c.fillStyle = DEER.light;
  dot(c, -2, -23.6, 14, 3.4);
  legs(c, DEER, gait, 13, -12, -23, 4.2, false);
  c.save();
  c.translate(15, -36);
  c.fillStyle = DEER.body;
  poly(c, [[-7, 3], [3, -17], [13, -12], [6, 11]]);
  c.fillStyle = DEER.light;
  dot(c, 5.6, 2, 5, 9, -0.4);
  // Эвэр
  c.strokeStyle = "#e9d3ac";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(6, -23);
  c.bezierCurveTo(-2, -30, -2, -38, 3, -43);
  c.moveTo(0.6, -31);
  c.lineTo(-5.6, -35);
  c.moveTo(0, -37);
  c.lineTo(-5, -43);
  c.moveTo(9, -23);
  c.bezierCurveTo(9, -31, 13, -35, 17, -37);
  c.moveTo(9.8, -30);
  c.lineTo(16, -30.6);
  c.stroke();
  c.fillStyle = DEER.body;
  dot(c, 9, -17.5, 8, 7);
  dot(c, 15.6, -14, 6.4, 5, 0.3);
  c.fillStyle = DEER.dark;
  dot(c, 1.4, -20, 5, 2.2, 0.35);
  c.fillStyle = "#2c1d17";
  dot(c, 11, -18.4, 1.7, 2.4);
  c.fillStyle = "#fff";
  dot(c, 11.6, -19.2, 0.7);
  c.fillStyle = nose ? "#ff3b3b" : "#4a2f25";
  dot(c, 21, -14.6, nose ? 3 : 2.1, nose ? 2.8 : 1.8);
  // Хүзүүвч, хонх
  line(c, "#d8323c", 2.6, [-3.4, -4], [8.6, 3.6]);
  c.fillStyle = "#ffd34d";
  dot(c, 7.4, 5.4, 2.2);
  c.restore();
  line(c, "#d8323c", 2.2, [2, -41], [3, -21.6]);
  c.restore();
}

/** Банхар: «дөрвөн нүдтэй» хар шар нохой, сүүлээ шарвана */
export function drawDog(c: Ctx, gait: Gait, t: number) {
  const coat: Coat = { body: "#3d3432", dark: "#28211f", light: "#d9924e", legs: "#d9924e", hoof: "#b8733a" };
  c.save();
  c.translate(0, bob(gait) * 0.6);
  legs(c, coat, gait, 9, -10, -12, 5, true);
  // Сэгсгэр сүүл
  c.save();
  c.translate(-15, -22);
  c.rotate(Math.sin(t * 11) * 0.32 - 0.2);
  c.fillStyle = coat.body;
  dot(c, -3, -6, 5, 8.4, -0.5);
  c.fillStyle = coat.light;
  dot(c, -4.6, -9.4, 3, 4, -0.5);
  c.restore();
  c.fillStyle = coat.body;
  dot(c, -1, -19, 16.5, 10);
  c.fillStyle = coat.light;
  dot(c, 11, -14, 5, 6);
  legs(c, coat, gait, 10, -9, -12, 5.2, false);
  c.fillStyle = coat.body;
  dot(c, 14, -29, 11, 10);
  dot(c, 5.6, -30, 4, 7.4, 0.35);
  c.fillStyle = coat.light;
  dot(c, 20.6, -25.4, 6.6, 5.2);
  dot(c, 17, -34.4, 1.9, 1.4);
  c.fillStyle = "#17100f";
  dot(c, 25.6, -27.6, 2.4, 1.9);
  dot(c, 16.8, -30.6, 1.7, 2.2);
  c.fillStyle = "#fff";
  dot(c, 17.4, -31.4, 0.7);
  c.fillStyle = "#ff7d8c";
  dot(c, 21.4, -19.6, 2.1, 3 + Math.sin(t * 11) * 0.5);
  c.strokeStyle = "#17100f";
  c.lineWidth = 1;
  c.beginPath();
  c.arc(22.6, -25, 3.2, 0.15 * Math.PI, 0.8 * Math.PI);
  c.stroke();
  line(c, "#e2404a", 2.6, [7, -21.4], [15.6, -19.4]);
  c.restore();
}

// ---------- Шувууд, эрвээхэй ----------

/** Тагтаа: чиглэлдээ нисэж далавчаа дэвнэ; цагаан */
export function drawDove(c: Ctx, t: number, body = "#ffffff", shade = "#cfdcf0") {
  const flap = Math.sin(t * 13);
  c.fillStyle = shade;
  shape(c, "M-9 1 L-19 -2 L-20 3 L-17 5 L-9 4 Z");
  const wing = (color: string, k: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-5, -1);
    c.bezierCurveTo(-10, -8 * k, -14, -17 * k, -10, -20 * k);
    c.bezierCurveTo(-2, -17 * k, 5, -9 * k, 5, -1);
    c.fill();
  };
  wing(shade, flap * 0.8 + 0.25);
  c.fillStyle = body;
  dot(c, 0, 1.4, 10.5, 5.2, -0.08);
  dot(c, 9.4, -2, 4.6, 4.2);
  wing(body, flap);
  c.fillStyle = "#f2a03d";
  poly(c, [[13.2, -2.6], [17.4, -1.2], [13.4, 0]]);
  c.fillStyle = "#26324f";
  dot(c, 10.8, -2.8, 0.9);
}

/** Бүргэд, шонхор: дэлгэсэн далавчтай эргэлдэнэ */
export function drawEagle(c: Ctx, t: number, body = "#6b4a30", tip = "#3c2a1d", head = "#e8c98a") {
  // Хэд дэвээд удаан элнэ
  const k = Math.max(0, Math.sin(t * 0.9)) * Math.sin(t * 9) * 0.55 + 0.2;
  for (const side of [1, -1]) {
    c.save();
    c.scale(side, 1);
    c.fillStyle = tip;
    c.beginPath();
    c.moveTo(3, 0);
    c.quadraticCurveTo(16, -10 - 8 * k, 34, -7 - 20 * k);
    for (let i = 0; i < 4; i++) {
      c.lineTo(36 - i * 3.4, -3.4 - 19 * k + i * 3.2);
      c.lineTo(31 - i * 3.6, -2.4 - 15 * k + i * 3);
    }
    c.quadraticCurveTo(12, 6, 3, 5);
    c.fill();
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(2, -1);
    c.quadraticCurveTo(14, -9 - 8 * k, 27, -7 - 15 * k);
    c.quadraticCurveTo(16, 3 - 4 * k, 3, 4);
    c.fill();
    c.restore();
  }
  c.fillStyle = tip;
  poly(c, [[-4, 6], [4, 6], [6.4, 15], [0, 13], [-6.4, 15]]);
  c.fillStyle = body;
  dot(c, 0, 2, 4.8, 8);
  c.fillStyle = head;
  dot(c, 0, -7, 3.7, 4);
  c.fillStyle = "#f2a03d";
  poly(c, [[-1.4, -10], [1.4, -10], [0, -13.4]]);
}

/** Эрвээхэй */
export function drawButterfly(c: Ctx, t: number, color: string, spot: string) {
  const k = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65;
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * k, 1);
    c.fillStyle = color;
    dot(c, 5, -3.4, 5, 4.4, -0.6);
    dot(c, 4, 3, 3.6, 3.2, 0.5);
    c.fillStyle = spot;
    dot(c, 5.6, -3.6, 2.2, 1.8, -0.6);
    c.restore();
  }
  line(c, "#4a3040", 1.5, [0, -4], [0, 4.4]);
  line(c, "#4a3040", 0.6, [0, -4], [-2.6, -8]);
  line(c, "#4a3040", 0.6, [0, -4], [2.6, -8]);
}

/** Тойрог замаар нисэх цэг: төв, радиус, хурд — [x, y, баруун тийш явж байгаа эсэх] */
export const orbit = (t: number, x: number, y: number, rx: number, ry: number, seconds: number, shift = 0) => {
  const a = (t / seconds + shift) * TAU;
  return [x + Math.cos(a) * rx, y + Math.sin(a * 2) * ry, Math.sin(a) < 0] as const;
};
