import { blob, bone, clamp, curve, dot, line, loop, mix, star, TAU, tone, type Ctx, type Pt } from "@/components/festive/scene/pen";
import { edge, flat, from, go, spot, type Body, type P3, type Ring } from "@/components/festive/scene/skeleton";
import type { Look } from "@/components/festive/scene/people";

// Толгой: гавлын ясны хэлбэрээр (урд, хажуу, ар талаасаа өөр) — нүүр, үс, малгайг гадаргуу дээр нь тавьдаг тул толгойгоо
// эргүүлэхэд хамар, чих, үсний зах нь байрандаа зөв харагдана. h — эрүү 0, зулай 1; az — 0 урд, ±π/2 чих, π дагз.

export type Hat = {
  /** dome, peak, knit — үстэй өвлийн малгай; toorts — зуны хээтэй малгай; helmet — хуягт малгай; duulga — дуулга; cap — саравчтай */
  kind: "dome" | "peak" | "knit" | "toorts" | "helmet" | "duulga" | "officer" | "cap" | "beret" | "scarf";
  color: string;
  trim?: string;
};
export type Hair = { kind: "short" | "long" | "braids" | "bun" | "bows"; color: string };
export type Mood = { smile?: boolean; blink?: boolean; shout?: boolean };

const INK = "#2b1a18";
const FURRY: Hat["kind"][] = ["dome", "peak", "knit"];

// [h, хагас өргөн, урд, ар] — толгойн өндрийн хэсгээр
const SKULL = [
  [0, 0.11, 0.34, -0.12], [0.05, 0.19, 0.385, -0.03], [0.17, 0.27, 0.395, 0.06], [0.32, 0.325, 0.385, 0.24], [0.47, 0.352, 0.372, 0.42],
  [0.62, 0.362, 0.388, 0.475], [0.76, 0.338, 0.358, 0.46], [0.88, 0.265, 0.268, 0.38], [0.96, 0.16, 0.14, 0.25], [1, 0.03, 0.02, 0.07],
] as const;

export type Head = {
  size: number;
  yaw: number;
  at: (h: number) => Ring;
  /** Гадаргуугийн цэг зураг дээр; out — гадагш (толгойн өндрийн хэсгээр) */
  p: (az: number, h: number, out?: number) => Pt;
  /** Тэр цэг үзэгч рүү хэдий харсан: 1 — шууд, < 0 — харагдахгүй */
  facing: (az: number) => number;
};

export function headOf({ skull, build }: Body): Head {
  const { o, size, yaw } = skull;
  const at = (h: number): Ring => {
    let i = 1;
    while (i < SKULL.length - 1 && SKULL[i][0] < h) i++;
    const [lo, hi] = [SKULL[i - 1], SKULL[i]];
    const k = clamp((h - lo[0]) / (hi[0] - lo[0]));
    // Хүүхэд дугуй хацартай, эмэгтэй хүн нарийн эрүүтэй
    const jaw = h < 0.45 ? 1 + build.young * 0.07 - build.fair * (1 - build.young) * 0.07 * (1 - h) : 1;
    return { ...skull, c: go(o, skull.u, h * size), a: mix(lo[1], hi[1], k) * size * jaw, bf: mix(lo[2], hi[2], k) * size, bb: mix(lo[3], hi[3], k) * size };
  };
  return { size, yaw, at, p: (az, h, out = 0) => flat(spot(at(h), az, out * size)), facing: (az) => Math.cos(az + yaw) };
}

const wrap = (az: number) => loop(az + Math.PI, TAU) - Math.PI;
/** Харагдах захууд: баруун, зүүн */
const rims = (hd: Head) => [Math.PI / 2 - hd.yaw, -Math.PI / 2 - hd.yaw] as const;
/** Градусаар өгсөн цэгүүдээр гөлгөр шугам: [|az|, h] */
const outline = (rows: readonly (readonly [number, number])[]) => (az: number) => {
  const d = (Math.abs(wrap(az)) * 180) / Math.PI;
  let i = 1;
  while (i < rows.length - 1 && rows[i][0] < d) i++;
  const k = clamp((d - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
  return mix(rows[i - 1][1], rows[i][1], k * k * (3 - 2 * k));
};

/** Гадаргуу дээрх шугам (харагдах хэсэг нь), баруунаас зүүн тийш */
function around(hd: Head, h: (az: number) => number, out: number, n = 12): Pt[] {
  const [r, l] = rims(hd);
  return Array.from({ length: n + 1 }, (_, i) => {
    const az = mix(r, l, i / n);
    return hd.p(az, h(az), out);
  });
}
/** Шугамаас дээшхийг хучсан бүрхүүл: үс, малгай. tall — зулайгаас дээш хэдий овойх */
function shell(c: Ctx, hd: Head, low: (az: number) => number, out: number, tall = out) {
  const [r, l] = rims(hd);
  const rim = (side: 1 | -1, start: number) =>
    [0, 0.22, 0.42, 0.6, 0.76, 0.9, 1].map((k) => {
      const h = mix(start, 1, k);
      const ring = hd.at(h);
      return edge({ ...ring, c: go(ring.c, ring.u, Math.max(0, (h - 0.5) * 2) * tall * hd.size) }, side, out * hd.size * (1 - k * 0.35));
    });
  c.beginPath();
  curve(c, [...rim(-1, low(l)), ...rim(1, low(r)).reverse()]);
  curve(c, around(hd, low, out), false);
  c.closePath();
}
/** Толгойн өргөнөөр зүүнээс баруун тийш сүүдэрлэх өнгө */
function shade(c: Ctx, hd: Head, color: string, light = 0.14, dark = -0.24) {
  const [x] = hd.p(0, 0.5);
  const g = c.createLinearGradient(x - hd.size * 0.42, 0, x + hd.size * 0.42, 0);
  g.addColorStop(0, tone(color, light));
  g.addColorStop(0.42, color);
  g.addColorStop(1, tone(color, dark));
  return g;
}

// ---------- Нүүр ----------

function skin(c: Ctx, hd: Head, color: string) {
  const side = (s: 1 | -1) => [0, 0.05, 0.12, 0.22, 0.34, 0.47, 0.62, 0.78, 0.9].map((h) => edge(hd.at(h), s));
  c.beginPath();
  curve(c, [...side(-1).reverse(), ...side(1)]);
  c.closePath();
  c.fillStyle = shade(c, hd, color, 0.08, -0.15);
  c.fill();
}

function face(c: Ctx, hd: Head, look: Look, b: Body, mood: Mood) {
  const { size } = hd;
  const { young, fair } = b.build;
  const [px, py] = hd.p(0, 0.42);
  const deep = tone(look.skin, -0.3);
  const eye = 0.475 - young * 0.035;
  const near = (az: number) => Math.max(0, hd.facing(az));
  // Хацрын туяа
  if (young || fair) {
    c.fillStyle = "rgba(232,92,82,.2)";
    for (const s of [-1, 1]) if (near(s * 0.72) > 0.2) dot(c, ...hd.p(s * 0.72, 0.3), size * 0.085 * near(s * 0.72), size * 0.06);
  }
  // Хамар: дух руугаа налсан, хажуугаасаа цухуйна
  const tip = hd.p(0, 0.35, 0.092 - young * 0.025 - fair * 0.012);
  const lit = hd.yaw > 0.12 ? 1 : -1;
  c.fillStyle = shade(c, hd, look.skin, 0.1, -0.12);
  c.beginPath();
  c.moveTo(...hd.p(0, 0.53));
  c.quadraticCurveTo(...hd.p(0, 0.44, 0.035), ...tip);
  c.quadraticCurveTo(...hd.p(0, 0.3, 0.08), ...hd.p(0, 0.292, 0.012));
  c.lineTo(...hd.p(lit * -0.2, 0.31));
  c.closePath();
  c.fill();
  c.strokeStyle = deep;
  c.lineCap = "round";
  c.lineWidth = size * 0.032;
  c.beginPath();
  if (Math.abs(hd.yaw) > 0.12) {
    c.moveTo(...hd.p(0, 0.49, 0.006));
    c.quadraticCurveTo(...hd.p(0, 0.42, 0.045), ...tip);
    c.quadraticCurveTo(...hd.p(0, 0.3, 0.085), ...hd.p(lit * -0.16, 0.302, 0.01));
  } else {
    c.moveTo(...hd.p(-0.17, 0.318, 0.01));
    c.quadraticCurveTo(...hd.p(0, 0.292, 0.03), ...hd.p(0.17, 0.318, 0.01));
  }
  c.stroke();
  // Нүд, хөмсөг
  for (const s of [-1, 1]) {
    const seen = near(s * 0.45);
    if (seen < 0.1) continue;
    const wide = size * (0.058 + fair * 0.006 + young * 0.014) * (0.45 + 0.55 * seen);
    const [x, y] = hd.p(s * 0.43, eye);
    c.strokeStyle = c.fillStyle = INK;
    c.lineWidth = size * (0.036 + fair * 0.008);
    c.beginPath();
    if (mood.smile) {
      c.ellipse(x, y + size * 0.03, wide, size * 0.055, 0, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
    } else if (mood.blink) {
      c.ellipse(x, y - size * 0.03, wide, size * 0.05, 0, Math.PI * 0.12, Math.PI * 0.88);
      c.stroke();
    } else {
      dot(c, x, y, wide * 0.72, size * (0.043 + fair * 0.005 + young * 0.016));
      c.beginPath();
      c.moveTo(...hd.p(s * 0.24, eye + 0.028));
      c.quadraticCurveTo(...hd.p(s * 0.42, eye + 0.082), ...hd.p(s * 0.66, eye + 0.034));
      c.stroke();
      c.fillStyle = "rgba(255,255,255,.9)";
      dot(c, x - size * 0.014, y - size * 0.02, size * 0.016);
    }
    c.strokeStyle = look.beard ?? (look.hair ? tone(look.hair.color, -0.2) : INK);
    c.lineWidth = size * (0.044 - fair * 0.014 - young * 0.008);
    c.beginPath();
    const up = mood.shout ? 0.03 : 0;
    c.moveTo(...hd.p(s * 0.2, eye + 0.115 + up));
    c.quadraticCurveTo(...hd.p(s * 0.46, eye + 0.165 + up), ...hd.p(s * 0.74, eye + 0.105 + up));
    c.stroke();
  }
  // Ам
  const mouth = 0.185;
  const lips = fair && !young ? "#b8433f" : "#8d4038";
  if (near(0) > 0.05) {
    if (mood.shout) {
      c.fillStyle = "#6d2226";
      dot(c, ...hd.p(0, 0.165), size * 0.07 * (0.4 + 0.6 * near(0)), size * 0.075);
    } else if (mood.smile) {
      c.fillStyle = "#7c2a2c";
      c.beginPath();
      c.moveTo(...hd.p(-0.42, mouth + 0.036));
      c.quadraticCurveTo(...hd.p(0, mouth + 0.012), ...hd.p(0.42, mouth + 0.036));
      c.quadraticCurveTo(...hd.p(0, mouth - 0.11), ...hd.p(-0.42, mouth + 0.036));
      c.fill();
      c.strokeStyle = "#fffaf4";
      c.lineWidth = size * 0.034;
      c.beginPath();
      c.moveTo(...hd.p(-0.3, mouth + 0.022));
      c.quadraticCurveTo(...hd.p(0, mouth - 0.004), ...hd.p(0.3, mouth + 0.022));
      c.stroke();
    } else {
      c.strokeStyle = lips;
      c.lineWidth = size * (0.034 + fair * 0.012);
      c.beginPath();
      c.moveTo(...hd.p(-0.3, mouth + 0.012));
      c.quadraticCurveTo(...hd.p(0, mouth - 0.026), ...hd.p(0.3, mouth + 0.012));
      c.stroke();
    }
  }
  // Насны үрчлээ
  if (b.build.stoop > 0.1) {
    c.strokeStyle = tone(look.skin, -0.18);
    c.lineWidth = size * 0.02;
    c.beginPath();
    for (const s of [-1, 1]) {
      if (near(s * 0.5) < 0.25) continue;
      c.moveTo(...hd.p(s * 0.32, 0.31));
      c.quadraticCurveTo(...hd.p(s * 0.5, 0.26), ...hd.p(s * 0.5, 0.18));
    }
    c.stroke();
  }
  if (look.glasses) {
    c.strokeStyle = "#4a3a34";
    c.lineWidth = size * 0.026;
    c.beginPath();
    for (const s of [-1, 1]) {
      const [x, y] = hd.p(s * 0.43, eye);
      const w = size * 0.115 * (0.35 + 0.65 * near(s * 0.45));
      if (near(s * 0.45) < 0.1) continue;
      c.moveTo(x + w, y);
      c.ellipse(x, y, w, size * 0.1, 0, 0, TAU);
    }
    c.moveTo(...hd.p(-0.16, eye + 0.02));
    c.lineTo(...hd.p(0.16, eye + 0.02));
    const s = hd.yaw > 0 ? -1 : 1;
    c.moveTo(...hd.p(s * 0.75, eye + 0.02));
    c.lineTo(...hd.p(s * 1.45, eye + 0.03));
    c.stroke();
  }
  return [px, py];
}

function ears(c: Ctx, hd: Head, look: Look, front: boolean) {
  for (const s of [-1, 1]) {
    const f = hd.facing(s * 1.62);
    if (front !== f > 0.25 || f < -0.45) continue;
    const [x, y] = hd.p(s * 1.62, 0.44, 0.012);
    c.fillStyle = tone(look.skin, front ? -0.06 : -0.12);
    dot(c, x, y, hd.size * (0.045 + Math.max(0, f) * 0.035), hd.size * 0.1);
    if (!front) continue;
    c.fillStyle = tone(look.skin, -0.26);
    dot(c, x, y, hd.size * 0.03, hd.size * 0.055);
  }
}

function beard(c: Ctx, hd: Head, look: Look, long: boolean) {
  const { size } = hd;
  if (hd.facing(0) < -0.2) return;
  c.fillStyle = look.beard!;
  if (long) {
    // Өвлийн өвгөний өтгөн урт сахал
    const [x0, y0] = hd.p(0, 0.05, 0.02);
    blob(c, [hd.p(-1.25, 0.42, 0.02), hd.p(-0.5, 0.245, 0.03), hd.p(0, 0.27, 0.05), hd.p(0.5, 0.245, 0.03), hd.p(1.25, 0.42, 0.02), [x0 + size * 0.4, y0 + size * 0.12], [x0 + size * 0.2, y0 + size * 0.62], [x0, y0 + size * 0.86], [x0 - size * 0.2, y0 + size * 0.62], [x0 - size * 0.4, y0 + size * 0.12]]);
    c.fill();
    c.strokeStyle = "rgba(120,140,180,.35)";
    c.lineWidth = size * 0.022;
    c.beginPath();
    for (const k of [-0.2, 0, 0.2]) {
      c.moveTo(x0 + k * size, y0 + size * 0.05);
      c.quadraticCurveTo(x0 + k * size * 1.2, y0 + size * 0.35, x0 + k * size * 0.5, y0 + size * 0.68);
    }
    c.stroke();
  } else {
    // Ахмад хүний шингэн сахал
    blob(c, [hd.p(-0.34, 0.1, 0.012), hd.p(0, 0.125, 0.012), hd.p(0.34, 0.1, 0.012), hd.p(0.2, -0.05, 0.03), hd.p(0, -0.22, 0.03), hd.p(-0.2, -0.05, 0.03)]);
    c.fill();
  }
  // Уруулын дээрх сахал
  c.beginPath();
  c.moveTo(...hd.p(0, 0.268, 0.03));
  c.quadraticCurveTo(...hd.p(-0.4, 0.27, 0.04), ...hd.p(-0.62, long ? 0.17 : 0.15, 0.02));
  c.quadraticCurveTo(...hd.p(-0.3, 0.2, 0.03), ...hd.p(0, 0.225, 0.03));
  c.quadraticCurveTo(...hd.p(0.3, 0.2, 0.03), ...hd.p(0.62, long ? 0.17 : 0.15, 0.02));
  c.quadraticCurveTo(...hd.p(0.4, 0.27, 0.04), ...hd.p(0, 0.268, 0.03));
  c.fill();
}

// ---------- Үс ----------

const SHORT = outline([[0, 0.84], [32, 0.83], [52, 0.75], [66, 0.6], [73, 0.47], [84, 0.57], [100, 0.5], [116, 0.32], [142, 0.18], [180, 0.14]]);
const PARTED = outline([[0, 0.89], [22, 0.82], [46, 0.68], [66, 0.5], [84, 0.36], [110, 0.28], [140, 0.14], [180, 0.08]]);
const BANGS = outline([[0, 0.66], [30, 0.65], [52, 0.62], [66, 0.44], [84, 0.4], [104, 0.34], [140, 0.16], [180, 0.1]]);

/** Нуруугаар унжсан үс — толгой, хүзүүний ард (ар талаас харахад урд) */
export function hairFall(c: Ctx, hd: Head, look: Look) {
  if (look.hair?.kind !== "long") return;
  const { size } = hd;
  const row = (h: number, out: number, k: number): [Pt, Pt] => {
    const ring = { ...hd.at(clamp(h, 0.5, 0.8)), c: go(hd.at(0.5).c, hd.at(0.5).u, (h - 0.5) * size) };
    const xs = [-1.62, -2.4, Math.PI, 2.4, 1.62].map((az) => flat(spot(ring, az, out * size)));
    xs.sort((p, q) => p[0] - q[0]);
    return [[mix(xs[0][0], xs[2][0], k), xs[0][1]], [mix(xs[4][0], xs[2][0], k), xs[4][1]]];
  };
  const rows = [row(0.8, 0.05, 0), row(0.45, 0.06, 0), row(0.05, 0.05, 0), row(-0.3, 0.03, 0.02), row(-0.62, 0.02, 0.24)];
  blob(c, [...rows.map((r) => r[0]), ...rows.map((r) => r[1]).reverse()]);
  c.fillStyle = shade(c, hd, look.hair.color, 0.1, -0.2);
  c.fill();
}

/** Гэзэг: чихний араас цээж рүү унжина; far — цаад талынх нь (биеийн ард) */
export function braids(c: Ctx, hd: Head, look: Look, far: boolean) {
  const { hair } = look;
  if (hair?.kind !== "braids") return;
  const { size } = hd;
  for (const s of [-1, 1]) {
    if (hd.facing(s * 1.75) < -0.45 !== far) continue;
    const top = hd.p(s * 1.7, 0.22, 0.02);
    const end: Pt = [top[0] + s * Math.cos(hd.yaw) * size * 0.1 + Math.sin(hd.yaw) * size * 0.1, top[1] + size * 1.5];
    c.fillStyle = hair.color;
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      dot(c, mix(top[0], end[0], k) + Math.sin(k * 3) * s * size * 0.04, mix(top[1], end[1], k), size * mix(0.115, 0.075, k), size * 0.13, (i % 2 ? 1 : -1) * 0.5);
    }
    c.fillStyle = look.trim.startsWith("#") ? look.trim : "#ffd166";
    dot(c, end[0], end[1] + size * 0.06, size * 0.1, size * 0.07);
    c.fillStyle = hair.color;
    dot(c, end[0], end[1] + size * 0.19, size * 0.06, size * 0.1);
  }
}

function hair(c: Ctx, hd: Head, look: Look, b: Body) {
  const h = look.hair;
  const covered = look.hat !== undefined;
  if (!h) {
    if (covered) return;
    // Хуссан толгой (лам): зулай нь дугуй, үсний ором нь бүдэг
    shell(c, hd, SHORT, 0.004, 0.035);
    c.fillStyle = shade(c, hd, tone(look.skin, -0.06), 0.1, -0.16);
    c.fill();
    return;
  }
  const { size } = hd;
  if (h.kind === "bun" && !covered) {
    c.fillStyle = shade(c, hd, h.color);
    dot(c, ...hd.p(Math.PI, 0.88, 0.02), size * 0.2, size * 0.19);
  }
  shell(c, hd, h.kind === "short" ? SHORT : b.build.young && h.kind !== "bun" ? BANGS : PARTED, h.kind === "short" ? 0.03 : 0.045, h.kind === "short" ? 0.05 : 0.06);
  c.fillStyle = shade(c, hd, h.color, 0.16, -0.12);
  c.fill();
  if (h.kind === "bows" && !covered)
    for (const s of [-1, 1]) {
      const f = hd.facing(s * 1.75);
      if (f < -0.6) continue;
      const [x, y] = hd.p(s * 1.7, 0.82, 0.05);
      // Хоёр сүүл, том цагаан бантик
      c.fillStyle = h.color;
      dot(c, x + s * size * 0.08, y + size * 0.42, size * 0.11, size * 0.34, -s * 0.18);
      for (const [dx, dy, rx, ry, turn, color] of [[-0.17, -0.05, 0.2, 0.15, 0.5, "#ffffff"], [0.17, -0.05, 0.2, 0.15, -0.5, "#ffffff"], [-0.1, 0.12, 0.1, 0.16, 0.5, "#e8eefb"], [0.1, 0.12, 0.1, 0.16, -0.5, "#e8eefb"], [0, 0, 0.075, 0.075, 0, "#cbd7f0"]] as const) {
        c.fillStyle = color;
        dot(c, x + dx * size, y + dy * size, rx * size, ry * size, turn);
      }
    }
}

// ---------- Малгай ----------

/** Малгайг тойрсон зурвас: доод, дээд шугам */
function band(c: Ctx, hd: Head, low: (az: number) => number, high: (az: number) => number, outLow: number, outHigh: number) {
  c.beginPath();
  curve(c, around(hd, high, outHigh));
  curve(c, around(hd, low, outLow).reverse(), false);
  c.closePath();
}

/** Үстэй зах: зөөлөн ирмэгтэй */
export function fluff(c: Ctx, points: readonly Pt[], width: number, fur: string, dark: string) {
  c.lineCap = c.lineJoin = "round";
  for (const [color, w, dx, dy] of [[dark, width, 0, 0], [fur, width * 0.82, -width * 0.05, -width * 0.09]] as const) {
    c.save();
    c.translate(dx, dy);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    curve(c, points);
    c.stroke();
    c.restore();
  }
  // Үсний ширхэг
  c.strokeStyle = tone(fur, -0.12);
  c.lineWidth = width * 0.5;
  c.lineCap = "butt";
  c.setLineDash([width * 0.07, width * 0.27]);
  c.globalAlpha = 0.55;
  c.beginPath();
  curve(c, points);
  c.stroke();
  c.globalAlpha = 1;
  c.setLineDash([]);
}

function furHat(c: Ctx, hd: Head, look: Look, hat: Hat) {
  const { size } = hd;
  const [fur, dark] = [look.fur ?? "#fffaf2", look.furDark ?? "#d9cbb9"];
  const rim = outline([[0, 0.78], [55, 0.76], [95, 0.7], [180, 0.52]]);
  const flap = (s: number) => {
    const f = hd.facing(s * 1.72);
    if (f < -0.5) return;
    const [x, y] = hd.p(s * 1.72, 0.36, 0.07);
    c.fillStyle = dark;
    dot(c, x, y, size * (0.12 + Math.max(0, f) * 0.12), size * 0.34);
    c.fillStyle = fur;
    dot(c, x - size * 0.02, y - size * 0.03, size * (0.095 + Math.max(0, f) * 0.11), size * 0.3);
  };
  for (const s of [-1, 1]) flap(s);
  // Дагз халхалсан хэсэг
  if (hd.facing(Math.PI) > -0.2) {
    c.fillStyle = dark;
    const [x, y] = hd.p(Math.PI, 0.34, 0.03);
    dot(c, x, y, size * (0.2 + 0.2 * Math.max(0, hd.facing(Math.PI))), size * 0.36);
  }
  shell(c, hd, rim, 0.05);
  c.fillStyle = shade(c, hd, hat.color, 0.1, -0.3);
  c.fill();
  // Орой
  const tip = go(hd.at(0.5).c, hd.at(0.5).u, size * (hat.kind === "peak" ? 0.92 : 0.76));
  const [l, r] = [edge(hd.at(0.8), -1, size * 0.045), edge(hd.at(0.8), 1, size * 0.045)];
  const [tx, ty] = flat(tip);
  c.beginPath();
  c.moveTo(...l);
  if (hat.kind === "peak") {
    c.quadraticCurveTo(mix(l[0], tx, 0.35), mix(l[1], ty, 0.72), tx, ty);
    c.quadraticCurveTo(mix(r[0], tx, 0.35), mix(r[1], ty, 0.72), ...r);
  } else c.bezierCurveTo(mix(l[0], tx, 0.04), ty - size * 0.02, mix(r[0], tx, 0.04), ty - size * 0.02, ...r);
  c.closePath();
  c.fillStyle = shade(c, hd, hat.color, 0.18, -0.26);
  c.fill();
  c.strokeStyle = hat.trim ?? look.trim;
  c.lineWidth = size * 0.035;
  c.beginPath();
  c.moveTo(tx, ty);
  c.quadraticCurveTo(...hd.p(0, 1, 0.2), ...hd.p(0, 0.86, 0.06));
  c.stroke();
  fluff(c, around(hd, (az) => rim(az) + 0.02, 0.085, 8), size * 0.27, fur, dark);
  if (hat.kind === "knit") {
    c.fillStyle = "#fff4e2";
    dot(c, tx, ty - size * 0.04, size * 0.14);
  } else knot(c, tx, ty, size);
}

/** Улаан сампин (залаа) */
function knot(c: Ctx, x: number, y: number, size: number) {
  c.fillStyle = "#ffcf4a";
  dot(c, x, y, size * 0.075, size * 0.055);
  c.fillStyle = "#e0262e";
  dot(c, x, y - size * 0.075, size * 0.062);
}

function hats(c: Ctx, hd: Head, look: Look, hat: Hat) {
  const { size } = hd;
  if (FURRY.includes(hat.kind)) return furHat(c, hd, look, hat);
  const front = hd.facing(0);
  if (hat.kind === "toorts") {
    // Зуны малгай: шовгор торгон орой, дээш эргэсэн хар хилэн хүрээ
    const base = hd.at(0.86);
    const tip = flat(go(base.c, base.u, size * 0.62));
    const [l, r] = [edge(base, -1, size * 0.1), edge(base, 1, size * 0.1)];
    c.beginPath();
    c.moveTo(...l);
    c.quadraticCurveTo(mix(l[0], tip[0], 0.55), mix(l[1], tip[1], 0.42), ...tip);
    c.quadraticCurveTo(mix(r[0], tip[0], 0.55), mix(r[1], tip[1], 0.42), ...r);
    c.closePath();
    c.fillStyle = shade(c, hd, hat.color, 0.18, -0.26);
    c.fill();
    c.strokeStyle = hat.trim ?? "#ffd166";
    c.lineWidth = size * 0.03;
    c.beginPath();
    for (const az of [-0.9, 0.05, 0.95]) {
      if (hd.facing(az) < 0) continue;
      c.moveTo(...tip);
      c.quadraticCurveTo(...hd.p(az, 1, 0.06), ...hd.p(az, 0.9, 0.1));
    }
    c.stroke();
    const low = (az: number) => 0.735 - Math.abs(Math.sin(az)) * 0.03;
    const high = (az: number) => 0.97 + Math.cos(az * 2) * -0.035;
    band(c, hd, low, high, 0.035, 0.2);
    c.fillStyle = shade(c, hd, "#3b2c40", 0.16, -0.3);
    c.fill();
    c.strokeStyle = hat.trim ?? "#ffd166";
    c.lineWidth = size * 0.028;
    c.beginPath();
    curve(c, around(hd, high, 0.2, 8));
    c.stroke();
    return knot(c, tip[0], tip[1], size);
  }
  if (hat.kind === "helmet") {
    const low = outline([[0, 0.72], [50, 0.7], [80, 0.6], [110, 0.46], [180, 0.4]]);
    shell(c, hd, low, 0.115, 0.15);
    c.fillStyle = shade(c, hd, hat.color, 0.16, -0.3);
    c.fill();
    if (look.camo) camo(c, look.camo, size / 13.4);
    c.strokeStyle = tone(hat.color, -0.4);
    c.lineWidth = size * 0.045;
    c.beginPath();
    curve(c, around(hd, low, 0.115));
    c.stroke();
    // Оосор
    c.strokeStyle = "rgba(45,40,28,.8)";
    c.lineWidth = size * 0.035;
    for (const s of [-1, 1]) {
      if (hd.facing(s * 1.2) < 0) continue;
      c.beginPath();
      c.moveTo(...hd.p(s * 1.25, 0.6, 0.02));
      c.quadraticCurveTo(...hd.p(s * 1.05, 0.2, 0.02), ...hd.p(0, 0.012, 0.012));
      c.stroke();
    }
    return;
  }
  if (hat.kind === "duulga") {
    // Дуулга: хуягт дэвсгэр хүзүү чихийг хаана, төмөр орой, жадан үзүүр, улаан залаа
    const hem = outline([[0, 0.72], [48, 0.66], [62, 0.18], [100, -0.02], [180, -0.08]]);
    const low = outline([[0, 0.74], [70, 0.7], [180, 0.6]]);
    band(c, hd, hem, low, 0.09, 0.07);
    c.fillStyle = shade(c, hd, look.dark, 0.16, -0.3);
    c.fill();
    c.strokeStyle = "rgba(255,240,200,.35)";
    c.lineWidth = size * 0.03;
    c.setLineDash([size * 0.08, size * 0.05]);
    for (const k of [0.3, 0.6]) {
      c.beginPath();
      curve(c, around(hd, (az) => mix(low(az), hem(az), k), 0.085));
      c.stroke();
    }
    c.setLineDash([]);
    const base = hd.at(0.7);
    const top = flat(go(base.c, base.u, size * 0.66));
    const [l, r] = [edge(base, -1, size * 0.09), edge(base, 1, size * 0.09)];
    c.beginPath();
    c.moveTo(...l);
    c.bezierCurveTo(l[0], mix(l[1], top[1], 0.5), mix(l[0], top[0], 0.6), mix(l[1], top[1], 0.75), ...top);
    c.bezierCurveTo(mix(r[0], top[0], 0.6), mix(r[1], top[1], 0.75), r[0], mix(r[1], top[1], 0.5), ...r);
    curve(c, around(hd, low, 0.09, 8), false);
    c.closePath();
    c.fillStyle = shade(c, hd, hat.color, 0.4, -0.36);
    c.fill();
    c.strokeStyle = hat.trim ?? "#ffcf4a";
    c.lineWidth = size * 0.1;
    c.lineCap = "butt";
    c.beginPath();
    curve(c, around(hd, (az) => low(az) + 0.03, 0.09, 8));
    c.stroke();
    line(c, hat.trim ?? "#ffcf4a", size * 0.07, top, [top[0], top[1] - size * 0.34]);
    c.fillStyle = "#cf222b";
    blob(c, [[top[0], top[1] - size * 0.3], [top[0] + size * 0.2, top[1] - size * 0.12], [top[0] + size * 0.17, top[1] + size * 0.16], [top[0], top[1] + size * 0.02], [top[0] - size * 0.17, top[1] + size * 0.16], [top[0] - size * 0.2, top[1] - size * 0.12]]);
    c.fill();
    return;
  }
  if (hat.kind === "officer") {
    // Офицерын саравчтай малгай: өргөн хавтгай орой, хар саравч, соёмбот тэмдэг
    const ring = hd.at(0.72);
    const up = (k: number) => go(ring.c, ring.u, size * k);
    const wide = { ...ring, a: size * 0.52, bf: size * 0.56, bb: size * 0.5 };
    const level = (k: number, az: number) => flat(spot({ ...wide, c: from(up(k), ring, 0, Math.cos(az) * size * 0.05, 0) }, az));
    const [r, l] = rims(hd);
    c.beginPath();
    c.moveTo(...edge({ ...ring, c: up(0.1) }, 1, size * 0.05));
    c.quadraticCurveTo(...edge({ ...wide, c: up(0.14) }, 1), ...level(0.27, r));
    curve(c, Array.from({ length: 7 }, (_, i) => level(0.27, mix(r, r + Math.PI, i / 6))), false);
    c.quadraticCurveTo(...edge({ ...wide, c: up(0.14) }, -1), ...edge({ ...ring, c: up(0.1) }, -1, size * 0.05));
    c.closePath();
    c.fillStyle = shade(c, hd, hat.color, 0.16, -0.28);
    c.fill();
    c.beginPath();
    curve(c, Array.from({ length: 9 }, (_, i) => level(0.27, mix(l, r, i / 8))));
    curve(c, Array.from({ length: 9 }, (_, i) => level(0.27, mix(r, r + Math.PI, i / 8))), false);
    c.fillStyle = tone(hat.color, 0.1);
    c.fill();
    band(c, hd, () => 0.71, () => 0.84, 0.045, 0.055);
    c.fillStyle = shade(c, hd, look.trim, 0.2, -0.3);
    c.fill();
    if (front > -0.3) visor(c, hd, hat.trim ?? "#15110f", 0.72, 0.17);
    if (front > 0) {
      c.fillStyle = "#ffd34d";
      star(c, ...hd.p(0, 0.95, 0.12), size * 0.09);
    }
    return;
  }
  if (hat.kind === "cap") {
    const low = outline([[0, 0.76], [80, 0.7], [180, 0.56]]);
    shell(c, hd, low, 0.045, 0.08);
    c.fillStyle = shade(c, hd, hat.color);
    c.fill();
    if (front > -0.35) visor(c, hd, hat.trim ?? look.dark, 0.75, 0.3);
    return;
  }
  if (hat.kind === "beret") {
    // НҮБ-ын цэнхэр берет: нэг тал руугаа хэвтсэн
    const low = outline([[0, 0.8], [90, 0.73], [180, 0.62]]);
    const side = hd.at(0.95);
    const drop = flat(from(side.c, side, size * 0.42, -size * 0.06, 0));
    const high = flat(from(side.c, side, -size * 0.1, size * 0.17, 0));
    c.beginPath();
    curve(c, [edge(hd.at(low(rims(hd)[1])), -1, size * 0.03), [mix(edge(side, -1, size * 0.2)[0], high[0], 0.1), mix(side.c[1], high[1], 0.5)], high, [mix(high[0], drop[0], 0.65), mix(high[1], drop[1], 0.3)], drop, edge(hd.at(low(rims(hd)[0])), 1, size * 0.03)]);
    curve(c, around(hd, low, 0.03, 8), false);
    c.closePath();
    c.fillStyle = shade(c, hd, hat.color, 0.18, -0.26);
    c.fill();
    c.strokeStyle = tone(hat.color, -0.36);
    c.lineWidth = size * 0.045;
    c.beginPath();
    curve(c, around(hd, low, 0.03, 8));
    c.stroke();
    if (hd.facing(-0.5) > 0) {
      c.fillStyle = hat.trim ?? "#ffd34d";
      star(c, ...hd.p(-0.5, 0.9, 0.04), size * 0.08);
    }
    return;
  }
  // Алчуур
  const low = outline([[0, 0.8], [50, 0.72], [75, 0.3], [100, 0.02], [180, -0.05]]);
  shell(c, hd, low, 0.055);
  c.fillStyle = shade(c, hd, hat.color);
  c.fill();
}

/** Малгайн саравч */
function visor(c: Ctx, hd: Head, color: string, h: number, out: number) {
  const wide = 0.95;
  const row = (o: number, drop: number) => Array.from({ length: 7 }, (_, i) => mix(-wide, wide, i / 6)).map((az) => hd.p(az, h - drop * Math.cos(az * 1.5), 0.04 + o * Math.max(0, Math.cos((az / wide) * 1.5))));
  c.beginPath();
  curve(c, row(0, 0));
  curve(c, row(out, 0.07).reverse(), false);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

/** Нүүрний доод хагасыг хаасан алчуур */
function mask(c: Ctx, hd: Head, color: string) {
  const [r, l] = rims(hd);
  const row = (h: number, out: (az: number) => number) => Array.from({ length: 9 }, (_, i) => mix(r, l, i / 8)).map((az) => hd.p(az, h, out(az)));
  c.beginPath();
  curve(c, row(0.4, (az) => 0.02 + Math.max(0, Math.cos(az)) ** 8 * 0.09));
  curve(c, row(-0.08, () => 0.03).reverse(), false);
  c.closePath();
  c.fillStyle = shade(c, hd, color, 0.2, -0.3);
  c.fill();
}

// ---------- Өнгөлөн далдлалт ----------

const patterns = new Map<string, HTMLCanvasElement>();
/** Одоогийн замыг далдлах хээгээр дахин дүүргэнэ */
export function camo(c: Ctx, colors: readonly [string, string], k = 1) {
  const key = colors.join();
  let tile = patterns.get(key);
  if (!tile) {
    patterns.set(key, (tile = document.createElement("canvas")));
    tile.width = tile.height = 96;
    const d = tile.getContext("2d")!;
    const spots = [[12, 14, 17, 8, 0.4], [58, 10, 14, 6, -0.5], [84, 38, 15, 8, 0.7], [34, 42, 18, 7, 0.1], [8, 64, 13, 8, -0.4], [62, 66, 19, 8, 0.3], [30, 84, 15, 7, -0.6], [88, 86, 12, 7, 0.2]];
    spots.forEach(([x, y, rx, ry, turn], i) => {
      d.fillStyle = colors[i % 2];
      for (const ox of [-96, 0, 96]) for (const oy of [-96, 0, 96]) {
        d.beginPath();
        d.ellipse(x + ox, y + oy, rx, ry, turn, 0, TAU);
        d.ellipse(x + ox + rx * 0.7, y + oy + ry * 0.7, rx * 0.55, ry * 0.8, turn + 0.9, 0, TAU);
        d.fill();
      }
    });
  }
  const pattern = c.createPattern(tile, "repeat")!;
  pattern.setTransform(new DOMMatrix().scale(0.19 * k));
  c.fillStyle = pattern;
  c.globalAlpha *= 0.62;
  c.fill();
  c.globalAlpha /= 0.62;
}

/** Хүзүүнээс дээш: чих, нүүр, үс, сахал, малгай */
export function drawHead(c: Ctx, look: Look, b: Body, hd: Head, mood: Mood) {
  ears(c, hd, look, false);
  skin(c, hd, look.skin);
  if (hd.facing(0) > -0.35) face(c, hd, look, b, mood);
  if (look.mask) mask(c, hd, look.mask);
  if (look.beard && hd.facing(0) > -0.2) beard(c, hd, look, b.build.stoop < 0.1);
  hair(c, hd, look, b);
  if (!look.hat || !FURRY.includes(look.hat.kind)) ears(c, hd, look, true);
  if (look.hat) hats(c, hd, look, look.hat);
}

/** Хүзүү */
export function drawNeck(c: Ctx, look: Look, b: Body, r: number) {
  const top: P3 = go(b.skull.o, b.skull.u, b.skull.size * 0.24);
  bone(c, flat(go(b.neck, b.ring(1).u, -1.5)), r * 1.12, flat(go(top, b.skull.f, -b.skull.size * 0.08)), r, tone(look.skin, -0.08), tone(look.skin, -0.25));
}
