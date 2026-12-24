import { drawEagle, drawHorse, drawOx, HORSES, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { at, dot, fade, glow, line, loop, mix, pulse, rand, shape, TAU, type Ctx } from "@/components/festive/scene/pen";
import type { Look } from "@/components/festive/scene/people";
import { banner, bouquet, cloud, flag, ger, grass, hadag, leaf, note, pole, rays, steam, tree } from "@/components/festive/scene/props";
import { blink, GROUND, meadow, mountains, person, sky, stream, type Scene } from "@/components/festive/scene/scene";

// Намрын баярууд: Хичээлийн шинэ жил, Ахмадын өдөр, Чингис хааны өдөр.

const LEAF_COLORS = ["#f2b23c", "#ef8a3c", "#d8572a", "#e8cf4a"];
/** Эргэлдэн унах навчис */
function falling(c: Ctx, w: number, t: number) {
  for (let i = 0; i < Math.round(w / 42); i++) {
    const k = loop(t / (7 + rand(i) * 4) + rand(i + 3), 1);
    leaf(c, loop(rand(i + 8) * w + k * 40 + Math.sin(k * 11 + i) * 9, w), -8 + k * 118, 4 + rand(i + 1) * 2, t * (1 + rand(i)) + i, LEAF_COLORS[i % 4]);
  }
}
/** Газарт унасан навчис, өвс */
function litter(c: Ctx, w: number) {
  for (let i = 0, x = 3; x < w; i++, x += 9 + rand(i) * 15) leaf(c, x, 106 + rand(i + 5) * 12, 3.2, rand(i + 2) * 6, LEAF_COLORS[(i * 3) % 4]);
}

// ================= Хичээлийн шинэ жил — анхны хонх, цагаан бантиктай охид, үүргэвчтэй хүүхдүүд, сургууль =================

function school(c: Ctx) {
  c.fillStyle = "rgba(60,50,30,.2)";
  dot(c, 0, 98, 84, 4);
  c.fillStyle = "#f4d79a";
  c.fillRect(-78, 52, 156, 46);
  c.fillStyle = "#e0b86c";
  c.fillRect(-78, 92, 156, 6);
  c.fillStyle = "#c2543a";
  shape(c, "M-82 53 L-74 45 L74 45 L82 53 Z");
  c.fillStyle = "#fbe6b8";
  c.fillRect(-20, 40, 40, 58);
  c.fillStyle = "#c2543a";
  shape(c, "M-24 41 L0 27 L24 41 Z");
  // Цаг
  c.fillStyle = "#ffffff";
  dot(c, 0, 50, 6.4);
  c.strokeStyle = "#7a3524";
  c.lineWidth = 1.1;
  c.stroke();
  line(c, "#7a3524", 1.1, [0, 45.6], [0, 50], [3, 51.6]);
  c.fillStyle = "#7fbfe8";
  for (const x of [-69, -53, -37, 27, 43, 59]) for (const y of [58, 75]) c.fillRect(x, y, 10, 11);
  c.fillStyle = "rgba(255,255,255,.7)";
  for (const x of [-69, -53, -37, 27, 43, 59]) for (const y of [58, 75]) c.fillRect(x + 4.4, y, 1.2, 11);
  c.fillStyle = "#8a4a2e";
  c.fillRect(-9, 74, 18, 24);
  c.fillStyle = "#ffd98a";
  c.fillRect(-6.6, 77, 5.6, 12);
  c.fillRect(1, 77, 5.6, 12);
}

export const hicheel: Scene = {
  pose: 1.2,
  sky: (c, w) => {
    sky(c, w, "#4aa8e8", "#a9dcf7", "#fff3cf");
    cloud(c, w * 0.62, 22, 50, "#ffffff", "#dcecfb");
    mountains(c, w, "#c9a35e", 26, 110, undefined, 93, 4);
  },
  ground: (c, w) => {
    meadow(c, w, "#c9b04a", "#d9d46a", "#a3b04a");
    for (let i = 0, x = 12; x < w; i++, x += 62 + rand(i) * 70) tree(c, x, 97 + rand(i + 3) * 3, 48 + rand(i) * 18, LEAF_COLORS[i % 2], ["#d98a24", "#c9642a"][i % 2]);
    litter(c, w);
  },
  acts: [
    { w: 172, rank: 4, still: school, live: (c, t, { flag: image }) => { pole(c, 0, 28, 26, 1.3); flag(c, image, 0.8, 3, 24, t); } },
    {
      w: 122,
      rank: 1,
      still: (c) => {
        // Улаан тугтай тавиур
        c.fillStyle = "rgba(60,50,30,.24)";
        dot(c, 26, GROUND + 1, 30, 4.6);
        line(c, "#b5402f", 4.4, [2, GROUND], [2, 36]);
        line(c, "#b5402f", 4.4, [50, GROUND], [50, 36]);
        line(c, "#d8573f", 6, [-4, 36], [56, 36]);
        c.fillStyle = "#ffd34d";
        for (const x of [2, 50]) dot(c, x, 32.4, 3.2);
      },
      live: (c, t) => {
        const swing = Math.sin(t * 5.2) * 0.34;
        // Дууны долгион
        c.strokeStyle = "#fff3b0";
        c.lineWidth = 2;
        c.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          const k = loop(t * 1.1 + i / 3, 1);
          c.globalAlpha = (1 - k) * 0.95;
          for (const side of [0, Math.PI]) {
            c.beginPath();
            c.arc(26, 60, 22 + k * 24, side - 0.55, side + 0.55);
            c.stroke();
          }
        }
        c.globalAlpha = 1;
        c.save();
        c.translate(26, 38);
        c.rotate(swing);
        c.fillStyle = "#8a5a1c";
        dot(c, -swing * 9, 39, 4);
        c.fillStyle = fade(c, -18, 0, 18, 0, "#ffe27a", "#f2b22c", "#c98a1c");
        c.beginPath();
        c.moveTo(-6, 3);
        c.bezierCurveTo(-14, 8, -11, 24, -19, 34);
        c.quadraticCurveTo(0, 41, 19, 34);
        c.bezierCurveTo(11, 24, 14, 8, 6, 3);
        c.closePath();
        c.fill();
        c.fillStyle = "rgba(255,255,255,.5)";
        shape(c, "M-7 10 Q-10 20 -13 29 L-9 30 Q-6 20 -4 9 Z");
        line(c, "#c98a1c", 1.6, [-15.4, 30], [15.4, 30]);
        // Улаан бантик
        c.fillStyle = "#e2404a";
        dot(c, -6, 1.6, 6, 3.8, 0.4);
        dot(c, 6, 1.6, 6, 3.8, -0.4);
        dot(c, 0, 2, 2.6);
        c.restore();
        line(c, "#e2404a", 1.4, [26 - Math.sin(swing) * 39 - 4, 74], [-3, 66 + swing * 6]);
        person(c, CAST.pupilGirl, -24, GROUND + 1, 0.6, { turn: 0.5, arms: [0.5, 1.95 + swing * 0.7], smile: true, blink: blink(t) });
      },
    },
    // Гар барилцсан найзууд
    {
      w: 116,
      rank: 2,
      live: (c, t) => {
        [CAST.pupilBoy, CAST.pupilSmall, CAST.pupilGirl].forEach((look, i) =>
          person(c, look, -37 + i * 36, GROUND + (i === 1 ? 4 : 0), i === 1 ? 0.5 : 0.58, {
            turn: [0.25, 0, -0.25][i],
            arms: [i === 0 ? 2.5 + Math.sin(t * 5) * 0.25 : 0.85, i === 2 ? 2.5 - Math.sin(t * 5) * 0.25 : 0.85],
            jump: Math.abs(Math.sin(t * 3.4 + i * 0.7)) * 6,
            smile: true,
            blink: blink(t, i),
          })
        );
      },
    },
    // Багшдаа цэцэг барина
    {
      w: 92,
      rank: 3,
      live: (c, t) => {
        const give = pulse(loop(t, 5), 0.4, 4.4, 0.6);
        person(c, CAST.pupilSmall, -21, GROUND + 1, 0.5, { turn: 0.6, arms: [0.5, mix(0.6, 1.8, give)], hold: [null, (x, y) => at(c, x + 3, y - 5, 1, () => bouquet(c, 0, 0, 13))], smile: give > 0.4, jump: give * 2 });
        person(c, CAST.teacher, 20, GROUND, 0.64, { turn: -0.45, arms: [mix(0.5, 1.15, give), 0.5], smile: give > 0.4, blink: blink(t, 3) });
      },
    },
    {
      w: 80,
      rank: 5,
      live: (c, t) => {
        person(c, CAST.pupilBoy, -16, GROUND, 0.58, { turn: 0.7, stride: t * 4, pace: 0.5, smile: true, blink: blink(t, 6) });
        person(c, CAST.pupilGirl, 19, GROUND + 1, 0.56, { turn: 0.7, stride: t * 4 + 2, pace: 0.5, blink: blink(t, 7) });
      },
    },
  ],
  front: falling,
};

// ================= Ахмадын өдөр — хүндэтгэлийн аяга хадаг, алтан намар, морин хуур, халуун цай =================

/** Мөнгөн аяга, хадаг: (x, y) — гарын дунд */
function bowl(c: Ctx, x: number, y: number, t: number) {
  hadag(c, [x - 8, y + 2], [x + 8, y + 2], t);
  c.fillStyle = "#b9c4d6";
  c.beginPath();
  c.moveTo(x - 7.5, y - 6);
  c.quadraticCurveTo(x - 5, y + 3, x, y + 3);
  c.quadraticCurveTo(x + 5, y + 3, x + 7.5, y - 6);
  c.fill();
  c.fillStyle = "#fffdf6";
  dot(c, x, y - 6, 7.5, 2);
  line(c, "#ffd34d", 1, [x - 6.4, y - 2.8], [x + 6.4, y - 2.8]);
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
      w: 176,
      rank: 1,
      still: (c) => {
        // Сандал
        c.fillStyle = "rgba(70,40,10,.26)";
        dot(c, 26, GROUND + 2, 58, 5);
        line(c, "#8a5230", 4, [-20, 62], [-20, GROUND + 1]);
        line(c, "#8a5230", 4, [72, 62], [72, GROUND + 1]);
        c.fillStyle = "#b5703f";
        c.beginPath();
        c.roundRect(-28, 62, 108, 7, 2);
        c.roundRect(-28, 73, 108, 7, 2);
        c.roundRect(-28, 90, 108, 6, 2);
        c.fill();
        line(c, "#8a5230", 1.6, [-26, 96], [78, 96]);
      },
      live: (c, t) => {
        const k = loop(t, 7);
        const give = pulse(k, 0.6, 6.2, 0.7);
        const nod = Math.sin(t * 2) * 0.02;
        person(c, CAST.grandpa, 4, GROUND + 2, 0.68, { turn: -0.3, body: "bench", arms: [mix(0.4, 1.25, give), 0.25], smile: give > 0.5, lean: nod - give * 0.05, blink: blink(t, 1) });
        person(c, CAST.grandma, 49, GROUND + 2, 0.64, { turn: -0.35, body: "bench", arms: [0.1, 0.2], smile: true, lean: -nod, blink: blink(t, 2) });
        // Таяг
        c.strokeStyle = "#6b3f22";
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(27, GROUND + 5);
        c.lineTo(23, 74);
        c.quadraticCurveTo(21, 67, 16, 71);
        c.stroke();
        person(c, CAST.girl, -58 + give * 9, GROUND + 3, 0.54, { turn: 0.75, arms: [1.05, 1.45], hold: [null, (x, y) => bowl(c, x + 1, y - 3, t)], lean: give * 0.13, smile: true, blink: blink(t) });
      },
    },
    // Морин хуур
    {
      w: 86,
      rank: 2,
      live: (c, t) => {
        c.fillStyle = "rgba(70,40,10,.26)";
        dot(c, -4, GROUND + 2, 24, 4.4);
        c.fillStyle = "#8a5230";
        c.fillRect(-19, 90, 28, 12);
        const bow = Math.sin(t * 3.2);
        person(c, CAST.man, -5, GROUND + 2, 0.66, { turn: 0.25, body: "bench", arms: [0.95 + bow * 0.14, 0.75], smile: Math.sin(t * 0.8) > 0, lean: bow * 0.03, blink: blink(t, 4) });
        // Хуурын цар, иш, морин толгой
        c.save();
        c.translate(8, 84);
        c.rotate(-0.16 + bow * 0.015);
        c.fillStyle = "#a8562c";
        shape(c, "M-9 -9 L9 -9 L11.5 12 L-11.5 12 Z");
        c.fillStyle = "#e8b56a";
        shape(c, "M-6.6 -6.6 L6.6 -6.6 L8.6 9.6 L-8.6 9.6 Z");
        c.fillStyle = "#6b3318";
        shape(c, "M-3 -2 Q-5 1 -3 4 Q-1.4 1 -3 -2 Z M3 -2 Q5 1 3 4 Q1.4 1 3 -2 Z");
        line(c, "#6b3318", 3, [0, -9], [0, -44]);
        c.fillStyle = "#3f8f5a";
        shape(c, "M-3 -43 Q-5 -53 1 -55 L3 -58 L4 -54 Q9 -52 10 -47 L6 -46 Q3 -48 3 -43 Z");
        line(c, "rgba(255,255,255,.85)", 0.7, [-1.2, 8], [-1.2, -42]);
        line(c, "rgba(255,255,255,.85)", 0.7, [1.2, 8], [1.2, -42]);
        line(c, "#5b3a29", 1.5, [-20 + bow * 9, 5], [15 + bow * 9, 1]);
        c.restore();
        for (let i = 0; i < 4; i++) {
          const k = loop(t / 3.6 + i / 4, 1);
          c.globalAlpha = Math.sin(k * Math.PI);
          note(c, 16 + Math.sin(k * 5 + i * 2) * 9 + i * 3, 50 - k * 44, 9, ["#8a2f34", "#2b6fb0", "#c9642a", "#3f8f5a"][i], i % 2 === 1);
          c.globalAlpha = 1;
        }
      },
    },
    // Цайтай ширээ
    {
      w: 74,
      rank: 3,
      still: (c) => {
        c.fillStyle = "rgba(70,40,10,.24)";
        dot(c, 0, GROUND + 1, 32, 4.4);
        c.fillStyle = "#c9541f";
        c.fillRect(-26, 84, 4, 17);
        c.fillRect(22, 84, 4, 17);
        c.fillStyle = "#e8742c";
        c.beginPath();
        c.roundRect(-30, 79, 60, 9, 2.5);
        c.fill();
        line(c, "#ffd34d", 1, [-26, 83.6], [26, 83.6]);
        // Домбо, аяга
        c.fillStyle = "#c98a3c";
        shape(c, "M-18 79 L-20 62 Q-19 53 -13 51 L-13 47 L-7 47 L-7 51 Q-1 53 0 62 L-2 79 Z");
        c.fillStyle = "#ffd98a";
        c.fillRect(-19.4, 60, 19, 2.2);
        c.fillRect(-18.4, 72, 17, 2.2);
        c.strokeStyle = "#c98a3c";
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-1, 60);
        c.quadraticCurveTo(7, 58, 8, 50);
        c.stroke();
        for (const x of [9, 21]) {
          c.fillStyle = "#ffffff";
          shape(c, `M${x - 5} 72 Q${x - 4} 79 ${x} 79 Q${x + 4} 79 ${x + 5} 72 Z`);
          c.fillStyle = "#e6c9a0";
          dot(c, x, 72.2, 5, 1.3);
        }
      },
      live: (c, t) => {
        steam(c, 9, 69, 22, t);
        steam(c, 21, 69, 22, t + 1);
      },
    },
    { w: 104, rank: 4, still: (c) => ger(c, 0, GROUND - 3, 92, false) },
    {
      w: 92,
      rank: 5,
      live: (c, t) => {
        const k = 0.95 + Math.sin(t * 2.4) * 0.06;
        person(c, CAST.grandma, -17, GROUND, 0.62, { turn: 0.35, arms: [0.5, k], smile: true, blink: blink(t, 5) });
        person(c, CAST.boy, 19, GROUND + 1, 0.54, { turn: -0.35, arms: [k + 0.2, 0.5], smile: true, jump: Math.abs(Math.sin(t * 3)) * 3, blink: blink(t, 6) });
      },
    },
  ],
  front: falling,
};

// ================= Чингис хааны өдөр — сүлд тугтай дайчдын цуваа, үхэр хөллөсөн гэр тэрэг, бүргэд, алтан нар =================

/** Үхэр тэргэн дээрх гэр */
function gerCart(c: Ctx, t: number) {
  c.fillStyle = "rgba(30,40,40,.26)";
  dot(c, 0, 2, 62, 5);
  line(c, "#6b4326", 4, [-46, -15], [82, -17]);
  ger(c, 0, -17, 84, false);
  c.fillStyle = "#8a5a34";
  c.beginPath();
  c.roundRect(-50, -20, 100, 6, 2);
  c.fill();
  for (const x of [-30, 30]) {
    c.save();
    c.translate(x, -11);
    c.rotate(t * 1.3);
    c.strokeStyle = "#5b3a20";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 12, 0, TAU);
    c.stroke();
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      c.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      c.lineTo(-Math.cos(a) * 12, -Math.sin(a) * 12);
    }
    c.stroke();
    c.fillStyle = "#d9a441";
    dot(c, 0, 0, 2.8);
    c.restore();
  }
  banner(c, -40, -20, 62, t, "#3a3338", "#1f1b1e");
  at(c, 98, 0, 0.86, () => drawOx(c, { phase: t * 3, pace: 0.45 }));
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
    for (let i = 0, x = 5; x < w; i++, x += 14 + rand(i) * 18) grass(c, x, 107 + rand(i + 2) * 9, 8, i % 2 ? "#b08a34" : "#8f7a2e");
  },
  acts: [],
  back: (c, w, t, { card }) => {
    if (card) rays(c, w * 0.5, 72, 110, 18, "255,214,110", t * 0.07);
    for (let i = 0; i < 1 + Math.floor(w / 700); i++) {
      const [x, y, right] = orbit(t, w * (0.35 + i * 0.4), 23, Math.min(150, w * 0.28), 6, 20 + i * 3, i * 0.4);
      at(c, x, y, 0.55, () => drawEagle(c, t + i), !right);
    }
  },
  front: (c, w, t) => {
    const items: [number, (x: number) => void][] = HOST.map(([look, coat, carry], i) => [
      560 - i * 74,
      (x) =>
        at(c, x, GROUND + (i % 2 ? 9 : 2), i % 2 ? 0.88 : 0.8, () => {
          c.fillStyle = "rgba(30,40,40,.26)";
          dot(c, 0, 1, 31, 4.4);
          drawHorse(c, HORSES[coat], { phase: t * 4.4 + i * 1.7, pace: 0.5 }, () =>
            at(c, -1, -41, 0.54, () =>
              person(c, look, 0, 0, 1, {
                turn: 0.75,
                body: "ride",
                arms: [0.75, carry ? 1.35 : 0.8],
                hold: [null, carry ? (hx, hy) => { line(c, "#8a5a34", 3, [hx, hy + 30], [hx, hy - 20]); banner(c, hx, hy, 82, t + i, ...(carry === "black" ? (["#3a3338", "#1f1b1e"] as const) : [])); } : null],
                blink: blink(t, i),
              })
            )
          );
        }),
    ]);
    items.sort((a, b) => ((560 - a[0]) / 74) % 2 - ((560 - b[0]) / 74) % 2);
    items.push([60, (x) => at(c, x, GROUND + 9, 0.92, () => gerCart(c, t))]);
    stream(w, t, 13, items, 640, 120);
  },
};
