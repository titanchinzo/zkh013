import { drawBall, drawKid, drawStars, type Pose as KidPose } from "@/components/snow/kids";
import { lunarYearEmoji } from "@/lib/festive";
import { drawDeer, drawDove, drawEagle, drawHorse, HORSES, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { at, clamp, dot, during, fade, glow, line, loop, mix, poly, pulse, rand, shape, star, type Ctx } from "@/components/festive/scene/pen";
import type { Look } from "@/components/festive/scene/people";
import { drawTreeLights, flag, ger, gift, hadag, handFlag, newYearTree, pine, pole, rays, smoke, snowman, steam, twinkle } from "@/components/festive/scene/props";
import { blink, GROUND, mountains, person, sky, snowfield, stars, stream, type Env, type Scene } from "@/components/festive/scene/scene";

// Цастай улирлын баярууд: Шинэ жил, Үндсэн хууль, Цагаан сар, Улс тунхагласан, Тусгаар тогтнол.

const SNOW_SHADE = "rgba(58,82,140,.26)";

// ================= Шинэ жил — цасаар шидэлцэх хүүхдүүд (тоглоомын урьдчилсан байдал), сүлд мод, Өвлийн өвгөн =================

const STILL: KidPose = { back: false, turn: 0, stride: 0, pace: 0, arm: 0, ball: 0, sit: 0, angel: 0, flap: 0, jump: 0, cheer: false, blink: false, splat: 0 };
/** Шидэх гар: a үеэс цэнэглээд b үед шиднэ */
const throwing = (t: number, a: number, b: number) =>
  t < a ? {} : t < b ? { arm: during(t, a, a + 0.3), ball: 4 + 3.5 * during(t, a, b) } : { arm: -0.8 * (1 - during(t, b, b + 0.35)) };
/** at үед оногдоод up үед босно */
const hitAt = (t: number, at: number, up: number) =>
  t < at || t > up + 0.3 ? {} : { sit: Math.min(during(t, at, at + 0.15), 1 - during(t, up, up + 0.25)), splat: clamp(1.5 - (t - at)) };

/** Хоёр хүүхэд ээлжлэн шидэлцэнэ; хэсэг бүр 8 секунд */
function duel(c: Ctx, time: number, gap: number, k: number, kids: [number, number]) {
  const t = loop(time, 8);
  const [xa, xb] = [-gap / 2, gap / 2];
  const kid = (side: 0 | 1, index: number, x: number, pose: Partial<KidPose>, i: number) =>
    at(c, x, GROUND - 2, k, () => {
      c.fillStyle = SNOW_SHADE;
      dot(c, 0, -1, 22, 6);
      const p = { ...STILL, turn: side ? -0.8 : 0.8, blink: blink(time, i), ...pose };
      drawKid(c, side, index, p);
      if (p.sit > 0.6) drawStars(c, time * 1000);
    });
  const laugh = pulse(t, 6.7, 8, 0.25);
  const joy = laugh > 0.3 ? { cheer: true, turn: 0, jump: Math.abs(Math.sin(time * 7)) * 9 * laugh } : {};
  kid(0, kids[0], xa, { ...throwing(t, 0.3, 1.3), ...hitAt(t, 4.9, 6.4), ...joy }, 0);
  kid(1, kids[1], xb, { ...hitAt(t, 1.95, 3.4), ...throwing(t, 3.6, 4.3), ...joy }, 1);
  const fly = (from: number, to: number, a: number, b: number) => {
    if (t < a || t > b) return;
    const q = (t - a) / (b - a);
    drawBall(c, mix(from, to, q), GROUND - 2 - k * (mix(74, 66, q) + Math.sin(q * Math.PI) * 46), 5.2 * k);
  };
  fly(xa + 12 * k, xb - 4 * k, 1.3, 1.95);
  fly(xb - 12 * k, xa + 4 * k, 4.3, 4.9);
  // Оногдох мөчийн цасны цацраг
  for (const [x, hit] of [[xb, 1.95], [xa, 4.9]]) {
    const q = (t - hit) / 0.55;
    if (q < 0 || q > 1) continue;
    c.fillStyle = `rgba(255,255,255,${1 - q})`;
    for (let i = 0; i < 11; i++) dot(c, x + Math.cos(i * 2.4) * q * 26 * (0.5 + rand(i)), GROUND - 2 - k * 66 + Math.sin(i * 2.4) * q * 20 + q * q * 12, 2.4 * (1 - q * 0.6));
  }
}

const TREE = { x: 0, y: GROUND - 2, h: 80 };

/** Өвлийн өвгөний чарга, хоёр буга */
function sleigh(c: Ctx, t: number) {
  for (const [x, nose] of [[34, false], [66, true]] as const) {
    line(c, "#c2343c", 1.2, [x - 42, -14], [x + 2, -23]);
    at(c, x, 0, 0.62, () => drawDeer(c, { phase: t * 8 + x, pace: 1 }, nose));
  }
  at(c, -22, -7, 0.52, () => person(c, CAST.frost, 6, 6, 1, { turn: 0.6, body: "seated", arms: [0.6, 1.9 + Math.sin(t * 6) * 0.25], smile: true }));
  c.fillStyle = "#8a5a34";
  dot(c, -40, -20, 10, 11);
  c.fillStyle = "#6b4326";
  dot(c, -40, -30.5, 4, 2.4);
  c.fillStyle = "#c22a34";
  shape(c, "M-50 -20 Q-50 -6 -40 -5 L-6 -5 Q4 -6 5 -19 Q-2 -16 -8 -12 L-34 -12 Q-42 -14 -44 -24 Q-50 -25 -50 -20 Z");
  c.strokeStyle = "#ffd34d";
  c.lineWidth = 1.8;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-48, 0.5);
  c.lineTo(4, 0.5);
  c.quadraticCurveTo(12, 0, 11, -8);
  c.moveTo(-36, 0);
  c.lineTo(-34, -5);
  c.moveTo(-8, 0);
  c.lineTo(-10, -5);
  c.stroke();
}

export const shineJil: Scene = {
  pose: 1.55,
  sky: (c, w) => {
    sky(c, w, "#131c4d", "#3f4590", "#d58ba0");
    stars(c, w, Math.round(w / 9));
    // Хавирган сар
    const x = w * 0.86;
    c.fillStyle = "rgba(255,244,205,.16)";
    dot(c, x, 22, 17);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, 60);
    c.arc(x + 4, 20, 7.6, 0, 7);
    c.clip("evenodd");
    c.fillStyle = "#fff3c4";
    dot(c, x, 22, 8.6);
    c.restore();
    mountains(c, w, "#6b78b8", 40, 90, "#e6ecff", 92, 3);
  },
  ground: (c, w, { card }) => {
    snowfield(c, w);
    for (let i = 0, x = 6; x < w; i++, x += 26 + rand(i) * 46) if (card || rand(i + 7) > 0.35) pine(c, x, 93 + rand(i + 3) * 2, 26 + rand(i + 1) * 22, i);
  },
  acts: [
    { w: 112, rank: 4, still: (c) => ger(c, 0, GROUND - 4, 92), live: (c, t) => smoke(c, 0, GROUND - 60, 62, t) },
    { w: 190, rank: 1, live: (c, t) => duel(c, t, 142, 0.6, [0, 1]) },
    {
      w: 104,
      rank: 2,
      still: (c) => {
        newYearTree(c, TREE);
        gift(c, -31, GROUND + 1, 14, "#e2404a", "#ffd34d");
        gift(c, 29, GROUND + 2, 17, "#3a86e0", "#ffffff");
        gift(c, 42, GROUND + 3, 10, "#38b27a", "#ff8fab");
      },
      live: (c, t) => drawTreeLights(c, TREE, t * 1000),
    },
    { w: 60, rank: 5, live: (c, t) => snowman(c, 0, GROUND, 58, Math.sin(t * 5) * 0.35 + 0.15) },
    {
      w: 112,
      rank: 3,
      live: (c, t) => {
        const staff = (x: number, y: number) => {
          line(c, "#c9a25e", 3, [x + 2, y + 36], [x + 2, y - 46]);
          c.fillStyle = "#eaf6ff";
          star(c, x + 2, y - 50, 8, t);
        };
        person(c, CAST.frost, -24, GROUND, 0.68, { turn: 0.25, arms: [1.05, 0.5 + Math.max(0, Math.sin(t * 1.4)) * 1.9], hold: [staff, null], smile: Math.sin(t * 1.4) > 0, blink: blink(t) }, SNOW_SHADE);
        person(c, CAST.snowMaiden, 25, GROUND + 1, 0.56, { turn: -0.25, arms: [0.5, 2.4 + Math.sin(t * 7) * 0.28], smile: true, jump: Math.abs(Math.sin(t * 3.5)) * 3 }, SNOW_SHADE);
      },
    },
    { w: 176, rank: 6, live: (c, t) => duel(c, t + 3.7, 128, 0.52, [2, 0]) },
  ],
  // Буган чарга хааяа тэнгэрээр өнгөрнө
  back: (c, w, t) => {
    const k = loop(t + 9, 17) / 9;
    if (k > 1) return;
    const x = mix(-90, w + 110, k);
    const y = 34 - Math.sin(k * Math.PI) * 9;
    c.fillStyle = "#ffe58a";
    for (let i = 0; i < 16; i++) twinkle(c, x - 48 - i * 7, y - 2 + Math.sin(i * 1.9 + t * 3) * 4, 3.4, (1 - i / 16) * (0.5 + 0.5 * Math.sin(t * 9 + i * 2)));
    at(c, x, y, 0.58, () => sleigh(c, t));
  },
};

// ================= Тусгаар тогтнолын өдөр — далбаатай морьтнууд цасан дундуур давхина, шонхор =================

const RIDERS: [Look, keyof typeof HORSES][] = [
  [CAST.boyWinter, "grey"],
  [CAST.manWinter, "bay"],
  [CAST.girlWinter, "dun"],
  [CAST.grandpaWinter, "black"],
  [CAST.kidWinter, "chestnut"],
  [CAST.womanWinter, "bay"],
];

/** Давхиж яваа морьтон; banner — баруун гартаа барьсан зүйл */
export function gallop(c: Ctx, look: Look, coat: keyof typeof HORSES, x: number, y: number, k: number, t: number, i: number, hold?: (x: number, y: number) => void, puff = "rgba(255,255,255,.75)") {
  const phase = t * 11 + i * 1.9;
  // Туурайнаас бургих цас, тоос
  c.fillStyle = puff;
  for (let j = 0; j < 5; j++) {
    const q = loop(t * 2.2 + j / 5 + i * 0.3, 1);
    c.globalAlpha = 0.8 * (1 - q);
    dot(c, x - k * (24 + q * 34), y - k * q * 12, k * (2 + q * 6));
  }
  c.globalAlpha = 1;
  at(c, x, y, k, () => {
    c.fillStyle = "rgba(40,60,110,.2)";
    dot(c, 0, 1, 30, 4.4);
    drawHorse(c, HORSES[coat], { phase, pace: 1 }, () =>
      at(c, -1, -41, 0.54, () => person(c, look, 0, 0, 1, { turn: 0.8, body: "ride", lean: 0.1, arms: [hold ? 0.5 : 0.8, hold ? 1.5 : 0.7], hold: [null, hold ?? null], smile: i % 2 === 0, blink: blink(t, i) }))
    );
  });
}

export const tusgaarTogtnol: Scene = {
  pose: 3.2,
  sky: (c, w) => {
    sky(c, w, "#16407f", "#4f8fd0", "#f7d7b0");
    glow(c, w * 0.2, 80, 60, "rgba(255,226,150,.85)", "rgba(255,226,150,0)");
    mountains(c, w, "#7fa3d2", 52, 120, "#ffffff", 94, 5);
    mountains(c, w, "#5e86bd", 34, 84, "#eef4ff", 95, 11);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(126,160,210,.75)", 34, 110, "rgba(255,255,255,.9)", 95, 5);
    snowfield(c, w);
  },
  acts: [
    // Овоо, хөх хадаг
    {
      w: 80,
      rank: 1,
      still: (c) => {
        c.fillStyle = SNOW_SHADE;
        dot(c, 3, GROUND - 5, 32, 5);
        for (let i = 0; i < 34; i++) {
          const row = Math.floor(Math.sqrt(i));
          const inRow = i - row * row;
          c.fillStyle = ["#8f97a8", "#a9b1c0", "#757d90", "#c3cad6"][(i * 7) % 4];
          dot(c, (inRow - row) * 4.9, GROUND - 38 + row * 6.6, 4.8, 3.9, i);
        }
        c.fillStyle = "#ffffff";
        for (const [x, y] of [[0, -41], [-8, -30], [9, -27], [-17, -18], [18, -16]]) dot(c, x, GROUND + y, 6, 2.2);
      },
      live: (c, t) => {
        line(c, "#8a5a34", 1.8, [0, GROUND - 38], [0, GROUND - 74]);
        c.lineCap = "round";
        for (const [y, long, color] of [[-73, 34, "#3f9df0"], [-66, 28, "#ffffff"], [-60, 30, "#3f9df0"], [-54, 22, "#ffd34d"]] as const) {
          c.strokeStyle = color;
          c.lineWidth = 3;
          c.beginPath();
          for (let i = 0; i <= 8; i++) c.lineTo((i / 8) * long, GROUND + y + Math.sin(t * 6 - i * 0.8 + y) * i * 0.42 + i * 0.4);
          c.stroke();
        }
      },
    },
  ],
  front: (c, w, t, { flag: image }) => {
    const items = RIDERS.map(([look, coat], i) => [
      i * 82 + (i % 2) * 14,
      (x: number) =>
        gallop(c, look, coat, x, GROUND + (i % 2 ? 6 : 0), i % 2 ? 0.8 : 0.72, t, i, i % 2 ? undefined : (hx, hy) => {
          line(c, "#e8c98a", 3.4, [hx, hy + 26], [hx, hy - 66]);
          flag(c, image, hx, hy - 66, 62, t + i, -1);
        }),
    ] as const);
    // Цаад эгнээ нь түрүүлж зурагдана
    stream(w, t, 46, [...items.filter((_, i) => i % 2 === 0), ...items.filter((_, i) => i % 2)], RIDERS.length * 82, 56);
  },
  back: (c, w, t) => {
    const [x, y, right] = orbit(t, w * 0.5, 22, w * 0.32, 6, 19);
    at(c, x, y, 0.5, () => drawEagle(c, t, "#8a94ab", "#4a5470", "#eef2fa"), !right);
  },
};

// ================= Үндсэн хуулийн өдөр — нээлттэй хууль, гэрэлтсэн соёмбо, жижиг далбаатай хүмүүс =================

let gold: HTMLCanvasElement | null = null;
/** Соёмбо: төрийн далбааны хэлбэр, алтан өнгөөр (улаан хэсгүүд нь нүх) */
function soyombo() {
  if (gold) return gold;
  gold = document.createElement("canvas");
  gold.width = 240;
  gold.height = 480;
  const c = gold.getContext("2d")!;
  c.translate(-80, -45);
  c.fillStyle = fade(c, 0, 60, 0, 510, "#fff0a8", "#ffc62e", "#f0a51e");
  const cut = (draw: () => void) => {
    c.globalCompositeOperation = "destination-out";
    draw();
    c.globalCompositeOperation = "source-over";
  };
  dot(c, 200, 205, 55);
  cut(() => dot(c, 200, 180, 60));
  dot(c, 200, 190, 40);
  dot(c, 200, 390, 50);
  cut(() => {
    dot(c, 200, 363.5, 10);
    dot(c, 200, 416.5, 10);
    shape(c, "M200 334a29.5 29.5 0 0 1 0 59 23.5 23.5 0 0 0 0 47v6a29.5 29.5 0 0 1 0-59 23.5 23.5 0 0 0 0-47z");
  });
  shape(c, "M204.2035 60c-4.97 2.255-6.827 6.321-7.227 10.371-.25 3.41 1.255 7.251 1.405 10.586 0 5.739-5.938 7.629-5.938 15.82 0 2.815 2.6 5.917 2.6 13.223-.45 3.835-2.59 4.7-5 5a5 5 0 0 1-5-5 5 5 0 0 1 1.385-3.44 5 5 0 0 1 .51-.5c1.14-1.15 2.705-1.595 2.695-4.63 0-1.56-1.01-2.98-1.975-5.742-.91-2.68-.25-7.16 1.915-9.805-3.5 1.35-5.657 4.705-6.757 7.715-1.16 3.7-.15 5.831-1.74 8.906-.97 1.99-2.125 2.815-3.22 4.475-1.295 1.81-2.815 6.043-2.815 8.008a25 25 0 0 0 50 0c0-1.965-1.5-6.198-2.795-8.008-1.095-1.66-2.27-2.485-3.24-4.475-1.57-3.075-.56-5.206-1.72-8.906-1.1-3.01-3.26-6.364-6.758-7.715 2.165 2.645 2.825 7.125 1.915 9.805-.97 2.76-1.99 4.18-1.99 5.742 0 3.035 1.555 3.48 2.695 4.63a5 5 0 0 1 .51.5 5 5 0 0 1 1.385 3.44 5 5 0 0 1-5 5c-2.765-.35-4.75-1.64-5-5 0-9.626 4.12-10.24 4.12-17.363 0-10.171-9.121-14.986-9.121-22.422 0-2.52.59-6.815 4.16-10.2275zM90 270h50v240H90zm170 0h50v240h-50zm-110 0h100l-50 30zm0 40h100v20H150zm0 140h100v20H150zm0 30h100l-50 30z");
  return gold;
}

/** Далбаагаа даллан баярлах хоёр хүн */
const cheering = (looks: [Look, Look], seed: number, sizes: [number, number] = [0.62, 0.54]) => (c: Ctx, t: number, { flag: image }: Env) =>
  looks.forEach((look, i) => {
    const n = seed + i;
    person(c, look, i ? 22 : -21, GROUND + i, sizes[i], {
      turn: i ? -0.25 : 0.25,
      arms: [2.45 + Math.sin(t * 4.5 + n * 1.7) * 0.24, 0.5],
      hold: [(x, y) => handFlag(c, image, x, y, t + n), null],
      jump: Math.max(0, Math.sin(t * 4.5 + n)) * 4,
      smile: true,
      blink: blink(t, n),
    }, SNOW_SHADE);
  });

export const undsenHuuli: Scene = {
  pose: 1.1,
  sky: (c, w) => {
    sky(c, w, "#0b1f5c", "#1f4aa8", "#f3c777");
    stars(c, w, Math.round(w / 14), 34);
    mountains(c, w, "#3d62ad", 36, 110, "#dfe9ff", 94, 8);
  },
  ground: snowfield,
  acts: [
    { w: 92, rank: 4, live: cheering([CAST.grandpaWinter, CAST.girlWinter], 3) },
    { w: 88, rank: 2, live: cheering([CAST.manWinter, CAST.boyWinter], 0) },
    {
      w: 128,
      rank: 1,
      still: (c) => {
        // Тавиур, цэнхэр хавтас, нээлттэй хуудаснууд
        c.fillStyle = SNOW_SHADE;
        dot(c, 0, GROUND, 40, 6);
        c.fillStyle = "#7a4a2e";
        shape(c, "M-13 76 L13 76 L20 101 L-20 101 Z");
        c.fillStyle = "#d9a441";
        c.fillRect(-17, 90, 34, 2.4);
        c.fillStyle = "#1e3a8a";
        shape(c, "M-48 62 Q-24 58 0 68 Q24 58 48 62 L52 80 Q26 74 0 84 Q-26 74 -52 80 Z");
        c.fillStyle = "#e8d9b0";
        shape(c, "M-45 60 Q-23 55 0 66 Q23 55 45 60 L48.4 76.6 Q24 71 0 81 Q-24 71 -48.4 76.6 Z");
        c.fillStyle = "#fffdf4";
        shape(c, "M-43 57.6 Q-22 53 0 64 Q22 53 43 57.6 L46.4 73.4 Q23 68.4 0 78 Q-23 68.4 -46.4 73.4 Z");
        c.fillStyle = "rgba(120,100,60,.22)";
        shape(c, "M0 64 Q-7 60.4 -12 58.8 L-13 73 Q-6 75 0 78 Q6 75 13 73 L12 58.8 Q7 60.4 0 64 Z");
        c.strokeStyle = "#a8925c";
        c.lineWidth = 0.9;
        c.beginPath();
        for (let i = 0; i < 4; i++)
          for (const side of [-1, 1]) {
            c.moveTo(side * 37, 61 + i * 3.1);
            c.quadraticCurveTo(side * 24, 58.6 + i * 3.1, side * 13, 62 + i * 3.2);
          }
        c.stroke();
        c.fillStyle = "#c22a34";
        poly(c, [[-1.6, 78], [1.6, 78], [2.4, 92], [0, 89], [-2.4, 92]]);
      },
      live: (c, t) => {
        const y = 32 + Math.sin(t * 1.6) * 1.8;
        rays(c, 0, y, 62, 14, "255,214,96", t * 0.16);
        glow(c, 0, y, 30, `rgba(255,224,120,${0.55 + Math.sin(t * 2.2) * 0.12})`, "rgba(255,210,90,0)");
        c.drawImage(soyombo(), -13, y - 26, 26, 52);
        c.fillStyle = "#fff6cf";
        for (let i = 0; i < 9; i++) {
          const q = loop(t / 3.4 + i / 9, 1);
          twinkle(c, Math.sin(i * 2.3) * (10 + q * 24), 62 - q * 52, 3, Math.sin(q * Math.PI));
        }
      },
    },
    { w: 88, rank: 3, live: cheering([CAST.womanWinter, CAST.kidWinter], 7) },
    { w: 92, rank: 5, live: cheering([CAST.kidWinter, CAST.boyWinter], 11, [0.54, 0.52]) },
    { w: 88, rank: 6, live: cheering([CAST.womanWinter, CAST.manWinter], 13) },
  ],
};

// ================= Улс тунхагласны баяр — Төрийн ордон, хүндэт харуул, мандаж буй далбаа, тагтаа =================

const POLE = 84;
export const ulsTunhaglasan: Scene = {
  pose: 7,
  sky: (c, w) => {
    sky(c, w, "#1557a8", "#5fa9e6", "#fbe3bf");
    glow(c, w * 0.82, 40, 46, "rgba(255,240,190,.8)", "rgba(255,240,190,0)");
    mountains(c, w, "#7fa9d8", 30, 130, "#ffffff", 92, 2);
  },
  ground: (c, w) => {
    // Талбайн чулуун хавтан
    c.fillStyle = fade(c, 0, 90, 0, 120, "#dfe6f2", "#aebbd2");
    c.fillRect(0, 91, w, 30);
    c.strokeStyle = "rgba(110,128,165,.4)";
    c.lineWidth = 0.8;
    c.beginPath();
    for (const y of [96, 104, 113]) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    for (let x = -60; x < w + 60; x += 26) {
      c.moveTo(w / 2 + (x - w / 2) * 0.86, 91);
      c.lineTo(w / 2 + (x - w / 2) * 1.12, 121);
    }
    c.stroke();
    c.fillStyle = "#ffffff";
    c.fillRect(0, 90, w, 1.6);
  },
  acts: [
    { w: 88, rank: 3, live: cheering([CAST.womanWinter, CAST.boyWinter], 2) },
    {
      w: 236,
      rank: 1,
      still: (c) => {
        // Төрийн ордон: баганат урт байшин, шилэн хаалт, голдоо Чингис хааны хөшөө
        c.fillStyle = "#c9d3e4";
        c.fillRect(-112, 50, 224, 42);
        c.fillStyle = "#eef2f9";
        c.fillRect(-112, 46, 224, 6);
        c.fillStyle = "#9db4d6";
        c.fillRect(-106, 55, 212, 30);
        c.fillStyle = "#f7f9fd";
        for (let x = -108; x <= 104; x += 10.6) c.fillRect(x, 52, 3.6, 36);
        c.fillStyle = "#dfe6f2";
        c.fillRect(-116, 86, 232, 6);
        c.fillStyle = "#7fb0e0";
        shape(c, "M-34 47 L-28 38 L28 38 L34 47 Z");
        c.fillStyle = "#b9d6f2";
        c.fillRect(-30, 47, 60, 39);
        c.fillStyle = "#e9edf5";
        for (const x of [-30, -16, 12, 26]) c.fillRect(x, 45, 4, 41);
        c.fillStyle = "#6d6157";
        dot(c, 0, 68, 6, 5);
        dot(c, 0, 61, 3.4);
        c.fillRect(-8, 72, 16, 14);
        pole(c, 0, GROUND + 1, POLE, 2.2);
        c.fillStyle = "#c3ccdb";
        c.fillRect(-9, GROUND - 1, 18, 4);
      },
      live: (c, t, { flag: image }) => {
        // Далбаа мандаад намирна
        const k = loop(t, 22);
        const up = during(k, 0.6, 6);
        c.globalAlpha = Math.min(during(k, 0, 0.6), 1 - during(k, 21.2, 22));
        flag(c, image, 1.2, mix(GROUND - 30, GROUND - POLE + 2, up), 48, t);
        c.globalAlpha = 1;
        // Хүндэт харуул: далбаа мандахад ёслоно
        const salute = pulse(k, 0.4, 8.5, 0.5);
        [-86, -58, 58, 86].forEach((x, i) => {
          const side = x < 0 ? 1 : -1;
          const rifle = (hx: number, hy: number) => {
            line(c, "#4a3428", 3, [hx, hy + 18], [hx, hy - 22]);
            line(c, "#c9d2e0", 1.8, [hx, hy - 22], [hx, hy - 44]);
          };
          person(c, CAST.guard, x, GROUND + 5, 0.6, {
            turn: 0.35 * side,
            arms: side === 1 ? [0.55, mix(0.5, 1.15, salute)] : [mix(0.5, 1.15, salute), 0.55],
            hold: side === 1 ? [null, rifle] : [rifle, null],
            blink: blink(t, i),
          });
        });
      },
    },
    { w: 88, rank: 2, live: cheering([CAST.manWinter, CAST.girlWinter], 5) },
    { w: 92, rank: 4, live: cheering([CAST.grandpaWinter, CAST.kidWinter], 9) },
    { w: 88, rank: 5, live: cheering([CAST.womanWinter, CAST.manWinter], 12) },
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 4 + Math.floor(w / 400); i++) {
      const x = loop(t * (20 + i * 3) + i * w * 0.29, w + 60) - 30;
      at(c, x, 22 + rand(i) * 20 + Math.sin(t * 1.3 + i * 2) * 5, 0.5 + rand(i + 5) * 0.16, () => drawDove(c, t + i * 0.23));
    }
  },
};

// ================= Цагаан сар — золгох ёс, хадаг, ул боов, уурагтай буузтай ширээ, мандах нар, жилийн амьтан =================

/** Золгох: ахмадын тохойн доогуур хоёр гараараа тулж, хадаг барина */
const golgoh = (elder: Look, young: Look, size = 0.62) => (c: Ctx, t: number) => {
  // Ойртоод мэхийж, буцаад зогсоно
  const k = pulse(loop(t, 6.4), 0.6, 5.2, 1);
  const bow = k * (0.1 + Math.sin(t * 2.6) * 0.03);
  person(c, elder, 19 + (1 - k) * 5, GROUND, size, { turn: -0.7, arms: [mix(0.5, 1.5, k), mix(0.45, 0.9, k)], lean: -bow, smile: k > 0.6, blink: blink(t) }, SNOW_SHADE);
  const hands: [number, number][] = [];
  person(c, young, -19 - (1 - k) * 5, GROUND + 1, size * 0.92, {
    turn: 0.75,
    arms: [mix(0.6, 0.95, k), mix(0.8, 1.38, k)],
    hold: [(x, y) => hands.push([x, y]), (x, y) => { hands.push([x, y]); if (hands.length === 2) hadag(c, [hands[0][0] + 10, hands[0][1] - 4], [hands[1][0] + 3, hands[1][1]], t); }],
    lean: bow * 1.3,
    smile: k > 0.6,
    blink: blink(t, 1),
  }, SNOW_SHADE);
};

function feast(c: Ctx) {
  // Улбар шар ширээ, хээ
  c.fillStyle = SNOW_SHADE;
  dot(c, 0, GROUND + 1, 48, 6);
  c.fillStyle = "#c9541f";
  c.fillRect(-42, 79, 5, 22);
  c.fillRect(37, 79, 5, 22);
  c.fillStyle = "#e8742c";
  c.beginPath();
  c.roundRect(-46, 74, 92, 14, 3);
  c.fill();
  c.strokeStyle = "#ffd34d";
  c.lineWidth = 1.2;
  c.beginPath();
  for (let x = -40; x < 38; x += 11) {
    c.moveTo(x, 84.6);
    c.lineTo(x, 78);
    c.lineTo(x + 7, 78);
    c.lineTo(x + 7, 82.6);
    c.lineTo(x + 3, 82.6);
  }
  c.stroke();
  // Ул боов: давхар бүр дээр нь идээ
  for (let i = 0; i < 5; i++) {
    const [y, half] = [71 - i * 6.6, 20 - i * 2];
    c.fillStyle = "#b36a2c";
    c.beginPath();
    c.roundRect(-22 - half, y - 3, half * 2, 6.6, 3.2);
    c.fill();
    c.fillStyle = "#d98c44";
    c.beginPath();
    c.roundRect(-22 - half, y - 3.4, half * 2, 5, 2.5);
    c.fill();
    c.fillStyle = "#f0b46c";
    for (let x = -half + 5; x <= half - 4; x += 6.4) dot(c, -22 + x, y - 1.2, 1.7, 0.9);
  }
  for (const [x, y, color] of [[-31, 41, "#ffffff"], [-24, 39, "#fff1cf"], [-17, 40, "#ffffff"], [-12, 42, "#ff9d5c"], [-27, 35, "#8fd3ff"], [-20, 34, "#ffffff"], [-22, 29.6, "#ff7f9f"]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x - 3.4, y - 2.6, 6.8, 5.6, 1.6);
    c.fill();
    c.strokeStyle = "rgba(120,80,40,.25)";
    c.lineWidth = 0.6;
    c.stroke();
  }
  // Буузтай таваг
  c.fillStyle = "#dfe8f5";
  dot(c, 23, 73, 19, 3.8);
  c.fillStyle = "#4a8fd6";
  c.fillRect(5, 72.6, 36, 1.2);
  for (const [x, y] of [[11, 69], [19, 69], [27, 69], [35, 69], [15, 63.6], [23, 63.6], [31, 63.6], [19.4, 58.6], [27, 58.6]]) {
    c.fillStyle = "#d9c9ae";
    dot(c, x, y + 0.7, 4.7, 3.7);
    c.fillStyle = "#fbf3e4";
    dot(c, x, y, 4.5, 3.6);
    c.strokeStyle = "#cbb591";
    c.lineWidth = 0.6;
    c.beginPath();
    for (const a of [-2.4, 0, 2.4]) {
      c.moveTo(x, y - 2.4);
      c.lineTo(x + a, y + 0.6);
    }
    c.stroke();
    c.fillStyle = "#c9a06a";
    dot(c, x, y - 2.5, 0.9);
  }
}

export const tsagaanSar: Scene = {
  pose: 2.6,
  sky: (c, w) => {
    sky(c, w, "#2f63b8", "#8fb8ea", "#ffd9a0");
    mountains(c, w, "#8fa9dc", 34, 120, "#fff6ea", 94, 4);
  },
  ground: (c, w) => snowfield(c, w),
  // Шинийн нэгний нар мандана
  back: (c, w, t, { card }) => {
    const x = w * (card ? 0.13 : 0.5);
    const y = card ? 60 : 72;
    rays(c, x, y, card ? 74 : 60, 16, "255,210,110", t * 0.1);
    c.fillStyle = fade(c, 0, y - 13, 0, y + 13, "#fff2b8", "#ffb347");
    dot(c, x, y, 13);
  },
  acts: [
    { w: 104, rank: 4, still: (c) => ger(c, 0, GROUND - 4, 90), live: (c, t) => smoke(c, 0, GROUND - 58, 60, t) },
    { w: 112, rank: 1, live: golgoh(CAST.grandpaWinter, CAST.boyWinter) },
    { w: 108, rank: 2, still: feast, live: (c, t) => steam(c, 23, 55, 26, t) },
    {
      w: 54,
      rank: 3,
      live: (c, t, { year }) => {
        const k = loop(t, 3.2);
        const up = k < 1.6 ? Math.abs(Math.sin((k / 0.8) * Math.PI)) * 13 : 0;
        c.fillStyle = SNOW_SHADE;
        dot(c, 0, GROUND + 1, 17 - up * 0.4, 3.6);
        c.save();
        c.translate(0, GROUND - up);
        c.rotate(k < 1.6 ? Math.sin((k / 0.8) * Math.PI) * 0.12 : 0);
        c.fillStyle = "#000";
        c.font = '36px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        c.fillText(lunarYearEmoji(year), 0, -3);
        c.restore();
      },
    },
    { w: 112, rank: 5, live: golgoh({ ...CAST.womanWinter }, CAST.kidWinter, 0.6) },
    {
      w: 86,
      rank: 6,
      live: (c, t) => {
        const box = (x: number, y: number) => gift(c, x + 7, y + 8, 19, "#e2404a", "#ffd34d");
        person(c, CAST.girlWinter, -17, GROUND, 0.54, { turn: 0.3, arms: [1, 0.8], hold: [null, box], smile: true, jump: Math.abs(Math.sin(t * 4)) * 5 }, SNOW_SHADE);
        person(c, CAST.kidWinter, 21, GROUND + 1, 0.52, { turn: -0.3, arms: [2.5 + Math.sin(t * 6) * 0.2, 2.5 - Math.sin(t * 6) * 0.2], smile: true, jump: Math.abs(Math.sin(t * 4 + 1)) * 6 }, SNOW_SHADE);
      },
    },
  ],
};
