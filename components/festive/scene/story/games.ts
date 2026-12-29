import { drawHorse, HORSES, STRIDE } from "@/components/festive/scene/animals";
import { sabre, STEPPE } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { blend, blink, cheering, fist, gallop, idle, play, rider, walking } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, ease, fade, line, loop, mix, poly, pulse, rand, replay, shape, TAU, tone, veil, type Box, type Ctx, type Pt } from "@/components/festive/scene/pen";
import type { Look, Pose } from "@/components/festive/scene/people";
import { banner, flag, ger, grass, pole, rays, smoke, twinkle } from "@/components/festive/scene/props";
import { GROUND, K, person, stream, type Scene } from "@/components/festive/scene/scene";
import { archer, DANCE, flowers, FLIGHT, JOCKEYS, LOOSED, SHOOT, targets } from "@/components/festive/scene/summer";
import { silk } from "@/components/festive/scene/winter";
import { ROLE } from "@/components/festive/scene/story/cast";
import { cloth, crowd, horseman, main, plank, SHADE, side, stand, summer, throne, type Member } from "@/components/festive/scene/story/kit";

// Түүхийн бүлгүүд: эрийн гурван наадам (1639 оны даншгаас өнөөг хүртэл).

const NONE = "rgba(0,0,0,0)";

// ================= Бөх =================

const bare = (look: Look): Look => ({ ...look, hat: undefined });
const RED = bare(CAST.wrestlerRed);
const BLUES: readonly Look[] = [bare(CAST.wrestlerBlue), { ...bare(CAST.wrestlerBlue), main: "#1f9a6a", dark: "#13704a" }, { ...bare(CAST.wrestlerBlue), main: "#7a4fd0", dark: "#56339a" }];

// Барилдааны гол мөчүүд (баруун тийш харсан хүнд)
const READY: Pose = { turn: 0.84, bow: 0.42, squat: 0.14, nod: -0.26, touch: 0, arms: [[0.12, -0.24, 0.66], [0.12, -0.24, 0.66]], feet: [[0.1, -0.24, 0], [0.1, 0.24, 0]], open: true };
const GRIP: Pose = { ...READY, bow: 0.56, squat: 0.13, nod: 0, touch: 1, feet: [[0.1, -0.34, 0], [0.1, 0.16, 0]], open: false };
const PUSH: Pose = { ...GRIP, bow: 0.66, squat: 0.1, feet: [[0.1, -0.46, 0.02, 0.4], [0.1, 0.2, 0]] };
const PULL: Pose = { ...GRIP, bow: 0.44, squat: 0.2, feet: [[0.1, -0.2, 0], [0.1, 0.36, 0]] };
const LIFT: Pose = { ...GRIP, bow: 0.1, squat: 0.06, nod: -0.1, twist: 0.2, feet: [[0.08, -0.1, 0], [0.08, 0.42, 0.1, 0.4]] };
const SLAM: Pose = { ...GRIP, bow: 0.86, squat: 0.14, nod: -0.2, twist: 0.36, feet: [[0.1, -0.3, 0.02, 0.5], [0.1, 0.36, 0]] };
const PROUD: Pose = { turn: 0.5, bow: -0.06, nod: -0.06, touch: 0, arms: [[0.5, 0.66, 0.1], [0.5, 0.66, 0.1]], feet: [[0.14, 0, 0], [0.14, 0, 0]], open: true };
const ARCH: Pose = { turn: 0.4, touch: 0, arms: [[0.4, -0.5, 0.2], [0.94, 0.3, 0.06]], feet: [[0.12, 0, 0], [0.12, 0, 0]], open: "flat" };
const DOWN: Pose = { ...GRIP, bow: 0.1, squat: 0.06, touch: 0, arms: [[0.7, 0.3, 0.3], [0.7, 0.2, 0.2]], feet: [[0.1, 0.3, 0.16, 0.2], [0.1, 0.04, 0.05, 0.3]], open: true };
const KNEE: Pose = { turn: 0.84, bow: 0.5, squat: 0.5, nod: 0.2, touch: 0, arms: [[0.06, -0.8, 0.4], [0.06, -0.8, 0.4]], feet: [[0, -0.46, 0.1, 1.2], [0.04, 0.2, 0]] };
const BOWED: Pose = { turn: 0.84, bow: 0.4, nod: 0.24, touch: 0, arms: [[0.1, -0.86, 0.2], [0.1, -0.86, 0.2]] };
const MATCH = 14;
const [THROWN, LANDED, RISES, UNDER, DANCES, ANEW] = [4.2, 4.8, 5.5, 7, 8.8, 12.6];
const WINS: [number, Pose][] = [[0, READY], [0.9, GRIP], [1.6, PUSH], [2.3, PULL], [3, PUSH], [3.6, PULL], [THROWN, LIFT], [LANDED, SLAM], [5.2, SLAM], [6, PROUD], [6.7, PROUD], [UNDER, ARCH], [8.5, ARCH], [DANCES, DANCE[0][1]], [ANEW, DANCE[0][1]], [13.4, READY]];
const FALLS: [number, Pose][] = [[0, READY], [0.9, GRIP], [1.6, PULL], [2.3, PUSH], [3, PULL], [3.6, PUSH], [THROWN, DOWN], [5.1, DOWN], [6, KNEE], [6.4, KNEE], [UNDER, BOWED]];
/** Бөхийн барилдаан: барьцалдаж, түлхэлцээд, өргөж хаяна; ялагдсан нь тахимаа өгч, түрүүлсэн нь дэвнэ. Унах мөчөөс хойшхи секундийг буцаана */
function match(c: Ctx, time: number, x: number, y: number, k: number, first = 0) {
  const t = loop(time, MATCH);
  const rival = BLUES[(Math.floor(time / MATCH) + (t > ANEW ? 1 : 0) + first) % BLUES.length];
  const gap = mix(62, 50, during(t, 0.2, 0.9));
  const push = pulse(t, 1.2, 3.9, 0.4) * Math.sin(t * 2.7) * 5;
  const wx = x - 25 * k + push * k + during(t, 8.4, 9.2) * 25 * k * (1 - during(t, ANEW, 13.3));
  const grab = (p: Pose, high: number): Pose => ({ ...p, grab: [[gap * 0.68, -66 + high, 8], [gap * 0.76, -60 + high, -8]] });
  // Хаягдаж байгаа нь: биеийнхээ голоор эргэж, нуруугаараа унана
  const loser = () => {
    if (t > ANEW) {
      const come = clamp((t - ANEW) / 1.1);
      veil(c, clamp(come * 2.4), (c) => at(c, x + (25 + (1 - ease(come)) * 46) * k, y, k, () => person(c, rival, 0, 0, 1, come < 1 ? { ...walking(rival, 1, come * 46), bow: 0.2, arms: READY.arms } : READY, SHADE.grass), true));
      return;
    }
    if (t < UNDER) {
      const q = clamp((t - THROWN) / (LANDED - THROWN));
      const lie = ease(q) * (1 - during(t, RISES, 6.1));
      const up = Math.sin(q * Math.PI) * 15 + during(t, 3.9, THROWN) * (1 - q) * 7;
      const bx = x + (25 + lie * 20) * k + push * k;
      c.fillStyle = SHADE.grass;
      dot(c, bx, y + 1, (16 + lie * 20) * k, 4.6 * k);
      c.save();
      c.translate(bx, y - (48 - 37 * lie + up) * k);
      c.rotate(lie * 1.42);
      c.scale(-k, k);
      person(c, rival, 0, 48, 1, { ...grab(play(t, FALLS), -3), blink: lie > 0.5 || blink(time, 3) }, NONE);
      c.restore();
      return;
    }
    // Тахимаа өгнө: түрүүлсэн бөхийн гар доогуур бөхийн гарна
    const q = clamp((t - UNDER) / (DANCES - UNDER));
    if (q < 1) veil(c, clamp((1 - q) * 5), (c) => at(c, x + (42 - q * 128) * k, y - 2, k, () => person(c, rival, 0, 0, 1, { ...BOWED, walk: q * 2.4, pace: 1, bow: 0.3 + pulse(q, 0.2, 0.66, 0.16) * 0.44, arms: undefined }, SHADE.grass), true));
  };
  const winner = () => {
    const dance = t > DANCES && t < ANEW;
    const p: Pose = dance ? { ...play(t - DANCES, DANCE), open: "flat", smile: t > 9.6 } : { ...grab(play(t, WINS), 0), smile: t > 5.6, shout: t > THROWN && t < 5.2 };
    person(c, RED, wx + (dance ? Math.sin(((t - DANCES) / 3.8) * TAU) * 5 : 0), y, k, { ...p, blink: blink(time) }, SHADE.grass);
  };
  loser();
  winner();
  // Газар доргиж, тоос манарна
  const hit = t - LANDED;
  if (hit > -0.06 && hit < 0.9) {
    const q = clamp((hit + 0.06) / 0.96);
    for (let i = 0; i < 16; i++) {
      c.fillStyle = `rgba(232,222,186,${(0.34 + rand(i + 5) * 0.4) * (1 - q)})`;
      dot(c, x + (45 + (rand(i + 9) - 0.5) * 96 * (0.7 + q * 0.7)) * k, y - (1 + rand(i) * 22 * q) * k, (2 + rand(i + 2) * 3 + q * 9) * k, (1.6 + rand(i + 2) * 2 + q * 6) * k);
    }
  }
  return hit;
}
/** Цаана барилдаж байгаа хос: нэг түлхэлцээнийх нь кадрыг хадгалж хуулна */
const PAIR: Box = [-54, -100, 54, 8];
const pair = (c: Ctx, id: string, a: Look, b: Look, x: number, y: number, k: number, t: number) =>
  replay(c, id, x, y, k, t / 2.6, PAIR, (own, q) => {
    const s = Math.sin(q * TAU);
    const p = (n: number): Pose => ({ ...blend(PULL, PUSH, 0.5 + n * s * 0.5), grab: [[34, -66, 8], [38, -60, -8]], touch: 1 });
    at(own, 25 + s * 4, 0, 1, () => person(own, b, 0, 0, 1, p(-1), SHADE.grass), true);
    person(own, a, -25 + s * 4, 0, 1, p(1), SHADE.grass);
  });
/** Бөхийн малгай барьсан засуул */
function second(c: Ctx, t: number, look: Look, x: number, y: number, k: number, turn: number, color: string, joy: number, i: number) {
  const s = turn < 0 ? 1 : 0;
  const arms: Pose["arms"] = s ? [[0.2, mix(-0.7, 0.8, joy), mix(0.4, 0.1, joy)], [0.02, -0.4, 0.56]] : [[0.02, -0.4, 0.56], [0.2, mix(-0.7, 0.8, joy), mix(0.4, 0.1, joy)]];
  const hat = (hx: number, hy: number) => at(c, hx, hy + 1, 0.9, () => {
    c.fillStyle = color;
    shape(c, "M-8 0 Q-6 -8 0 -13 Q6 -8 8 0 Z");
    c.fillStyle = "#3a2618";
    c.beginPath();
    c.roundRect(-9, -2, 18, 4.6, 2);
    c.fill();
    c.fillStyle = "#ffcf4a";
    dot(c, 0, -13.4, 1.6);
  });
  person(c, look, x, y, k, { ...idle(t, i), turn, arms, open: true, hold: s ? [null, hat] : [hat, null], shout: joy > 0.4, smile: true }, SHADE.grass);
}
/** Арын үзэгчид бүхэл өргөнөөр; бүгд нэг хэмжээтэй — хадгалсан кадрууд нь дахин ашиглагдана (replay) */
const PUBLIC: readonly Look[] = [CAST.man, CAST.lady, ROLE.summerRed, CAST.grandpa, CAST.woman, CAST.youthBlue, ROLE.summerBlue, CAST.grandma, CAST.ladyMint, ROLE.summerGreen];
const audience = (w: number, y: number, k: number, gap: number): Member[] => Array.from({ length: Math.ceil(w / gap) + 1 }, (_, i) => [PUBLIC[(i * 7) % PUBLIC.length], w / 2 + (i - Math.ceil(w / gap) / 2) * gap, y + (i % 2) * 2, k]);

/** 512, 1024 бөхийн барилдаан: голд нь барилдаж, цаана нь олон хос, үзэгчид */
const wrestling: Scene = {
  pose: 4.55,
  ...summer({ deco: (c, w) => { c.fillStyle = "rgba(255,255,255,.55)"; for (let x = 0; x < w; x += 9) c.fillRect(x, 103.4, 5, 0.8); } }),
  acts: [
    side(2, 50, { live: (c, t) => pair(c, "boh3", CAST.wrestlerRed, BLUES[1], 0, GROUND + 6, 0.6, t + 1) }),
    main(200, {
      live: (c, t, { flag: image }) => {
        pole(c, 0, 96, 84, 1.5);
        flag(c, image, 0, 13, 34, t);
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) banner(c, s * (10 + i * 7.6), 95 + (i % 2) * 2, 50 - i * 2, t + i * 0.3 + s);
        pair(c, "boh1", CAST.wrestlerRed, BLUES[2], -72, GROUND - 3, 0.44, t);
        pair(c, "boh2", CAST.wrestlerBlue, BLUES[1], 72, GROUND - 3, 0.44, t + 0.9);
        const hit = loop(t, MATCH) - LANDED;
        const joy = clamp(hit * 3) * (1 - during(hit, 3, 3.6));
        second(c, t, ROLE.summerBlue, -82, GROUND + 11, 0.74, 0.5, "#c92f3e", joy, 2);
        second(c, t, CAST.grandpa, 82, GROUND + 11, 0.74, -0.5, "#2f5fb0", 0, 3);
        match(c, t, 0, GROUND + 13, 0.84);
      },
    }),
    side(1, 50, { live: (c, t) => pair(c, "boh4", BLUES[0], CAST.wrestlerRed, 0, GROUND + 6, 0.6, t) }),
  ],
  back: (c, w, t) => crowd(c, t, audience(w, 93, 0.3, 11), "clap"),
};

// ================= 1639 оны даншиг =================

/** Өнгөлөг асар: (x, y) — голын газар, w — өргөн, h — өндөр */
function pavilion(c: Ctx, x: number, y: number, w: number, h: number, a: string, b: string, t: number, open = true) {
  at(c, x, y, 1, () => {
    const eave = -h * 0.66;
    c.fillStyle = SHADE.grass;
    dot(c, 0, 0, w * 0.6, 3);
    if (!open) { c.fillStyle = fade(c, -w / 2, 0, w / 2, 0, "#ffffff", "#f2ead8", "#cfc4ae"); poly(c, [[-w * 0.42, eave], [w * 0.42, eave], [w * 0.46, 0], [-w * 0.46, 0]]); c.fillStyle = tone(a, -0.3); poly(c, [[-w * 0.08, 0], [0, eave], [w * 0.08, 0]]); }
    else for (const s of [-1, 1]) line(c, "#c2303a", 1.8, [s * w * 0.42, 0], [s * w * 0.42, eave]);
    c.fillStyle = fade(c, -w / 2, 0, w / 2, 0, tone(a, 0.1), a, tone(a, -0.24));
    shape(c, `M${-w / 2} ${eave} Q${-w * 0.2} ${-h * 0.76} 0 ${-h} Q${w * 0.2} ${-h * 0.76} ${w / 2} ${eave} Z`);
    c.fillStyle = b;
    for (const [p, q] of [[-0.3, -0.12], [0.12, 0.3]]) shape(c, `M${w * p} ${eave} Q${w * p * 0.4} ${-h * 0.8} 0 ${-h} Q${w * q * 0.4} ${-h * 0.8} ${w * q} ${eave} Z`);
    // Салхинд хийсэх хормойвч
    const n = Math.max(6, Math.round(w / 7));
    for (let i = 0; i < n; i++) {
      const dx = -w / 2 + (i * w) / n;
      c.fillStyle = i % 2 ? b : a;
      shape(c, `M${dx} ${eave - 0.4} H${dx + w / n} V${eave + 4} L${dx + w / n / 2 + Math.sin(t * 3 + i) * 0.7} ${eave + 7.6} L${dx} ${eave + 4} Z`);
    }
    c.fillStyle = "#ffcf4a";
    dot(c, 0, -h - 1.4, 2);
  });
}
/** Ширээт цагаан нуур: бага Занабазарын өмнө бөх барилдаж, түрүүлсэн морь хадагтай зогсоно */
const danshig: Scene = {
  pose: 4.6,
  ...summer({
    deco: (c, w) => {
      // Нуур
      c.fillStyle = fade(c, 0, 90, 0, 99, "#cfeaff", "#5fa8e0");
      c.beginPath();
      c.moveTo(0, 91);
      c.lineTo(w, 91);
      for (let x = w; x >= -6; x -= 6) c.lineTo(x, 98 + Math.sin(x / 26) * 1.2);
      c.fill();
      flowers(c, w);
    },
  }),
  acts: [
    side(1, 52, { live: (c, t) => { pavilion(c, 0, 99, 46, 44, "#3a86d0", "#ffffff", t, false); crowd(c, t, [[ROLE.nobleGreen, -10, GROUND + 9, 0.68, 0.6], [ROLE.lama, 13, GROUND + 11, 0.68, 0.6]], "clap"); } }),
    main(202, {
      live: (c, t) => {
        pavilion(c, 74, 98, 38, 36, "#2f8a6a", "#ffe08a", t + 1, false);
        pavilion(c, 30, 97, 30, 28, "#c2404a", "#ffffff", t + 2, false);
        // Суудал дээрх хүү: 1639 онд дөрвөн настай
        plank(c, -66, GROUND + 3, 52, 11, "#a86a38");
        throne(c, -66, GROUND - 8, 0.62, "#f0b43c");
        const joy = clamp((loop(t, MATCH) - LANDED) * 3) * (1 - during(loop(t, MATCH), 8, 8.6));
        person(c, ROLE.zanabazarBoy, -66, GROUND - 6, 0.74, { ...idle(t, 1), turn: 0.3, seat: 24, feet: [[0.03, 0.3, 0], [0.03, 0.3, 0]], smile: joy > 0.3, arms: joy > 0.3 ? cheering(t) : [[0.02, -0.5, 0.44], [0.02, -0.5, 0.44]], open: true }, NONE);
        pavilion(c, -66, GROUND + 2, 58, 98, "#f0b43c", "#c2303a", t);
        crowd(c, t, [[ROLE.highLama, -95, GROUND + 7, 0.68, 0.5], [ROLE.nobleBlue, -38, GROUND + 1, 0.62, 0.5]], joy > 0.3 ? "clap" : "listen");
        // Магнайлсан морь хүзүүндээ хадагтай
        at(c, 74, GROUND + 5, 0.56, () => {
          c.fillStyle = SHADE.grass;
          dot(c, 0, 1, 46, 5);
          drawHorse(c, HORSES.grey, { phase: t * 0.1, kind: "stand" }, (bit: Pt) => {
            const sway = Math.sin(t * 2.2) * 1.6;
            at(c, bit[0] - 15, bit[1] + 6, 1, () => {
              c.fillStyle = "#2f86e0";
              shape(c, "M-9 -13 Q1 -5 9 6 L5 11 Q-4 1 -13 -7 Z");
              c.fillStyle = "#5ab4ff";
              shape(c, `M3 5 Q9 7 8 13 L${9 + sway} 38 L${2 + sway} 40 L2 13 Z`);
              c.fillStyle = "#3f9bf0";
              shape(c, `M2 6 L6 13 L${1 + sway * 0.7} 33 L${-5 + sway * 0.7} 32 L-1 12 Z`);
            });
            line(c, "#a8262f", 1, bit, [bit[0] - 10, bit[1] + 30], [bit[0] - 34, bit[1] + 44]);
          });
        }, true);
        person(c, ROLE.lamaYoung, 88, GROUND + 11, 0.72, { ...idle(t, 4), turn: -0.5, smile: true, arms: [[0.02, -0.3, 0.52], [0.24, mix(-0.7, 0.8, joy), 0.2]], hold: [fist, null], open: true }, SHADE.grass);
        match(c, t, 14, GROUND + 12, 0.74, 1);
      },
    }),
    side(2, 52, { live: (c, t) => horseman(c, ROLE.herderRed, "bay", 0, GROUND + 7, 0.58, 0, { kind: "stand", flip: true, pose: { smile: true, blink: blink(t, 4), arms: [[-0.05, -0.36, 0.56], [0.3, 0.8 + Math.sin(t * 5) * 0.06, 0.1]], open: true } }) }),
  ],
  mid: (c, w, t) => { c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i < w / 16; i++) { const q = loop(rand(i) + t * 0.05, 1); const x = q * (w + 20) - 10; c.moveTo(x, 93 + rand(i + 3) * 4); c.lineTo(x + 7, 93 + rand(i + 3) * 4); } c.stroke(); },
};

// ================= 1772: арван засгийн наадам =================

const BANNERS = ["#d8303c", "#f2b93c", "#2f76c4", "#2f9a5a", "#ffffff", "#8a4fc0", "#e8743a", "#1f9ab0", "#c23a7a", "#24407a"] as const;
/** Хошууны туг: дөлөн хормойтой */
function pennant(c: Ctx, x: number, y: number, h: number, color: string, t: number) {
  line(c, "#8a5a30", 1.8, [x, y], [x, y - h]);
  c.fillStyle = "#ffcf4a";
  dot(c, x, y - h - 1.4, 1.8);
  const sway = (q: number) => Math.sin(t * 4 - q * 4 + x) * 2 * q;
  c.fillStyle = "#ffe08a";
  poly(c, [[x, y - h + 1], [x + 21, y - h + 9 + sway(1)], [x + 15, y - h + 12 + sway(0.7)], [x + 19, y - h + 17 + sway(0.9)], [x + 12, y - h + 18 + sway(0.6)], [x + 13, y - h + 24 + sway(0.6)], [x, y - h + 25]]);
  c.fillStyle = color;
  poly(c, [[x, y - h + 3], [x + 16, y - h + 9 + sway(0.8)], [x + 11, y - h + 12 + sway(0.5)], [x + 14, y - h + 16 + sway(0.7)], [x + 9, y - h + 18 + sway(0.4)], [x, y - h + 22]]);
}
/** Овоо: чулуу, хадагтай моддын бөөгнөрөл */
function ovoo(c: Ctx, y: number, w: number, t: number) {
  c.fillStyle = SHADE.grass;
  dot(c, 0, y + 1, w * 0.62, 5);
  const top = y - w * 0.56;
  // Оройн мод, хадаг
  for (let i = 0; i < 9; i++) line(c, i % 2 ? "#6b4424" : "#8a5a30", 1.6, [(i - 4) * 2.2, top + 8], [(i - 4) * 5.4, top - 26 + Math.abs(i - 4) * 3.4]);
  line(c, "#7a4e2c", 2.4, [0, top + 8], [0, top - 34]);
  c.fillStyle = "#ffcf4a";
  shape(c, `M-2.6 ${top - 34} L0 ${top - 43} L2.6 ${top - 34} Z`);
  for (let i = 0; i < 11; i++) {
    const [x, py] = [(i - 5) * 4, top - 20 + Math.abs(i - 5) * 3.4];
    const s = Math.sin(t * 3 + i * 1.3) * 3;
    c.strokeStyle = ["#2f8fe8", "#5ab0ff", "#1f6fd0", "#ffffff", "#ffd23f"][i % 5];
    c.lineWidth = 2;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, py);
    c.quadraticCurveTo(x + 7 + s, py + 5, x + 9 + s * 1.6, py + 15 + (i % 3) * 3);
    c.stroke();
  }
  // Чулуу
  replay(c, "ovoo", 0, y, 1, 0, [-w * 0.68, -w * 0.66, w * 0.68, 6], (own) => {
    for (let row = 0; row < 8; row++) {
      const half = mix(w * 0.12, w * 0.52, row / 7);
      const n = Math.round(half / 3.4);
      for (let i = 0; i <= n; i++) {
        const [px, py] = [-half + (i / n) * half * 2 + (rand(row * 9 + i) - 0.5) * 2, -w * 0.56 + 6 + row * ((w * 0.56 - 8) / 7)];
        own.fillStyle = "#5f6572";
        dot(own, px + 0.6, py + 1, 5, 4);
        own.fillStyle = ["#a2a8b5", "#8a909e", "#b9bec9", "#7d8492"][Math.floor(rand(row * 7 + i * 3) * 4)];
        dot(own, px, py, 4.8, 3.6, rand(i + row));
      }
    }
  });
}
const PILGRIMS: readonly Look[] = [ROLE.lama, ROLE.nobleBlue, ROLE.herderGreen, ROLE.lamaOld, ROLE.noblePurple, ROLE.summerRed, ROLE.lamaYoung, ROLE.nobleGreen];
/** Хэнтий уулыг тахина: арван хошуу тугаа барин цугларч, овоогоо нар зөв тойрно */
const arvan: Scene = {
  pose: 3,
  ...summer({ sky: ["#1f70d4", "#86c6f6", "#fff0cc"], far: ["#6f93c4", 74, 190, "#f4f8ff"], near: ["#3f7a56", 26, 92], seed: 7, deco: (c, w) => flowers(c, w) }),
  acts: [
    side(1, 54, { live: (c, t) => horseman(c, ROLE.nobleGreen, "grey", 0, GROUND + 7, 0.6, 0, { kind: "stand", pose: { blink: blink(t, 2) } }) }),
    main(204, {
      live: (c, t) => {
        BANNERS.forEach((color, i) => { const s = i < 5 ? -1 : 1; const n = i % 5; pennant(c, s < 0 ? -98 + n * 13 : 34 + n * 13, 96 + (n % 2) * 2, 58 + (n % 2) * 5, color, t); });
        // Нар зөв: наад талдаа зүүн тийш явна
        const ring = PILGRIMS.map((look, i) => { const a = (i / PILGRIMS.length) * TAU - t * 0.22; return { look, i, x: Math.sin(a) * 82, near: Math.cos(a), turn: Math.atan2(-Math.cos(a), Math.sin(a)) / (Math.PI / 2) }; }).sort((a, b) => a.near - b.near);
        const walk = (front: boolean) => {
          for (const { look, i, x, near, turn } of ring) {
            if (near > 0 !== front) continue;
            const k = 0.62 + near * 0.08;
            const p: Pose = { turn, walk: t * 0.62 + i * 0.3, pace: 0.8, nod: 0.08, blink: blink(t, i) };
            person(c, look, x, GROUND + 3 + near * 11, k, i % 3 === 1 ? { ...p, arms: [[0, -0.2, 0.56], [0, -0.2, 0.56]], open: "flat", hold: Math.abs(turn) < 1.5 ? [null, (hx, hy) => silk(c, hx - 1, hy + 1, t + i)] : undefined } : { ...p, pray: true }, SHADE.grass);
          }
        };
        walk(false);
        for (const s of [-1, 1]) { smoke(c, s * 30, GROUND - 4, 40, t + s, "236,240,246"); c.fillStyle = "#6b4a2e"; poly(c, [[s * 30 - 5, GROUND - 6], [s * 30 + 5, GROUND - 6], [s * 30 + 3, GROUND + 2], [s * 30 - 3, GROUND + 2]]); }
        ovoo(c, GROUND + 4, 62, t);
        walk(true);
      },
    }),
    side(2, 54, { live: (c, t) => horseman(c, ROLE.nobleBlue, "chestnut", 0, GROUND + 7, 0.6, 0, { kind: "stand", flip: true, pose: { blink: blink(t, 5) } }) }),
  ],
  back: (c, w, t) => rays(c, w / 2, 30, 90, 14, "255,244,196", t * 0.05),
};

// ================= 1922–1925: цэргийн наадам =================

const REIN = [-0.05, -0.36, 0.56] as const;
const CARRY: Pose = { bow: 0.12, nod: -0.12, arms: [[0.1, 0.1, 0.5], REIN] };
const RAISED: Pose = { bow: 0, nod: -0.06, twist: -0.36, arms: [[0.3, 0.7, -0.2], REIN] };
const CUT: Pose = { bow: 0.36, twist: 0.26, lean: 0.06, shout: true, arms: [[0.06, -0.3, 0.86], REIN] };
const AFTER: Pose = { bow: 0.3, twist: 0.36, arms: [[-0.1, -0.7, 0.2], REIN] };
/** Эгнүүлэн шаасан бургас: cut — цавчуулснаас хойшхи секунд, grown — дахин босгож байгаа нь (0–1) */
function willow(c: Ctx, x: number, y: number, cut: number, t: number, i: number, grown: number) {
  c.fillStyle = SHADE.dry;
  dot(c, x, y, 7, 1.8);
  c.fillStyle = "#8a6238";
  poly(c, [[x - 4, y], [x - 2.4, y - 5], [x + 2.4, y - 5], [x + 4, y]]);
  const twig = (from: number, to: number) => {
    // Гурван нарийн мөчир дээшээ дэлгэрнэ; навч нь доош унжина
    for (const [lean, short] of [[-0.16, 5], [0, 0], [0.17, 7]] as const) {
      const end = Math.min(from, to + short);
      if (end >= from) continue;
      const sway = (q: number) => q * -lean + Math.sin(t * 2.2 + i) * 1.4 * (q / 52) ** 2;
      line(c, "#8a7a34", 1.5, [sway(from), from], [sway((from + end) / 2), (from + end) / 2], [sway(end), end]);
      for (let q = -12; q > end; q -= 3.4) {
        if (q > from) continue;
        const s = Math.round(q / 3.4) % 2 ? 1 : -1;
        c.fillStyle = s > 0 ? "#a6d05c" : "#6fa83e";
        shape(c, `M${sway(q)} ${q} q${s * 3.4} ${-0.6} ${s * 4.6} ${5.6} q${-s * 3.6} ${-1.4} ${-s * 4.6} ${-5.6} Z`);
      }
    }
  };
  at(c, x, y, 1, () => twig(-4, cut < 0 ? mix(-27, -56, grown) : -27));
  if (cut < 0 || cut > 1.6) return;
  // Тасарсан хэсэг нь эргэлдэн унана
  c.save();
  c.globalAlpha = 1 - clamp((cut - 1.1) / 0.5);
  c.translate(x + cut * 26, y - 40 - Math.sin(Math.min(1, cut * 1.6) * Math.PI) * 14 + Math.min(1, cut * 1.1) ** 2 * 37);
  c.rotate(Math.min(1.5, cut * 3.4));
  c.translate(0, 40);
  twig(-27, -56);
  c.restore();
  if (cut < 0.3) { c.fillStyle = "#fffbe0"; twinkle(c, x, y - 28, 11, 1 - cut / 0.3); }
}
/** 1922–1925: морин цэрэг давхиж байхдаа эгнээ бургас цавчина */
const armygames: Scene = {
  pose: 2.4,
  ...summer({ ground: ["#a0a850", "#d2d083", "#98a04c"], tuft: "#7f9a3c", deco: (c, w) => { for (const [dx, s] of [[-104, 34], [-70, 28], [96, 34], [160, 30]]) ger(c, w / 2 + dx, 94, s, false); } }),
  acts: [
    main(200, {
      live: (c, t) => {
        crowd(c, t, [[ROLE.summerGreen, -84, GROUND - 3, 0.56, 0.4], [ROLE.summerBrown, -63, GROUND - 3, 0.56, 0.4], [ROLE.summerRed, 40, GROUND - 3, 0.56, -0.4], [ROLE.summerBlue, 61, GROUND - 3, 0.56, -0.4]], "cheer", SHADE.dry);
        stand(c, t, ROLE.commander, -30, GROUND - 2, 2, { turn: 0.3, arms: [null, [0.3, 0.72 + Math.sin(t * 4) * 0.1, 0.1]], hold: [null, (x, y) => { line(c, "#e8c98a", 1.6, [x - 2, y + 8], [x + 3, y - 16]); c.fillStyle = "#d8202e"; poly(c, [[x + 3, y - 16], [x + 19, y - 13 + Math.sin(t * 7)], [x + 17, y - 5 + Math.sin(t * 7 + 1)], [x + 1.6, y - 7]]); }] }, SHADE.dry, 0.6);
        flag(c, cloth("red"), 82, 24, 30, t);
        pole(c, 82, GROUND - 2, 78, 1.6);
      },
    }),
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.herderGreen, -10, GROUND + 3, 0.68, -0.5], [CAST.woman, 13, GROUND + 6, 0.68, -0.5]], "wave", SHADE.dry) }),
    side(2, 50, { live: (c, t) => crowd(c, t, [[ROLE.herderBlue, -11, GROUND + 3, 0.68, 0.5], [CAST.grandpa, 12, GROUND + 6, 0.68, 0.5]], "wave", SHADE.dry) }),
  ],
  front: (c, w, t) => {
    const [speed, k, y] = [92, 0.66, GROUND + 14];
    const lap = Math.max(4.6, (w + 200) / speed);
    const n = Math.max(3, Math.round(w / 62));
    const posts = Array.from({ length: n }, (_, i) => w / 2 + (i - (n - 1) / 2) * 62);
    const go = loop(t, lap) * speed - 100;
    // Ир нь бургаст хүрэх мөч: морьтноос 40 нэгжийн урд
    posts.forEach((x, i) => { const cut = (go + 34 - x) / speed; willow(c, x, y - 7, cut > 0 ? cut : -1, t, i, clamp((go + 100) / (speed * 0.45))); });
    if (go > w + 60) return;
    // Хамгийн ойрын бургасны өмнө далайгаад цавчина
    const near = posts.map((x) => (go + 34 - x) / speed).reduce((a, b) => (Math.abs(b + 0.02) < Math.abs(a + 0.02) ? b : a));
    const keys: [number, Pose][] = [[-0.34, CARRY], [-0.16, RAISED], [-0.1, RAISED], [0.02, CUT], [0.14, AFTER], [0.33, CARRY]];
    const angle = (q: number) => (q < -0.34 ? -1 : q < -0.13 ? mix(-1, -2.5, (q + 0.34) / 0.21) : q < 0.02 ? mix(-2.5, 0.1, (q + 0.13) / 0.15) : q < 0.14 ? mix(0.1, 1.2, (q - 0.02) / 0.12) : q < 0.33 ? mix(1.2, -1, (q - 0.14) / 0.19) : -1);
    at(c, go, y, k, () => {
      c.fillStyle = SHADE.dry;
      dot(c, 0, 1, 46, 5);
      const phase = go / (STRIDE.canter * k);
      for (let j = 0; j < 7; j++) { const q = loop(phase + j / 7, 1); c.fillStyle = `rgba(${STEPPE.puff},${0.8 * (1 - q)})`; dot(c, -34 - q * 50 - (j % 2) * 12, -q * 17, 3 + q * 8.4); }
      rider(c, ROLE.summerBlue, "bay", { phase, kind: "canter" }, { ...play(near, keys), hold: [(hx, hy) => sabre(c, hx, hy, angle(near), angle(near - 0.05)), fist] });
    });
  },
};

// ================= Морь =================

/** Хурдан морьд: камер зэрэгцэн дагаж, тал, гэр, үзэгчид хойш урсана */
const RUN = 128;
const race: Scene = {
  pose: 2.2,
  ...summer({ tuft: undefined }),
  acts: [],
  back: (c, w, t) => stream(w, t, -RUN * 0.09, [[0, 44], [96, 34], [190, 40], [270, 30]].map(([x, s]) => [x, (px: number) => ger(c, px, 94, s, false)] as const), 330, 40),
  mid: (c, w, t, { flag: image }) => {
    const looks = [CAST.woman, CAST.grandpa, CAST.ladyMint, ROLE.summerBlue, CAST.girl, CAST.man];
    stream(w, t, -RUN * 0.42, [
      ...looks.map((look, i) => [i * 19, (x: number) => crowd(c, t + i, [[look, x, 99 + (i % 2) * 2, 0.46, 0]], i % 2 ? "cheer" : "wave")] as const),
      [130, (x: number) => { pole(c, x, 99, 62, 1.5); flag(c, image, x, 38, 32, t); }] as const,
      ...[230, 262, 294].map((dx, i) => [dx, (x: number) => crowd(c, t + i, [[looks[(i * 2 + 1) % 6], x, 99, 0.46, 0]], "cheer")] as const),
    ], 420, 40);
    // Тууз мэт урсах өвс
    for (let i = 0; i < w / 9; i++) { const x = loop(rand(i) * (w + 40) - t * RUN * (0.7 + rand(i + 3) * 0.2), w + 40) - 20; grass(c, x, 103 + rand(i + 5) * 5, 4.4, i % 2 ? "#5f9a44" : "#7cb653", -0.5); }
  },
  front: (c, w, t) => {
    const place: Pt[] = [[-66, 99], [30, 102], [-14, 107], [74, 111], [-52, 116]];
    place.forEach(([dx, y], i) => {
      const [look, coat] = JOCKEYS[(i + 1) % 5];
      const x = w / 2 + dx * Math.min(1.35, w / 225) + Math.sin(t * 0.5 + i * 1.7) * 11;
      gallop(c, `race${i}`, look, coat, x, y, 0.54 + i * 0.026, t * RUN, i, {
        puff: "rgba(222,204,152,.85)",
        pose: (own, q) => ({ bow: 0.44 + Math.sin(q) * 0.05, nod: -0.36, shout: i % 2 === 0 || Math.sin(q) > 0, smile: true, arms: [[0.24, 0.24 + Math.sin(q) * 0.36, i % 2 ? -0.24 : 0.1], [-0.05, -0.3, 0.6]], hold: [(x, yy) => line(own, "#8a5a30", 1.5, [x - 2, yy + 3], [x - 12, yy - 13 - Math.sin(q) * 5]), fist] }),
      });
    });
    // Урд талын өвс хамгийн хурднаар өнгөрнө
    for (let i = 0; i < w / 22; i++) grass(c, loop(rand(i + 7) * (w + 60) - t * RUN * 1.5, w + 60) - 30, 121, 9, "#4d9a3f", -0.6);
  },
};

// ================= Сур =================

/** Харваачид ээлжлэн харваж, сур оноход шүүгчид «уухай» хэмээн гараа өргөнө */
const archery: Scene = {
  pose: 4.1,
  ...summer({ deco: (c, w) => { ger(c, w / 2 + 104, 95, 38, false); ger(c, w / 2 - 120, 95, 44, false); flowers(c, w); } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[CAST.grandpa, -10, GROUND + 5, K, 0.6], [CAST.girl, 13, GROUND + 9, K, 0.6]], "clap") }),
    main(204, {
      live: (c, t, { flag: image }) => {
        pole(c, 14, 97, 80, 1.5);
        flag(c, image, 14, 18, 34, t);
        // Эрэгтэй нь 75, эмэгтэй нь 65 метрээс
        const shots = [t, t + SHOOT / 2] as const;
        const since = shots.map((s) => loop(s - LOOSED - FLIGHT, SHOOT));
        const joy = since.map((s) => clamp(s / 0.3) * (1 - during(s, 2, 2.6)));
        // Шүүгчид
        ([[ROLE.summerRed, 62, -6], [CAST.grandpa, 92, -4], [CAST.lady, 78, -8]] as const).forEach(([look, x, y], i) => {
          const up = Math.max(joy[0], joy[1]);
          const wave = Math.sin(t * 6 + i) * 0.1 * up;
          person(c, look, x, GROUND + y, 0.62, { ...idle(t, i + 3), turn: -0.4, arms: [[mix(0.12, 0.3, up) + wave, mix(-0.94, 0.86, up), 0.12], [mix(0.12, 0.3, up) - wave, mix(-0.94, 0.86, up), 0.12]], open: true, smile: true, shout: up > 0.5 && Math.sin(t * 5) > -0.3 }, SHADE.grass);
        });
        // Сурын эгнээ: хоёр бай
        [[48, 2], [80, 11]].forEach(([x, dy], i) => {
          const s = since[1 - i];
          const fall = clamp(s / 0.8) * (1 - during(s, 5.2, 5.8));
          c.fillStyle = SHADE.grass;
          dot(c, x, GROUND + dy, 17, 2.6);
          at(c, x, dy, 1.05, () => targets(c, fall));
          if (s < 0.5) { c.fillStyle = "#fffbe0"; twinkle(c, x, GROUND + dy - 12, 13, 1 - s * 2); }
        });
        archer(c, shots[0], CAST.man, -80, GROUND + 3, 0.76, 150);
        archer(c, shots[1], CAST.lady, -34, GROUND + 12, 0.78, 72);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[CAST.ladyMint, -12, GROUND + 5, K, -0.6], [CAST.boy, 12, GROUND + 9, K, -0.6]], "clap") }),
  ],
};

export const GAMES = { danshig, arvan, armygames, wrestling, race, archery } satisfies Record<string, Scene>;
