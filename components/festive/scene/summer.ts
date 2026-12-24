import { drawEagle, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { at, dot, during, fade, line, loop, mix, poly, pulse, rand, TAU, type Ctx } from "@/components/festive/scene/pen";
import type { Look } from "@/components/festive/scene/people";
import { balloon, banner, blossom, cloud, flag, ger, grass, note, pole, tree, twinkle } from "@/components/festive/scene/props";
import { blink, GROUND, HEIGHT, meadow, mountains, person, sky, stars, stream, type Scene } from "@/components/festive/scene/scene";
import { gallop } from "@/components/festive/scene/winter";

// Зуны баярууд: Эх үрсийн баяр, Наадам, Залуучуудын өдөр.

/** Салхинд найгах өвс, цэцэг */
function flowers(c: Ctx, w: number, green = "#4d9a4a") {
  for (let i = 0, x = 4; x < w; i++, x += 15 + rand(i) * 18) {
    if (i % 3) grass(c, x, 108 + rand(i + 2) * 8, 7, green);
    else blossom(c, x, 107 + rand(i + 5) * 9, 2.7, ["#ffffff", "#ffd34d", "#ff9ec4", "#8fd3ff"][(i / 3) % 4 | 0], "#f2a03d");
  }
}

// ================= Эх үрсийн баяр — бөмбөлөг, цаасан шувуу, савангийн хөөс, дүүжин даажин, солонго =================

const BUNCH = [[-9, -58, "#ff5d6c"], [7, -66, "#ffd23f"], [20, -55, "#4aa8f0"], [3, -48, "#7de38b"]] as const;

function bubble(c: Ctx, x: number, y: number, r: number, a: number) {
  c.globalAlpha = a;
  c.fillStyle = "rgba(255,255,255,.2)";
  dot(c, x, y, r);
  c.lineWidth = 0.9;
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

export const ehUres: Scene = {
  pose: 1.9,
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
    // Цаасан шувуу хөөргөсөн хүү
    {
      w: 100,
      rank: 3,
      live: (c, t) => {
        const [kx, ky] = [26 + Math.sin(t * 0.9) * 9, 22 + Math.sin(t * 1.7) * 6];
        const pull = Math.sin(t * 1.7) * 0.2;
        c.strokeStyle = "rgba(255,255,255,.85)";
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(-14, 66);
        c.quadraticCurveTo(2, 62, kx, ky);
        c.stroke();
        c.save();
        c.translate(kx, ky);
        c.rotate(0.5 + Math.sin(t * 1.7) * 0.16);
        for (const [points, color] of [[[[0, -15], [11, 0], [0, 0]], "#ff5d6c"], [[[0, -15], [-11, 0], [0, 0]], "#ffd23f"], [[[11, 0], [0, 17], [0, 0]], "#4aa8f0"], [[[-11, 0], [0, 17], [0, 0]], "#ff9d3c"]] as const) {
          c.fillStyle = color;
          poly(c, points);
        }
        for (let i = 1; i < 6; i++) {
          const [x, y] = [Math.sin(t * 5 - i) * 2.4, 17 + i * 5.4];
          c.fillStyle = ["#ff5d6c", "#4aa8f0", "#ffd23f"][i % 3];
          poly(c, [[x - 3, y - 1.6], [x + 3, y + 1.6], [x + 3, y - 1.6], [x - 3, y + 1.6]]);
        }
        c.restore();
        person(c, CAST.jockeyBlue, -28, GROUND, 0.54, { turn: 0.5, arms: [0.7 + pull, 1.9 + pull], smile: true, lean: -0.06 - pull * 0.2, blink: blink(t, 3) });
      },
    },
    // Бөмбөлөгтэй охин, үсэрч баярлах найзууд
    {
      w: 132,
      rank: 1,
      live: (c, t) => {
        person(c, CAST.childYellow, -41, GROUND, 0.52, { arms: [2.5 + Math.sin(t * 7) * 0.2, 2.5 - Math.sin(t * 7) * 0.2], jump: Math.abs(Math.sin(t * 3.6)) * 22, smile: true });
        const rise = Math.abs(Math.sin(t * 3.6 + 1.05));
        person(c, CAST.childPink, 0, GROUND + 1, 0.54, {
          arms: [0.6, 2.2],
          hold: [null, (x, y) => BUNCH.forEach(([dx, dy, color], i) => balloon(c, x + dx + Math.sin(t * 1.6 + i) * 3, y + dy + Math.sin(t * 1.3 + i * 2) * 2, 12.5, color, x, y))],
          jump: rise * 11,
          smile: true,
        });
        person(c, CAST.childGreen, 41, GROUND, 0.5, { arms: [2.5 + Math.sin(t * 7 + 1) * 0.2, 2.5 - Math.sin(t * 7 + 1) * 0.2], jump: Math.abs(Math.sin(t * 3.6 + 2.1)) * 20, smile: true });
      },
    },
    // Савангийн хөөс
    {
      w: 84,
      rank: 2,
      live: (c, t) => {
        person(c, CAST.childPurple, -20, GROUND, 0.54, {
          turn: 0.6,
          arms: [0.5, 1.75],
          hold: [null, (x, y) => { line(c, "#ff5d6c", 2, [x, y + 3], [x + 1, y - 9]); c.strokeStyle = "#ff5d6c"; c.lineWidth = 2; c.beginPath(); c.arc(x + 1.5, y - 14, 5, 0, TAU); c.stroke(); }],
          blink: blink(t, 6),
        });
        for (let i = 0; i < 8; i++) {
          const k = loop(t / 5 + i / 8, 1);
          bubble(c, 2 + k * 34 + Math.sin(k * 7 + i) * 5, 62 - k * 56 + Math.sin(i * 3) * 5, 2.4 + rand(i) * 4 + k * 1.5, Math.sin(k * Math.PI) ** 0.6);
        }
      },
    },
    // Дүүжин даажин
    {
      w: 136,
      rank: 4,
      still: (c) => {
        c.fillStyle = "#e8743a";
        poly(c, [[-9, GROUND + 1], [9, GROUND + 1], [0, 84]]);
      },
      live: (c, t) => {
        const tilt = Math.sin(t * 2.4) * 0.24;
        c.save();
        c.translate(0, 84);
        c.rotate(tilt);
        line(c, "#4aa8f0", 5, [-54, 0], [54, 0]);
        line(c, "#8fd3ff", 1.6, [-54, -1.4], [54, -1.4]);
        for (const [x, look, i] of [[-46, CAST.childGreen, 0], [46, CAST.childYellow, 1]] as const) {
          line(c, "#ff5d6c", 2, [x * 0.76, 0], [x * 0.76, -11]);
          at(c, x, 5, 0.5, () => person(c, look, 0, 0, 1, { sit: 1, turn: x < 0 ? 0.6 : -0.6, arms: [1.05, 1.05], smile: (i ? -tilt : tilt) > 0.04, blink: blink(t, i) }));
        }
        c.restore();
      },
    },
    { w: 100, rank: 5, still: (c) => tree(c, 0, GROUND - 1, 88, "#7fce62", "#58a648") },
  ],
  front: (c, w, t) => {
    for (let i = 0; i < Math.round(w / 110); i++) {
      const k = loop(t / 9 + rand(i), 1);
      bubble(c, rand(i + 3) * w + Math.sin(k * 9 + i) * 8, 112 - k * 118, 2.4 + rand(i + 6) * 3.4, Math.sin(k * Math.PI) * 0.8);
    }
  },
};

// ================= Наадам — бүргэдэн дэвэлттэй бөхчүүд, есөн хөлт цагаан туг, уралдаанч хүүхдүүд, сурын харваа =================

/** Сурын бай: эгнээтэй «сур», онох үед нисэж унана */
function targets(c: Ctx, k: number) {
  c.fillStyle = "rgba(20,50,30,.24)";
  dot(c, 0, GROUND + 2, 20, 3.4);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4 - row; i++) {
      const hit = row === 2 || (row === 1 && i === 1);
      const q = hit ? k : 0;
      const [x, y] = [(i - (3 - row) / 2) * 9.4 + q * (12 + i * 7), GROUND - 2 - row * 7.6 - Math.sin(Math.min(1, q) * Math.PI) * 24 + q * row * 7.6];
      c.save();
      c.translate(x, y);
      c.rotate(q * (4 + i));
      c.fillStyle = row % 2 ? "#e8c98a" : "#d9a441";
      c.beginPath();
      c.roundRect(-4.4, -3.6, 8.8, 7.2, 1.6);
      c.fill();
      c.fillStyle = "#c22a34";
      c.fillRect(-4.4, -1.2, 8.8, 2.4);
      c.restore();
    }
}

const JOCKEYS: [Look, Parameters<typeof gallop>[2]][] = [
  [CAST.jockeyRed, "bay"],
  [CAST.jockeyBlue, "grey"],
  [CAST.jockeyGreen, "chestnut"],
  [CAST.jockeyRed, "black"],
  [CAST.jockeyBlue, "dun"],
];

export const naadam: Scene = {
  pose: 2.2,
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
    for (let i = 0; i < w / 150; i++) ger(c, 26 + i * 150 + rand(i) * 60, 91, 24 + rand(i + 4) * 8, false);
    flowers(c, w, "#4d9a3f");
  },
  acts: [
    // Сур харвагч, уухайлах шүүгч
    {
      w: 196,
      rank: 2,
      live: (c, t) => {
        const k = loop(t + 1.2, 6);
        const drawn = k < 2 ? during(k, 0.5, 1.7) : 0;
        const shot = (k - 2) / 0.4;
        const fall = Math.min(1, Math.max(0, (k - 2.4) / 0.8)) * (1 - during(k, 5.4, 5.9));
        at(c, 40, 0, 1, () => targets(c, fall));
        person(c, CAST.man, -66, GROUND, 0.66, {
          turn: 0.8,
          arms: [0.6 + drawn * 0.95, 1.52],
          hold: [
            null,
            (x, y) => {
              // Нум, татсан хөвч, сум
              c.strokeStyle = "#8a4a2a";
              c.lineWidth = 3.2;
              c.lineCap = "round";
              c.beginPath();
              c.moveTo(x - 8, y - 32);
              c.quadraticCurveTo(x + 1, y - 26, x + 3, y - 12);
              c.quadraticCurveTo(x + 5, y, x + 3, y + 12);
              c.quadraticCurveTo(x + 1, y + 26, x - 8, y + 32);
              c.stroke();
              const back = x - 9 - drawn * 26;
              c.strokeStyle = "#fff6e0";
              c.lineWidth = 1;
              c.beginPath();
              c.moveTo(x - 8, y - 32);
              c.lineTo(back, y);
              c.lineTo(x - 8, y + 32);
              c.stroke();
              if (k < 2) {
                line(c, "#e8c98a", 1.7, [back, y], [back + 44, y]);
                c.fillStyle = "#c22a34";
                poly(c, [[back + 44, y - 2.6], [back + 51, y], [back + 44, y + 2.6]]);
              }
            },
          ],
          blink: blink(t),
        });
        if (shot >= 0 && shot < 1) {
          const x = mix(-44, 34, shot);
          const y = 72 - Math.sin(shot * Math.PI) * 14 + shot * 20;
          line(c, "#e8c98a", 1.2, [x - 22, y - 3 + shot * -2], [x, y]);
          c.fillStyle = "#c22a34";
          dot(c, x, y, 1.9);
        }
        const uuhai = pulse(k, 2.7, 5.2, 0.3);
        person(c, CAST.boy, 76, GROUND, 0.6, { turn: -0.3, arms: [mix(0.5, 2.75, uuhai) + Math.sin(t * 8) * 0.12 * uuhai, mix(0.5, 2.75, uuhai) - Math.sin(t * 8) * 0.12 * uuhai], smile: uuhai > 0.3, jump: uuhai * Math.abs(Math.sin(t * 5)) * 5, blink: blink(t, 1) });
      },
    },
    {
      w: 196,
      rank: 1,
      live: (c, t) => {
        // Есөн хөлт цагаан туг
        for (let i = 0; i < 9; i++) {
          const row = i % 2;
          banner(c, (i - 4) * 9.4, 96 + row * 4, i === 4 ? 82 : 66 + row * 3, t + i * 0.3);
        }
        // Бүргэдэн дэвэлт: далавчаа дэлгэн, өвдгөө нугалан эргэнэ
        for (const [look, x, side] of [[CAST.wrestlerRed, -68, 1], [CAST.wrestlerBlue, 68, -1]] as const) {
          const beat = t * 2.3 + (side === 1 ? 0 : 0.6);
          const wing = 1.62 + Math.sin(beat) * 0.34;
          person(c, look, x + Math.sin(beat * 0.5) * 6 * side, GROUND + 1, 0.76, {
            turn: Math.sin(beat * 0.5) * 0.6 * side,
            arms: [wing + Math.sin(beat) * 0.12, wing - Math.sin(beat) * 0.12],
            stride: beat,
            pace: 0.7,
            lean: Math.sin(beat * 0.5) * 0.1,
            jump: Math.max(0, Math.sin(beat)) * 3,
            smile: Math.sin(beat * 0.25) > 0.2,
            blink: blink(t, side + 2),
          });
        }
      },
    },
    {
      w: 116,
      rank: 3,
      still: (c) => {
        ger(c, 8, GROUND - 2, 96, false);
        pole(c, -46, GROUND + 1, 78, 1.8);
      },
      live: (c, t, { flag: image }) => flag(c, image, -45, GROUND - 76, 40, t),
    },
    {
      w: 92,
      rank: 4,
      live: (c, t) => {
        person(c, CAST.woman, -18, GROUND, 0.6, { turn: 0.2, arms: [0.5, 2.5 + Math.sin(t * 6) * 0.22], smile: true, blink: blink(t, 8) });
        person(c, CAST.girl, 20, GROUND + 1, 0.5, { turn: -0.2, arms: [2.5 + Math.sin(t * 6 + 1) * 0.22, 2.5 - Math.sin(t * 6 + 1) * 0.22], jump: Math.abs(Math.sin(t * 4)) * 7, smile: true });
      },
    },
  ],
  back: (c, w, t) => {
    const [x, y, right] = orbit(t, w * 0.5, 22, w * 0.3, 7, 21);
    at(c, x, y, 0.42, () => drawEagle(c, t), !right);
  },
  // Хурдан морьд араар нь өнгөрнө
  mid: (c, w, t) =>
    stream(w, t, 74, JOCKEYS.map(([look, coat], i) => [i * 52 + rand(i) * 14, (x) => gallop(c, look, coat, x, 95 + (i % 3) * 1.6, 0.44, t * 1.15, i, undefined, "rgba(214,190,140,.8)")] as const), Math.max(560, w * 0.9), 40),
};

// ================= Залуучуудын өдөр — шөнийн хот, скейтборд, гитар, бүжиг, неон гэрэл =================

const NEON = ["#ff4fd8", "#38e1ff", "#ffe14d", "#7dff9b", "#a07cff"];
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

export const zaluuchuud: Scene = {
  pose: 2.0,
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
    c.fillStyle = fade(c, 0, 92, 0, 120, "#2b2350", "#17122f");
    c.fillRect(0, 93, w, 28);
    c.fillStyle = "#ff4fd8";
    c.fillRect(0, 92.2, w, 1.3);
    c.fillStyle = "rgba(56,225,255,.75)";
    for (let x = 6; x < w; x += 30) c.fillRect(x, 112, 16, 1.5);
  },
  acts: [
    // Гитарчин, бүжигчин, өсгөгч
    {
      w: 168,
      rank: 1,
      still: (c) => {
        for (const x of [-74, 70]) {
          c.fillStyle = "#0f0b22";
          c.beginPath();
          c.roundRect(x - 10, 66, 22, 36, 3);
          c.fill();
        }
      },
      live: (c, t) => {
        const beat = Math.abs(Math.sin(t * 6.3));
        for (const x of [-73, 71])
          for (const [y, r] of [[75, 4.4], [90, 7]]) {
            c.fillStyle = "#38305f";
            dot(c, x, y, r + beat * 0.8);
            c.fillStyle = "#38e1ff";
            dot(c, x, y, r * 0.4 + beat * 0.6);
          }
        person(c, CAST.youthOrange, -30, GROUND + 1, 0.66, { turn: 0.3, arms: [0.5, 1.0], lean: Math.sin(t * 6.3) * 0.06, smile: Math.sin(t * 1.5) > -0.2, blink: blink(t) });
        // Гитар
        at(c, -28, 75, 0.66, () => {
          c.rotate(-0.42 + Math.sin(t * 6.3) * 0.05);
          line(c, "#5b3a29", 4, [8, 0], [44, 0]);
          line(c, "#2f2220", 5.4, [43, 0], [50, 0]);
          c.fillStyle = "#ff4f6d";
          dot(c, -7, 0, 13, 12);
          dot(c, 7, 0, 9.4, 8.6);
          c.fillStyle = "#2f1420";
          dot(c, 2, 0, 3.8);
          line(c, "rgba(255,255,255,.8)", 0.8, [-10, -1.4], [44, -1.4]);
          line(c, "rgba(255,255,255,.8)", 0.8, [-10, 1.4], [44, 1.4]);
          c.fillStyle = CAST.youthOrange.skin;
          dot(c, 2 + Math.sin(t * 12) * 1.5, 4 + Math.cos(t * 12) * 4, 5.2);
        });
        const s = Math.sin(t * 3.15);
        person(c, CAST.youthPurple, 28, GROUND, 0.63, { turn: s * 0.7, arms: [1.5 + s * 1.1, 1.5 - s * 1.1], jump: beat * 7, lean: s * 0.12, stride: t * 6.3, pace: 0.8, smile: true });
        for (let i = 0; i < 5; i++) {
          const k = loop(t / 3 + i / 5, 1);
          c.globalAlpha = Math.sin(k * Math.PI);
          note(c, (i - 2) * 19 + Math.sin(k * 6 + i) * 6, 56 - k * 44, 9.5, NEON[i], i % 2 === 0);
          c.globalAlpha = 1;
        }
      },
    },
    // Өөрийнхөө зургийг авах найзууд
    {
      w: 92,
      rank: 3,
      live: (c, t) => {
        const flash = pulse(loop(t, 4), 2, 2.35, 0.08);
        person(c, CAST.lady, -19, GROUND, 0.6, { turn: 0.25, arms: [0.5, 1.0], smile: true, lean: 0.07 });
        person(c, CAST.youthBlue, 17, GROUND + 1, 0.62, {
          turn: -0.2, arms: [0.8, 2.15], smile: true, lean: -0.05,
          hold: [null, (x, y) => { c.fillStyle = "#111827"; c.beginPath(); c.roundRect(x - 4.5, y - 13, 9, 15, 2); c.fill(); c.fillStyle = "#8fe9ff"; c.fillRect(x - 3.2, y - 11.4, 6.4, 11); }],
        });
        if (flash > 0) {
          c.fillStyle = `rgba(255,255,255,${flash})`;
          twinkle(c, 33, 57, 26, flash);
        }
      },
    },
    // Сагсан бөмбөг
    {
      w: 56,
      rank: 4,
      live: (c, t) => {
        const hop = Math.abs(Math.cos(t * 5));
        person(c, CAST.childGreen, -8, GROUND, 0.6, { turn: 0.5, arms: [0.5, 0.9 + hop * 0.35], smile: true, blink: blink(t, 4) });
        const y = mix(GROUND - 4, 80, hop);
        c.fillStyle = "#ff8a3c";
        dot(c, 17, y, 6);
        c.strokeStyle = "#8a3f12";
        c.lineWidth = 0.8;
        c.beginPath();
        c.arc(17, y, 6, 0, TAU);
        c.moveTo(11, y);
        c.lineTo(23, y);
        c.moveTo(17, y - 6);
        c.lineTo(17, y + 6);
        c.stroke();
      },
    },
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
  // Скейтбордчин хоёр тийш гулсаж, үсэрнэ
  front: (c, w, t) => {
    const lap = (w + 120) / 62;
    const k = loop(t, lap * 2);
    const right = k < lap;
    const x = right ? -60 + k * 62 : w + 60 - (k - lap) * 62;
    const jump = Math.max(0, Math.sin(loop(t, 3.4) * 2.2 - 1.2)) * 24 * (loop(t, 3.4) < 2 ? 1 : 0);
    c.fillStyle = "rgba(0,0,0,.4)";
    dot(c, x, HEIGHT - 5, 22 - jump * 0.4, 3.2);
    c.save();
    c.translate(x, HEIGHT - 6 - jump);
    c.rotate((right ? -1 : 1) * jump * 0.008);
    c.strokeStyle = "#ffe14d";
    c.lineWidth = 3;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-22, -9);
    c.quadraticCurveTo(-18, -5, -13, -5);
    c.lineTo(13, -5);
    c.quadraticCurveTo(18, -5, 22, -9);
    c.stroke();
    for (const wx of [-12, 12]) {
      c.fillStyle = "#ff4fd8";
      dot(c, wx, -1.6, 3);
    }
    person(c, CAST.youthBlue, 0, -6, 0.62, { turn: right ? 0.8 : -0.8, arms: [1.35 + jump * 0.03, 1.35 + jump * 0.03], lean: (right ? 1 : -1) * 0.08, smile: jump > 3 }, "rgba(0,0,0,0)");
    c.restore();
  },
};
