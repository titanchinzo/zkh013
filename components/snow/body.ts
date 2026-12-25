import { dot, limb, type Ctx } from "@/components/festive/scene/pen";

// «Цасны тулаан»-ы хүүхдийн биеийн хэсгүүд: том толгойтой, өвлийн дээл, үстэй малгайтай хөөрхөн дүр (баярын хөдөлгөөнт зургийн
// хүмүүс бодит харьцаатай — festive/scene/people.ts). Хэмжээ: өндөр нь 100 нэгж, (0, 0) — хоёр хөлийнх нь дунд газар.

export type Look = {
  skin: string;
  main: string;
  dark: string;
  trim: string;
  sash: string;
  /** Дээл, малгайн үс, сүүдэр нь */
  fur: string;
  furDark: string;
  /** Бээлий */
  hand: string;
  /** dome — дугуй, peak — шовгор, knit — сүлжмэл малгай */
  hat: { kind: "dome" | "peak" | "knit"; color: string };
  /** Гэзгийн өнгө */
  braids?: string;
};

export type Stance = {
  /** ар тал нь харагдана; turn — хажуу тийш эргэсэн (−1 зүүн, 1 баруун) */
  back: boolean;
  turn: number;
  /** Алхааны үе (рад), хэр хурдан яваа (0–1) */
  stride: number;
  pace: number;
  /** 0 — хэвийн, 1 — суусан */
  sit: number;
};

const INK = "#3a2620";

/** Ханцуй, манжет, гар; гарын үзүүрийн цэгийг буцаана. angle: 0 — доош, π/2 — хажуу тийш */
export function arm(c: Ctx, look: Look, x: number, y: number, angle: number) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  limb(c, x, y, angle, 15, 11, look.dark);
  c.fillStyle = look.fur;
  dot(c, x + sin * 16.5, y + cos * 16.5, 6.2, 3.6, -angle);
  const hand = [x + sin * 21, y + cos * 21] as const;
  c.fillStyle = look.hand;
  dot(c, ...hand, 5.4);
  return hand;
}

/** Хөл, гутал */
export function legs(c: Ctx, p: Stance) {
  const lift = (phase: number) => Math.max(0, Math.sin(phase)) * 6 * p.pace;
  const reach = (phase: number) => Math.cos(phase) * 4.5 * p.pace;
  const shoe = "#4b2e22";
  for (const [side, phase] of [
    [-1, p.stride],
    [1, p.stride + Math.PI],
  ] as const) {
    const x = side * (8.5 + p.sit * 5.5) + reach(phase) * (p.turn || 0.35) + p.turn * 1.5;
    const y = -lift(phase);
    if (p.sit > 0.5 && !p.back) {
      // Суусан: улнууд нь урагшаа харна
      c.fillStyle = shoe;
      dot(c, x, y - 3, 8.4, 8);
      c.fillStyle = "#8a5a3c";
      dot(c, x, y - 2, 5.6, 5.4);
      continue;
    }
    c.fillStyle = shoe;
    c.beginPath();
    c.roundRect(x - 5.4, y - 15, 10.8, 14.5, 4.5);
    c.fill();
    // Хоншоор (монгол гутлынх ээтэн)
    dot(c, x + p.turn * 2.6, y - 3, 7.4, 4.2);
    c.fillStyle = "#d9a441";
    c.fillRect(x - 5, y - 14, 10, 2.2);
  }
}

/** Өвлийн дээл */
export function torso(c: Ctx, look: Look, p: Stance) {
  const swing = Math.sin(p.stride) * 1.6 * p.pace;
  c.fillStyle = look.main;
  c.beginPath();
  c.moveTo(-13, -49);
  c.bezierCurveTo(-19, -40, -21 + swing, -24, -22.5 + swing, -11);
  c.quadraticCurveTo(0, -4, 22.5 + swing, -11);
  c.bezierCurveTo(21 + swing, -24, 19, -40, 13, -49);
  c.closePath();
  c.fill();
  // Сүүдэртэй тал
  c.save();
  c.clip();
  c.fillStyle = look.dark;
  c.globalAlpha = 0.45;
  dot(c, p.turn < 0 ? 20 : -20, -24, 12, 34);
  c.globalAlpha = 1;
  if (!p.back) {
    // Энгэрийн эмжээр
    c.strokeStyle = look.trim;
    c.lineWidth = 2.6;
    c.beginPath();
    const m = p.turn * 6;
    c.moveTo(-6 + m, -50);
    c.quadraticCurveTo(2 + m, -40, 12 + m, -40);
    c.quadraticCurveTo(15 + m, -30, 15 + m + swing, -6);
    c.stroke();
    c.fillStyle = look.trim;
    dot(c, 12 + m, -40, 1.9);
  }
  // Бүс
  c.fillStyle = look.sash;
  c.fillRect(-24, -31, 48, 6.6);
  c.fillStyle = "rgba(0,0,0,.12)";
  c.fillRect(-24, -26.4, 48, 2);
  // Үстэй хормой
  c.strokeStyle = look.fur;
  c.lineWidth = 6.4;
  c.beginPath();
  c.moveTo(-25 + swing, -11);
  c.quadraticCurveTo(0, -4, 25 + swing, -11);
  c.stroke();
  c.restore();
  // Бүсний үзүүр
  c.fillStyle = look.sash;
  const kx = p.back ? 0 : -9 + p.turn * 5;
  c.beginPath();
  c.roundRect(kx - 4.4, -27, 3.8, 13, 1.6);
  c.roundRect(kx + 0.4, -27, 3.8, 10, 1.6);
  c.fill();
}

export type Mood = { smile: boolean; hurt: boolean; blink: boolean; clench: boolean };

function face(c: Ctx, look: Look, turn: number, mood: Mood) {
  const x = turn * 6;
  c.fillStyle = look.skin;
  dot(c, x * 0.25, -62, 18.5, 17.5);
  // Хацар
  c.fillStyle = "rgba(240,98,98,.5)";
  dot(c, x - 11.5 + turn * 1.5, -56, 4.4, 3.4);
  dot(c, x + 11.5 + turn * 1.5, -56, 4.4, 3.4);
  c.fillStyle = c.strokeStyle = INK;
  c.lineWidth = 2;
  c.lineCap = "round";
  const near = 1 - Math.abs(turn) * 0.25;
  const eyes = [x - 7 * near, x + 7 * near];
  for (const ex of eyes) {
    c.beginPath();
    if (mood.smile) {
      c.arc(ex, -60, 3.2, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else if (mood.hurt) {
      const d = ex === eyes[0] ? 1 : -1;
      c.moveTo(ex - 2.8 * d, -64);
      c.lineTo(ex + 2.4 * d, -61.5);
      c.lineTo(ex - 2.8 * d, -59);
      c.stroke();
    } else if (mood.blink) {
      c.moveTo(ex - 2.8, -61);
      c.lineTo(ex + 2.8, -61);
      c.stroke();
    } else {
      dot(c, ex, -61.5, 2.7, 3.7);
      c.fillStyle = "#fff";
      dot(c, ex + 0.9, -63, 1.1);
      c.fillStyle = INK;
    }
  }
  // Ам
  c.beginPath();
  if (mood.hurt) dot(c, x, -51, 2.6, 3.2);
  else if (mood.smile) {
    c.fillStyle = "#8c2f39";
    c.arc(x, -54, 4.8, 0, Math.PI);
    c.fill();
  } else {
    c.arc(x, -56, mood.clench ? 3 : 4.6, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
  }
}

function braids(c: Ctx, look: Look, color: string, p: Stance) {
  for (const side of [-1, 1]) {
    const bx = side * (p.back ? 9 : 15.5) + (p.back ? 0 : p.turn * 2);
    c.fillStyle = color;
    dot(c, bx, -48, 3.8, 4.6);
    dot(c, bx + side * 0.8, -40.5, 3.4, 4.6);
    dot(c, bx + side, -34, 2.8, 4);
    c.fillStyle = look.trim;
    dot(c, bx + side, -30.5, 3, 2.2);
  }
}

/** Үстэй өвлийн малгай: чихэвч, орой, хүрээ */
function hat(c: Ctx, look: Look, p: Stance) {
  const x = p.back ? 0 : p.turn * 3;
  const { fur, furDark, hat: h } = look;
  // Малгайн ар нь хүзүүг халхална
  if (p.back) {
    c.fillStyle = furDark;
    dot(c, 0, -59, 19, 15.5);
    c.fillStyle = fur;
    dot(c, 0, -61, 18, 14.5);
    // Дундуур нь оёдол, хоёр талд нь туузан унжлага — «ар тал» гэдэг нь танигдана (үсийг цэг, зураасаар зурвал нүүр шиг харагддаг)
    c.strokeStyle = furDark;
    c.lineWidth = 1.6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0, -68);
    c.lineTo(0, -49);
    c.stroke();
    c.fillStyle = "#e0262e";
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * 1, -69);
      c.lineTo(side * 5.4, -69);
      c.quadraticCurveTo(side * 7.4, -56, side * 8.2, -41);
      c.lineTo(side * 5.6, -43.6);
      c.lineTo(side * 3.4, -40.4);
      c.quadraticCurveTo(side * 3, -56, side * 1, -69);
      c.fill();
    }
  }
  // Чихэвч
  c.fillStyle = furDark;
  dot(c, x - 18, -60, 6, 10.5, 0.14);
  dot(c, x + 18, -60, 6, 10.5, -0.14);
  c.fillStyle = fur;
  dot(c, x - 18.6, -61.5, 5, 9, 0.14);
  dot(c, x + 18.6, -61.5, 5, 9, -0.14);
  // Орой
  c.fillStyle = h.color;
  c.beginPath();
  if (h.kind === "peak") {
    c.moveTo(x - 17, -74);
    c.quadraticCurveTo(x - 8, -84, x, -98);
    c.quadraticCurveTo(x + 8, -84, x + 17, -74);
  } else {
    c.moveTo(x - 18, -73);
    c.bezierCurveTo(x - 17, -97, x + 17, -97, x + 18, -73);
  }
  c.closePath();
  c.fill();
  c.fillStyle = "rgba(255,255,255,.16)";
  dot(c, x - 6, -83, 4, 6, 0.4);
  if (h.kind === "knit") {
    c.strokeStyle = look.trim;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 16.5, -80);
    c.quadraticCurveTo(x, -84.5, x + 16.5, -80);
    c.stroke();
    c.fillStyle = "#fff4e2";
    dot(c, x, -93, 5.6);
    c.fillStyle = "rgba(160,150,170,.35)";
    dot(c, x + 1.6, -91.4, 3.6);
  } else {
    // Улаан товч (залаа)
    const top = h.kind === "peak" ? -98 : -91.5;
    c.fillStyle = "#ffcf4a";
    dot(c, x, top, 3.2);
    c.fillStyle = "#e0262e";
    dot(c, x, top - 3.1, 2.6);
  }
  // Үстэй хүрээ
  const row = p.back ? -70 : -73.5;
  c.fillStyle = furDark;
  for (let i = -3; i <= 3; i++) dot(c, x + i * 5.6, row + 1.8 + Math.abs(i) * 0.9, 5.4, 5.2);
  c.fillStyle = fur;
  for (let i = -3; i <= 3; i++) dot(c, x + i * 5.6, row + Math.abs(i) * 0.9, 5.1, 4.7);
}

/** Хүзүү, толгой, гэзэг, малгай */
export function head(c: Ctx, look: Look, p: Stance, mood: Mood) {
  c.fillStyle = look.fur;
  dot(c, 0, -47.5, 13, 5);
  if (!p.back) face(c, look, p.turn, mood);
  if (look.braids) braids(c, look, look.braids, p);
  hat(c, look, p);
}
