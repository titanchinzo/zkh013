import type { Side } from "@/lib/snow/sim";
import { dot, heart, star, type Ctx } from "@/components/festive/scene/pen";
import { arm, head, legs, torso, type Look, type Stance } from "@/components/festive/scene/people";

// «Цасны тулаан»-ы хүүхдүүд: дээл, үстэй малгайтай. Биеийн хэсгүүдийг баярын зурагтай хуваалцана (festive/scene/people.ts),
// шидэх, оногдох, «сахиусан тэнгэр» зурах хөдөлгөөн нь энд. Хэмжээ: хүүхдийн өндөр 100 нэгж, (0, 0) — хоёр хөлийнх нь дунд газар.

/** back — ар нь харагдана; sit — суусан (цас оногдсон) */
export type Pose = Stance & {
  /** Шидэх гарын өргөлт: 0 — доош, 1 — толгойн дээр, сөрөг — урагш шидсэн */
  arm: number;
  /** Гартаа барьсан цасны хэмжээ (0 — байхгүй) */
  ball: number;
  /** Цасан дээр хэвтээд «сахиусан тэнгэр» зурж байгаа (0–1), далавчны үе */
  angel: number;
  flap: number;
  /** Баярлаж үсэрсэн өндөр, хоёр гараа өргөсөн */
  jump: number;
  cheer: boolean;
  blink: boolean;
  /** Нүүрэнд нь цас (0–1) */
  splat: number;
};

const kid = (main: string, dark: string, trim: string, sash: string, crown: "dome" | "peak" | "knit", hat: string, fur: string, furDark: string, skin: string, braids = false): Look => ({
  wear: "deel", skin, hand: trim, main, dark, trim, sash, fur, furDark, hat: { kind: crown, color: hat }, hair: braids ? { kind: "braids", color: "#33211c" } : undefined,
});

const LOOKS: [Look[], Look[]] = [
  // Улаан баг
  [
    kid("#e23b45", "#b3212f", "#ffd166", "#f4a72c", "dome", "#a51c2c", "#e9863a", "#c5642a", "#f9d3b0"),
    kid("#ef5f6b", "#c43a4d", "#fff1d6", "#7fd0a8", "peak", "#d83a5a", "#fffaf2", "#d9cbb9", "#fbdcc0", true),
    kid("#c92f4e", "#982039", "#ffc7a1", "#ffe08a", "knit", "#e8505b", "#7a4a34", "#573222", "#f3c49c"),
  ],
  // Цэнхэр баг
  [
    kid("#2f7fe0", "#1d59ab", "#ffd166", "#ffb347", "dome", "#1c4e9c", "#fffaf2", "#cbd3e2", "#f9d3b0"),
    kid("#4aa3e8", "#2b78b8", "#ffffff", "#ff8fab", "peak", "#2f6fc4", "#8a5a3e", "#643c27", "#fbdcc0", true),
    kid("#4862d8", "#3044a3", "#bfe3ff", "#ffe08a", "knit", "#3d8fe0", "#e9b36a", "#bf8743", "#f3c49c"),
  ],
];

export function drawBall(c: Ctx, x: number, y: number, r: number) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.65, "#eef5ff");
  g.addColorStop(1, "#a9c1ea");
  c.fillStyle = g;
  dot(c, x, y, r);
  c.strokeStyle = "rgba(70,96,150,.55)";
  c.lineWidth = Math.max(0.6, r * 0.12);
  c.stroke();
}

/** Нэг хүүхэд. c — хөл нь (0, 0), өндөр нь 100 байхаар аль хэдийн хувиргасан */
export function drawKid(c: Ctx, side: Side, index: number, p: Pose) {
  const look = LOOKS[side][index % 3];
  c.save();
  if (p.angel > 0) {
    // Цасан дээр дээшээ харж хэвтэнэ
    c.scale(1, 0.72);
    c.translate(46 * p.angel, -14 * p.angel);
    c.rotate((-Math.PI / 2) * p.angel);
    c.translate(0, 8 * p.angel);
  }
  c.translate(0, -p.jump + p.sit * 13 - Math.abs(Math.sin(p.stride)) * 2.6 * p.pace);
  const spread = p.angel * (0.35 + 0.35 * Math.sin(p.flap));
  if (p.angel > 0.5) {
    for (const side2 of [-1, 1]) {
      c.save();
      c.rotate(-side2 * spread * 0.4);
      c.fillStyle = "#4b2e22";
      c.beginPath();
      c.roundRect(side2 * 8.5 - 5.4, -16, 10.8, 18, 5);
      c.fill();
      c.restore();
    }
  } else if (p.sit < 0.5 || p.back) legs(c, look, p);

  // Хараад зогссон тал руугаа шидэх гар: урдаас харахад зураг дээр зүүн талд, араас баруун талд (хүний баруун гар)
  const throwing = p.back ? 1 : p.turn > 0 ? -1 : p.turn < 0 ? 1 : -1;
  const swing = Math.sin(p.stride) * 0.55 * p.pace;
  const rest = 0.42 + p.sit * 0.35;
  const other = p.cheer ? 2.6 : p.angel > 0.5 ? 1.2 + spread * 1.6 : rest + swing;
  // Өргөсөн гар: 0 → 0.42 рад, 1 → 2.3 рад (малгайн хажууд дээш); шидсэний дараа нөгөө тал руугаа
  const lifted = p.cheer ? 2.6 : p.angel > 0.5 ? 1.2 + spread * 1.6 : p.arm >= 0 ? rest - swing + (2.3 - rest) * p.arm : rest + p.arm * 1.6;
  const lean = -p.arm * 0.1 * throwing * (p.back ? 0.6 : 1);
  c.rotate(lean);
  const shoulder = (side2: number) => side2 * 13.5 - p.turn * 2;

  const hand = () => {
    const [hx, hy] = arm(c, look, shoulder(throwing), -44, throwing * lifted);
    if (p.ball > 0) drawBall(c, hx + throwing * 1.5, hy - p.ball * 0.8, p.ball);
  };
  // Нүүр нь харагдаж байвал өргөсөн гар толгойн ард, ар нь харагдаж байвал урд
  if (!p.back && p.arm > 0.25) hand();
  torso(c, look, p);
  arm(c, look, shoulder(-throwing), -44, -throwing * other);
  if (!p.back && p.arm <= 0.25) hand();
  if (p.sit >= 0.5 && p.angel < 0.5 && !p.back) {
    c.save();
    c.translate(0, -p.sit * 13);
    legs(c, look, p);
    c.restore();
  }
  const smile = p.cheer || p.angel > 0.5;
  head(c, look, p, { smile, hurt: !smile && p.sit > 0.5, blink: p.blink, clench: p.arm > 0.4 });
  if (p.back && p.arm > -0.5) hand();
  if (p.splat > 0) {
    c.globalAlpha = Math.min(1, p.splat * 1.6);
    c.fillStyle = "#fff";
    for (const [x, y, r] of [[-6, -80, 7.5], [4, -83, 8.5], [12, -76, 6], [-13, -73, 5], [14, -66, 4], [-11, -52, 3.6]]) dot(c, x + p.turn * 4, y + (1 - p.splat) * 5, r);
    c.globalAlpha = 1;
  }
  c.restore();
}

/** Эргэлдэх одод (суусан хүүхдийн дээр) */
export function drawStars(c: Ctx, time: number) {
  for (let i = 0; i < 3; i++) {
    const a = time / 260 + (i * Math.PI * 2) / 3;
    c.fillStyle = Math.sin(a) > 0 ? "#ffd94a" : "#e8b92e";
    star(c, Math.cos(a) * 20, -96 + Math.sin(a) * 6, 5.4, a);
  }
}

/** Үлдсэн амь — жижиг зүрхнүүд */
export function drawHearts(c: Ctx, hp: number, max: number) {
  for (let i = 0; i < max; i++) {
    c.fillStyle = i < hp ? "#ff4d5e" : "rgba(40,55,95,.35)";
    heart(c, (i - (max - 1) / 2) * 13, 0, 4.6);
    if (i >= hp) continue;
    c.strokeStyle = "rgba(255,255,255,.9)";
    c.lineWidth = 1.1;
    c.stroke();
  }
}
