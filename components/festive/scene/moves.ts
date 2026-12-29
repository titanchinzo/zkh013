import { drawHorse, HORSES, STRIDE, type Gait } from "@/components/festive/scene/animals";
import { clamp, dot, line, loop, mix, replay, TAU, type Box, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { drawPerson, grip, type Hold, type Look, type Pose } from "@/components/festive/scene/people";
import { BUILDS, REST, type Arm, type Foot, type Grab } from "@/components/festive/scene/skeleton";

// Хүмүүсийн хөдөлгөөн: байнга давтагдах дохио (даллах, баярлах), «гол мөчүүд»-ээр өгсөн үйлдэл, алхаа, морьтон.

/** Дүр бүр өөр үедээ анивчина */
export const blink = (t: number, i = 0) => (t + i * 1.37) % (2.9 + (i % 3) * 0.7) < 0.12;
/** Зогсож байхад ч хүн хөдөлдөг: амьсгалах, жингээ шилжүүлэх, эргэн тойрноо харах */
export const idle = (t: number, i = 0): Pose => ({
  lean: Math.sin(t * 0.9 + i * 2.1) * 0.014,
  sway: Math.sin(t * 0.9 + i * 2.1) * 0.012,
  tilt: Math.sin(t * 0.7 + i) * 0.05,
  look: Math.sin(t * 0.55 + i * 1.7) * 0.14,
  blink: blink(t, i),
});
/** Гараа өндөрт даллана */
export const waving = (t: number, i = 0): Arm => [0.4 + Math.sin(t * 6.5 + i) * 0.17, 0.68, 0.18];
/** Хоёр гараа өргөж баярлана */
export const cheering = (t: number, i = 0): readonly [Arm, Arm] => {
  const k = Math.sin(t * 6 + i) * 0.05;
  return [[0.32 - k, 0.86 + k, 0.12], [0.32 + k, 0.86 + k, 0.12]];
};
export const SALUTE: Arm = [0.13, 0.27, 0.12];
/** Дэвхцэх: сууж хүчээ аваад үсэрч, өвдгөө нугалан бууна; high — хүний нэгжээр */
export function hop(t: number, seconds: number, high: number): Pose {
  const k = loop(t / seconds, 1);
  const air = clamp((k - 0.32) / 0.46);
  const up = 4 * air * (1 - air);
  const low = k < 0.32 ? Math.sin((k / 0.32) * Math.PI) : Math.sin(clamp((k - 0.78) / 0.22) * Math.PI) * 0.7;
  return { jump: up * high, squat: low * 0.1, bow: low * 0.14, feet: [[0.04, -0.02 - up * 0.07, up * 0.07, up * 0.6], [0.04, 0.02 - up * 0.02, up * 0.03, up * 0.6]] };
}
/** Гараа атгана (хүний гар, утас барихад) */
export const fist: Hold = () => {};
/** Үзэгдлийн (px, py) цэгт хүрэх бугуй: (x, y) — тэр хүний хөл, k — хэмжээ. Хөтлөлцөх, юм дамжуулах, утас барихад */
export const toward = (x: number, y: number, k: number, px: number, py: number, z?: number): Grab => [(px - x) / k, (py - y) / k, z];

const NUMBERS = ["turn", "look", "nod", "tilt", "lean", "bow", "twist", "squat", "sway", "jump", "pace", "touch"] as const;
const STAND: readonly [Foot, Foot] = [[0.03, -0.015, 0], [0.03, 0.015, 0]];
/** Хоёр байрлалын дунд */
export function blend(p: Pose, q: Pose, k: number): Pose {
  const made: Pose = { ...(k < 0.5 ? p : q) };
  for (const key of NUMBERS) if (p[key] !== undefined || q[key] !== undefined) made[key] = mix(p[key] ?? 0, q[key] ?? 0, k);
  if (p.arms || q.arms) {
    const arm = (i: 0 | 1): Arm => {
      const [a, b] = [p.arms?.[i] ?? REST, q.arms?.[i] ?? REST];
      return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3] ?? 0, b[3] ?? 0, k)];
    };
    made.arms = [arm(0), arm(1)];
  }
  if (p.feet || q.feet) {
    const foot = (i: 0 | 1): Foot => {
      const [a, b] = [(p.feet ?? STAND)[i], (q.feet ?? STAND)[i]];
      return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3] ?? 0, b[3] ?? 0, k)];
    };
    made.feet = [foot(0), foot(1)];
  }
  return made;
}
/** Толин тусгал: баруун тийш харсан хүнд зохиосон байрлалыг зүүн тийш харсанд */
export function mirror(p: Pose): Pose {
  const made: Pose = { ...p };
  for (const key of ["turn", "look", "tilt", "lean", "twist", "sway"] as const) if (p[key] !== undefined) made[key] = -p[key]!;
  if (p.arms) made.arms = [p.arms[1], p.arms[0]];
  if (p.feet) made.feet = [p.feet[1], p.feet[0]];
  if (p.hold) made.hold = [p.hold[1], p.hold[0]];
  if (p.grab) {
    const flip = (g: Grab | null): Grab | null => g && [-g[0], g[1], g[2]];
    made.grab = [flip(p.grab[1]), flip(p.grab[0])];
  }
  return made;
}
/** Үйлдэл: [секунд, байрлал] — хооронд нь зөөлөн шилжинэ; эхний мөчөөсөө өмнө, сүүлийнхээс хойш тэр чигээрээ */
export function play(t: number, keys: readonly (readonly [number, Pose])[]): Pose {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1][0] <= t) i++;
  if (t <= keys[0][0] || i === keys.length - 1) return keys[i][1];
  const k = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  return blend(keys[i][1], keys[i + 1][1], k * k * (3 - 2 * k));
}

/** Хоёр гараараа барьсан зүйл: (x, y) — гаруудын дунд. Наад гар нь урдуур нь дарж харагдана */
export function carry(look: Look, p: Pose, draw: (x: number, y: number) => void): Pose {
  const [a, b] = [grip(look, p, 0), grip(look, p, 1)];
  const both = () => draw((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  return { ...p, hold: (p.turn ?? 0) < -0.2 ? [fist, both] : [both, fist] };
}

/** Нэг эргэлт алхахад явах зай (k — зурах хэмжээ): алхааны үе = зай / энэ */
const stride = (look: Look, k: number, pace = 1) => {
  const { leg } = BUILDS[look.build];
  return ((leg[0] + leg[1]) * 0.62 * pace * k) / 0.6;
};

/** Жигд хурдаар алхах хүн; go — явсан зай, pace — алхмын урт */
export const walking = (look: Look, k: number, go: number, i = 0, pace = 1.25): Pose => ({ turn: 0.86, walk: go / stride(look, k, pace) + i * 0.37, pace, blink: blink(go / 20, i) });

/** Морьтон: жолоогоо барина. coat — морины зүс */
export function rider(c: Ctx, look: Look, coat: keyof typeof HORSES, gait: Gait, pose: Pose = {}) {
  const run = gait.kind === "canter";
  // Давхиж яваа хүн дөрөөн дээрээ өндийж, морьтойгоо хамт савлана
  const rock = Math.sin((gait.phase + 0.1) * Math.PI * 2);
  const p: Pose = {
    ride: true, turn: 0.86, bow: run ? 0.2 + rock * 0.05 : 0.02, nod: run ? -0.14 : 0,
    ...pose,
    arms: pose.arms ?? [[-0.05, -0.36, 0.6], [-0.05, -0.36, 0.6]],
  };
  const lift = run ? 2 + rock * 1.4 : Math.abs(rock) * 0.6;
  drawHorse(c, HORSES[coat], gait, (bit: Pt) => {
    c.save();
    c.translate(0, -lift);
    // Цулбуур, жолоо: амгайнаас гар хүртэл
    const [x, y] = grip(look, p, pose.hold?.[0] ? 1 : 0);
    line(c, "#a8262f", 0.9, [bit[0], bit[1] + lift], [mix(bit[0], x, 0.5), mix(bit[1], y, 0.5) + 5], [x, y]);
    drawPerson(c, look, p);
    c.restore();
  });
}

/** Давхих морьтны хүрээ (хэмжсэн): сүүлний үзүүрээс хошуу хүртэл */
const RIDER: Box = [-82, -136, 76, 8];
/** Сэлэм, туг, сүлд өргөсөн морьтных */
export const TALL: Box = [-82, -191, 76, 8];
type Gallop = {
  /** Барьсан зүйл, байрлал; q — давхилтын үе (0–2π): бүх хөдөлгөөн нь q-гээс л хамаарна (replay) */
  pose?: (c: Ctx, q: number) => Pose;
  /** Зэвсэг, туг нь энгийн хүрээнээс гардаг бол */
  box?: Box;
  puff?: string;
};
/** Давхиж яваа морьтон, туурайнаас нь бургих цас, тоос; id — морьтон бүрд өөр, go — явсан зай, i — хэдэн үеэр зөрөх */
export function gallop(c: Ctx, id: string, look: Look, coat: keyof typeof HORSES, x: number, y: number, k: number, go: number, i: number, { pose, box = RIDER, puff = "rgba(255,255,255,.75)" }: Gallop = {}) {
  const phase = go / (STRIDE.canter * k) + i * 0.37;
  c.fillStyle = puff;
  for (let j = 0; j < 6; j++) {
    const q = loop(phase + j / 6, 1);
    c.globalAlpha = 0.75 * (1 - q);
    dot(c, x - k * (34 + q * 44 + (j % 2) * 12), y - k * q * 15, k * (2.6 + q * 7.4));
  }
  c.globalAlpha = 1;
  replay(c, id, x, y, k, phase, box, (own, turn) => {
    own.fillStyle = "rgba(40,60,110,.2)";
    dot(own, 0, 1, 46, 5);
    rider(own, look, coat, { phase: turn, kind: "canter" }, pose?.(own, turn * TAU));
  });
}

/** Цаад гартаа туг, далбаа барьсан морьтны байрлал; draw — ишийг нь дагуулж зурна */
export const bearing = (q: number, draw: (x: number, y: number) => void): Pose => ({ arms: [[-0.05, -0.36, 0.6], [0.12 + Math.sin(q) * 0.03, 0.02, 0.62]], hold: [null, draw] });
