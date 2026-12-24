import { drawDove, orbit } from "@/components/festive/scene/animals";
import { CAST } from "@/components/festive/scene/cast";
import { at, dot, fade, glow, line, loop, mix, pulse, rand, shape, TAU, type Ctx } from "@/components/festive/scene/pen";
import { flame, rays } from "@/components/festive/scene/props";
import { blink, GROUND, HEIGHT, mountains, person, sky, stars, type Scene } from "@/components/festive/scene/scene";

// Бурхан багшийн Их дүйчин өдөр (зуны тэргүүн сарын шинийн 15, тэргэл сар): картын голд алтан туяа, тэргэл саран дунд Бурхан
// багш, хоёр талд нь зул, суварга хийморь, мааний хүрд, залбирагчид; урд нь бадамлянхуатай цөөрөм. Сайтын нүүрэнд Бурхан багшийг
// мэндчилгээний дээр томоор тавьдаг (components/hero.tsx) тул туузанд зөвхөн хажуугийн үзэгдлүүд.

/** Бадамлянхуа: (x, y) — суурь, s — дэлбээний урт, open — дэлгэрсэн хэмжээ (0–1) */
function lotus(c: Ctx, x: number, y: number, s: number, open: number) {
  const petal = (angle: number, k: number, fill: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle * mix(0.42, 1, open));
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-s * 0.32 * k, -s * 0.3, -s * 0.26 * k, -s * 0.74, 0, -s * k);
    c.bezierCurveTo(s * 0.26 * k, -s * 0.74, s * 0.32 * k, -s * 0.3, 0, 0);
    c.fill();
    c.restore();
  };
  for (const a of [-1.32, 1.32, -0.86, 0.86]) petal(a, 0.98, "#e8618f");
  for (const a of [-0.42, 0.42, 0]) petal(a, 1.04, "#ff94b6");
  c.fillStyle = "#ffd76a";
  if (open > 0.5) dot(c, x, y - s * 0.36, s * 0.2, s * 0.12);
  for (const a of [-1.08, 1.08, -0.6, 0.6]) petal(a, 0.8, "#ffb3ca");
  for (const a of [-0.2, 0.2]) petal(a, 0.7, "#ffd9e4");
}

/** Зулын цөгц: (x, y) — суурь */
function lamp(c: Ctx, x: number, y: number, s: number, t: number) {
  c.fillStyle = fade(c, x - s * 0.5, 0, x + s * 0.5, 0, "#fff0ae", "#f0b63e", "#b97a1c");
  c.beginPath();
  c.moveTo(x - s * 0.5, y - s);
  c.quadraticCurveTo(x - s * 0.5, y - s * 0.4, x - s * 0.13, y - s * 0.34);
  c.lineTo(x - s * 0.1, y - s * 0.14);
  c.quadraticCurveTo(x - s * 0.36, y - s * 0.08, x - s * 0.4, y);
  c.lineTo(x + s * 0.4, y);
  c.quadraticCurveTo(x + s * 0.36, y - s * 0.08, x + s * 0.1, y - s * 0.14);
  c.lineTo(x + s * 0.13, y - s * 0.34);
  c.quadraticCurveTo(x + s * 0.5, y - s * 0.4, x + s * 0.5, y - s);
  c.fill();
  c.fillStyle = "#fff6d2";
  dot(c, x, y - s, s * 0.5, s * 0.13);
  flame(c, x, y - s, s * 0.95, t);
}

/** Цагаан суварга: шаталсан суурь, бумба, арван гурван давхар алтан хүрд, нар сар */
function stupa(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(20,10,30,.3)";
  dot(c, 3, 0, 36, 4.6);
  const stone = fade(c, -30, 0, 30, 0, "#ffffff", "#f1e9e4", "#c9b9bd");
  c.fillStyle = stone;
  for (const [w, top, h] of [[62, 9, 10], [54, 14, 6], [44, 26, 13], [50, 29, 4], [38, 33, 5], [31, 37, 5]]) c.fillRect(-w / 2, -top, w, h);
  c.fillStyle = "#c2472f";
  c.fillRect(-22, -25, 44, 1.6);
  // Бумба
  c.fillStyle = stone;
  shape(c, "M-13 -36 Q-20 -52 -16 -57 Q-8 -61.5 0 -61.5 Q8 -61.5 16 -57 Q20 -52 13 -36 Z");
  // Гэгээний хаалга
  c.fillStyle = "#e0a53a";
  shape(c, "M-6.4 -38 L-6.4 -47 Q-6 -55.4 0 -57 Q6 -55.4 6.4 -47 L6.4 -38 Z");
  c.fillStyle = "#8f2a2a";
  shape(c, "M-4 -39 L-4 -47 Q-3.6 -52.4 0 -53.6 Q3.6 -52.4 4 -47 L4 -39 Z");
  c.fillStyle = stone;
  c.fillRect(-7, -66, 14, 5.4);
  c.fillStyle = "#e8b53a";
  for (let i = 0; i < 9; i++) c.fillRect(-(5.6 - i * 0.5), -68.6 - i * 2.4, 11.2 - i, 1.9);
  c.fillStyle = "#ffd768";
  shape(c, "M-7 -90 Q0 -94.6 7 -90 L5 -88.4 L-5 -88.4 Z");
  dot(c, 0, -96, 2.4);
  c.restore();
}

const WIND_HORSE = ["#2f7fe0", "#ffffff", "#e23b45", "#3aa35f", "#ffd23f"];
/** Таван өнгийн хийморь: a-аас b хүртэл унжсан олс, салхинд хийсэх дарцаг */
function windHorses(c: Ctx, a: readonly [number, number], b: readonly [number, number], sag: number, n: number, t: number) {
  const point = (k: number) => [mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(k * Math.PI) * sag] as const;
  c.strokeStyle = "rgba(255,255,255,.7)";
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = 0; i <= 12; i++) c.lineTo(...point(i / 12));
  c.stroke();
  const [w, h] = [6.6, 7.4];
  for (let i = 0; i < n; i++) {
    const [x, y] = point((i + 0.7) / (n + 0.4));
    const wave = Math.sin(t * 5 + i * 0.9) * 1.7;
    c.fillStyle = WIND_HORSE[i % 5];
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x + w / 2, y);
    c.quadraticCurveTo(x + w / 2 + wave * 0.4, y + h * 0.5, x + w / 2 + wave, y + h);
    c.quadraticCurveTo(x + wave, y + h + Math.abs(wave) * 0.4, x - w / 2 + wave, y + h);
    c.quadraticCurveTo(x - w / 2 + wave * 0.4, y + h * 0.5, x - w / 2, y);
    c.fill();
  }
}

/** Эргэдэг мааний хүрд: тулгуур, дээвэр нь хөдлөхгүй хэсэгт */
function wheel(c: Ctx, x: number, y: number, t: number) {
  const [r, h] = [13, 34];
  c.fillStyle = fade(c, x - r, 0, x + r, 0, "#8f1f24", "#d8323c", "#8f1f24");
  c.fillRect(x - r, y - h, r * 2, h);
  // Гадаргуу дээрх алтан хээ эргэлтээ дагаж захдаа нарийсна
  for (let i = 0; i < 8; i++) {
    const a = loop(t * 1.5 + (i / 8) * TAU, TAU);
    const near = Math.cos(a);
    if (near <= 0.05) continue;
    const px = x + Math.sin(a) * r;
    c.globalAlpha = 0.35 + near * 0.65;
    c.fillStyle = "#ffd768";
    if (i % 2) c.fillRect(px - near * 0.7, y - h, near * 1.4, h);
    else {
      c.beginPath();
      c.ellipse(px, y - h / 2, near * 4, 6.6, 0, 0, TAU);
      c.fill();
      c.fillStyle = "#a8262e";
      c.beginPath();
      c.ellipse(px, y - h / 2, near * 2, 3.8, 0, 0, TAU);
      c.fill();
    }
  }
  c.globalAlpha = 1;
  c.fillStyle = fade(c, x - r, 0, x + r, 0, "#c98a22", "#fff0ae", "#c98a22");
  for (const [top, tall] of [[-h - 2, 5], [-3, 5], [-h + 7, 1.6], [-9, 1.6]]) c.fillRect(x - r - 0.8, y + top, r * 2 + 1.6, tall);
}

const MONK = { ...CAST.boy, main: "#a8322f", dark: "#7c1f22", trim: "#ffcf4a", sash: "#f2a62c", hat: undefined, hair: undefined };

export const burhanBagsh: Scene = {
  pose: 2.6,
  picture: { src: "/holiday/buddha.svg", w: 480, h: 568 },
  middle: 90,
  sky: (c, w) => {
    sky(c, w, "#2b0f3a", "#7a2150", "#e56f49", "#ffd38c");
    stars(c, w, Math.round(w / 9), 46);
    // Тэргэл сар
    glow(c, w / 2, 50, 100, "rgba(255,240,190,.9)", "rgba(255,190,120,0)");
    c.fillStyle = "#fff3cf";
    dot(c, w / 2, 50, 47);
    mountains(c, w, "#9a3a4e", 30, 118, undefined, 96, 7);
    mountains(c, w, "#702a45", 18, 84, undefined, 97, 13);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(112,42,69,.85)", 26, 118, undefined, 97, 7);
    // Чулуун талбай, цөөрөм
    c.fillStyle = fade(c, 0, 92, 0, 108, "#d9a066", "#a8683f");
    c.fillRect(0, 92, w, 16);
    c.fillStyle = "rgba(255,240,200,.35)";
    c.fillRect(0, 92, w, 1);
    c.strokeStyle = "rgba(90,40,30,.28)";
    c.lineWidth = 0.7;
    c.beginPath();
    for (let x = loop(w / 2, 26); x < w + 20; x += 26) {
      c.moveTo(x, 92);
      c.lineTo(x + (x - w / 2) * 0.05, 107);
    }
    c.stroke();
    c.fillStyle = "#7f4630";
    c.fillRect(0, 106.6, w, 2.4);
    c.fillStyle = fade(c, 0, 109, 0, HEIGHT, "#1c4f63", "#123446");
    c.fillRect(0, 109, w, 12);
  },
  acts: [
    // Зулын ширээ
    {
      w: 58,
      rank: 1,
      still: (c) => {
        c.fillStyle = "rgba(40,10,20,.3)";
        dot(c, 0, GROUND + 3, 29, 4);
        c.fillStyle = "#8f1f24";
        c.fillRect(-24, 86, 48, 18);
        c.fillStyle = "#c2303a";
        c.fillRect(-27, 82, 54, 6);
        c.fillStyle = "#ffcf5a";
        c.fillRect(-27, 87.4, 54, 1.4);
        for (const x of [-15, 0, 15]) {
          c.beginPath();
          c.moveTo(x - 6, 90.4);
          c.lineTo(x + 6, 90.4);
          c.lineTo(x, 98.4);
          c.fill();
        }
      },
      live: (c, t) => [-20, -10, 0, 10, 20].forEach((x, i) => lamp(c, x, 82, i % 2 ? 9 : 11, t + i * 0.7)),
    },
    // Эмээ, охин хоёр залбирч, мэхийнэ
    {
      w: 64,
      rank: 2,
      live: (c, t, _, side) => {
        const bow = pulse(loop(t, 6), 1, 4.2, 0.9);
        person(c, CAST.grandma, -side * 14, GROUND + 2, 0.62, { turn: side * 0.5, pray: true, lean: side * bow * 0.2, blink: bow > 0.5 || blink(t, 1) });
        person(c, CAST.girl, side * 16, GROUND + 4, 0.48, { turn: side * 0.5, pray: true, lean: side * pulse(loop(t - 0.35, 6), 1, 4.2, 0.9) * 0.22, smile: bow < 0.4, blink: blink(t, 2) });
      },
    },
    // Мааний хүрд эргүүлэх хүү
    {
      w: 72,
      rank: 3,
      still: (c, _, side) => {
        const x = side * 15;
        c.fillStyle = "rgba(40,10,20,.3)";
        dot(c, x, GROUND + 3, 25, 4);
        c.fillStyle = "#7c1f22";
        c.fillRect(x - 21, 98, 42, 6);
        for (const px of [-19, 19]) line(c, "#a8322f", 3.4, [x + px, 98], [x + px, 48]);
        c.fillStyle = "#2f6f5a";
        shape(c, side > 0 ? "M-12 50 L-5 41 L35 41 L42 50 Z" : "M-42 50 L-35 41 L5 41 L12 50 Z");
        c.fillStyle = "#ffcf5a";
        c.fillRect(x - 27, 49.4, 54, 1.8);
        dot(c, x, 39.6, 2.6);
      },
      live: (c, t, _, side) => {
        wheel(c, side * 15, 94, t * side);
        person(c, MONK, -side * 19, GROUND + 4, 0.54, { turn: side * 0.7, arms: side > 0 ? [0.5, 1.45 + Math.sin(t * 3) * 0.16] : [1.45 + Math.sin(t * 3) * 0.16, 0.5], smile: true, blink: blink(t, 4) });
      },
    },
    // Суварга, хийморь
    {
      w: 104,
      rank: 4,
      still: (c) => stupa(c, 0, GROUND + 1),
      live: (c, t) => {
        windHorses(c, [0, 6], [-50, 84], 12, 9, t);
        windHorses(c, [0, 6], [50, 84], 12, 9, t + 0.7);
      },
    },
    // Гэр бүлээрээ зул өргөнө
    {
      w: 84,
      rank: 5,
      live: (c, t, _, side) => {
        person(c, CAST.woman, -side * 18, GROUND + 2, 0.62, { turn: side * 0.4, pray: true, blink: blink(t, 5) });
        const lift = 1.2 + Math.sin(t * 1.6) * 0.1;
        person(c, CAST.childYellow, side * 16, GROUND + 4, 0.48, {
          turn: side * 0.5,
          arms: side > 0 ? [0.5, lift] : [lift, 0.5],
          hold: side > 0 ? [null, (x, y) => lamp(c, x, y - 1, 12, t)] : [(x, y) => lamp(c, x, y - 1, 12, t), null],
          smile: true,
          blink: blink(t, 6),
        });
      },
    },
    { w: 46, rank: 6, live: (c, t, _, side) => person(c, CAST.grandpa, 0, GROUND + 2, 0.62, { turn: side * 0.4, pray: true, lean: side * pulse(loop(t + 3, 6), 1, 4.2, 0.9) * 0.18, blink: blink(t, 7) }) },
  ],
  back: (c, w, t, { card }) => {
    if (card) rays(c, w / 2, 50, Math.max(128, w * 0.4), 20, "255,226,140", t * 0.06);
    // Гандангийн тагтаанууд
    for (let i = 0; i < 2 + Math.floor(w / 500); i++) {
      const [x, y, right] = orbit(t, w * (0.2 + rand(i + 4) * 0.6), 26 + i * 5, Math.min(170, w * 0.36), 9, 15 + i * 3, rand(i));
      at(c, x, y, 0.42, () => drawDove(c, t + i * 0.4, "#fff8ee", "#f0cdb0"), !right);
    }
  },
  mid: (c, w, t, { card, picture }) => {
    if (!card) return;
    // Бурхан багш: ард нь аажим эргэх алтан туяа (back), амьсгалах мэт гэрэл
    const x = w / 2;
    glow(c, x, 52, 62, `rgba(255,214,120,${0.5 + 0.16 * Math.sin(t * 1.3)})`, "rgba(255,190,90,0)");
    c.fillStyle = "rgba(60,16,20,.35)";
    dot(c, x, 104, 44, 4.4);
    if (picture) c.drawImage(picture, x - 43.1, 2, 86.2, 102);
  },
  front: (c, w, t, { card }) => {
    // Усан дээрх зул, түүний туссан гэрэл
    for (let i = 0; i < Math.round(w / 90); i++) {
      const x = loop(rand(i + 2) * w + t * 2.4 + i * 60, w + 30) - 15;
      const y = 114.5 + Math.sin(t * 1.4 + i * 2) * 0.5;
      c.fillStyle = `rgba(255,190,90,${0.3 + 0.08 * Math.sin(t * 6 + i)})`;
      dot(c, x, y + 2.6, 9, 1.6);
      c.fillStyle = "#ff94b6";
      dot(c, x, y + 0.8, 5, 1.7);
      flame(c, x, y, 5.4, t + i);
    }
    // Бадамлянхуа аажим дэлгэрч, хумигдана; картын голд Бурхан багшийн суудлын урд том нь
    for (let i = 0, x = 9; x < w; i++, x += 24 + rand(i) * 17) {
      if (card && Math.abs(x - w / 2) < 20) continue;
      const s = 9.5 + rand(i + 6) * 4;
      c.fillStyle = "#2c8060";
      dot(c, x + 8, 118.4, 10, 2.2);
      c.fillStyle = "#3fa277";
      dot(c, x - 6, 119, 9, 2.2);
      lotus(c, x, 119, s, 0.62 + 0.38 * Math.sin(t * 0.7 + i * 0.9));
    }
    // Намуухан унах дэлбээ
    for (let i = 0; i < Math.round(w / 60); i++) {
      const k = loop(t / (11 + rand(i) * 5) + rand(i + 3), 1);
      const x = loop(rand(i + 8) * w + k * 46 + Math.sin(k * 9 + i) * 8, w);
      c.fillStyle = i % 3 ? "#ffb3ca" : "#fff0f4";
      dot(c, x, -4 + k * 114, 2.7, 1.5, t * 0.9 + i);
    }
    if (!card) return;
    c.fillStyle = "#2c8060";
    dot(c, w / 2, 118.6, 26, 2.6);
    for (const [dx, s] of [[-14, 10], [14, 10], [0, 13]]) lotus(c, w / 2 + dx, 119.4, s, 0.82 + 0.18 * Math.sin(t * 0.7 + dx));
  },
};
