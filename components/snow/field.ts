import { L, W } from "@/lib/snow/sim";
import { clamp, dot, poly, type Ctx } from "@/components/festive/scene/pen";
import { ger, newYearTree, pine, snowman, type Tree } from "@/components/festive/scene/props";

// «Цасны тулаан»-ы талбай: шинэ жилийн орой — уулс, гэр, сүлд мод, голд нь хөлдсөн гол (хоёр багийн зааг). Хөдлөхгүй хэсгийг
// цонхны хэмжээ өөрчлөгдөхөд нэг л удаа зурна.

/** Босоо дэлгэцэнд миний баг доор, хэвтээ дэлгэцэнд баруун талд. s — нэг нэгж хэдэн px, ky — гүн рүүгээ шахсан харьцаа */
export type Camera = { w: number; h: number; land: boolean; flip: boolean; s: number; ky: number; ox: number; top: number };
export type Insets = { top: number; bottom: number };

export function cameraFor(w: number, h: number, flip: boolean, inset: Insets): Camera {
  const land = w > h * 1.1;
  const across = land ? L : W;
  const deep = land ? W : L;
  const sky = inset.top + clamp(h * (land ? 0.17 : 0.12), 66, 170);
  const room = h - sky - inset.bottom - 6;
  const ky = clamp(room / (deep * (w / across)), land ? 0.66 : 0.8, land ? 0.95 : 1.12);
  const s = Math.min(w / across, room / (deep * ky));
  return { w, h, land, flip, s, ky, ox: (w - across * s) / 2, top: h - inset.bottom - 6 - deep * s * ky };
}

/** Талбайн цэг → дэлгэцийн цэг (z — газраас дээш) */
export function project(cam: Camera, x: number, y: number, z = 0) {
  if (cam.flip) [x, y] = [W - x, L - y];
  const [a, b] = cam.land ? [L - y, W - x] : [x, L - y];
  return { x: cam.ox + a * cam.s, y: cam.top + b * cam.s * cam.ky - z * cam.s };
}

export function unproject(cam: Camera, px: number, py: number) {
  const a = (px - cam.ox) / cam.s;
  const b = (py - cam.top) / (cam.s * cam.ky);
  const [x, y] = cam.land ? [W - b, L - a] : [a, L - b];
  return cam.flip ? { x: W - x, y: L - y } : { x, y };
}

/** Ижил хэмжээний цонхонд ижил зураг */
function random(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}

export type Scene = { tree: Tree; smoke: { x: number; y: number; size: number }[] };

/** Дэвсгэрийг бүхэлд нь зурна */
export function drawField(c: Ctx, cam: Camera): Scene {
  const { w, h, land, s, ky, top, ox } = cam;
  const rnd = random(20270101);
  const unit = Math.min(s, 8);
  const horizon = top - s * 2;

  // Орой: тэнгэр, од, саран хавирга
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#1a2458");
  sky.addColorStop(0.55, "#4b4a93");
  sky.addColorStop(1, "#e79aa0");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, horizon + s * 3);
  for (let i = 0; i < w / 14; i++) {
    c.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
    dot(c, rnd() * w, rnd() * horizon * 0.62, 0.5 + rnd() * 0.9);
  }
  const moon = { x: w * (land ? 0.8 : 0.84), y: horizon * 0.34, r: Math.max(9, horizon * 0.11) };
  c.fillStyle = "rgba(255,244,205,.18)";
  dot(c, moon.x, moon.y, moon.r * 2);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, horizon);
  c.arc(moon.x + moon.r * 0.48, moon.y - moon.r * 0.22, moon.r * 0.86, 0, Math.PI * 2);
  c.clip("evenodd");
  c.fillStyle = "#fff3c4";
  dot(c, moon.x, moon.y, moon.r);
  c.restore();

  // Хоёр эгнээ уул, оройдоо цастай
  for (const [tone, snow, base, tall, step] of [
    ["#7f86bf", "#dfe5fa", horizon + s, 0.62, 0.2],
    ["#6374b4", "#f1f5ff", horizon + s * 3, 0.42, 0.15],
  ] as const) {
    const wide = Math.max(90, w * step);
    for (let x = -wide * rnd(); x < w + wide; x += wide * (0.62 + rnd() * 0.3)) {
      const peak = base - horizon * tall * (0.6 + rnd() * 0.4);
      const half = wide * (0.62 + rnd() * 0.25);
      c.fillStyle = tone;
      poly(c, [[x - half, base + 2], [x, peak], [x + half, base + 2]]);
      const k = 0.36;
      const down = (base - peak) * k;
      c.fillStyle = snow;
      poly(c, [[x, peak], [x + half * k, peak + down], [x + half * k * 0.42, peak + down * 0.78], [x + half * 0.03, peak + down * 1.15], [x - half * k * 0.4, peak + down * 0.74], [x - half * k, peak + down]]);
    }
  }

  // Цас
  const ground = c.createLinearGradient(0, horizon, 0, h);
  ground.addColorStop(0, "#a5bbe6");
  ground.addColorStop(0.25, "#b7caee");
  ground.addColorStop(1, "#d3e0f6");
  c.fillStyle = ground;
  c.beginPath();
  c.moveTo(0, horizon + s);
  c.quadraticCurveTo(w * 0.25, horizon - s * 1.6, w * 0.5, horizon);
  c.quadraticCurveTo(w * 0.78, horizon + s * 1.4, w, horizon - s * 0.6);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.closePath();
  c.fill();
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w;
    const y = horizon + s * 5 + rnd() * (h - horizon);
    const r = unit * (9 + rnd() * 16);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() > 0.45;
    g.addColorStop(0, light ? "rgba(255,255,255,.34)" : "rgba(126,154,212,.2)");
    g.addColorStop(1, light ? "rgba(255,255,255,0)" : "rgba(126,154,212,0)");
    c.save();
    c.translate(0, y);
    c.scale(1, 0.34);
    c.translate(0, -y);
    c.fillStyle = g;
    dot(c, x, y, r);
    c.restore();
  }

  // Хөлдсөн гол — хоёр талын зааг
  const bank = (along: number, side: number) => {
    const wave = Math.sin(along * 0.11 + 0.6) * 2.2 + Math.sin(along * 0.27) * 0.9;
    const y = L / 2 + wave + side * 5.4;
    return land ? { x: ox + (L - y) * s, y: top + along * s * ky } : { x: ox + along * s, y: top + (L - y) * s * ky };
  };
  // Дэлгэцийн захаас зах хүртэл (хэвтээ дэлгэцэнд голын эх нь тэнгэрийн хаяанд)
  const from = land ? -2 : -ox / s - 4;
  const to = land ? W + 12 : W + ox / s + 4;
  const ribbon = (width: number) => {
    c.beginPath();
    for (let a = from; a <= to; a += 2) c.lineTo(bank(a, width).x, bank(a, width).y);
    for (let a = to; a >= from; a -= 2) c.lineTo(bank(a, -width).x, bank(a, -width).y);
    c.closePath();
  };
  c.fillStyle = "rgba(255,255,255,.75)";
  ribbon(1.3);
  c.fill();
  c.fillStyle = "rgba(110,142,206,.5)";
  ribbon(1.1);
  c.fill();
  const ice = c.createLinearGradient(0, top, 0, land ? h : bank(0, -1).y + s * 6);
  ice.addColorStop(0, "#8fc6ee");
  ice.addColorStop(1, "#b5e0f7");
  c.fillStyle = ice;
  ribbon(1);
  c.fill();
  c.save();
  ribbon(1);
  c.clip();
  c.strokeStyle = "rgba(255,255,255,.6)";
  c.lineCap = "round";
  for (let i = 0; i < 22; i++) {
    const p = bank(from + rnd() * (to - from), (rnd() - 0.5) * 1.5);
    c.lineWidth = Math.max(1, unit * 0.28 * rnd());
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(p.x + unit * (1.5 + rnd() * 3), p.y - unit * (0.6 + rnd() * 1.4));
    c.stroke();
  }
  c.restore();

  // Цасны гялалзаа
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`;
    dot(c, rnd() * w, horizon + s * 3 + rnd() * (h - horizon), 0.6 + rnd());
  }

  // Тэнгэрийн хаяанд: гэрүүд, гацуурууд, голд нь сүлд мод
  const size = clamp(horizon * 0.62, 40, 105);
  const trees: [number, number, number][] = [];
  for (let x = size * 0.1; x < w; x += size * (0.42 + rnd() * 0.5)) {
    const mid = Math.abs(x - w / 2) / w;
    if (mid > (land ? 0.07 : 0.13)) trees.push([x, horizon + s * (0.4 + rnd() * 1.6), size * (0.55 + rnd() * 0.45)]);
  }
  const smoke: Scene["smoke"] = [];
  const gers = land ? [0.2, 0.315, 0.71] : [0.2, 0.76];
  trees.filter(([x]) => gers.every((g) => Math.abs(x / w - g) > (size * 0.62) / w)).forEach(([x, y, tall], i) => pine(c, x, y, tall, i));
  gers.forEach((g, i) => {
    const wide = size * (land ? 1 : 0.9) * (i % 2 ? 0.86 : 1);
    const y = horizon + s * 2.4 + (i % 2) * s;
    ger(c, g * w, y, wide);
    smoke.push({ x: g * w, y: y - wide * 0.62, size: wide });
  });
  const tree = { x: w / 2, y: horizon + s * (land ? 1.5 : 3), h: size * 1.35 };
  newYearTree(c, tree);
  snowman(c, w / 2 + tree.h * (land ? 0.62 : 0.55), tree.y + s * 1.2, size * 0.62);

  // Хажуу захын мод: зөвхөн талбайн гадна зай үлдвэл
  if (ox > unit * 6)
    for (let y = horizon + size; y < h + size * 0.4; y += size * 0.75)
      for (const x of [ox * (0.12 + rnd() * 0.5), w - ox * (0.12 + rnd() * 0.5)]) pine(c, x, y + rnd() * size * 0.3, size * (0.8 + rnd() * 0.4), Math.floor(rnd() * 3));
  return { tree, smoke };
}
