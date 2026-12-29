import { drawCamel, drawDove, orbit, STRIDE } from "@/components/festive/scene/animals";
import { lamp, NOVICE, stupa } from "@/components/festive/scene/buddha";
import { CAST } from "@/components/festive/scene/cast";
import { blink, carry, cheering, fist, idle, mirror, SALUTE, toward, waving } from "@/components/festive/scene/moves";
import { at, clamp, dot, during, ease, fade, glow, line, loop, mix, poly, pulse, rand, replay, shape, star, TAU, tone, veil, type Box, type Ctx, type Pt } from "@/components/festive/scene/pen";
import type { Look, Pose } from "@/components/festive/scene/people";
import { balloon, flag, ger, pole, rays, smoke, twinkle } from "@/components/festive/scene/props";
import { GROUND, K, person, stream, type Scene } from "@/components/festive/scene/scene";
import { BUILDS, flat, pose as bodyOf, spot } from "@/components/festive/scene/skeleton";
import { palace, soyombo as emblem } from "@/components/festive/scene/winter";
import { ROLE } from "@/components/festive/scene/story/cast";
import { goldenSeal } from "@/components/festive/scene/story/faith";
import { between, block, cloth, crowd, desk, edict, gerInside, horseman, incense, khuree, main, night, plank, queue, room, script, SHADE, side, square as plaza, stand, summer, temple, throne, winter, type Member } from "@/components/festive/scene/story/kit";

// Түүхийн бүлгүүд: бүгд найрамдах улс, Үндсэн хууль, залуучуудын байгууллага (1924–2023).

const NONE = "rgba(0,0,0,0)";

/** Гараа аажим өргөж санал өгнө: up — 0–1, хүн бүр бага зэрэг хоцорч өргөнө */
function voter(c: Ctx, t: number, look: Look, x: number, y: number, k: number, turn: number, i: number, up: number, shade: string = SHADE.floor) {
  const own = ease(clamp(up * 1.6 - rand(i + 3) * 0.6));
  person(c, look, x, y, k, { ...idle(t, i), turn, arms: [null, [mix(0.13, 0.17, own), mix(-0.955, 0.93, own), mix(0.1, 0.06, own) + Math.sin(own * Math.PI) * 0.5]], open: "flat" }, shade);
}

/** 1924.05.20: эзгүй сэнтий, цагаан хадаг; түшмэд хааны тамгыг хадгалан авна */
const seal: Scene = {
  pose: 4,
  ...room({ wall: ["#1a2748", "#34487e", "#22315a"], floor: ["#4a4a68", "#23233a"], pillar: "#8f2f3a", beam: ["#1b3f6c", "#b98a3a", "#7fa0c8"], deco: (c, w) => {
    for (const s of [-1, 1]) {
      c.fillStyle = fade(c, w / 2 + s * 34, 0, w / 2 + s * 84, 0, "#c9b27a", "#8a7446");
      c.beginPath();
      c.moveTo(w / 2 + s * 34, 11);
      c.quadraticCurveTo(w / 2 + s * 60, 28, w / 2 + s * 68, 88);
      c.lineTo(w / 2 + s * 84, 88);
      c.lineTo(w / 2 + s * 84, 11);
      c.fill();
    }
  } }),
  acts: [
    side(1, 48, { live: (c, t) => { stand(c, t, ROLE.lama, -8, GROUND + 4, 4, { turn: 0.6, pray: true, nod: 0.22, look: 0 }, SHADE.floor); stand(c, t, ROLE.lamaYoung, 14, GROUND + 9, 6, { turn: 0.6, pray: true, nod: 0.24, look: 0 }, SHADE.floor); } }),
    main(196, {
      still: (c) => {
        throne(c, 0, GROUND - 4, 1, "#7a2a3a");
        // Сэнтийд тавьсан цагаан хадаг
        c.fillStyle = fade(c, -14, 0, 14, 0, "#ffffff", "#e6ecf6");
        shape(c, "M-15 66 Q0 60 15 66 L16 74 Q8 71 7 90 L1 92 Q3 74 0 72 Q-3 74 -1 92 L-7 90 Q-8 71 -16 74 Z");
        c.fillStyle = "#f0c03a";
        shape(c, "M-9 66 Q-10 58 -4 55 Q0 50 4 55 Q10 58 9 66 Z");
        c.fillStyle = "#a8262e";
        dot(c, 0, 51.6, 1.7);
        desk(c, 0, GROUND + 12, 34, 20, "#5a2a4a");
      },
      live: (c, t) => {
        // Дээрээс тусах намуухан гэрэл
        c.fillStyle = fade(c, 0, 0, 0, 104, "rgba(214,226,255,.36)", "rgba(214,226,255,0)");
        poly(c, [[-12, 0], [12, 0], [36, 104], [-36, 104]]);
        const k = loop(t, 11);
        const take = pulse(k, 1.4, 9.8, 1.4);
        const lift = pulse(k, 3.2, 8.6, 1.2);
        const [x, y] = [-39, GROUND + 9];
        const top = GROUND - 9;
        // Тамга: дэвсгэртэйгээ хамт өргөгдөнө
        const sy = top - lift * 12;
        c.fillStyle = "#c2303a";
        c.beginPath();
        c.roundRect(-13, sy - 3.4, 26, 5, 2.4);
        c.fill();
        c.fillStyle = "#ffcf5a";
        for (const dx of [-13, 13]) dot(c, dx, sy - 1, 1.6);
        goldenSeal(c, 0, sy - 3, 1.05, t);
        const near = mix(-34, -12, take);
        const p: Pose = { ...idle(t, 1), look: 0, turn: 0.8, bow: take * 0.26, nod: 0.12, arms: [[-0.05, -0.6, 0.36], [-0.05, -0.6, 0.36]], grab: [toward(x, y, 0.78, near, sy + 1, 6), toward(x, y, 0.78, near + 3, sy + 1, -4)], touch: take, open: "flat", blink: blink(t, 1) };
        person(c, ROLE.nobleBlue, x, y, 0.78, p, SHADE.floor);
        const low = 0.14 + pulse(k, 2, 9, 1.4) * 0.3;
        const q: Pose = { ...idle(t, 2), look: 0, turn: 0.8, bow: low, nod: 0.2, arms: [[-0.05, -0.2, 0.7], [-0.05, -0.2, 0.7]], open: "flat" };
        person(c, ROLE.noblePurple, 42, GROUND + 9, 0.78, mirror(q), SHADE.floor);
        person(c, ROLE.lamaOld, -74, GROUND + 5, 0.74, { ...idle(t, 3), look: 0, turn: 0.6, pray: true, nod: 0.24 }, SHADE.floor);
        person(c, ROLE.highLama, 76, GROUND + 5, 0.74, { ...idle(t, 5), look: 0, turn: -0.6, pray: true, nod: 0.24 }, SHADE.floor);
        for (const s of [-1, 1]) { desk(c, s * 57, GROUND - 6, 11, 18, "#5a2a4a"); lamp(c, s * 57, GROUND - 25, 9, t + s); incense(c, s * 26, 58, 40, t + s * 2); }
      },
    }),
    side(2, 48, { live: (c, t) => { stand(c, t, ROLE.lama, 8, GROUND + 4, 7, { turn: -0.6, pray: true, nod: 0.22, look: 0 }, SHADE.floor); stand(c, t, NOVICE, -14, GROUND + 9, 8, { turn: -0.6, pray: true, nod: 0.24, look: 0 }, SHADE.floor); } }),
  ],
};

/** Ар талаас нь харагдах төлөөлөгчид: мөр, толгой нь л дэлгэцэнд орно */
const BACKS: readonly (readonly [Look, number])[] = [[ROLE.herder, -92], [ROLE.herderBlue, -52], [ROLE.herderGreen, 52], [ROLE.herderRed, 92]];
/** Улсын Анхдугаар Их Хурал: дарга үг хэлж, төлөөлөгчид гараа өргөнө */
const khural: Scene = {
  pose: 5.4,
  ...room({ wall: ["#6b4630", "#b98a5c", "#8a5f3e"], floor: ["#8a5a3a", "#4a2c1c"], pillar: "#a8322f", beam: ["#1f5a8a", "#ffcf5a", "#38a37a"], span: [100, 56], deco: (c, w) => {
    const x = w / 2;
    // Өвлийн цонх, монгол бичигтэй улаан уриа
    for (const s of [-1, 1]) {
      c.fillStyle = "#7a4a2c";
      c.fillRect(x + s * 72 - 15, 24, 30, 40);
      c.fillStyle = fade(c, 0, 26, 0, 62, "#cfe6ff", "#ffffff");
      c.fillRect(x + s * 72 - 12.6, 26.4, 25.2, 35.2);
      c.fillStyle = "#7a4a2c";
      c.fillRect(x + s * 72 - 1, 26, 2, 36);
      c.fillRect(x + s * 72 - 13, 42, 26, 2);
    }
    c.fillStyle = fade(c, x - 46, 0, x + 46, 0, "#d8303c", "#b3202c");
    c.fillRect(x - 46, 14, 92, 21);
    c.strokeStyle = "#ffcf5a";
    c.lineWidth = 0.9;
    c.strokeRect(x - 44.4, 15.6, 88.8, 17.8);
    for (let i = 0; i < 12; i++) script(c, x - 37 + i * 6.8, 17.6, 14, "#ffe9a8", i + 3, 0.62);
  } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.nobleGreen, -11, GROUND + 6, K, 0.6], [CAST.fighterRed, 13, GROUND + 11, K, 0.6]], "clap", SHADE.floor) }),
    main(200, {
      over: (c) => {
        desk(c, 0, GROUND + 5, 48, 27, "#b3202c");
        c.drawImage(emblem(), -7, GROUND - 19.6, 11.2, 22.4);
      },
      live: (c, t) => {
        flag(c, cloth("red"), -36, 38, 25, t);
        line(c, "#c9a25e", 1.4, [-36, 37], [-36, 92]);
        const k = loop(t, 10);
        const up = pulse(k, 2.6, 7.6, 1.6);
        // Дарга: гараа өргөж санал хураана
        person(c, ROLE.chairman, 0, GROUND, 0.76, { ...idle(t, 1), turn: 0.06, look: Math.sin(t * 0.7) * 0.3, shout: k < 2.6 && Math.sin(t * 7) > 0, arms: [[0.04, -0.5, 0.42], [mix(0.1, 0.17, up), mix(-0.3 + Math.sin(t * 2.4) * 0.12, 0.92, up), mix(0.5, 0.06, up)]], open: "flat" }, NONE);
        ([[ROLE.herderBlue, -84, 4, 0.5], [ROLE.lama, -60, 0, 0.5], [CAST.woman, 40, 0, -0.5], [ROLE.herder, 64, 0, -0.5], [ROLE.nobleBare, 87, 4, -0.5]] as const).forEach(([look, x, y, turn], i) => voter(c, t, look, x, GROUND + y, 0.66, turn, i, up));
        BACKS.forEach(([look, x], i) => voter(c, t, look, x, GROUND + 66, 0.92, 2 + (x > 0 ? 0.1 : -0.1), i + 6, up, NONE));
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[CAST.fighterBlue, -12, GROUND + 6, K, -0.6], [CAST.woman, 12, GROUND + 11, K, -0.6]], "clap", SHADE.floor) }),
  ],
};

/** Тоорцог малгай: агаарт эргэлдэнэ */
function cap(c: Ctx, x: number, y: number, turn: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = "#3a2618";
  c.beginPath();
  c.roundRect(-6, -1.6, 12, 4, 1.8);
  c.fill();
  c.fillStyle = color;
  shape(c, "M-5 -1.4 Q-4 -7 0 -11 Q4 -7 5 -1.4 Z");
  c.fillStyle = "#ffcf4a";
  dot(c, 0, -11.4, 1.3);
  c.restore();
}
/** 1924.11.26: тунхаг уншиж, малгайгаа өөд нь шиднэ; ноён, ард хоёр гар барина */
const republic: Scene = {
  pose: 5,
  ...winter({ sky: ["#2a62b8", "#8fbbea", "#ffe2b4"], deco: (c, w) => khuree(c, w, true, 95) }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[CAST.womanWinter, -11, GROUND + 6, K, 0.6], [CAST.fighterRed, 13, GROUND + 10, K, 0.6]], "cheer", SHADE.snow) }),
    main(200, {
      still: (c) => {
        plank(c, 0, GROUND, 62, 15, "#a86a38");
        c.fillStyle = "#c2303a";
        c.fillRect(-30, 86, 60, 9);
        c.fillStyle = "#ffcf5a";
        c.fillRect(-30, 94, 60, 1);
        for (const s of [-1, 1]) pole(c, s * 38, GROUND + 1, 92, 1.7);
      },
      live: (c, t) => {
        flag(c, cloth("red"), 38, 11, 40, t);
        flag(c, cloth("red"), -38, 11, 40, t + 1.4, -1);
        const k = loop(t, 9);
        const joy = pulse(k, 2.6, 8.4, 0.5);
        const reader: Pose = { ...idle(t, 1), look: 0, turn: 0, nod: 0.1 * (1 - joy), shout: joy < 0.4 && Math.sin(t * 7) > 0, arms: [[0.1, -0.02, 0.44], [0.1, -0.02, 0.44]], smile: joy > 0.4 };
        person(c, ROLE.chairman, 0, GROUND - 15, 0.72, carry(ROLE.chairman, reader, (x, y) => edict(c, x, y - 11, 25, 21)), NONE);
        crowd(c, t, [[ROLE.herderBlue, -84, GROUND + 6, 0.7, 0.5], [CAST.fighterRed, 84, GROUND + 6, 0.7, -0.5]], joy > 0.2 ? "cheer" : "listen", SHADE.snow);
        crowd(c, t + 0.4, [[ROLE.herderGreen, -60, GROUND + 3, 0.68, 0.5], [CAST.womanWinter, 60, GROUND + 3, 0.68, -0.5]], joy > 0.2 ? "cheer" : "listen", SHADE.snow);
        // Ноён, ард хоёр
        const y = GROUND + 15;
        const shake = Math.sin(t * 7) * 1.6 * joy;
        for (const [look, s, i] of [[ROLE.herder, 1, 4], [ROLE.nobleBare, -1, 5]] as const) {
          const p: Pose = { ...idle(t, i), look: 0, turn: 0.82, bow: 0.04 + joy * 0.05, smile: joy > 0.3, arms: [[0.02, -0.7, 0.3], s < 0 ? [0.02, -0.66, 0.5] : null], grab: [[24 / 0.72, (-41 + shake) / 0.72, 4], null], touch: joy };
          at(c, -s * 24, y, 0.72, () => person(c, look, 0, 0, 1, { ...p, hold: [joy > 0.5 ? fist : null, s < 0 ? (hx, hy) => at(c, hx + 2, hy + 6, 1.2, () => cap(c, 0, 0, 0.2, "#234a8f")) : null] }, SHADE.snow), s < 0);
        }
        // Агаарт шидсэн малгайнууд
        for (let i = 0; i < 7; i++) {
          const q = loop(k - 2.8 - rand(i) * 0.9, 2.2) / 1.7;
          if (k < 2.8 || k > 8.6 || q > 1) continue;
          cap(c, [-84, -60, -40, 38, 60, 84, 12][i] + (q - 0.5) * 10, 52 - Math.sin(q * Math.PI) * (28 + rand(i + 4) * 14), Math.sin(q * 6 + i) * 1.4, ["#234a8f", "#7a2430", "#2f7a5a", "#a8262e", "#5a3a7a", "#234a8f", "#8a5a30"][i]);
        }
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 0.7, [[CAST.fighterGreen, -12, GROUND + 6, K, -0.6], [CAST.grandpaWinter, 12, GROUND + 10, K, -0.6]], "cheer", SHADE.snow) }),
  ],
};

// ---------- Улаанбаатар: нэг газар дөрвөн цаг үе ----------

type Built = readonly [x: number, h: number, half: number, draw: (c: Ctx) => void];
const GERS = (list: readonly (readonly [number, number, number])[]): Built[] => list.map(([x, y, w]) => [x, w * 0.7 + 97 - y, w * 0.6, (c) => ger(c, 0, y - 97, w, false)]);
/** Шилэн өндөр байшин; sail — Дарвуул хэлбэртэй */
function glass(c: Ctx, w: number, h: number, a: string, b: string, sail = false) {
  c.fillStyle = fade(c, 0, 0, w, 0, a, b, tone(b, -0.24));
  if (sail) shape(c, `M0 0 L0 ${-h} Q${w * 0.96} ${-h * 0.94} ${w} 0 Z`);
  else c.fillRect(0, -h, w, h);
  c.save();
  c.clip();
  c.strokeStyle = "rgba(255,255,255,.4)";
  c.lineWidth = 0.5;
  c.beginPath();
  for (let y = -h + 4; y < 0; y += 4.4) { c.moveTo(0, y); c.lineTo(w, y); }
  for (let x = 4; x < w; x += 4.4) { c.moveTo(x, 0); c.lineTo(x, -h); }
  c.stroke();
  c.restore();
}
const CITY: readonly (readonly Built[])[] = [
  GERS([[-34, 97, 44], [6, 98, 58], [48, 97, 40], [-74, 97, 32], [80, 97, 30]]),
  [
    ...GERS([[-88, 97, 24], [-66, 98, 26], [-46, 97, 22], [44, 97, 22], [64, 98, 26], [88, 97, 24]]),
    [0, 62, 34, (c) => temple(c, 0, 0, 60, { tiers: 3 })],
    [-28, 34, 11, (c) => at(c, 0, 0, 0.3, () => stupa(c, 0, 0))],
    [28, 34, 11, (c) => at(c, 0, 0, 0.3, () => stupa(c, 0, 0))],
  ],
  [
    [-78, 46, 24, (c) => temple(c, 0, 0, 42, { tiers: 2 })],
    [-46, 32, 17, (c) => block(c, -16, 0, 32, 24, "#f0dcae", { roof: "#3a7a5a" })],
    [2, 44, 27, (c) => { block(c, -26, 0, 52, 32, "#f7f0e0", { roof: "#a8442f", step: [8, 9] }); c.fillStyle = "#f7f0e0"; poly(c, [[-11, -32], [0, -42], [11, -32]]); c.fillStyle = "#7a4a2c"; c.fillRect(-4, -10, 8, 10); }],
    [49, 30, 17, (c) => block(c, -16, 0, 32, 23, "#e8b98a", { roof: "#5a6a8a" })],
    [82, 34, 17, (c) => block(c, -15, 0, 30, 28, "#f0e4c4", { roof: "#a8442f" })],
  ],
  [
    [-84, 52, 14, (c) => block(c, -12, 0, 24, 46, "#d8dee8", { step: [6, 7] })],
    [-62, 70, 12, (c) => glass(c, 19, 64, "#a9d4f2", "#4a86bc")],
    [-34, 92, 17, (c) => at(c, -12, 0, 1, () => glass(c, 28, 86, "#8fd0ff", "#2f76c4", true))],
    [84, 60, 14, (c) => block(c, -13, 0, 26, 52, "#ecd9c0", { step: [6, 7] })],
    [62, 80, 13, (c) => at(c, -11, 0, 1, () => glass(c, 21, 74, "#c4e6f2", "#5a9ab4"))],
    [38, 58, 11, (c) => at(c, -9, 0, 1, () => glass(c, 18, 50, "#bcd0ea", "#6a86b4"))],
    [2, 32, 48, (c) => at(c, 0, 0, 0.4, () => palace(c))],
  ],
];
/** Машин: (x, y) — газар; баруун тийш */
function car(c: Ctx, x: number, y: number, color: string, flip = false) {
  at(c, x, y, 1, () => {
    c.fillStyle = "rgba(20,30,50,.24)";
    dot(c, 0, 0.6, 12, 1.6);
    c.fillStyle = color;
    shape(c, "M-11 -2 L-11 -5.6 Q-8 -6.4 -6 -6.6 L-3 -10 L4 -10 L7 -6.4 Q11 -6 11.4 -2 Z");
    c.fillStyle = "#cfe6fa";
    shape(c, "M-4.4 -6.4 L-2.4 -9 L0.4 -9 L0.4 -6.4 Z M1.4 -6.4 L1.4 -9 L3.6 -9 L5.6 -6.4 Z");
    c.fillStyle = "#1f242e";
    for (const dx of [-6.4, 6.4]) dot(c, dx, -1.6, 2.2);
    c.fillStyle = "#cfd6e2";
    for (const dx of [-6.4, 6.4]) dot(c, dx, -1.6, 0.9);
  }, flip);
}
/** Нүүдлийн Өргөөнөөс Улаанбаатар хүртэл: гэрүүд, сүмүүд, анхны байшингууд, өнөөгийн хот нэг дор солигдоно */
const capital: Scene = {
  pose: 18,
  ...summer({
    sky: ["#2070d0", "#7dc0f4", "#fff0d4"], far: ["#6f8fbd", 34, 150], near: ["#3f7a62", 30, 96], tuft: "#6fae4c",
    deco: (c, w) => {
      // Туул гол
      c.fillStyle = fade(c, 0, 107, 0, 119, "#7cc4f0", "#3a86c8");
      c.beginPath();
      c.moveTo(0, 110);
      for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, 109.4 + Math.sin(x / 34) * 1.6);
      for (let x = w + 6; x >= -6; x -= 6) c.lineTo(x, 116.4 + Math.sin(x / 30 + 1) * 1.6);
      c.fill();
    },
  }),
  acts: [
    main(204, {
      live: (c, t, { year }) => {
        const k = loop(t, 22);
        const n = Math.floor(k / 5.5);
        const own = k - n * 5.5;
        CITY.forEach((built, s) => {
          // Шинэ нь ургаж, хуучин нь газарт шингэнэ
          const now = s === n ? clamp((own - 0.3) / 1.4) : s === (n + 3) % 4 ? 1 - clamp(own / 0.8) : 0;
          if (!now) return;
          built.forEach(([x, h, half, draw], i) => {
            const up = ease(clamp(now * 1.5 - (i / built.length) * 0.5));
            if (!up) return;
            c.save();
            c.beginPath();
            c.rect(x - half - 40, 0, half * 2 + 80, 99.6);
            c.clip();
            replay(c, `hot${s}/${i}`, x, 97 + (1 - up) * h, 1, 0, [-half - 5, -h - 8, half + 22, 5], draw);
            c.restore();
          });
        });
        // Хөдөлгөөн: тэмээн жин → улаан туг → машин
        if (n < 2) {
          const x = -120 + own * 44;
          for (let i = 0; i < 3; i++) if (x - i * 26 < 120) at(c, x - i * 26, 106, 0.24, () => drawCamel(c, { phase: (x / (STRIDE.walk * 0.24)) * 0.6 + i * 0.3, kind: "walk" }, "#a87444", () => { c.fillStyle = "#a8344a"; c.fillRect(-14, -8, 26, 34); }));
          for (const [gx, i] of [[6, 0], [-34, 1]] as const) if (!n) smoke(c, gx, 97 - [35, 26][i], 26, t + i);
        }
        if (n === 2) { const up = clamp((own - 1.6) / 0.8); if (up) { line(c, "#e9edf5", 1.1, [2, 56], [2, 56 - 24 * up]); flag(c, cloth("red"), 2, 32 + (1 - up) * 20, 22 * up + 0.1, t); } }
        if (n > 1) for (let i = 0; i < (n === 2 ? 1 : 4); i++) { const s = i % 2 ? -1 : 1; const q = loop(t * (0.16 + rand(i) * 0.05) + i * 0.27, 1); car(c, s * (-118 + q * 236), 103.6 + (i % 2) * 3, ["#e2404a", "#f2b93c", "#ffffff", "#2f76c4"][i], s < 0); }
        if (n === 3 && own > 1.8) for (let i = 0; i < 2; i++) { const [x, y, right] = orbit(t, 0, 20 + i * 6, 80, 5, 14, i * 0.5); at(c, x, y, 0.26, () => drawDove(c, t + i), !right); }
        // Он
        const label = ["1639", "1778", "1924", `${year}`][n];
        const s = 1 + 0.5 * (1 - ease(clamp(own / 0.5)));
        veil(c, Math.min(clamp(own / 0.4), clamp((5.5 - own) / 0.3)), (c) => {
          c.save();
          c.translate(0, 24);
          c.scale(s, s);
          c.font = "800 19px Georgia, serif";
          c.textAlign = "center";
          c.lineWidth = 4;
          c.lineJoin = "round";
          c.strokeStyle = "rgba(20,46,90,.62)";
          c.strokeText(label, 0, 0);
          c.fillStyle = "#ffe08a";
          c.fillText(label, 0, 0);
          c.restore();
        });
      },
    }),
  ],
  back: (c, w, t) => {
    // Он жил урсахад нар, үүлс хурдан нүүнэ
    const q = loop(t / 5.5, 1);
    const [x, y] = [mix(-20, w + 20, q), 66 - Math.sin(q * Math.PI) * 48];
    glow(c, x, y, 40, "rgba(255,236,160,.8)", "rgba(255,220,130,0)");
    c.fillStyle = "#fff4c4";
    dot(c, x, y, 9);
    c.fillStyle = "rgba(255,255,255,.86)";
    for (let i = 0; i < Math.round(w / 70); i++) { const cx = loop(rand(i) * w + t * 17 * (0.8 + rand(i + 4) * 0.5), w + 60) - 30; for (const [dx, dy, r] of [[-9, 0, 5], [0, -3, 7], [9, 0, 5.4]]) dot(c, cx + dx, 18 + rand(i + 2) * 24 + dy, r, r * 0.62); }
  },
};

// ---------- Соёмбо ----------

// winter.ts-ийн soyombo-той ижил зураг, хэсэг хэсгээр нь (гол нь (200, 285))
const PARTS: readonly ((c: Ctx) => void)[] = [
  (c) => shape(c, "M204.2035 60c-4.97 2.255-6.827 6.321-7.227 10.371-.25 3.41 1.255 7.251 1.405 10.586 0 5.739-5.938 7.629-5.938 15.82 0 2.815 2.6 5.917 2.6 13.223-.45 3.835-2.59 4.7-5 5a5 5 0 0 1-5-5 5 5 0 0 1 1.385-3.44 5 5 0 0 1 .51-.5c1.14-1.15 2.705-1.595 2.695-4.63 0-1.56-1.01-2.98-1.975-5.742-.91-2.68-.25-7.16 1.915-9.805-3.5 1.35-5.657 4.705-6.757 7.715-1.16 3.7-.15 5.831-1.74 8.906-.97 1.99-2.125 2.815-3.22 4.475-1.295 1.81-2.815 6.043-2.815 8.008a25 25 0 0 0 50 0c0-1.965-1.5-6.198-2.795-8.008-1.095-1.66-2.27-2.485-3.24-4.475-1.57-3.075-.56-5.206-1.72-8.906-1.1-3.01-3.26-6.364-6.758-7.715 2.165 2.645 2.825 7.125 1.915 9.805-.97 2.76-1.99 4.18-1.99 5.742 0 3.035 1.555 3.48 2.695 4.63a5 5 0 0 1 .51.5 5 5 0 0 1 1.385 3.44 5 5 0 0 1-5 5c-2.765-.35-4.75-1.64-5-5 0-9.626 4.12-10.24 4.12-17.363 0-10.171-9.121-14.986-9.121-22.422 0-2.52.59-6.815 4.16-10.2275z"),
  (c) => dot(c, 200, 190, 40),
  (c) => { c.save(); c.beginPath(); c.rect(130, 130, 140, 140); c.arc(200, 180, 60, 0, TAU); c.clip("evenodd"); dot(c, 200, 205, 55); c.restore(); },
  (c) => shape(c, "M150 270h100l-50 30zm0 40h100v20H150z"),
  (c) => {
    c.beginPath();
    c.arc(200, 390, 50, 0, TAU);
    c.moveTo(210, 363.5);
    c.arc(200, 363.5, 10, 0, TAU);
    c.moveTo(210, 416.5);
    c.arc(200, 416.5, 10, 0, TAU);
    c.moveTo(200, 334);
    // Хоёр загасны зааг
    c.arc(200, 363.5, 29.5, -Math.PI / 2, Math.PI / 2);
    c.arc(200, 416.5, 23.5, -Math.PI / 2, Math.PI / 2, true);
    c.lineTo(200, 446);
    c.arc(200, 416.5, 29.5, Math.PI / 2, -Math.PI / 2);
    c.arc(200, 363.5, 23.5, Math.PI / 2, -Math.PI / 2, true);
    c.closePath();
    c.fill("evenodd");
  },
  (c) => shape(c, "M150 450h100v20H150zm0 30h100l-50 30z"),
  (c) => { c.fillRect(90, 270, 50, 240); c.fillRect(260, 270, 50, 240); },
];
/** Хэсэг бүрийн гялалзах цэг */
const SPARKS: readonly Pt[] = [[200, 80], [226, 172], [246, 232], [200, 284], [236, 372], [200, 484], [286, 300]];
/** Соёмбо хэсэг хэсгээрээ алтан туяатай зурагдана; Занабазар, шавь хоёр нь ажиглана */
const soyombo: Scene = {
  pose: 9.4,
  ...night({ sky: ["#0d1a4e", "#24469a", "#7c8fce"], stars: 58, far: ["#2b4488", 40, 130], near: ["#20346e", 22, 100], deco: (c, w) => { for (const dx of [-108, 112]) temple(c, w / 2 + dx, 97, 48, { tiers: 2 }); } }),
  acts: [
    side(1, 48, { live: (c, t) => crowd(c, t, [[CAST.boy, 10, GROUND + 10, K, 0.6], [CAST.woman, -11, GROUND + 6, K, 0.6]], "listen", SHADE.night) }),
    main(196, {
      live: (c, t) => {
        const k = loop(t, 15);
        const all = 1 - during(k, 14, 15);
        const whole = during(k, 8.2, 9.2) * all;
        glow(c, 0, 58, 74, `rgba(255,214,110,${0.16 + whole * 0.44})`, "rgba(255,200,90,0)");
        if (whole) rays(c, 0, 58, 96 * whole, 20, "255,226,140", t * 0.1);
        c.save();
        c.translate(0, 8);
        c.scale(0.205, 0.205);
        c.translate(-200, -60);
        PARTS.forEach((draw, i) => {
          const q = clamp((k - 0.5 - i * 1.08) / 0.9);
          if (!q) return;
          c.globalAlpha = ease(q) * all;
          c.save();
          // Гал нь дүрэлзэнэ
          if (!i) { c.translate(200, 140); c.scale(1 + Math.sin(t * 6) * 0.05, 1 + Math.sin(t * 8) * 0.07); c.translate(-200, -140); }
          c.fillStyle = q < 1 ? "#fffbe0" : fade(c, 0, 60, 0, 510, "#fff0a8", "#ffc62e", "#f0a51e");
          draw(c);
          c.restore();
          const [sx, sy] = SPARKS[i];
          c.fillStyle = "#ffffff";
          twinkle(c, sx, sy, 60, Math.sin(clamp(q * 1.1) * Math.PI));
          if (whole) twinkle(c, sx, sy, 26, Math.max(0, Math.sin(t * 3 + i * 1.9)) * whole);
        });
        c.restore();
        c.globalAlpha = 1;
        // Занабазар бийрээрээ тэнгэрт зурна
        const now = clamp((k - 0.5) / 7.6);
        const [x, y] = [-62, GROUND + 9];
        const draw: Pose = { ...idle(t, 1), look: 0.06, turn: 0.72, nod: -0.12 + now * 0.14, arms: [[0.12 + Math.sin(t * 3) * 0.06, now < 1 ? mix(0.62, -0.1, now) + Math.sin(t * 4.4) * 0.06 : -0.2, now < 1 ? 0.56 : 0.6], [0.05, -0.7, 0.28]], hold: [(hx, hy) => { line(c, "#a8703f", 1.8, [hx - 3, hy + 5], [hx + 8, hy - 8]); c.fillStyle = "#ffe08a"; dot(c, hx + 9, hy - 9.4, 1.6, 3, 0.7); glow(c, hx + 9, hy - 9, 11, "rgba(255,226,130,.9)", "rgba(255,210,90,0)"); }, null], smile: now >= 1 };
        person(c, ROLE.zanabazar, x, y, 0.8, draw, SHADE.night);
        person(c, NOVICE, 62, GROUND + 13, 0.8, { ...idle(t, 2), turn: -0.62, nod: -0.16, smile: true, pray: now < 1, arms: now < 1 ? undefined : cheering(t), open: true }, SHADE.night);
      },
    }),
    side(2, 48, { live: (c, t) => crowd(c, t + 1, [[CAST.girl, -10, GROUND + 10, K, -0.6], [CAST.man, 11, GROUND + 6, K, -0.6]], "listen", SHADE.night) }),
  ],
};

/** 1992.02.12: далбаанаас од салж, гялалзаа болон замхарна */
const starScene: Scene = {
  pose: 4.6,
  ...plaza({ sky: ["#2a6ccc", "#8cc0f0", "#fff0d8"], now: false, snow: true }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.city1, -11, GROUND + 6, K, 0.5], [ROLE.city2, 13, GROUND + 10, K, 0.5]], "clap", SHADE.snow) }),
    main(196, {
      still: (c) => {
        c.fillStyle = fade(c, 0, 96, 0, 106, "#eef2f9", "#b9c6de");
        c.fillRect(-62, 97, 24, 7);
        c.fillRect(-57, 92, 14, 6);
        pole(c, -50, 93, 92, 2.4);
      },
      live: (c, t, { flag: image }) => {
        const [x, y, w] = [-49, 5, 92];
        const k = loop(t, 11);
        flag(c, image, x, y, w, t);
        // Далбаан дээрх байрлал нь давалгааг дагана
        const q = 1 / 6;
        const on: Pt = [x + w * q, y + (9.4 / 120) * (w / 2) + Math.sin(t * 5 - q * 6) * w * 0.045 * q * 2.4];
        const rise = during(k, 1.4, 5);
        const back = during(k, 10, 10.8);
        const size = 3.6;
        if (rise < 1 || back) {
          const up: Pt = back ? on : [on[0] + rise * 46, on[1] + Math.sin(rise * 2.6) * 17 - rise * 5];
          const s = size * (back ? back : 1 + rise * 1.5);
          c.globalAlpha = back ? back : 1 - during(k, 4.2, 5);
          if (rise > 0.02 && !back) glow(c, ...up, 26 * Math.min(1, rise * 3), "rgba(255,240,170,.95)", "rgba(255,214,100,0)");
          c.fillStyle = "#ffd23f";
          star(c, ...up, s, rise * 2.4);
          c.globalAlpha = 1;
          if (rise > 0.05 && !back) { c.fillStyle = "#fffbe0"; for (let i = 0; i < 9; i++) { const v = loop(t * 0.9 + i / 9, 1); twinkle(c, up[0] - v * 24 * rise + Math.sin(i * 2.4) * 6, up[1] + Math.cos(i * 3.1) * 7 + v * 7, 3.4, 1 - v); } }
        }
        const burst = k - 4.6;
        if (burst > 0 && burst < 2.4) { c.fillStyle = `rgba(255,226,120,${1 - burst / 2.4})`; for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = (1 - (1 - burst / 2.4) ** 2) * (14 + rand(i) * 34); twinkle(c, x + w * q + 46 + Math.cos(a) * r, 19 + Math.sin(a) * r * 0.7 + burst * burst * 4, 2 + rand(i + 4) * 3, 1); } }
        // Хүндэтгэл үзүүлэх цэрэг, иргэд
        person(c, CAST.officer, -76, GROUND + 9, 0.76, { turn: 0.55, look: 0.1, nod: -0.14, blink: blink(t, 1), arms: [SALUTE, null], open: "flat" }, SHADE.snow);
        const joy = k > 5;
        for (const [look, dx, i] of [[ROLE.memberDeel, 8, 2], [ROLE.city5, 34, 3], [ROLE.member, 60, 4], [CAST.kidWinter, 84, 5]] as const) person(c, look, dx, GROUND + 7 + (i % 2) * 5, 0.74, { ...idle(t, i), turn: -0.45, nod: -0.16, smile: joy, ...(joy && i > 3 ? { arms: [null, waving(t, i)], open: true } : joy ? { arms: [[-0.12 + Math.sin(t * 11 + i) * 0.07, -0.1, 0.5], [-0.12 + Math.sin(t * 11 + i) * 0.07, -0.1, 0.5]], open: "flat" as const } : {}) }, SHADE.snow);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[ROLE.city3, -12, GROUND + 6, K, -0.5], [ROLE.city4, 12, GROUND + 10, K, -0.5]], "clap", SHADE.snow) }),
  ],
};

// ================= Залуучууд =================

/** 1921.08.25: гэрт зулын гэрэлд 17 залуу цугларч, эвлэлээ байгуулна */
const YOUNG: readonly Look[] = [ROLE.student21, ROLE.youthLeader, CAST.fighterBlue, ROLE.herderGreen, ROLE.youthWoman, ROLE.summerRed, ROLE.herder];
const youth: Scene = {
  pose: 6.4,
  ...gerInside(true),
  acts: [
    main(200, {
      still: (c) => {
        plank(c, 4, GROUND + 14, 46, 15, "#8a5230");
      },
      live: (c, t) => {
        const k = loop(t, 11);
        const up = pulse(k, 3.4, 9, 1.4);
        glow(c, 6, 78, 96, `rgba(255,200,110,${0.4 + 0.04 * Math.sin(t * 8)})`, "rgba(255,170,70,0)");
        // Арын хоёр эгнээ: 7 + 5
        const back: Member[] = Array.from({ length: 7 }, (_, i) => [YOUNG[(i * 3 + 1) % 7], -84 + i * 29.4, 94, 0.52, i < 3 ? 0.4 : -0.4]);
        crowd(c, t, back, up > 0.5 ? "raise" : "listen", SHADE.floor);
        for (let i = 0; i < 5; i++) voter(c, t, YOUNG[(i * 2 + 3) % 7], [-76, -44, 34, 60, 86][i], GROUND + 2, 0.62, i < 2 ? 0.5 : -0.5, i, up);
        // Санаачлагч: цаас барин зогсоно
        const talk = up < 0.3 && Math.sin(t * 7) > 0;
        person(c, ROLE.youthLeader, -10, GROUND + 9, 0.74, { ...idle(t, 9), turn: 0.3, shout: talk, arms: [[0.1, mix(-0.3 + Math.sin(t * 2.6) * 0.14, 0.93, up), mix(0.5, 0.08, up)], [-0.1, -0.34, 0.5]], open: "flat", hold: [null, (x, y) => { c.fillStyle = "#fff8e6"; c.fillRect(x - 5, y - 13, 12, 15); for (let i = 0; i < 3; i++) script(c, x - 2.4 + i * 3.4, y - 11.4, 11, "#6b4a2e", i, 0.5); }] }, SHADE.floor);
        // Урд эгнээ: нэг нь тэмдэглэл хөтөлнө
        voter(c, t, ROLE.herderBlue, -88, GROUND + 15, 0.74, 0.7, 11, up);
        voter(c, t, ROLE.youthWoman, -56, GROUND + 17, 0.74, 0.7, 12, up);
        voter(c, t, ROLE.herder, 82, GROUND + 16, 0.74, -0.7, 13, up);
        person(c, ROLE.student21, 48, GROUND + 17, 0.74, { ...idle(t, 14), turn: -0.76, look: 0, nod: 0.2, seat: 22, arms: [[-0.1, -0.44, 0.5], [-0.12 + Math.sin(t * 8) * 0.02, -0.42, 0.52]], hold: [null, (x, y) => line(c, "#f4f0e6", 1.4, [x, y + 3], [x + 3, y - 8])] }, SHADE.floor);
        c.fillStyle = "#fff8e6";
        poly(c, [[14, GROUND - 2.6], [27, GROUND - 2.6], [28, GROUND + 0.4], [13, GROUND + 0.4]]);
        lamp(c, 2, GROUND - 2, 10, t);
      },
    }),
  ],
};

/** Улаан бүч: хүзүү, цээжний огтлолоор ороож, урдаа зангилаатай */
function neckerchief(c: Ctx, look: Look, p: Pose) {
  const b = bodyOf(BUILDS[look.build], p);
  if (Math.cos(b.yaw) < -0.2) return;
  const on = (r: number, az: number, grow = 0.6): Pt => flat(spot(b.ring(r), az, grow));
  const [from, to] = [Math.max(-1.7, -1.6 - b.yaw), Math.min(1.7, 1.6 - b.yaw)];
  const arc = (r: number, grow: number) => Array.from({ length: 7 }, (_, i) => on(r, mix(from, to, i / 6), grow));
  c.fillStyle = "#e2303c";
  poly(c, [...arc(1, 0.8), ...arc(0.86, 1).reverse()]);
  c.fillStyle = "#c2202c";
  poly(c, [on(0.86, 0, 1.4), on(0.6, -0.34, 1.6), on(0.56, -0.06, 1.6)]);
  c.fillStyle = "#f04a54";
  poly(c, [on(0.86, 0, 1.4), on(0.58, 0.34, 1.6), on(0.55, 0.08, 1.6)]);
  c.fillStyle = "#a81824";
  dot(c, ...on(0.85, 0, 1.6), 1.5);
}
/** Бөмбөр: бүсэнд зүүсэн */
function drum(c: Ctx, x: number, y: number) {
  c.fillStyle = "#e2303c";
  c.fillRect(x - 8, y - 5, 17, 10);
  c.strokeStyle = "#fff3c4";
  c.lineWidth = 0.9;
  c.beginPath();
  for (let i = 0; i < 4; i++) { c.moveTo(x - 8 + i * 4.25, y - 5); c.lineTo(x - 5.9 + i * 4.25, y + 5); c.lineTo(x - 3.75 + i * 4.25, y - 5); }
  c.stroke();
  c.fillStyle = "#f7f3ea";
  dot(c, x + 0.5, y - 5, 8.5, 2.2);
  c.fillStyle = "#c9a25e";
  c.fillRect(x - 8, y + 4, 17, 1.6);
}
const MARCH: Box = [-27, -84, 36, 8];
type Part = "drum" | "horn" | "salute" | "flag" | "walk";
/** Жагсах пионер: нэг алхааных нь кадрыг хадгалж хуулна */
function pioneer(c: Ctx, id: string, look: Look, part: Part, x: number, y: number, k: number, go: number) {
  replay(c, id, x, y, k, go, MARCH, (own, q) => {
    const beat = Math.sin(q * TAU * 2);
    const p: Pose = {
      turn: 0.8, walk: q, pace: 0.8, march: true, smile: part !== "horn",
      ...(part === "drum" ? { arms: [[0.02, -0.52 + beat * 0.1, 0.56], [0.02, -0.52 - beat * 0.1, 0.56]], hold: [(hx, hy) => line(own, "#e8c98a", 1.4, [hx, hy], [hx + 8, hy + 3 - beat * 3]), (hx, hy) => line(own, "#e8c98a", 1.4, [hx, hy], [hx + 8, hy + 3 + beat * 3])] } as Pose
        : part === "horn" ? { nod: -0.1, arms: [[0.02, 0.16, 0.62], null], hold: [(hx, hy) => { own.fillStyle = "#ffcf4a"; shape(own, `M${hx - 6} ${hy - 1.4} L${hx + 9} ${hy - 4} Q${hx + 14} ${hy - 6} ${hx + 16} ${hy - 11} L${hx + 19} ${hy + 1} Q${hx + 14} ${hy - 1} ${hx + 9} ${hy - 0.6} L${hx - 6} ${hy + 0.6} Z`); own.fillStyle = "#e2303c"; own.fillRect(hx + 1, hy, 8, 8); }, null] } as Pose
        : part === "salute" ? { arms: [[0.14, 0.5, 0.2], null], open: "flat" } as Pose
        : part === "flag" ? { arms: [[0.04, -0.2, 0.56], [0.04, -0.4, 0.5]] } as Pose : {}),
    };
    person(own, look, 0, 0, 1, p, SHADE.grass);
    neckerchief(own, look, p);
    if (part === "drum") drum(own, 11, -38);
  });
}
const BAND: readonly (readonly [Look, Part])[] = [
  [ROLE.pioneerBoy, "flag"], [ROLE.pioneerGirl, "horn"], [ROLE.pioneerBoy, "drum"], [ROLE.pioneerGirl, "salute"], [CAST.boy, "walk"], [ROLE.pioneerKid, "salute"], [CAST.girl, "walk"], [ROLE.pioneerGirl, "walk"],
];
/** Улаан бүчтэй хүүхдүүд бүрээ, бөмбөртэй жагсана */
const pioneers: Scene = {
  pose: 2.2,
  ...summer({ deco: (c, w) => { for (const [dx, s] of [[-96, 44], [94, 50], [150, 38]]) ger(c, w / 2 + dx, 95, s, false); for (let i = 0; i < w / 26; i++) { c.fillStyle = ["#ffffff", "#ffd34d", "#ff9ec4"][i % 3]; dot(c, rand(i) * w, 108 + rand(i + 5) * 10, 1.4); } } }),
  acts: [],
  mid: (c, w, t) => {
    const speed = 19;
    stream(w, t, speed, BAND.map(([look, part], i) => [(BAND.length - 1 - i) * 31, (x: number) => {
      const y = GROUND + 9 + (i % 2) * 4;
      pioneer(c, `pion${i}`, look, part, x, y, 0.92, (t * speed) / 34 + (i % 2) * 0.5);
      if (part !== "flag") return;
      // Байгууллагын улаан туг
      line(c, "#e8c98a", 1.9, [x + 9, y - 30], [x + 13, y - 100]);
      const wave = (q: number) => Math.sin(t * 5 - q * 5) * 2.4 * q;
      c.fillStyle = "#d8202e";
      c.beginPath();
      c.moveTo(x + 13, y - 100);
      for (let q = 0; q <= 1.01; q += 0.2) c.lineTo(x + 13 - q * 34, y - 100 + wave(q));
      for (let q = 1; q >= -0.01; q -= 0.2) c.lineTo(x + 12 - q * 34, y - 78 + wave(q));
      c.fill();
      c.fillStyle = "#ffd23f";
      star(c, x + 1, y - 89 + wave(0.4), 4.6);
    }] as const), 8 * 31, 40);
  },
  back: (c, w, t) => { for (let i = 0; i < 3; i++) { const [x, y, right] = orbit(t, w * (0.3 + i * 0.2), 26 + i * 6, w * 0.3, 6, 16 + i * 3, i * 0.3); at(c, x, y, 0.36, () => drawDove(c, t + i), !right); } },
  front: (c, w, t) => {
    for (let i = 0; i < Math.round(w / 45); i++) { const q = loop(t / (7 + rand(i) * 4) + rand(i + 3), 1); balloon(c, rand(i + 6) * w + Math.sin(q * 6 + i) * 7, 128 - q * 150, 4.6, ["#ff5d6c", "#ffd23f", "#4aa8f0", "#7de38b"][i % 4], rand(i + 6) * w, 142 - q * 150); }
  },
};

/** Дэлхийн бөмбөрцөг: (x, y) — төв */
function globe(c: Ctx, x: number, y: number, r: number, t: number) {
  glow(c, x, y, r * 1.7, "rgba(255,255,255,.7)", "rgba(180,226,255,0)");
  const g = c.createRadialGradient(x - r * 0.36, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#9fdcff");
  g.addColorStop(0.55, "#3a9be0");
  g.addColorStop(1, "#1a5fa8");
  c.fillStyle = g;
  dot(c, x, y, r);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  // Тивүүд: уртраг, өргөрөг, хэмжээ
  for (const [lon, lat, w, h, color] of [[0.3, 0.1, 0.34, 0.44, "#e8c05a"], [0.25, 0.75, 0.3, 0.22, "#6cc26a"], [1.4, 0.75, 0.62, 0.3, "#6cc26a"], [1.3, 0.3, 0.24, 0.26, "#e8a04a"], [2.3, -0.45, 0.26, 0.2, "#e8864a"], [4.4, 0.7, 0.42, 0.3, "#7ac874"], [5, -0.2, 0.26, 0.42, "#58b06a"], [4.7, 0.36, 0.14, 0.14, "#7ac874"]] as const) {
    const a = lon + t * 0.5;
    const near = Math.cos(a);
    if (near <= 0) continue;
    c.fillStyle = color;
    dot(c, x + Math.sin(a) * Math.cos(lat) * r, y - Math.sin(lat) * r, w * r * near, h * r);
  }
  c.strokeStyle = "rgba(255,255,255,.35)";
  c.lineWidth = 0.7;
  c.beginPath();
  for (const lat of [-0.5, 0, 0.5]) { c.moveTo(x - Math.cos(lat) * r, y - Math.sin(lat) * r); c.lineTo(x + Math.cos(lat) * r, y - Math.sin(lat) * r); }
  c.stroke();
  c.restore();
}
const WORLD: readonly Look[] = [ROLE.worldAfrica, CAST.woman, ROLE.worldEurope, ROLE.worldIndia, CAST.man, ROLE.worldLatin, CAST.youthBlue, ROLE.memberDeel, ROLE.worldAfrica, CAST.lady];
/** 1967 он: олон орны оюутнууд бөмбөрцгийг тойрон бүжиглэнэ */
const students: Scene = {
  pose: 2,
  ...plaza({ sky: ["#1f78d8", "#84c8f8", "#fff4dc"], now: false }),
  acts: [
    main(204, {
      live: (c, t) => {
        const turn = t * 0.32;
        const place = WORLD.map((look, i) => { const a = (i / WORLD.length) * TAU + turn; return { look, i, x: Math.sin(a) * 86, near: Math.cos(a) }; }).sort((a, b) => a.near - b.near);
        const dance = (from: number, to: number) => {
          for (const { look, i, x, near } of place) {
            if (near < from || near >= to) continue;
            const beat = Math.sin(t * 5 + i * Math.PI);
            const out = 0.66 - Math.abs(x / 86) * 0.24;
            person(c, look, x, GROUND + 3 + near * 9, 0.62 + near * 0.07, { turn: near > 0 ? beat * 0.12 : beat * 0.12 - x / 200, sway: beat * 0.05, tilt: beat * 0.06, jump: Math.abs(beat) * 3.4, blink: blink(t, i), smile: true, arms: [[out, 0.34 + beat * 0.08, 0.06], [out, 0.34 - beat * 0.08, 0.06]], open: "flat" }, SHADE.snow);
          }
        };
        dance(-2, 0);
        const y = 50 + Math.sin(t * 1.4) * 2;
        c.fillStyle = "rgba(20,30,60,.2)";
        dot(c, 0, GROUND + 3, 22, 3);
        globe(c, 0, y, 27, t);
        dance(0, 2);
      },
    }),
  ],
  back: (c, w, t) => {
    // Олон өнгийн далбаат хэлхээ
    for (let j = 0; j < 2; j++) for (let i = 0; i < w / 9; i++) { const q = (i * 9) / w; const [x, y] = [i * 9, 8 + j * 9 + Math.sin(q * Math.PI * (j + 2)) * 6]; c.fillStyle = ["#e2404a", "#ffd23f", "#2f8fe0", "#3aa35f", "#ffffff", "#b06ae0"][(i + j * 2) % 6]; poly(c, [[x, y], [x + 7, y], [x + 3.5 + Math.sin(t * 5 + i) * 1.2, y + 8]]); }
    for (let i = 0; i < 4; i++) { const [x, y, right] = orbit(t, w * (0.2 + i * 0.2), 34 + i * 4, w * 0.24, 7, 14 + i * 2, i * 0.24); at(c, x, y, 0.4, () => drawDove(c, t + i), !right); }
  },
};

/** Цамхагт кран: (x, y) — ёроол; hook — дэгээний байрлал [гарын дагуу, доош] */
function crane(c: Ctx, x: number, y: number, h: number, long: number, hook: Pt, flip = 1) {
  const color = "#f2b632";
  const truss = (a: Pt, b: Pt, n: number, wide: number) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const len = Math.hypot(dx, dy);
    const [nx, ny] = [(-dy / len) * wide, (dx / len) * wide];
    line(c, color, 1, a, b);
    line(c, tone(color, -0.2), 1, [a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]);
    for (let i = 0; i < n; i++) line(c, tone(color, -0.1), 0.6, [mix(a[0], b[0], i / n) + (i % 2 ? nx : 0), mix(a[1], b[1], i / n) + (i % 2 ? ny : 0)], [mix(a[0], b[0], (i + 1) / n) + (i % 2 ? 0 : nx), mix(a[1], b[1], (i + 1) / n) + (i % 2 ? 0 : ny)]);
  };
  truss([x, y], [x, y - h], 12, 3.4);
  truss([x - flip * long * 0.3, y - h], [x + flip * long, y - h], 14, 3);
  line(c, "#5a6474", 0.6, [x, y - h - 11], [x + flip * long * 0.8, y - h]);
  line(c, "#5a6474", 0.6, [x, y - h - 11], [x - flip * long * 0.28, y - h]);
  line(c, color, 1.6, [x, y - h], [x, y - h - 11]);
  c.fillStyle = "#6b7382";
  c.fillRect(x - flip * long * 0.3 - 4, y - h - 1, 8, 7);
  const hx = x + flip * hook[0];
  c.fillStyle = "#3a4150";
  c.fillRect(hx - 2.4, y - h + 1, 4.8, 2.4);
  line(c, "#3a4150", 0.6, [hx, y - h + 3], [hx, y - h + hook[1]]);
  return [hx, y - h + hook[1]] as const;
}
/** Угсармал байр: нэг давхар, жижиг цонхнуудтай */
const STOREY = 10.4;
function storey(c: Ctx, x: number, y: number, n: number) {
  const w = n * 11;
  c.fillStyle = fade(c, x, 0, x + w, 0, "#f7efe0", "#e6d9c2", "#c4b59c");
  c.fillRect(x, y - STOREY, w, STOREY);
  c.fillStyle = "rgba(90,70,50,.3)";
  c.fillRect(x, y - 0.8, w, 0.8);
  for (let i = 0; i < n; i++) { c.fillRect(x + i * 11, y - STOREY, 0.6, STOREY); c.fillStyle = "#7fb0da"; c.fillRect(x + i * 11 + 2.8, y - STOREY + 2.6, 5.6, 5); c.fillStyle = "rgba(90,70,50,.3)"; }
}
/** Залуусын бүтээн байгуулалт: кран давхар нэмж, өрлөгчин, гагнуурчин, мод тарьж буй залуус */
const builders: Scene = {
  pose: 7,
  ...summer({
    sky: ["#2376d8", "#85c6f7", "#fff2d4"], ground: ["#a8935c", "#dcc68c", "#b39a60"], tuft: "#8aa04c",
    deco: (c, w) => { for (const [dx, bw, h, wall] of [[-128, 34, 44, "#f0dfc0"], [92, 40, 38, "#e8d0b0"], [140, 32, 52, "#f4ead8"], [-172, 36, 36, "#ead8bc"], [180, 34, 44, "#e8dcc4"]] as const) block(c, w / 2 + dx - bw / 2, 96, bw, h, wall, { step: [7, 8] }); },
  }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.builderWoman, -10, GROUND + 6, K, 0.6], [ROLE.builder, 13, GROUND + 10, K, 0.6]], "wave", SHADE.dry) }),
    main(200, {
      live: (c, t) => {
        const FLOORS = 6;
        const cycle = 3;
        const k = loop(t, FLOORS * cycle + 3);
        const done = Math.min(FLOORS, Math.floor(k / cycle));
        const q = loop(k, cycle) / cycle;
        const base = 97;
        for (let i = 0; i < done; i++) replay(c, "davhar", -44, base - i * STOREY, 1, 0, [-1, -12, 80, 2], (own) => storey(own, 0, 0, 7));
        if (k >= FLOORS * cycle) { c.fillStyle = "#fffbe0"; for (const [x, y, o] of [[-40, 36, 0], [28, 44, 1], [-6, 32, 2]]) twinkle(c, x, y, 7, Math.max(0, Math.sin(t * 5 + o))); }
        // Кран дараагийн давхрыг авчирна
        const top = base - done * STOREY;
        const [reach, drop] = done < FLOORS ? [mix(20, 80, ease(clamp(q / 0.6))), mix(20, top - STOREY - 19.6, ease(clamp((q - 0.5) / 0.5)))] : [30, 16];
        const [hx, hy] = crane(c, 74, base + 1, 84, 92, [reach, drop], -1);
        if (done < FLOORS) { line(c, "#3a4150", 0.5, [hx, hy - 4], [hx - 30, hy + 1]); line(c, "#3a4150", 0.5, [hx, hy - 4], [hx + 30, hy + 1]); storey(c, hx - 38.5, hy + 1 + STOREY, 7); }
        // Гагнуурчин
        const spark = Math.sin(t * 2.2) > -0.4;
        person(c, ROLE.welder, 62, GROUND + 9, 0.74, { ...idle(t, 2), look: 0, turn: 0.7, squat: 0.24, bow: 0.3, nod: 0.1, arms: [[-0.05, -0.3, 0.7], [0.02, -0.5, 0.5]], hold: [(x, y) => line(c, "#3a4150", 2, [x - 2, y - 2], [x + 9, y + 5]), null] }, SHADE.dry);
        c.fillStyle = "#6b7382";
        c.fillRect(82, GROUND - 14, 18, 3.4);
        c.fillRect(89, GROUND - 11, 3.4, 22);
        if (spark) { glow(c, 88, GROUND - 14, 17, "rgba(200,230,255,.95)", "rgba(160,206,255,0)"); for (let i = 0; i < 11; i++) { const v = loop(t * 2.4 + i / 11, 1); c.fillStyle = `rgba(255,232,150,${1 - v})`; dot(c, 88 + Math.cos(i * 1.3) * v * 14, GROUND - 14 + Math.sin(i * 1.3) * v * 7 + v * v * 17, 0.8); } }
        // Өрлөгчин эмэгтэй
        const lay = Math.sin(t * 2.6);
        for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) { c.fillStyle = (i + row) % 2 ? "#c2603f" : "#b0523a"; c.fillRect(-99 + i * 8 + (row % 2) * 4, GROUND + 7 - row * 5.4, 7.4, 4.8); }
        person(c, ROLE.builderWoman, -44, GROUND + 9, 0.76, { ...idle(t, 3), look: 0, turn: -0.8, bow: 0.24 + lay * 0.05, nod: 0.12, arms: [[0.02, -0.34 + lay * 0.08, 0.7], [0.02, -0.5, 0.5]], hold: [(x, y) => { c.fillStyle = "#c2603f"; c.fillRect(x - 6, y - 2, 11, 5); }, null], smile: true }, SHADE.dry);
        // Мод тарих залуу
        const dig = Math.max(0, Math.sin(t * 2.2));
        line(c, "#7a5230", 1.8, [16, GROUND + 12], [16, GROUND - 14]);
        for (const [dx, dy, r] of [[-4, -15, 6], [4, -17, 6.4], [0, -23, 6.6]]) { c.fillStyle = dy < -20 ? "#7ccf6a" : "#4fa656"; dot(c, 16 + dx + Math.sin(t * 1.4) * 0.6, GROUND + dy, r); }
        person(c, CAST.youthBlue, -9, GROUND + 14, 0.74, { ...idle(t, 5), look: 0, turn: 0.76, bow: 0.2 + dig * 0.16, nod: 0.08, arms: [[0, -0.44 - dig * 0.1, 0.56], [0.02, -0.2 - dig * 0.1, 0.5]], smile: true, hold: [(x, y) => { line(c, "#a8703f", 2.2, [x - 8, y - 15], [x + 9, y + 20]); c.fillStyle = "#8f98a8"; c.save(); c.translate(x + 9, y + 20); c.rotate(-0.45); shape(c, "M-4 0 L4 0 L3.4 10 Q0 13 -3.4 10 Z"); c.restore(); }, fist] }, SHADE.dry);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[CAST.youthOrange, -10, GROUND + 6, K, -0.6], [ROLE.builder, 13, GROUND + 10, K, -0.6]], "wave", SHADE.dry) }),
  ],
};

// ================= Ардчилал =================

const PEOPLE: readonly Look[] = [ROLE.city1, ROLE.city2, ROLE.city3, ROLE.city4, ROLE.city5, CAST.fighterBrown, ROLE.city3, CAST.womanWinter];
/** Хоёр хүний өргөсөн монгол бичигтэй уриа */
function placard(c: Ctx, x: number, y: number, w: number, h: number, color: string, ink: string, t: number, seed: number) {
  const wave = Math.sin(t * 2.2 + seed) * 1.2;
  for (const dx of [0, w]) line(c, "#a8784a", 1.6, [x + dx, y - 2], [x + dx, y + h + 26]);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + w / 2, y + 2.4 + wave, x + w, y);
  c.lineTo(x + w, y + h);
  c.quadraticCurveTo(x + w / 2, y + h + 2.4 + wave, x, y + h);
  c.fill();
  const n = Math.floor((w - 5) / 6.4);
  for (let i = 0; i < n; i++) script(c, x + 5.6 + i * 6.4, y + 4 + Math.sin((i / n) * Math.PI) * 1.6, h - 7, ink, seed + i, 0.7);
}
/** 1989–1990: өвлийн талбайд цугларсан олон, уриа, чанга яригч, хонх */
const square: Scene = {
  pose: 3,
  ...plaza({ sky: ["#27509a", "#8fa6dc", "#ffcf9a"], now: false, snow: true }),
  acts: [
    side(1, 52, { live: (c, t) => crowd(c, t, [[ROLE.city5, -11, GROUND + 7, K, 0.6], [ROLE.city1, 13, GROUND + 11, K, 0.6]], "cheer", SHADE.snow) }),
    main(200, {
      still: (c) => {
        c.fillStyle = fade(c, 0, 88, 0, 104, "#e9edf5", "#a9b6cf");
        c.fillRect(-26, 93, 52, 10);
        c.fillStyle = "#ffffff";
        c.fillRect(-26, 92, 52, 2);
      },
      live: (c, t, env) => {
        // Арын олон: хоёр эгнээ
        const back: Member[] = Array.from({ length: 9 }, (_, i) => [PEOPLE[(i * 5) % 8], -92 + i * 23, 97 + (i % 2) * 2, 0.44, i < 4 ? 0.5 : i > 4 ? -0.5 : 0]);
        crowd(c, t, back.filter((_, i) => i !== 4), "cheer", SHADE.snow);
        placard(c, -97, 27, 54, 29, "#ffffff", "#b3202c", t, 3);
        placard(c, 42, 24, 56, 29, "#2f6fc4", "#ffffff", t, 9);
        // Илтгэгч чанга яригчтай
        const talk = Math.sin(t * 7) > -0.2;
        person(c, ROLE.speaker, 0, GROUND - 7, 0.76, { ...idle(t, 1), turn: 0.3, look: Math.sin(t * 0.8) * 0.3, shout: false, arms: [[0.1, 0.1, 0.5], [0.24, 0.66 + Math.sin(t * 3.4) * 0.12, 0.16]], hold: [(x, y) => { c.fillStyle = "#eef2f9"; poly(c, [[x - 4, y - 5], [x + 11, y - 11], [x + 11, y + 4], [x - 4, y - 1]]); c.fillStyle = "#e2404a"; c.fillRect(x + 10, y - 11.6, 2.4, 16.2); if (talk) { c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 1.3; for (let i = 0; i < 3; i++) { const q = loop(t * 1.6 + i / 3, 1); c.globalAlpha = 1 - q; c.beginPath(); c.arc(x + 8, y - 3.6, 9 + q * 14, -0.6, 0.6); c.stroke(); } c.globalAlpha = 1; } }, fist] }, SHADE.snow);
        // Урд эгнээ
        crowd(c, t + 0.5, [[ROLE.city2, -46, GROUND + 7, 0.7, 0.5], [ROLE.city4, 46, GROUND + 7, 0.7, -0.5]], "clap", SHADE.snow);
        crowd(c, t, [[ROLE.city1, -84, GROUND + 9, 0.74, 0.5], [CAST.womanWinter, 86, GROUND + 9, 0.74, -0.5]], "cheer", SHADE.snow);
        // Хонх: дуугарах бүрд цуурай нь тархана
        const ring = Math.sin(t * 4.4);
        const [bx, by] = [-64, GROUND + 13];
        person(c, ROLE.city3, bx, by, 0.76, { ...idle(t, 6), turn: 0.4, smile: true, arms: [null, [0.14 + ring * 0.05, 0.5, 0.46]], hold: [null, (x, y) => { c.save(); c.translate(x, y); c.rotate(ring * 0.5); line(c, "#7a4e2c", 2.6, [0, 2], [0, -4]); c.fillStyle = fade(c, -7, 0, 7, 0, "#fff0ae", "#f0b63e", "#a8701c"); shape(c, "M0 -4 Q5 -4 5.4 -10 Q5.6 -15 9 -18 L-9 -18 Q-5.6 -15 -5.4 -10 Q-5 -4 0 -4 Z"); c.fillStyle = "#7a4a14"; dot(c, -ring * 3, -19, 1.9); c.restore(); }] }, SHADE.snow);
        flag(c, cloth("star", env.flag), 71, GROUND - 71, 31, t);
        line(c, "#e8c98a", 1.8, [71, GROUND - 72], [71, GROUND - 22]);
        person(c, CAST.boyWinter, 63, GROUND + 14, 0.78, { ...idle(t, 7), turn: -0.3, smile: true, arms: [null, [0.14, 0.16, 0.4]], hold: [null, fist] }, SHADE.snow);
      },
    }),
    side(2, 52, { live: (c, t) => crowd(c, t + 0.4, [[ROLE.city3, -12, GROUND + 7, K, -0.6], [ROLE.city2, 12, GROUND + 11, K, -0.6]], "cheer", SHADE.snow) }),
  ],
  front: (c, w, t) => {
    // Жавартай өглөөний амьсгал
    for (let i = 0; i < Math.round(w / 34); i++) { const q = loop(t / 2.6 + rand(i), 1); c.fillStyle = `rgba(255,255,255,${0.34 * Math.sin(q * Math.PI)})`; dot(c, rand(i + 4) * w + q * 7, 62 + rand(i + 9) * 24 - q * 7, 2 + q * 5, 1.6 + q * 3); }
  },
};

/** 1990.07: олон намын анхны сонгууль — хөдөөгийн гэр хэсэгт иргэд саналаа өгнө */
const vote: Scene = {
  pose: 4.4,
  ...summer({ deco: (c, w) => { ger(c, w / 2 + 62, 98, 80, false); ger(c, w / 2 - 128, 96, 40, false); } }),
  acts: [
    main(200, {
      still: (c) => {
        // Нэр дэвшигчдийн самбар
        for (const x of [-94, -52]) line(c, "#7a5230", 2.2, [x, GROUND], [x, 46]);
        c.fillStyle = "#fff8e6";
        c.fillRect(-96, 42, 46, 30);
        for (let i = 0; i < 4; i++) { const x = -93.4 + i * 10.8; c.fillStyle = ["#2f8fe0", "#e2404a", "#3aa35f", "#f2b93c"][i]; c.fillRect(x, 45, 9.4, 24); c.fillStyle = "#fff8e6"; dot(c, x + 4.7, 52, 2.4); c.fillRect(x + 1.4, 56, 6.6, 5); c.fillRect(x + 1.4, 63, 6.6, 1); c.fillRect(x + 1.4, 65.4, 4.6, 1); }
        pole(c, 98, GROUND, 82, 1.6);
      },
      live: (c, t, { flag: image }) => {
        flag(c, cloth("star", image), 97, 20, 34, t, -1);
        const y = GROUND + 9;
        // Хэсгийн хорооны гишүүн
        stand(c, t, ROLE.memberWoman, 58, y - 6, 3, { seat: 28, turn: -0.4, look: -0.1, nod: 0.06, smile: true, arms: [[-0.12, -0.42, 0.5], [-0.12, -0.42 + Math.sin(t * 7) * 0.02, 0.5]], hold: [null, (x, yy) => line(c, "#26304a", 1.4, [x - 2, yy + 4], [x + 3, yy - 6])] }, SHADE.grass, 0.72);
        const { q } = queue(c, t, [ROLE.herderBlue, CAST.grandma, ROLE.member, CAST.lady, CAST.grandpa, CAST.youthBlue, ROLE.lama, CAST.woman], {
          stop: 1, gap: 26, seconds: 3, count: 4, y, k: 0.74, away: 0,
          act: (_, k) => { const reach = pulse(k, 0.06, 0.96, 0.3); return { bow: reach * 0.1, nod: reach * 0.14, smile: k > 0.6, arms: [[0.02, mix(-0.6, 0.1, reach), mix(0.3, 0.72, reach)], null], hold: k < 0.62 ? [(x, yy) => { c.fillStyle = "#ffffff"; c.fillRect(x - 1, yy - 6, 10, 7); c.fillStyle = "#2f6fc4"; c.fillRect(x + 1, yy - 4, 6, 0.8); c.fillRect(x + 1, yy - 2, 4, 0.8); }, null] : undefined }; },
        });
        desk(c, 40, GROUND + 12, 44, 26, "#2f6fc4", "#ffffff");
        // Саналын хайрцаг
        const [bx, by] = [30, GROUND - 15];
        c.fillStyle = fade(c, bx - 11, 0, bx + 11, 0, "#ffffff", "#dfe8f5", "#a9bbd6");
        c.fillRect(bx - 11, by - 19, 22, 19);
        c.fillStyle = "#c2303a";
        c.fillRect(bx - 11.6, by - 20.4, 23.2, 2.4);
        c.fillStyle = "#3a1a1a";
        c.fillRect(bx - 5, by - 20, 10, 1.1);
        c.drawImage(emblem(), bx - 3.7, by - 16.4, 7.4, 14.8);
        const drop = clamp((q - 0.6) / 0.2);
        if (drop > 0 && drop < 1) { c.save(); c.beginPath(); c.rect(bx - 20, 0, 40, by - 19.6); c.clip(); c.fillStyle = "#ffffff"; c.fillRect(bx - 4.4, by - 28 + drop * 9, 8.8, 7); c.restore(); }
        // Хүчинтэй санал
        const ok = between(q, 0.8, 1.05, 0.12);
        if (ok > 0) { glow(c, bx, by - 29, 13 * ok, "rgba(140,240,160,.85)", "rgba(120,230,150,0)"); c.strokeStyle = "#1f9a4a"; c.lineWidth = 2.4 * ok; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(bx - 4, by - 29); c.lineTo(bx - 1, by - 26); c.lineTo(bx + 5, by - 33); c.stroke(); }
      },
    }),
    side(1, 50, { live: (c, t) => horseman(c, ROLE.herderRed, "dun", 0, GROUND + 5, 0.62, t * 0.02, { kind: "stand", pose: { smile: true, blink: blink(t, 4), arms: [[-0.05, -0.36, 0.5], waving(t)] } }) }),
  ],
};

/** Ханын цаг: h, m — цаг, минут */
function clock(c: Ctx, x: number, y: number, r: number, h: number, m: number) {
  c.fillStyle = "#7a4a2c";
  dot(c, x, y, r + 2.4);
  c.fillStyle = "#ffcf5a";
  dot(c, x, y, r + 1);
  c.fillStyle = "#fffdf4";
  dot(c, x, y, r);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line(c, "#4a3a34", i % 3 ? 0.6 : 1.2, [x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82], [x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94]); }
  const hand = (a: number, long: number, wide: number) => line(c, "#26304a", wide, [x, y], [x + Math.sin(a) * r * long, y - Math.cos(a) * r * long]);
  hand(((h % 12) + m / 60) * (TAU / 12), 0.52, 1.7);
  hand((m / 60) * TAU, 0.78, 1.1);
  c.fillStyle = "#c2303a";
  dot(c, x, y, 1.3);
}
/** 1992.01.13, 11 цаг 35 минут: Ардын Их Хурал шинэ Үндсэн хуулийг батална */
const adopted: Scene = {
  pose: 6,
  ...room({ wall: ["#24446e", "#3f6ea4", "#2c5080"], floor: ["#8a5a3a", "#4a2c1c"], pillar: "#e6d9c0", beam: ["#7a4a2c", "#ffcf5a", "#c2303a"], span: [100, 58], deco: (c, w) => {
    // Модон самбаран хана
    for (let x = loop(w / 2, 22) - 22; x < w; x += 22) { c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 0.8; c.strokeRect(x + 2, 16, 18, 70); }
  } }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.memberOld, -11, GROUND + 6, K, 0.6], [ROLE.memberDeel, 13, GROUND + 11, K, 0.6]], "clap", SHADE.floor) }),
    main(200, {
      over: (c) => { desk(c, 0, GROUND + 4, 44, 26, "#8a4a24", "#ffcf5a"); c.drawImage(emblem(), -5.6, GROUND - 19, 11.2, 22.4); },
      live: (c, t, { flag: image }) => {
        const k = loop(t, 12);
        // Цаг 11:30 → 11:35
        clock(c, -54, 32, 14, 11, 30 + 5 * clamp((k - 0.4) / 2.4));
        const yes = pulse(k, 2.8, 11.6, 0.5);
        if (yes) { c.strokeStyle = `rgba(255,226,130,${0.9 * yes * (1 - loop(t, 1))})`; c.lineWidth = 1.6; c.beginPath(); c.arc(-54, 32, 17 + loop(t, 1) * 11, 0, TAU); c.stroke(); }
        flag(c, image, 40, 20, 38, t);
        pole(c, 40, 88, 70, 1.5);
        // Үндсэн хуулийг толгой дээрээ өргөхөд алтан туяа цацарна
        const [bx, by] = [0, mix(71, 26, yes)];
        const hands = (s: 1 | -1) => toward(0, GROUND + 2, 0.62, s * 9.6, by + 5, 6);
        const lift: Pose = { ...idle(t, 1), look: 0, tilt: 0, turn: 0, nod: -0.1 * yes, smile: yes > 0.4, shout: yes < 0.2 && Math.sin(t * 7) > 0, arms: [[0.1, 0.4, 0.3], [0.1, 0.4, 0.3]], grab: [hands(-1), hands(1)], touch: 1 };
        if (yes) { glow(c, bx, by, 36 * yes, "rgba(255,232,150,.95)", "rgba(255,210,100,0)"); rays(c, bx, by, 52 * yes, 16, "255,236,160", t * 0.3); }
        at(c, bx, by, 1, () => {
          c.fillStyle = "#1f4a94";
          c.beginPath();
          c.roundRect(-9.4, -12, 18.8, 23, 1.6);
          c.fill();
          c.strokeStyle = "#ffcf5a";
          c.lineWidth = 0.9;
          c.strokeRect(-7.8, -10.4, 15.6, 19.8);
          c.drawImage(emblem(), -4.2, -8.4, 8.4, 16.8);
          c.fillStyle = "#fff8e6";
          c.fillRect(-8.4, 11, 17.6, 1.6);
        });
        person(c, ROLE.member, 0, GROUND + 2, 0.62, { ...lift, hold: [fist, fist] }, NONE);
        const clap = yes > 0.4;
        crowd(c, t, [[ROLE.memberTan, -84, GROUND + 6, 0.68, 0.5], [ROLE.memberWoman, -36, GROUND + 2, 0.64, 0.4], [ROLE.memberDeel, 62, GROUND + 2, 0.66, -0.5], [ROLE.memberOld, 86, GROUND + 6, 0.68, -0.5]], clap ? "clap" : "listen", SHADE.floor);
        // Урд эгнээний гишүүд ар талаараа
        crowd(c, t + 0.4, [[ROLE.member, -92, GROUND + 66, 0.92, 1.9], [ROLE.memberDeel, -50, GROUND + 67, 0.92, 2], [ROLE.memberWoman, 50, GROUND + 63, 0.92, 2], [ROLE.memberTan, 92, GROUND + 66, 0.92, -1.9]], clap ? "clap" : "listen", NONE);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[ROLE.memberWoman, -12, GROUND + 6, K, -0.6], [ROLE.member, 12, GROUND + 11, K, -0.6]], "clap", SHADE.floor) }),
  ],
};

/** Хагас тойрог суудлууд: 126 — эхний 76 нь анхнаасаа */
const CHAIRS: readonly Pt[] = (() => {
  const list: Pt[] = [];
  for (let row = 0; row < 7; row++) {
    const n = 12 + row * 2;
    for (let i = 0; i < n; i++) { const a = Math.PI * (0.04 + (0.92 * i) / (n - 1)); list.push([-Math.cos(a) * (40 + row * 8.6), 87 - Math.sin(a) * (24 + row * 7.2)]); }
  }
  return list;
})();
/** Улсын Их Хурлын суудлууд 76-аас 126 болж нэмэгдэнэ */
const seats: Scene = {
  pose: 9,
  ...room({ wall: ["#16284e", "#2a4a86", "#1c3462"], floor: ["#5a4a4a", "#2c2430"], beam: ["#7a4a2c", "#ffcf5a", "#c2303a"] }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[CAST.lady, -11, GROUND + 6, K, 0.6], [ROLE.member, 13, GROUND + 11, K, 0.6]], "clap", SHADE.floor) }),
    main(200, {
      live: (c, t, { flag: image }) => {
        const k = loop(t, 13);
        const n = 76 + Math.round(50 * clamp((k - 3) / 4.4));
        const out = 1 - during(k, 12.3, 13);
        CHAIRS.forEach(([x, y], i) => {
          const own = i < 76 ? clamp(k * 90 - i, 0, 1) * out : i < n ? out : 0;
          c.fillStyle = "rgba(255,255,255,.12)";
          dot(c, x, y, 3, 2.7);
          if (!own) return;
          const fresh = i >= 76;
          c.globalAlpha = own;
          c.fillStyle = fresh ? "#ffc93c" : "#5ab4ff";
          dot(c, x, y, 2.9, 2.6);
          c.fillStyle = "rgba(255,255,255,.7)";
          dot(c, x - 0.8, y - 0.9, 0.9, 0.7);
          c.globalAlpha = 1;
          if (fresh && i > n - 5 && n < 126) glow(c, x, y, 9, "rgba(255,232,150,.95)", "rgba(255,210,100,0)");
        });
        for (const s of [-1, 1]) { pole(c, s * 30, GROUND - 4, 46, 1.3); flag(c, image, s * 30, GROUND - 49, 19, t + s, s < 0 ? -1 : 1); }
        person(c, ROLE.member, 0, GROUND, 0.6, { ...idle(t, 1), turn: 0, look: Math.sin(t * 0.8) * 0.3, shout: Math.sin(t * 7) > 0.2, arms: [[0.04, -0.46, 0.44], [0.12, -0.24 + Math.sin(t * 2) * 0.14, 0.5]], open: "flat" }, NONE);
        // Индэр: самбарт нь суудлын тоо гарна
        desk(c, 0, GROUND + 10, 48, 30, "#8a4a24", "#ffcf5a");
        c.fillStyle = "#0c1a3c";
        c.strokeStyle = "#ffcf5a";
        c.lineWidth = 1;
        c.beginPath();
        c.roundRect(-19, GROUND - 13.4, 38, 18, 2.4);
        c.fill();
        c.stroke();
        c.font = "800 16px Georgia, serif";
        c.textAlign = "center";
        c.fillStyle = n > 76 ? "#ffd75a" : "#a9d8ff";
        c.fillText(`${n}`, 0, GROUND + 1);
        const joy = n === 126 && k < 12;
        crowd(c, t, [[ROLE.memberDeel, -80, GROUND + 11, 0.74, 0.6], [ROLE.memberWoman, -54, GROUND + 15, 0.74, 0.6], [ROLE.memberTan, 56, GROUND + 15, 0.74, -0.6], [CAST.lady, 82, GROUND + 11, 0.74, -0.6]], joy ? "clap" : "listen", SHADE.floor);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t + 1, [[ROLE.memberDeel, -12, GROUND + 6, K, -0.6], [ROLE.memberOld, 12, GROUND + 11, K, -0.6]], "clap", SHADE.floor) }),
  ],
};

export const REPUBLIC = { seal, khural, republic, capital, soyombo, star: starScene, youth, pioneers, students, builders, square, vote, adopted, seats } satisfies Record<string, Scene>;
