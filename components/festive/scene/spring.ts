import { drawButterfly, drawDog, drawDove, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { blend, blink, carry, fist, idle, mirror, play, SALUTE, toward, waving } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, glow, heart, line, loop, mix, pulse, rand, type Ctx } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { blossom, bouquet, cloud, ger, grass, smoke, teddy, tree, tulip } from "@/components/festive/scene/props";
import { GROUND, HEIGHT, K, meadow, mountains, person, ridge, sky, type Scene } from "@/components/festive/scene/scene";
import type { Foot } from "@/components/festive/scene/skeleton";

// Хаврын баярууд: Эмэгтэйчүүдийн баяр, Гэр бүлийн өдөр (Монгол цэргийн өдөр — army.ts).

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
