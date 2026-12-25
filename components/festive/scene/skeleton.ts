import { clamp, mix, type Pt } from "@/components/festive/scene/pen";

// Баярын зургийн хүмүүсийн араг яс — жинхэнэ хүний хэмжээсээр: насанд хүрсэн хүн 7.5 толгой, хүүхэд 5–5.5 толгой өндөр; тохой,
// өвдөг, нуруу нугарна. Гурван хэмжээстээр тооцоод хавтгайд буулгадаг тул хаашаа ч эргэхэд зөв харагдана. x — баруун,
// y — доош, z — үзэгч рүү; нэгж — эрэгтэй хүний өндөр 100, (0, 0, 0) — хоёр хөлийнх нь дундах газар.

export type P3 = readonly [number, number, number];
/** Биеийн чиглэл: s — «баруун» тал (урдаас харахад зургийн баруун), u — дээш, f — урагш */
export type Frame = { s: P3; u: P3; f: P3 };
/** Биеийн хөндлөн огтлол: a — хагас өргөн, bf — урд, bb — ар зузаан */
export type Ring = Frame & { c: P3; a: number; bf: number; bb: number };

/** Бага зэрэг дээрээс харна: үзэгчид ойр зүйл доогуур буна */
const TILT = 0.12;
export const flat = (p: P3): Pt => [p[0], p[1] + p[2] * TILT];
export const go = (p: P3, v: P3, k = 1): P3 => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
export const between = (p: P3, q: P3, k: number): P3 => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)];
/** o цэгээс биеийн чиглэлээр: хажуу, дээш, урагш */
export const from = (o: P3, w: Frame, side: number, up: number, ahead: number): P3 => go(go(go(o, w.s, side), w.u, up), w.f, ahead);
const len = (v: P3) => Math.hypot(v[0], v[1], v[2]);
const times = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** yaw — хэвтээ эргэлт (0 — үзэгч рүү, π/2 — баруун тийш), pitch — урагш бөхийх, roll — зургийн хавтгайд баруун тийш хазайх */
export function aim(yaw: number, pitch: number, roll: number): Frame {
  const [sy, cy, sp, cp, sr, cr] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
  const spin = (x: number, y: number, z: number): P3 => [x * cr - y * sr, x * sr + y * cr, z];
  return { s: spin(cy, 0, -sy), u: spin(sy * sp, -cp, cy * sp), f: spin(sy * cp, sp, cy * cp) };
}

/** Огтлолын гадаргуугийн цэг: az — 0 урд, π/2 «баруун» тал; grow — хувцасны зузаан */
export function spot(r: Ring, az: number, grow = 0): P3 {
  const cos = Math.cos(az);
  return go(go(r.c, r.s, Math.sin(az) * (r.a + grow)), r.f, cos * ((cos > 0 ? r.bf : r.bb) + grow));
}
/** Огтлолын харагдах ирмэг: side 1 — зургийн баруун талд, −1 — зүүн талд */
export function edge(r: Ring, side: 1 | -1, grow = 0): Pt {
  const [ux, uy] = flat(r.u);
  const long = Math.hypot(ux, uy) || 1;
  const [nx, ny] = [-uy / long, ux / long];
  const [sx, sy] = flat(r.s);
  const [fx, fy] = flat(r.f);
  const [across, ahead] = [sx * nx + sy * ny, fx * nx + fy * ny];
  const b = ahead * side > 0 ? r.bf : r.bb;
  const reach = Math.hypot((r.a + grow) * across, (b + grow) * ahead) * side;
  const [x, y] = flat(r.c);
  return [x + nx * reach, y + ny * reach];
}

// ---------- Биеийн харьцаа ----------

type Section = readonly [t: number, a: number, bf: number, bb: number];
export type Build = {
  /** Толгойн өндөр, хүзүүний урт */
  head: number;
  neck: number;
  /** Ташааны үений өндөр; ташаанаас хүзүү хүртэл */
  hip: number;
  trunk: number;
  /** Мөр, ташааны үеийн хагас зай */
  shoulder: number;
  pelvis: number;
  arm: readonly [number, number];
  leg: readonly [number, number];
  ankle: number;
  /** Гар, хөлийн бүдүүн */
  limb: number;
  /** Нуруу бөгтөр (рад) */
  stoop: number;
  /** Их бие: 0 — ташаа, 1 — хүзүүний суурь */
  body: readonly Section[];
  /** Хүүхдийн царай: нүд том, эрүү дугуй */
  young: number;
  /** Эмэгтэй царай, хэлбэр */
  fair: number;
};

const MAN: Section[] = [
  [-0.16, 9.6, 5.8, 7.4], [0.04, 9.3, 5.6, 6.8], [0.26, 8.5, 5.7, 5], [0.48, 9.2, 6.3, 5.6], [0.68, 10.2, 7, 6.4], [0.83, 10, 6.3, 6.6], [0.93, 7.8, 4.7, 5.6], [1, 4.4, 3.6, 4.2],
];
const WOMAN: Section[] = [
  [-0.16, 9.3, 5.6, 7.6], [0.05, 8.8, 5.4, 6.8], [0.32, 6.5, 4.6, 4.1], [0.5, 7.3, 5.6, 4.6], [0.67, 8.5, 7.5, 5.2], [0.83, 8.2, 5.3, 5.3], [0.93, 6.3, 3.9, 4.6], [1, 3.5, 3, 3.4],
];
const CHILD: Section[] = [
  [-0.16, 6.6, 4.6, 5.4], [0.05, 6.5, 4.8, 5], [0.3, 6.1, 5, 4.1], [0.5, 6.4, 5, 4.4], [0.68, 6.9, 5.1, 4.8], [0.83, 6.7, 4.5, 4.8], [0.93, 5.3, 3.6, 4.2], [1, 3.1, 2.8, 3.2],
];
const HEAVY: Section[] = [
  [-0.16, 12.2, 8.4, 9.6], [0.04, 12.2, 9.4, 8.8], [0.26, 12, 10.4, 7.2], [0.48, 12.6, 9.8, 7.6], [0.68, 13.6, 9.6, 8.4], [0.83, 13.2, 8, 8.4], [0.93, 10, 6, 7.2], [1, 6, 4.6, 5.4],
];
const scaled = (rows: Section[], k: number): Section[] => rows.map(([t, a, f, b]) => [t, a * k, f * k, b * k]);

const adult: Build = { head: 13.4, neck: 3.2, hip: 52.5, trunk: 31, shoulder: 9.7, pelvis: 5, arm: [18.2, 15.4], leg: [24.2, 24.4], ankle: 3.9, limb: 1, stoop: 0.03, body: MAN, young: 0, fair: 0 };
const lady: Build = { head: 12.9, neck: 3.4, hip: 49.5, trunk: 28, shoulder: 7.9, pelvis: 4.8, arm: [16.6, 14.1], leg: [22.8, 23.1], ankle: 3.6, limb: 0.82, stoop: 0.02, body: WOMAN, young: 0, fair: 1 };
const child: Build = { head: 13, neck: 2.2, hip: 34.6, trunk: 22, shoulder: 6.5, pelvis: 3.6, arm: [12.4, 10.6], leg: [15.6, 15.9], ankle: 3.1, limb: 0.76, stoop: 0.02, body: CHILD, young: 1, fair: 0 };
export const BUILDS = {
  man: adult,
  woman: lady,
  youth: { ...adult, limb: 0.92, shoulder: 9.3, body: scaled(MAN, 0.94) },
  grandpa: { ...adult, neck: 2.6, hip: 49.5, trunk: 29.4, shoulder: 8.9, leg: [22.7, 23], arm: [17.4, 14.8], limb: 0.94, stoop: 0.17 },
  grandma: { ...lady, neck: 2.6, hip: 46, trunk: 26.6, leg: [21, 21.6], arm: [15.6, 13.2], limb: 0.86, stoop: 0.2, body: scaled(CHILD, 1.28) },
  boy: child,
  girl: { ...child, fair: 1, limb: 0.72 },
  /** Бага насны хүүхэд */
  kid: { ...child, head: 12.4, neck: 1.7, hip: 27.6, trunk: 19.2, shoulder: 5.7, pelvis: 3.1, arm: [10.4, 8.9], leg: [12.3, 12.5], ankle: 2.8, limb: 0.71, body: scaled(CHILD, 0.9), young: 1.35 },
  wrestler: { ...adult, head: 13.6, neck: 2.6, hip: 52, trunk: 33, shoulder: 12.4, pelvis: 6.2, arm: [18.8, 15.8], limb: 1.42, body: HEAVY },
} satisfies Record<string, Build>;
export type BuildId = keyof typeof BUILDS;

// ---------- Байрлал ----------

/** Гар (бугуй) мөрнөөсөө хаана: [гадагш, дээш, урагш, тохойг эргүүлэх] — гарын уртаар. Сунгаж хүрэхгүй бол чиглэлийг нь барина */
export type Arm = readonly [out: number, up: number, ahead: number, swivel?: number];
/** Өлмий зогсоо байрлалаасаа: [гадагш, урагш, өргөлт, өлмийгөө доош (рад)] — хөлийн уртаар */
export type Foot = readonly [out: number, ahead: number, lift: number, pitch?: number];

export type Grab = readonly [x: number, y: number, z?: number];

export type Pose = {
  /** Хаашаа харсан: 0 — урагш, 1 — баруун, −1 — зүүн, ±2 — ар тал */
  turn?: number;
  /** Толгой биеэсээ хэдий эргэсэн (turn-ийн нэгжээр), доош бөхийсөн, хажуу тийш хазайсан (рад) */
  look?: number;
  nod?: number;
  tilt?: number;
  /** Их бие: хажуу тийш (зургийн баруун +), урагш бөхийх, ташаанаас дээш мушгих (рад) */
  lean?: number;
  bow?: number;
  twist?: number;
  /** [зүүн, баруун] — урдаас харахад зураг дээрх тал; null — унжсан (алхаж байвал алхаагаа дагана) */
  arms?: readonly [Arm | null, Arm | null];
  /** Бугуй нь яг очих цэг ((0, 0) — хөл нь, y — доош): хүний гар, утас, хөзөр… z — үзэгч рүү; touch — хүрсэн байдал (0 — arms, 1 — энэ цэг) */
  grab?: readonly [Grab | null, Grab | null];
  touch?: number;
  feet?: readonly [Foot, Foot];
  /** Ташаа доошилсон, хажуу тийш шилжсэн — хөлийн уртаар */
  squat?: number;
  sway?: number;
  /** Алхааны үе (1 — хоёр алхам), алхмын урт (0–1); march — ёслолын алхаа */
  walk?: number;
  pace?: number;
  march?: boolean;
  jump?: number;
  /** Суудлын өндөр (газраас) */
  seat?: number;
  /** Морин дээр: (0, 0) — эмээл; зөвхөн наад хөл нь харагдана */
  ride?: boolean;
};

export type Body = {
  build: Build;
  yaw: number;
  /** Их биеийн огтлол: t — 0 ташаа, 1 хүзүү */
  ring: (t: number) => Ring;
  shoulders: P3[];
  elbows: P3[];
  wrists: P3[];
  hips: P3[];
  knees: P3[];
  ankles: P3[];
  /** Өлмий хаашаа чиглэсэн, доош налсан */
  toes: Frame[];
  neck: P3;
  /** Толгой: эрүүний түвшин дэх төв, чиглэл */
  skull: Frame & { o: P3; size: number; yaw: number };
};

/** a-аас to хүртэл хоёр үеэр нугалж хүрнэ; pole — дунд үе нь хаашаа гарах */
function bend(a: P3, to: P3, l1: number, l2: number, pole: P3, swivel = 0): [P3, P3] {
  const v: P3 = [to[0] - a[0], to[1] - a[1], to[2] - a[2]];
  const far = len(v) || 1;
  const dir: P3 = [v[0] / far, v[1] / far, v[2] / far];
  const d = clamp(far, Math.abs(l1 - l2) + 1, (l1 + l2) * 0.997);
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  let p = go(pole, dir, -times(pole, dir));
  const size = len(p) || 1;
  p = [p[0] / size, p[1] / size, p[2] / size];
  if (swivel) {
    const q: P3 = [dir[1] * p[2] - dir[2] * p[1], dir[2] * p[0] - dir[0] * p[2], dir[0] * p[1] - dir[1] * p[0]];
    const [sin, cos] = [Math.sin(swivel), Math.cos(swivel)];
    p = [p[0] * cos + q[0] * sin, p[1] * cos + q[1] * sin, p[2] * cos + q[2] * sin];
  }
  return [go(go(a, dir, along), p, off), go(a, dir, d)];
}

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Нэг хөлийн алхаа: p — 0–1 үе. Газарт тулсан үедээ жигд ухарна — газар дээгүүр гулгахгүй */
function step(p: number, pace: number, march: boolean): Foot {
  const long = 0.62 * pace;
  if (p < 0.6) {
    const q = p / 0.6;
    const heel = clamp((q - 0.62) / 0.38);
    return [0, long * (0.5 - q), heel * heel * 0.1 * pace, heel * 0.75 * pace - clamp(1 - q * 7) * 0.3 * pace];
  }
  const q = (p - 0.6) / 0.4;
  if (march) return [0, long * mix(-0.5, 0.62, smooth(clamp(q * 1.35))), Math.sin(clamp(q * 0.98) * Math.PI) ** 0.8 * 0.2 * pace, mix(0.7, 0.05, clamp(q * 2)) * pace];
  return [0, long * mix(-0.5, 0.5, smooth(q)), (Math.sin(q * Math.PI) * 0.1 + (1 - q) * (1 - q) * 0.1) * pace, mix(0.75, -0.3, smooth(q)) * pace];
}
const loop1 = (v: number) => v - Math.floor(v);

/** Унжсан гар */
export const REST: Arm = [0.13, -0.955, 0.1];

export function pose(build: Build, p: Pose = {}): Body {
  const { turn = 0, look = 0, nod = 0, tilt = 0, lean = 0, twist = 0, squat = 0, sway = 0, walk, pace = walk === undefined ? 0 : 1, march = false, jump = 0, seat, ride = false } = p;
  const bow = (p.bow ?? 0) + build.stoop;
  const yaw = (turn * Math.PI) / 2;
  const phase = loop1(walk ?? 0);
  const swing = walk === undefined ? 0 : Math.cos(phase * Math.PI * 2) * pace;
  const reach = build.leg[0] + build.leg[1];

  const ground = aim(yaw, 0, 0);
  // Алхахад их бие хоёр хөл дээрээ буух бүрд доошилно
  const bob = walk === undefined ? 0 : (0.018 + Math.cos(phase * Math.PI * 4) * 0.012) * pace * reach;
  const low = ride ? 0 : seat !== undefined ? seat + build.hip * 0.13 : build.hip - squat * reach - bob;
  const root: P3 = go([0, -low - jump, 0], ground.s, sway * reach);

  // Нуруу: доороос дээш бага багаар нугарна
  const N = 6;
  const nodes: (Frame & { c: P3 })[] = [];
  let at = root;
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const w = aim(yaw + (twist - swing * 0.13) * k + swing * 0.05, bow * (0.45 + 0.55 * k), lean * (0.4 + 0.6 * k));
    nodes.push({ c: at, ...w });
    at = go(at, w.u, build.trunk / N);
  }
  const { body } = build;
  const ring = (t: number): Ring => {
    const q = clamp(t) * N;
    const n = nodes[Math.min(N, Math.floor(q))];
    const c = t < 0 ? go(root, nodes[0].u, t * build.trunk) : go(n.c, n.u, ((q - Math.floor(q)) * build.trunk) / N);
    let i = 1;
    while (i < body.length - 1 && body[i][0] < t) i++;
    const [lo, hi] = [body[i - 1], body[i]];
    const k = clamp((t - lo[0]) / (hi[0] - lo[0]));
    return { c, s: n.s, u: n.u, f: n.f, a: mix(lo[1], hi[1], k), bf: mix(lo[2], hi[2], k), bb: mix(lo[3], hi[3], k) };
  };

  // Гар
  const chest = ring(0.8);
  const span = build.arm[0] + build.arm[1];
  const [shoulders, elbows, wrists]: P3[][] = [[], [], []];
  for (const i of [0, 1]) {
    const side = i ? 1 : -1;
    const arm = p.arms?.[i] ?? ([REST[0], REST[1] + Math.abs(swing) * 0.05, REST[2] + side * swing * 0.42 + Math.max(0, side * swing) * 0.1, 0] as Arm);
    const [out, up, ahead, swivel = 0] = arm;
    // Гараа өргөхөд мөр нь дагаж дээшилнэ
    const lift = clamp((up + 0.25) / 1.1) * 4.4 * build.limb;
    const s = from(chest.c, chest, side * (build.shoulder - lift * 0.42), lift, 0.4);
    let to = from(s, chest, side * out * span, up * span, ahead * span);
    const grab = p.grab?.[i];
    if (grab) {
      const z = grab[2] ?? s[2] * 0.5 + 3;
      to = between(to, [grab[0], grab[1] - z * TILT, z], p.touch ?? 1);
    }
    const pole = from([0, 0, 0], chest, side * 0.5, -0.7, -0.5);
    const [e, w] = bend(s, to, build.arm[0], build.arm[1], pole, swivel * -side);
    shoulders.push(s);
    elbows.push(e);
    wrists.push(w);
  }

  // Хөл
  const hipFrame = nodes[0];
  const [hips, knees, ankles, toes]: [P3[], P3[], P3[], Frame[]] = [[], [], [], []];
  for (const i of [0, 1]) {
    const side = i ? 1 : -1;
    const h = from(root, hipFrame, side * build.pelvis, 0, 0);
    const [out, ahead, lift, pitch = 0]: Foot = p.feet?.[i] ?? (walk !== undefined ? step(loop1(phase + i * 0.5), pace, march) : seat !== undefined ? [0.03, 0.46, 0] : [0.03, i ? 0.015 : -0.015, 0]);
    const base = ride ? from(root, ground, side * (build.pelvis + 8), -reach * 0.78, reach * 0.13) : from([root[0] - ground.s[0] * sway * reach, -jump, root[2] - ground.s[2] * sway * reach], ground, side * build.pelvis, build.ankle, 0);
    const to = from(base, ground, side * out * reach, lift * reach, ahead * reach);
    const [k, a] = bend(h, to, build.leg[0], build.leg[1], from([0, 0, 0], ground, side * (ride || seat !== undefined ? 0.35 : 0.16), 0.1, 1));
    hips.push(h);
    knees.push(k);
    ankles.push(a);
    toes.push(aim(yaw + side * (walk === undefined ? 0.26 : 0.1), pitch, 0));
  }

  const top = ring(1);
  // Хүн бөхийхдөө толгойгоо бага зэрэг өргөнө; бөгтөр хүн урагшаа харна
  const headYaw = yaw + twist + (look * Math.PI) / 2;
  const skull = aim(headYaw, (p.bow ?? 0) * 0.85 + nod + build.stoop * 0.25, lean * 0.7 + tilt);
  const joint = go(go(top.c, top.u, build.neck), top.f, 1.1 + build.stoop * 7);
  return { build, yaw, ring, shoulders, elbows, wrists, hips, knees, ankles, toes, neck: top.c, skull: { ...skull, o: joint, size: build.head, yaw: headYaw } };
}
