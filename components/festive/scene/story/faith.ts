import { drawDove, drawHorse, HORSES, orbit, STRIDE, type HorseLook } from "@/components/festive/scene/animals";
import { lamp, lotus, NOVICE, stupa, windHorses } from "@/components/festive/scene/buddha";
import { CAST } from "@/components/festive/scene/cast";
import { blink, carry, cheering, fist, idle, mirror, toward, walking } from "@/components/festive/scene/moves";
import { at, blob, bone, clamp, dot, during, ease, fade, glow, heart, line, loop, mix, poly, pulse, rand, replay, shape, TAU, tone, veil, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { grip, type Look, type Pose } from "@/components/festive/scene/people";
import { flame, ger, gift, rays, smoke, steam, twinkle } from "@/components/festive/scene/props";
import { GROUND, K, person, type Scene } from "@/components/festive/scene/scene";
import { boov as boovTower, bowl, buuz, silk, soyombo } from "@/components/festive/scene/winter";
import { ROLE } from "@/components/festive/scene/story/cast";
import { autumn, chest, crowd, desk, embers, frostNight, gerInside, incense, khuree, KNEELING, land, main, night, plank, room, SHADE, side, summer, temple, throne, tint, winter } from "@/components/festive/scene/story/kit";
import { lunarYearEmoji } from "@/lib/festive";

// Түүхийн бүлгүүд: бурхны шашин, Цагаан сарын ёс.

const NONE = "rgba(0,0,0,0)";
const GOLD = ["#fff2b8", "#eab23c", "#9c6616"] as const;

// ================= Бурхан багш =================

/** Бодь мод: (x, y) — ишний ёроол */
function bodhiTree(c: Ctx, x: number, y: number) {
  at(c, x, y, 1, () => {
    c.fillStyle = fade(c, -24, 0, 24, 0, "#241c38", "#5b4256", "#241a30");
    shape(c, "M-16 -66 Q-11 -30 -19 -10 Q-27 -2 -54 3 Q-30 4 -20 2 Q0 6 22 2 Q34 5 56 3 Q28 -2 19 -10 Q11 -30 16 -66 Z");
    for (const [a, b, r] of [[[-9, -52], [-56, -78], 5], [[9, -52], [58, -80], 5], [[-4, -60], [-26, -96], 5], [[4, -60], [28, -98], 5]] as const) bone(c, a, r, b, 2, "#453449");
    const leafy = (color: string, dx: number, dy: number, s: number) => {
      c.fillStyle = color;
      for (const [px, py, r] of [[-78, -74, 16], [-60, -88, 20], [-36, -100, 24], [-8, -104, 26], [22, -103, 25], [48, -94, 22], [70, -80, 18], [88, -70, 12], [-94, -66, 11], [-46, -72, 14], [-22, -80, 16], [8, -82, 17], [36, -78, 15], [58, -68, 11]] as const) dot(c, px + dx, py + dy, r * s, r * s * 0.78);
    };
    leafy("#12323a", 2, 3, 1.04);
    leafy("#1f5148", 0, 0, 0.98);
    leafy("#2f7358", -3, -4, 0.74);
    leafy("#4b946a", -6, -8, 0.42);
    // Зүрхэн хэлбэртэй навчис
    for (let i = 0; i < 46; i++) {
      const [px, py] = [mix(-100, 98, rand(i + 3)), -58 - rand(i + 21) * 50];
      c.fillStyle = ["#1b4a43", "#3a8562", "#66b183"][i % 3];
      c.save();
      c.translate(px, py + Math.abs(px) * 0.05);
      c.rotate((rand(i) - 0.5) * 1.6);
      heart(c, 0, 0, 2.7);
      c.restore();
    }
  });
}
/** Сөгдөж залбирагч: алгаа хавсарч бөхийнө */
function praying(c: Ctx, look: Look, x: number, y: number, k: number, t: number, i: number, flip = false, shade: string = SHADE.night, wait = 6.4) {
  const bow = pulse(loop(t + i * 1.1, wait), 1, wait * 0.66, 1);
  const p: Pose = { ...KNEELING, pray: true, bow: 0.04 + bow * 0.44, nod: bow * 0.16, blink: bow > 0.4 || blink(t, i), smile: bow < 0.2 };
  person(c, look, x, y, k, flip ? mirror(p) : p, shade);
}
/** Зогсоогоороо залбирагч */
function bowing(c: Ctx, look: Look, x: number, y: number, k: number, t: number, i: number, turn: number, shade: string = SHADE.floor) {
  const bow = pulse(loop(t + i * 0.9, 6), 1, 4, 0.9);
  const p: Pose = { ...idle(t, i), turn: Math.abs(turn), look: 0, pray: true, bow: bow * 0.4, nod: bow * 0.16 - 0.04, blink: bow > 0.4 || blink(t, i), smile: bow < 0.2 };
  person(c, look, x, y, k, turn < 0 ? mirror(p) : p, shade);
}

/** Тэргэл сарны шөнө, Бодь модны дор: гурван үйл явдлыг бэлгэдсэн гурван бадамлянхуа ээлжлэн дэлгэрнэ */
const bodhi: Scene = {
  pose: 9,
  picture: { src: "/holiday/buddha.svg", w: 480, h: 568 },
  middle: 80,
  ...night({
    sky: ["#0b1444", "#2c3b8c", "#8f86c4"], stars: 60, near: ["#222d66", 20, 96],
    heaven: (c, w) => {
      glow(c, w / 2, 54, 118, "rgba(255,240,196,.75)", "rgba(180,170,230,0)");
      c.fillStyle = "#fff4d2";
      dot(c, w / 2, 54, 55);
      c.fillStyle = "rgba(226,205,160,.35)";
      for (const [dx, dy, r] of [[-34, 6, 7], [36, -10, 5], [-44, 20, 4], [42, 16, 6]]) dot(c, w / 2 + dx, 54 + dy, r);
    },
    deco: (c, w) => {
      bodhiTree(c, w / 2, 99);
      for (let i = 0, x = 4; x < w; i++, x += 26 + rand(i) * 22) if (Math.abs(x - w / 2) > 120) { c.fillStyle = "#1a3c48"; dot(c, x, 95, 12 + rand(i) * 8, 5 + rand(i + 3) * 5); }
    },
  }),
  acts: [
    { w: 60, rank: 1, live: (c, t, _, s) => { praying(c, CAST.grandma, s * -12, GROUND + 6, 0.68, t, 0, s < 0); praying(c, CAST.girl, s * 14, GROUND + 11, 0.68, t, 1, s < 0); } },
    { w: 60, rank: 2, live: (c, t, _, s) => { praying(c, ROLE.lama, s * -12, GROUND + 5, 0.68, t, 2, s < 0); praying(c, CAST.boy, s * 14, GROUND + 11, 0.68, t, 3, s < 0); } },
    { w: 52, rank: 3, live: (c, t, _, s) => praying(c, CAST.lady, 0, GROUND + 8, 0.68, t, 4, s < 0) },
    { w: 52, rank: 4, live: (c, t, _, s) => praying(c, CAST.grandpa, 0, GROUND + 8, 0.68, t, 5, s < 0) },
  ],
  back: (c, w, t) => rays(c, w / 2, 54, Math.max(118, w * 0.36), 20, "255,240,190", t * 0.05),
  mid: (c, w, t, { picture }) => {
    glow(c, w / 2, 62, 54, `rgba(255,214,120,${0.6 + 0.16 * Math.sin(t * 1.3)})`, "rgba(255,190,90,0)");
    // Навч намуухан унана
    for (let i = 0; i < 9; i++) {
      const q = loop(t / (9 + rand(i) * 5) + rand(i + 3), 1);
      c.save();
      c.translate(w / 2 + (rand(i + 8) - 0.5) * 190 + Math.sin(q * 9 + i) * 9, 20 + q * 90);
      c.rotate(Math.sin(t * 1.3 + i) * 0.9);
      c.fillStyle = i % 2 ? "#5fae7c" : "#8fcf9a";
      heart(c, 0, 0, 2.2);
      c.restore();
    }
    c.fillStyle = "rgba(4,6,24,.4)";
    dot(c, w / 2, 105, 38, 4);
    if (picture) c.drawImage(picture, w / 2 - 34.6, 23, 69.2, 82);
  },
  front: (c, w, t) => {
    // Мэндэлсэн, гэгээрсэн, таалал төгссөн — гурван бадамлянхуа
    const k = loop(t, 13);
    [-31, 0, 31].forEach((dx, i) => {
      const open = during(k, 0.6 + i * 2.6, 2.8 + i * 2.6) * (1 - during(k, 11.6, 12.8));
      const [x, y, s] = [w / 2 + dx, 119.4, i === 1 ? 15 : 13];
      if (open > 0.05) glow(c, x, y - s * 0.6, 20 * open, "rgba(255,220,150,.6)", "rgba(255,190,120,0)");
      c.fillStyle = "#2c7a5a";
      dot(c, x, 119.6, 14, 2.2);
      lotus(c, x, y, s, open);
      c.fillStyle = "#fff8d8";
      twinkle(c, x + 4, y - s * 1.1, 4, pulse(k, 2.4 + i * 2.6, 4 + i * 2.6, 0.6));
    });
    // Галт цох
    for (let i = 0; i < Math.round(w / 22); i++) {
      const lit = Math.max(0, Math.sin(t * 1.4 + i * 2.1));
      const [x, y] = [loop(rand(i) * w + Math.sin(t * 0.5 + i) * 12, w), 74 + rand(i + 6) * 34 + Math.sin(t * 0.8 + i * 3) * 4];
      glow(c, x, y, 3.6, `rgba(214,255,150,${lit * 0.9})`, "rgba(214,255,150,0)");
    }
  },
};

/** 1578 он: Алтан хаан Содномжамцад хадаг барьж, «Далай» цол өргөнө */
const dalai: Scene = {
  pose: 4,
  ...summer({
    sky: ["#1b6ccc", "#7fc0f2", "#fff2d2"], far: ["#7f9fcb", 46, 120, "#ffffff"], near: ["#6aa07a", 14, 120],
    deco: (c, w) => {
      // Хөх нуур, асрууд
      c.fillStyle = fade(c, 0, 86, 0, 96, "#3f9ae0", "#7cc4f0");
      c.fillRect(0, 86, w, 9);
      c.fillStyle = "rgba(255,255,255,.7)";
      for (let i = 0; i < w / 12; i++) c.fillRect(rand(i) * w, 87.6 + rand(i + 5) * 6, 5 + rand(i + 2) * 6, 0.6);
      c.fillStyle = fade(c, 0, 94, 0, 121, "#9cd063", "#58a64b");
      c.beginPath();
      c.moveTo(0, 95);
      for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, 95 + Math.sin(x / 40) * 1.2);
      c.lineTo(w, 121);
      c.lineTo(0, 121);
      c.fill();
      for (const dx of [-124, 128]) ger(c, w / 2 + dx, 98, 46, false);
    },
  }),
  acts: [
    side(1, 50, { live: (c, t) => crowd(c, t, [[ROLE.nobleGreen, -10, GROUND + 5, K, 0.7], [ROLE.noblePurple, 12, GROUND + 9, K, 0.7]], "listen") }),
    main(196, {
      still: (c) => {
        // Асар: хөх шар саравч
        for (const x of [6, 74]) line(c, "#a8322f", 2.6, [x, GROUND + 1], [x, 38]);
        c.fillStyle = fade(c, 0, 12, 0, 42, "#ffd766", "#eaa52c");
        shape(c, "M-4 40 Q14 34 40 10 Q66 34 84 40 L84 45 L-4 45 Z");
        c.fillStyle = "#2f6fc4";
        for (let i = 0; i < 11; i++) shape8th(c, -4 + i * 8, 45);
        c.fillStyle = "#c2303a";
        c.fillRect(-4, 43.4, 88, 2);
        line(c, "#a8322f", 1.8, [40, 10], [40, 2]);
        c.fillStyle = "#ffd34d";
        dot(c, 40, 2.4, 2.4);
        throne(c, 40, GROUND, 0.9, "#c2303a");
      },
      live: (c, t) => {
        const k = loop(t, 9);
        const give = pulse(k, 0.9, 7.6, 1.2);
        const bless = pulse(k, 3, 6.6, 0.7);
        rays(c, 40, 48, 60, 16, "255,240,180", t * 0.1);
        const lamaPose: Pose = { seat: 32, turn: -0.42, nod: 0.08 + bless * 0.06, blink: blink(t, 1), smile: true, arms: [[mix(-0.1, 0.24, bless), mix(-0.5, 0.05, bless), mix(0.44, 0.72, bless)], [-0.1, -0.5, 0.44]], open: "flat", feet: [[0.05, 0.3, 0], [0.05, 0.3, 0]] };
        person(c, ROLE.highLama, 40, GROUND - 2, 0.7, lamaPose, NONE);
        const [x, y] = [-7, GROUND + 9];
        const p: Pose = { ...idle(t, 2), turn: 0.82, look: 0, bow: 0.06 + give * 0.3, nod: give * 0.06, arms: [[-0.05, mix(-0.6, 0.02, give), mix(0.34, 0.82, give)], [-0.05, mix(-0.6, 0.02, give), mix(0.34, 0.82, give)]], open: "flat", smile: give > 0.5 };
        person(c, ROLE.altan, x, y, 0.76, p, SHADE.grass);
        const [hx, hy] = grip(ROLE.altan, p, 0);
        at(c, x, y, 0.76, () => silk(c, hx - 1, hy + 1, t));
        // «Далай» цолны алтан тамга
        const tray: Pose = { ...idle(t, 4), turn: 0.7, arms: [[-0.1, -0.4, 0.52], [-0.1, -0.4, 0.52]] };
        person(c, ROLE.nobleBlue, -42, GROUND + 5, 0.74, carry(ROLE.nobleBlue, tray, (px, py) => {
          c.fillStyle = "#a8262e";
          c.beginPath();
          c.roundRect(px - 12, py - 3, 24, 5, 2);
          c.fill();
          goldenSeal(c, px, py - 3, 1, t);
        }), SHADE.grass);
        person(c, CAST.warrior, -74, GROUND + 4, 0.74, { ...idle(t, 6), turn: 0.6, look: 0.1, arms: [null, [0.14, -0.3, 0.36, 0.4]], hold: [null, (px, py) => { line(c, "#7a4e2c", 2.4, [px, py + 34], [px, py - 54]); c.fillStyle = "#d5dbe6"; poly(c, [[px - 2.6, py - 53], [px, py - 66], [px + 2.6, py - 53]]); }] }, SHADE.grass);
        person(c, ROLE.lamaYoung, 84, GROUND + 6, 0.74, { ...idle(t, 7), turn: -0.6, pray: true, nod: 0.1 }, SHADE.grass);
        c.fillStyle = "#fffbe0";
        for (let i = 0; i < 5; i++) twinkle(c, 40 + Math.cos(i * 1.4 + 0.4) * 34, 58 + Math.sin(i * 1.4 + 0.4) * 24, 4.4, bless * Math.max(0, Math.sin(t * 3 + i * 1.7)));
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t, [[ROLE.lama, -10, GROUND + 5, K, -0.7], [ROLE.lamaOld, 12, GROUND + 9, K, -0.7]], "clap") }),
  ],
  back: (c, w, t) => { for (let i = 0; i < 3; i++) { const [x, y, right] = orbit(t, w * (0.3 + i * 0.2), 24 + i * 6, w * 0.3, 6, 18 + i * 3, i * 0.3); at(c, x, y, 0.32, () => drawDove(c, t + i), !right); } },
};
/** Асрын хормойн долгио */
function shape8th(c: Ctx, x: number, y: number) {
  c.beginPath();
  c.arc(x + 4, y, 4, 0, Math.PI);
  c.fill();
}
/** Алтан тамга: (x, y) — ёроол */
export function goldenSeal(c: Ctx, x: number, y: number, k: number, t: number) {
  at(c, x, y, k, () => {
    glow(c, 0, -7, 17, "rgba(255,226,120,.6)", "rgba(255,210,90,0)");
    c.fillStyle = fade(c, -8, 0, 8, 0, ...GOLD);
    c.beginPath();
    c.roundRect(-8, -6.4, 16, 6.4, 1.2);
    c.fill();
    shape(c, "M-5 -6 Q-6 -10 -2.6 -11 Q-3.4 -15 0 -16.4 Q3.4 -15 2.6 -11 Q6 -10 5 -6 Z");
    c.fillStyle = "#b9781c";
    c.fillRect(-8, -2, 16, 0.9);
    c.fillStyle = "#fffbe0";
    twinkle(c, 5, -13, 4.6, 0.5 + 0.5 * Math.sin(t * 5));
  });
}

/** Эрдэнэ Зуу: суваргат хэрэм, сүм нь нэг нэгээр босно */
const erdenezuu: Scene = {
  pose: 11,
  ...autumn({ sky: ["#1e63bd", "#86bff0", "#ffeec6"], far: ["#8b9cc0", 38, 140, "#fbf6ea"], near: ["#8f9a5c", 24, 110], ground: ["#93994e", "#cdbd62", "#96883c"], tuft: "#7f8a3a" }),
  acts: [
    side(1, 50, { live: (c, t) => { bowing(c, ROLE.lama, -11, GROUND + 6, K, t, 0, 0.7, SHADE.dry); bowing(c, ROLE.lamaYoung, 12, GROUND + 10, K, t, 1, 0.7, SHADE.dry); } }),
    main(198, {
      live: (c, t) => {
        const k = loop(t, 16);
        const gone = 1 - during(k, 15.2, 16);
        c.globalAlpha = gone;
        // Гол сүм: доороосоо дээш баригдана
        const up = clamp((k - 1) / 6);
        const line0 = 97 - up * 86;
        c.save();
        c.beginPath();
        c.rect(-99, line0, 198, 130);
        c.clip();
        for (const [x, w, tiers] of [[-50, 52, 2], [50, 52, 2], [0, 92, 3]] as const) replay(c, `zuu${x}`, x, 96, 1, 0, [-w * 0.62, -w * 1.14, w * 0.62, 5], (own) => temple(own, 0, 0, w, { tiers, roof: "#3a8a6a", wall: "#a8342c" }));
        c.restore();
        if (up > 0 && up < 1) embers(c, 0, line0 + 6, t, 14, 70, 10, "255,232,170");
        // Хэрэм, суваргууд зүүнээс баруун тийш
        const wall = clamp((k - 4) / 5);
        c.save();
        c.beginPath();
        c.rect(-99, 0, 198 * wall, 130);
        c.clip();
        c.fillStyle = fade(c, 0, 92, 0, 102, "#ffffff", "#d3c8c0");
        c.fillRect(-99, 91, 86, 11);
        c.fillRect(13, 91, 86, 11);
        c.fillStyle = "#b5402f";
        c.fillRect(-99, 90, 86, 1.6);
        c.fillRect(13, 90, 86, 1.6);
        c.restore();
        for (let i = 0; i < 10; i++) {
          const x = -91 + i * 15.6 + (i > 4 ? 41.6 : 0);
          const pop = ease(clamp((wall * 198 - (x + 99) + 4) / 14));
          if (pop <= 0) continue;
          c.save();
          c.beginPath();
          c.rect(x - 9, 102 - 32 * pop, 18, 34 * pop);
          c.clip();
          replay(c, "suvraga", x, 102 + (1 - pop) * 30, 0.31, 0, [-38, -100, 42, 6], (own) => stupa(own, 0, 0));
          c.restore();
        }
        // Хаалга
        if (wall > 0.5) { c.fillStyle = "#8f2a24"; c.fillRect(-13, 84, 26, 18); c.fillStyle = "#3a8a6a"; poly(c, [[-18, 85], [-13, 78], [13, 78], [18, 85]]); c.fillStyle = "#5a1a1c"; c.fillRect(-6, 88, 12, 14); c.fillStyle = "#ffcf5a"; c.fillRect(-18, 84.4, 36, 1.2); }
        c.globalAlpha = 1;
        // Автай хан, лам хоёр зурагтай
        const show = Math.sin(t * 0.9) * 0.08;
        person(c, ROLE.avtai, 62, GROUND + 9, 0.74, { ...idle(t, 3), turn: -0.55, look: -0.1, nod: -0.08, arms: [[0.42, 0.18 + show, 0.4], [0.1, -0.86, 0.16]], open: true, smile: k > 9 }, SHADE.dry);
        const plan: Pose = { ...idle(t, 4), turn: -0.6, nod: 0.16, arms: [[-0.12, -0.3, 0.5], [-0.12, -0.3, 0.5]] };
        person(c, ROLE.lamaOld, 85, GROUND + 7, 0.74, carry(ROLE.lamaOld, plan, (px, py) => { c.fillStyle = "#fff4d6"; c.fillRect(px - 9, py - 11, 18, 14); c.strokeStyle = "#a8342c"; c.lineWidth = 0.8; c.strokeRect(px - 5, py - 6, 10, 7); poly(c, [[px - 6.6, py - 6], [px, py - 9.6], [px + 6.6, py - 6]]); }), SHADE.dry);
      },
    }),
    side(2, 50, { live: (c, t) => crowd(c, t, [[ROLE.herderBlue, -11, GROUND + 5, K, -0.6], [CAST.woman, 12, GROUND + 9, K, -0.6]], "clap", SHADE.dry) }),
  ],
  front: (c, w, t) => {
    // Гуалин үүрсэн хоёр хүн дэлгэцийг хөндлөн гулд гарна
    const x = loop(t * 12 + w * 0.4, w + 190) - 80;
    const y = GROUND + 15;
    line(c, "#8a5a34", 5, [x - 3, y - 60], [x + 57, y - 60]);
    line(c, "#b98350", 1.6, [x - 2, y - 61.4], [x + 56, y - 61.4]);
    c.fillStyle = "#e8c48e";
    dot(c, x + 57, y - 60, 1.6, 2.6);
    for (const [look, dx, i] of [[ROLE.masonYoung, 8, 0.5], [ROLE.mason, 46, 0]] as const) person(c, look, x + dx, y, 0.72, { ...walking(look, 0.72, x, i, 1), arms: [[0.1, 0.42, 0.24], null], hold: [fist, null] }, SHADE.dry);
  },
};

/** Цагаан Дарь эх (алтан хөшөө): (x, y) — бадамлянхуан суудлын ёроол, өндөр нь 74·k */
function tara(c: Ctx) {
  const gold = fade(c, -20, 0, 22, 0, ...GOLD);
  // Гэрэлт цагираг
  c.fillStyle = fade(c, 0, -76, 0, -10, "#f7d878", "#c98a26");
  shape(c, "M-20 -12 Q-29 -44 -14 -64 Q-7 -73 0 -78 Q7 -73 14 -64 Q29 -44 20 -12 Z");
  c.fillStyle = "#8f2a2e";
  shape(c, "M-16.6 -14 Q-24.6 -43 -11.6 -61 Q-6 -68.6 0 -72.6 Q6 -68.6 11.6 -61 Q24.6 -43 16.6 -14 Z");
  c.fillStyle = "#ffe08a";
  for (let i = 0; i < 9; i++) { const a = Math.PI + ((i + 0.5) / 9) * Math.PI; dot(c, Math.cos(a) * 19.4, -42 + Math.sin(a) * 27, 1.2); }
  // Бадамлянхуан суудал
  for (const [n, y, w, h, color] of [[8, -4.6, 25, 7.4, "#c98a22"], [7, -7.6, 22, 7, "#f2c04a"]] as const) for (let i = 0; i < n; i++) { const px = mix(-w, w, (i + 0.5) / n); c.fillStyle = color; dot(c, px, y, w / n + 0.6, h / 2); }
  c.fillStyle = "#a8701c";
  c.fillRect(-25, -2.4, 50, 2.6);
  // Завилсан хөл
  c.fillStyle = gold;
  shape(c, "M-23 -12 Q-26 -20 -13 -22.4 L13 -22.4 Q26 -20 23 -12 Q10 -8.6 0 -11 Q-10 -8.6 -23 -12 Z");
  c.strokeStyle = "rgba(140,86,18,.6)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(-18, -12.6);
  c.quadraticCurveTo(-2, -20, 15, -12.4);
  c.moveTo(18, -13);
  c.quadraticCurveTo(6, -18.6, -4, -15.6);
  c.stroke();
  // Их бие
  c.fillStyle = gold;
  shape(c, "M-8 -20 Q-5.6 -27.6 -7 -32 Q-10.4 -37.4 -9.4 -41.6 Q-4 -44.4 0 -44.4 Q4 -44.4 9.4 -41.6 Q10.4 -37.4 7 -32 Q5.6 -27.6 8 -20 Z");
  // Гар: баруун нь өвдөг дээр алгаа харуулж, зүүн нь цээжин тушаа цэцэгтэй
  const arm = (...points: Pt[]) => { for (let i = 1; i < points.length; i++) bone(c, points[i - 1], 2.7 - i * 0.3, points[i], 2.3 - i * 0.3, "#eab23c", "#a8701c"); };
  arm([-8.8, -39.6], [-15, -29.6], [-17.4, -18.4]);
  arm([8.8, -39.6], [14.6, -30.6], [6.4, -34]);
  c.fillStyle = "#f7d070";
  dot(c, -17.8, -16.4, 2.4, 3.2);
  dot(c, 5.4, -35.4, 2, 2.6);
  // Бадамлянхуан иш, цэцэг
  c.strokeStyle = "#4a9a6a";
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(5.6, -33);
  c.quadraticCurveTo(15, -36, 16.4, -47);
  c.stroke();
  lotus(c, 16.6, -46, 8, 0.9);
  // Зүүлт, оосор
  c.strokeStyle = "#8f2a2e";
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-6, -43);
  c.quadraticCurveTo(0, -35.6, 6, -43);
  c.moveTo(-5, -42);
  c.quadraticCurveTo(0, -27, 5, -42);
  c.stroke();
  c.fillStyle = "#3f9df0";
  dot(c, 0, -38.8, 1.3);
  dot(c, 0, -34.2, 1.1);
  // Хүзүү, толгой, титэм
  c.fillStyle = "#d9a030";
  c.fillRect(-2.4, -47.4, 4.8, 4.6);
  c.fillStyle = "#2c4a8c";
  dot(c, 0, -54.6, 6.6, 6.4);
  dot(c, 0, -61.6, 3.4, 3.6);
  c.fillStyle = fade(c, -6, 0, 6, 0, "#fff2c0", "#f2c04a", "#c98a26");
  dot(c, 0, -52, 5.4, 6.4);
  c.fillStyle = "#eab23c";
  for (const s of [-1, 1]) { dot(c, s * 5.8, -51, 1, 2.4); dot(c, s * 5.9, -47.8, 1.3); }
  for (const [dx, h] of [[-5, 4.4], [-2.6, 5.8], [0, 7.2], [2.6, 5.8], [5, 4.4]]) { c.fillStyle = "#ffdf7a"; poly(c, [[dx - 1.7, -56.4], [dx, -56.4 - h], [dx + 1.7, -56.4]]); c.fillStyle = dx % 5 ? "#c2303a" : "#3f9df0"; dot(c, dx, -57.8, 0.8); }
  c.strokeStyle = "#7a4a14";
  c.lineWidth = 0.6;
  c.beginPath();
  for (const s of [-1, 1]) { c.moveTo(s * 1.2, -52.4); c.quadraticCurveTo(s * 2.4, -51.4, s * 3.6, -52.6); c.moveTo(s * 1, -54.4); c.quadraticCurveTo(s * 2.4, -55.4, s * 3.8, -54.4); }
  c.moveTo(-1.4, -48.4);
  c.quadraticCurveTo(0, -47.6, 1.4, -48.4);
  c.stroke();
  c.fillStyle = "#c2303a";
  dot(c, 0, -54, 0.6);
}

/** Занабазарын урлан: хүрэл хайлуулж, Цагаан Дарь эхийг сийлнэ; хананд Соёмбо */
const zanabazar: Scene = {
  pose: 3.2,
  ...gerInside(false, (c, w) => {
    chest(c, w / 2 - 104, 97, 40);
    chest(c, w / 2 + 112, 97, 40);
    // Соёмботой бичмэл
    const x = w / 2 + 48;
    c.fillStyle = "#f7e6bc";
    c.fillRect(x - 15, 16, 30, 50);
    c.strokeStyle = "#2f6fc4";
    c.lineWidth = 2;
    c.strokeRect(x - 14, 17, 28, 48);
    for (const y of [15, 66]) line(c, "#8a4a24", 2.6, [x - 18, y], [x + 18, y]);
    c.drawImage(tint(soyombo(), "#a8262e"), x - 9.5, 21, 19, 38);
  }),
  acts: [
    main(196, {
      still: (c) => { plank(c, 0, GROUND + 2, 74, 18, "#8a5230"); },
      live: (c, t) => {
        glow(c, 0, 48, 52, `rgba(255,220,130,${0.4 + 0.1 * Math.sin(t * 1.6)})`, "rgba(255,200,90,0)");
        replay(c, "tara", 0, GROUND - 17.6, 0.98, 0, [-32, -80, 32, 2], (own) => tara(own));
        // Гялбаа хөшөөг тойрон гүйнэ
        const shine = loop(t / 3.6, 1);
        c.fillStyle = "#fffbe0";
        for (const [dx, dy, o] of [[-14, -58, 0], [15, -66, 0.33], [-18, -20, 0.6], [2, -72, 0.8]]) twinkle(c, dx, GROUND - 18 + dy * 0.9, 5.4, Math.sin(clamp(loop(shine + o, 1) * 3) * Math.PI));
        // Занабазар: цүүцээ алхаар тогшино
        const beat = loop(t / 0.8, 1);
        const up = beat < 0.7 ? ease(beat / 0.7) : 1 - ease((beat - 0.7) / 0.3);
        const work = loop(t, 9) < 6.6;
        const [x, y] = [-46, GROUND + 9];
        const tip: Pt = [-22, GROUND - 26];
        const p: Pose = work
          ? { ...idle(t, 1), turn: 0.8, look: 0, bow: 0.2, nod: 0.12, squat: 0.06, grab: [toward(x, y, 0.78, tip[0] - 7, tip[1] - 5, 5), toward(x, y, 0.78, tip[0] - 20 - up * 2, tip[1] - 12 - up * 5, 9)], touch: 1, hold: [(px, py) => line(c, "#8f98a8", 2, [px - 5, py - 5], [px + 9, py + 7]), (px, py) => { c.save(); c.translate(px, py); c.rotate(mix(0.42, -0.85, up)); line(c, "#7a4e2c", 2.2, [-4, 0], [12, 0]); c.fillStyle = "#5a6270"; c.beginPath(); c.roundRect(9, -5.4, 5.6, 10.8, 1); c.fill(); c.restore(); }] }
          : { ...idle(t, 1), turn: 0.7, nod: -0.04, arms: [[0.1, -0.56, 0.4], [0.02, 0.02, 0.4]], open: "flat", smile: true };
        person(c, ROLE.zanabazar, x, y, 0.78, p, SHADE.floor);
        if (work && beat < 0.4) { c.fillStyle = `rgba(255,232,150,${1 - beat / 0.4})`; for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.5; dot(c, tip[0] + Math.cos(a) * beat * 26, tip[1] + Math.sin(a) * beat * 20 + beat * beat * 40, 0.9); } }
        // Шавь нь хүрэл хайлуулна: хөөрөг, халуун тигель
        const puff = 0.5 + 0.5 * Math.sin(t * 3.4);
        c.fillStyle = SHADE.floor;
        dot(c, 47, GROUND + 8, 17, 3);
        c.fillStyle = fade(c, 34, 0, 60, 0, "#8a8f9c", "#5c6270", "#3c4150");
        shape(c, "M35 86 L59 86 L56 109 L38 109 Z");
        c.fillStyle = "#2a1712";
        dot(c, 47, 86, 12, 3);
        c.fillStyle = `rgba(255,${150 + puff * 60},60,1)`;
        dot(c, 47, 86, 10, 2.2);
        glow(c, 47, 84, 17 + puff * 5, "rgba(255,170,70,.7)", "rgba(255,140,40,0)");
        for (const [dx, h] of [[-5, 9], [4, 11], [0, 14]]) flame(c, 47 + dx, 86, h * (0.7 + puff * 0.4), t + dx);
        embers(c, 47, 80, t, 7, 10, 30);
        const press: Pose = { ...idle(t, 5), turn: -0.76, look: 0, bow: 0.16 + puff * 0.12, nod: 0.1, arms: [[-0.05, -0.36 - puff * 0.16, 0.56], [-0.05, -0.36 - puff * 0.16, 0.56]], hold: [fist, fist] };
        person(c, ROLE.lamaYoung, 78, GROUND + 9, 0.76, press, SHADE.floor);
        c.fillStyle = "#6b4326";
        shape(c, `M60 100 L72 ${82 + puff * 6} L76 ${84 + puff * 6} L70 104 Z`);
        // Бандь: будаг бариад ширтэнэ
        person(c, NOVICE, -76, GROUND + 14, 0.76, { ...idle(t, 7), turn: 0.7, nod: -0.08, smile: true, arms: [[-0.12, -0.4, 0.46], [-0.12, -0.4, 0.46]], hold: [(px, py) => bowl(c, px + 3, py - 2, t), null] }, SHADE.floor);
      },
    }),
  ],
};

/** Газар тоншиж буй тагтаа */
function pigeon(c: Ctx, x: number, y: number, k: number, t: number, i: number) {
  const peck = Math.sin(t * 0.8 + i * 2.1) > -0.35 ? Math.max(0, Math.sin(t * 6 + i * 2.3)) : 0;
  at(c, x, y, k, () => {
    c.fillStyle = "rgba(20,30,50,.2)";
    dot(c, 0, 0.4, 9, 1.6);
    line(c, "#d9705c", 0.9, [-1, -3], [-1.4, 0]);
    line(c, "#d9705c", 0.9, [2, -3], [2.2, 0]);
    c.fillStyle = "#6b768c";
    poly(c, [[-7, -6], [-16, -3.6], [-15, -1.8], [-6, -3]]);
    c.fillStyle = ["#93a0b6", "#e9edf4", "#7d8aa2"][i % 3];
    blob(c, [[-9, -5], [-5, -9], [2, -9.4], [6.6, -6.6], [5.4, -3], [-1, -1.8], [-7, -2.8]]);
    c.fill();
    c.fillStyle = "rgba(60,72,98,.6)";
    blob(c, [[-9, -5], [-4, -7.4], [2, -6.6], [0, -3.8], [-6, -3.2]]);
    c.fill();
    c.save();
    c.translate(5, -6.4);
    c.rotate(peck * 1.25);
    c.fillStyle = i % 3 === 1 ? "#cfd8e6" : "#4f7a78";
    poly(c, [[-2.4, 0.4], [-0.6, -6], [2.6, -5.6], [2, 1.4]]);
    dot(c, 1.2, -6.6, 2.4, 2.2);
    c.fillStyle = "#e8b04a";
    poly(c, [[3.2, -7.2], [6, -6], [3.2, -5.6]]);
    c.fillStyle = "#1a1210";
    dot(c, 1.8, -7, 0.5);
    c.restore();
  }, i % 2 > 0);
}
/** Их бүрээ: амнаас хонх хүртэл */
function horn(c: Ctx, a: Pt, b: Pt) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  c.save();
  c.translate(...a);
  c.rotate(Math.atan2(dy, dx));
  c.fillStyle = fade(c, 0, -5, 0, 5, "#ffd98a", "#d98a34", "#8a4a1c");
  shape(c, `M0 -1.1 L${long * 0.8} -3 Q${long * 0.93} -3.6 ${long} -7 L${long} 7 Q${long * 0.93} 3.6 ${long * 0.8} 3 L0 1.1 Z`);
  c.fillStyle = "#fff0b4";
  for (const q of [0.02, 0.27, 0.54, 0.8]) c.fillRect(long * q, -1.4 - q * 2.4, 2, 2.8 + q * 4.8);
  c.fillStyle = "#6a3414";
  dot(c, long, 0, 1.4, 6.4);
  c.restore();
}

/** Гандан хийд: том бүрээ татаж, тагтаа сүмийг тойрон ниснэ */
const gandan: Scene = {
  pose: 2.4,
  ...summer({
    sky: ["#2473d4", "#86c6f5", "#fff0d2"], far: ["#7d9cc6", 34, 140], near: ["#6f9a72", 20, 120], ground: ["#b9a06a", "#e8d9ac", "#bfa870"], tuft: "#8fa052",
    deco: (c, w) => {
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) if (62 + i * 22 < w / 2 + 20) ger(c, w / 2 + s * (78 + i * 23), 96 + rand(i + 4) * 1.4, 19 + rand(i) * 5, false);
      temple(c, w / 2, 98, 118, { tiers: 2, roof: "#2f8a68", wall: "#f3ece0" });
      for (const s of [-1, 1]) { line(c, "#a8322f", 2, [w / 2 + s * 70, 101], [w / 2 + s * 70, 42]); c.fillStyle = "#ffd34d"; dot(c, w / 2 + s * 70, 41, 2.6); }
    },
  }),
  acts: [
    side(1, 50, { live: (c, t) => { bowing(c, CAST.grandma, -11, GROUND + 5, K, t, 0, 0.7, SHADE.dry); bowing(c, CAST.woman, 12, GROUND + 9, K, t, 1, 0.7, SHADE.dry); } }),
    main(200, {
      live: (c, t) => {
        for (const s of [-1, 1]) windHorses(c, [s * 70, 44], [s * 22, 22], 7, 6, t + s);
        const blow = pulse(loop(t, 6), 0.6, 4.8, 0.5);
        // Хоёр бүрээч, бүрээг мөрөн дээрээ тулсан бандь нар
        [-1, 1].forEach((s, i) => at(c, 0, 0, 1, () => {
          const [x, y] = [-82, GROUND + 5];
          const mouth: Pt = [x + 11, y - 53];
          const bell: Pt = [-24, GROUND - 14];
          const p: Pose = { ...idle(t, i), look: 0, turn: 0.82, nod: 0.06, lean: 0, sway: 0, grab: [toward(x, y, 0.76, mouth[0] + 9, mouth[1] + 4, 5), toward(x, y, 0.76, mouth[0] + 4, mouth[1] + 3, 3)], touch: 1, hold: [fist, fist], blink: blow > 0.5 };
          person(c, i ? ROLE.lamaOld : ROLE.lama, x, y, 0.76, p, SHADE.dry);
          horn(c, mouth, bell);
          person(c, NOVICE, -38, GROUND + 9, 0.74, { ...idle(t, i + 3), look: 0.1, turn: -0.5, nod: -0.04, arms: [[0.14, 0.42, 0.3], null], open: "flat", smile: true }, SHADE.dry);
          c.lineCap = "round";
          for (let j = 0; j < 3; j++) {
            const q = loop(t * 1.3 + j / 3, 1);
            c.strokeStyle = `rgba(255,255,255,${blow * (1 - q) * 0.95})`;
            c.lineWidth = 1.5;
            c.beginPath();
            c.arc(bell[0] - 3, bell[1] - 1, 8 + q * 16, -0.2, 0.95);
            c.stroke();
          }
        }, s > 0));
        // Тагтаанууд
        for (let i = 0; i < 6; i++) pigeon(c, -16 + i * 7.4 + Math.sin(t * 0.4 + i) * 2, GROUND + 9 + (i % 3) * 4, 0.62, t, i);
      },
    }),
    side(2, 50, { live: (c, t) => { bowing(c, CAST.grandpa, 11, GROUND + 5, K, t, 2, -0.7, SHADE.dry); bowing(c, CAST.girl, -12, GROUND + 9, K, t, 3, -0.7, SHADE.dry); } }),
  ],
  back: (c, w, t) => {
    for (let i = 0; i < 9; i++) {
      const [x, y, right] = orbit(t + i * 0.24, w / 2, 27 + (i % 3) * 5, Math.min(120, w * 0.4), 12, 11, 0);
      at(c, x + (i % 4) * 5, y + Math.sin(i * 2.4) * 6, 0.3, () => drawDove(c, t + i * 0.21, i % 3 ? "#e4eaf3" : "#ffffff", "#aebccf"), !right);
    }
  },
};

/** 1930-аад он: нурсан сүм, салхинд хийссэн судрын хуудас; өвгөн ганц зулаа салхинаас халхална */
const ruins: Scene = {
  pose: 3,
  ...land({
    sky: ["#2c2a4a", "#6a5468", "#c98a6a"], far: ["#4f4660", 36, 140], near: ["#41394f", 20, 110], ground: ["#4a4148", "#83705c", "#4c3f3a"], tuft: "#5c5038",
    deco: (c, w) => {
      const x = w / 2;
      c.save();
      c.beginPath();
      // Оргил нь нурсан
      for (const [dx, y] of [[-90, 130], [-90, 30], [-62, 24], [-46, 14], [-34, 26], [-26, 22], [-20, 42], [-9, 38], [-4, 56], [9, 50], [17, 64], [31, 58], [43, 74], [58, 70], [70, 86], [90, 82], [90, 130]]) c.lineTo(x + dx, y);
      c.clip();
      temple(c, x, 99, 150, { tiers: 1, roof: "#4a5a52", wall: "#7a4440", gold: "#8a7448" });
      c.restore();
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = fade(c, 0, 16, 0, 100, "rgba(38,26,48,.2)", "rgba(38,26,44,.5)");
      c.fillRect(x - 90, 0, 180, 99);
      c.globalCompositeOperation = "source-over";
      for (const [dx, h] of [[-86, 34], [-70, 20], [72, 26], [88, 40]]) { c.fillStyle = fade(c, x + dx - 4, 0, x + dx + 4, 0, "#8a5a50", "#6a3c38", "#432628"); c.fillRect(x + dx - 4, 100 - h, 8, h); poly(c, [[x + dx - 4, 100 - h], [x + dx - 1, 96 - h], [x + dx + 1, 99 - h], [x + dx + 4, 95 - h], [x + dx + 4, 101 - h]]); }
      // Нурсан дам нуруу, чулуу
      line(c, "#4a2c26", 4, [x - 56, 101], [x - 18, 78]);
      line(c, "#5a362c", 4, [x + 20, 100], [x + 64, 88]);
      for (let i = 0; i < 26; i++) { c.fillStyle = ["#7f7468", "#94877a", "#665c58"][i % 3]; const px = x + (rand(i) - 0.5) * 196; poly(c, [[px - 4, 103], [px - 2.6, 99 - rand(i + 4) * 4], [px + 2, 98.4 - rand(i + 5) * 3], [px + 4.6, 103]]); }
    },
  }),
  acts: [
    main(180, {
      live: (c, t) => {
        // Чулуун дээрх ганц зул
        c.fillStyle = "#94877a";
        poly(c, [[-12, 113], [-9, 101], [8, 100], [12, 113]]);
        glow(c, -1, 92, 54, `rgba(255,190,90,${0.42 + 0.06 * Math.sin(t * 7)})`, "rgba(255,170,70,0)");
        lamp(c, -1, 101.4, 10, t);
        const guard = pulse(loop(t, 7), 1.4, 5.4, 0.9);
        person(c, ROLE.herder, -34, GROUND + 13, 0.78, { ...KNEELING, bow: 0.18, nod: 0.16, blink: blink(t, 1), arms: [[0, mix(-0.24, -0.08, guard), 0.72], [0.02, mix(-0.4, -0.12, guard), 0.62]], open: "flat" }, SHADE.night);
        // Ээж, хүү: даавуунд боосон судраа тэврэн нууна
        const hold: Pose = { ...idle(t, 3), turn: -0.6, nod: 0.18, bow: 0.06, arms: [[-0.2, -0.24, 0.42], [-0.22, -0.36, 0.42]] };
        person(c, CAST.woman, 34, GROUND + 10, 0.76, carry(CAST.woman, hold, (x, y) => { c.save(); c.translate(x, y - 2); c.rotate(-0.16); c.fillStyle = "#d8902c"; c.beginPath(); c.roundRect(-10, -5, 20, 10, 2); c.fill(); line(c, "#a8262e", 1.6, [-4, -5], [-4, 5]); line(c, "#a8262e", 1.6, [4, -5], [4, 5]); c.restore(); }), SHADE.night);
        person(c, CAST.boy, 58, GROUND + 14, 0.74, { ...idle(t, 4), turn: -0.6, nod: 0.12, pray: true }, SHADE.night);
      },
    }),
  ],
  front: (c, w, t) => {
    // Судрын хуудас, навч салхинд
    for (let i = 0; i < Math.round(w / 24); i++) {
      const k = loop(t / (6 + rand(i) * 4) + rand(i + 3), 1);
      const x = loop(rand(i + 8) * w + k * 170, w + 40) - 20;
      c.save();
      c.translate(x, 16 + rand(i + 2) * 70 + Math.sin(k * 11 + i) * 9 + k * 12);
      c.rotate(Math.sin(t * 2.2 + i) * 1.1);
      c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.9 + i * 2)));
      if (i % 3) { c.fillStyle = "#efe2c0"; c.fillRect(-6, -1.8, 12, 3.6); c.fillStyle = "rgba(90,50,30,.7)"; for (const y of [-0.9, 0.1, 1]) c.fillRect(-4.8, y, 9.6, 0.4); }
      else { c.fillStyle = "#b5743a"; dot(c, 0, 0, 2.4, 1.3); }
      c.restore();
    }
  },
};

/** 1944 он: Гандангийн сүмд зул нэг нэгээрээ дахин асна */
const lamps: Scene = {
  pose: 9,
  picture: { src: "/holiday/buddha.svg", w: 480, h: 568 },
  ...room({
    wall: ["#5a1c22", "#8a2c2c", "#6a2024"], floor: ["#7a3a2c", "#3c1a18"], pillar: "#b3303a", beam: ["#1f5a8c", "#e2453d", "#ffd34d"], span: [82, 60],
    deco: (c, w) => {
      // Хушуу торгон чимэг
      for (let x = loop(w / 2, 34) - 34; x < w; x += 34) if (Math.abs(x + 10 - w / 2) > 46) for (let j = 0; j < 4; j++) { c.fillStyle = ["#ffd23f", "#2f7fe0", "#e23b45", "#3aa35f"][j]; poly(c, [[x + 4, 14 + j * 9], [x + 16, 14 + j * 9], [x + 16, 23 + j * 9], [x + 10, 27 + j * 9], [x + 4, 23 + j * 9]]); }
    },
  }),
  acts: [
    side(1, 50, { live: (c, t) => { bowing(c, ROLE.herderBlue, -11, GROUND + 6, K, t, 5, 0.7); bowing(c, CAST.kidWinter, 13, GROUND + 11, K, t, 6, 0.7); } }),
    main(198, {
      still: (c) => {
        // Тавцан: гурван шат
        for (const [half, y, h, color] of [[60, 88, 16, "#8f1f24"], [48, 76, 13, "#a8262e"], [37, 65, 12, "#c2303a"]] as const) {
          c.fillStyle = fade(c, -half, 0, half, 0, tone(color, 0.12), color, tone(color, -0.3));
          c.fillRect(-half, y, half * 2, h);
          c.fillStyle = "#ffcf5a";
          c.fillRect(-half, y, half * 2, 1.2);
        }
      },
      live: (c, t, { picture }) => {
        const k = loop(t, 15);
        const lit = (1 - during(k, 14, 15)) * clamp((k - 0.8) / 9);
        glow(c, 0, 44, 74, `rgba(255,214,120,${0.12 + lit * 0.62})`, "rgba(255,170,70,0)");
        if (picture) {
          c.globalAlpha = 0.6 + lit * 0.4;
          c.drawImage(picture, -23, 13, 46, 54.4);
          c.globalAlpha = 1;
        }
        const all: [number, number, number][] = [];
        for (const [n, half, y, s] of [[9, 53, 88, 7.6], [7, 41, 76, 7], [5, 30, 65, 6.4]] as const) for (let i = 0; i < n; i++) all.push([mix(-half, half, i / (n - 1)), y, s]);
        const now = lit * all.length;
        all.forEach(([x, y, s], i) => { if (i < now) lamp(c, x, y, s, t + i * 0.7); else { c.fillStyle = "#b0813a"; c.fillRect(x - s * 0.4, y - s, s * 0.8, 1); c.beginPath(); c.moveTo(x - s * 0.44, y - s); c.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x - s * 0.12, y - s * 0.3); c.lineTo(x - s * 0.34, y); c.lineTo(x + s * 0.34, y); c.lineTo(x + s * 0.12, y - s * 0.3); c.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s * 0.44, y - s); c.fill(); } });
        // Өвгөн лам лаагаараа асаана
        const goal = all[Math.min(all.length - 1, Math.floor(now))];
        const busy = lit > 0 && lit < 1;
        const [x, y] = [-72, GROUND + 9];
        const reach = clamp((goal[0] + 76) / 60, 0.25, 1);
        const p: Pose = { ...idle(t, 1), look: 0, turn: 0.72, bow: busy ? 0.1 + reach * 0.12 : 0.04, smile: true, arms: [[0.04, busy ? -0.12 + (88 - goal[1]) * 0.014 : -0.5, busy ? 0.8 : 0.4], [-0.14, -0.46, 0.36]], hold: [(hx, hy) => { line(c, "#fff3cf", 1.4, [hx, hy], [hx + 11, hy - 9]); if (busy) flame(c, hx + 11, hy - 9, 5.4, t); }, fist] };
        person(c, ROLE.lamaOld, x, y, 0.76, p, SHADE.floor);
        // Залбирагчид: 1944 оны ардууд
        praying(c, CAST.grandma, 80, GROUND + 7, 0.7, t, 2, true, SHADE.floor);
        praying(c, ROLE.herder, 54, GROUND + 15, 0.7, t, 0, true, SHADE.floor);
        incense(c, -30, 64, 34, t);
        incense(c, 30, 64, 34, t + 2);
      },
    }),
    side(2, 50, { live: (c, t) => { bowing(c, CAST.womanWinter, 11, GROUND + 6, K, t, 7, -0.7); bowing(c, CAST.grandpaWinter, -13, GROUND + 9, K, t, 8, -0.7); } }),
  ],
};

/** Мэгжид Жанрайсэг: зогсоо хөшөө, өндөр нь 100 нэгж; гартаа хөх хадагтай */
function janraisigStatue(c: Ctx, tones: readonly [string, string, string]) {
  const [light, body, dark] = tones;
  const gold = fade(c, -16, 0, 17, 0, light, body, dark);
  // Нуман гэрэл
  c.strokeStyle = body;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -84, 14.6, 0, TAU);
  c.stroke();
  c.strokeStyle = light;
  c.lineWidth = 0.7;
  for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; line(c, light, 0.9, [Math.cos(a) * 15, -84 + Math.sin(a) * 15], [Math.cos(a) * 18.6, -84 + Math.sin(a) * 18.6]); }
  // Бадамлянхуан тавцан
  for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? body : tone(body, 0.12); dot(c, mix(-19, 19, i / 8), -2.6, 3.4, 4); }
  c.fillStyle = dark;
  c.fillRect(-22, -1.4, 44, 2.4);
  // Урсгал орхимж хоёр талаар
  c.fillStyle = body;
  for (const s of [-1, 1]) { c.save(); c.scale(s, 1); shape(c, "M10 -70 Q19 -60 15.4 -46 Q20.4 -30 16 -18 Q18.6 -11 21 -5 L15.6 -5 Q13.4 -12 13.4 -19 Q17 -31 12.8 -45 Q15.4 -58 8 -66 Z", tone(body, -0.14)); c.restore(); }
  // Хормой
  c.fillStyle = gold;
  shape(c, "M-8.6 -50 Q-11.6 -30 -11 -14 Q-12.4 -8 -15.4 -4.6 Q-10.6 -5.6 -7.4 -3 Q-3.6 -5.2 0 -2.8 Q3.6 -5.2 7.4 -3 Q10.6 -5.6 15.4 -4.6 Q12.4 -8 11 -14 Q11.6 -30 8.6 -50 Z");
  c.strokeStyle = dark;
  c.globalAlpha = 0.55;
  c.lineWidth = 0.8;
  c.beginPath();
  for (const x of [-8.6, -5.6, -2.8, 2.8, 5.6, 8.6]) { c.moveTo(x * 0.6, -48); c.quadraticCurveTo(x * 1.06, -26, x * 1.12, -5); }
  c.stroke();
  c.globalAlpha = 1;
  // Эрдэнийн эрх: хоншоор дээр нь давхар нум
  c.strokeStyle = light;
  c.lineWidth = 1;
  for (const [y, half, deep] of [[-46, 9, 7], [-36, 10, 9]]) { c.beginPath(); c.moveTo(-half, y); c.quadraticCurveTo(0, y + deep * 2, half, y); c.stroke(); c.fillStyle = "#c2303a"; dot(c, 0, y + deep, 1.2); }
  // Их бие, бүс
  c.fillStyle = gold;
  shape(c, "M-9.6 -49 Q-7.4 -57 -9 -64 Q-12.6 -70 -11.4 -73.4 Q-5 -76.6 0 -76.6 Q5 -76.6 11.4 -73.4 Q12.6 -70 9 -64 Q7.4 -57 9.6 -49 Z");
  c.fillStyle = tone(body, -0.2);
  c.fillRect(-10, -51.6, 20, 3.4);
  c.fillStyle = "#3f9df0";
  for (const x of [-6, 0, 6]) dot(c, x, -50, 1.2);
  // Гар: цээжин тушаа хавсарсан
  for (const s of [-1, 1]) { bone(c, [s * 10.4, -71], 2.9, [s * 13.6, -59.6], 2.4, body, dark); bone(c, [s * 13.6, -59.6], 2.3, [s * 2.4, -64], 1.8, body, dark); c.fillStyle = light; dot(c, s * 11.6, -66.8, 3.2, 1.1, s * 0.3); dot(c, s * 5.6, -63.2, 1.1, 2.3, s * 0.2); }
  c.fillStyle = light;
  dot(c, -1.4, -66.4, 1.7, 3.8, 0.16);
  dot(c, 1.4, -66.4, 1.7, 3.8, -0.16);
  // Хүзүүний зүүлт
  c.strokeStyle = "#c2303a";
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(-6, -75);
  c.quadraticCurveTo(0, -69, 6, -75);
  c.stroke();
  // Толгой, титэм
  c.fillStyle = tone(body, -0.14);
  c.fillRect(-2.6, -79, 5.2, 4.4);
  c.fillStyle = "#2c4a8c";
  dot(c, 0, -86.6, 7, 6.8);
  c.fillStyle = fade(c, -6, 0, 6, 0, light, tone(body, 0.12), body);
  dot(c, 0, -84, 5.8, 6.8);
  c.fillStyle = body;
  for (const s of [-1, 1]) dot(c, s * 6.3, -82, 1.1, 3);
  for (const [dx, h] of [[-5.6, 5], [-3, 7], [0, 9], [3, 7], [5.6, 5]]) { c.fillStyle = light; poly(c, [[dx - 1.9, -88.6], [dx, -88.6 - h], [dx + 1.9, -88.6]]); c.fillStyle = dx ? "#c2303a" : "#3f9df0"; dot(c, dx, -90.2, 0.9); }
  c.strokeStyle = tone(dark, -0.3);
  c.lineWidth = 0.6;
  c.beginPath();
  for (const s of [-1, 1]) { c.moveTo(s * 1.2, -84.6); c.quadraticCurveTo(s * 2.6, -83.6, s * 4, -84.8); c.moveTo(s, -86.4); c.quadraticCurveTo(s * 2.6, -87.4, s * 4.2, -86.4); }
  c.moveTo(-1.6, -80.4);
  c.quadraticCurveTo(0, -79.5, 1.6, -80.4);
  c.stroke();
}

/** 1996 он: Мэгжид Жанрайсэгийг алтадна — доороосоо дээш алтан болж гэрэлтэнэ */
const janraisig: Scene = {
  pose: 9.6,
  ...room({
    wall: ["#3a1220", "#7a2a2e", "#5a1c26"], floor: ["#8a4a34", "#42201c"], pillar: "#b3303a", beam: ["#1f5a8c", "#e2453d", "#ffd34d"], span: [66, 40],
    deco: (c, w) => {
      // Хана дүүрэн Аюуш бурхны тавиур
      for (let y = 16; y < 84; y += 10.6) for (let x = loop(w / 2, 9) - 9; x < w; x += 9) { if (Math.abs(x + 4.5 - w / 2) < 27) continue; c.fillStyle = "rgba(30,8,14,.5)"; c.fillRect(x + 0.6, y, 7.8, 9); c.fillStyle = "#c98a2c"; dot(c, x + 4.5, y + 6.6, 2.6, 1.5); c.fillRect(x + 3.4, y + 3.4, 2.2, 3); dot(c, x + 4.5, y + 2.8, 1.1); }
    },
  }),
  acts: [
    side(1, 46, { live: (c, t) => { bowing(c, CAST.grandma, -9, GROUND + 6, 0.62, t, 5, 0.6); bowing(c, CAST.boy, 11, GROUND + 9, 0.62, t, 6, 0.6); } }),
    main(196, {
      live: (c, t) => {
        const k = loop(t, 13);
        const done = clamp((k - 0.6) / 7) * (1 - during(k, 12.2, 13));
        const base = GROUND - 1;
        const y0 = base + 2 - done * 106;
        glow(c, 0, 50, 66, `rgba(255,214,120,${0.2 + done * 0.5})`, "rgba(255,180,80,0)");
        if (done > 0.96) rays(c, 0, 40, 88, 18, "255,232,150", t * 0.12);
        const box = [-24, -104, 24, 3] as const;
        replay(c, "zes", 0, base, 0.96, 0, box, (own) => janraisigStatue(own, ["#d9966a", "#a8623a", "#6a3820"]));
        c.save();
        c.beginPath();
        c.rect(-40, y0, 80, 140);
        c.clip();
        replay(c, "alt", 0, base, 0.96, 0, box, (own) => janraisigStatue(own, ["#fff2b0", "#f0b93c", "#a8701c"]));
        c.restore();
        if (done > 0 && done < 1) { c.fillStyle = "rgba(255,250,210,.9)"; c.fillRect(-17, y0 - 0.6, 34, 1.2); embers(c, 0, y0 + 2, t, 12, 34, 9, "255,240,170"); }
        // Хөх хадаг: гарт нь
        const sway = Math.sin(t * 1.6);
        for (const s of [-1, 1]) {
          c.save();
          c.scale(s, 1);
          const q = sway * s;
          c.fillStyle = fade(c, 0, 0, 9, 0, "#2b7fc8", "#4aa8f0", "#8fd0ff");
          shape(c, `M0 39.4 Q5 37.4 7.4 41 Q9 58 ${7.6 + q} 78 L${5 + q} 80.4 L${2.2 + q} 78.6 Q3.6 58 0 45 Z`);
          c.strokeStyle = "rgba(255,255,255,.6)";
          c.lineWidth = 0.6;
          c.beginPath();
          c.moveTo(5.4, 42);
          c.quadraticCurveTo(6.8, 60, 5.8 + q, 77);
          c.stroke();
          c.restore();
        }
        c.fillStyle = "#fffbe0";
        for (let i = 0; i < 6; i++) twinkle(c, [-11, 9, -6, 14, 3, -14][i], [16, 24, 48, 62, 8, 78][i], 5, done > 0.94 ? Math.max(0, Math.sin(t * 2.6 + i * 1.9)) : 0);
        // Олсон дүүжин дээрх алтлагч
        const lift = clamp(y0, 20, 94);
        if (done < 1) {
          for (const x of [22, 46]) line(c, "#d8c8a0", 0.8, [x, 8], [x, lift + 2]);
          c.fillStyle = "#8a5230";
          c.fillRect(20, lift + 1, 28, 3);
          person(c, ROLE.builder, 35, lift + 1, 0.4, { ...idle(t, 2), turn: -0.8, look: 0, arms: [[0.1, 0.1 + Math.sin(t * 6) * 0.16, 0.7], null], hold: [(hx, hy) => { line(c, "#c9a25e", 2.6, [hx, hy], [hx + 8, hy - 3]); c.fillStyle = "#ffd75a"; c.fillRect(hx + 7, hy - 8, 4, 9); }, null] }, NONE);
        }
        // Доор нь жижигхэн харагдах мөргөлчид
        for (const [look, x, turn, i] of [[CAST.woman, -46, 0.7, 0], [CAST.grandpa, -66, 0.7, 1], [ROLE.lama, -86, 0.7, 2], [CAST.man, 52, -0.7, 3], [CAST.girl, 70, -0.7, 4], [CAST.lady, 88, -0.7, 5]] as const) bowing(c, look, x, GROUND + 7 + (i % 3) * 2, 0.5, t, i, turn);
        for (const s of [-1, 1]) for (const dx of [26, 34]) lamp(c, s * dx, GROUND + 5, 8, t + dx + s);
      },
    }),
    side(2, 46, { live: (c, t) => { bowing(c, CAST.youthBlue, 9, GROUND + 6, 0.62, t, 7, -0.6); bowing(c, CAST.womanWinter, -11, GROUND + 9, 0.62, t, 8, -0.6); } }),
  ],
};

// ================= Цагаан сар =================

/** Нэг давхар боов: (x, y) — голд нь */
function loafRow(c: Ctx, x: number, y: number, half: number) {
  c.fillStyle = "#b36a2c";
  c.beginPath();
  c.roundRect(x - half, y - 3, half * 2, 6.6, 3.2);
  c.fill();
  c.fillStyle = "#d98c44";
  c.beginPath();
  c.roundRect(x - half, y - 3.4, half * 2, 5, 2.5);
  c.fill();
  c.fillStyle = "#f0b46c";
  for (let dx = -half + 5; dx <= half - 4; dx += 6.4) dot(c, x + dx, y - 1.2, 1.7, 0.9);
}

/** Хэвийн боов: ээж хэвээр дарж, аав үелж өрнө; охин нь дээр нь идээ тавина */
const boov: Scene = {
  pose: 9,
  ...gerInside(false, (c, w) => { chest(c, w / 2 - 104, 96, 40); chest(c, w / 2 + 106, 96, 40); }),
  acts: [
    main(196, {
      over: (c) => desk(c, 2, GROUND + 13, 112, 30, "#e07a2c", "#ffd34d"),
      live: (c, t) => {
        const k = loop(t, 15);
        const top = GROUND - 17;
        // Дөрвөн үе: 1.9 секунд тутам нэг
        const count = clamp(Math.floor((k - 0.4) / 2.1) + 1, 0, 5);
        const drop = clamp((loop(k - 0.4, 2.1)) / 0.7);
        const gone = 1 - during(k, 14.3, 15);
        // Зуух дээрх тогоо
        c.fillStyle = "#4a4f5c";
        shape(c, "M70 112 L73 84 L99 84 L102 112 Z");
        c.fillStyle = "#ffb14a";
        c.fillRect(79, 96, 14, 9);
        for (const dx of [82, 87, 91]) flame(c, dx, 105, 8, t + dx);
        c.fillStyle = "#2f333d";
        shape(c, "M68 78 L104 78 Q102 87 95 87 L77 87 Q70 87 68 78 Z");
        steam(c, 86, 77, 28, t);
        // Аав: боовоо үелж өрнө
        const [fx, fy] = [26, GROUND + 3];
        const put = count > 0 && count <= 5 && k < 11 ? 1 - Math.abs(drop - 0.5) * 2 : 0;
        const level = top - 6 - Math.max(0, count - 1) * 6.6 * 0.86;
        person(c, CAST.man, fx, fy, 0.8, { ...idle(t, 1), turn: -0.25, look: 0, nod: 0.16, smile: true, arms: [[0.12, -0.5, 0.5], [-0.1, -0.5, 0.5]], grab: [toward(fx, fy, 0.8, 18, level - 1 - put * 5, 12), toward(fx, fy, 0.8, 46, level - 1 - put * 5, 12)], touch: k < 11 ? clamp(put * 1.6) : 0, open: "flat" }, SHADE.floor);
        // Таваг, боов
        c.globalAlpha = gone;
        c.fillStyle = "#e8eef8";
        dot(c, 32, top, 21, 3.4);
        c.fillStyle = "#4a8fd6";
        dot(c, 32, top + 0.4, 21, 1);
        for (let i = 0; i < count; i++) { const fall = i === count - 1 && k < 11 ? (1 - ease(drop * 1.6)) * 12 : 0; loafRow(c, 32, top - 4 - i * 5.7 - fall, 18.4 - i * 1.7); }
        if (k > 11.2) for (const [i, [dx, dy, color]] of ([[-8, -31.6, "#ffffff"], [0, -32.6, "#fff1cf"], [8, -31.6, "#ff9d5c"], [-4, -36.6, "#8fd3ff"], [4, -36.6, "#ffffff"], [0, -41, "#ff7f9f"]] as const).entries()) { const q = clamp((k - 11.2 - i * 0.24) / 0.3); if (!q) continue; c.fillStyle = color; c.beginPath(); c.roundRect(32 + dx - 3, top + dy - (1 - q) * 14, 6, 5, 1.5); c.fill(); }
        c.globalAlpha = 1;
        c.fillStyle = "#fffbe0";
        if (k > 12.8) for (const [dx, dy, o] of [[-18, -30, 0], [20, -22, 1], [6, -46, 2]]) twinkle(c, 32 + dx, top + dy, 6, gone * Math.max(0, Math.sin(t * 5 + o)));
        // Ээж: хэвээр дарна
        const press = Math.max(0, Math.sin((k * TAU) / 2.1)) ** 2;
        const [mx, my] = [-30, GROUND + 3];
        c.fillStyle = "#f7e8c8";
        c.beginPath();
        c.roundRect(-47, top - 4, 34, 6, 2.6);
        c.fill();
        for (const dx of [-60, -54]) { c.fillStyle = "#fbeed2"; dot(c, dx + 2, top - 1.6, 4, 3); }
        const hand = top - 6 - (1 - press) * 13;
        person(c, CAST.woman, mx, my, 0.8, { ...idle(t, 2), turn: 0.16, look: 0, bow: 0.1 + press * 0.08, nod: 0.2, smile: true, grab: [toward(mx, my, 0.8, -38, hand - 2, 13), toward(mx, my, 0.8, -22, hand - 2, 13)], touch: 1, hold: [fist, fist] }, SHADE.floor);
        c.fillStyle = fade(c, 0, hand - 3, 0, hand + 4, "#b57a44", "#7a4a26");
        c.beginPath();
        c.roundRect(-46, hand, 32, 5.6, 2.4);
        c.fill();
        c.fillStyle = "#5a3218";
        for (let i = 0; i < 4; i++) dot(c, -40 + i * 6.8, hand + 5, 1.8, 0.8);
        // Охин: дараагийн идээгээ бэлдэнэ
        const add = pulse(k, 10.9, 13, 0.4);
        const [gx, gy] = [62, GROUND + 8];
        person(c, CAST.girl, gx, gy, 0.8, { ...idle(t, 5), turn: -0.6, look: 0, nod: -0.08 * add, smile: true, arms: [[0.1, mix(-0.4, 0.5, add), mix(0.4, 0.5, add)], [-0.12, -0.4, 0.42]], hold: [(px, py) => { c.fillStyle = "#ff9d5c"; c.fillRect(px - 2.6, py - 5, 5.6, 4.6); }, (px, py) => bowl(c, px + 2, py - 2, -9)] }, SHADE.floor);
      },
    }),
    side(1, 48, { still: (c) => { plank(c, 0, GROUND + 5, 42, 18); at(c, -9, GROUND - 14.6, 0.6, () => boovTower(c)); at(c, 11, GROUND - 14.6, 0.44, () => buuz(c)); }, live: (c, t) => steam(c, 11, GROUND - 22, 18, t) }),
  ],
};

let wheel: HTMLCanvasElement | null = null;
/** Зурхайн хүрд (320 × 320): арван хоёр жил, таван махбодын өнгө, голд нь арга билэг */
function zodiac() {
  if (wheel) return wheel;
  wheel = document.createElement("canvas");
  wheel.width = wheel.height = 320;
  const c = wheel.getContext("2d")!;
  c.translate(160, 160);
  c.fillStyle = fade(c, -150, -150, 150, 150, "#fff0b0", "#eab23c", "#a8701c");
  dot(c, 0, 0, 158);
  c.fillStyle = "#1f2f6e";
  dot(c, 0, 0, 148);
  const FIVE = ["#2f8fe0", "#d8404a", "#e8b53a", "#e9edf5", "#5a6688", "#3aa35f"];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU - Math.PI / 2;
    c.fillStyle = FIVE[i % 6];
    c.globalAlpha = 0.9;
    c.beginPath();
    c.moveTo(Math.cos(a - 0.25) * 76, Math.sin(a - 0.25) * 76);
    c.arc(0, 0, 144, a - 0.25, a + 0.25);
    c.arc(0, 0, 76, a + 0.25, a - 0.25, true);
    c.fill();
    c.globalAlpha = 1;
    c.save();
    c.rotate(a + Math.PI / 2);
    c.fillStyle = "rgba(255,255,255,.86)";
    dot(c, 0, -110, 27);
    c.font = '40px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#26324f";
    c.fillText(lunarYearEmoji(2020 + i), 0, -108);
    c.restore();
  }
  // Найман хөлийн зураас
  c.fillStyle = "#ffe08a";
  dot(c, 0, 0, 72);
  c.strokeStyle = "#8f2a2e";
  c.lineWidth = 3.4;
  for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); for (let j = 0; j < 3; j++) { const y = -64 + j * 7; c.beginPath(); c.moveTo(-11, y); if ((i >> j) & 1) { c.lineTo(-3, y); c.moveTo(3, y); } c.lineTo(11, y); c.stroke(); } c.restore(); }
  c.fillStyle = "#fff8e2";
  dot(c, 0, 0, 38);
  c.fillStyle = "#26324f";
  c.beginPath();
  c.arc(0, 0, 38, -Math.PI / 2, Math.PI / 2);
  c.arc(0, 19, 19, Math.PI / 2, -Math.PI / 2, true);
  c.arc(0, -19, 19, Math.PI / 2, -Math.PI / 2);
  c.fill();
  c.fillStyle = "#26324f";
  dot(c, 0, 19, 6);
  c.fillStyle = "#fff8e2";
  dot(c, 0, -19, 6);
  return wheel;
}
/** Сарны үе: phase 0 — шинэ, 0.5 — тэргэл */
function phase(c: Ctx, x: number, y: number, r: number, k: number) {
  // Гэрэлтсэн тал: эхний хагаст баруун, дараагийнхад зүүн (толин тусгал)
  at(c, x, y, 1, () => {
    c.fillStyle = "#3a4678";
    dot(c, 0, 0, r);
    const edge = Math.cos(k * TAU);
    c.fillStyle = "#fff6d8";
    c.beginPath();
    c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
    c.ellipse(0, 0, Math.abs(edge) * r, r, 0, Math.PI / 2, -Math.PI / 2, edge > 0);
    c.fill();
  }, k > 0.5);
}

/** Төгсбуянт зурхай: лам тооцоогоо хийж, зурхайн хүрд эргэнэ; сар үеэ солино */
const calendar: Scene = {
  pose: 4,
  ...night({ sky: ["#0a1138", "#22327a", "#6a5fa0"], stars: 60, near: ["#1c2656", 18, 110], deco: (c, w) => khuree(c, w, false, 96) }),
  acts: [
    main(196, {
      over: (c) => { desk(c, -50, GROUND + 14, 54, 15, "#a8262f"); },
      live: (c, t) => {
        // Хүрд: жил бүрд нэг нүд урагшилна
        const n = t / 2.4;
        const turn = -((Math.floor(n) + ease(clamp((loop(n, 1) - 0.62) / 0.38))) / 12) * TAU;
        glow(c, 26, 52, 78, "rgba(255,220,140,.34)", "rgba(255,210,120,0)");
        c.save();
        c.translate(26, 52);
        c.rotate(turn);
        c.drawImage(zodiac(), -43, -43, 86, 86);
        c.restore();
        c.fillStyle = "#c2303a";
        poly(c, [[21, 3.6], [31, 3.6], [26, 14]]);
        c.fillStyle = "#ffd34d";
        dot(c, 26, 4.4, 2.2);
        // Сарны үеүүд дээгүүр
        for (let i = 0; i < 7; i++) phase(c, -90 + i * 11.4, 14 + Math.abs(i - 3) * 1.6, 4.2, (i + 0.5) / 7);
        const now = Math.floor(loop(t / 1.2, 7));
        c.strokeStyle = "#ffd34d";
        c.lineWidth = 1.1;
        c.beginPath();
        c.arc(-90 + now * 11.4, 14 + Math.abs(now - 3) * 1.6, 5.8, 0, TAU);
        c.stroke();
        // Зурхайч лам: савхаараа тооцоолно
        const [x, y] = [-52, GROUND + 9];
        const draw = Math.sin(t * 2.4);
        const p: Pose = { ...idle(t, 1), look: 0.06, turn: 0.22, seat: 14, nod: 0.18 + Math.sin(t * 0.6) * 0.08, feet: [[0.1, 0.4, 0], [0.1, 0.4, 0]], grab: [toward(x, y, 0.82, -60, GROUND - 5, 12), toward(x, y, 0.82, -40 + draw * 6, GROUND - 5 + Math.cos(t * 2.4) * 1.6, 12)], touch: 1, hold: [null, (px, py) => line(c, "#ffe08a", 1.4, [px - 1, py + 2], [px + 7, py - 15])] };
        person(c, ROLE.astrologer, x, y, 0.82, p, SHADE.night);
        // Ширээн дээрх самбар, ном, зул
        c.fillStyle = "#e9d9b4";
        poly(c, [[-68, GROUND - 2.6], [-30, GROUND - 2.6], [-32, GROUND - 7], [-66, GROUND - 7]]);
        c.strokeStyle = "#8a4a24";
        c.lineWidth = 0.6;
        c.beginPath();
        for (let i = 1; i < 7; i++) { c.moveTo(-67 + i * 5.4, GROUND - 2.8); c.lineTo(-65 + i * 4.9, GROUND - 6.8); }
        c.moveTo(-67, GROUND - 4.8);
        c.lineTo(-31, GROUND - 4.8);
        c.stroke();
        lamp(c, -74, GROUND - 1, 8, t);
        // Шавь нь дэвтэрт тэмдэглэнэ
        const write = Math.sin(t * 8) * 0.03;
        person(c, NOVICE, 78, GROUND + 13, 0.8, { ...idle(t, 4), turn: -0.62, nod: 0.14 - Math.max(0, Math.sin(t * 0.7)) * 0.26, arms: [[-0.1, -0.36, 0.5], [-0.14 + write, -0.28, 0.5]], hold: [(px, py) => { c.fillStyle = "#fff8e6"; c.fillRect(px - 6, py - 10, 13, 12); c.fillStyle = "rgba(110,70,40,.7)"; for (let i = 0; i < 4; i++) c.fillRect(px - 4 + i * 2.8, py - 8, 0.8, 8); }, (px, py) => line(c, "#8a5a34", 1.4, [px, py + 2], [px + 4, py - 9])] }, SHADE.night);
      },
    }),
  ],
};

/** Хажуудаа суудалтай мотоцикл: (0, 0) — урд хойд дугуйн дундах газар; баруун тийш */
function motorcycle(c: Ctx, go: number, near: boolean) {
  const tyre = (x: number, y: number, r: number) => {
    c.strokeStyle = "#23262e";
    c.lineWidth = 3.4;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.stroke();
    c.strokeStyle = "#b9c0cc";
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 0; i < 4; i++) { const a = go / r + (i * Math.PI) / 4; c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x - Math.cos(a) * r, y - Math.sin(a) * r); }
    c.stroke();
    c.fillStyle = "#8f98a8";
    dot(c, x, y, 2);
  };
  if (!near) {
    tyre(-24, -10, 9.4);
    tyre(27, -10, 9.4);
    line(c, "#6b7382", 2.2, [27, -10], [18, -38]);
    line(c, "#3a3f4a", 3, [-24, -10], [-6, -20], [16, -30]);
    c.fillStyle = "#5c6474";
    c.beginPath();
    c.roundRect(-8, -20, 17, 13, 3);
    c.fill();
    c.fillStyle = "#8f98a8";
    for (let i = 0; i < 4; i++) c.fillRect(-7, -18 + i * 3, 15, 1.2);
    c.fillStyle = fade(c, 0, -36, 0, -22, "#e8574a", "#b3262e", "#7a1820");
    shape(c, "M-4 -26 Q0 -36 12 -35 Q20 -34 19 -28 Q10 -23 -4 -24 Z");
    c.fillStyle = "#26282e";
    shape(c, "M-30 -28 Q-28 -32 -18 -31 L-4 -30 L-4 -25 L-28 -24 Z");
    line(c, "#23262e", 2, [18, -38], [12, -42]);
    c.fillStyle = "#e9edf5";
    dot(c, 21, -33, 3, 3.6);
    line(c, "#b9c0cc", 2.4, [-6, -10], [-30, -8]);
    return;
  }
  // Наад талын суудал
  c.fillStyle = fade(c, 0, -32, 0, -8, "#4a90d8", "#2a62a8", "#1b4478");
  shape(c, "M-21 -11 L-23 -29 Q-14 -33 -6 -26 L12 -25 Q27 -24 31 -14 Q20 -7 -14 -8 Z");
  line(c, "#ffffff", 1.2, [-21, -17], [28, -15]);
  tyre(-1, -8, 7.6);
  c.fillStyle = "#2a62a8";
  c.beginPath();
  c.arc(-1, -8, 10.4, Math.PI, 0);
  c.fill();
}

/** Шинэлэх айл: мотоциклтой гэр бүл хотонд ирж, ахмадууд угтана */
const visit: Scene = {
  pose: 5.4,
  ...winter({ sky: ["#2f6fc8", "#94c0ee", "#ffe6c4"], deco: (c, w) => { ger(c, w / 2 + 62, 98, 88); ger(c, w / 2 - 122, 96, 40); } }),
  acts: [
    main(200, {
      live: (c, t) => {
        smoke(c, 62, 46, 54, t);
        const k = loop(t, 12);
        const shown = 1 - during(k, 11.2, 12);
        const y = GROUND + 11;
        // Угтах өвөө, эмээ
        const met = pulse(k, 5.4, 11, 0.7);
        const arrive = 1 - (1 - clamp(k / 3.2)) ** 2;
        const x = mix(-190, -42, arrive);
        const wave = pulse(k, 1.6, 5.4, 0.5);
        const elder: Pose = { ...idle(t, 1), turn: -0.6, arms: [[mix(0.05, 0.4 + Math.sin(t * 7) * 0.14, wave), mix(-0.6, 0.6, wave), mix(0.4, 0.2, wave)], [0.02, -0.7, 0.3]], open: true, smile: true };
        person(c, CAST.grandpaWinter, 74, GROUND + 5, 0.74, elder, SHADE.snow);
        const gran: Pose = { ...idle(t, 2), turn: -0.72, bow: met * 0.24, smile: true, arms: [[mix(-0.05, -0.1, met), mix(-0.5, -0.16, met), mix(0.4, 0.6, met)], [mix(-0.05, -0.1, met), mix(-0.5, -0.16, met), mix(0.4, 0.6, met)]], open: "flat" };
        person(c, CAST.grandmaWinter, 45, GROUND + 9, 0.76, gran, SHADE.snow);
        veil(c, shown, (c) => at(c, x, y, 0.94, () => {
          c.fillStyle = SHADE.snow;
          dot(c, 4, 1, 42, 5);
          motorcycle(c, x, false);
          person(c, CAST.womanWinter, -20, -30, 0.78, { ride: true, turn: 0.8, blink: blink(t, 4), smile: true, arms: [[-0.05, -0.3, 0.6], [-0.05, -0.3, 0.6]], hold: [fist, fist] });
          person(c, CAST.manWinter, -3, -32, 0.8, { ride: true, turn: 0.84, blink: blink(t, 3), smile: true, bow: 0.06, arms: k > 6 ? [[0.3 + Math.sin(t * 7) * 0.1, 0.92, -0.04], [-0.05, -0.3, 0.6]] : [[-0.02, -0.26, 0.66], [-0.02, -0.26, 0.66]], hold: k > 6 ? undefined : [fist, fist] });
          motorcycle(c, x, true);
          // Хүү эхлээд суудалдаа, дараа нь эмээ рүүгээ гүйнэ
          if (k < 4) { c.save(); c.beginPath(); c.rect(-30, -80, 60, 53); c.clip(); person(c, CAST.kidWinter, -13, -8, 0.8, { ...idle(t, 6), turn: 0.7, seat: 6, arms: cheering(t), open: true, smile: true }, NONE); c.restore(); }
        }));
        if (x < -46 && k < 3.2) { c.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 6; i++) { const q = loop(t * 2 + i / 6, 1); dot(c, x - 26 - q * 26, y - 2 - q * 7 + Math.sin(i * 3) * 2, 2 + q * 4); } }
        if (k >= 4) {
          const go = clamp((k - 4) / 1.5);
          const px = mix(-34, 22, go);
          const p: Pose = go < 1 ? { ...walking(CAST.kidWinter, 0.8, px, 0, 1.5), arms: cheering(t), open: true, smile: true } : { ...idle(t, 6), turn: 0.7, nod: -0.16, smile: true, arms: [[-0.1, -0.1 + met * 0.16, 0.6], [-0.1, -0.1 + met * 0.16, 0.6]], open: "flat" };
          veil(c, shown, (c) => {
            person(c, CAST.kidWinter, px, GROUND + 12, 0.8, p, SHADE.snow);
            if (go >= 1 && met > 0.4) gift(c, 33, GROUND - 14, 8.6, "#e23b45", "#ffd34d");
          });
        }
      },
    }),
    side(1, 50, { live: (c, t) => at(c, 0, GROUND + 5, 0.66, () => { c.fillStyle = SHADE.snow; dot(c, 0, 1, 46, 5); drawHorse(c, HORSES.dun, { phase: t * 0.04, kind: "stand" }); }) }),
  ],
};

/** Одон морь: Балданлхам бурхны унаа */
const STAR_HORSE: HorseLook = { body: "#a9ccff", dark: "#7ea4ee", light: "#eaf3ff", mane: "#ffffff", legs: "#8fb6f5", hoof: "#ffffff", saddle: "#ffd98a", cloth: "#d8a8ff", rein: "#ffe08a" };
/** Битүүний шөнө: хаалганы дээр гурван мөс тавьж, тэнгэрээс одон морь бууж ундаална */
const bituun: Scene = {
  pose: 5,
  ...frostNight({ sky: ["#080f34", "#1f2f74", "#56649f"], stars: 60 }),
  acts: [
    main(196, {
      still: (c) => {
        ger(c, -44, GROUND + 3, 98);
        c.save();
        c.translate(-44, GROUND + 5);
        c.scale(1, 0.36);
        glow(c, 0, 0, 48, "rgba(255,205,110,.6)", "rgba(255,205,110,0)");
        c.restore();
      },
      live: (c, t) => {
        smoke(c, -44, 43, 58, t, "214,224,255");
        const k = loop(t, 14);
        // Мөсний тавиур: хаалганы баруун талд
        const [ix, iy] = [30, GROUND + 1];
        c.fillStyle = "#6b4a34";
        c.fillRect(ix - 17, iy - 26, 34, 3);
        for (const dx of [-13, 13]) line(c, "#5a3c2a", 2.4, [ix + dx, iy - 24], [ix + dx, iy + 2]);
        const third = during(k, 1.6, 2.4);
        for (let i = 0; i < 3; i++) {
          const show = i < 2 ? 1 : third;
          if (!show) continue;
          const x = ix - 10 + i * 10;
          glow(c, x, iy - 31, 9, `rgba(170,220,255,${0.5 * show})`, "rgba(170,220,255,0)");
          c.globalAlpha = show;
          c.fillStyle = fade(c, x - 4, iy - 36, x + 4, iy - 26, "#f4fbff", "#a9dcff", "#6fb4ec");
          poly(c, [[x - 4, iy - 26], [x - 3.4, iy - 34.6], [x + 1, iy - 36.4], [x + 4, iy - 33], [x + 3.8, iy - 26]]);
          line(c, "#ffffff", 0.7, [x - 1.6, iy - 33], [x - 2, iy - 28]);
          c.globalAlpha = 1;
          c.fillStyle = "#ffffff";
          twinkle(c, x + 2, iy - 34, 4, show * Math.max(0, Math.sin(t * 3 + i * 2)));
        }
        // Морь: тэнгэрээс нуман замаар ирж, ундаалаад буцна
        const come = during(k, 3, 6.2);
        const leave = during(k, 9.4, 12.6);
        const there = come > 0 && leave < 1;
        if (there) {
          const q = come < 1 ? 1 - come : leave;
          const back = leave > 0;
          const x = mix(66, back ? 150 : 128, q);
          const y = mix(GROUND - 1, 20, 1 - (1 - q) ** 2);
          const run = q > 0.03;
          veil(c, 0.86 * clamp((1 - q) * 3), (c) => {
            glow(c, x, y - 26, 44, "rgba(150,196,255,.5)", "rgba(150,190,255,0)");
            at(c, x, y, 0.6, () => drawHorse(c, STAR_HORSE, { phase: run ? (q * 230) / (STRIDE.canter * 0.6) : 0.1 + t * 0.02, kind: run ? "canter" : "stand" }), !back);
            c.fillStyle = "#ffffff";
            for (let i = 0; i < 12; i++) twinkle(c, x + (rand(i) - 0.5) * 60 + (run ? (back ? -1 : 1) * loop(t * 20 + i * 9, 46) : 0), y - 8 - rand(i + 5) * 46, 3.4, Math.max(0, Math.sin(t * 5 + i * 1.7)));
          });
        }
        // Өвөө мөсөө тавина, ач нь тэнгэр өөд заана
        const put = pulse(k, 0.4, 3, 0.8);
        const [ex, ey] = [4, GROUND + 9];
        person(c, CAST.grandpaWinter, ex, ey, 0.76, { ...idle(t, 1), turn: 0.7, look: 0.04, nod: k > 3.4 ? -0.16 : 0.06, smile: true, arms: [[0.02, mix(-0.62, -0.1, put), mix(0.36, 0.76, put)], null], hold: k < 2 ? [(px, py) => { c.fillStyle = "#bfe4ff"; c.fillRect(px - 1, py - 8, 8, 9); }, null] : undefined, open: "flat" }, SHADE.night);
        const point = pulse(k, 3.2, 8, 0.5);
        person(c, CAST.kidWinter, -20, GROUND + 12, 0.8, { ...idle(t, 2), turn: 0.66, nod: -0.16, smile: true, arms: [[0.05, mix(-0.4, 0.34, point), mix(0.4, 0.9, point)], [-0.05, -0.5, 0.36]], shout: point > 0.6 && Math.sin(t * 6) > 0.2 }, SHADE.night);
      },
    }),
    side(1, 50, { live: (c, t) => { person(c, CAST.womanWinter, -8, GROUND + 6, K, { ...idle(t, 4), turn: 0.6, nod: -0.12, smile: true, arms: [[-0.14, -0.4, 0.46], [-0.14, -0.4, 0.46]] }, SHADE.night); person(c, CAST.girlWinter, 14, GROUND + 9, K, { ...idle(t, 5), turn: 0.6, nod: -0.16, smile: true }, SHADE.night); } }),
  ],
  back: (c, w, t) => {
    // Сүүн зам
    for (let i = 0; i < Math.round(w / 6); i++) { const x = rand(i) * w; c.fillStyle = `rgba(214,226,255,${0.25 + 0.35 * Math.max(0, Math.sin(t * 1.2 + i * 1.9))})`; dot(c, x, 12 + (x / w) * 26 + (rand(i + 7) - 0.5) * 16, 0.5 + rand(i + 3) * 0.5); }
  },
};

export const FAITH = { bodhi, dalai, erdenezuu, zanabazar, gandan, ruins, lamps, janraisig, boov, calendar, visit, bituun } satisfies Record<string, Scene>;
