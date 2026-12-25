import { drawEagle, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { blend, blink, cheering, fist, hop, idle, mirror, play, toward, waving } from "@/components/festive/scene/moves";
import { at, clamp, curve, dot, during, fade, line, loop, mix, poly, pulse, rand, TAU, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { balloon, banner, blossom, cloud, flag, ger, grass, note, pole, tree, twinkle } from "@/components/festive/scene/props";
import { GROUND, HEIGHT, K, meadow, mountains, person, sky, stars, stream, type Scene } from "@/components/festive/scene/scene";
import { gallop } from "@/components/festive/scene/winter";

// Зуны баярууд: Эх үрсийн баяр, Наадам, Залуучуудын өдөр.

const SHADE = "rgba(20,50,40,.24)";

/** Салхинд найгах өвс, цэцэг */
function flowers(c: Ctx, w: number, green = "#4d9a4a") {
  for (let i = 0, x = 4; x < w; i++, x += 15 + rand(i) * 18) {
    if (i % 3) grass(c, x, 108 + rand(i + 2) * 8, 6, green);
    else blossom(c, x, 107 + rand(i + 5) * 9, 2.2, ["#ffffff", "#ffd34d", "#ff9ec4", "#8fd3ff"][(i / 3) % 4 | 0], "#f2a03d");
  }
}

// ================= Эх үрсийн баяр — бөмбөлөг, цаасан шувуу, савангийн хөөс, дүүжин даажин, дээс, солонго =================

const BUNCH = [[-10, -40, "#ff5d6c"], [6, -47, "#ffd23f"], [17, -36, "#4aa8f0"], [2, -30, "#7de38b"]] as const;

function bubble(c: Ctx, x: number, y: number, r: number, a: number) {
  c.globalAlpha = a;
  c.fillStyle = "rgba(255,255,255,.2)";
  dot(c, x, y, r);
  c.lineWidth = 0.7;
  c.strokeStyle = "rgba(255,255,255,.95)";
  c.stroke();
  c.strokeStyle = "rgba(255,150,220,.8)";
  c.beginPath();
  c.arc(x, y, r * 0.78, 0.4, 1.7);
  c.stroke();
  c.fillStyle = "#ffffff";
  dot(c, x - r * 0.36, y - r * 0.4, r * 0.2, r * 0.14, -0.6);
  c.globalAlpha = 1;
}

/** Цаасан шувуу: (x, y) — голд нь */
function kite(c: Ctx, x: number, y: number, t: number) {
  c.save();
  c.translate(x, y);
  c.rotate(0.5 + Math.sin(t * 1.7) * 0.16);
  for (const [points, color] of [[[[0, -13], [9.6, 0], [0, 0]], "#ff5d6c"], [[[0, -13], [-9.6, 0], [0, 0]], "#ffd23f"], [[[9.6, 0], [0, 15], [0, 0]], "#4aa8f0"], [[[-9.6, 0], [0, 15], [0, 0]], "#ff9d3c"]] as const) {
    c.fillStyle = color;
    poly(c, points);
  }
  for (let i = 1; i < 6; i++) {
    const [px, py] = [Math.sin(t * 5 - i) * 2.2, 15 + i * 4.8];
    c.fillStyle = ["#ff5d6c", "#4aa8f0", "#ffd23f"][i % 3];
    poly(c, [[px - 2.6, py - 1.4], [px + 2.6, py + 1.4], [px + 2.6, py - 1.4], [px - 2.6, py + 1.4]]);
  }
  c.restore();
}

/** Дүүжин даажин: доор буусан нь газраас түлхэж, нөгөө нь дээр гарна */
function seesaw(c: Ctx, t: number) {
  const s = Math.sin(t * 2.1);
  const tilt = Math.sign(s) * Math.abs(s) ** 0.8 * 0.3;
  const [px, py] = [0, 84];
  const end = (d: number, up = 0): Pt => [px + Math.cos(tilt) * d + Math.sin(tilt) * up, py + Math.sin(tilt) * d - Math.cos(tilt) * up];
  line(c, "#2f86cf", 4.4, end(-48), end(48));
  line(c, "#8fd3ff", 1.2, end(-48, 1.2), end(48, 1.2));
  for (const [side, look, i] of [[-1, CAST.childGreen, 0], [1, CAST.childPink, 1]] as const) {
    const [x, y] = end(side * 40, 2.4);
    const [hx, hy] = end(side * 29, 12);
    line(c, "#e23b45", 1.8, end(side * 29), [hx, hy]);
    const high = side * tilt < 0 ? 1 : 0;
    const p: Pose = { turn: 0.86, seat: (GROUND + 1 - y) / K - 2, bow: 0.1 - side * tilt * 0.5, smile: high > 0 || i === 0, open: true, blink: blink(t, i), hold: [fist, fist], grab: [[Math.abs(x - hx) / K - 3, (hy - GROUND - 1) / K, 4], [Math.abs(x - hx) / K - 3, (hy - GROUND - 1) / K, -4]], feet: [[0.02, 0.2, 0, 0.2], [0.02, 0.26, 0, 0.2]] };
    person(c, look, x, GROUND + 1, K, side < 0 ? p : mirror(p), "rgba(0,0,0,0)");
    line(c, "#e23b45", 1.8, [hx, hy], end(side * 29, 7));
  }
}

/** Дээсээр үсрэгч охин: дээс нь хөлийнх нь доогуур, толгой дээгүүр эргэнэ */
function skipping(c: Ctx, t: number) {
  const seconds = 0.72;
  const y = GROUND + 1;
  const turn = (loop(t / seconds, 1) - 0.55) * TAU;
  const spin = Math.sin(turn) * 0.06;
  const p: Pose = { ...hop(t, seconds, 8), arms: [[0.5, -0.6 + spin, 0.3], [0.5, -0.6 + spin, 0.3]], hold: [fist, fist], smile: true, blink: blink(t, 5), tilt: Math.sin(t * 1.3) * 0.05 };
  const [a, b] = [grip(CAST.childPurple, p, 0), grip(CAST.childPurple, p, 1)];
  const rope = () => {
    const far = Math.cos(turn) > 0 ? Math.cos(turn) * 36 : Math.cos(turn) * 58;
    at(c, 0, y, K, () => {
      c.strokeStyle = "#e2404a";
      c.lineWidth = 1.5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(...a);
      c.bezierCurveTo(a[0] - 7, a[1] + far * 1.34, b[0] + 7, b[1] + far * 1.34, ...b);
      c.stroke();
    });
  };
  if (Math.sin(turn) < 0) rope();
  person(c, CAST.childPurple, 0, y, K, p, SHADE);
  if (Math.sin(turn) >= 0) rope();
}

export const ehUres: Scene = {
  pose: 2.5,
  sky: (c, w) => {
    sky(c, w, "#2f93ec", "#8fd3fb", "#e9fbff");
    // Солонго
    const [x, r] = [w * 0.5, Math.min(150, w * 0.42)];
    c.save();
    c.translate(x, 112);
    c.scale(1, 96 / r);
    ["#ff5d6c", "#ff9d3c", "#ffe14d", "#5fd37a", "#4aa8f0", "#a07cf0"].forEach((color, i) => {
      c.strokeStyle = color;
      c.globalAlpha = 0.85;
      c.lineWidth = r * 0.055;
      c.beginPath();
      c.arc(0, 0, r - i * r * 0.055, Math.PI, 0);
      c.stroke();
    });
    c.restore();
    cloud(c, x - r + 4, 88, 56, "#ffffff", "#d6ecfb");
    cloud(c, x + r - 4, 88, 56, "#ffffff", "#d6ecfb");
  },
  ground: (c, w) => {
    meadow(c, w, "#58b36a", "#9be070", "#54b45c");
    flowers(c, w);
  },
  acts: [
    // Цаасан шувуу хөөргөсөн хүү: утсаа татаж, сулруулна
    {
      w: 54,
      rank: 3,
      live: (c, t) => {
        const [kx, ky] = [16 + Math.sin(t * 0.9) * 7, 20 + Math.sin(t * 1.7) * 5];
        const pull = Math.sin(t * 1.7);
        const [x, y] = [-13, GROUND + 1];
        const p: Pose = { ...idle(t, 3), turn: 0.62, nod: -0.34, bow: -0.06 - pull * 0.03, arms: [[-0.08, -0.12 + pull * 0.12, 0.6], [-0.08, -0.34 - pull * 0.12, 0.5]], hold: [fist, fist], feet: [[0.05, -0.12, 0], [0.05, 0.12, 0]], smile: true };
        const [hx, hy] = grip(CAST.jockeyBlue, p, 0);
        c.strokeStyle = "rgba(255,255,255,.9)";
        c.lineWidth = 0.7;
        c.beginPath();
        c.moveTo(x + hx * K, y + hy * K);
        c.quadraticCurveTo(x + 14, y + hy * K - 6, kx, ky);
        c.stroke();
        kite(c, kx, ky, t);
        person(c, CAST.jockeyBlue, x, y, K, p, SHADE);
      },
    },
    // Бөмбөлөгтэй охин, дэвхцэх найзууд
    {
      w: 104,
      rank: 1,
      live: (c, t) => {
        const y = GROUND + 1;
        person(c, CAST.childGreen, -35, y, K, { ...idle(t, 1), ...hop(t, 1, 18), turn: 0.24, arms: cheering(t), open: true, smile: true }, SHADE);
        person(c, CAST.childYellow, 35, y, K, { ...idle(t, 2), ...hop(t + 0.42, 1.06, 16), turn: -0.24, arms: cheering(t, 2), open: true, smile: true }, SHADE);
        const bunch = (x: number, yy: number) => BUNCH.forEach(([dx, dy, color], i) => balloon(c, x + dx + Math.sin(t * 1.6 + i) * 2.4, yy + dy + Math.sin(t * 1.3 + i * 2) * 1.6, 9.4, color, x, yy));
        person(c, CAST.childPink, 0, y + 1, K, { ...idle(t, 0), ...hop(t + 0.2, 1.3, 6), arms: [waving(t, 1), [0.24, 0.62 + Math.sin(t * 1.6) * 0.04, 0.2]], hold: [null, bunch], open: true, smile: true }, SHADE);
      },
    },
    // Савангийн хөөс үлээх охин
    {
      w: 58,
      rank: 2,
      live: (c, t) => {
        const [x, y] = [-14, GROUND + 2];
        const blow = pulse(loop(t, 4.4), 0.7, 3.3, 0.4);
        const wand = (hx: number, hy: number) => {
          line(c, "#ff5d6c", 1.5, [hx - 1, hy + 2], [hx + 2.6, hy - 7]);
          c.strokeStyle = "#ff5d6c";
          c.lineWidth = 1.4;
          c.beginPath();
          c.ellipse(hx + 3.8, hy - 11, 1.8, 4, 0.2, 0, TAU);
          c.stroke();
        };
        const pot = (hx: number, hy: number) => { c.fillStyle = "#4aa8f0"; c.fillRect(hx - 2.4, hy - 6, 5.4, 8); c.fillStyle = "#dff2ff"; c.fillRect(hx - 2.4, hy - 7.4, 5.4, 1.8); };
        for (let i = 0; i < 9; i++) {
          const q = loop(t / 4.4 + i / 9, 1);
          bubble(c, x + 13 + q * 30 + Math.sin(q * 7 + i) * 4, y - 44 - q * 42 + Math.sin(i * 3) * 6 * q, 1.4 + rand(i) * 2.6 + q * 1.8, Math.sin(q * Math.PI) ** 0.6);
        }
        person(c, CAST.girl, x, y, K, { ...idle(t, 6), turn: 0.78, bow: blow * 0.08, nod: blow * 0.06, arms: [null, [-0.12, -0.46, 0.5]], grab: [[mix(9, 7.4, blow), mix(-42, -49, blow), 5], null], hold: [wand, pot], smile: blow < 0.3, shout: blow > 0.5 }, SHADE);
      },
    },
    {
      w: 108,
      rank: 4,
      still: (c) => {
        c.fillStyle = SHADE;
        dot(c, 0, GROUND + 1, 50, 4);
        c.fillStyle = "#e8743a";
        poly(c, [[-8, GROUND + 1], [8, GROUND + 1], [2, 84], [-2, 84]]);
      },
      live: seesaw,
    },
    { w: 46, rank: 5, live: skipping },
    { w: 84, rank: 6, still: (c) => tree(c, 0, GROUND - 1, 92, "#7fce62", "#58a648") },
  ],
  front: (c, w, t) => {
    for (let i = 0; i < Math.round(w / 110); i++) {
      const k = loop(t / 9 + rand(i), 1);
      bubble(c, rand(i + 3) * w + Math.sin(k * 9 + i) * 8, 112 - k * 118, 2 + rand(i + 6) * 2.6, Math.sin(k * Math.PI) * 0.8);
    }
  },
};

// ================= Наадам — бүргэдэн дэвэлттэй бөхчүүд, есөн хөлт цагаан туг, сурын харваа, уралдаанч хүүхдүүд =================

/** Сурын бай: эгнээтэй «сур», онох үед нисэж унана */
function targets(c: Ctx, k: number) {
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4 - row; i++) {
      const hit = row === 2 || (row === 1 && i === 1);
      const q = hit ? k : 0;
      c.save();
      c.translate((i - (3 - row) / 2) * 7.4 + q * (9 + i * 6), GROUND - 1 - row * 6 - Math.sin(Math.min(1, q) * Math.PI) * 20 + q * row * 6);
      c.rotate(q * (4 + i));
      c.fillStyle = row % 2 ? "#e8c98a" : "#d9a441";
      c.beginPath();
      c.roundRect(-3.5, -2.9, 7, 5.8, 1.3);
      c.fill();
      c.fillStyle = "#c22a34";
      c.fillRect(-3.5, -1, 7, 2);
      c.restore();
    }
}

/** Эвэр нум: (x, y) — бариул, (nx, ny) — хөвчний онь; d — татсан хэмжээ */
function warBow(c: Ctx, x: number, y: number, nx: number, ny: number, d: number) {
  const tips = [-1, 1].map((s): Pt => [x - 11 - d * 7, y + s * (43 - d * 4)]);
  c.strokeStyle = "#fff6e0";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(...tips[0]);
  c.lineTo(nx, ny);
  c.lineTo(...tips[1]);
  c.stroke();
  const half = (s: number): Pt[] => [[x, y], [x + 2.6, y + s * 10], [x + 1.6 - d * 2, y + s * 23], [x - 5 - d * 5, y + s * (34 - d * 2)], [x - 9 - d * 7, y + s * (39 - d * 3)], tips[s < 0 ? 0 : 1]];
  for (const [color, width] of [["#5b2c18", 3.4], ["#a8562c", 2]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.beginPath();
    curve(c, half(-1));
    curve(c, half(1));
    c.stroke();
  }
  line(c, "#ffd34d", 3.6, [x + 0.6, y - 4], [x + 0.6, y + 4]);
}
const arrow = (c: Ctx, x: number, y: number, long = 47) => {
  line(c, "#e8c98a", 1.2, [x, y], [x + long, y]);
  c.fillStyle = "#c22a34";
  poly(c, [[x, y - 0.4], [x + 7, y - 0.4], [x + 4, y - 2.4], [x - 2, y - 2.4]]);
  poly(c, [[x, y + 0.4], [x + 7, y + 0.4], [x + 4, y + 2.4], [x - 2, y + 2.4]]);
  c.fillStyle = "#59636f";
  poly(c, [[x + long, y - 1.8], [x + long + 5, y], [x + long, y + 1.8]]);
};

// Харваачийн үйлдэл: сумаа оньлож, нумаа өргөөд, татаж, тавина
const NOCK: Pose = { turn: 0.3, look: 0.4, nod: 0.2, arms: [null, [0.62, -0.5, 0.36]], feet: [[0.12, 0, 0], [0.12, 0, 0]] };
const RAISE: Pose = { ...NOCK, turn: 0.1, look: 0.72, nod: 0, arms: [null, [0.96, 0.03, 0.14]] };
const DRAWN: Pose = { ...RAISE, lean: -0.05, turn: 0.02, look: 0.8 };
const ARCHER: [number, Pose][] = [[0.7, NOCK], [1.5, RAISE], [1.8, RAISE], [2.7, DRAWN], [4, DRAWN], [4.8, RAISE], [5.6, NOCK]];
function archer(c: Ctx, time: number) {
  const t = loop(time, 6.4);
  const [x, y, look] = [-7, GROUND + 1, CAST.man];
  const d = t < 3.4 ? during(t, 1.7, 2.8) : 1 - during(t, 3.4, 3.46);
  const nocked = t < 3.4;
  const p: Pose = { ...play(t, ARCHER), blink: blink(time) && !(t > 2.4 && t < 3.6) };
  const [bx, by] = grip(look, p, 1);
  // Хөвчний онь: баруун гар нь эрүү хүртлээ татна; тавьсны дараа гар нь ардаа сарвайна
  const nock: Pt = [bx - 11 - d * 27, by - d * 0.6];
  const back = nocked ? 0 : pulse(t, 3.4, 4.4, 0.16);
  const to: Pt = nocked ? [nock[0] - 2.4, nock[1] + 0.6] : [mix(bx - 13, bx - 47, back), mix(by, by - 1, back)];
  p.grab = [[to[0], to[1], 7], null];
  p.touch = 1;
  p.hold = [fist, () => {
    warBow(c, bx, by, nock[0], nock[1], d);
    if (nocked && t > 0.5) arrow(c, nock[0], nock[1]);
  }];
  person(c, look, x, y, K, p, SHADE);
  // Ниссэн сум
  const q = (t - 3.4) / 0.42;
  if (q > 0 && q < 1) {
    c.globalAlpha = 1 - q * q;
    at(c, x + bx * K + q * 86, y + by * K - Math.sin(q * 1.6) * 7, K, () => arrow(c, 0, 0));
    c.globalAlpha = 1;
  }
}

// Бүргэдэн дэвэлт: далавчаа дэлгэн өргөж, өвдгөө нугалан гишгэж, эргэнэ
const RISE: Pose = { turn: -0.45, look: 0.1, lean: 0.09, squat: 0.02, arms: [[0.9, 0.34, 0.04, 0.4], [0.9, 0.24, 0.04, 0.4]], feet: [[0.1, 0.1, 0.24, 0.5], [0.13, 0, 0]] };
const SINK: Pose = { turn: 0, lean: 0, squat: 0.13, bow: 0.06, arms: [[0.92, -0.18, 0.16, 0.2], [0.92, -0.18, 0.16, 0.2]], feet: [[0.17, 0.04, 0], [0.17, 0, 0]] };
const DANCE: [number, Pose][] = [[0, SINK], [0.85, RISE], [1.1, RISE], [1.9, SINK], [2.75, mirror(RISE)], [3, mirror(RISE)], [3.8, SINK]];
const eagleDance = (c: Ctx, look: Look, x: number, t: number, i: number) => {
  const k = loop(t, 3.8);
  person(c, look, x + Math.sin((k / 3.8) * TAU) * 4, GROUND + 2, 0.72, { ...play(k, DANCE), open: "flat", smile: k > 1.6 && k < 3.2, blink: blink(t, i) }, SHADE);
};

const JOCKEYS: [Look, Parameters<typeof gallop>[2]][] = [
  [CAST.jockeyRed, "bay"],
  [CAST.jockeyBlue, "grey"],
  [CAST.jockeyGreen, "chestnut"],
  [CAST.jockeyRed, "black"],
  [CAST.jockeyBlue, "dun"],
];

export const naadam: Scene = {
  pose: 2.9,
  sky: (c, w) => {
    sky(c, w, "#1f7fe0", "#74c0f7", "#e6f7ff");
    cloud(c, w * 0.18, 26, 58, "#ffffff", "#d6ecfb");
    cloud(c, w * 0.86, 20, 44, "#ffffff", "#d6ecfb");
    mountains(c, w, "#7aa7c9", 38, 130, undefined, 92, 14);
    mountains(c, w, "#5f9a6e", 24, 100, undefined, 93, 3);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(74,130,96,.8)", 24, 130, undefined, 93, 3);
    meadow(c, w, "#5fa04e", "#a5d65f", "#58a64b");
    for (let i = 0; i < w / 150; i++) ger(c, 26 + i * 150 + rand(i) * 60, 90, 22 + rand(i + 4) * 7, false);
    flowers(c, w, "#4d9a3f");
  },
  acts: [
    { w: 60, rank: 2, live: archer },
    {
      w: 144,
      rank: 1,
      live: (c, t) => {
        // Есөн хөлт цагаан туг
        for (let i = 0; i < 9; i++) banner(c, (i - 4) * 7.6, 94 + (i % 2) * 3, i === 4 ? 78 : 62 + (i % 2) * 3, t + i * 0.3);
        eagleDance(c, CAST.wrestlerRed, -38, t, 0);
        eagleDance(c, CAST.wrestlerBlue, 38, t + 1.2, 1);
      },
    },
    // Уухайлах шүүгчид: сур онох бүрд гараа өргөнө
    {
      w: 78,
      rank: 3,
      still: (c) => {
        c.fillStyle = SHADE;
        dot(c, -24, GROUND + 1, 16, 2.6);
      },
      live: (c, t) => {
        const k = loop(t + 2.6, 6.4);
        const fall = clamp((k - 0.4) / 0.8) * (1 - during(k, 5.6, 6.1));
        const joy = pulse(k, 0.7, 4.2, 0.4);
        at(c, -24, 0, 1, () => targets(c, fall));
        for (const [look, x, i] of [[CAST.boy, 6, 1], [CAST.woman, 28, 2]] as const) {
          const turn = Math.sin(t * 4.4 + i) * 0.1;
          person(c, look, x, GROUND + i, K, { ...idle(t, i), turn: -0.34, arms: blend({ arms: [null, null] }, { arms: [[0.26 + turn, 0.88, 0.16], [0.26 - turn, 0.88, 0.16]] }, joy).arms, open: true, smile: joy > 0.3, shout: joy > 0.6 && Math.sin(t * 3) > 0 }, SHADE);
        }
      },
    },
    {
      w: 104,
      rank: 4,
      still: (c) => {
        ger(c, 8, 96, 84, false);
        pole(c, -44, GROUND + 1, 80, 1.6);
      },
      live: (c, t, { flag: image }) => flag(c, image, -43, GROUND - 78, 38, t),
    },
    // Морьдоо угтах ээж, охин
    {
      w: 58,
      rank: 5,
      live: (c, t) => {
        person(c, CAST.lady, -13, GROUND + 1, K, { ...idle(t, 8), turn: 0.2, arms: [[0.13, -0.8, 0.2], waving(t)], open: true, smile: true }, SHADE);
        person(c, CAST.girl, 14, GROUND + 2, K, { ...idle(t, 9), ...hop(t, 1.05, 11), turn: -0.1, arms: cheering(t, 1), open: true, smile: true }, SHADE);
      },
    },
  ],
  back: (c, w, t) => {
    const [x, y, right] = orbit(t, w * 0.5, 20, w * 0.3, 7, 21);
    at(c, x, y, 0.36, () => drawEagle(c, t), !right);
  },
  // Хурдан морьд араар нь өнгөрнө
  mid: (c, w, t) =>
    stream(w, t, 76, JOCKEYS.map(([look, coat], i) => [i * 50 + rand(i) * 14, (x) => gallop(c, look, coat, x, 93 + (i % 3) * 1.6, 0.36, t * 76, i, undefined, "rgba(214,190,140,.8)")] as const), Math.max(560, w * 0.9), 40),
};

// ================= Залуучуудын өдөр — шөнийн хот, гитарчин, бүжигчин, скейтборд, неон гэрэл =================

const NEON = ["#ff4fd8", "#38e1ff", "#ffe14d", "#7dff9b", "#a07cff"];
const NIGHT = "rgba(0,0,10,.42)";
type Tower = { x: number; w: number; h: number; top: number };
const towers = (w: number): Tower[] => {
  const list: Tower[] = [];
  for (let i = 0, x = -6; x < w; i++) {
    const wide = 20 + rand(i + 2) * 20;
    list.push({ x, w: wide, h: 26 + rand(i * 3 + 1) * 44, top: i % 5 });
    x += wide + 3 + rand(i) * 5;
  }
  return list;
};

/** Гитар: (0, 0) — нүхний төв, иш нь баруун дээш */
function guitar(c: Ctx) {
  line(c, "#4a2c1c", 3, [6, 0], [34, 0]);
  line(c, "#241814", 4.6, [33.6, 0], [39.6, 0]);
  c.fillStyle = "#e9edf5";
  for (const x of [35, 38]) for (const y of [-2.9, 2.9]) dot(c, x, y, 0.7);
  c.fillStyle = fade(c, 0, -10, 0, 10, "#ff8a5c", "#d8433a", "#8f1f2c");
  c.beginPath();
  curve(c, [[8.4, 0], [6.4, -6.4], [1, -7.6], [-4, -6.6], [-9, -9.4], [-16, -8.4], [-19, 0], [-16, 8.4], [-9, 9.4], [-4, 6.6], [1, 7.6], [6.4, 6.4], [8.4, 0]]);
  c.fill();
  c.fillStyle = "#2a1016";
  dot(c, 0, 0, 3.1);
  line(c, "#2a1016", 1.8, [-11, -3.4], [-11, 3.4]);
  for (const y of [-1, 0, 1]) line(c, "rgba(255,255,255,.75)", 0.35, [-11, y], [36, y]);
}

/** Гитарчин: баруун гараараа цохиж, зүүнээрээ хөвчөө дарна; хөлөөрөө цохилтоо тоолно */
function guitarist(c: Ctx, x: number, t: number) {
  const beat = t * 6.3;
  const [gx, gy, turn] = [-1, -57, -0.36 + Math.sin(beat / 2) * 0.03];
  const neck = (d: number, up: number): Pt => [gx + Math.cos(turn) * d + Math.sin(turn) * up, gy + Math.sin(turn) * d - Math.cos(turn) * up];
  const fret = 25 - (Math.floor(t / 1.0) % 3) * 4;
  const strum = Math.sin(beat * 2);
  const tap = Math.max(0, Math.sin(beat));
  const p: Pose = {
    turn: 0.12, look: Math.sin(t * 0.8) * 0.2, nod: 0.1 + tap * 0.1, lean: Math.sin(beat / 2) * 0.05, sway: Math.sin(beat / 2) * 0.03, squat: tap * 0.02,
    feet: [[0.08, 0, 0], [0.12, 0.1, tap * 0.05, -tap * 0.35]],
    grab: [[...neck(-3 + strum, strum * 3.4 + 1), 13], [...neck(fret, -1.4), 11]],
    hold: [() => { c.save(); c.translate(gx, gy); c.rotate(turn); guitar(c); c.restore(); }, fist],
    smile: Math.sin(t * 1.5) > -0.2, blink: blink(t),
  };
  person(c, CAST.youthOrange, x, GROUND + 1, K, p, NIGHT);
}

// Бүжиг: цохилт бүрд нэг байрлал
const POP: Pose = { turn: 0.35, sway: 0.06, lean: -0.1, squat: 0.08, tilt: 0.1, arms: [[0.42, 0.78, 0.1], [0.6, -0.34, 0.24]], feet: [[0.12, -0.04, 0], [0.18, 0.06, 0.05, 0.6]] };
const DROP: Pose = { turn: 0, squat: 0.16, bow: 0.12, arms: [[-0.05, -0.2, 0.5, 0.4], [-0.05, -0.2, 0.5, 0.4]], feet: [[0.14, 0, 0], [0.14, 0, 0]] };
const STAR: Pose = { turn: 0.1, squat: 0.02, bow: -0.08, nod: -0.12, arms: [[0.7, 0.62, 0.1], [0.7, 0.62, 0.1]], feet: [[0.2, 0, 0.02, 0.4], [0.2, 0, 0]] };
const GROOVE: [number, Pose][] = [[0, POP], [0.18, POP], [0.5, DROP], [0.62, DROP], [1, mirror(POP)], [1.18, mirror(POP)], [1.5, DROP], [1.62, DROP], [2, STAR], [2.5, STAR], [3, { ...STAR, turn: 0.9, arms: POP.arms }], [3.5, { ...DROP, turn: -0.4 }], [4, POP]];

/** Гараа сунгаж өөрсдийгөө авах хоёр найз */
function selfie(c: Ctx, t: number) {
  const y = GROUND + 1;
  const flash = pulse(loop(t, 4), 2, 2.35, 0.08);
  const phone = (x: number, yy: number) => {
    c.save();
    c.translate(x, yy);
    c.rotate(0.12);
    c.fillStyle = "#10141f";
    c.beginPath();
    c.roundRect(-3.2, -10, 6.6, 12.6, 1.4);
    c.fill();
    c.fillStyle = "#8fe9ff";
    c.fillRect(-2.4, -8.8, 5, 9.4);
    c.restore();
  };
  person(c, CAST.lady, -11, y, K, { ...idle(t, 1), turn: 0.3, look: 0.18, tilt: 0.12, lean: 0.07, arms: [[0.34, 0.24, 0.3, 0.4], null], grab: [null, toward(-11, y, K, 3, y - 44, -4)], open: true, smile: true }, NIGHT);
  person(c, CAST.youthBlue, 11, y, K, { ...idle(t, 2), turn: 0.24, look: 0.16, tilt: -0.08, lean: -0.05, arms: [null, [0.6, 0.36 + Math.sin(t * 1.2) * 0.02, 0.5]], hold: [null, phone], smile: true }, NIGHT);
  if (flash > 0) {
    c.fillStyle = `rgba(255,255,255,${flash})`;
    twinkle(c, 31, 33, 14, flash);
  }
}

/** Бөмбөг дэвсэх хүү: гар нь бөмбөгөө дагаж доошилно */
function dribble(c: Ctx, t: number) {
  const q = loop(t / 0.62, 1);
  // Гараас газар, газраас гар хүртэл
  const fall = q < 0.5 ? (q * 2) ** 1.7 : (2 - q * 2) ** 1.7;
  const y = GROUND + 1;
  const ball = mix(y - 27, y - 4.4, fall);
  const hand = Math.min(ball - 4, y - 25);
  person(c, CAST.childGreen, -7, y, K, { ...idle(t, 4), turn: 0.7, bow: 0.2, squat: 0.1, nod: -0.1, feet: [[0.08, -0.16, 0], [0.08, 0.16, 0]], arms: [null, [0.2, -0.5, 0.3]], grab: [toward(-7, y, K, 9, hand, 7), null], open: "flat", smile: true }, NIGHT);
  c.fillStyle = NIGHT;
  dot(c, 11, y + 1, 5 - (1 - fall) * 1.6, 1.4);
  c.save();
  c.translate(11, ball);
  c.rotate(t * 3);
  c.fillStyle = fade(c, 0, -4.4, 0, 4.4, "#ffa257", "#d8641c");
  dot(c, 0, 0, 4.4);
  c.strokeStyle = "#7a3510";
  c.lineWidth = 0.6;
  c.beginPath();
  c.arc(0, 0, 4.4, 0, TAU);
  c.moveTo(-4.4, 0);
  c.quadraticCurveTo(0, 1.6, 4.4, 0);
  c.moveTo(0, -4.4);
  c.quadraticCurveTo(-1.6, 0, 0, 4.4);
  c.stroke();
  c.restore();
}

// Скейтборд (баруун тийш): тонгойж хүчээ аваад, банзтайгаа үсэрч, бөхийн бууна
const GLIDE: Pose = { turn: 0.3, look: 0.5, squat: 0.09, bow: 0.1, arms: [[0.62, -0.5, 0.1], [0.62, -0.34, 0.2]], feet: [[0.16, 0, 0], [0.16, 0, 0]] };
const LOAD: Pose = { ...GLIDE, squat: 0.27, bow: 0.5, nod: -0.3, arms: [[0.4, -0.7, 0], [0.5, -0.6, 0.2]] };
const FLY: Pose = { ...GLIDE, squat: 0.12, bow: 0.16, arms: [[0.8, 0.3, 0.1], [0.8, 0.2, 0.1]], feet: [[0.16, 0, 0.01], [0.16, 0, 0.09]] };
const TRICK: [number, Pose][] = [[1.1, GLIDE], [1.7, LOAD], [1.82, LOAD], [2.05, FLY], [2.35, FLY], [2.6, LOAD], [3.1, GLIDE]];
function skater(c: Ctx, w: number, time: number) {
  const speed = 56;
  const lap = (w + 120) / speed;
  const k = loop(time, lap * 2);
  const right = k < lap;
  const x = right ? -60 + k * speed : w + 60 - (k - lap) * speed;
  const t = loop(time, 3.6);
  const air = clamp((t - 1.86) / 0.66);
  const up = 4 * air * (1 - air) * 20;
  const y = HEIGHT - 6;
  c.fillStyle = NIGHT;
  dot(c, x, y + 1, 20 - up * 0.3, 2.4);
  const p: Pose = { ...play(t, TRICK), smile: t > 1.8 && t < 3.2, blink: blink(time, 3) };
  c.save();
  c.translate(x, y - up);
  c.scale(right ? 1 : -1, 1);
  c.save();
  c.rotate(-Math.sin(air * TAU) * (air < 0.5 ? 0.24 : 0.09));
  line(c, "#ffe14d", 1.9, [-17, -6.6], [-13, -4.6], [13, -4.6], [17, -6.6]);
  c.fillStyle = "#ff4fd8";
  for (const wx of [-10, 10]) dot(c, wx, -1.9, 2);
  c.restore();
  person(c, CAST.youthBlue, 0, -5.4, K, p, "rgba(0,0,0,0)");
  c.restore();
}

export const zaluuchuud: Scene = {
  pose: 2.1,
  sky: (c, w) => {
    sky(c, w, "#160b3d", "#4a1f8a", "#d04a9e");
    stars(c, w, Math.round(w / 10), 46);
  },
  ground: (c, w, { card }) => {
    c.globalAlpha = card ? 1 : 0.92;
    for (const { x, w: wide, h, top } of towers(w)) {
      c.fillStyle = fade(c, 0, 94 - h, 0, 94, "#3a2470", "#251650");
      if (top === 0) {
        // «Цэнхэр тэнгэр» цамхаг мэт далбаан хэлбэртэй
        c.beginPath();
        c.moveTo(x, 94);
        c.lineTo(x, 88 - h);
        c.quadraticCurveTo(x + wide, 96 - h, x + wide, 94);
        c.fill();
      } else c.fillRect(x, 94 - h, wide, h);
      if (top === 1) line(c, "#4a2f8a", 1.4, [x + wide / 2, 94 - h], [x + wide / 2, 82 - h]);
    }
    c.globalAlpha = 1;
    c.fillStyle = fade(c, 0, 92, 0, 120, "#3a3068", "#1b1638");
    c.fillRect(0, 92, w, 29);
    c.fillStyle = "#ff4fd8";
    c.fillRect(0, 91.2, w, 1.2);
    c.fillStyle = "rgba(56,225,255,.75)";
    for (let x = 6; x < w; x += 30) c.fillRect(x, 108, 16, 1.2);
  },
  acts: [
    // Гитарчин, бүжигчин, өсгөгч
    {
      w: 116,
      rank: 1,
      still: (c) => {
        for (const x of [-51, 48]) {
          c.fillStyle = "#0f0b22";
          c.beginPath();
          c.roundRect(x - 8, 70, 18, 32, 2.4);
          c.fill();
        }
      },
      live: (c, t) => {
        const beat = Math.abs(Math.sin(t * 6.3));
        for (const x of [-50, 49])
          for (const [y, r] of [[77, 3.4], [90, 5.8]]) {
            c.fillStyle = "#38305f";
            dot(c, x, y, r + beat * 0.6);
            c.fillStyle = "#38e1ff";
            dot(c, x, y, r * 0.4 + beat * 0.5);
          }
        guitarist(c, -23, t);
        const k = loop(t, 4);
        person(c, CAST.youthPurple, 21, GROUND + 2, K, { ...play(k, GROOVE), open: true, smile: true, blink: blink(t, 2) }, NIGHT);
        for (let i = 0; i < 5; i++) {
          const q = loop(t / 3 + i / 5, 1);
          c.globalAlpha = Math.sin(q * Math.PI);
          note(c, (i - 2) * 15 + Math.sin(q * 6 + i) * 5, 40 - q * 34, 7.5, NEON[i], i % 2 === 0);
          c.globalAlpha = 1;
        }
      },
    },
    { w: 60, rank: 2, live: selfie },
    { w: 38, rank: 3, live: dribble },
  ],
  back: (c, w, t) => {
    // Прожекторын туяа
    for (let i = 0; i < Math.max(2, Math.round(w / 260)); i++) {
      const x = ((i + 0.5) / Math.max(2, Math.round(w / 260))) * w;
      c.save();
      c.translate(x, 96);
      c.rotate(Math.sin(t * 0.7 + i * 2) * 0.5);
      const beam = c.createLinearGradient(0, 0, 0, -120);
      const rgb = ["255,79,216", "56,225,255", "255,225,77"][i % 3];
      beam.addColorStop(0, `rgba(${rgb},.42)`);
      beam.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = beam;
      poly(c, [[-3, 0], [3, 0], [22, -120], [-22, -120]]);
      c.restore();
    }
  },
  mid: (c, w, t) => {
    // Цонхнууд асаж унтарна
    towers(w).forEach(({ x, w: wide, h, top }, i) => {
      if (top === 0) return;
      for (let row = 0; row < Math.floor((h - 8) / 7); row++)
        for (let col = 0; col < Math.floor((wide - 5) / 6); col++) {
          const n = i * 31 + row * 7 + col * 3;
          if (rand(n) < 0.42 || Math.sin(t * 0.35 + n) < -0.55) continue;
          c.fillStyle = rand(n + 1) > 0.75 ? "#8fe9ff" : "#ffd98a";
          c.globalAlpha = 0.8;
          c.fillRect(x + 3.4 + col * 6, 98 - h + row * 7, 3, 3.6);
        }
      c.globalAlpha = 1;
    });
  },
  front: skater,
};
