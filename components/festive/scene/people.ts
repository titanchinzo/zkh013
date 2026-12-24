import { dot, limb, line, shape, star, TAU, type Ctx } from "@/components/festive/scene/pen";

// Хүмүүс: том толгойтой, хөөрхөн дүрүүд — баярын зураг, «Цасны тулаан»-д. Зураг файл биш, кодоор зурна: ямар ч хэмжээнд тод,
// хөдөлгөөн нь тасралтгүй. Хэмжээ: хүний өндөр 100 нэгж, (0, 0) — хоёр хөлийнх нь дунд газар.

export type Hat = {
  /** dome, peak, knit — үстэй өвлийн малгай; toorts — зуны хээтэй малгай; helmet — хуягт малгай; duulga — дуулга; cap — саравчтай */
  kind: "dome" | "peak" | "knit" | "toorts" | "helmet" | "duulga" | "cap" | "beret" | "scarf";
  color: string;
  trim?: string;
};

export type Look = {
  skin: string;
  /** deel — дээл; coat — куртик, өмд; shirt — цамц, өмд (skirt — банзал); wrestler — зодог шуудаг */
  wear: "deel" | "coat" | "shirt" | "wrestler";
  main: string;
  dark: string;
  trim: string;
  sash: string;
  /** Өвлийн дээл, малгайн үс, сүүдэр нь */
  fur?: string;
  furDark?: string;
  /** Бээлий эсвэл гарын арьс */
  hand: string;
  /** Богино ханцуйтай */
  short?: boolean;
  legs?: string;
  skirt?: boolean;
  shoe?: string;
  hat?: Hat;
  hair?: { kind: "short" | "long" | "braids" | "bun" | "bows"; color: string };
  beard?: string;
  glasses?: boolean;
  bag?: string;
  /** Цэргийн өнгөлөн далдлалт */
  camo?: [string, string];
  medals?: boolean;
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
const FURRY: Hat["kind"][] = ["dome", "peak", "knit"];

/** Ханцуй, манжет, гар; гарын үзүүрийн цэгийг буцаана. angle: 0 — доош, π/2 — хажуу тийш */
export function arm(c: Ctx, look: Look, x: number, y: number, angle: number) {
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  if (look.short) {
    limb(c, x, y, angle, 18, 8.6, look.skin);
    limb(c, x, y, angle, 6, 11.5, look.dark);
  } else {
    limb(c, x, y, angle, 15, 11, look.dark);
    c.fillStyle = look.fur ?? look.trim;
    dot(c, x + sin * 16.5, y + cos * 16.5, look.fur ? 6.2 : 5.8, look.fur ? 3.6 : 2.4, -angle);
  }
  const hand = [x + sin * 21, y + cos * 21] as const;
  c.fillStyle = look.hand;
  dot(c, ...hand, 5.4);
  return hand;
}

/** Хөл, гутал */
export function legs(c: Ctx, look: Look, p: Stance) {
  const lift = (phase: number) => Math.max(0, Math.sin(phase)) * 6 * p.pace;
  const reach = (phase: number) => Math.cos(phase) * 4.5 * p.pace;
  const gutal = look.wear === "deel" || look.wear === "wrestler";
  const shoe = look.shoe ?? "#4b2e22";
  for (const [side, phase] of [
    [-1, p.stride],
    [1, p.stride + Math.PI],
  ] as const) {
    const x = side * ((gutal ? 8.5 : 7.4) + p.sit * 5.5) + reach(phase) * (gutal ? p.turn || 0.35 : (p.turn || 0.3) * 1.7) + p.turn * 1.5;
    const y = -lift(phase);
    if (p.sit > 0.5 && !p.back) {
      // Суусан: улнууд нь урагшаа харна
      c.fillStyle = shoe;
      dot(c, x, y - 3, 8.4, 8);
      c.fillStyle = "#8a5a3c";
      dot(c, x, y - 2, 5.6, 5.4);
      continue;
    }
    if (!gutal || look.wear === "wrestler") {
      const top = side * 7 + p.turn;
      line(c, look.wear === "wrestler" || look.skirt ? look.skin : (look.legs ?? look.dark), look.skirt ? 7 : 10.4, [top, -23], [x, y - 7]);
    }
    c.fillStyle = shoe;
    if (gutal) {
      c.beginPath();
      c.roundRect(x - 5.4, y - 15, 10.8, 14.5, 4.5);
      c.fill();
    }
    // Хоншоор (монгол гутлынх ээтэн)
    dot(c, x + p.turn * 2.6, y - (gutal ? 3 : 3.6), 7.4, 4.2);
    if (!gutal) continue;
    c.fillStyle = "#d9a441";
    c.fillRect(x - 5, y - 14, 10, 2.2);
  }
}

function deel(c: Ctx, look: Look, p: Stance) {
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
  // Хормой: өвөл үстэй, зун эмжээртэй
  c.strokeStyle = look.fur ?? look.trim;
  c.lineWidth = look.fur ? 6.4 : 3;
  c.beginPath();
  const low = look.fur ? -11 : -12;
  c.moveTo(-25 + swing, low);
  c.quadraticCurveTo(0, low + 7, 25 + swing, low);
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

const JACKET = "M-13 -49 C-17 -42 -18 -32 -17.5 -21 Q0 -17.5 17.5 -21 C18 -32 17 -42 13 -49 Z";
const SPOTS = [[-11, -42, 5, 3, 0.4], [7, -44, 4.6, 2.6, -0.5], [-4, -33, 5.6, 2.8, 0.2], [12, -31, 4.2, 3, 0.8], [-13, -25, 4, 2.4, -0.3], [3, -23, 5, 2.2, 0.3]] as const;

function jacket(c: Ctx, look: Look, p: Stance) {
  if (look.skirt) {
    const swing = Math.sin(p.stride) * 1.6 * p.pace;
    c.fillStyle = look.legs ?? look.dark;
    c.beginPath();
    c.moveTo(-14, -28);
    c.lineTo(-20 + swing, -13);
    c.quadraticCurveTo(0, -9, 20 + swing, -13);
    c.lineTo(14, -28);
    c.fill();
  }
  shape(c, JACKET, look.main);
  c.save();
  c.clip(new Path2D(JACKET));
  if (look.camo)
    SPOTS.forEach(([x, y, rx, ry, turn], i) => {
      c.fillStyle = look.camo![i % 2];
      dot(c, x, y, rx, ry, turn);
    });
  c.fillStyle = look.dark;
  c.globalAlpha = 0.35;
  dot(c, p.turn < 0 ? 19 : -19, -34, 9, 24);
  c.globalAlpha = 1;
  if (look.sash) {
    c.fillStyle = look.sash;
    c.fillRect(-20, -29, 40, 4.4);
  }
  c.restore();
  if (p.back) return;
  const m = p.turn * 6;
  line(c, look.trim, 1.6, [m, -47], [m, look.sash ? -30 : -22]);
  if (look.medals) {
    c.fillStyle = "#ffd34d";
    for (const x of [-9, -4.6]) dot(c, x + m * 0.6, -38, 1.9);
    c.fillStyle = "#e23b45";
    for (const x of [-9, -4.6]) c.fillRect(x + m * 0.6 - 1.5, -43, 3, 3.4);
  }
  if (look.sash) {
    c.fillStyle = look.trim;
    c.fillRect(m - 2.4, -29.4, 4.8, 5.2);
  }
}

/** Бөхийн зодог шуудаг: цээж нь задгай */
function bare(c: Ctx, look: Look, p: Stance) {
  shape(c, JACKET, look.skin);
  c.fillStyle = "rgba(160,90,60,.28)";
  dot(c, p.turn < 0 ? 15 : -15, -34, 5, 14);
  // Шуудаг
  shape(c, "M-17.5 -28 L-16 -17 Q-8 -13 0 -19 Q8 -13 16 -17 L17.5 -28 Q0 -24 -17.5 -28 Z", look.main);
  c.strokeStyle = look.trim;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-17, -27.4);
  c.quadraticCurveTo(0, -23.4, 17, -27.4);
  c.stroke();
  // Зодог: мөр, нуруугаар
  shape(c, "M-13.6 -49.5 Q-18 -44 -17 -36 L-9 -40 Q-7 -45 -8 -49 Z M13.6 -49.5 Q18 -44 17 -36 L9 -40 Q7 -45 8 -49 Z", look.main);
  line(c, look.trim, 1.3, [-9, -40], [-7.6, -48.6]);
  line(c, look.trim, 1.3, [9, -40], [7.6, -48.6]);
}

export function torso(c: Ctx, look: Look, p: Stance) {
  if (look.wear === "deel") deel(c, look, p);
  else if (look.wear === "wrestler") bare(c, look, p);
  else jacket(c, look, p);
}

export type Mood = { smile: boolean; hurt: boolean; blink: boolean; clench: boolean };

export function face(c: Ctx, look: Look, turn: number, mood: Mood) {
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
  if (look.beard) {
    // Сахал, өтгөн хөмсөг
    c.fillStyle = look.beard;
    c.beginPath();
    c.moveTo(x - 14, -56);
    c.quadraticCurveTo(x - 13, -40, x, -33);
    c.quadraticCurveTo(x + 13, -40, x + 14, -56);
    c.quadraticCurveTo(x + 7, -53, x, -55.5);
    c.quadraticCurveTo(x - 7, -53, x - 14, -56);
    c.fill();
    c.lineWidth = 2.6;
    c.strokeStyle = look.beard;
    for (const ex of eyes) {
      c.beginPath();
      c.arc(ex, -65.5, 3.8, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 2;
  }
  // Ам
  c.beginPath();
  if (mood.hurt) dot(c, x, -51, 2.6, 3.2);
  else if (mood.smile) {
    c.fillStyle = "#8c2f39";
    c.arc(x, look.beard ? -52.5 : -54, look.beard ? 3.6 : 4.8, 0, Math.PI);
    c.fill();
  } else {
    c.arc(x, look.beard ? -54 : -56, mood.clench ? 3 : 4.6, 0.2 * Math.PI, 0.8 * Math.PI);
    c.stroke();
  }
  if (look.glasses) {
    c.strokeStyle = "#5b4636";
    c.lineWidth = 1.5;
    for (const ex of eyes) {
      c.beginPath();
      c.arc(ex, -61, 5.2, 0, TAU);
      c.stroke();
    }
    line(c, "#5b4636", 1.5, [eyes[0] + 5.2, -61.5], [eyes[1] - 5.2, -61.5]);
  }
}

/** Биеийн ард байх үс: задгай урт үс, боодол */
function hairBehind(c: Ctx, look: Look, p: Stance) {
  const { hair } = look;
  if (!hair || p.back) return;
  c.fillStyle = hair.color;
  if (hair.kind === "long") {
    const x = -p.turn * 4;
    c.beginPath();
    c.moveTo(-19, -68);
    c.bezierCurveTo(-24 + x, -52, -22 + x, -40, -17 + x, -33);
    c.quadraticCurveTo(x, -29, 17 + x, -33);
    c.bezierCurveTo(22 + x, -40, 24 + x, -52, 19, -68);
    c.fill();
  } else if (hair.kind === "bun") dot(c, -p.turn * 14, -80, 8, 7.4);
}

/** Духан дээрх үс, гэзэг, бантик; ар талаас — дагз */
function hairFront(c: Ctx, look: Look, p: Stance) {
  const { hair, hat } = look;
  // Үстэй малгайн доороос зөвхөн гэзэг харагдана
  const furry = hat && FURRY.includes(hat.kind);
  const x = p.back ? 0 : p.turn * 3;
  c.fillStyle = hair?.color ?? "#2f2220";
  if (p.back && !furry) {
    dot(c, 0, -63, 19, 17);
    if (hair?.kind === "bun") dot(c, 0, -81, 8, 7.4);
    if (hair?.kind === "long") {
      c.beginPath();
      c.roundRect(-18, -66, 36, 35, 13);
      c.fill();
    }
  } else if (hair && !furry) {
    c.beginPath();
    c.moveTo(x - 19.5, -60);
    c.bezierCurveTo(x - 22, -90, x + 22, -90, x + 19.5, -60);
    c.quadraticCurveTo(x + 15, -70, x + 9 + p.turn * 4, -72);
    c.quadraticCurveTo(x - 2 + p.turn * 6, -66, x - 12 + p.turn * 4, -71);
    c.quadraticCurveTo(x - 17, -68, x - 19.5, -60);
    c.fill();
    if (hair.kind === "long")
      for (const side of [-1, 1]) dot(c, side * 18 + p.turn * 1.5, -55, 3.7, 14, side * 0.08);
  }
  if (hair?.kind === "braids")
    for (const side of [-1, 1]) {
      const bx = side * (p.back ? 9 : 15.5) + (p.back ? 0 : p.turn * 2);
      c.fillStyle = hair.color;
      dot(c, bx, -48, 3.8, 4.6);
      dot(c, bx + side * 0.8, -40.5, 3.4, 4.6);
      dot(c, bx + side, -34, 2.8, 4);
      c.fillStyle = look.trim.startsWith("#") ? look.trim : "#ffd166";
      dot(c, bx + side, -30.5, 3, 2.2);
    }
  if (hair?.kind === "bows")
    for (const side of [-1, 1]) {
      // Хоёр сүүл, цагаан бантик
      const bx = side * 17.5 + p.turn * 2;
      c.fillStyle = hair.color;
      dot(c, bx + side * 3, -66, 4, 7.5, -side * 0.35);
      dot(c, bx + side * 5, -57, 2.8, 5.5, -side * 0.15);
      c.fillStyle = "#ffffff";
      dot(c, bx - 5, -77, 6.4, 5, 0.45);
      dot(c, bx + 5, -77, 6.4, 5, -0.45);
      c.fillStyle = "#cfdaf2";
      dot(c, bx, -76, 2.6);
    }
}

/** Үстэй өвлийн малгай: чихэвч, орой, хүрээ */
function furHat(c: Ctx, look: Look, hat: Hat, p: Stance) {
  const x = p.back ? 0 : p.turn * 3;
  const [fur, furDark] = [look.fur ?? "#fffaf2", look.furDark ?? "#d9cbb9"];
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
  c.fillStyle = hat.color;
  c.beginPath();
  if (hat.kind === "peak") {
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
  if (hat.kind === "knit") {
    c.strokeStyle = hat.trim ?? look.trim;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x - 16.5, -80);
    c.quadraticCurveTo(x, -84.5, x + 16.5, -80);
    c.stroke();
    c.fillStyle = "#fff4e2";
    dot(c, x, -93, 5.6);
    c.fillStyle = "rgba(160,150,170,.35)";
    dot(c, x + 1.6, -91.4, 3.6);
  } else knot(c, x, hat.kind === "peak" ? -98 : -91.5);
  // Үстэй хүрээ
  const row = p.back ? -70 : -73.5;
  c.fillStyle = furDark;
  for (let i = -3; i <= 3; i++) dot(c, x + i * 5.6, row + 1.8 + Math.abs(i) * 0.9, 5.4, 5.2);
  c.fillStyle = fur;
  for (let i = -3; i <= 3; i++) dot(c, x + i * 5.6, row + Math.abs(i) * 0.9, 5.1, 4.7);
}

/** Улаан товч (залаа) */
function knot(c: Ctx, x: number, y: number) {
  c.fillStyle = "#ffcf4a";
  dot(c, x, y, 3.2);
  c.fillStyle = "#e0262e";
  dot(c, x, y - 3.1, 2.6);
}

function hat(c: Ctx, look: Look, p: Stance) {
  const { hat: h } = look;
  if (!h) return;
  const x = p.back ? 0 : p.turn * 3;
  if (FURRY.includes(h.kind)) return furHat(c, look, h, p);
  c.save();
  c.translate(x, 0);
  if (h.kind === "toorts") {
    // Зуны малгай: шовгор орой, дээш эргэсэн хар хилэн хүрээ
    shape(c, "M-15 -78 Q-7 -88 0 -101 Q7 -88 15 -78 Z", h.color);
    c.strokeStyle = h.trim ?? "#ffd166";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -99);
    c.quadraticCurveTo(-2, -88, -6, -80);
    c.moveTo(0, -99);
    c.quadraticCurveTo(2, -88, 6, -80);
    c.stroke();
    shape(c, "M-20.5 -70 Q-25 -80 -19 -85 Q-8 -78 0 -78 Q8 -78 19 -85 Q25 -80 20.5 -70 Q0 -78 -20.5 -70 Z", "#3a2a3a");
    shape(c, "M-20.5 -70 Q-23 -76 -21 -80 Q-9 -74.5 0 -74.5 Q9 -74.5 21 -80 Q23 -76 20.5 -70 Q0 -78 -20.5 -70 Z", "#57415a");
    knot(c, 0, -101);
  } else if (h.kind === "helmet") {
    shape(c, "M-21 -66 C-22 -92 22 -92 21 -66 Q0 -73 -21 -66 Z", h.color);
    c.save();
    c.clip(new Path2D("M-21 -66 C-22 -92 22 -92 21 -66 Q0 -73 -21 -66 Z"));
    const [a, b] = look.camo ?? [look.dark, look.trim];
    [[-12, -76, 6, 3.4], [2, -82, 6.4, 3], [13, -74, 5, 3.4], [-3, -72, 5, 2.4]].forEach(([dx, dy, rx, ry], i) => {
      c.fillStyle = i % 2 ? a : b;
      dot(c, dx, dy, rx, ry, 0.3);
    });
    c.restore();
    c.strokeStyle = "rgba(0,0,0,.35)";
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-21, -66);
    c.quadraticCurveTo(0, -73, 21, -66);
    c.stroke();
    if (!p.back) {
      // Эрүүвч
      c.strokeStyle = "rgba(50,45,30,.75)";
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(-18.5, -66);
      c.quadraticCurveTo(-17, -45, 0, -44.6);
      c.quadraticCurveTo(17, -45, 18.5, -66);
      c.stroke();
    }
  } else if (h.kind === "duulga") {
    // Дуулга: төмөр орой, жадан үзүүр, улаан залаа, чихээ халхалсан хуягт дэвсгэр
    c.fillStyle = look.dark;
    dot(c, -18.5, -58, 6, 12, 0.1);
    dot(c, 18.5, -58, 6, 12, -0.1);
    c.fillStyle = "rgba(255,255,255,.2)";
    for (const side of [-1, 1]) for (const dy of [-64, -58, -52]) dot(c, side * 18.5, dy, 3.4, 1);
    shape(c, "M-20 -68 C-20 -90 -7 -92 0 -99 C7 -92 20 -90 20 -68 Q0 -75 -20 -68 Z", h.color);
    c.fillStyle = "rgba(255,255,255,.35)";
    dot(c, -8, -80, 3.4, 7, 0.4);
    shape(c, "M-21 -66 Q0 -74 21 -66 L20.5 -71 Q0 -79 -20.5 -71 Z", h.trim ?? "#ffcf4a");
    line(c, h.trim ?? "#ffcf4a", 2, [0, -98], [0, -108]);
    shape(c, "M0 -108 Q-9 -106 -8 -94 Q-3 -99 0 -99 Q3 -99 8 -94 Q9 -106 0 -108 Z", "#d8262e");
  } else if (h.kind === "cap") {
    shape(c, "M-19 -70 C-19 -93 19 -93 19 -70 Q0 -76 -19 -70 Z", h.color);
    const side = p.turn < 0 ? -1 : 1;
    c.fillStyle = h.trim ?? look.dark;
    if (p.turn) dot(c, side * 19, -70.5, 10, 3.2, side * 0.12);
    else dot(c, 0, -70, 15, 4);
    dot(c, 0, -87.5, 2.2, 1.6);
  } else if (h.kind === "beret") {
    c.fillStyle = h.color;
    dot(c, 4, -80, 20, 10.5, 0.12);
    shape(c, "M-19 -68 Q-19 -80 0 -80 Q19 -80 19 -68 Q0 -75 -19 -68 Z", h.color);
    c.fillStyle = h.trim ?? "#ffd34d";
    star(c, -9, -76, 3);
  } else {
    // Алчуур
    shape(c, "M-19.5 -52 C-25 -92 25 -92 19.5 -52 Q17 -46 12 -44.5 Q18 -56 15 -68 Q0 -77 -15 -68 Q-18 -56 -12 -44.5 Q-17 -46 -19.5 -52 Z", h.color);
    c.fillStyle = h.trim ?? "#fff";
    for (const [dx, dy] of [[-12, -78], [0, -82], [12, -78], [-19, -64], [19, -64]]) dot(c, dx, dy, 1.7);
    c.fillStyle = h.color;
    dot(c, -4, -43.5, 4.6, 2.8, 0.5);
    dot(c, 4, -43.5, 4.6, 2.8, -0.5);
  }
  c.restore();
}

/** Хүзүү, толгой, үс, малгай */
export function head(c: Ctx, look: Look, p: Stance, mood: Mood) {
  if (look.fur) {
    c.fillStyle = look.fur;
    dot(c, 0, -47.5, 13, 5);
  } else if (look.wear !== "wrestler") {
    c.fillStyle = look.trim;
    dot(c, 0, -48, 11, 3.8);
  }
  if (!p.back) face(c, look, p.turn, mood);
  hairFront(c, look, p);
  hat(c, look, p);
}

function bag(c: Ctx, look: Look, p: Stance) {
  if (!look.bag) return;
  const x = p.back ? 0 : -p.turn * 15;
  c.fillStyle = look.bag;
  c.beginPath();
  c.roundRect(x - 13, -50, 26, 27, 7);
  c.fill();
  c.fillStyle = "rgba(255,255,255,.35)";
  c.beginPath();
  c.roundRect(x - 8.5, -37, 17, 10, 3);
  c.fill();
}

export type Pose = Partial<Stance> & {
  /** Гар бүрийн өнцөг [зүүн, баруун] (зураг дээрх): 0 — доош, π/2 — хажуу тийш, π — дээш. Өгөхгүй бол алхаагаа дагана */
  arms?: readonly [number | null, number | null];
  /** Гартаа барьсан зүйлийг зурна; (x, y) — гар */
  hold?: readonly [((x: number, y: number) => void) | null, ((x: number, y: number) => void) | null];
  jump?: number;
  lean?: number;
  smile?: boolean;
  blink?: boolean;
  /**
   * ride — морин дээр (баруун тийш харсан): хормойн доор наад хөл нь; seated — ширээ, сандлын ард: хөл харагдахгүй; bench —
   * сандал дээр (суудал нь газраас BENCH нэгж өндөр)
   */
  body?: "ride" | "seated" | "bench";
  /** Алгаа хавсран залбирна */
  pray?: boolean;
};

export const BENCH = 13;

/** Морин дээрх наад хөл: дөрөөнд */
function stirrup(c: Ctx, look: Look) {
  const deel = look.wear === "deel";
  line(c, deel ? look.main : (look.legs ?? look.dark), 12, [2, -17], [10, -7]);
  line(c, deel ? (look.shoe ?? "#4b2e22") : (look.legs ?? look.dark), 9.5, [10, -6], [6.5, 9]);
  c.fillStyle = look.shoe ?? "#4b2e22";
  dot(c, 9, 13, 8.4, 4.6, 0.08);
  line(c, "#d9a441", 1.6, [1.5, 17.6], [15.5, 18.2]);
}

/** Сандал дээр суусан бие: өвдөг дээрх хормой (өмд), гутал нь газарт. Бие нь BENCH нэгж доошилсон тул газар нь y = −BENCH */
function bench(c: Ctx, look: Look, p: Stance) {
  const deel = look.wear === "deel";
  c.save();
  c.beginPath();
  c.rect(-40, -60, 80, 38);
  c.clip();
  torso(c, look, p);
  c.restore();
  const cloth = deel ? look.main : (look.legs ?? look.dark);
  for (const side of [-1, 1]) {
    const x = side * 8.6 + p.turn * 2;
    c.fillStyle = deel ? (look.shoe ?? "#4b2e22") : look.skirt ? look.skin : cloth;
    c.beginPath();
    c.roundRect(x - 5.2, -25, 10.4, 24.5 - BENCH, 4);
    c.fill();
    c.fillStyle = look.shoe ?? "#4b2e22";
    dot(c, x + p.turn * 2.4, -BENCH - 2.6, 7.2, 4);
  }
  c.fillStyle = cloth;
  shape(c, "M-17 -31 Q-24.5 -27 -23.5 -19.5 Q0 -12.5 23.5 -19.5 Q24.5 -27 17 -31 Z");
  c.fillStyle = "rgba(0,0,0,.1)";
  shape(c, "M-17 -31 Q0 -24.5 17 -31 L18.4 -30 Q0 -21.5 -18.4 -30 Z");
  if (deel) line(c, look.fur ?? look.trim, look.fur ? 4 : 2, [-22.6, -20.2], [-12, -17.4], [0, -16.5], [12, -17.4], [22.6, -20.2]);
}

/** Цээжиндээ хавсарсан гар */
function palms(c: Ctx, look: Look, p: Stance) {
  const m = p.turn * 7;
  for (const side of [-1, 1]) {
    line(c, look.dark, 10, [side * 13 - p.turn * 2, -43], [side * 15 - p.turn, -33.5]);
    line(c, look.dark, 8.6, [side * 15 - p.turn, -33.5], [side * 5.6 + m, -34]);
  }
  c.fillStyle = look.fur ?? look.trim;
  for (const side of [-1, 1]) dot(c, side * 4.4 + m, -35, 2.3, 4.4, side * 0.5);
  c.fillStyle = look.hand;
  dot(c, m, -40.6, 4.2, 6.6);
  line(c, "rgba(150,80,50,.4)", 0.9, [m, -45.6], [m, -36]);
}

/** Нэг хүн. c — хөл нь (0, 0), өндөр нь 100 байхаар аль хэдийн хувиргасан */
export function drawPerson(c: Ctx, look: Look, pose: Pose = {}) {
  const p: Stance = { back: false, turn: 0, stride: 0, pace: 0, sit: 0, ...pose };
  const { arms, hold, jump = 0, lean = 0 } = pose;
  const swing = Math.sin(p.stride) * 0.55 * p.pace;
  c.save();
  c.translate(0, -jump + (pose.body === "bench" ? BENCH : p.sit * 13) - Math.abs(Math.sin(p.stride)) * 2.6 * p.pace);
  if (!p.back) bag(c, look, p);
  if (p.sit < 0.5 && !pose.body) legs(c, look, p);
  c.rotate(lean);
  hairBehind(c, look, p);
  const sides = ([-1, 1] as const).map((side, i) => {
    const angle = arms?.[i] ?? 0.42 + p.sit * 0.35 + swing * side;
    return () => {
      const [hx, hy] = arm(c, look, side * 13.5 - p.turn * 2, -44, side * angle);
      hold?.[i]?.(hx, hy);
    };
  });
  // Дээш өргөсөн гар толгойн ард
  const high = [0, 1].filter((i) => !pose.pray && (arms?.[i] ?? 0) > 1.7 && !p.back);
  high.forEach((i) => sides[i]());
  if (pose.body === "bench") bench(c, look, p);
  else torso(c, look, p);
  if (pose.body === "ride") stirrup(c, look);
  if (!pose.pray) [0, 1].filter((i) => !high.includes(i)).forEach((i) => sides[i]());
  else if (!look.beard) palms(c, look, p);
  if (p.sit >= 0.5) {
    c.save();
    c.translate(0, -p.sit * 13);
    legs(c, look, p);
    c.restore();
  }
  head(c, look, p, { smile: pose.smile ?? false, hurt: false, blink: pose.blink ?? false, clench: false });
  // Сахалтай хүний хавсарсан гар сахлынхаа урд
  if (pose.pray && look.beard) palms(c, look, p);
  if (p.back) bag(c, look, p);
  c.restore();
}
