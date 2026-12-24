import { drawButterfly, drawDog, drawDove, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { at, dot, fade, glow, heart, line, loop, mix, pulse, rand, shape, type Ctx } from "@/components/festive/scene/pen";
import { blossom, bouquet, cloud, flag, ger, grass, handFlag, smoke, teddy, tree, tulip } from "@/components/festive/scene/props";
import { blink, GROUND, HEIGHT, meadow, mountains, person, ridge, sky, stream, type Scene } from "@/components/festive/scene/scene";

// Хаврын баярууд: Эмэгтэйчүүдийн баяр, Монгол цэргийн өдөр, Гэр бүлийн өдөр.

// ================= Эмэгтэйчүүдийн баяр — дэлгэрэх алтанзул, баглаа цэцэг барьсан офицер, шинэ баавгайтай охин, эрвээхэй =================

const TULIPS = [["#ff6f9f", "#e0447c"], ["#ffc93c", "#e8a21c"], ["#ff5a5a", "#d8323c"], ["#c9a0ff", "#9a6be6"], ["#ffffff", "#dbe2f3"], ["#ff9a5c", "#e8743a"]];

/** Дээшлэн уусах зүрхнүүд */
function hearts(c: Ctx, x: number, y: number, t: number, n = 4, color = "255,77,121") {
  for (let i = 0; i < n; i++) {
    const k = loop(t / 2.6 + i / n, 1);
    c.fillStyle = `rgba(${color},${Math.sin(k * Math.PI)})`;
    heart(c, x + Math.sin(i * 2.2 + k * 3) * 11, y - k * 34, 2.6 + (i % 3) * 1.1);
  }
}

export const martiin8: Scene = {
  pose: 2.4,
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
    // Ээждээ цэцэг барьсан хүү
    {
      w: 92,
      rank: 3,
      live: (c, t) => {
        person(c, CAST.mom, 19, GROUND, 0.62, { turn: -0.4, arms: [0.9 + Math.sin(t * 2) * 0.12, 0.5], smile: true, blink: blink(t, 2) });
        person(c, CAST.childYellow, -20, GROUND + 1, 0.5, { turn: 0.5, arms: [0.5, 2.1], hold: [null, (x, y) => at(c, x, y - 4, 1, () => bouquet(c, 0, 0, 11))], jump: Math.abs(Math.sin(t * 3.4)) * 7, smile: true });
        hearts(c, 0, 52, t + 1, 3);
      },
    },
    {
      w: 118,
      rank: 1,
      live: (c, t) => {
        // Нуруундаа нуусан баглаагаа гаргаж өгнө
        const k = loop(t, 7);
        const give = pulse(k, 0.7, 6.4, 0.6);
        const glad = pulse(k, 1.5, 6.2, 0.4);
        person(c, CAST.officer, -24, GROUND, 0.66, {
          turn: 0.7,
          arms: [0.5, mix(-0.4, 1.45, give)],
          hold: [null, (x, y) => give > 0.15 && at(c, x + 4, y - 6, give, () => bouquet(c, 0, 0, 15))],
          smile: glad > 0.5,
          blink: blink(t),
        });
        person(c, CAST.lady, 27, GROUND, 0.63, { turn: -0.55, arms: [mix(0.5, 1.2, glad), mix(0.5, 1.1, glad)], jump: glad * Math.abs(Math.sin(t * 5)) * 3.6, smile: glad > 0.3, blink: blink(t, 1) });
        if (glad > 0.3) hearts(c, 6, 48, t, 5);
      },
    },
    // Эмэгтэй алба хаагч — ёслоно
    {
      w: 58,
      rank: 2,
      live: (c, t) => {
        const salute = pulse(loop(t + 2, 5), 0.4, 3.6, 0.4);
        person(c, CAST.soldierWoman, 0, GROUND, 0.63, { turn: 0.2, arms: [0.45, 0.45], smile: true, blink: blink(t, 4), ...(salute > 0.02 && { arms: [mix(0.45, 2.62, salute), 0.45] }) });
        c.fillStyle = "rgba(255,77,121,.9)";
        heart(c, 0, 36 - salute * 3, 4 + Math.sin(t * 5) * 0.7);
      },
    },
    // Бэлгэнд авсан баавгайгаа бахархан өргөх охин
    {
      w: 56,
      rank: 4,
      live: (c, t) => {
        const up = Math.abs(Math.sin(t * 3.1));
        person(c, CAST.girl, -6, GROUND + 1, 0.52, {
          arms: [2.2 + up * 0.3, 2.05 + up * 0.2],
          hold: [null, (x, y) => teddy(c, x + 8, y - 12 - up * 2, 46)],
          jump: up * 5,
          smile: true,
          blink: blink(t, 6),
        });
      },
    },
    {
      w: 92,
      rank: 5,
      live: (c, t) => {
        person(c, CAST.grandma, 18, GROUND, 0.6, { turn: -0.3, arms: [1.1, 0.7], hold: [(x, y) => at(c, x, y, 1, () => bouquet(c, 0, -5, 11)), null], smile: true, blink: blink(t, 5) });
        person(c, CAST.childPurple, -20, GROUND + 1, 0.5, { turn: 0.4, arms: [2.4 + Math.sin(t * 6) * 0.2, 1.1], smile: true, jump: Math.abs(Math.sin(t * 3.4 + 1)) * 5 });
        hearts(c, 2, 54, t + 2, 3);
      },
    },
    { w: 60, rank: 6, live: (c, t) => person(c, CAST.ladyMint, 0, GROUND, 0.62, { turn: -0.2, arms: [1.0, 0.6], hold: [(x, y) => bouquet(c, x, y - 5, 12), null], smile: Math.sin(t) > 0, blink: blink(t, 6) }) },
  ],
  // Алтанзулын эгнээ давалгаалан дэлгэрнэ
  front: (c, w, t) => {
    for (let i = 0, x = 5; x < w; i++, x += 13 + rand(i) * 8) {
      const [color, dark] = TULIPS[(i * 5 + 2) % 6];
      const open = 0.62 + 0.38 * Math.sin(t * 0.9 - i * 0.55);
      tulip(c, x, HEIGHT + 2, 20 + rand(i + 4) * 9, color, dark, open, Math.sin(t * 1.7 + i) * 0.6);
    }
    for (let i = 0; i < 2 + Math.floor(w / 260); i++) {
      const [x, y, right] = orbit(t, w * (0.18 + rand(i + 2) * 0.66), 58 + rand(i) * 22, 34 + rand(i + 7) * 30, 14, 9 + rand(i + 3) * 5, rand(i + 1));
      at(c, x, y, 0.75, () => drawButterfly(c, t + i, ["#ffb13c", "#6fb7ff", "#c78bff", "#ff7fae"][i % 4], "#fff3c4"), right);
    }
  },
};

// ================= Монгол цэргийн өдөр — далбаатай жагсаал, хуягт машин, далбааны өнгөтэй утаа татсан онгоцууд =================

/** Хуягт тээвэрлэгч, хажуудаа ангийн дугаартай */
function carrier(c: Ctx, t: number) {
  c.fillStyle = "rgba(20,30,40,.28)";
  dot(c, 0, 1, 52, 5);
  const shake = Math.sin(t * 21) * 0.35;
  c.save();
  c.translate(0, shake);
  line(c, "#46522f", 3.4, [10, -36], [40, -40]);
  c.fillStyle = "#6d7a48";
  shape(c, "M-10 -30 Q-8 -42 3 -42 Q15 -42 17 -30 Z");
  c.fillStyle = "#7d8a53";
  shape(c, "M-48 -15 L-41 -31 L26 -31 L47 -18 L50 -12 L41 -6 L-43 -6 Z");
  c.fillStyle = "#5b6b3c";
  for (const [x, y, rx, ry] of [[-30, -24, 9, 4], [-6, -14, 11, 4], [18, -25, 9, 4], [36, -15, 6, 3]]) dot(c, x, y, rx, ry, 0.2);
  c.fillStyle = "#a89468";
  for (const [x, y, rx, ry] of [[-18, -28, 7, 2.4], [6, -22, 7, 3], [-38, -13, 6, 3]]) dot(c, x, y, rx, ry, -0.2);
  c.fillStyle = "#38442a";
  shape(c, "M27 -29 L41 -20 L34 -19 L25 -25 Z");
  c.fillStyle = "#ffffff";
  c.font = "900 11px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText("013", -8, -16);
  c.restore();
  for (const x of [-32, -13, 12, 31]) {
    c.fillStyle = "#23271f";
    dot(c, x, -7.6, 8.6);
    c.fillStyle = "#6d7a48";
    dot(c, x, -7.6, 4.2);
    c.fillStyle = "#23271f";
    for (let i = 0; i < 4; i++) dot(c, x + Math.cos(t * 5 + i * 1.57) * 2.5, -7.6 + Math.sin(t * 5 + i * 1.57) * 2.5, 0.8);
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
    c.fillStyle = fade(c, 0, 90, 0, 120, "#8f99a8", "#6b7585");
    c.fillRect(0, 91, w, 30);
    c.fillStyle = "#da2031";
    c.fillRect(0, 89.4, w, 1.1);
    c.fillStyle = "#1d6fc0";
    c.fillRect(0, 90.5, w, 1.1);
    c.fillStyle = "#da2031";
    c.fillRect(0, 91.6, w, 1.1);
    c.fillStyle = "rgba(255,255,255,.8)";
    for (let x = 4; x < w; x += 26) c.fillRect(x, 111, 14, 1.8);
  },
  acts: [
    // Захаас баяр хүргэх хүмүүс
    {
      w: 96,
      rank: 1,
      live: (c, t, { flag: image }) => {
        person(c, CAST.grandpa, -24, 93, 0.5, { turn: 0.2, arms: [0.5, mix(0.5, 2.55, pulse(loop(t, 6), 0.4, 4, 0.5))], smile: true, blink: blink(t, 3) });
        person(c, CAST.girl, 6, 94, 0.44, { arms: [2.5 + Math.sin(t * 5) * 0.25, 0.5], hold: [(x, y) => handFlag(c, image, x, y, t, 42), null], smile: true, jump: Math.abs(Math.sin(t * 4)) * 5 });
        person(c, CAST.childGreen, 31, 94, 0.42, { arms: [2.5 - Math.sin(t * 5) * 0.25, 2.5 + Math.sin(t * 5) * 0.25], smile: true, jump: Math.abs(Math.sin(t * 4 + 1)) * 5 });
      },
    },
    {
      w: 96,
      rank: 2,
      live: (c, t, { flag: image }) => {
        person(c, CAST.mom, -22, 93, 0.5, { arms: [0.6, 2.5 + Math.sin(t * 5) * 0.2], smile: true, blink: blink(t, 5) });
        person(c, CAST.boy, 12, 94, 0.44, { arms: [2.5 + Math.sin(t * 5 + 2) * 0.25, 0.5], hold: [(x, y) => handFlag(c, image, x, y, t + 1, 42), null], smile: true, jump: Math.abs(Math.sin(t * 4 + 2)) * 5 });
      },
    },
  ],
  back: (c, w, t, { card }) => {
    const k = loop(t + 1, 12) / 7;
    if (k > 1.5) return;
    const lead = mix(-60, w + 260, k);
    [[0, 24, "218,32,49"], [-26, 13, "29,111,192"], [-26, 35, "218,32,49"]].forEach(([dx, y, color]) => {
      const x = lead + (dx as number);
      const trail = c.createLinearGradient(x - 200, 0, x - 12, 0);
      trail.addColorStop(0, `rgba(${color},0)`);
      trail.addColorStop(1, `rgba(${color},${card ? 0.85 : 0.75})`);
      c.fillStyle = trail;
      c.beginPath();
      c.moveTo(x - 12, (y as number) - 1);
      c.quadraticCurveTo(x - 90, (y as number) - 4 + Math.sin(t * 2) * 1.4, x - 200, (y as number) - 6);
      c.lineTo(x - 200, (y as number) + 6);
      c.quadraticCurveTo(x - 90, (y as number) + 4 + Math.sin(t * 2 + 1) * 1.4, x - 12, (y as number) + 1);
      c.fill();
      at(c, x, y as number, 0.62, () => jet(c));
    });
  },
  front: (c, w, t, { flag: image }) => {
    const step = t * 5.4;
    const items: [number, (x: number) => void][] = [];
    const soldiers = (from: number, n: number, far: boolean) => {
      for (let i = 0; i < n; i++)
        items.push([from - i * 34, (x) => person(c, (i + (far ? 1 : 0)) % 3 ? CAST.soldier : CAST.soldierTan, x, far ? GROUND + 3 : GROUND + 11, far ? 0.6 : 0.64, { turn: 0.75, stride: step, pace: 1, blink: blink(t, i) })]);
    };
    // Туг барьсан дайчин тэргүүлнэ
    items.push([500, (x) => person(c, CAST.guard, x, GROUND + 7, 0.7, {
      turn: 0.6, stride: step, pace: 0.8, arms: [null, 1.25],
      hold: [null, (hx, hy) => { line(c, "#e8c98a", 3, [hx, hy + 24], [hx, hy - 68]); flag(c, image, hx, hy - 68, 74, t, -1); }],
    })]);
    soldiers(432, 6, true);
    soldiers(415, 6, false);
    items.push([150, (x) => at(c, x, GROUND + 10, 1, () => carrier(c, t))]);
    items.push([40, (x) => at(c, x, GROUND + 10, 1, () => carrier(c, t + 0.4))]);
    stream(w, t, 21, items, 570, 70);
  },
};

// ================= Гэр бүлийн өдөр — хүүхдээ өргөж дүүжлэх аав ээж, банхар, утаа нь зүрх болсон гэр, дүүжин савлуур =================

export const gerBul: Scene = {
  pose: 1.4,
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
      if (i % 3) grass(c, x, 108 + rand(i + 2) * 8, 7, "#5f9440");
      else blossom(c, x, 107 + rand(i + 5) * 9, 2.6, ["#ffffff", "#ffd34d", "#ff9ec4"][i % 9 / 3 | 0], "#e8743a");
    }
  },
  acts: [
    { w: 104, rank: 2, still: (c) => ger(c, 0, GROUND - 3, 92, false), live: (c, t) => smoke(c, 0, GROUND - 59, 78, t, "255,92,122", true) },
    {
      w: 136,
      rank: 1,
      live: (c, t) => {
        // Нэг, хоёр, гурав — дээшээ!
        const k = loop(t, 3.4);
        const up = Math.sin(Math.min(1, Math.max(0, (k - 1.3) / 1.1)) * Math.PI);
        const dip = k < 1.3 ? Math.abs(Math.sin((k / 1.3) * Math.PI * 2)) * 2 : 0;
        const reach = mix(0.75, 1.75, up);
        person(c, CAST.childPink, 0, GROUND + 1, 0.46, { arms: [mix(2.35, 1.75, up), mix(2.35, 1.75, up)], jump: up * 46 + dip, smile: up > 0.05 || k > 2.4, blink: blink(t) });
        person(c, CAST.dad, -31, GROUND, 0.68, { turn: 0.25, arms: [0.45, reach], smile: up > 0.2, blink: blink(t, 1) });
        person(c, CAST.mom, 31, GROUND, 0.63, { turn: -0.25, arms: [reach, 0.45], smile: up > 0.2, blink: blink(t, 2) });
        c.fillStyle = `rgba(255,77,121,${0.55 + 0.45 * up})`;
        heart(c, 0, 24 - up * 5, 5 + up * 2.5);
      },
    },
    {
      w: 50,
      rank: 3,
      live: (c, t) => {
        const hop = Math.max(0, Math.sin(t * 5)) * (loop(t, 5) < 2.5 ? 7 : 0);
        c.fillStyle = "rgba(20,50,30,.24)";
        dot(c, 0, GROUND + 3, 19, 3.6);
        at(c, 0, GROUND + 3 - hop, 0.95, () => drawDog(c, { phase: 0, pace: 0 }, t), true);
      },
    },
    // Модны савлуур
    {
      w: 104,
      rank: 4,
      still: (c) => {
        tree(c, 0, GROUND - 1, 92, "#8fc25a", "#6b9d42");
        line(c, "#6b4a36", 4, [0, 58], [38, 52]);
      },
      live: (c, t) => {
        c.save();
        c.translate(31, 53);
        c.rotate(Math.sin(t * 2.3) * 0.42);
        line(c, "#8a5a34", 1.2, [-6, 0], [-6, 38]);
        line(c, "#8a5a34", 1.2, [6, 0], [6, 38]);
        at(c, 0, 43, 0.42, () => person(c, CAST.childPurple, 0, 0, 1, { sit: 1, arms: [1.5, 1.5], smile: true }));
        line(c, "#a8703f", 2.6, [-9, 38.5], [9, 38.5]);
        c.restore();
      },
    },
    {
      w: 92,
      rank: 5,
      live: (c, t) => {
        person(c, CAST.grandpa, -18, GROUND, 0.62, { turn: 0.3, arms: [0.45, 0.95], smile: true, blink: blink(t, 7) });
        person(c, CAST.grandma, 19, GROUND, 0.58, { turn: -0.3, arms: [0.95, 0.45], smile: true, blink: blink(t, 8) });
        c.fillStyle = "rgba(255,77,121,.85)";
        heart(c, 0, 38 + Math.sin(t * 3) * 1.5, 4.4);
      },
    },
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 2; i++) at(c, loop(t * 16 + i * 40, w + 80) - 40, 20 + i * 9 + Math.sin(t + i) * 3, 0.42, () => drawDove(c, t + i * 0.3, "#fff6ea", "#f3cfae"));
  },
};
