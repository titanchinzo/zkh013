import { blob, bone, clamp, curve, dot, fade, line, loop, mix, poly, shape, TAU, tone, type Ctx, type Pt } from "@/components/festive/scene/pen";

// Баярын зургийн амьтад: хажуугаасаа, баруун тийш харсан. (0, 0) — биеийн доорх газар; хэмжээ нь хүмүүстэй адил — эрэгтэй хүний
// өндөр 100 нэгж. Хөл нь газарт тулсан үедээ жигд ухардаг тул явах хурд нь алхмын урттай (STRIDE) таарч, гулгахгүй.

export type Gait = {
  /** Алхааны үе: 1 — дөрвөн хөл нэг эргэлт */
  phase: number;
  kind: "stand" | "walk" | "canter";
  /** Хойд хоёр хөл дээрээ цоройсон: [хэдий (0–1), урд хөлөөрөө савчих үе] */
  rear?: readonly [up: number, beat: number];
};
/** Нэг эргэлтэд явах зай */
export const STRIDE = { stand: 1, walk: 78, canter: 146 } as const;
const DUTY = { stand: 1, walk: 0.62, canter: 0.32 } as const;
/** Хөл тус бүрийн үе: [хойд цаад, хойд наад, урд цаад, урд наад] */
const BEAT = { stand: [0, 0, 0, 0], walk: [0, 0.5, 0.25, 0.75], canter: [0, 0.14, 0.4, 0.54] } as const;

/** Туурайны байрлал: [урагш, өргөлт, нугаралт 0–1] */
function hoof(gait: Gait, leg: number, size: number): readonly [number, number, number] {
  const [ahead, up, fold] = tread(gait, leg, size);
  if (!gait.rear?.[0]) return [ahead, up, fold];
  const [high, phase] = gait.rear;
  const beat = Math.sin((phase + [0, 0.5, 0, 0.42][leg]) * TAU);
  // Хойд хөлөө сольж гишгэн тэнцвэрээ олно, урд хөлөөрөө савчина
  const to = leg < 2 ? [leg ? 7 : -3, Math.max(0, beat) * 3, 0] : [15 + beat * 8, 46 + beat * 10, 0.72];
  return [mix(ahead, to[0] * size, high), mix(up, to[1] * size, high), mix(fold, to[2], high)];
}
function tread({ phase, kind }: Gait, leg: number, size: number): readonly [number, number, number] {
  if (kind === "stand") return [0, 0, 0];
  const duty = DUTY[kind];
  const reach = STRIDE[kind] * duty * size;
  const p = loop(phase + BEAT[kind][leg], 1);
  if (p < duty) return [reach * (0.5 - p / duty), 0, 0];
  const q = (p - duty) / (1 - duty);
  const k = q * q * (3 - 2 * q);
  const up = Math.sin(Math.min(1, q * 1.06) * Math.PI);
  return [reach * mix(-0.5, 0.5, k) + (kind === "canter" ? Math.sin(q * Math.PI) * 6 * size : 0), up * (kind === "canter" ? 17 : 8) * size, Math.sin(Math.min(1, q * 1.25) * Math.PI)];
}

/** Хоёр үеэр нугалж хүрнэ: дунд үеийн цэг; side — 1 урагшаа, −1 хойшоо */
function joint(a: Pt, b: Pt, l1: number, l2: number, side: 1 | -1): Pt {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const far = Math.hypot(dx, dy) || 1;
  const d = clamp(far, Math.abs(l1 - l2) + 0.5, (l1 + l2) * 0.999);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  const [ux, uy] = [dx / far, dy / far];
  return [a[0] + ux * along + uy * off, a[1] + uy * along - ux * off];
}

type Coat = { body: string; dark: string; light: string; legs: string; hoof: string };
/** Дөрвөн хөлт амьтны хэмжээ: мөр, ташааны үе, хөлийн урт бүдүүн */
type Frame = {
  size: number;
  /** Мөрний, ташааны үе */
  front: Pt;
  hind: Pt;
  /** [бугалга, шуу, шилбэ], [гуя, шилбэ, доод шилбэ] */
  fore: readonly [number, number, number];
  back: readonly [number, number, number];
  thick: number;
  /** Туурайны үе газраас */
  fetlock: number;
};

/** Биеийн хазайлт, дээш доош хөдөлгөөн */
type Ride = { dy: number; turn: number };
const move = (gait: Gait, size: number): Ride => {
  const { dy, turn } = pace(gait, size);
  const [up, beat] = gait.rear ?? [0, 0];
  return { dy: dy - 13 * up * size, turn: turn + (-0.62 + Math.sin(beat * TAU) * 0.03) * up };
};
const pace = ({ phase, kind }: Gait, size: number): Ride =>
  kind === "canter" ? { dy: (Math.sin((phase + 0.06) * TAU) * 3.4 - 2) * size, turn: Math.sin((phase - 0.17) * TAU) * 0.055 } : kind === "walk" ? { dy: Math.cos(phase * TAU * 2) * 0.7 * size, turn: Math.sin(phase * TAU * 2) * 0.008 } : { dy: 0, turn: 0 };
const spin = ([x, y]: Pt, { dy, turn }: Ride, [ox, oy]: Pt): Pt => {
  const [dx, dy0] = [x - ox, y - oy];
  return [ox + dx * Math.cos(turn) - dy0 * Math.sin(turn), oy + dx * Math.sin(turn) + dy0 * Math.cos(turn) + dy];
};

function leg(c: Ctx, f: Frame, coat: Coat, gait: Gait, ride: Ride, index: number) {
  const { size, thick } = f;
  const hind = index < 2;
  const near = index % 2 === 1;
  const [ahead, up, fold] = hoof(gait, index, size);
  const color = near ? coat.legs : tone(coat.legs, -0.3);
  const dark = tone(color, -0.3);
  const top = spin(hind ? f.hind : f.front, ride, [0, -50 * size]);
  // Зогсоо үед туурай нь үеийнхээ яг доор биш: урд хөл бага зэрэг хойно, хойд хөл хойшоо
  const stand = hind ? f.hind[0] - 5 * size : f.front[0] - 8 * size;
  const shift = near ? 0 : 3 * size;
  const ground: Pt = [stand + ahead + shift, -up];
  const ankle: Pt = [ground[0] - (2.4 - fold * 5) * size, ground[1] - f.fetlock * (1 - fold * 0.18)];
  const [a, b, d] = hind ? f.back : f.fore;
  // Мөр, гуяны яс туурайгаа дагаж савлана
  const swing = (hind ? 0.5 : -0.62) + (ahead / (52 * size)) * (hind ? 0.62 : 0.5) - (gait.rear && !hind ? ride.turn * gait.rear[0] : 0);
  const knee: Pt = [top[0] + Math.sin(swing) * a, top[1] + Math.cos(swing) * a];
  const mid = joint(knee, ankle, b, d, hind ? -1 : 1);
  const w = thick;
  if (hind) {
    bone(c, top, w * 2.9, knee, w * 1.9, color, dark);
    bone(c, knee, w * 1.75, mid, w * 0.86, color, dark);
  } else {
    bone(c, top, w * 2.1, knee, w * 1.65, color, dark);
    bone(c, knee, w * 1.5, mid, w * 0.86, color, dark);
  }
  bone(c, mid, w * 0.84, ankle, w * 0.66, color, dark);
  c.fillStyle = color;
  dot(c, ...mid, w * 0.92);
  // Шагай, туурай
  bone(c, ankle, w * 0.76, [mix(ankle[0], ground[0], 0.62), mix(ankle[1], ground[1], 0.62)], w * 0.62, color, dark);
  c.save();
  c.translate(...ground);
  c.rotate(fold * 1.05);
  c.fillStyle = near ? coat.hoof : tone(coat.hoof, -0.3);
  poly(c, [[-w * 0.95, 0.2], [w * 1.25, 0.2], [w * 0.72, -w * 1.35], [-w * 0.7, -w * 1.3]]);
  c.restore();
}

// ---------- Морь ----------

const HORSE: Frame = { size: 1, front: [30, -57], hind: [-25, -60], fore: [16, 20.5, 17], back: [18, 23, 19.5], thick: 3.1, fetlock: 8.6 };

export type HorseLook = Coat & { mane: string; blaze?: boolean; saddle?: string; cloth?: string; /** Хазаарын өнгө */ rein?: string };
const horse = (body: string, dark: string, light: string, mane: string, legs = body, extra: Partial<HorseLook> = {}): HorseLook => ({ body, dark, light, mane, legs, hoof: "#3a2c26", saddle: "#b5402f", cloth: "#2f6fc4", ...extra });
export const HORSES = {
  bay: horse("#96532f", "#5f3019", "#b87a4e", "#2a1c17", "#6d3a22"),
  dun: horse("#d6a75f", "#a27535", "#ecc98c", "#46311f", "#b98a47", { cloth: "#c2343c", saddle: "#8a4a2a" }),
  grey: horse("#e4e7ec", "#a5adba", "#ffffff", "#b9bfca", "#c9ced8", { cloth: "#2f6fc4" }),
  black: horse("#47403f", "#262122", "#6a615f", "#1b1718", "#352f30", { blaze: true, cloth: "#d8a332" }),
  chestnut: horse("#b5642f", "#7d3f19", "#d68a53", "#e3b878", "#9a5226", { blaze: true, cloth: "#38966a" }),
};

/** Монгол адуу; rider — нуруун дээр нь зурах зүйл ((0, 0) — эмээлийн суудал, bit — амгайн байрлал). Эмээлгүй бол saddle-гүй */
export function drawHorse(c: Ctx, look: HorseLook, gait: Gait, rider?: (bit: Pt) => void) {
  const run = gait.kind === "canter";
  const ride = move(gait, 1);
  const wave = Math.sin(gait.phase * TAU);
  for (const i of [0, 2]) leg(c, HORSE, look, gait, ride, i);
  c.save();
  c.translate(0, -50 + ride.dy);
  c.rotate(ride.turn);
  c.translate(0, 50);
  // Сүүл
  const flow = run ? 1 : 0;
  const sway = Math.sin(gait.phase * TAU * (run ? 1 : 0.5) + 1) * (run ? 3 : 1.6);
  c.fillStyle = look.mane;
  blob(c, [[-36, -71], [-42 - flow * 9, -70 - flow * 2 + sway * 0.3], [-46 - flow * 20, -52 - flow * 9 + sway], [-45 - flow * 34, -30 - flow * 21 + sway * 1.6], [-41 - flow * 32, -17 - flow * 22 + sway * 1.8], [-39 - flow * 20, -34 - flow * 13 + sway], [-37 - flow * 8, -54]]);
  c.fill();
  // Их бие: сээр, нуруу, харцага, хонго, хэвлий, өвчүү
  const g = fade(c, 0, -80, 0, -36, tone(look.body, 0.16), look.body, look.dark);
  c.fillStyle = g;
  blob(c, [[17, -77.5], [5, -74.4], [-9, -73.6], [-22, -76.4], [-33, -73.4], [-39.4, -64], [-38, -52], [-29, -43.6], [-14, -42], [4, -38.6], [18, -39], [29, -43], [36.6, -51.4], [37, -60], [31, -71]]);
  c.fill();
  // Булчингийн сүүдэр
  c.strokeStyle = look.dark;
  c.globalAlpha = 0.34;
  c.lineWidth = 1.5;
  c.lineCap = "round";
  c.beginPath();
  curve(c, [[24, -72], [19.4, -62], [18, -50]]);
  curve(c, [[-17, -66], [-19, -55], [-14.6, -46]]);
  c.stroke();
  c.globalAlpha = 1;
  c.restore();
  for (const i of [1, 3]) leg(c, HORSE, look, gait, ride, i);
  c.save();
  c.translate(0, -50 + ride.dy);
  c.rotate(ride.turn);
  c.translate(0, 50);
  // Наад талын мөр, гуяны эхийг биетэй нь нийлүүлнэ
  c.fillStyle = g;
  blob(c, [[12, -72], [30, -71], [36, -60], [34.6, -52], [26, -47], [17, -52]]);
  c.fill();
  blob(c, [[-14, -72], [-32, -72.6], [-38.6, -63], [-37, -52], [-28, -46.6], [-17, -52]]);
  c.fill();
  // Хүзүү, толгой: давхихад урагшаа сунана
  const [up, beat] = gait.rear ?? [0, 0];
  const nod = up * (0.34 + Math.sin(beat * TAU) * 0.05) + (run ? 0.24 + Math.sin((gait.phase + 0.1) * TAU) * 0.07 : gait.kind === "walk" ? 0.06 + Math.sin(gait.phase * TAU * 2) * 0.03 : 0);
  c.save();
  c.translate(25, -66);
  c.rotate(nod);
  neck(c, look, run, wave);
  c.restore();
  // Тохом, эмээл
  if (look.saddle) {
    c.fillStyle = fade(c, 0, -78, 0, -48, look.cloth!, tone(look.cloth!, -0.25));
    blob(c, [[-13, -76.4], [0, -75], [13, -78], [14.4, -64], [11, -53], [-9, -52], [-14, -62]]);
    c.fill();
    c.strokeStyle = "#ffd34d";
    c.lineWidth = 1.1;
    c.beginPath();
    curve(c, [[13.4, -66], [10, -55], [-8.4, -54], [-13, -63]]);
    c.stroke();
    c.fillStyle = look.saddle;
    shape(c, "M-13 -75 Q-15 -83 -11.6 -84.4 Q-8 -79 -3 -78.4 Q4 -78.4 8 -80.4 Q10.6 -86.6 13.4 -86 Q16 -83 14 -75.6 Q0 -71.6 -13 -75 Z");
    c.strokeStyle = "#ffd34d";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-11.8, -83.6);
    c.quadraticCurveTo(-8, -78.4, -3, -77.6);
    c.quadraticCurveTo(4, -77.6, 8.2, -79.8);
    c.quadraticCurveTo(10.8, -85.6, 13.2, -85.4);
    c.stroke();
  }
  if (rider) {
    c.save();
    c.translate(-1, -80);
    const [bx, by] = [37, -14.6];
    rider([26 + bx * Math.cos(nod) - by * Math.sin(nod), 14 + bx * Math.sin(nod) + by * Math.cos(nod)]);
    c.restore();
  }
  c.restore();
}

/** Хүзүү, толгой, дэл, ногт. (0, 0) — хүзүүний угийн дунд */
function neck(c: Ctx, look: HorseLook, run: boolean, wave: number) {
  const g = fade(c, -4, -30, 16, 6, tone(look.body, 0.12), look.body, look.dark);
  c.fillStyle = g;
  blob(c, [[-9, -9.4], [-1, -19], [9, -30.4], [18, -37.4], [24.6, -36], [27, -30], [23.4, -24.4], [18.6, -15], [15.6, -4], [12, 8], [2, 9], [-7, 2]]);
  c.fill();
  // Чих
  c.fillStyle = look.dark;
  blob(c, [[22.4, -36.8], [23.8, -44.4], [26.4, -37]]);
  c.fill();
  // Толгой: магнай, хамрын нуруу, самсаа, эрүү, шанаа
  c.fillStyle = fade(c, 20, -36, 34, -14, tone(look.body, 0.14), look.body, look.dark);
  blob(c, [[17, -37.4], [23, -38.8], [28.6, -35.6], [35.4, -27], [42, -18.8], [45.4, -13.8], [44.4, -9.6], [40.4, -8.8], [35, -12.6], [28.4, -17.6], [21.4, -20.6], [16.4, -25.6]]);
  c.fill();
  if (look.blaze) {
    c.fillStyle = "#f7f3ee";
    blob(c, [[26.4, -36], [29.4, -34.2], [36.6, -25.2], [42.6, -17.6], [40.4, -17.8], [33.4, -25.6]]);
    c.fill();
  }
  // Хоншоор
  c.fillStyle = tone(look.dark, -0.12);
  blob(c, [[42.6, -17.4], [45.6, -13.8], [44.6, -9.8], [40.8, -8.9], [38.6, -11.4]]);
  c.fill();
  c.fillStyle = "#1a1210";
  dot(c, 43.4, -14, 0.9, 1.3, -0.5);
  line(c, "#1a1210", 0.6, [39, -10.6], [42.6, -11.4]);
  // Шанааны шугам, нүд
  c.strokeStyle = look.dark;
  c.globalAlpha = 0.5;
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(24.4, -26.4, 6.4, 0.2, 2.1);
  c.stroke();
  c.globalAlpha = 1;
  c.fillStyle = "#1a1210";
  dot(c, 29.4, -30.6, 1.5, 1.25, 0.7);
  c.fillStyle = "rgba(255,255,255,.85)";
  dot(c, 29.8, -31.1, 0.42);
  c.fillStyle = look.body;
  blob(c, [[19.2, -36.6], [19.8, -45.6], [23.8, -37.4]]);
  c.fill();
  // Дэл, гөхөл
  const lift = run ? 5.4 + wave * 1.8 : 0;
  c.fillStyle = look.mane;
  blob(c, [[22, -39.6], [15, -39.4 - lift * 0.4], [6, -32.6 - lift * 0.8], [-3 - lift * 0.5, -22 - lift], [-11 - lift, -11.6 - lift * 0.6], [-9 - lift * 0.6, -4.6 - lift * 0.2], [-2, -8], [4, -13.4], [9.4, -21], [15.4, -29], [20, -34.6]]);
  c.fill();
  blob(c, [[19.6, -39.6], [25.6, -39], [30.6, -34.6], [31, -31.4], [26.6, -34], [21.4, -36.4]]);
  c.fill();
  // Хазаар
  c.strokeStyle = look.rein ?? "#a8262f";
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(22.4, -37.6);
  c.lineTo(25.4, -21);
  c.moveTo(37.6, -23.6);
  c.lineTo(34, -13.6);
  c.moveTo(25, -28.6);
  c.lineTo(35.8, -18.4);
  c.stroke();
}

// ---------- Тэмээ ----------

const CAMEL: Frame = { size: 1.16, front: [33, -66], hind: [-28, -68], fore: [19, 24, 19], back: [20, 26, 22], thick: 3.3, fetlock: 9 };
/** Хоёр бөхт тэмээ; load — нуруун дээр нь зурах ачаа, хүн ((0, 0) — хоёр бөхийн завсар) */
export function drawCamel(c: Ctx, gait: Gait, body = "#b98650", load?: () => void) {
  const coat: Coat = { body, dark: tone(body, -0.34), light: tone(body, 0.2), legs: tone(body, -0.1), hoof: "#4a3424" };
  const ride = move(gait, 1);
  for (const i of [0, 2]) leg(c, CAMEL, coat, gait, ride, i);
  c.save();
  c.translate(0, ride.dy);
  const g = fade(c, 0, -118, 0, -44, tone(body, 0.16), body, coat.dark);
  c.fillStyle = coat.dark;
  blob(c, [[-41, -80], [-46, -70], [-46, -52], [-43, -46], [-42, -58], [-38, -72]]);
  c.fill();
  c.fillStyle = g;
  blob(c, [[34, -88], [26, -93], [21, -108], [14, -113], [8, -106], [3, -93], [-5, -91], [-11, -99], [-15, -111], [-22, -113], [-28, -103], [-34, -90], [-43, -78], [-42, -62], [-31, -52], [-10, -49], [10, -47], [28, -49], [40, -58], [42, -74]]);
  c.fill();
  // Бөхний үс
  c.fillStyle = coat.dark;
  blob(c, [[21, -107], [14, -113.4], [8, -106], [12, -103], [17, -103.6]]);
  c.fill();
  blob(c, [[-15, -110], [-22, -113.4], [-28, -103], [-23, -103], [-18, -104]]);
  c.fill();
  c.restore();
  for (const i of [1, 3]) leg(c, CAMEL, coat, gait, ride, i);
  c.save();
  c.translate(0, ride.dy);
  c.fillStyle = g;
  blob(c, [[20, -86], [36, -86], [42, -72], [38, -58], [26, -54], [18, -66]]);
  c.fill();
  blob(c, [[-20, -86], [-38, -84], [-44, -72], [-40, -58], [-28, -54], [-20, -66]]);
  c.fill();
  // Хүзүү, толгой: урагш гулдайж дээш эргэнэ
  const nod = Math.sin(gait.phase * TAU * 2) * (gait.kind === "stand" ? 0.4 : 1.4);
  c.translate(nod, 0);
  c.fillStyle = coat.dark;
  blob(c, [[34, -72], [42, -62], [52, -60], [61, -70], [64, -84], [60, -76], [50, -72], [42, -78]]);
  c.fill();
  c.fillStyle = fade(c, 0, -120, 0, -60, tone(body, 0.12), body, coat.dark);
  blob(c, [[32, -84], [42, -74], [51, -74], [56, -84], [57, -98], [60, -108], [68, -110], [69, -100], [66, -84], [60, -68], [49, -60], [38, -62]]);
  c.fill();
  blob(c, [[57, -106], [62, -116], [70, -117], [80, -111], [89, -106], [89, -100.6], [80, -99], [70, -100], [61, -99]]);
  c.fill();
  c.fillStyle = coat.dark;
  blob(c, [[59, -113], [58, -120], [63.4, -116.4]]);
  c.fill();
  blob(c, [[59, -112], [55, -104], [60, -99], [63, -107]]);
  c.fill();
  c.fillStyle = "#1a1210";
  dot(c, 73, -110.6, 1.5, 1.2);
  dot(c, 86.6, -104.6, 0.9);
  line(c, "#1a1210", 0.6, [81, -101], [88, -102]);
  line(c, "#a8262f", 1.1, [66, -116], [68, -100], [83, -108]);
  c.restore();
  if (load) {
    c.save();
    c.translate(0, -92 + ride.dy);
    load();
    c.restore();
  }
}

// ---------- Буга, нохой ----------

const DEER: Coat = { body: "#8d6343", dark: "#5c3d28", light: "#e5d3bb", legs: "#6d4a31", hoof: "#2b1f1a" };
const REINDEER: Frame = { size: 0.8, front: [21, -44], hind: [-18, -46], fore: [12, 17, 14.5], back: [13, 18.5, 16.5], thick: 2.2, fetlock: 6.6 };
/** Цаа буга; nose — улаан хамартай (хөтлөгч) */
export function drawDeer(c: Ctx, gait: Gait, nose = false) {
  const ride = move(gait, 0.8);
  for (const i of [0, 2]) leg(c, REINDEER, DEER, gait, ride, i);
  c.save();
  c.translate(0, ride.dy);
  c.fillStyle = DEER.light;
  dot(c, -28, -52, 2.6, 5, 0.5);
  const g = fade(c, 0, -60, 0, -30, tone(DEER.body, 0.14), DEER.body, DEER.light);
  c.fillStyle = g;
  blob(c, [[14, -59.4], [0, -57], [-15, -58], [-25, -55], [-29, -46], [-25, -38], [-10, -34], [8, -31.4], [20, -34], [27, -42], [25, -54]]);
  c.fill();
  c.restore();
  for (const i of [1, 3]) leg(c, REINDEER, DEER, gait, ride, i);
  c.save();
  c.translate(18, -50 + ride.dy);
  // Хүзүү цайвар, сэгсгэр
  c.fillStyle = DEER.light;
  blob(c, [[-6, -8], [4, -19], [13, -27], [20, -22], [17, -11], [13, 2], [5, 9], [-4, 4]]);
  c.fill();
  const antler = (dx: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = 1.7;
    c.lineCap = "round";
    c.beginPath();
    curve(c, [[13 + dx, -31], [7 + dx, -40], [6 + dx, -51], [13 + dx, -61]]);
    curve(c, [[6.4 + dx, -46], [1 + dx, -51], [0.4 + dx, -57]]);
    curve(c, [[8 + dx, -54.6], [3.4 + dx, -61], [5 + dx, -66]]);
    curve(c, [[9.6 + dx, -36.6], [16 + dx, -42], [22 + dx, -41]]);
    c.stroke();
  };
  antler(3.4, "#a58d68");
  c.fillStyle = fade(c, 10, -32, 30, -14, tone(DEER.body, 0.14), DEER.body, DEER.dark);
  blob(c, [[9, -30], [16, -32.6], [22, -29], [28, -22], [32.4, -17.4], [31.6, -13.6], [27, -13.4], [20, -17], [13, -20]]);
  c.fill();
  blob(c, [[11, -29], [3, -32.4], [1.6, -29], [8, -25.6]]);
  c.fill();
  antler(0, "#dcc6a0");
  c.fillStyle = "#1a1210";
  dot(c, 20.4, -26, 1.3, 1.2);
  c.fillStyle = nose ? "#ff3b3b" : "#2b1f1a";
  dot(c, 31.6, -16.4, nose ? 2.4 : 1.6, nose ? 2.2 : 1.4);
  line(c, "#d8323c", 2, [-4, -5], [13.4, 3.4]);
  c.fillStyle = "#ffd34d";
  dot(c, 12, 4.4, 1.8);
  c.restore();
}

const DOG: Frame = { size: 0.42, front: [12, -22], hind: [-12, -23], fore: [6, 8.6, 6.4], back: [6.6, 9, 7.4], thick: 1.85, fetlock: 3 };
/** Банхар: «дөрвөн нүдтэй» хар шар нохой, сүүлээ шарвана */
export function drawDog(c: Ctx, gait: Gait, t: number) {
  const coat: Coat = { body: "#2f2826", dark: "#1a1514", light: "#c07a3a", legs: "#b06e34", hoof: "#7a4a22" };
  const ride = move(gait, 0.4);
  for (const i of [0, 2]) leg(c, DOG, coat, gait, ride, i);
  c.save();
  c.translate(0, ride.dy);
  // Сэгсгэр эргэсэн сүүл
  c.save();
  c.translate(-16.4, -30);
  c.rotate(Math.sin(t * 11) * 0.22);
  c.fillStyle = coat.body;
  blob(c, [[2, 3], [-6, 0], [-10, -8], [-6, -14.6], [0, -13], [-3.6, -8], [0, -3]]);
  c.fill();
  c.restore();
  const g = fade(c, 0, -36, 0, -14, tone(coat.body, 0.16), coat.body, coat.dark);
  c.fillStyle = g;
  blob(c, [[12, -34], [2, -32.6], [-10, -33.4], [-18, -30], [-19.4, -22], [-13, -17], [0, -14.4], [11, -14.6], [18, -19], [18.6, -28]]);
  c.fill();
  c.restore();
  for (const i of [1, 3]) leg(c, DOG, coat, gait, ride, i);
  c.save();
  c.translate(0, ride.dy);
  c.fillStyle = g;
  blob(c, [[8, -32], [18, -31], [20, -23], [14, -18.6], [7, -22]]);
  c.fill();
  // Толгой: өргөн дух, унжсан чих, шар хацар, нүдэн дээрх хоёр толбо
  c.save();
  c.translate(18, -36);
  c.rotate(Math.sin(t * 2.4) * 0.05);
  c.fillStyle = coat.body;
  blob(c, [[-6, 10], [-7, 0], [-2, -7], [5, -8.4], [10, -4.6], [10, 2], [4, 8]]);
  c.fill();
  c.fillStyle = coat.light;
  blob(c, [[5, 0.6], [11, -1.4], [17, 0.4], [17.4, 3.6], [11, 6.2], [5, 5.4]]);
  c.fill();
  dot(c, 7.4, -5.6, 1.3, 0.9);
  c.fillStyle = "#d9546a";
  blob(c, [[10, 5.4], [14, 5], [13.6, 9.4 + Math.sin(t * 9) * 0.5], [11, 9]]);
  c.fill();
  c.fillStyle = coat.dark;
  blob(c, [[-3, -5.4], [-7.6, -1], [-7, 7], [-2.4, 5], [0, -2]]);
  c.fill();
  c.fillStyle = "#0f0b0a";
  dot(c, 16.8, 0.9, 1.5, 1.2);
  dot(c, 7.6, -2.6, 1.05, 1.15);
  c.fillStyle = "rgba(255,255,255,.85)";
  dot(c, 7.9, -3, 0.36);
  line(c, "#d63a44", 1.8, [-5, 9.4], [6.6, 9]);
  c.restore();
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
