import { drawEagle, orbit, type HORSES } from "@/components/festive/scene/animals";
import { act, arrow, bout, duel, FIRED, foes, mounted, sabre, SIEGE, STEPPE, warBow, type Beat, type Field, type Kit } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { bearing, blend, blink, fist, gallop, idle, play, TALL } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, fade, glow, line, loop, mix, poly, pulse, rand, TAU, type Box, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { banner, cloud, ger, grass, rays } from "@/components/festive/scene/props";
import { GROUND, K, meadow, mountains, person, sky, stream, type Scene } from "@/components/festive/scene/scene";
import type { Arm } from "@/components/festive/scene/skeleton";

// Чингис хааны өдөр — эртний тулаан: сэлэмдэх морьтнууд, сумны бороо, бамбайтай дайсан, хэнгэрэг, сүлд тугтай морин цэргийн
// довтолгоо, гэр тэрэг, бүргэд, алтан нар.

const SHADE = STEPPE.shade;

// ---------- Харваачид ----------

const STAND_BY = [[0.12, 0, 0], [0.12, 0, 0]] as const;
const LOW = [[0.1, -0.3, 0.1, 1.2], [0.16, 0.1, 0]] as const;
const NOCK: Pose = { turn: 0.34, look: 0.4, nod: 0.16, arms: [null, [0.62, -0.42, 0.4]] };
const RAISE: Pose = { turn: 0.14, look: 0.66, nod: -0.12, arms: [null, [0.9, 0.36, 0.14]] };
const DRAWN: Pose = { ...RAISE, lean: -0.09, turn: 0.06, look: 0.74 };
/** Нумаа дээш хэдэн рад өргөж харвах */
const TILT = 0.36;
/** Нэг харвалт (SIEGE-д хоёр удаа), сумаа тавих мөч */
const [SHOT, LOOSE] = [SIEGE / 2, FIRED];
const DRAW: [number, Pose][] = [[0, NOCK], [0.4, RAISE], [1.05, DRAWN], [1.5, DRAWN], [2, RAISE], [2.7, NOCK], [SHOT, NOCK]];

/** Дээш харвах цэрэг: (x, y) — хөл нь; kneel — нэг өвдөг дээрээ */
function bowman(c: Ctx, look: Look, x: number, y: number, time: number, kneel = false) {
  const t = loop(time, SHOT);
  const d = t < LOOSE ? during(t, 0.4, 1.1) : 1 - during(t, LOOSE, LOOSE + 0.06);
  const nocked = t < LOOSE || t > 2.9;
  const tilt = TILT * (t < LOOSE + 0.5 ? during(t, 0.05, 0.5) : 1 - during(t, 1.8, 2.7));
  const p: Pose = { ...play(t, DRAW), feet: kneel ? LOW : STAND_BY, squat: kneel ? 0.42 : 0, blink: blink(time, x) && !(t > 0.8 && t < 1.5) };
  const [bx, by] = grip(look, p, 1);
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  // Нумтай хамт эргэсэн цэг: dx — сумны дагуу
  const along = (dx: number): Pt => [bx + dx * cos, by - dx * sin];
  const back = nocked ? 0 : pulse(t, LOOSE, 2.1, 0.14);
  const hand = nocked ? along(-13.4 - d * 27) : along(mix(-13, -46, back));
  p.grab = [[hand[0], hand[1], 7], null];
  p.touch = 1;
  p.hold = [fist, () => {
    c.save();
    c.translate(bx, by);
    c.rotate(-tilt);
    warBow(c, 0, 0, -11 - d * 27, 0, d);
    if (nocked) arrow(c, -11 - d * 27, 0);
    c.restore();
  }];
  person(c, look, x, y, K, p, SHADE);
  // Дөнгөж мултарсан сум: цаашаа сумны бороонд (volley) нийлнэ
  const q = (t - LOOSE) / 0.2;
  if (q > 0 && q < 1) {
    c.globalAlpha = 1 - q * q;
    at(c, x + (bx + q * 74 * cos) * K, y + (by - q * 74 * sin) * K, K, () => { c.rotate(-tilt); arrow(c, 0, 0); });
    c.globalAlpha = 1;
  }
}

/** Толгой дээгүүр нисэх сумнууд: зүүнээс баруун тийш нуман замаар */
function volley(c: Ctx, w: number, t: number) {
  const s = loop(t, SHOT) - LOOSE;
  const [from, to] = [w * 0.14, w * 0.9];
  for (let i = 0; i < 12; i++) {
    const q = (s - 0.08 - rand(i + 4) * 0.2) / 0.62;
    if (q <= 0 || q >= 1) continue;
    const [x0, x1, top] = [from + rand(i) * w * 0.16, to + (rand(i + 9) - 0.5) * w * 0.12, 62 + rand(i + 2) * 12];
    const y = 66 - Math.sin(q * Math.PI) * top * 0.86;
    const angle = Math.atan2(-Math.cos(q * Math.PI) * Math.PI * top * 0.86, x1 - x0);
    c.globalAlpha = Math.min(1, q * 8, (1 - q) * 8);
    at(c, mix(x0, x1, q), y, 0.42, () => { c.rotate(angle); arrow(c, 0, 0); });
  }
  c.globalAlpha = 1;
}

/** Дайсны дээр буух сумнууд: газар, бамбайд шигдэж, удалгүй арилна; s — эхнийх нь буухаас хойшх секунд */
const rain = (c: Ctx, s: number, field: Field) => {
  for (const wave of [s, s - SHOT]) {
    if (wave < -0.3 || wave > 2.9) continue;
    for (let i = 0; i < 9; i++) {
      const late = wave - rand(i + 3) * 0.28;
      const [x, y, turn] = [-40 + i * 7.6 + rand(i + 6) * 5, GROUND - 3 + rand(i + 1) * 13, 1 + rand(i) * 0.3];
      const air = Math.max(0, -late) * 320;
      if (air > 96) continue;
      const shake = late > 0 && late < 0.3 ? Math.sin(late * 70) * 0.05 * (1 - late / 0.3) : 0;
      c.globalAlpha = Math.min(1, (96 - air) / 30) * (1 - clamp((late - 2) / 0.6));
      c.save();
      c.translate(x - Math.cos(turn) * air, y - Math.sin(turn) * air);
      c.rotate(turn + shake);
      c.scale(0.66, 0.66);
      arrow(c, -47, 0);
      c.restore();
      if (late > 0 && late < 0.5) {
        c.fillStyle = field.dirt[i % 3];
        for (const dx of [-1, 0, 1]) dot(c, x + dx * late * 14, y - late * (0.5 - late) * 60 - 1, 1);
      }
    }
  }
  c.globalAlpha = 1;
};

// ---------- Бамбайтай дайсан ----------

function shield(c: Ctx, x: number, y: number, turn = 0, stuck = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = "#1c1d22";
  dot(c, 1.6, 0, 11.6, 18.4);
  c.fillStyle = fade(c, -10, -16, 8, 16, "#6b5138", "#3c2a1c");
  dot(c, 0, 0, 11, 17.8);
  c.strokeStyle = "#8a8f9b";
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, 0, 10.2, 17, 0, 0, TAU);
  c.stroke();
  c.fillStyle = "#aab0bd";
  dot(c, 1, 0, 3.6, 4.6);
  for (let i = 0; i < 6; i++) dot(c, Math.cos(i * 1.05) * 7.2, Math.sin(i * 1.05) * 12.4, 0.9);
  for (let i = 0; i < stuck; i++) at(c, [3, -3, 1][i], [-9, 2, 9][i], 0.62, () => { c.rotate(-0.4 + i * 0.16); line(c, "#e8c98a", 1.6, [0, 0], [34, 0]); c.fillStyle = "#c22a34"; poly(c, [[36, 0], [27, -3.4], [24, 0], [27, 3.4]]); });
  c.restore();
}
const spear = (c: Ctx, x: number, y: number, angle: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  line(c, "#6f4a2c", 2.4, [-34, 0], [58, 0]);
  c.fillStyle = "#c9d0dc";
  poly(c, [[57, -3], [74, 0], [57, 3]]);
  c.restore();
};
const FEET = [[0.05, -0.2, 0], [0.05, 0.2, 0]] as const;
const WARD: Pose = { turn: 0.84, squat: 0.08, bow: 0.12, arms: [[0, -0.16, 0.62], [0.06, -0.34, 0.5]], feet: FEET };
const THRUST: Pose = { ...WARD, bow: 0.24, twist: -0.12, arms: [[0, -0.14, 0.56], [0.06, -0.12, 0.86]], shout: true };
const COVER: Pose = { ...WARD, squat: 0.2, bow: 0.16, nod: 0.2, arms: [[0.02, 0.6, 0.56], [0.06, -0.4, 0.3]] };
const bearer = (c: Ctx, p: Pose, angle: number, turn = 0, stuck = 0): Pose => ({ ...p, hold: [(x, y) => shield(c, x + 3, y, turn, stuck), (x, y) => spear(c, x, y, angle)] });
/** Бамбай, жадтай хоёр: сум ирэхийг хараад бамбайгаа өргөнө */
const shields: Kit = {
  fight: (c, look, x, y, t, i, field) => {
    const jab = pulse(t, 0.1 + i * 0.5, 0.9 + i * 0.5, 0.24);
    const up = during(t, 1.45, 1.75);
    at(c, x, y, K, () => person(c, look, 0, 0, 1, bearer(c, { ...blend(blend(WARD, THRUST, jab), COVER, up), blink: blink(t, i) }, mix(-0.06 - i * 0.05, -0.5, up), up * -0.9, t > 1.84 ? 3 : 0), field.shade), true);
  },
  run: (c, look, pose) => bearer(c, { ...pose, arms: WARD.arms }, -0.16),
  set: (c) => bearer(c, WARD, -0.08),
  drop: (c) => { shield(c, 0, -8, 1.2, 3); },
};

// ---------- Жанжин, хэнгэрэгчин, гэр тэрэг ----------

const seat = (arm: Arm, more: Pose = {}): Pose => ({ bow: 0.04, ...more, arms: [arm, [-0.05, -0.36, 0.56]] });
const REST_SWORD = seat([0.12, -0.3, 0.6]);
const HIGH = seat([0.28, 0.88, -0.04], { bow: 0, shout: true });
const POINT = seat([0, 0.14, 0.94], { bow: 0.14, shout: true });
const ORDERS: Beat[] = [[0, REST_SWORD, -1.1], [0.55, HIGH, -0.45], [1.05, HIGH, -0.58, 0, 0.04], [1.32, POINT, -0.06, 2, 0.02], [3, POINT, 0, 2], [3.6, HIGH, -0.2, 0, 0.3], [4.6, HIGH, -0.32, 0, 0.38], [5.02, POINT, -0.06, 2, 0], [6.3, POINT, 0, 2], [7, REST_SWORD, -1.1], [SIEGE, REST_SWORD, -1.1]];

/** Цагаан сүлдний өмнө сэлмээрээ дохих жанжин. w ≈ 84 */
function general(c: Ctx, time: number) {
  const t = loop(time, SIEGE);
  for (const [i, x, h] of [[0, -33, 70], [1, -20, 80], [2, 34, 74]] as const) banner(c, x, GROUND - 5, h, time + i, "#f6f1e6", "#cfc4ae");
  const m = act(t, ORDERS);
  mounted(c, CAST.general, "grey", 0, GROUND + 3, 0.6, 1, { ...m, pose: { ...m.pose, blink: blink(time, 8) }, from: act(t - 0.07, ORDERS).blade }, time, 0, STEPPE);
}

/** Дайны хэнгэрэг: хоёр цохиуроор ээлжлэн. w ≈ 50 */
function drummer(c: Ctx, t: number) {
  const beat = loop(t * 2.2, 2);
  const [x, y] = [12, GROUND + 2];
  const hit = (i: number) => clamp(1 - loop(beat - i, 2) * 3.2);
  const arm = (i: number): Arm => { const up = Math.sin(clamp(loop(beat - i - 0.3, 2) / 1.7) * Math.PI); return [0.06, mix(-0.12, 0.62, up), mix(0.66, 0.34, up)]; };
  const mallet = (hx: number, hy: number, angle: number) => { line(c, "#8a5a34", 2.4, [hx, hy], [hx + Math.cos(angle - 0.3) * 17, hy + Math.sin(angle - 0.3) * 17]); c.fillStyle = "#e6d3b4"; dot(c, hx + Math.cos(angle - 0.3) * 18, hy + Math.sin(angle - 0.3) * 18, 4); };
  person(c, CAST.warrior, -13, GROUND, K, { ...idle(t, 9), turn: 0.72, nod: 0.14 + hit(0) * 0.1, arms: [arm(0), arm(1)], hold: [mallet, mallet], shout: loop(t, 4) > 3 }, SHADE);
  c.fillStyle = SHADE;
  dot(c, x, y, 19, 3.6);
  for (const s of [-1, 1]) line(c, "#6b4326", 2.6, [x + s * 11, y - 22], [x + s * 15, y]);
  const wobble = Math.max(hit(0), hit(1));
  c.fillStyle = fade(c, x - 17, 0, x + 17, 0, "#8a2b28", "#c4473a", "#7a2422");
  c.beginPath();
  c.moveTo(x - 17, y - 36);
  c.bezierCurveTo(x - 18, y - 12, x - 8, y - 7, x, y - 7);
  c.bezierCurveTo(x + 8, y - 7, x + 18, y - 12, x + 17, y - 36);
  c.fill();
  c.strokeStyle = "#ffd34d";
  c.lineWidth = 1.1;
  c.beginPath();
  for (let i = 0; i <= 8; i++) c.lineTo(x - 15 + i * 3.75, y - 31 + (i % 2) * 9);
  c.stroke();
  c.fillStyle = "#6b4326";
  dot(c, x, y - 36, 17.6, 5.4);
  c.fillStyle = "#f1e0bd";
  dot(c, x, y - 36.6 + wobble * 0.5, 16, 4.5);
  for (const i of [0, 1]) {
    const q = clamp(loop(beat - i, 2) / 1.1);
    c.strokeStyle = `rgba(255,240,200,${0.7 * (1 - q)})`;
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(x, y - 38 - q * 12, 14 + q * 13, 4 + q * 4, 0, Math.PI * 1.05, Math.PI * 1.95);
    c.stroke();
  }
}

/** Тэргэн дээрх гэр — ордон, цэргийн хуаран. w ≈ 92 */
function gerCart(c: Ctx) {
  c.fillStyle = SHADE;
  dot(c, 0, GROUND, 48, 4);
  at(c, 0, GROUND - 1, 0.52, () => {
    ger(c, 0, -28, 138, false);
    c.fillStyle = fade(c, 0, -31, 0, -22, "#a8703f", "#6b4326");
    c.beginPath();
    c.roundRect(-84, -31, 172, 8, 2);
    c.fill();
    for (const x of [-56, 0, 56]) {
      c.strokeStyle = "#4a2f1a";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(x, -17, 16, 0, TAU);
      c.stroke();
      c.lineWidth = 2;
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const [dx, dy] = [Math.cos((i / 5) * Math.PI) * 16, Math.sin((i / 5) * Math.PI) * 16];
        c.moveTo(x + dx, -17 + dy);
        c.lineTo(x - dx, -17 - dy);
      }
      c.stroke();
      c.fillStyle = "#d9a441";
      dot(c, x, -17, 3.6);
    }
  });
}

// ---------- Довтлох морин цэрэг ----------

const HOST: [Look, keyof typeof HORSES, "white" | "black" | "lance" | "sabre"][] = [
  [CAST.warrior, "black", "sabre"],
  [CAST.warrior, "grey", "white"],
  [CAST.general, "bay", "lance"],
  [CAST.warrior, "dun", "black"],
  [CAST.warrior, "chestnut", "lance"],
  [CAST.warrior, "grey", "sabre"],
];
/** Урагш чиглүүлсэн жадтай морьтны хүрээ */
const LONG: Box = [-82, -145, 104, 8];
/** Довтлогчийн барьсан зүйл: сүлд, жад, сэлэм */
const charging = (c: Ctx, q: number, arms: (typeof HOST)[number][2]): Pose => {
  if (arms === "lance") return { arms: [[0, -0.24, 0.44], [-0.05, -0.36, 0.6]], bow: 0.3, shout: true, hold: [(x, y) => {
    line(c, "#7a4e2c", 2.6, [x - 30, y + 4], [x + 66, y - 9]);
    c.fillStyle = "#d5dbe6";
    poly(c, [[x + 65, y - 12], [x + 82, y - 11.2], [x + 66, y - 6]]);
    c.fillStyle = "#c22a34";
    poly(c, [[x + 60, y - 8], [x + 46, y - 1 + Math.sin(q * 2) * 2], [x + 50, y - 7]]);
  }, null] };
  if (arms === "sabre") return { arms: [[0.2, 0.86 + Math.sin(q) * 0.06, 0.2], [-0.05, -0.36, 0.6]], shout: true, hold: [(x, y) => sabre(c, x, y, -1.2 + Math.sin(q) * 0.24), null] };
  return bearing(q, (x, y) => {
    line(c, "#8a5a34", 2.6, [x - 2, y + 38], [x + 1, y - 4]);
    banner(c, x + 1, y - 2, 60, q / 2.2, ...(arms === "black" ? (["#3a3338", "#1f1b1e"] as const) : []));
  });
};

export const chinggisHaan: Scene = {
  pose: 0.86,
  sky: (c, w) => {
    sky(c, w, "#0d2a66", "#2f5fb0", "#f5b95a");
    const x = w * 0.5;
    glow(c, x, 72, 70, "rgba(255,226,130,.95)", "rgba(255,190,80,0)");
    c.fillStyle = "#ffe9a6";
    dot(c, x, 72, 15);
    cloud(c, w * 0.16, 28, 56, "#f7cf7a", "#d99c3a");
    cloud(c, w * 0.88, 22, 48, "#f7cf7a", "#d99c3a");
    // Бурхан Халдун
    mountains(c, w, "#3f5c94", 48, 150, "#e8d9b0", 93, 17);
    mountains(c, w, "#2f4a6e", 28, 100, undefined, 94, 5);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(63,92,148,.85)", 36, 150, "rgba(245,215,150,.8)", 94, 17);
    meadow(c, w, "#8a7a3c", "#d6b356", "#a5833a");
    for (let i = 0, x = 5; x < w; i++, x += 14 + rand(i) * 18) grass(c, x, 107 + rand(i + 2) * 9, 7, i % 2 ? "#b08a34" : "#8f7a2e");
  },
  // Манайхан зүүн, дайсан баруун талд
  acts: [
    { w: 92, rank: 6, still: gerCart },
    { w: 84, rank: 4, live: general },
    { w: 100, rank: 7, live: duel(CAST.general, "dun", CAST.raider, "bay", 0.55, STEPPE, 4) },
    { w: 50, rank: 8, live: drummer },
    {
      w: 62,
      rank: 2,
      live: (c, t) => {
        bowman(c, CAST.warrior, -14, GROUND - 1, t);
        bowman(c, CAST.warrior, 10, GROUND + 4, t, true);
      },
    },
    { w: 100, rank: 1, live: duel(CAST.warrior, "grey", CAST.raider, "black", 0.55, STEPPE) },
    { w: 66, rank: 5, live: bout(CAST.warrior, CAST.raider, STEPPE) },
    { w: 56, rank: 3, live: foes(CAST.raider, shields, STEPPE, rain) },
  ],
  back: (c, w, t, { card }) => {
    if (card) rays(c, w * 0.5, 72, 110, 18, "255,214,110", t * 0.07);
    for (let i = 0; i < 1 + Math.floor(w / 700); i++) {
      const [x, y, right] = orbit(t, w * (0.35 + i * 0.4), 21, Math.min(150, w * 0.28), 6, 20 + i * 3, i * 0.4);
      at(c, x, y, 0.44, () => drawEagle(c, t + i), !right);
    }
  },
  mid: (c, w, t) => {
    const speed = 78;
    const riders = HOST.map(([look, coat, arms], i) => [
      i * 42 + (i % 2) * 8,
      (x: number) => gallop(c, `haan${i}`, look, coat, x, 95 + (i % 2) * 2, 0.42, t * speed, i, { pose: (own, q) => charging(own, q, arms), box: arms === "lance" ? LONG : TALL, puff: `rgba(${STEPPE.puff},.8)` }),
    ] as const);
    stream(w, t, speed, riders, 300, 60);
    volley(c, w, t);
  },
};
