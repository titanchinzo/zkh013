import { blob, bone, curve, dot, mix, poly, tone, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { braids, camo, drawHead, drawNeck, fluff, hairFall, headOf, type Hair, type Hat, type Mood } from "@/components/festive/scene/head";
import { between, BUILDS, edge, flat, from, go, pose, spot, type Body, type BuildId, type P3, type Pose as Stance } from "@/components/festive/scene/skeleton";

// Баярын зургийн хүмүүс: бодит биеийн харьцаатай (skeleton.ts), хувцас, малгай нь биеэ дагаж нугарна (толгой — head.ts). Зураг
// файл биш, кодоор зурна: ямар ч хэмжээнд тод, хөдөлгөөн нь тасралтгүй. Хэмжээ: эрэгтэй хүний өндөр 100 нэгж, эмэгтэй 94,
// хүүхэд 64–76; (0, 0) — хоёр хөлийнх нь дунд газар.

export type Look = {
  build: BuildId;
  skin: string;
  /** deel — дээл; coat — куртик, өмд; shirt — цамц, өмд (skirt — даашинз); wrestler — зодог шуудаг; armor — хуяг */
  wear: "deel" | "coat" | "shirt" | "wrestler" | "armor";
  main: string;
  dark: string;
  trim: string;
  sash: string;
  /** Өвлийн дээл, малгайн үс, сүүдэр нь */
  fur?: string;
  furDark?: string;
  /** Бээлий эсвэл гарын арьс */
  hand: string;
  /** Богино ханцуйтай */
  short?: boolean;
  legs?: string;
  skirt?: boolean;
  shoe?: string;
  hat?: Hat;
  hair?: Hair;
  beard?: string;
  glasses?: boolean;
  bag?: string;
  /** Цэргийн өнгөлөн далдлалт */
  camo?: [string, string];
  medals?: boolean;
  /** Цээжээр хөндлөн үүрсэн сумны оосор */
  strap?: string;
  /** Нүүрний доод хагасыг хаасан алчуур */
  mask?: string;
};

/** Гартаа барьсан зүйлийг зурна: (x, y) — алганы төв, angle — шууны чиглэл (рад) */
export type Hold = (x: number, y: number, angle: number) => void;
export type Pose = Stance &
  Mood & {
    hold?: readonly [Hold | null, Hold | null];
    /** Алгаа хавсран залбирна */
    pray?: boolean;
    /** Гараа дэлгэсэн (даллах); flat — хуруугаа нийлүүлсэн (ёслох, барих); үгүй бол сул */
    open?: boolean | "flat";
  };

/** Хувцасны зузаан */
const THICK = { deel: 1.4, coat: 1.1, shirt: 0.6, wrestler: 0.4, armor: 1.4 } as const;

type Side = 1 | -1;
type Work = { c: Ctx; look: Look; b: Body; grow: number; sleeve: readonly number[] };

/** Их биеийг t0-ээс t1 хүртэл хувцсаар хучна (0 — ташаа, 1 — хүзүү). Хүзүүнээс мөр хүртэлх налуу нь гараа өргөхөд дагана */
function trunk({ c, look, b, sleeve }: Work, t0: number, t1: number, grow: number, color: string, dark: string) {
  const ts = [t0, ...[0.04, 0.16, 0.28, 0.42, 0.56, 0.7, 0.8].filter((t) => t > t0 + 0.03 && t < t1 - 0.02)];
  if (t1 < 0.9) ts.push(t1);
  const cap = 3.5 * b.build.limb + sleeve[0];
  const side = (s: Side): Pt[] => {
    const line = ts.map((t) => edge(b.ring(t), s, grow));
    if (t1 < 0.9) return line;
    // Мөрний оргил: хоёр мөрний аль гадагш нь; хажуу талаасаа бол нурууны, цээжний ирмэг
    const tops = b.shoulders.map((p, i): Pt => { const [x, y] = flat(p); return [x + (i ? 1 : -1) * Math.cos(b.yaw) * cap * 0.45, y - cap * 0.9]; });
    const own = edge(b.ring(0.92), s, grow);
    return [...line, tops.reduce((p, q) => (q[0] * s > p[0] * s ? q : p), own), edge(b.ring(1), s, grow * 0.5)];
  };
  const [right, left] = [side(1), side(-1).reverse()];
  const xs = ts.flatMap((t) => [edge(b.ring(t), 1, grow)[0], edge(b.ring(t), -1, grow)[0]]);
  const g = c.createLinearGradient(Math.min(...xs), 0, Math.max(...xs), 0);
  g.addColorStop(0, tone(color, 0.1));
  g.addColorStop(0.38, color);
  g.addColorStop(1, dark);
  c.beginPath();
  curve(c, right);
  const [nx, ny] = flat(spot(b.ring(t1), -b.yaw, grow));
  c.quadraticCurveTo(nx, ny + 1, ...left[0]);
  curve(c, left, false);
  const [bx, by] = flat(spot(b.ring(t0), -b.yaw, grow));
  c.quadraticCurveTo(bx, by + 1.4, ...right[0]);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  if (look.camo) camo(c, look.camo);
}

/** Биеийг тойрсон зурвасын харагдах тал (бүс, эмжээр) */
function hoop({ c, b }: Work, t0: number, t1: number, grow: number, color: string) {
  const row = (t: number) => Array.from({ length: 7 }, (_, i) => flat(spot(b.ring(t), mix(-Math.PI / 2, Math.PI / 2, i / 6) - b.yaw, grow)));
  c.beginPath();
  curve(c, row(t1));
  curve(c, row(t0).reverse(), false);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
const seen = (b: Body, az: number) => Math.cos(az + b.yaw);
/** Харагдах талдаа хязгаарласан өнцөг */
const shown = (b: Body, az: number) => Math.min(Math.PI / 2 - b.yaw, Math.max(-Math.PI / 2 - b.yaw, az));
/** Биеийн гадаргуу дээрх шугам: [t, az] цэгүүдээр, харагдах хэсгийг нь */
function trace({ c, b }: Work, points: readonly (readonly [number, number])[], grow: number, color: string, width: number) {
  const line = points.filter(([, az]) => seen(b, az) > -0.05).map(([t, az]) => flat(spot(b.ring(t), az, grow)));
  if (line.length < 2) return;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  curve(c, line);
  c.stroke();
}
function button({ c, b }: Work, t: number, az: number, grow: number, color: string, r = 0.7) {
  if (seen(b, az) < 0.1) return;
  c.fillStyle = color;
  dot(c, ...flat(spot(b.ring(t), az, grow)), r);
}

// ---------- Хөл ----------

/** Хөлийн дагуух цэг: 0 — ташаа, 1 — өвдөг, 2 — шагай */
const along = (b: Body, i: number, q: number): P3 => (q < 1 ? between(b.hips[i], b.knees[i], q) : between(b.knees[i], b.ankles[i], q - 1));

/** Намхан түрийтэй бүсгүй гутал */
const PUMP: Pt[] = [[-3, 3.4], [-3.5, 1.5], [-2.9, 0.4], [2, 1], [7.6, 0.4], [9.4, 1.3], [7.4, 2.3], [4, 2.6], [0.6, 2.4]];
const SHOE: Pt[] = [[-3.3, 4.8], [-3.8, 1.6], [-3.1, 0.5], [2.4, 0.7], [8.4, 0.4], [10.4, 1.5], [9.2, 3], [5.6, 4.1], [2.9, 6]];
/** Монгол гутал: ээтэн хоншоортой */
const GUTAL: Pt[] = [[-3.4, 5.4], [-3.9, 1.6], [-3.1, 0.5], [2.4, 0.8], [7.4, 0.4], [10, 1.9], [11.5, 4.7], [8.7, 3.8], [5.4, 4.5], [3.1, 7]];
function foot({ c, b }: Work, i: number, color: string, shape: Pt[], sole?: string) {
  const k = b.build.ankle / 3.9;
  const toe = b.toes[i];
  const at = ([x, y]: Pt) => flat(from(b.ankles[i], toe, 0, (y - 3.9) * k, x * k));
  c.lineJoin = c.lineCap = "round";
  c.fillStyle = c.strokeStyle = color;
  // Урдаас харахад нэг зураас болчихгүй — өлмийн өргөн
  c.lineWidth = (0.8 + 2.5 * Math.abs(toe.s[0])) * k;
  blob(c, shape.map(at));
  c.fill();
  c.stroke();
  if (!sole || Math.abs(toe.f[0]) < 0.6) return;
  c.strokeStyle = sole;
  c.lineWidth = 0.9 * k;
  c.beginPath();
  c.moveTo(...at([-3.4, 0]));
  c.lineTo(...at([8.8, 0]));
  c.stroke();
}

function leg(w: Work, i: number) {
  const { c, look, b } = w;
  const { limb } = b.build;
  const p = (q: number) => flat(along(b, i, q));
  const shoe = look.shoe ?? "#4b2e22";
  if (look.wear === "wrestler") {
    // Нүцгэн хөл, монгол гутал
    const [skin, dark] = [look.skin, tone(look.skin, -0.26)];
    bone(c, p(0), 5 * limb, p(1), 3.6 * limb, skin, dark);
    bone(c, p(1), 3.6 * limb, p(1.4), 3.7 * limb, skin, dark);
    foot(w, i, shoe, GUTAL, tone(shoe, 0.3));
    bone(c, p(1.34), 4 * limb, p(1.96), 2.8 * limb, shoe, tone(shoe, -0.3), [0.3, 1]);
    bone(c, p(1.32), 4.2 * limb, p(1.42), 4.2 * limb, "#c9973a", "#8f6420", [0.3, 0.3]);
    return;
  }
  if (look.wear === "deel" || look.wear === "armor") {
    foot(w, i, shoe, GUTAL, tone(shoe, 0.3));
    bone(c, p(1.1), 4.1 * limb, p(1.96), 2.9 * limb, shoe, tone(shoe, -0.3));
    return;
  }
  if (look.skirt) {
    // Даашинзтай: оймс, трико, нимгэн гутал
    const [skin, dark] = [look.legs ?? look.skin, tone(look.legs ?? look.skin, -0.2)];
    foot(w, i, shoe, PUMP);
    bone(c, p(0.7), 4.3 * limb, p(1), 3.4 * limb, skin, dark);
    bone(c, p(1), 3.4 * limb, p(1.32), 3.5 * limb, skin, dark);
    bone(c, p(1.32), 3.5 * limb, p(1.98), 2.1 * limb, skin, dark);
    return;
  }
  const cloth = look.legs ?? look.dark;
  const tucked = look.camo !== undefined;
  foot(w, i, shoe, SHOE, tucked ? undefined : tone(shoe, shoe > "#888888" ? -0.25 : 0.25));
  if (tucked) bone(c, p(1.5), 3.5 * limb, p(1.98), 2.9 * limb, shoe, tone(shoe, -0.3));
  bone(c, p(0.03), 5.4 * limb, p(1), 4.3 * limb, cloth);
  if (look.camo) camo(c, look.camo);
  bone(c, p(1), 4.3 * limb, p(tucked ? 1.6 : 1.9), (tucked ? 3.9 : 3.7) * limb, cloth, tone(cloth, -0.24), [1, 0.35]);
  if (look.camo) camo(c, look.camo);
}

/** Дөрөө */
function stirrup({ c, b }: Work, i: number) {
  const k = b.build.ankle / 3.9;
  const at = (x: number, y: number) => flat(from(b.ankles[i], b.toes[i], 0, (y - 3.9) * k, x * k));
  c.strokeStyle = "#d9dde6";
  c.lineWidth = 1.1 * k;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(...at(1.4, -0.4));
  c.lineTo(...at(7.4, -0.4));
  c.quadraticCurveTo(...at(7.6, 5.4), ...at(4.4, 9));
  c.stroke();
}

/** Дээл, даашинзны хормой: бүснээс доош, хоёр хөлөө дагана. low — хөлийн дагуух төгсгөл (1 — өвдөг) */
function skirt(w: Work, t: number, low: number, flare: number, color: string, dark: string, hem: (points: Pt[]) => void) {
  const { c, look, b, grow } = w;
  const { limb } = b.build;
  const ends = [0, 1].map((i) => flat(along(b, i, low)));
  const knees = [0, 1].map((i) => flat(along(b, i, Math.min(0.92, low * 0.62))));
  const thigh = (5.9 * limb + grow) * (look.skirt ? 1.05 : 1);
  const line = (side: Side): Pt[] => {
    const far = (list: Pt[]) => list.reduce((a, p) => (p[0] * side > a[0] * side ? p : a));
    const [k, e] = [far(knees), far(ends)];
    return [edge(b.ring(t), side, grow), edge(b.ring(-0.04), side, grow * 1.2), [k[0] + side * thigh, k[1]], [e[0] + side * (thigh * 0.86 + flare), e[1]]];
  };
  const [right, left] = [line(1), line(-1)];
  const bottom: Pt[] = [right[3], [mix(right[3][0], left[3][0], 0.5), Math.max(right[3][1], left[3][1]) + 1.7], left[3]];
  const g = c.createLinearGradient(left[3][0], 0, right[3][0], 0);
  g.addColorStop(0, tone(color, 0.1));
  g.addColorStop(0.4, color);
  g.addColorStop(1, dark);
  c.beginPath();
  curve(c, right);
  curve(c, bottom, false);
  curve(c, [...left].reverse(), false);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  // Нугалаас
  c.strokeStyle = tone(dark, -0.12);
  c.lineCap = "round";
  for (const [k, from, width] of [[0.2, 0.35, 0.7], [0.45, 0.08, 1], [0.64, 0.5, 0.7], [0.82, 0.16, 0.9]] as const) {
    const at = (q: number): Pt => { const n = q < 0.5 ? 1 : 2; const f = q < 0.5 ? q * 2 : q * 2 - 1; return [mix(mix(left[n][0], left[n + 1][0], f), mix(right[n][0], right[n + 1][0], f), k), mix(mix(left[n][1], left[n + 1][1], f), mix(right[n][1], right[n + 1][1], f), k) + q * 1.4 * Math.sin(k * Math.PI)]; };
    c.globalAlpha = 0.4;
    c.lineWidth = width;
    c.beginPath();
    curve(c, [at(from), at(mix(from, 1, 0.5)), at(0.985)]);
    c.stroke();
  }
  c.globalAlpha = 1;
  hem(bottom);
  /** Хормойн гадаргуу дээрх цэг: az — биеийн чиглэл, k — 0 бүс, 1 хормой */
  return (az: number, k: number): Pt => {
    const across = (Math.sin(az + b.yaw) + 1) / 2;
    const q = k * 3;
    const n = Math.min(2, Math.floor(q));
    const side = (list: Pt[]): Pt => [mix(list[n][0], list[n + 1][0], q - n), mix(list[n][1], list[n + 1][1], q - n)];
    const [l, r] = [side(left), side(right)];
    return [mix(l[0], r[0], across), mix(l[1], r[1], across) + Math.cos(az + b.yaw) * 1.6 * k];
  };
}

// ---------- Гар ----------

const mid = (p: P3, q: P3) => (p[2] + q[2]) / 2;
/** Ханцуйны сулруу: мөр, тохой, бугуй */
const SLEEVE = { deel: [0.8, 1.2, 1.9], armor: [0.8, 1.2, 1.7], coat: [0.7, 0.9, 1.1], shirt: [0.35, 0.55, 0.75], wrestler: [0.5, 0.5, 0.5] } as const;

/** Гарын нэг хэсгийн биедээ наалдсан ирмэгийн сүүдэр */
function crease({ c, look, b }: Work, a: Pt, ra: number, z: Pt, rz: number, from: number) {
  const angle = Math.atan2(z[1] - a[1], z[0] - a[0]);
  let [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
  const [mx, my] = flat(b.ring(0.45).c);
  if (nx * (mx - a[0]) + ny * (my - a[1]) < 0) [nx, ny] = [-nx, -ny];
  // Биеэсээ хол өргөсөн гарт сүүдэр тусахгүй
  if (z[1] < my - b.build.trunk * 0.42) return;
  c.strokeStyle = tone(look.short ? look.skin : look.main, -0.5);
  c.globalAlpha = 0.5;
  c.lineWidth = 0.75;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(mix(a[0], z[0], from) + nx * (ra - 0.4), mix(a[1], z[1], from) + ny * (ra - 0.4));
  c.lineTo(z[0] + nx * (rz - 0.4), z[1] + ny * (rz - 0.4));
  c.stroke();
  c.globalAlpha = 1;
}

/** Баруун талын гарны дотор тал нь биеийн сүүдэрт */
const inner = (b: Body, i: number, color: string) => (b.shoulders[i][0] > b.ring(0.8).c[0] + 2 ? tone(color, -0.1) : tone(color, 0.12));

function upperArm(w: Work, i: number, over: boolean) {
  const { c, look, b, sleeve } = w;
  const { limb } = b.build;
  const [s, e] = [flat(b.shoulders[i]), flat(b.elbows[i])];
  const [r0, r1] = [3.7 * limb + sleeve[0], 2.8 * limb + sleeve[1]];
  if (look.short) {
    bone(c, s, 3.4 * limb, e, 2.6 * limb, look.skin);
    bone(c, s, r0, flat(between(b.shoulders[i], b.elbows[i], 0.62)), r0 + 0.3, look.main, look.dark, [1, 0.25], inner(b, i, look.main));
    if (over) crease(w, s, r0, flat(between(b.shoulders[i], b.elbows[i], 0.62)), r0 + 0.3, 0.4);
    return;
  }
  bone(c, s, r0, e, r1, look.main, look.dark, [1, 1], inner(b, i, look.main));
  if (look.camo) camo(c, look.camo);
  if (over) crease(w, s, r0, e, r1, 0.34);
}

function foreArm(w: Work, i: number, over: boolean, open: Pose["open"], hold?: Hold | null) {
  const { c, look, b, sleeve } = w;
  const { limb } = b.build;
  const [e, wrist] = [flat(b.elbows[i]), flat(b.wrists[i])];
  const at = (k: number) => flat(between(b.elbows[i], b.wrists[i], k));
  if (look.short || look.wear === "wrestler") {
    bone(c, e, 2.6 * limb, at(0.3), 2.75 * limb, look.skin);
    bone(c, at(0.3), 2.75 * limb, wrist, 1.7 * limb, look.skin);
    hand(w, i, open, hold);
    return;
  }
  hand(w, i, open, hold);
  const [r1, r2] = [2.8 * limb + sleeve[1], 1.8 * limb + sleeve[2]];
  bone(c, e, r1, at(0.98), r2, look.main, look.dark, [1, 0.3], inner(b, i, look.main));
  if (look.camo) camo(c, look.camo);
  if (over) crease(w, e, r1, at(0.98), r2, 0);
  if (look.fur) {
    // Үстэй ханцуйвч — гарын хөндлөн
    const [[x, y], angle] = [at(0.95), Math.atan2(wrist[1] - e[1], wrist[0] - e[0]) + Math.PI / 2];
    const [dx, dy] = [Math.cos(angle) * r2 * 0.72, Math.sin(angle) * r2 * 0.72];
    fluff(c, [[x - dx, y - dy], [x + dx, y + dy]], 3.6 * Math.max(0.8, limb), look.fur, look.furDark!);
  }
  else if (look.wear === "deel" || look.wear === "armor") bone(c, at(0.86), r2 + 0.35, at(0.99), r2 + 0.45, look.trim, tone(look.trim, -0.24), [0.3, 0.3]);
  else if (look.wear === "shirt") bone(c, at(0.9), r2 + 0.15, at(0.99), r2 + 0.2, tone(look.main, 0.3), look.main, [0.3, 0.3]);
}

/** Алга: дэлгэсэн, юм барьсан, сул унжсан; бээлийтэй бол бөөрөнхий */
function hand({ c, look, b }: Work, i: number, open: Pose["open"], hold?: Hold | null) {
  const k = b.build.arm[1] / 15.4;
  const [e, w] = [flat(b.elbows[i]), flat(b.wrists[i])];
  const angle = Math.atan2(w[1] - e[1], w[0] - e[0]);
  const reach = (d: number) => flat(between(b.elbows[i], b.wrists[i], 1 + (d * k) / b.build.arm[1]));
  // Эрхий хуруу биеэс дотогш, дээш харна
  const thumb = (i ? 1 : -1) * (Math.cos(b.yaw) < 0 ? -1 : 1);
  const off = ([x, y]: Pt, turn: number, d: number): Pt => [x + Math.cos(angle + turn * thumb) * d * k, y + Math.sin(angle + turn * thumb) * d * k];
  const color = look.hand;
  const dark = tone(color, -0.2);
  if (look.fur && color !== look.skin) {
    if (hold) hold(...reach(3.4), angle);
    line2(c, dark, 2.6 * k, reach(1.6), off(reach(2.2), 0.8, 3.4));
    bone(c, reach(0.4), 2.7 * k, reach(5), 2.7 * k, color, dark);
    return;
  }
  if (hold) {
    hold(...reach(3), angle);
    bone(c, reach(0.2), 1.8 * k, reach(3.2), 2.35 * k, color, dark);
    line2(c, dark, 0.45 * k, off(reach(3.9), 1.5, 1.9), off(reach(3.9), -1.5, 1.7));
    return;
  }
  if (open) {
    bone(c, reach(0), 1.7 * k, reach(4), 2.3 * k, color, dark);
    line2(c, color, 1.35 * k, off(reach(1.6), 0.9, 1.2), off(reach(2.2), open === "flat" ? 0.4 : 0.8, 4.4));
    if (open === "flat") return bone(c, reach(4), 2.2 * k, reach(9), 1.2 * k, color, dark);
    for (const [turn, from, d] of [[0.2, 1.5, 4.4], [0.05, 0.5, 5], [-0.08, -0.5, 4.8], [-0.24, -1.5, 3.9]] as const) {
      const root = off(reach(3.8), Math.PI / 2, from);
      line2(c, color, 1.15 * k, root, off(root, turn, d));
    }
    return;
  }
  line2(c, dark, 1.3 * k, off(reach(1), 0.8, 1), off(reach(1.8), 0.45, 4.2));
  bone(c, reach(0), 1.7 * k, reach(3.6), 2 * k, color, dark);
  bone(c, reach(3.6), 1.95 * k, off(reach(4), 0.35, 3.2), 1.3 * k, color, dark);
}
function line2(c: Ctx, color: string, width: number, a: Pt, b: Pt) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}

// ---------- Хувцас ----------

/** Босоо зах */
function collar({ c, look, b }: Work, r: number, color: string) {
  const top = b.ring(1);
  const [a, z] = [go(top.c, top.u, -0.8), go(top.c, top.u, 2.6 * (b.build.head / 13.4))];
  bone(c, flat(a), r * 1.3, flat(z), r * 1.12, color, tone(color, -0.3), [1, 0.2]);
  const lip = { ...top, c: z, a: r * 1.12, bf: r * 1.12, bb: r * 1.12 };
  c.strokeStyle = look.trim;
  c.lineWidth = 0.8;
  c.beginPath();
  curve(c, Array.from({ length: 5 }, (_, i) => flat(spot(lip, mix(-Math.PI / 2, Math.PI / 2, i / 4) - b.yaw))));
  c.stroke();
}

function deel(w: Work) {
  const { c, look, b, grow } = w;
  const { limb, fair } = b.build;
  const waist = fair && !b.build.young ? 0.27 : 0.16;
  const edgeOf = look.fur ? 1.62 : 1.56;
  const on = skirt(w, waist, edgeOf, look.fur ? 2.6 : 1.8, look.main, look.dark, (bottom) => {
    if (look.fur) return fluff(c, bottom, 4.6 * Math.max(0.75, limb), look.fur, look.furDark!);
    c.strokeStyle = look.trim;
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.beginPath();
    curve(c, bottom);
    c.stroke();
  });
  // Баруун энгэрийн эмжээр хормой хүртэл үргэлжилнэ
  const right = -1.12;
  if (seen(b, right) > 0) {
    c.strokeStyle = look.fur ?? look.trim;
    c.lineWidth = look.fur ? 2 : 1.4;
    c.lineCap = "round";
    c.beginPath();
    curve(c, [0.05, 0.35, 0.65, 0.97].map((k) => on(right, k)));
    c.stroke();
  }
  trunk(w, waist - 0.05, 1, grow, look.main, look.dark);
  const flap = [[1, 0.12], [0.93, -0.22], [0.84, -0.62], [0.74, -1], [0.62, right], [0.45, right], [0.28, right]] as const;
  trace(w, flap, grow + 0.1, look.fur ?? look.trim, look.fur ? 2.4 : 1.6);
  for (const [t, az] of [[0.86, -0.54], [0.66, -1.08]] as const) button(w, t, az, grow + 0.3, "#ffd34d", 0.85);
  // Бүс, унжсан үзүүр
  const [t0, t1] = [waist - 0.055, waist + 0.115];
  hoop(w, t0, t1, grow + 0.7, look.sash);
  c.globalAlpha = 0.22;
  hoop(w, t0, t0 + 0.05, grow + 0.7, "#1c0c22");
  c.globalAlpha = 1;
  const knot = fair ? 0.9 : 1.05;
  if (seen(b, knot) > 0.05) {
    const [x, y] = flat(spot(b.ring(waist), knot, grow + 1));
    const [tx, ty] = on(knot, 0.5);
    c.strokeStyle = tone(look.sash, -0.12);
    c.lineWidth = 2.3 * Math.max(0.7, limb);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 0.6, mix(y, ty, 0.6), tx + 0.8, ty + 1);
    c.moveTo(x, y);
    c.quadraticCurveTo(x - 1.4, mix(y, ty, 0.5), tx - 2, ty - 2.4);
    c.stroke();
    c.fillStyle = look.sash;
    dot(c, x, y, 1.9 * Math.max(0.75, limb));
  }
}

function coat(w: Work) {
  const { c, look, b, grow } = w;
  trunk(w, -0.24, 1, grow, look.main, look.dark);
  trace(w, [[0.98, 0], [0.7, 0], [0.4, 0], [0.1, 0], [-0.2, 0]], grow, look.trim, 0.9);
  // Энгэрийн халаас
  for (const s of [-1, 1]) if (seen(b, s * 0.55) > 0.15) trace(w, [[0.7, s * 0.28], [0.7, s * 0.85]], grow + 0.1, tone(look.dark, -0.12), 1.5);
  if (look.sash) {
    hoop(w, 0.13, 0.25, grow + 0.3, look.sash);
    button(w, 0.19, 0, grow + 0.8, look.trim, 1.2);
  }
  if (look.medals) {
    for (const t of [0.86, 0.6, 0.45, 0.3]) button(w, t, 0.12, grow + 0.2, "#ffd34d", 0.6);
    // Одон медаль зүүн энгэрт (зургийн баруун талд)
    if (seen(b, 0.6) > 0.1)
      for (const [t, az] of [[0.76, 0.42], [0.76, 0.6], [0.76, 0.78], [0.66, 0.5], [0.66, 0.7]] as const) {
        const [x, y] = flat(spot(b.ring(t), az, grow + 0.2));
        c.fillStyle = "#c22a34";
        c.fillRect(x - 0.7, y - 1.7, 1.4, 1.6);
        c.fillStyle = "#ffd34d";
        dot(c, x, y + 0.6, 0.95);
      }
  }
  // Мөрдэс
  if (look.camo || look.medals)
    for (const i of [0, 1]) {
      const cap = 3.5 * b.build.limb + w.sleeve[0];
      const [x, y] = flat(b.shoulders[i]);
      const top: Pt = [x + (i ? 1 : -1) * Math.cos(b.yaw) * cap * 0.4, y - cap * 0.86];
      const root = flat(spot(b.ring(1), i ? 1.5 : -1.5, grow));
      const at = (k: number): Pt => [mix(root[0], top[0], k), mix(root[1], top[1], k)];
      line2(c, look.medals ? "#ffd34d" : tone(look.dark, -0.2), 1.7 * Math.max(0.8, b.build.limb), at(0.3), at(1));
    }
}

/** Цамцны зах: хоёр эргүүлэг */
function lapels({ c, look, b }: Work, color: string) {
  const grow = 0.9;
  for (const s of [-1, 1] as const) {
    if (seen(b, s * 0.5) < -0.1) continue;
    const at = (t: number, az: number, up = 0): Pt => { const [x, y] = flat(spot(b.ring(t), shown(b, s * az), grow)); return [x, y - up]; };
    c.fillStyle = s < 0 ? color : tone(color, -0.08);
    poly(c, [at(1, 1.7, 1.6), at(1, 0.9, 0.9), at(0.98, 0.05), at(0.86, 0.36), at(0.92, 1.05), at(0.98, 1.6)]);
    line2(c, tone(look.main, -0.25), 0.35, at(0.98, 0.05), at(0.86, 0.36));
  }
}

function shirt(w: Work) {
  const { c, look, b, grow } = w;
  if (look.skirt) {
    const { young } = b.build;
    skirt(w, 0.27, young ? 0.94 : 1.12, young ? 2.6 : 1.6, look.main, look.dark, (bottom) => {
      c.strokeStyle = look.trim;
      c.lineWidth = 1.1;
      c.beginPath();
      curve(c, bottom);
      c.stroke();
    });
    trunk(w, 0.24, 1, grow, look.main, look.dark);
    if (look.sash) hoop(w, 0.26, 0.35, grow + 0.25, look.sash);
  } else {
    trunk(w, -0.12, 1, grow, look.main, look.dark);
    trace(w, [[0.95, 0], [0.7, 0], [0.4, 0], [0, 0]], grow, look.trim, 0.7);
  }
}

/** Бөхийн зодог шуудаг: цээж нь задгай */
function wrestler(w: Work) {
  const { c, look, b } = w;
  const [skin, dark] = [look.skin, tone(look.skin, -0.28)];
  trunk(w, -0.05, 0.56, 0, skin, dark);
  // Зодог: нуруу, мөр, ханцуй; урд нь задгай цээж
  trunk(w, 0.5, 1, 0.8, look.main, look.dark);
  const open = [[1, 0.5], [0.9, 0.62], [0.78, 0.8], [0.64, 1.02], [0.47, 1.18]] as const;
  const rim = (s: Side): Pt[] => open.map(([t, az]) => flat(spot(b.ring(t), shown(b, s * az), 0.8)));
  if (seen(b, 0) > -0.35) {
    const [right, left] = [rim(1), rim(-1)];
    const g = c.createLinearGradient(left[4][0], 0, right[4][0], 0);
    g.addColorStop(0, tone(skin, 0.08));
    g.addColorStop(0.4, skin);
    g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath();
    curve(c, right);
    curve(c, [...left].reverse(), false);
    c.closePath();
    c.fill();
    const crease = "rgba(120,62,40,.42)";
    for (const s of [-1, 1]) trace(w, [[0.63, s * 0.9], [0.575, s * 0.5], [0.61, s * 0.08]], 0, crease, 1);
    trace(w, [[0.59, 0], [0.42, 0], [0.2, 0]], 0, crease, 0.7);
    trace(w, [[0.4, -0.7], [0.375, 0], [0.4, 0.7]], 0, "rgba(120,62,40,.22)", 0.7);
    button(w, 0.22, 0, 0, "rgba(110,55,35,.6)", 0.7);
    for (const s of [-1, 1]) {
      button(w, 0.67, s * 0.5, 0, "#b8755a", 0.75);
      trace(w, open.map(([t, az]) => [t, s * az] as const), 0.8, look.trim, 1);
    }
  }
  hoop(w, 0.475, 0.51, 0.7, look.trim);
  // Шуудаг
  trunk(w, -0.24, 0.1, 0.9, look.main, look.dark);
  hoop(w, 0.05, 0.12, 1, look.trim);
}

/** Дайчны хуяг: ялтсан цээживч, мөрөвч, дээлний хормой */
function armor(w: Work) {
  const { look, b, grow } = w;
  deel(w);
  const steel = "#8793a8";
  trunk(w, 0.3, 0.92, grow + 0.8, steel, "#4b5569");
  for (const t of [0.42, 0.54, 0.66, 0.78]) {
    trace(w, Array.from({ length: 7 }, (_, i) => [t, mix(-1.3, 1.3, i / 6) - b.yaw] as const), grow + 0.9, "rgba(35,30,50,.5)", 0.8);
  }
  hoop(w, 0.88, 0.94, grow + 0.9, look.trim);
  hoop(w, 0.27, 0.33, grow + 1, look.trim);
}

function bag(w: Work, front: boolean) {
  const { c, look, b, grow } = w;
  if (!look.bag) return;
  const k = b.build.trunk / 23;
  const ring = b.ring(0.62);
  if (front) {
    // Мөрний оосор
    for (const s of [-1, 1]) trace(w, [[0.95, s * 0.75], [0.8, s * 0.62], [0.6, s * 0.72], [0.45, s * 1.1]], grow + 0.2, tone(look.bag, -0.2), 1.6 * k);
    return;
  }
  const back = go(ring.c, ring.f, -ring.bb - 3.4 * k);
  const [x, y] = flat(back);
  const wide = Math.hypot(8.2 * Math.cos(b.yaw), 4.6 * Math.sin(b.yaw)) * k;
  c.fillStyle = look.bag;
  c.beginPath();
  c.roundRect(x - wide, y - 8.5 * k, wide * 2, 17 * k, 3.6 * k);
  c.fill();
  c.fillStyle = tone(look.bag, -0.2);
  c.beginPath();
  c.roundRect(x - wide * 0.8, y + 0.5 * k, wide * 1.6, 7 * k, 2 * k);
  c.fill();
}

const work = (c: Ctx, look: Look, b: Body): Work => {
  const size = Math.max(0.74, b.build.limb);
  return { c, look, b, grow: (THICK[look.wear] + (look.fur ? 1.2 : 0)) * size, sleeve: SLEEVE[look.wear].map((v) => (v + (look.fur ? 0.6 : 0)) * size) };
};
/** Зөвхөн нэг гарынх нь шуу, алга: өөр хүний урдуур гарсан гарыг тэр хүний дээр давхарлана */
export const drawForearm = (c: Ctx, look: Look, p: Pose, i: 0 | 1) => foreArm(work(c, look, pose(BUILDS[look.build], p)), i, false, p.open, p.hold?.[i]);

/** Нэг хүн. c — хөл нь (0, 0), эрэгтэй хүний өндөр 100 байхаар аль хэдийн хувиргасан */
export function drawPerson(c: Ctx, look: Look, p: Pose = {}) {
  const b = pose(BUILDS[look.build], p.pray ? { ...p, arms: PRAY } : p);
  const { limb, fair, young } = b.build;
  const w = work(c, look, b);
  const hd = headOf(b);
  const away = Math.cos(b.yaw) < -0.1;
  const neck = look.build === "wrestler" ? 4.3 : young ? 2.4 : fair ? 2.45 : 3.2;

  if (!away) {
    hairFall(c, hd, look);
    bag(w, false);
  }
  braids(c, hd, look, true);
  // Гарны хэсэг бүр биеийн урд, ард байгаагаараа эрэмбэлэгдэнэ
  const arms = [0, 1].map((i) => {
    const [s, e, h] = [b.shoulders[i], b.elbows[i], b.wrists[i]];
    const upper = mid(s, e) > -2.4 * limb;
    // Дээш өргөсөн гар мөрнийхөө араас гарна
    const raised = e[1] < s[1] - 1 && e[2] < s[2] + 7 * limb;
    return { i, upper: upper && !raised, fore: raised || !upper ? h[2] > 0.5 && mid(e, h) > -3 : mid(e, h) > -7 * limb, high: h[1] < b.neck[1] - 2 && h[2] > b.skull.o[2] + 1 };
  });
  const drawArm = (i: number, upper: boolean, fore: boolean, over = false) => {
    if (upper) upperArm(w, i, over);
    if (fore) foreArm(w, i, over, p.open, p.hold?.[i]);
  };
  for (const { i, upper, fore } of arms) if (!upper) drawArm(i, true, !fore);
  for (const { i, upper, fore } of arms) if (upper && !fore) foreArm(w, i, false, p.open, p.hold?.[i]);

  // Цаад хөл нь түрүүлж
  const order = [0, 1].sort((i, j) => b.hips[i][2] + b.knees[i][2] - b.hips[j][2] - b.knees[j][2]);
  // Морин дээр зөвхөн наад хөл нь харагдана
  for (const i of p.ride ? order.slice(1) : order) leg(w, i);
  if (p.ride) stirrup(w, order[1]);
  drawNeck(c, look, b, neck);
  if (look.wear === "deel") deel(w);
  else if (look.wear === "armor") armor(w);
  else if (look.wear === "coat") coat(w);
  else if (look.wear === "wrestler") wrestler(w);
  else shirt(w);
  if (look.bag && !away) bag(w, true);
  if (look.strap) {
    const across = [[0.95, 0.9], [0.84, 0.5], [0.66, 0], [0.48, -0.5], [0.32, -0.95], [0.24, -1.3]] as const;
    trace(w, across, w.grow + 0.5, tone(look.strap, -0.35), 3.2);
    trace(w, across, w.grow + 0.6, look.strap, 2);
  }
  if (look.wear !== "wrestler") {
    if (look.fur) fluff(c, Array.from({ length: 5 }, (_, i) => flat(spot({ ...b.ring(1), a: neck * 1.7, bf: neck * 1.7, bb: neck * 1.6 }, mix(-1.4, 1.4, i / 4) - b.yaw))), 4.6 * Math.max(0.75, limb), look.fur, look.furDark!);
    else if (look.wear !== "shirt") collar(w, neck, look.main);
    else if (!look.short) lapels(w, look.bag ? "#ffffff" : tone(look.main, 0.34));
  }
  braids(c, hd, look, false);
  const front = arms.filter((a) => a.upper || a.fore);
  const paintArm = ({ i, upper, fore }: (typeof arms)[number]) => drawArm(i, upper, fore, true);
  front.filter((a) => !a.high).forEach(paintArm);
  if (p.pray) palms(w);
  drawHead(c, look, b, hd, p);
  front.filter((a) => a.high).forEach(paintArm);
  if (away) {
    hairFall(c, hd, look);
    bag(w, false);
  }
}

/** Гартаа юм барих цэг ((0, 0) — хөл нь) */
export function grip(look: Look, p: Pose, i: 0 | 1): Pt {
  const b = pose(BUILDS[look.build], p);
  return flat(between(b.elbows[i], b.wrists[i], 1 + (3 * (b.build.arm[1] / 15.4)) / b.build.arm[1]));
}

const PRAY = [[-0.29, -0.36, 0.42, 0.3], [-0.29, -0.36, 0.42, 0.3]] as const;
/** Цээжиндээ хавсарсан алга */
function palms({ c, look, b }: Work) {
  const k = b.build.arm[1] / 15.4;
  const base = between(b.wrists[0], b.wrists[1], 0.5);
  const ring = b.ring(0.8);
  const tip = go(go(base, ring.u, 8.5 * k), ring.f, 2 * k);
  bone(c, flat(base), 2.6 * k, flat(tip), 1.5 * k, look.hand);
  line2(c, tone(look.hand, -0.3), 0.5 * k, flat(base), flat(tip));
}
