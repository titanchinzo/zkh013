import { drawButterfly, drawDog, drawDove, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { blend, blink, carry, cheering, fist, hop, idle, mirror, play, SALUTE, stride, toward, waving } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, fade, glow, heart, line, loop, mix, pulse, rand, shape, tone, type Ctx } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { blossom, bouquet, cloud, flag, ger, grass, handFlag, smoke, teddy, tree, tulip } from "@/components/festive/scene/props";
import { GROUND, HEIGHT, K, meadow, mountains, person, ridge, sky, stream, type Scene } from "@/components/festive/scene/scene";
import type { Arm, Foot } from "@/components/festive/scene/skeleton";

// Хаврын баярууд: Эмэгтэйчүүдийн баяр, Монгол цэргийн өдөр, Гэр бүлийн өдөр.

const SHADE = "rgba(30,40,70,.22)";

// ================= Эмэгтэйчүүдийн баяр — баглаа цэцгээ нуруундаа нууж ирсэн офицер, ээждээ цэцэг барьсан хүү, алтанзул =================

const TULIPS = [["#ff6f9f", "#e0447c"], ["#ffc93c", "#e8a21c"], ["#ff5a5a", "#d8323c"], ["#c9a0ff", "#9a6be6"], ["#ffffff", "#dbe2f3"], ["#ff9a5c", "#e8743a"]];

/** Дээшлэн уусах зүрхнүүд; k — хэр тод */
function hearts(c: Ctx, x: number, y: number, t: number, n = 4, k = 1) {
  for (let i = 0; i < n; i++) {
    const q = loop(t / 2.8 + i / n, 1);
    c.fillStyle = `rgba(255,77,121,${Math.sin(q * Math.PI) * k})`;
    heart(c, x + Math.sin(i * 2.2 + q * 3) * 8, y - q * 26, 1.9 + (i % 3) * 0.8);
  }
}

// Офицерын үйлдэл (баруун тийш харсан): нуруундаа нуусан баглаагаа гаргаж өгөөд, ёслоно
const HIDE: Pose = { turn: 0.8, arms: [[0.05, -0.56, -0.5, 0.5], null] };
const GIVE: Pose = { turn: 0.84, bow: 0.1, arms: [[-0.05, -0.28, 0.76], null] };
const PROUD: Pose = { turn: 0.8, arms: [null, null] };
const HONOR: Pose = { turn: 0.8, arms: [SALUTE, null] };
const GALLANT: [number, Pose][] = [[1.1, HIDE], [1.9, GIVE], [3.7, GIVE], [4.5, PROUD], [5, PROUD], [5.5, HONOR], [7, HONOR], [7.6, PROUD], [8.4, PROUD], [9.4, HIDE]];
// Бүсгүй: гайхан хацраа дарж, цэцгээ авч үнэрлээд, энгэртээ тэвэрнэ
const CALM: Pose = { turn: 0.76, arms: [[-0.2, -0.64, 0.3], [-0.2, -0.64, 0.3]] };
const GASP: Pose = { turn: 0.78, bow: -0.05, arms: [[-0.16, 0.1, 0.3], [-0.16, 0.1, 0.3]] };
const TAKE: Pose = { turn: 0.84, bow: 0.06, arms: [[-0.06, -0.3, 0.6], [-0.06, -0.3, 0.6]] };
const SMELL: Pose = { turn: 0.7, nod: 0.26, bow: 0.05, arms: [[-0.16, -0.24, 0.44], [-0.16, -0.24, 0.44]] };
const CLASP: Pose = { turn: 0.5, tilt: 0.1, arms: [[-0.22, -0.34, 0.36], [-0.22, -0.34, 0.36]] };
const CHARMED: [number, Pose][] = [[1.7, CALM], [2.05, GASP], [2.8, GASP], [3.4, TAKE], [3.8, TAKE], [4.5, SMELL], [5.9, SMELL], [6.5, CLASP], [8.6, CLASP], [9.4, CALM]];

const tipped = (c: Ctx, x: number, y: number, angle: number, s: number, alpha = 1) => {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(angle);
  bouquet(c, 0, -s * 0.5, s);
  c.restore();
};

function gallantry(c: Ctx, time: number) {
  const t = loop(time, 9.8);
  const [xa, xb, y] = [-21, 22, GROUND + 1];
  const given = t > 3.6;
  // Офицер
  const a: Pose = { ...play(t, GALLANT), blink: blink(time), smile: t > 1.9 && t < 5.2, open: "flat" };
  const tilt = mix(-0.5, 0.3, during(t, 1.1, 1.9));
  if (!given || t > 9.3) a.hold = [(x, yy) => tipped(c, x, yy, given ? -0.5 : tilt, 15, given ? during(t, 9.3, 9.75) : 1), null];
  person(c, CAST.officer, xa, y, K, a, SHADE);
  // Бүсгүй: гар нь баглаанд хүрч авна
  const [hx, hy] = grip(CAST.officer, GIVE, 0);
  const on = (z: number) => [(xb - xa) / K - hx, hy + (z > 0 ? 1 : 3), z] as const;
  const b = mirror({ ...play(t, CHARMED), grab: [on(5), on(-4)], touch: pulse(t, 3, 4.3, 0.5), blink: blink(time, 1) || (t > 4.6 && t < 5.7), smile: t > 2, open: t > 1.8 && t < 3 });
  person(c, CAST.lady, xb, y, K, given && t < 9.2 ? carry(CAST.lady, b, (x, yy) => tipped(c, x, yy, -0.16, 15, 1 - during(t, 8.7, 9.2))) : b, SHADE);
  hearts(c, 17, 30, time, 5, pulse(t, 3.9, 8.8, 0.6));
}

/** Цэцэг өргөх хүүхэд: ээж (багш) нь бөхийж хацраас нь илнэ */
export const offering = (child: Look, adult: Look, shift = 0) => (c: Ctx, time: number) => {
  const t = loop(time + shift, 7);
  const [xa, xb, y] = [-13, 14, GROUND + 2];
  const love = pulse(t, 1.2, 5.6, 0.9);
  const son: Pose = { ...idle(time, 3), turn: 0.82, nod: -0.24, arms: [[-0.1, mix(-0.34, -0.1, love), 0.62], [-0.1, mix(-0.34, -0.1, love), 0.62]], smile: true };
  person(c, child, xa, y, K, carry(child, son, (x, yy) => tipped(c, x, yy, 0.16, 11)), SHADE);
  const cheek = (z: number) => [(xb - xa) / K - 3.4, -52, z] as const;
  const mom: Pose = { ...idle(time, 4), ...blend({ turn: 0.78, bow: 0.04, nod: 0.24 }, { turn: 0.82, bow: 0.5, nod: 0.02 }, love), arms: [[0, -0.7, 0.4], [0, -0.7, 0.4]], grab: [cheek(6), cheek(-5)], touch: love, smile: true, open: "flat", blink: love > 0.8 || blink(time, 4) };
  person(c, adult, xb, y, K, mirror(mom), SHADE);
  hearts(c, 0, 40, time + 1, 3, love);
};
const HERO: Look = { ...CAST.toddler, main: "#4f8fd6", dark: "#3067a6" };

export const martiin8: Scene = {
  pose: 5,
  sky: (c, w) => {
    sky(c, w, "#f58fb6", "#ffc4d3", "#fff0cf");
    glow(c, w * 0.78, 34, 44, "rgba(255,248,214,.95)", "rgba(255,240,190,0)");
    cloud(c, w * 0.16, 24, 46, "#fff4f7", "#ffd7e2");
    cloud(c, w * 0.52, 16, 34, "#fff4f7", "#ffd7e2");
  },
  ground: (c, w) => {
    ridge(c, w, "#b79bd0", 84, 6, 96, 2);
    meadow(c, w, "#7cc08a", "#b2e08a", "#6dbb6a");
  },
  acts: [
    { w: 68, rank: 3, live: offering(CAST.jockeyBlue, CAST.mom) },
    { w: 90, rank: 1, live: gallantry },
    // Эмэгтэй алба хаагч: цэцгээ барьсан хэвээр ёслоно
    {
      w: 46,
      rank: 2,
      live: (c, t) => {
        const honor = pulse(loop(t + 2, 6), 0.4, 4.2, 0.45);
        const p = blend({ arms: [null, [-0.14, -0.42, 0.42]] }, { arms: [SALUTE, [-0.14, -0.42, 0.42]] }, honor);
        person(c, CAST.soldierWoman, 0, GROUND + 1, K, { ...idle(t, 4), ...p, turn: 0.16, open: "flat", smile: true, hold: [null, (x, y) => tipped(c, x, y, 0.2, 12)] }, SHADE);
      },
    },
    // Бэлгэнд авсан баавгайгаа тэвэрсэн охин
    {
      w: 44,
      rank: 4,
      live: (c, t) => {
        const swing = Math.sin(t * 1.9);
        const p: Pose = { ...idle(t, 6), turn: swing * 0.16, twist: swing * 0.14, tilt: swing * 0.1, arms: [[-0.16, -0.36, 0.42], [-0.16, -0.36, 0.42]], smile: true };
        person(c, CAST.girl, 0, GROUND + 2, K, carry(CAST.girl, p, (x, y) => teddy(c, x, y - 3, 31)), SHADE);
      },
    },
    // Эмээдээ баяр хүргэсэн охин: хөтлөлцөөд даллана
    {
      w: 62,
      rank: 5,
      live: (c, t) => {
        const y = GROUND + 1;
        const palm = [0.6, y - 26 + Math.sin(t * 1.8) * 0.8] as const;
        person(c, CAST.grandma, 15, y, K, { ...idle(t, 5), turn: -0.16, grab: [toward(15, y, K, ...palm), null], arms: [null, [-0.12, -0.4, 0.42]], hold: [fist, (x, yy) => tipped(c, x, yy, 0.1, 13)], smile: true }, SHADE);
        person(c, CAST.childPurple, -14, y + 1, K, { ...idle(t, 7), turn: 0.14, arms: [waving(t), null], grab: [null, toward(-14, y + 1, K, ...palm)], hold: [null, fist], open: true, smile: true }, SHADE);
        hearts(c, 3, 40, t + 2, 3);
      },
    },
    {
      w: 40,
      rank: 6,
      live: (c, t) => {
        const near = 0.5 + 0.5 * Math.sin(t * 0.9);
        const p: Pose = { ...idle(t, 6), turn: -0.24, nod: 0.24 * near, arms: [[-0.16, mix(-0.56, -0.44, near), 0.42], [-0.16, mix(-0.56, -0.44, near), 0.42]], smile: true, blink: near > 0.8 || blink(t, 6) };
        person(c, CAST.ladyMint, 0, GROUND + 1, K, carry(CAST.ladyMint, p, (x, y) => tipped(c, x, y, 0, 14)), SHADE);
      },
    },
  ],
  // Алтанзулын эгнээ давалгаалан дэлгэрнэ
  front: (c, w, t) => {
    for (let i = 0, x = 5; x < w; i++, x += 11 + rand(i) * 8) {
      const [color, dark] = TULIPS[(i * 5 + 2) % 6];
      const open = 0.62 + 0.38 * Math.sin(t * 0.9 - i * 0.55);
      tulip(c, x, HEIGHT + 2, 16 + rand(i + 4) * 8, color, dark, open, Math.sin(t * 1.7 + i) * 0.6);
    }
    for (let i = 0; i < 2 + Math.floor(w / 260); i++) {
      // Нэг нь толгой дээгүүр, нөгөө нь цэцэг дундуур
      const [x, y, right] = orbit(t, w * (0.18 + rand(i + 2) * 0.66), i % 2 ? 94 : 18, 34 + rand(i + 7) * 30, i % 2 ? 8 : 9, 9 + rand(i + 3) * 5, rand(i + 1));
      at(c, x, y, 0.46, () => drawButterfly(c, t + i, ["#ffb13c", "#6fb7ff", "#c78bff", "#ff7fae"][i % 4], "#fff3c4"), right);
    }
  },
};

// ================= Монгол цэргийн өдөр — ёслолын жагсаал, төрийн далбаа, хуягт машинууд, утаагаараа далбаа зурах онгоцууд =================

const TYRES = [-53, -27, 14, 40];
/** Найман дугуйт хуягт тээвэрлэгч: (0, 0) — дугуйнуудынх нь дундах газар, урт нь 150; go — явсан зай */
function carrier(c: Ctx, t: number, go: number) {
  c.fillStyle = "rgba(20,30,40,.3)";
  dot(c, -4, 1, 78, 4.6);
  c.save();
  c.translate(0, Math.sin(t * 17) * 0.22 + Math.sin(t * 5) * 0.3);
  // Хүмүүсийн цаанаас ёслох дарга: хагас бие нь онгорхой хаалганаас
  at(c, 32, -4, 0.4, () => person(c, CAST.soldierTan, 0, 0, 1, { turn: 0.7, arms: [[0.1, -0.7, 0.4], null], hold: [null, null], blink: blink(t, 3) }, "rgba(0,0,0,0)"));
  c.fillStyle = "#3c4529";
  c.fillRect(25, -42.4, 13, 3);
  // Цамхаг, их буу
  line(c, "#39402a", 2.6, [22, -46], [44, -48.6]);
  line(c, "#2b3120", 1.5, [44, -48.6], [66, -51]);
  c.fillStyle = fade(c, 0, -53, 0, -38, "#8a9560", "#5c6740");
  shape(c, "M-7 -39 L0 -50 Q2 -52.4 6 -52.4 L15 -52 Q19 -51.6 21 -48 L26 -39 Z");
  c.fillStyle = "#4a5534";
  shape(c, "M2 -52 L4 -55 L10 -55 L12 -52 Z");
  // Их бие: дээд тал нь дотогшоо налуу, доод тал нь сүүдэрт
  const hull = "M-72 -12 L-75 -24 L-70 -36 L-61 -40 L38 -40 L57 -33.4 L76 -24 L69 -13 L55 -9 L-70 -9 Z";
  c.fillStyle = fade(c, 0, -40, 0, -24, "#8f9a66", "#75814f");
  shape(c, hull);
  c.save();
  c.clip(new Path2D(hull));
  for (const [x, y, rx, ry, turn, color] of [[-54, -33, 15, 6, 0.3, "#55633a"], [-20, -30, 16, 5, -0.3, "#a89468"], [12, -36, 17, 5, 0.2, "#55633a"], [46, -29, 13, 5, 0.4, "#a89468"], [-66, -18, 13, 6, 0, "#a89468"], [-6, -18, 18, 5, 0.2, "#55633a"], [36, -17, 14, 6, -0.3, "#55633a"], [62, -20, 9, 4, 0, "#a89468"]] as const) {
    c.fillStyle = color;
    dot(c, x, y, rx, ry, turn);
  }
  c.fillStyle = "rgba(28,34,20,.42)";
  c.fillRect(-80, -23, 170, 16);
  c.restore();
  line(c, "rgba(235,240,205,.4)", 0.8, [-74, -24], [75, -24]);
  line(c, "rgba(30,36,20,.5)", 0.7, [-61, -39.6], [-66, -24.6]);
  // Хажуугийн хаалга, буудах нүх, шил, гэрэл
  c.strokeStyle = "rgba(30,36,20,.6)";
  c.lineWidth = 0.9;
  c.strokeRect(-14, -37, 14, 24);
  c.fillStyle = "#2f3622";
  for (const x of [-50, -35, -7, 14]) dot(c, x, -31, 1.7);
  shape(c, "M41 -37.4 L51 -34 L50 -30.4 L40 -33 Z", "#2b3a44");
  shape(c, "M42.4 -36 L46 -34.8 L45 -32.4 L41.8 -33.2 Z", "#7f9fb0");
  c.fillStyle = "#ffe9a8";
  dot(c, 67, -25.6, 1.6, 2);
  c.fillStyle = "#ffffff";
  c.font = "900 9px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText("013", -29, -27.4);
  c.restore();
  for (const x of TYRES) {
    c.fillStyle = "#262b1c";
    dot(c, x, -11.4, 12.4, 11.6);
    c.fillStyle = "#17191a";
    dot(c, x, -10, 10.2);
    c.fillStyle = "#2e3231";
    dot(c, x, -10, 8);
    c.fillStyle = "#717d50";
    dot(c, x, -10, 4.8);
    c.fillStyle = "#3c4529";
    for (let i = 0; i < 6; i++) {
      const a = go / 10.2 + (i / 6) * Math.PI * 2;
      dot(c, x + Math.cos(a) * 3.2, -10 + Math.sin(a) * 3.2, 0.75);
    }
  }
  // Яндангийн утаа
  for (let i = 0; i < 4; i++) {
    const q = loop(t * 1.1 + i / 4, 1);
    c.fillStyle = `rgba(120,125,130,${0.3 * (1 - q)})`;
    dot(c, -74 - q * 20, -35 - q * 7, 2 + q * 5);
  }
}

function jet(c: Ctx) {
  c.fillStyle = "#8b97ab";
  shape(c, "M-9 1 L-15 9 L-10 9 L4 2 Z");
  c.fillStyle = "#c3ccdb";
  shape(c, "M22 0 Q12 -4 -4 -3.4 L-15 -3 L-19 -11 L-23 -11 L-21 -1 L-22 2 L-6 3 Q12 3.4 22 0 Z");
  shape(c, "M4 0 L-10 13 L-15 13 L-8 0 Z", "#a7b2c6");
  c.fillStyle = "#4a8fd6";
  dot(c, 9, -2.2, 3.8, 1.5, 0.12);
}

// Ёслолын алхаа: бүгд нэг хөлөөр, секундэд хоёр алхам
const STEP = 31;
const parade = (look: Look, k: number, t: number, i: number): Pose => {
  const s = Math.cos(t * Math.PI * 2);
  // Урагш гарсан гар бүсний түвшинд нугарч, хойших нь шулуун
  const arm = (q: number): Arm => [mix(0.07, -0.18, q), mix(-0.9, -0.44, q), mix(-0.36, 0.44, q)];
  return { turn: 0.86, walk: t, pace: STEP / stride(look, k), march: true, arms: [arm(0.5 - s / 2), arm(0.5 + s / 2)], nod: -0.05, blink: blink(t, i) };
};

/** Аавынхаа мөрөн дээр суусан хүүхэд: (x, y) — аавын хөл */
function shoulders(c: Ctx, dad: Look, kid: Look, x: number, y: number, k: number, p: Pose, q: Pose) {
  const top = y - 81 * k;
  const seat = 22;
  person(c, kid, x, top + seat * k, k, { ...q, seat, feet: [[0.12, 0.1, 0], [0.12, 0.1, 0]] }, "rgba(0,0,0,0)");
  person(c, dad, x, y, k, p, SHADE);
  // Хүүхдийн хөл аавын цээжин дээгүүр унжина, аав нь шагайнаас нь барина
  at(c, x, top, k, () => {
    for (const s of [-1, 1]) {
      line(c, kid.legs ?? kid.dark, 6.6, [s * 4.6, 3], [s * 5.8, 9], [s * 6.2, 18]);
      line(c, tone(kid.legs ?? kid.dark, -0.2), 1, [s * 4, 6], [s * 4.4, 17]);
      c.fillStyle = kid.shoe ?? "#ffffff";
      dot(c, s * 6.6, 23.4, 3.2, 3.8);
      line(c, dad.skin, 4.4, [s * 8.4, 18.6], [s * 5, 19.4]);
    }
  });
}

export const tsergiinOdor: Scene = {
  pose: 5.4,
  sky: (c, w) => {
    sky(c, w, "#2a6fc4", "#86bdf0", "#fdeecb");
    cloud(c, w * 0.8, 30, 48, "#ffffff", "#dcebfb");
    mountains(c, w, "#6f94c4", 40, 120, "#f4f9ff", 92, 6);
    mountains(c, w, "#56805f", 22, 90, undefined, 93, 9);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(86,120,150,.7)", 26, 110, "rgba(255,255,255,.85)", 93, 9);
    // Жагсаалын талбай
    c.fillStyle = fade(c, 0, 90, 0, 120, "#9aa4b3", "#6b7585");
    c.fillRect(0, 88, w, 33);
    for (const [y, color] of [[86.4, "#da2031"], [87.4, "#1d6fc0"], [88.4, "#da2031"]] as const) {
      c.fillStyle = color;
      c.fillRect(0, y, w, 1.1);
    }
    c.fillStyle = "rgba(255,255,255,.8)";
    for (let x = 4; x < w; x += 30) c.fillRect(x, 103, 15, 1.2);
  },
  acts: [
    // Захаас баяр хүргэх хүмүүс
    {
      w: 74,
      rank: 1,
      live: (c, t, { flag: image }) => {
        const k = 0.44;
        person(c, CAST.grandpa, -26, 92, k, { ...idle(t, 3), arms: [blend({ arms: [null, null] }, { arms: [SALUTE, null] }, pulse(loop(t, 7), 0.6, 5, 0.5)).arms![0], null], smile: true, open: "flat" }, SHADE);
        shoulders(c, CAST.dad, HERO, -2, 92, k, { ...idle(t, 1), arms: [[0.02, 0.1, 0.34], [0.02, 0.1, 0.34]], smile: true }, { ...idle(t, 2), arms: [[0.4, 0.6 + Math.sin(t * 5) * 0.08, 0.2], waving(t, 2)], hold: [(x, y) => handFlag(c, image, x, y, t, 32), null], open: true, smile: true });
        person(c, CAST.childPink, 22, 93, k, { ...idle(t, 4), ...hop(t, 0.95, 12), arms: cheering(t, 1), open: true, smile: true }, SHADE);
      },
    },
    {
      w: 70,
      rank: 2,
      live: (c, t, { flag: image }) => {
        const k = 0.44;
        person(c, CAST.lady, -23, 92, k, { ...idle(t, 5), arms: [null, waving(t)], open: true, smile: true }, SHADE);
        person(c, CAST.boy, -1, 93, k, { ...idle(t, 6), ...hop(t + 0.4, 1.05, 11), arms: [[0.36, 0.72 + Math.sin(t * 6) * 0.06, 0.2], [0.3, 0.8, 0.1]], hold: [(x, y) => handFlag(c, image, x, y, t + 1, 34), null], open: true, smile: true }, SHADE);
        person(c, CAST.woman, 22, 92, k, { ...idle(t, 7), turn: -0.2, arms: [waving(t, 2), null], open: true, smile: true }, SHADE);
      },
    },
  ],
  back: (c, w, t, { card }) => {
    const k = loop(t + 1, 12) / 7;
    if (k > 1.5) return;
    const lead = mix(-60, w + 260, k);
    [[0, 17, "218,32,49"], [-26, 8, "29,111,192"], [-26, 27, "218,32,49"]].forEach(([dx, y, color]) => {
      const x = lead + (dx as number);
      const trail = c.createLinearGradient(x - 200, 0, x - 12, 0);
      trail.addColorStop(0, `rgba(${color},0)`);
      trail.addColorStop(1, `rgba(${color},${card ? 0.85 : 0.75})`);
      c.fillStyle = trail;
      c.beginPath();
      c.moveTo(x - 10, (y as number) - 0.8);
      c.quadraticCurveTo(x - 90, (y as number) - 3.4 + Math.sin(t * 2) * 1.2, x - 200, (y as number) - 5);
      c.lineTo(x - 200, (y as number) + 5);
      c.quadraticCurveTo(x - 90, (y as number) + 3.4 + Math.sin(t * 2 + 1) * 1.2, x - 10, (y as number) + 0.8);
      c.fill();
      at(c, x, y as number, 0.5, () => jet(c));
    });
  },
  front: (c, w, t, { flag: image }) => {
    // Хуягт машинууд цаад зурвасаар
    stream(w, t, 44, [0, 176].map((x) => [x, (px: number) => at(c, px, 100, 0.82, () => carrier(c, t + x, t * 54 + x))] as const), 460, 90);
    const items: [number, (x: number) => void][] = [];
    // Гурван эгнээ, дөрвөн баганаар
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 4; i++) {
        const [look, k] = [(i + row) % 3 ? CAST.soldier : CAST.soldierTan, 0.6 + row * 0.03];
        items.push([112 - i * 25 + row * 9, (x) => person(c, look, x, GROUND + 5 + row * 5, k, parade(look, k, t, i + row * 4), SHADE)]);
      }
    // Далбаа барьсан тэргүүн
    const pole = (hx: number, hy: number) => {
      line(c, "#e8c98a", 2.6, [hx - 3, hy + 30], [hx + 5, hy - 74]);
      c.fillStyle = "#ffcf4a";
      dot(c, hx + 5.2, hy - 76, 2.4);
      flag(c, image, hx + 5, hy - 73, 74, t, -1);
    };
    const lead: Pose = { ...parade(CAST.guard, 0.66, t, 9), arms: [[-0.14, -0.2, 0.44], [-0.1, -0.46, 0.46]], hold: [pole, null] };
    items.push([176, (x) => person(c, CAST.guard, x, GROUND + 11, 0.66, lead, SHADE)]);
    stream(w, t, STEP, items, 300, 62);
  },
};

// ================= Гэр бүлийн өдөр — хүүхдээ хоёр гараас нь өргөж дүүжлэх аав ээж, банхар, утаа нь зүрх болсон гэр, дүүжин савлуур =================

/** Нэг, хоёр, гурав — дээшээ! Аав ээж хоёр хүүхдийнхээ хоёр гараас барьж өргөнө */
function family(c: Ctx, time: number) {
  const t = loop(time, 4);
  const up = Math.sin(clamp((t - 1.6) / 1.3) * Math.PI) ** 0.9;
  const ready = t < 1.6 ? Math.abs(Math.sin((t / 1.6) * Math.PI * 2)) : 0;
  const y = GROUND + 2;
  // Өргөхөд хүүхдийн гар сунаж, гараасаа дүүжигнэнэ
  const lift = up * 12;
  const palm = y - mix(38, 43, up) - lift + ready * 2.4;
  const legs = (s: 1 | -1): Foot => [0.05, up * 0.42 + s * 0.02, up * 0.3, -up * 0.3];
  const kid: Pose = { blink: blink(time), nod: -0.12, squat: ready * 0.09, jump: lift / K, feet: [legs(-1), legs(1)], grab: [toward(0, y, K, -9, palm + 2.6), toward(0, y, K, 9, palm + 2.6)], hold: [fist, fist], smile: up > 0.05 || t > 2.6 };
  person(c, CAST.toddler, 0, y, K, kid, SHADE);
  const parent = (x: number, i: number): Pose => ({ ...idle(time, i), turn: x < 0 ? 0.3 : -0.3, look: x < 0 ? 0.3 : -0.3, nod: 0.2 - up * 0.24, squat: ready * 0.03, smile: up > 0.1 || t < 1, hold: x < 0 ? [null, fist] : [fist, null], grab: x < 0 ? [null, toward(x, y, K, -10.4, palm)] : [toward(x, y, K, 10.4, palm), null] });
  person(c, CAST.dad, -33, y, K, parent(-33, 1), SHADE);
  person(c, CAST.mom, 32, y, K, parent(32, 2), SHADE);
  c.fillStyle = `rgba(255,77,121,${0.5 + 0.5 * up})`;
  heart(c, 0, 17 - up * 4, 4 + up * 1.6);
}

/** Модны дүүжин савлуур дээрх охин: дүүжингийн үеэр нь хөлөө жийж, нугална */
function swinger(c: Ctx, t: number) {
  const ride = t * 2.7;
  const out = 0.5 + 0.5 * Math.sin(ride + 0.9);
  c.save();
  c.translate(27, 45);
  c.rotate(-Math.sin(ride) * 0.46);
  line(c, "#8a5a34", 1, [-2, 0], [-2.6, 40]);
  const seat = 16;
  const rope = (z: number) => [z > 0 ? 3.2 : 0.6, -seat - 15, z] as const;
  person(c, CAST.childPurple, -1, 40 + seat * K, K, {
    turn: 0.88, seat, bow: 0.06 - out * 0.3, nod: 0.05 + out * 0.12, smile: true, blink: blink(t, 3), grab: [rope(5), rope(-5)], hold: [fist, fist],
    feet: [[0, mix(0.2, 0.74, out), mix(0.06, 0.34, out), mix(0.5, -0.2, out)], [0, mix(0.24, 0.78, out), mix(0.05, 0.32, out), mix(0.5, -0.2, out)]],
  }, "rgba(0,0,0,0)");
  line(c, "#a8703f", 2.2, [-6, 41], [6, 41]);
  line(c, "#a8733f", 1, [2.4, 0], [2.4, 41]);
  c.restore();
}

export const gerBul: Scene = {
  pose: 2.3,
  sky: (c, w) => {
    sky(c, w, "#f0824a", "#ffb877", "#ffe9bd");
    glow(c, w * 0.7, 66, 50, "rgba(255,244,196,.95)", "rgba(255,226,150,0)");
    c.fillStyle = "#fff3c9";
    dot(c, w * 0.7, 66, 11);
    mountains(c, w, "#d98a63", 34, 120, undefined, 92, 12);
  },
  ground: (c, w) => {
    meadow(c, w, "#8aa04c", "#b9cf62", "#7fae4c");
    for (let i = 0, x = 4; x < w; i++, x += 17 + rand(i) * 20) {
      if (i % 3) grass(c, x, 108 + rand(i + 2) * 8, 6, "#5f9440");
      else blossom(c, x, 107 + rand(i + 5) * 9, 2.2, ["#ffffff", "#ffd34d", "#ff9ec4"][i % 9 / 3 | 0], "#e8743a");
    }
  },
  acts: [
    { w: 80, rank: 2, still: (c) => ger(c, 0, 95, 76, false), live: (c, t) => smoke(c, 0, 47, 70, t, "255,92,122", true) },
    { w: 100, rank: 1, live: family },
    {
      w: 36,
      rank: 3,
      live: (c, t) => {
        const up = Math.max(0, Math.sin(t * 5)) * (loop(t, 5) < 2.5 ? 5 : 0);
        c.fillStyle = "rgba(20,50,30,.24)";
        dot(c, 0, GROUND + 4, 17, 2.8);
        at(c, 0, GROUND + 4 - up, 0.92, () => drawDog(c, { phase: 0, kind: "stand" }, t), true);
      },
    },
    // Модны савлуур
    {
      w: 92,
      rank: 4,
      still: (c) => {
        tree(c, -8, GROUND - 1, 96, "#8fc25a", "#6b9d42");
        line(c, "#6b4a36", 4, [-8, 54], [12, 48], [34, 44]);
      },
      live: swinger,
    },
    // Хөтлөлцсөн өвөө, эмээ
    {
      w: 64,
      rank: 5,
      live: (c, t) => {
        const y = GROUND + 1;
        const palm = [0.5, y - 29 + Math.sin(t * 1.6) * 0.7] as const;
        const cane = (x: number, hy: number) => { line(c, "#6b3f22", 2, [x, hy], [x - 3, 1]); line(c, "#6b3f22", 2.6, [x - 4, hy - 0.6], [x + 3, hy]); };
        person(c, CAST.grandpa, -15, y, K, { ...idle(t, 7), turn: 0.2, look: 0.2 + Math.sin(t * 0.7) * 0.16, arms: [[0.14, -0.62, 0.34], null], hold: [cane, fist], grab: [null, toward(-15, y, K, ...palm)], smile: true }, SHADE);
        person(c, CAST.grandma, 15, y, K, { ...idle(t, 8), turn: -0.2, look: -0.2, grab: [toward(15, y, K, ...palm), null], hold: [fist, null], smile: true }, SHADE);
        c.fillStyle = "rgba(255,77,121,.85)";
        heart(c, 0, 25 + Math.sin(t * 2.6) * 1.4, 3.6);
      },
    },
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 2; i++) at(c, loop(t * 16 + i * 40, w + 80) - 40, 14 + i * 9 + Math.sin(t + i) * 3, 0.34, () => drawDove(c, t + i * 0.3, "#fff6ea", "#f3cfae"));
  },
};
