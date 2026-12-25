import { drawEagle, drawOx, HORSES, orbit, STRIDE } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { bearing, blink, carry, fist, idle, mirror, play, rider, toward, walking, waving } from "@/components/festive/scene/moves";
import { at, dot, fade, glow, line, loop, pulse, rand, shape, TAU, type Ctx } from "@/components/festive/scene/pen";
import { drawForearm, grip, type Look, type Pose } from "@/components/festive/scene/people";
import { banner, cloud, flag, ger, grass, leaf, note, pole, rays, steam, tree } from "@/components/festive/scene/props";
import { GROUND, K, meadow, mountains, person, sky, stream, type Scene } from "@/components/festive/scene/scene";
import { offering } from "@/components/festive/scene/spring";
import { bowl, silk } from "@/components/festive/scene/winter";

// Намрын баярууд: Хичээлийн шинэ жил, Ахмадын өдөр, Чингис хааны өдөр.

const SHADE = "rgba(70,40,10,.26)";
const LEAF_COLORS = ["#f2b23c", "#ef8a3c", "#d8572a", "#e8cf4a"];
/** Эргэлдэн унах навчис */
function falling(c: Ctx, w: number, t: number) {
  for (let i = 0; i < Math.round(w / 42); i++) {
    const k = loop(t / (7 + rand(i) * 4) + rand(i + 3), 1);
    leaf(c, loop(rand(i + 8) * w + k * 40 + Math.sin(k * 11 + i) * 9, w), -8 + k * 118, 3 + rand(i + 1) * 1.4, t * (1 + rand(i)) + i, LEAF_COLORS[i % 4]);
  }
}
/** Газарт унасан навчис, өвс */
function litter(c: Ctx, w: number) {
  for (let i = 0, x = 3; x < w; i++, x += 9 + rand(i) * 15) leaf(c, x, 106 + rand(i + 5) * 12, 2.6, rand(i + 2) * 6, LEAF_COLORS[(i * 3) % 4]);
}

// ================= Хичээлийн шинэ жил — анхны хонх, багшдаа цэцэг өргөх хүүхэд, хөтлөлцсөн найзууд, сургууль =================

/** Сургуулийн байшин: (0, 0) — үүдний өмнөх газар, өргөн нь 164 */
function school(c: Ctx) {
  c.fillStyle = "rgba(60,50,30,.2)";
  dot(c, 0, 0, 84, 4);
  c.fillStyle = fade(c, 0, -46, 0, 0, "#f7dfaa", "#eccb8a");
  c.fillRect(-78, -46, 156, 46);
  c.fillStyle = "#d9b066";
  c.fillRect(-78, -6, 156, 6);
  c.fillStyle = "#c2543a";
  shape(c, "M-82 -45 L-74 -53 L74 -53 L82 -45 Z");
  c.fillStyle = "#fbe6b8";
  c.fillRect(-20, -58, 40, 58);
  c.fillStyle = "#c2543a";
  shape(c, "M-24 -57 L0 -71 L24 -57 Z");
  // Цаг
  c.fillStyle = "#ffffff";
  dot(c, 0, -48, 6.4);
  c.strokeStyle = "#7a3524";
  c.lineWidth = 1.1;
  c.stroke();
  line(c, "#7a3524", 1.1, [0, -52.4], [0, -48], [3, -46.4]);
  for (const x of [-69, -53, -37, 27, 43, 59])
    for (const y of [-40, -23]) {
      c.fillStyle = "#ffffff";
      c.fillRect(x - 1, y - 1, 12, 13);
      c.fillStyle = fade(c, 0, y, 0, y + 11, "#a8d8f3", "#6fb3df");
      c.fillRect(x, y, 10, 11);
      c.fillStyle = "rgba(255,255,255,.8)";
      c.fillRect(x + 4.4, y, 1.2, 11);
    }
  c.fillStyle = "#8a4a2e";
  c.fillRect(-9, -24, 18, 24);
  c.fillStyle = "#ffd98a";
  c.fillRect(-6.6, -21, 5.6, 12);
  c.fillRect(1, -21, 5.6, 12);
}

/** Гар хонх: (0, 0) — бариул, ам нь доош; swing — хэлний савлалт */
function handBell(c: Ctx, swing: number) {
  line(c, "#7a4526", 3, [0, -3], [0, 5]);
  c.fillStyle = "#8a5a1c";
  dot(c, swing * 6, 25, 2.5);
  c.fillStyle = fade(c, -10, 0, 10, 0, "#ffe88f", "#f6bd35", "#b87a14");
  c.beginPath();
  c.moveTo(0, 5);
  c.bezierCurveTo(7.4, 5, 6.4, 13, 7.6, 17.6);
  c.quadraticCurveTo(8.4, 20.6, 11, 22.6);
  c.quadraticCurveTo(0, 25.6, -11, 22.6);
  c.quadraticCurveTo(-8.4, 20.6, -7.6, 17.6);
  c.bezierCurveTo(-6.4, 13, -7.4, 5, 0, 5);
  c.fill();
  line(c, "#b87a14", 1, [-7.8, 18.4], [0, 19.6], [7.8, 18.4]);
  c.fillStyle = "rgba(255,255,255,.6)";
  dot(c, -3.6, 12, 1.2, 4, 0.12);
  // Улаан тууз
  c.fillStyle = "#e2404a";
  dot(c, -4, 5, 4.2, 2.4, 0.45);
  dot(c, 4, 5, 4.2, 2.4, -0.45);
  line(c, "#e2404a", 1.5, [-0.6, 5.6], [-4.4, 14]);
  line(c, "#e2404a", 1.5, [0.6, 5.6], [3.6, 15]);
  dot(c, 0, 5.2, 1.7);
}

const SENIOR: Look = { ...CAST.pupilBoy, build: "youth", main: "#eef2fa", dark: "#bcc8df", trim: "rgba(60,80,130,.45)", bag: undefined };
const ROOKIE: Look = { ...CAST.pupilGirl, build: "kid", bag: undefined };

/** Анхны хонх: ахлах ангийн сурагч нэгдүгээр ангийн охиныг мөрөн дээрээ суулгасан, охин хонхоо дуугаргана */
function firstBell(c: Ctx, t: number) {
  const y = GROUND + 2;
  const swing = Math.sin(t * 7.4) * pulse(loop(t, 6), 0.3, 5.2, 0.4);
  const rock = Math.sin(t * 1.5);
  const x = 5;
  const boy: Pose = { turn: 0.12, look: -0.2, tilt: 0.05, sway: rock * 0.014, lean: rock * 0.01, smile: true, blink: blink(t, 1), grab: [[-7.6, -65, 11], null], hold: [fist, null] };
  person(c, SENIOR, x, y, K, boy, SHADE);
  // Охин: зургийн зүүн талын мөрөн дээр
  const seat = 20;
  const [gx, gy] = [x - 10.4 * K + rock * 0.5, y - (80 - seat) * K];
  const ring = (hx: number, hy: number) => {
    c.save();
    c.translate(hx, hy);
    c.rotate(0.14 + swing * 0.62);
    handBell(c, -swing);
    c.restore();
  };
  const girl: Pose = { turn: -0.12, seat, look: Math.sin(t * 0.8) * 0.16, tilt: -swing * 0.04, feet: [[0.02, 0.16, 0], [0.02, 0.22, 0]], arms: [[0.62, 0.2 + swing * 0.08, 0.36], null], smile: true, blink: blink(t, 3) };
  // Хүнд хонхоо хоёр гараараа барина
  const [hx, hy] = grip(ROOKIE, girl, 0);
  girl.grab = [null, [hx + 2.6, hy + 3, 9]];
  girl.hold = [ring, fist];
  person(c, ROOKIE, gx, gy, K, girl, "rgba(0,0,0,0)");
  at(c, x, y, K, () => drawForearm(c, SENIOR, boy, 0));
  // Дууны долгион
  c.strokeStyle = "#fff3b0";
  c.lineWidth = 1.6;
  c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const q = loop(t * 1.1 + i / 3, 1);
    c.globalAlpha = (1 - q) * Math.min(1, Math.abs(swing) * 3 + 0.2);
    for (const side of [Math.PI - 0.2, Math.PI * 1.36]) {
      c.beginPath();
      c.arc(gx + hx * K - 1, gy + hy * K + 11, 11 + q * 15, side - 0.5, side + 0.5);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

export const hicheel: Scene = {
  pose: 1.2,
  sky: (c, w) => {
    sky(c, w, "#4aa8e8", "#a9dcf7", "#fff3cf");
    cloud(c, w * 0.82, 16, 46, "#ffffff", "#dcecfb");
    mountains(c, w, "#c9a35e", 26, 110, undefined, 93, 4);
  },
  ground: (c, w, { card }) => {
    meadow(c, w, "#c9b04a", "#d9d46a", "#a3b04a");
    for (let i = 0, x = 12; x < w; i++, x += 62 + rand(i) * 70) if (!card || Math.abs(x - w * 0.5) > 92) tree(c, x, 97 + rand(i + 3) * 3, 48 + rand(i) * 18, LEAF_COLORS[i % 2], ["#d98a24", "#c9642a"][i % 2]);
    // Картад сургууль нь хүүхдүүдийн цаана
    if (card) {
      at(c, w * 0.5, 96, 0.92, () => school(c));
      pole(c, w * 0.5, 31, 20, 1.1);
    }
    litter(c, w);
  },
  acts: [
    { w: 160, rank: 4, still: (c) => at(c, 0, 100, 0.94, () => { school(c); pole(c, 0, -70, 22, 1.2); }), live: (c, t, { flag: image }) => flag(c, image, 0.6, 13.6, 20, t) },
    { w: 60, rank: 1, live: firstBell },
    // Хөтлөлцсөн найзууд
    {
      w: 58,
      rank: 2,
      live: (c, t) => {
        const y = GROUND + 2;
        const palm = [0.5, y - 25 + Math.sin(t * 2.4) * 1.4] as const;
        person(c, CAST.pupilBoy, -13, y, K, { ...idle(t, 1), turn: 0.16, arms: [waving(t), null], grab: [null, toward(-13, y, K, ...palm)], hold: [null, fist], open: true, smile: true }, SHADE);
        person(c, CAST.pupilGirl, 14, y, K, { ...idle(t, 2), turn: -0.16, arms: [null, waving(t, 2)], grab: [toward(14, y, K, ...palm), null], hold: [fist, null], open: true, smile: true }, SHADE);
      },
    },
    { w: 66, rank: 3, live: offering(CAST.pupilSmall, CAST.teacher, 1.4) },
  ],
  mid: (c, w, t, { card, flag: image }) => {
    if (card) flag(c, image, w * 0.5 + 0.6, 12, 18, t);
    // Сургуульдаа яарах сурагчид: картад байшингийн урдуур, туузанд араар нь
    const [v, k, y] = [17, 0.44, card ? 99 : 95];
    const go = t * v;
    const pupil = (look: Look, i: number, pace = 1.25) => (x: number) => person(c, look, x, y, k, { ...walking(look, k, go, i, pace), smile: i % 2 === 0 }, SHADE);
    stream(w, t, v, [[0, pupil(CAST.pupilBoy, 0)], [44, pupil(CAST.pupilGirl, 1)], [60, pupil(CAST.pupilBoy, 2)], [150, pupil(CAST.dad, 3, 1)], [161, pupil(CAST.pupilSmall, 4, 1.4)]], 260, 30);
  },
  front: falling,
};

// ================= Ахмадын өдөр — хүндэтгэлийн аяга өргөх ач, сандал дээрх өвөө эмээ, морин хуурч, алтан намар =================

// Аягатай цай өргөх охин (баруун тийш), сандал дээр суусан өвөө (толин тусгалаар зүүн тийш)
const BEAR: Pose = { turn: 0.82, bow: 0.02, arms: [[-0.1, -0.44, 0.52], [-0.1, -0.44, 0.52]] };
const SERVE: Pose = { turn: 0.84, bow: 0.2, nod: -0.06, arms: [[-0.05, -0.2, 0.74], [-0.05, -0.2, 0.74]] };
const ATTEND: Pose = { turn: 0.8, bow: 0.04, arms: [[-0.1, -0.52, 0.44], [-0.1, -0.52, 0.44]] };
const SERVING: [number, Pose][] = [[0.6, BEAR], [1.6, SERVE], [2.9, SERVE], [3.7, ATTEND], [6, ATTEND], [6.7, SERVE], [7.6, SERVE], [8.4, BEAR]];
const LAP: Pose = { turn: 0.5, arms: [[-0.06, -0.6, 0.5], [-0.06, -0.6, 0.5]] };
const REACH: Pose = { turn: 0.72, bow: 0.12, arms: [[-0.06, -0.3, 0.7], [-0.06, -0.3, 0.7]] };
const SIP: Pose = { turn: 0.56, bow: -0.03, nod: -0.06, arms: [[-0.2, -0.06, 0.4], [-0.2, -0.06, 0.4]] };
const DRINKING: [number, Pose][] = [[1.4, LAP], [2.2, REACH], [2.9, REACH], [3.9, SIP], [5.4, SIP], [6.4, REACH], [7.2, REACH], [8.2, LAP]];

function teaTime(c: Ctx, time: number) {
  const t = loop(time, 9);
  const y = GROUND + 3;
  const [xa, xb] = [-39, -4];
  const his = t > 2.6 && t < 6.9;
  const girl: Pose = { ...play(t, SERVING), blink: blink(time), smile: true, open: "flat" };
  const [hx, hy] = grip(CAST.girl, SERVE, 0);
  // Өвөөгийн гар аяганд яг хүрнэ
  const on = (z: number) => [(xb - xa) / K - hx, hy, z] as const;
  const touch = Math.max(pulse(t, 1.7, 3.4, 0.6), pulse(t, 5.8, 7.6, 0.6));
  const old = mirror({ ...play(t, DRINKING), seat: 26, feet: [[0.05, 0.4, 0], [0.05, 0.34, 0]], grab: [on(6), on(-5)], touch, smile: t < 3 || t > 5.4, blink: blink(time, 1) || (t > 4.2 && t < 5.2), hold: [fist, fist] });
  const near = Math.sin(time * 1.1);
  person(c, CAST.grandma, 25, y, K, { ...idle(time, 2), turn: -0.42, look: -0.1, nod: 0.06 + near * 0.04, seat: 25, feet: [[0.03, 0.36, 0], [0.03, 0.42, 0]], arms: [[-0.16, -0.6, 0.42], [-0.16, -0.62, 0.42]], open: "flat", smile: true }, "rgba(0,0,0,0)");
  const cup = (x: number, yy: number) => bowl(c, x, yy - 2, time);
  person(c, CAST.grandpa, xb, y, K, his ? carry(CAST.grandpa, old, cup) : old, "rgba(0,0,0,0)");
  person(c, CAST.girl, xa, y, K, his ? girl : carry(CAST.girl, girl, cup), SHADE);
  const [sx, sy] = grip(CAST.girl, girl, 0);
  at(c, xa, y, K, () => silk(c, sx - 4, sy + 2.4, time));
}

/** Морин хуур: (0, 0) — цараа голд нь, иш нь дээш */
function khuur(c: Ctx) {
  c.fillStyle = fade(c, -11, 0, 11, 0, "#c46a35", "#a8562c", "#7a3a1b");
  shape(c, "M-9 -13 L9 -13 L12 15 L-12 15 Z");
  c.fillStyle = "#ecc078";
  shape(c, "M-6.8 -10.6 L6.8 -10.6 L9.2 12.6 L-9.2 12.6 Z");
  c.fillStyle = "#6b3318";
  shape(c, "M-4 -4 Q-6.4 0 -4 4.6 Q-2.2 0.4 -4 -4 Z M4 -4 Q6.4 0 4 4.6 Q2.2 0.4 4 -4 Z");
  c.fillRect(-3.4, 6.4, 6.8, 1.4);
  line(c, "#5b2c16", 3, [0, -13], [0, -46]);
  // Морин толгой
  c.fillStyle = "#3f8f5a";
  shape(c, "M-3 -45 Q-4.6 -55 0 -58 L1.4 -62 L3.4 -58.4 Q8.4 -56 10.4 -50.6 L8 -48.4 Q4.4 -50.6 2.6 -50.4 L3 -45 Z");
  c.fillStyle = "#1a3a24";
  dot(c, 3.6, -55, 0.7);
  for (const [s, y] of [[-1, -41], [1, -38]]) line(c, "#5b2c16", 1.6, [s * 1.4, y], [s * 7, y - 0.6]);
  for (const x of [-1, 1]) line(c, "rgba(255,255,255,.9)", 0.5, [x, 7], [x, -42]);
}

/** Морин хуурч: баруун гараараа нумаа татаж, зүүн гараараа чавхдасаа дарна */
function fiddler(c: Ctx, t: number) {
  const y = GROUND + 3;
  const seat = 25;
  const bow = Math.sin(t * 2.5) * 0.8 + Math.sin(t * 5) * 0.2;
  const mood = Math.sin(t * 0.8);
  const [kx, ky, turn] = [3, -35, 0.17];
  const spot = (d: number, up: number) => [kx + Math.cos(turn) * d + Math.sin(turn) * up, ky + Math.sin(turn) * d - Math.cos(turn) * up] as const;
  const p: Pose = {
    turn: 0.08, seat, lean: bow * 0.025, nod: 0.08 + mood * 0.06, tilt: -0.06 + mood * 0.05, look: -0.05, smile: mood > 0, blink: mood < -0.3 || blink(t, 4),
    feet: [[0.26, 0.3, 0], [0.26, 0.3, 0]],
    grab: [[...spot(-19 + bow * 8, 3), 17], [...spot(1.6, 28 + Math.floor(loop(t * 1.6, 3)) * 3.4), 13]],
    hold: [(x, yy) => {
      c.save();
      c.translate(kx, ky);
      c.rotate(turn);
      khuur(c);
      c.restore();
      // Нум: хялгас нь чавхдасан дээгүүр
      line(c, "#f4ecdc", 1.1, [x - 1, yy + 1.4], [x + 40, yy + 5]);
      c.strokeStyle = "#6b3a1e";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(x - 3, yy);
      c.quadraticCurveTo(x + 18, yy - 3, x + 41, yy + 5);
      c.stroke();
    }, fist],
  };
  person(c, CAST.man, 0, y, K, p, "rgba(0,0,0,0)");
  for (let i = 0; i < 4; i++) {
    const k = loop(t / 3.6 + i / 4, 1);
    c.globalAlpha = Math.sin(k * Math.PI);
    note(c, 12 + Math.sin(k * 5 + i * 2) * 8 + i * 3, 40 - k * 34, 7.4, ["#8a2f34", "#2b6fb0", "#c9642a", "#3f8f5a"][i], i % 2 === 1);
    c.globalAlpha = 1;
  }
}

export const ahmad: Scene = {
  pose: 2.4,
  sky: (c, w) => {
    sky(c, w, "#e89a3c", "#ffcf80", "#fff0c4");
    glow(c, w * 0.24, 52, 52, "rgba(255,250,214,.95)", "rgba(255,236,170,0)");
    c.fillStyle = "#fff6d6";
    dot(c, w * 0.24, 52, 11);
    mountains(c, w, "#c98a4e", 38, 124, undefined, 93, 21);
    mountains(c, w, "#b5703a", 22, 92, undefined, 94, 8);
  },
  ground: (c, w) => {
    meadow(c, w, "#b98a3c", "#e6bd5a", "#bd8c3c");
    for (let i = 0, x = 8; x < w; i++, x += 46 + rand(i) * 62) tree(c, x, 97 + rand(i + 3) * 3, 46 + rand(i) * 24, LEAF_COLORS[(i * 2 + 1) % 4], ["#c9642a", "#c9a22a"][i % 2]);
    litter(c, w);
  },
  acts: [
    {
      w: 112,
      rank: 1,
      still: (c) => {
        // Цэцэрлэгийн сандал
        c.fillStyle = SHADE;
        dot(c, 12, GROUND + 3, 42, 4.4);
        for (const x of [-18, 42]) line(c, "#5b4a44", 2.8, [x, 60], [x, 85], [x - 1, GROUND + 3]);
        for (const [top, tall] of [[60.4, 5], [68, 5], [75.6, 4]]) {
          c.fillStyle = fade(c, 0, top, 0, top + tall, "#c98350", "#9c5c31");
          c.beginPath();
          c.roundRect(-24, top, 72, tall, 1.4);
          c.fill();
        }
        c.fillStyle = "#8a5230";
        c.beginPath();
        c.roundRect(-25, 84, 74, 4.4, 1.4);
        c.fill();
      },
      live: teaTime,
    },
    {
      w: 62,
      rank: 2,
      still: (c) => {
        c.fillStyle = SHADE;
        dot(c, 0, GROUND + 3, 22, 4);
        c.fillStyle = "#8a5230";
        c.fillRect(-11, 86, 3, 17);
        c.fillRect(8, 86, 3, 17);
        c.fillStyle = "#b5703f";
        c.fillRect(-13, 84.6, 26, 3.6);
      },
      live: fiddler,
    },
    // Цайтай намхан ширээ
    {
      w: 40,
      rank: 3,
      still: (c) => {
        c.fillStyle = SHADE;
        dot(c, 0, GROUND + 2, 21, 3.2);
        c.fillStyle = "#c9541f";
        c.fillRect(-16, 90, 2.6, 12);
        c.fillRect(13.4, 90, 2.6, 12);
        c.fillStyle = "#e8742c";
        c.beginPath();
        c.roundRect(-18, 86, 36, 6, 1.6);
        c.fill();
        line(c, "#ffd34d", 0.7, [-15.6, 89.2], [15.6, 89.2]);
        // Домбо, аяга
        c.fillStyle = "#b8762f";
        shape(c, "M-13 86 L-14 73 Q-14 69 -11.4 67.8 L-11.4 65 L-6.4 65 L-6.4 67.8 Q-3.8 69 -3.8 73 L-5 86 Z");
        c.fillStyle = "#e8b04a";
        for (const y of [71, 77, 82.6]) c.fillRect(-13.8, y, 9.8, 1.3);
        c.strokeStyle = "#b8762f";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-4.6, 74);
        c.quadraticCurveTo(0, 73, 0.6, 68);
        c.stroke();
        for (const x of [4.6, 12]) {
          c.fillStyle = "#ffffff";
          shape(c, `M${x - 3} 81.6 Q${x - 2.4} 86 ${x} 86 Q${x + 2.4} 86 ${x + 3} 81.6 Z`);
          c.fillStyle = "#e6c9a0";
          dot(c, x, 81.7, 3, 0.8);
        }
      },
      live: (c, t) => {
        steam(c, 4.6, 80, 15, t);
        steam(c, 12, 80, 15, t + 1);
      },
    },
    { w: 86, rank: 4, still: (c) => ger(c, 0, 97, 80, false) },
    // Эмээтэйгээ хөтлөлцсөн ач хүү
    {
      w: 58,
      rank: 5,
      live: (c, t) => {
        const y = GROUND + 2;
        const palm = [1, y - 26 + Math.sin(t * 1.7) * 0.8] as const;
        person(c, CAST.grandma, -13, y, K, { ...idle(t, 5), turn: 0.2, look: 0.2, nod: 0.08, grab: [null, toward(-13, y, K, ...palm)], hold: [null, fist], smile: true }, SHADE);
        person(c, CAST.boy, 14, y + 1, K, { ...idle(t, 6), turn: -0.16, arms: [null, waving(t)], grab: [toward(14, y + 1, K, ...palm), null], hold: [fist, null], open: true, smile: true }, SHADE);
      },
    },
  ],
  front: falling,
};

// ================= Чингис хааны өдөр — сүлд тугтай дайчдын цуваа, үхэр хөллөсөн гэр тэрэг, бүргэд, алтан нар =================

const MARCH = 34;
/** Үхэр тэргэн дээрх гэр; go — явсан зай, хэмжээ нь хүмүүстэй адил нэгжтэй */
function gerCart(c: Ctx, t: number, go: number) {
  const pull = { kind: "walk" as const, phase: go / (STRIDE.walk * 0.94) };
  c.fillStyle = "rgba(30,40,40,.26)";
  dot(c, 0, 2, 96, 7);
  dot(c, 166, 2, 78, 6);
  // Цаад хоёр үхэр
  for (const x of [126, 204]) at(c, x + 9, -7, 0.95, () => drawOx(c, { ...pull, phase: pull.phase + x * 0.013 + 0.3 }));
  line(c, "#5b3a20", 4, [60, -26], [216, -48]);
  ger(c, 0, -28, 138, false);
  banner(c, -58, -30, 82, t, "#3a3338", "#1f1b1e");
  line(c, "#a8262f", 1.1, [94, -96], [130, -66], [168, -58]);
  person(c, CAST.warrior, 66, -30, 1, { ...idle(t, 4), turn: 0.8, arms: [[-0.05, -0.34, 0.6], [-0.05, -0.34, 0.6]], hold: [fist, fist] }, "rgba(0,0,0,0)");
  c.fillStyle = fade(c, 0, -31, 0, -22, "#a8703f", "#6b4326");
  c.beginPath();
  c.roundRect(-84, -31, 166, 8, 2);
  c.fill();
  for (const x of [-56, 0, 56]) {
    c.save();
    c.translate(x, -17);
    c.rotate(go / 17);
    c.strokeStyle = "#4a2f1a";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, 16, 0, TAU);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI;
      c.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
      c.lineTo(-Math.cos(a) * 16, -Math.sin(a) * 16);
    }
    c.stroke();
    c.fillStyle = "#d9a441";
    dot(c, 0, 0, 3.6);
    c.restore();
  }
  for (const x of [126, 204]) at(c, x, 0, 1, () => drawOx(c, { ...pull, phase: pull.phase + x * 0.013 }, x > 150 ? { body: "#8a6a4c", dark: "#5b4230", light: "#e6d3b4", legs: "#6f543c", hoof: "#2a2019" } : undefined));
}

const HOST: [Look, keyof typeof HORSES, "white" | "black" | null][] = [
  [CAST.warrior, "black", "black"],
  [CAST.warrior, "grey", "white"],
  [CAST.warrior, "bay", null],
  [CAST.warrior, "dun", "white"],
  [CAST.warrior, "chestnut", null],
];

export const chinggisHaan: Scene = {
  pose: 3,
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
  acts: [],
  back: (c, w, t, { card }) => {
    if (card) rays(c, w * 0.5, 72, 110, 18, "255,214,110", t * 0.07);
    for (let i = 0; i < 1 + Math.floor(w / 700); i++) {
      const [x, y, right] = orbit(t, w * (0.35 + i * 0.4), 21, Math.min(150, w * 0.28), 6, 20 + i * 3, i * 0.4);
      at(c, x, y, 0.44, () => drawEagle(c, t + i), !right);
    }
  },
  front: (c, w, t) => {
    const go = t * MARCH;
    // Нэг л бүлэг багтах өргөн туузны хоосон зайг манлайн гурван морьтон дүүргэнэ (stream)
    const van = w > 720 && w < 1122 ? HOST.slice(1, 4) : [];
    const items: [number, (x: number) => void][] = [...HOST, ...van].map(([look, coat, carried], i) => [
      i < HOST.length ? 560 - i * 62 : 410 + w / 2 + (HOST.length + 1 - i) * 62,
      (x) => {
        const near = i % 2;
        const k = near ? 0.62 : 0.56;
        at(c, x, GROUND + (near ? 11 : 3), k, () => {
          c.fillStyle = "rgba(30,40,40,.26)";
          dot(c, 0, 1, 48, 5.4);
          const standard = (hx: number, hy: number) => {
            line(c, "#8a5a34", 2.6, [hx - 2, hy + 38], [hx + 1, hy - 4]);
            banner(c, hx + 1, hy - 2, 58, t + i, ...(carried === "black" ? (["#3a3338", "#1f1b1e"] as const) : []));
          };
          rider(c, look, coat, { phase: go / (STRIDE.walk * k) + i * 0.29, kind: "walk" }, { ...(carried ? bearing(t, i, standard) : {}), look: Math.sin(t * 0.6 + i) * 0.1, blink: blink(t, i) });
        });
      },
    ]);
    // Цаад эгнээ нь түрүүлж зурагдана
    const far = items.filter((_, i) => i % 2 === 0);
    items.splice(0, items.length, ...far, ...items.filter((item) => !far.includes(item)));
    items.push([92, (x) => at(c, x, GROUND + 8, 0.56, () => gerCart(c, t, go / 0.56))]);
    stream(w, t, MARCH, items, 640, 130);
  },
};
