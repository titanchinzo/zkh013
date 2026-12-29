import { lunarYearEmoji } from "@/lib/festive";
import { drawDeer, drawDove, drawEagle, HORSES, orbit } from "@/components/festive/scene/animals";
import { barrage, battery, bout, DUEL, duel, foes, sabre, shooter, SNOW } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { bearing, blink, carry, cheering, gallop, idle, mirror, play, TALL, waving } from "@/components/festive/scene/moves";
import { at, dot, during, fade, glow, line, loop, mix, poly, pulse, rand, shape, star, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { drawTreeLights, flag, ger, gift, handFlag, newYearTree, pine, pole, rays, smoke, snowman, steam, twinkle } from "@/components/festive/scene/props";
import { GROUND, K, mountains, person, sky, snowfield, stars, stream, type Env, type Scene } from "@/components/festive/scene/scene";

// Цастай улирлын баярууд: Шинэ жил, Үндсэн хууль, Цагаан сар, Улс тунхагласан, Тусгаар тогтнол.

const SNOW_SHADE = "rgba(58,82,140,.26)";

// ================= Шинэ жил — цасаар шидэлцэх хүүхдүүд, сүлд мод, Өвлийн өвгөн, Цасан охин =================

// Баруун тийш харсан хүүхдийн цасаар шидэх үйлдэл: бөхийж цас атгах, бөөрөнхийлөх, далайх, шидэх, оногдох
const READY: Pose = { turn: 0.72, bow: 0.05, squat: 0.03, arms: [[0.2, -0.66, 0.36], [0.18, -0.62, 0.42]], feet: [[0.07, -0.1, 0], [0.07, 0.12, 0]] };
const SCOOP: Pose = { ...READY, squat: 0.3, bow: 0.95, nod: -0.3, arms: [[0, -0.74, 0.62], [0, -0.74, 0.62]], feet: [[0.07, -0.16, 0.03, 0.5], [0.07, 0.16, 0]] };
const ROLL: Pose = { ...READY, bow: 0.1, nod: 0.24, arms: [[-0.2, -0.3, 0.48], [-0.2, -0.24, 0.48]] };
const WIND: Pose = { ...READY, twist: -0.55, look: 0.3, bow: -0.14, arms: [[0.3, 0.44, -0.42], [0.06, 0.08, 0.82]], feet: [[0.07, -0.2, 0], [0.07, 0.24, 0.1, -0.3]] };
const RELEASE: Pose = { ...READY, twist: 0.2, look: -0.1, bow: 0.16, arms: [[0.06, 0.66, 0.62], [0.3, -0.5, -0.1]], feet: [[0.07, -0.22, 0.02, 0.5], [0.07, 0.27, 0]] };
const FOLLOW: Pose = { ...READY, twist: 0.4, look: -0.2, bow: 0.4, nod: -0.3, arms: [[-0.3, -0.34, 0.7], [0.4, -0.5, -0.3]], feet: [[0.07, -0.2, 0.08, 0.8], [0.07, 0.27, 0]] };
const GUARD: Pose = { ...READY, bow: 0.12, squat: 0.08, arms: [[-0.1, 0.1, 0.5], [-0.1, 0.16, 0.46]] };
const HIT: Pose = { ...READY, bow: -0.4, nod: -0.2, squat: 0.05, arms: [[0.6, 0.12, 0.2], [0.55, 0.2, 0.24]], feet: [[0.1, -0.3, 0], [0.07, 0, 0.1, -0.2]] };
const WIPE: Pose = { ...READY, bow: 0.1, nod: 0.2, arms: [[-0.12, 0.16, 0.36], [-0.12, 0.12, 0.38]] };
const LAUGH: Pose = { turn: 0.3, arms: [[0.32, 0.82, 0.12], [0.32, 0.82, 0.12]] };

const FIGHT = 9.4;
/** Түрүүлж шидэгч, хариу шидэгч хоёрын үйлдэл; шидсэн, оногдсон мөч */
const FIRST: [number, Pose][] = [[0, READY], [0.6, SCOOP], [1, SCOOP], [1.5, ROLL], [2, ROLL], [2.35, WIND], [2.55, WIND], [2.7, RELEASE], [2.95, FOLLOW], [3.5, READY], [5.6, READY], [5.85, GUARD], [6.12, GUARD], [6.26, HIT], [6.5, HIT], [6.9, WIPE], [7.3, WIPE], [7.6, LAUGH], [8.9, LAUGH], [FIGHT, READY]];
const SECOND: [number, Pose][] = [[0, READY], [2.6, READY], [2.85, GUARD], [3.1, GUARD], [3.24, HIT], [3.5, HIT], [3.9, WIPE], [4.2, WIPE], [4.6, SCOOP], [4.9, SCOOP], [5.2, ROLL], [5.4, ROLL], [5.65, WIND], [5.76, WIND], [5.9, RELEASE], [6.15, FOLLOW], [6.7, READY], [7.4, READY], [7.7, LAUGH], [8.9, LAUGH], [FIGHT, READY]];
const THROWS = [{ from: 0, a: 1, b: 2.68, hit: 3.18 }, { from: 1, a: 4.9, b: 5.88, hit: 6.2 }] as const;

function snowball(c: Ctx, x: number, y: number, r: number) {
  c.fillStyle = "#c2d3ef";
  dot(c, x, y, r);
  c.fillStyle = "#ffffff";
  dot(c, x - r * 0.16, y - r * 0.18, r * 0.8);
}

/** Хоёр хүүхэд ээлжлэн цасаар шидэлцэнэ */
function snowFight(c: Ctx, time: number, gap: number, looks: [Look, Look], y = GROUND + 2) {
  const t = loop(time, FIGHT);
  const places = [-gap / 2, gap / 2];
  const hands: Pt[] = [];
  looks.forEach((look, i) => {
    const throwing = THROWS[i];
    const laugh = pulse(t, 7.6, 9, 0.3);
    const ball = (x: number, yy: number) => snowball(c, x, yy, 3.4);
    let p: Pose = { ...play(t, i ? SECOND : FIRST), blink: blink(time, i), smile: laugh > 0.4 || (t > throwing.hit && t < throwing.hit + 1.2), jump: Math.abs(Math.sin(time * 6.4 + i)) * 9 * laugh, open: laugh > 0.4 };
    if (t > throwing.a && t < throwing.b) p.hold = [ball, null];
    const still: Pose = i ? mirror(RELEASE) : RELEASE;
    const [hx, hy] = grip(look, still, i ? 1 : 0);
    hands.push([places[i] + hx * K, y + hy * K]);
    if (i) p = mirror(p);
    person(c, look, places[i], y, K, p, SNOW_SHADE);
  });
  for (const { from, b, hit } of THROWS) {
    const to: Pt = [places[1 - from] + (from ? 4 : -4), y - 44 * K];
    const q = (t - b) / (hit - b);
    if (q > 0 && q < 1) snowball(c, mix(hands[from][0], to[0], q), mix(hands[from][1], to[1], q) - Math.sin(q * Math.PI) * 9, 2.6);
    // Оногдох мөчийн цасны цацраг
    const s = (t - hit) / 0.7;
    if (s < 0 || s > 1) continue;
    c.fillStyle = `rgba(255,255,255,${1 - s * s})`;
    for (let i = 0; i < 16; i++) dot(c, to[0] + Math.cos(i * 2.4) * s * 17 * (0.4 + rand(i)), to[1] + Math.sin(i * 2.4) * s * 13 + s * s * 14, (1.7 - s) * (0.7 + rand(i + 4)));
  }
}

const TREE = { x: 3, y: 96, h: 84 };

/** Өвлийн өвгөний чарга, хоёр буга; хэмжээ нь хүмүүстэй адил нэгжтэй */
function sleigh(c: Ctx, t: number) {
  for (const [x, nose] of [[92, false], [152, true]] as const) {
    line(c, "#c2343c", 1.6, [x - 74, -28], [x + 26, -46]);
    at(c, x, 0, 1, () => drawDeer(c, { phase: t * 1.15 + x * 0.004, kind: "canter" }, nose));
  }
  // Бэлэгтэй шуудай
  c.fillStyle = "#8a5a34";
  dot(c, -31, -40, 15, 17);
  c.fillStyle = "#6b4326";
  dot(c, -31, -57, 6, 3.4);
  at(c, -4, 0, 1, () => person(c, CAST.frost, 0, 0, 1, { turn: 0.7, seat: 24, arms: [[0.3, 0.6 + Math.sin(t * 6) * 0.1, 0.4], [-0.1, -0.35, 0.6]], smile: true }, "rgba(0,0,0,0)"));
  c.fillStyle = fade(c, 0, -40, 0, -6, "#d8323c", "#8f1822");
  shape(c, "M-52 -44 Q-54 -8 -38 -7 L22 -7 Q36 -9 38 -34 Q28 -28 18 -19 L-26 -19 Q-40 -22 -43 -46 Q-50 -52 -52 -44 Z");
  c.strokeStyle = "#ffd34d";
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-50, 1);
  c.lineTo(34, 1);
  c.quadraticCurveTo(48, 0, 47, -15);
  c.moveTo(-34, 0);
  c.lineTo(-32, -7);
  c.moveTo(18, 0);
  c.lineTo(16, -7);
  c.stroke();
}

export const shineJil: Scene = {
  pose: 2.62,
  sky: (c, w) => {
    sky(c, w, "#131c4d", "#3f4590", "#d58ba0");
    stars(c, w, Math.round(w / 9));
    // Хавирган сар
    const x = w * 0.9;
    c.fillStyle = "rgba(255,244,205,.16)";
    dot(c, x, 17, 14);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, 60);
    c.arc(x + 3.4, 15.4, 6.2, 0, 7);
    c.clip("evenodd");
    c.fillStyle = "#fff3c4";
    dot(c, x, 17, 7);
    c.restore();
    mountains(c, w, "#6b78b8", 40, 90, "#e6ecff", 92, 3);
  },
  ground: (c, w, { card }) => {
    snowfield(c, w);
    for (let i = 0, x = 6; x < w; i++, x += 26 + rand(i) * 46) if (card || rand(i + 7) > 0.35) pine(c, x, 92 + rand(i + 3) * 2, 22 + rand(i + 1) * 20, i);
  },
  acts: [
    { w: 88, rank: 4, still: (c) => ger(c, 0, 95, 76), live: (c, t) => smoke(c, 0, 50, 52, t) },
    { w: 118, rank: 2, live: (c, t) => snowFight(c, t, 88, [CAST.boyWinter, CAST.girlWinter]) },
    {
      w: 104,
      rank: 1,
      still: (c) => {
        newYearTree(c, TREE);
        gift(c, -13, GROUND, 12, "#3a86e0", "#ffffff");
        gift(c, 9, GROUND + 1, 15, "#e2404a", "#ffd34d");
        gift(c, 20, GROUND + 3, 9, "#38b27a", "#ff8fab");
      },
      live: (c, t) => {
        drawTreeLights(c, TREE, t * 1000);
        const hail = pulse(loop(t, 7), 1, 5, 0.6);
        const staff = (x: number) => {
          line(c, "#a67c43", 2.4, [x, 1], [x, -100]);
          line(c, "#dcb878", 0.8, [x - 0.5, 0], [x - 0.5, -98]);
          c.fillStyle = "#eaf6ff";
          star(c, x, -105, 7.4, t * 0.6);
        };
        const wave = waving(t);
        person(c, CAST.frost, -34, GROUND + 3, K, { ...idle(t), turn: 0.22, arms: [[0.24, -0.34, 0.42, 0.5], [mix(0.13, wave[0], hail), mix(-0.95, wave[1], hail), mix(0.1, wave[2], hail)]], hold: [staff, null], smile: hail > 0.5, open: hail > 0.3 }, SNOW_SHADE);
        person(c, CAST.snowMaiden, 38, GROUND + 2, K, { ...idle(t, 1), turn: -0.3, arms: [[-0.18, -0.24 + Math.sin(t * 9) * 0.03, 0.46], [-0.18, -0.2 - Math.sin(t * 9) * 0.03, 0.46]], open: "flat", smile: true }, SNOW_SHADE);
      },
    },
    {
      w: 76,
      rank: 3,
      live: (c, t) => {
        snowman(c, 14, GROUND, 62, Math.sin(t * 5) * 0.3 + 0.15);
        // Бага хүүхэд цасан хүнээ зүлгэж засна
        const rub = Math.sin(t * 3.2);
        person(c, CAST.kidWinter, -14, GROUND + 3, K, { ...idle(t, 2), turn: 0.8, bow: 0.12, arms: [[-0.1, 0.02 + rub * 0.12, 0.8], [-0.1, 0.02 - rub * 0.12, 0.8]], smile: Math.sin(t * 0.8) > 0 }, SNOW_SHADE);
      },
    },
    { w: 116, rank: 5, live: (c, t) => snowFight(c, t + 4.7, 80, [CAST.kidWinter, CAST.boyWinter], GROUND + 1) },
  ],
  // Буган чарга хааяа тэнгэрээр өнгөрнө
  back: (c, w, t) => {
    const k = loop(t + 9, 17) / 9;
    if (k > 1) return;
    const x = mix(-90, w + 90, k);
    const y = 33 - Math.sin(k * Math.PI) * 8;
    c.fillStyle = "#ffe58a";
    for (let i = 0; i < 16; i++) twinkle(c, x - 22 - i * 6, y - 4 + Math.sin(i * 1.9 + t * 3) * 4, 3, (1 - i / 16) * (0.5 + 0.5 * Math.sin(t * 9 + i * 2)));
    at(c, x, y, 0.3, () => sleigh(c, t));
  },
};

// ================= Тусгаар тогтнолын өдөр — морин цэргийн тулаан: сэлэмдэх морьтнууд, буучид, их буу, далбаатай довтолгоо =================

const CHARGE: [Look, keyof typeof HORSES][] = [
  [CAST.fighterRed, "bay"],
  [CAST.fighterBlue, "grey"],
  [CAST.fighterGreen, "chestnut"],
  [CAST.fighterBrown, "dun"],
  [CAST.fighterRed, "black"],
];

export const tusgaarTogtnol: Scene = {
  pose: 0.74,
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
  // Манайхан зүүн, дайсан баруун талд
  acts: [
    // Овоо, хөх хадаг
    {
      w: 80,
      rank: 6,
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
    { w: 96, rank: 4, live: battery(CAST.fighterBrown, CAST.fighterGreen) },
    { w: 66, rank: 5, live: bout(CAST.fighterRed, CAST.foe) },
    {
      w: 58,
      rank: 2,
      live: (c, t) => {
        // Дэргэд нь морьтон сэлмээ өргөж баярлах үед (5–7 с) буудахгүй
        shooter(c, CAST.fighterRed, -13, GROUND - 2, K, t, { every: DUEL, shots: [0.9, 3.1, 7.6] });
        shooter(c, CAST.fighterBrown, 4, GROUND + 4, K, t, { kneel: true, every: DUEL, shots: [0.3, 2.4, 4.4, 8.2] });
      },
    },
    { w: 100, rank: 1, live: duel(CAST.fighterBlue, "grey", CAST.foe, "black") },
    { w: 56, rank: 3, live: foes(CAST.foe) },
    { w: 100, rank: 7, live: duel(CAST.fighterBrown, "dun", CAST.foe, "bay", 0.55, SNOW, 4) },
  ],
  back: (c, w, t) => {
    const [x, y, right] = orbit(t, w * 0.5, 20, w * 0.32, 5, 19);
    at(c, x, y, 0.42, () => drawEagle(c, t, "#8a94ab", "#4a5470", "#eef2fa"), !right);
  },
  // Цаана нь далбаатай морин цэрэг дайсныг хөөнө
  mid: (c, w, t, { flag: image }) => {
    barrage(c, w, t);
    const speed = 74;
    const k = 0.4;
    const riders = CHARGE.map(([look, coat], i) => [
      i * 40 + (i % 2) * 9,
      (x: number) => {
        const pose = (own: Ctx, q: number): Pose => i % 2 ? bearing(q, (hx, hy) => {
          line(own, "#c9a25e", 2.4, [hx - 2, hy + 34], [hx + 3, hy - 50]);
          flag(own, image, hx + 3, hy - 50, 64, q / 5, -1);
        }) : { arms: [[0.2, 0.86 + Math.sin(q) * 0.06, 0.2], [-0.05, -0.36, 0.6]], hold: [(hx, hy) => sabre(own, hx, hy, -1.2 + Math.sin(q) * 0.24), null], shout: true };
        gallop(c, `tug${i}${image ? "" : "?"}`, look, coat, x, 94 + (i % 2) * 2, k, t * speed, i, { pose, box: TALL });
      },
    ] as const);
    const chased = [0, 1].map((i) => [
      CHARGE.length * 40 + 74 + i * 42,
      (x: number) => gallop(c, `foe${i}`, CAST.foe, i ? "bay" : "black", x, 93 + i * 2, k, t * speed, i + 7, { pose: () => ({ bow: 0.44, nod: -0.24 }) }),
    ] as const);
    stream(w, t, speed, [...riders, ...chased], 400, 60);
  },
};

// ================= Үндсэн хуулийн өдөр — нээлттэй хууль, гэрэлтсэн соёмбо, жижиг далбаатай хүмүүс =================

let gold: HTMLCanvasElement | null = null;
/** Соёмбо: төрийн далбааны хэлбэр, алтан өнгөөр (улаан хэсгүүд нь нүх) */
export function soyombo() {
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

/** Гартаа жижиг далбаа барьж даллан баярлах хоёр хүн */
const flagWavers = (looks: [Look, Look], seed: number) => (c: Ctx, t: number, { flag: image }: Env) =>
  looks.forEach((look, i) => {
    const n = seed + i;
    const swing = Math.sin(t * 4.2 + n * 1.7);
    const waver: Hold2 = (x, y) => {
      c.save();
      c.translate(x, y);
      c.rotate(swing * 0.2 - 0.12);
      handFlag(c, image, 0, 0, t + n, 25);
      c.restore();
    };
    const high = [0.42 + swing * 0.08, 0.6, 0.16] as const;
    const joy = pulse(loop(t + n * 1.3, 6), 2, 4.6, 0.4);
    const free = [mix(0.13, 0.36 - swing * 0.08, joy), mix(-0.95, 0.72, joy), mix(0.12, 0.2, joy)] as const;
    person(c, look, i ? 16 : -16, GROUND + 1 + i * 2, K, {
      ...idle(t, n), turn: i ? -0.28 : 0.28,
      arms: [high, free],
      hold: [waver, null],
      jump: Math.abs(Math.sin(t * 5 + n)) * 5 * joy, open: true, smile: true,
    }, SNOW_SHADE);
  });
type Hold2 = (x: number, y: number) => void;

export const undsenHuuli: Scene = {
  pose: 1.1,
  sky: (c, w) => {
    sky(c, w, "#0b1f5c", "#1f4aa8", "#f3c777");
    stars(c, w, Math.round(w / 14), 34);
    mountains(c, w, "#3d62ad", 36, 110, "#dfe9ff", 94, 8);
  },
  ground: snowfield,
  acts: [
    { w: 62, rank: 4, live: flagWavers([CAST.grandpaWinter, CAST.girlWinter], 3) },
    { w: 62, rank: 2, live: flagWavers([CAST.manWinter, CAST.boyWinter], 0) },
    {
      w: 98,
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
    { w: 62, rank: 3, live: flagWavers([CAST.womanWinter, CAST.kidWinter], 7) },
    { w: 64, rank: 5, live: flagWavers([CAST.manWinter, CAST.womanWinter], 11) },
    { w: 62, rank: 6, live: flagWavers([CAST.kidWinter, CAST.womanWinter], 13) },
    { w: 62, rank: 7, live: flagWavers([CAST.boyWinter, CAST.grandpaWinter], 17) },
  ],
};

// ================= Улс тунхагласны баяр — Төрийн ордон, хүндэт харуул, мандаж буй далбаа, тагтаа =================

const POLE = 88;
/** Төрийн ордон: баганат урт байшин, шилэн хаалт, голдоо Чингис хааны хөшөө. (0, 0) — голынх нь доорх газар, өргөн нь 232.
 *  now — 2006 оноос хойшх шилэн хаалт, хөшөөтэй нь; түүнээс өмнө — урдаа Сүхбаатар, Чойбалсангийн бунхантай */
export function palace(c: Ctx, now = true) {
  c.save();
  c.translate(0, -92);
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
  if (now) {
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
  } else {
    c.fillStyle = "#dfe6f2";
    c.fillRect(-38, 40, 76, 48);
    c.fillStyle = "#9db4d6";
    c.fillRect(-32, 50, 64, 32);
    c.fillStyle = "#f7f9fd";
    for (let x = -34; x <= 32; x += 11) c.fillRect(x, 47, 4, 40);
    // Урд нь улаан боржин бунхан
    c.fillStyle = "#8f3b36";
    c.fillRect(-26, 80, 52, 12);
    c.fillStyle = "#a94a43";
    c.fillRect(-20, 72, 40, 9);
    c.fillStyle = "#7a2f2c";
    c.fillRect(-14, 68, 28, 5);
    c.fillStyle = "#3a1a1a";
    c.fillRect(-4, 82, 8, 10);
  }
  c.restore();
}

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
    { w: 70, rank: 3, live: flagWavers([CAST.womanWinter, CAST.boyWinter], 2) },
    {
      w: 232,
      rank: 1,
      still: (c) => {
        at(c, 0, 92, 1, () => palace(c));
        pole(c, 0, GROUND + 1, POLE, 1.8);
        c.fillStyle = "#c3ccdb";
        c.fillRect(-9, GROUND - 1, 18, 4);
      },
      live: (c, t, { flag: image }) => {
        // Далбаа мандаад намирна
        const k = loop(t, 22);
        const up = during(k, 0.6, 6);
        c.globalAlpha = Math.min(during(k, 0, 0.6), 1 - during(k, 21.2, 22));
        flag(c, image, 1.2, mix(GROUND - 34, GROUND - POLE + 2, up), 44, t);
        c.globalAlpha = 1;
        // Хүндэт харуул: далбаа мандахад буугаа өргөн хүндэтгэнэ
        const salute = pulse(k, 0.4, 8.5, 0.7);
        [-96, -62, 62, 96].forEach((x, i) => {
          const rifle = (hx: number, hy: number) => {
            c.save();
            c.translate(hx, hy);
            line(c, "#5a3b28", 3, [0, 26], [0, -14]);
            line(c, "#2f2a2c", 1.5, [0, -14], [0, -34]);
            line(c, "#dfe6f0", 1.1, [0, -34], [0, -46]);
            line(c, "#2f2a2c", 1.2, [0, 6], [2, 10]);
            c.restore();
          };
          // Далбаа руу харж, буугаа цээжнийхээ өмнө босоо барина
          const p: Pose = {
            turn: 0.34, look: 0.3 * salute, nod: -0.16 * salute, blink: blink(t, i), lean: Math.sin(t * 0.9 + i) * 0.006,
            arms: [[mix(0.14, -0.2, salute), mix(-0.9, -0.56, salute), mix(0.16, 0.4, salute)], [mix(0.1, -0.18, salute), mix(-0.72, -0.24, salute), mix(0.34, 0.4, salute)]],
            hold: [null, rifle],
          };
          person(c, CAST.guard, x, GROUND + 5, 0.7, x < 0 ? p : mirror(p));
        });
      },
    },
    { w: 70, rank: 2, live: flagWavers([CAST.manWinter, CAST.girlWinter], 5) },
    { w: 70, rank: 4, live: flagWavers([CAST.grandpaWinter, CAST.kidWinter], 9) },
    { w: 70, rank: 5, live: flagWavers([CAST.womanWinter, CAST.manWinter], 12) },
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 4 + Math.floor(w / 400); i++) {
      const x = loop(t * (20 + i * 3) + i * w * 0.29, w + 60) - 30;
      at(c, x, 18 + rand(i) * 18 + Math.sin(t * 1.3 + i * 2) * 5, 0.38 + rand(i + 5) * 0.14, () => drawDove(c, t + i * 0.23));
    }
  },
};

// ================= Цагаан сар — золгох ёс, хадаг, ул боов, уурагтай буузтай ширээ, мандах нар, жилийн амьтан =================

const OFFER: Pose = { turn: 0.84, bow: 0.02, arms: [[-0.08, -0.5, 0.5], [-0.08, -0.5, 0.5]] };
const GREET: Pose = { turn: 0.84, bow: 0.16, nod: -0.05, arms: [[-0.05, -0.2, 0.7], [-0.05, -0.2, 0.7]] };
const WAIT: Pose = { turn: 0.8, bow: 0, arms: [[0.12, -0.92, 0.2], [0.12, -0.92, 0.2]] };
/** Хоёр гар дээр дэлгэсэн хадагны наад үзүүр: (x, y) — алга */
export function silk(c: Ctx, x: number, y: number, t: number) {
  const wave = (k: number) => Math.sin(t * 2.6 - k * 3.4) * k * 2;
  for (const [dx, dy, long, color] of [[2.6, -1.4, 19, "#2b7fc8"], [0, 0, 25, "#4aa8f0"]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x + dx - 5, y + dy - 2);
    c.quadraticCurveTo(x + dx, y + dy - 3.6, x + dx + 5, y + dy - 2);
    for (let k = 0.2; k <= 1.01; k += 0.2) c.lineTo(x + dx + 4.6 + wave(k), y + dy + k * long);
    for (let k = 1; k >= 0.1; k -= 0.2) c.lineTo(x + dx - 4.6 + wave(k + 0.1), y + dy + k * long);
    c.fill();
  }
  c.strokeStyle = "rgba(255,255,255,.55)";
  c.lineWidth = 0.8;
  c.beginPath();
  for (const dx of [-2.2, 1.6]) {
    c.moveTo(x + dx, y + 1);
    c.quadraticCurveTo(x + dx + wave(0.5), y + 12, x + dx + wave(1), y + 24);
  }
  c.stroke();
}

/** Золгох: дүү хадагтай хоёр гараараа ахмадынхаа тохойн доогуур тулж, ахмад нь дээрээс нь гараа тавина. bow — ахмад хэдий бөхийх */
export const golgoh = (elder: Look, young: Look, bow: number, shift = 0) => (c: Ctx, time: number) => {
  const t = loop(time + shift, 7);
  const nod = Math.sin(time * 2.4) * 0.025 * pulse(t, 1.6, 4.8, 0.5);
  const meet = pulse(t, 0.7, 5.6, 1);
  const smile = t > 1.4 && t < 5.6;
  const y = GROUND + 2;
  const a: Pose = { ...play(t, [[0.5, OFFER], [1.5, GREET], [4.8, GREET], [5.7, OFFER]]), smile, blink: blink(time, 1), open: "flat" };
  a.bow! += nod;
  const [xa, xb] = [mix(-19, -14.5, meet), mix(20, 15.5, meet)];
  person(c, young, xa, y, K, a, SNOW_SHADE);
  // Хадаг хоёр гарт нь дэлгээтэй: хажуугаасаа наад үзүүр нь унжиж харагдана
  const [near, far] = [grip(young, a, 0), grip(young, a, 1)];
  at(c, xa, y, K, () => silk(c, near[0] - 1, near[1] + 1, time));
  // Ахмадын гар дүүгийнхээ шуун дээр
  const on = (p: Pt, z: number): readonly [number, number, number] => [(xb - xa) / K - p[0] + 8, p[1] - 4.4, z];
  const b: Pose = { ...play(t, [[0.7, WAIT], [1.6, { ...WAIT, bow, nod: -0.04 }], [4.7, { ...WAIT, bow, nod: -0.04 }], [5.6, WAIT]]), grab: [on(near, 6), on(far, -5)], touch: meet, smile, blink: blink(time), open: "flat" };
  b.bow! -= nod * 0.6;
  person(c, elder, xb, y, K, mirror(b), SNOW_SHADE);
};

export function feast(c: Ctx) {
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
  // Ул боов: давхар бүр дээр нь идээ. Буузтай таваг, домботой цай, аяга
  at(c, -27, 74, 0.66, () => boov(c));
  at(c, 28, 74, 0.68, () => buuz(c));
  c.fillStyle = "#b8762f";
  shape(c, "M5 74 L4 60 Q4 57 6.4 56 L6.4 53.4 L11.6 53.4 L11.6 56 Q14 57 14 60 L13 74 Z");
  c.fillStyle = "#e8b04a";
  for (const y of [58.6, 64.6, 70.6]) c.fillRect(4.1, y, 9.8, 1.3);
  dot(c, 9, 52.8, 1.6, 1.2);
  c.strokeStyle = "#8a5520";
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(14.6, 64, 3.6, -1.3, 1.3);
  c.stroke();
}

/** Ул боов: (0, 0) — ширээний гадаргуу */
export function boov(c: Ctx) {
  for (let i = 0; i < 5; i++) {
    const [y, half] = [-3 - i * 6.6, 20 - i * 2];
    c.fillStyle = "#b36a2c";
    c.beginPath();
    c.roundRect(-half, y - 3, half * 2, 6.6, 3.2);
    c.fill();
    c.fillStyle = "#d98c44";
    c.beginPath();
    c.roundRect(-half, y - 3.4, half * 2, 5, 2.5);
    c.fill();
    c.fillStyle = "#f0b46c";
    for (let x = -half + 5; x <= half - 4; x += 6.4) dot(c, x, y - 1.2, 1.7, 0.9);
  }
  for (const [x, y, color] of [[-9, -33, "#ffffff"], [-2, -35, "#fff1cf"], [5, -34, "#ffffff"], [10, -32, "#ff9d5c"], [-5, -39, "#8fd3ff"], [2, -40, "#ffffff"], [0, -44.4, "#ff7f9f"]] as const) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x - 3.4, y - 2.6, 6.8, 5.6, 1.6);
    c.fill();
    c.strokeStyle = "rgba(120,80,40,.25)";
    c.lineWidth = 0.6;
    c.stroke();
  }
}

export function buuz(c: Ctx) {
  c.fillStyle = "#dfe8f5";
  dot(c, 0, -1, 19, 3.8);
  c.fillStyle = "#4a8fd6";
  c.fillRect(-18, -1.4, 36, 1.2);
  for (const [x, y] of [[-12, -5], [-4, -5], [4, -5], [12, -5], [-8, -10.4], [0, -10.4], [8, -10.4], [-3.6, -15.4], [4, -15.4]]) {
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

/** Сүүтэй цайтай мөнгөн аяга: (x, y) — голд нь */
export function bowl(c: Ctx, x: number, y: number, t: number) {
  at(c, x, y, 1, () => {
    c.fillStyle = "#e8eef8";
    shape(c, "M-6 -5 L6 -5 Q5 2 2.4 3 L-2.4 3 Q-5 2 -6 -5 Z");
    c.fillStyle = "#a9b8cf";
    shape(c, "M2 -5 L6 -5 Q5 2 2.4 3 L0 3 Q3 1 2 -5 Z");
    c.fillStyle = "#d9b48a";
    dot(c, 0, -5, 5.6, 1.4);
    steam(c, 0, -6, 17, t);
  });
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
    const x = w * (card ? 0.2 : 0.5);
    const y = card ? 38 : 66;
    rays(c, x, y, card ? 74 : 60, 16, "255,210,110", t * 0.1);
    c.fillStyle = fade(c, 0, y - 13, 0, y + 13, "#fff2b8", "#ffb347");
    dot(c, x, y, 12);
  },
  acts: [
    { w: 86, rank: 4, still: (c) => ger(c, 0, 95, 76), live: (c, t) => smoke(c, 0, 50, 52, t) },
    { w: 80, rank: 1, live: golgoh(CAST.grandpaWinter, CAST.boyWinter, 0.24) },
    {
      w: 104,
      rank: 2,
      live: (c, t) => {
        // Ширээний цаана эмээ аягатай цай барьж, ач охин нь инээмсэглэнэ
        const give = pulse(loop(t, 6), 1, 4.4, 0.8);
        person(c, CAST.girlWinter, 21, GROUND - 6, K, { ...idle(t, 5), seat: 27, turn: -0.35, smile: give > 0.3, arms: [[-0.1, -0.5, 0.5], [-0.1, -0.5, 0.5]] }, SNOW_SHADE);
        const p: Pose = { ...idle(t, 3), seat: 27, turn: 0.1, nod: 0.12 * give, bow: 0.1 * give, smile: give > 0.4, arms: [[-0.2, -0.36 + give * 0.14, 0.42 + give * 0.14], [-0.2, -0.36 + give * 0.14, 0.42 + give * 0.14]] };
        person(c, CAST.grandmaWinter, -5, GROUND - 5, K, carry(CAST.grandmaWinter, p, (x, y) => bowl(c, x, y, t + 1)), SNOW_SHADE);
        steam(c, 28, 60, 22, t);
      },
      over: feast,
    },
    {
      w: 50,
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
        c.font = '34px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        c.textAlign = "center";
        c.textBaseline = "alphabetic";
        c.fillText(lunarYearEmoji(year), 0, -3);
        c.restore();
      },
    },
    { w: 78, rank: 5, live: golgoh(CAST.grandmaWinter, CAST.womanWinter, 0.02, 3) },
    {
      w: 70,
      rank: 6,
      live: (c, t) => {
        // Шинийн бэлэг: нэг нь хайрцгаа тэвэрч, нөгөө нь баярлан дэвхцэнэ
        const p: Pose = { ...idle(t, 1), turn: 0.28, smile: true, arms: [[-0.1, -0.42, 0.44], [-0.1, -0.42, 0.44]] };
        person(c, CAST.girlWinter, -17, GROUND + 1, K, carry(CAST.girlWinter, p, (x, y) => gift(c, x, y + 8, 18, "#e2404a", "#ffd34d")), SNOW_SHADE);
        person(c, CAST.kidWinter, 17, GROUND + 3, K, { ...idle(t, 2), turn: -0.3, arms: cheering(t), open: true, smile: true, jump: Math.abs(Math.sin(t * 4.4)) * 9 }, SNOW_SHADE);
      },
    },
  ],
};
