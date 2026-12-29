import { act, armed, barrage, FIRED, foes, guns, KNEEL, shooter, shot, SIEGE, STEPPE, type Beat } from "@/components/festive/scene/battle";
import { CAST } from "@/components/festive/scene/cast";
import { blink, fist, idle, SALUTE, walking } from "@/components/festive/scene/moves";
import { at, clamp, dot, fade, line, loop, mix, poly, pulse, rand, replay, shape, TAU, tone, type Box, type Ctx } from "@/components/festive/scene/pen";
import type { Look, Pose } from "@/components/festive/scene/people";
import { cloud, flag, flame, grass } from "@/components/festive/scene/props";
import { GROUND, K, meadow, mountains, person, sky, stream, type Scene } from "@/components/festive/scene/scene";

// Монгол цэргийн өдөр — орчин үеийн тулаан: холбоочин, буучид, миномёт, 013-ын хуягт тээвэрлэгчид, далбаатай довтолгоо, утаагаараа
// далбаа зурах онгоцууд. Дайсан (battle.ts) — аль ч улсын тэмдэггүй, зугтана, бууж өгнө.

const SHADE = STEPPE.shade;

// ---------- Хуягт тээвэрлэгч ----------

const TYRES = [-53, -27, 14, 40];
const LEAD: Pose = { turn: 0.84, arms: [[0, 0.12, 0.94], [-0.08, 0.02, 0.28]], shout: true };
const SEEK: Pose = { turn: 0.84, look: 0.1, arms: [[0.1, 0.24, 0.24], [-0.02, 0.22, 0.26]] };
const HATCH: Beat[] = [[0, SEEK], [0.7, SEEK], [1.05, { ...LEAD, arms: [[0.12, 0.9, 0.1], [-0.08, 0.02, 0.28]] }], [1.3, LEAD], [3, LEAD], [3.8, SEEK], [SIEGE, SEEK]];

/** Найман дугуйт хуягт тээвэрлэгч: (0, 0) — дугуйнуудынх нь дундах газар, урт нь 150; go — явсан зай, s — буудсанаас хойшх секунд */
export function carrier(c: Ctx, t: number, go: number, s: number) {
  const kick = s > 0 && s < 0.7 ? (1 - s / 0.7) ** 2 : 0;
  c.fillStyle = "rgba(20,30,40,.3)";
  dot(c, -4, 1, 78, 4.6);
  c.save();
  c.translate(-kick * 2.4, Math.sin(t * 17) * 0.22 + Math.sin(t * 5) * 0.3);
  c.rotate(-kick * 0.014);
  // Хаалганаас цухуйсан дарга: дуранддаж, гараараа чиглүүлнэ
  const p = act(loop(t, SIEGE), HATCH).pose;
  at(c, 32, -4, 0.4, () => person(c, CAST.soldierTan, 0, 0, 1, { ...p, open: "flat", hold: [null, fist], blink: blink(t, 3) }, "rgba(0,0,0,0)"));
  c.fillStyle = "#3c4529";
  c.fillRect(25, -42.4, 13, 3);
  // Цамхаг, их буу
  c.save();
  c.translate(-kick * 6, kick * 0.7);
  line(c, "#39402a", 2.6, [22, -46], [44, -48.6]);
  line(c, "#2b3120", 1.7, [44, -48.6], [66, -51]);
  line(c, "#2b3120", 2.6, [64, -50.8], [67, -51.1]);
  c.restore();
  c.fillStyle = fade(c, 0, -53, 0, -38, "#8a9560", "#5c6740");
  shape(c, "M-7 -39 L0 -50 Q2 -52.4 6 -52.4 L15 -52 Q19 -51.6 21 -48 L26 -39 Z");
  c.fillStyle = "#4a5534";
  shape(c, "M2 -52 L4 -55 L10 -55 L12 -52 Z");
  // Их бие: дээд тал нь дотогшоо налуу, доод тал нь сүүдэрт
  const hull = "M-72 -12 L-75 -24 L-70 -36 L-61 -40 L38 -40 L57 -33.4 L76 -24 L69 -13 L55 -9 L-70 -9 Z";
  c.fillStyle = fade(c, 0, -40, 0, -24, "#8f9a66", "#75814f");
  shape(c, hull);
  c.save();
  c.clip(new Path2D(hull));
  for (const [x, y, rx, ry, turn, color] of [[-54, -33, 15, 6, 0.3, "#55633a"], [-20, -30, 16, 5, -0.3, "#a89468"], [12, -36, 17, 5, 0.2, "#55633a"], [46, -29, 13, 5, 0.4, "#a89468"], [-66, -18, 13, 6, 0, "#a89468"], [-6, -18, 18, 5, 0.2, "#55633a"], [36, -17, 14, 6, -0.3, "#55633a"], [62, -20, 9, 4, 0, "#a89468"]] as const) {
    c.fillStyle = color;
    dot(c, x, y, rx, ry, turn);
  }
  c.fillStyle = "rgba(28,34,20,.42)";
  c.fillRect(-80, -23, 170, 16);
  c.restore();
  line(c, "rgba(235,240,205,.4)", 0.8, [-74, -24], [75, -24]);
  line(c, "rgba(30,36,20,.5)", 0.7, [-61, -39.6], [-66, -24.6]);
  // Хажуугийн хаалга, буудах нүх, шил, гэрэл
  c.strokeStyle = "rgba(30,36,20,.6)";
  c.lineWidth = 0.9;
  c.strokeRect(-14, -37, 14, 24);
  c.fillStyle = "#2f3622";
  for (const x of [-50, -35, -7, 14]) dot(c, x, -31, 1.7);
  shape(c, "M41 -37.4 L51 -34 L50 -30.4 L40 -33 Z", "#2b3a44");
  shape(c, "M42.4 -36 L46 -34.8 L45 -32.4 L41.8 -33.2 Z", "#7f9fb0");
  c.fillStyle = "#ffe9a8";
  dot(c, 67, -25.6, 1.6, 2);
  c.fillStyle = "#ffffff";
  c.font = "900 11px Arial, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillText("013", -29, -26.4);
  c.restore();
  for (const x of TYRES) {
    c.fillStyle = "#262b1c";
    dot(c, x, -11.4, 12.4, 11.6);
    c.fillStyle = "#17191a";
    dot(c, x, -10, 10.2);
    c.fillStyle = "#2e3231";
    dot(c, x, -10, 8);
    c.fillStyle = "#717d50";
    dot(c, x, -10, 4.8);
    c.fillStyle = "#3c4529";
    for (let i = 0; i < 6; i++) {
      const a = go / 10.2 + (i / 6) * Math.PI * 2;
      dot(c, x + Math.cos(a) * 3.2, -10 + Math.sin(a) * 3.2, 0.75);
    }
  }
  // Яндангийн утаа, дугуйн тоос
  for (let i = 0; i < 4; i++) {
    const q = loop(t * 1.1 + i / 4, 1);
    c.fillStyle = `rgba(120,125,130,${0.3 * (1 - q)})`;
    dot(c, -74 - q * 20, -35 - q * 7, 2 + q * 5);
    if (!go) continue;
    c.fillStyle = `rgba(${STEPPE.puff},${0.55 * (1 - q)})`;
    dot(c, -62 - q * 46, -2 - q * 9, 3 + q * 8);
  }
  shot(c, 68 - kick * 6, -51.2, s, 2, -0.113);
}

// ---------- Холбоочин ----------

/** Үүргэвчтэй радио станцтай холбоочин: чагнуураа барин заана; антеннаас нь дохио цацарна */
function signaller(c: Ctx, look: Look, x: number, y: number, k: number, t: number) {
  const call = loop(t, SIEGE);
  const point = pulse(call, 0.4, 3.4, 0.5);
  const p: Pose = { ...KNEEL, bow: 0.02, nod: 0.02, arms: [[0.1, 0.1, 0.2, 0.3], [mix(0.05, 0, point), mix(-0.5, 0.14, point), mix(0.5, 0.94, point)]], shout: Math.sin(t * 9) > 0.2 && call < 4.4, blink: blink(t, 2) };
  const [px, py] = [-13, -52];
  const sway = Math.sin(t * 2.6) * 2.4;
  at(c, x, y, k, () => {
    // Антенн, цацрах дохио
    c.strokeStyle = "#3a4030";
    c.lineWidth = 1.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(px - 3, py - 14);
    c.quadraticCurveTo(px - 4, py - 44, px - 6 + sway, py - 74);
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const q = loop(t * 0.7 + i / 3, 1);
      c.strokeStyle = `rgba(255,226,122,${0.95 * Math.sin(q * Math.PI)})`;
      c.lineWidth = 2;
      for (const a of [0, Math.PI]) {
        c.beginPath();
        c.arc(px - 6 + sway, py - 74, 4 + q * 17, a - 0.75, a + 0.75);
        c.stroke();
      }
    }
    c.fillStyle = "#ffe27a";
    dot(c, px - 6 + sway, py - 74, 2.1);
    // Үүргэвчтэй станц
    c.fillStyle = "#4c5836";
    c.beginPath();
    c.roundRect(px - 8, py - 15, 16, 32, 3);
    c.fill();
    c.fillStyle = "#65734a";
    c.beginPath();
    c.roundRect(px - 8, py - 15, 13, 9, 2.4);
    c.fill();
    c.fillStyle = Math.sin(t * 7) > 0 ? "#7dff8a" : "#2f6b3a";
    dot(c, px - 4, py - 10.4, 1.4);
    const phone = (hx: number, hy: number) => {
      line(c, "#23262b", 1, [hx, hy + 4], [hx - 8, hy + 18], [px + 6, py + 6]);
      line(c, "#23262b", 3.4, [hx - 1.6, hy - 5.4], [hx + 1.4, hy + 4.4]);
    };
    person(c, look, 0, 0, 1, { ...p, hold: [phone, null], open: point > 0.5 ? "flat" : undefined }, SHADE);
  });
}

// ---------- Бүлэг, шуудайн хаалт ----------

function sandbags(c: Ctx, x: number, y: number, n: number, rows: number) {
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < n - row; i++) {
      const [bx, by] = [x + (i + row / 2) * 9.4, y - row * 5.2];
      const color = ["#b8a273", "#a8925f", "#c4b083"][(i * 2 + row) % 3];
      c.fillStyle = tone(color, -0.3);
      c.beginPath();
      c.roundRect(bx - 5.1, by - 3, 10.2, 6.6, 3);
      c.fill();
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(bx - 5, by - 3.2, 10, 5.4, 2.7);
      c.fill();
      line(c, "rgba(80,62,30,.4)", 0.5, [bx + 2.8, by - 2.6], [bx + 2.8, by + 1.6]);
    }
}

// ---------- Миномёт ----------

const HAND: Pose = { turn: 0.84, bow: 0.3, squat: 0.05, arms: [[0.02, 0.1, 0.62], [0.02, 0.1, 0.62]], feet: [[0.04, -0.16, 0], [0.04, 0.2, 0]] };
const REACH: Pose = { ...HAND, bow: 0.62, squat: 0.2, arms: [[-0.02, -0.8, 0.4], [-0.02, -0.8, 0.4]] };
const COVER: Pose = { turn: 0.84, squat: 0.2, bow: 0.46, nod: 0.3, blink: true, arms: [[-0.1, 0.34, 0.14], [-0.1, 0.34, 0.14]], feet: [[0.04, -0.2, 0], [0.04, 0.14, 0]] };
const LOADER: Beat[] = [[0, HAND], [0.95, HAND], [1.12, { ...HAND, arms: [[0.02, 0, 0.6], [0.02, 0, 0.6]] }], [1.3, COVER], [2.1, COVER], [2.8, REACH], [3.3, REACH], [4.2, HAND], [SIEGE, HAND]];
const SPOT: Pose = { ...KNEEL, bow: 0.1, arms: [[0, -0.3, 0.72], [0, -0.3, 0.72]] };
const SPOTTER: Beat[] = [[0, SPOT], [0.9, SPOT], [1.2, { ...KNEEL, bow: 0.4, nod: 0.3, blink: true, arms: [[-0.1, 0.34, 0.14], [-0.1, 0.34, 0.14]] }], [2.1, { ...KNEEL, bow: 0.4, nod: 0.3, arms: [[-0.1, 0.34, 0.14], [-0.1, 0.34, 0.14]] }], [2.7, SPOT], [SIEGE, SPOT]];

/** Миномёт: сумлагч минаа гулсуулж чихээ таглана. w ≈ 56 */
function mortar(c: Ctx, time: number) {
  const t = loop(time, SIEGE);
  const s = t - FIRED;
  const kick = s > 0 && s < 0.5 ? (1 - s / 0.5) ** 2 : 0;
  const [x, y] = [9, GROUND + 3];
  person(c, CAST.soldier, 27, GROUND, K, { ...act(t, SPOTTER).pose, turn: -0.84 }, SHADE);
  // Суурь, хоёр хөл, гол төмөр
  c.fillStyle = SHADE;
  dot(c, x + 2, y, 15, 3);
  line(c, "#3c4530", 1.6, [x + 7, y - 17], [x + 14, y]);
  line(c, "#3c4530", 1.6, [x + 7, y - 17], [x + 9, y + 1.6]);
  c.fillStyle = "#39412c";
  dot(c, x - 4, y, 5.4, 1.8);
  line(c, "#2f343c", 4.8, [x - 4, y - 1 + kick * 2], [x + 10, y - 31 + kick * 2]);
  line(c, "#8a94a3", 1.2, [x - 5, y - 3 + kick * 2], [x + 8.6, y - 31 + kick * 2]);
  shot(c, x + 11, y - 33, s, 1.05, -1.12);
  const p = act(t, LOADER).pose;
  const shell = t < 1.12 || t > 3.3;
  person(c, CAST.soldierTan, -13, GROUND + 6, K, { ...p, blink: p.blink || blink(time, 4), hold: shell ? [(hx, hy) => { line(c, "#4a5434", 4.6, [hx + 1, hy - 5], [hx + 4, hy + 5]); poly(c, [[hx - 1, hy - 5], [hx + 0.2, hy - 11], [hx + 3, hy - 6]]); }, fist] : undefined }, SHADE);
}

// ---------- Бууж өгсөн дайсан, шатсан машин, далбаат толгод ----------

const HANDS_UP: Pose = { turn: 0.84, squat: 0.55, bow: 0.04, nod: -0.08, arms: [[0.3, 0.74, 0.3], [0.3, 0.74, 0.3]], feet: [[0, -0.5, 0.1, 1.3], [0, -0.46, 0.1, 1.3]] };
/** Бууж өгсөн дайсан гараа өргөн сөхөрчээ, манай цэрэг буугаа бэлэн барин харгалзана. w ≈ 52 */
function prisoner(c: Ctx, t: number) {
  const shiver = Math.sin(t * 11) * 0.008;
  at(c, 14, GROUND, K, () => person(c, CAST.foe, 0, 0, 1, { ...HANDS_UP, lean: shiver, look: Math.sin(t * 0.8) * 0.2, open: true, blink: blink(t, 5) }, SHADE), true);
  person(c, CAST.soldierTan, -14, GROUND + 4, K, armed(c, CAST.soldierTan, { ...idle(t, 6), turn: 0.84, nod: 0.14, feet: [[0.05, -0.12, 0], [0.05, 0.14, 0]] }, "modern"), SHADE);
}

function truck(c: Ctx) {
  c.fillStyle = "rgba(20,18,16,.42)";
  dot(c, 0, GROUND + 2, 36, 5);
  c.save();
  c.translate(0, GROUND - 1);
  c.rotate(0.05);
  c.fillStyle = "#2c2d31";
  shape(c, "M-31 -8 L-31 -31 Q-20 -35 -8 -32 L-6 -8 Z");
  c.fillStyle = "#1f2024";
  for (const x of [-25, -18, -11]) c.fillRect(x, -30, 1.4, 21);
  c.fillStyle = "#3a3b41";
  shape(c, "M-4 -8 L-4 -30 L8 -30 L14 -19 L27 -17 L29 -8 Z");
  c.fillStyle = "#15161a";
  shape(c, "M0 -27 L7 -27 L11 -19 L0 -19 Z");
  c.fillStyle = "#4a4b52";
  c.fillRect(-33, -10, 63, 4);
  c.fillStyle = "#17181b";
  dot(c, -23, -3, 7);
  dot(c, 20, -3.4, 7);
  c.fillStyle = "#3a3b41";
  dot(c, -23, -3, 3);
  dot(c, 20, -3.4, 3);
  c.restore();
}

function cairn(c: Ctx) {
  c.fillStyle = SHADE;
  dot(c, 3, GROUND - 2, 21, 3.6);
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(Math.sqrt(i));
    const [x, y] = [(i - row * row - row) * 4.9 + 2, GROUND - 16 + row * 4.6];
    c.fillStyle = "#666b77";
    dot(c, x + 0.5, y + 0.8, 4.2, 3.2);
    c.fillStyle = ["#9aa0ad", "#868c9a", "#b0b5c0"][(i * 7) % 3];
    dot(c, x, y, 4, 2.9, i);
  }
}

// ---------- Онгоц, далбаатай довтолгоо ----------

function jet(c: Ctx) {
  c.fillStyle = "#8b97ab";
  shape(c, "M-9 1 L-15 9 L-10 9 L4 2 Z");
  c.fillStyle = "#c3ccdb";
  shape(c, "M22 0 Q12 -4 -4 -3.4 L-15 -3 L-19 -11 L-23 -11 L-21 -1 L-22 2 L-6 3 Q12 3.4 22 0 Z");
  shape(c, "M4 0 L-10 13 L-15 13 L-8 0 Z", "#a7b2c6");
  c.fillStyle = "#4a8fd6";
  dot(c, 9, -2.2, 3.8, 1.5, 0.12);
}

const SQUAD: Look[] = [CAST.soldier, CAST.soldierTan, CAST.soldier, CAST.soldierTan];
/** Гүйж яваа цэргийн хүрээ (хэмжсэн): далбааны оройг оролцуулаад */
const RUNNER: Box = [-38, -134, 39, 8];

export const tsergiinOdor: Scene = {
  pose: 1.42,
  middle: 44,
  sky: (c, w) => {
    sky(c, w, "#2a68b4", "#8bbde8", "#ffe6bd");
    cloud(c, w * 0.78, 27, 48, "#ffffff", "#dcebfb");
    mountains(c, w, "#6f94c4", 40, 120, "#f4f9ff", 92, 6);
    mountains(c, w, "#5d7f5a", 22, 90, undefined, 93, 9);
  },
  ground: (c, w, { card }) => {
    if (!card) mountains(c, w, "rgba(86,120,150,.7)", 26, 110, "rgba(255,255,255,.85)", 93, 9);
    meadow(c, w, "#7c8a4a", "#b9b26a", "#7f8745");
    for (let i = 0, x = 4; x < w; i++, x += 12 + rand(i) * 20) grass(c, x, 106 + rand(i + 2) * 11, 6, i % 2 ? "#8d8c3f" : "#6d7a34");
    // Хайлж дуусаагүй хаврын цас
    c.fillStyle = "rgba(255,255,255,.62)";
    for (let i = 0, x = 34; x < w; i++, x += 84 + rand(i + 5) * 90) for (const [dx, dy, r] of [[0, 0, 7], [7, 0.8, 5], [-6, 0.9, 4.4]]) dot(c, x + dx, 97 + rand(i + 1) * 12 + dy, r, r * 0.17);
  },
  // Манайхан зүүн, дайсан баруун талд
  acts: [
    {
      w: 62,
      rank: 6,
      still: cairn,
      live: (c, t, { flag: image }) => {
        line(c, "#e8c98a", 2, [2, GROUND - 16], [2, 22]);
        c.fillStyle = "#ffcf4a";
        dot(c, 2, 20.6, 2);
        flag(c, image, 2, 22.4, 46, t);
        person(c, CAST.guard, -20, GROUND + 1, 0.68, { ...idle(t, 3), turn: 0.6, arms: [SALUTE, null], open: "flat" }, SHADE);
      },
    },
    { w: 58, rank: 4, live: mortar },
    {
      w: 88,
      rank: 1,
      live: (c, t) => {
        signaller(c, CAST.soldierTan, -26, GROUND + 1, K, t);
        shooter(c, CAST.soldier, 0, GROUND - 2, K, t, { gun: "modern", every: SIEGE, shots: [0.4, 0.55, 0.7, 2.6, 2.75, 5.1, 5.25, 5.4] }, STEPPE);
        shooter(c, CAST.soldierTan, 19, GROUND + 4, K, t, { gun: "modern", kneel: true, every: SIEGE, shots: [1.2, 1.35, 1.5, 3.7, 3.85, 6.2, 6.35] }, STEPPE);
      },
      over: (c) => sandbags(c, 5, GROUND + 12, 5, 2),
    },
    { w: 52, rank: 5, live: prisoner },
    { w: 56, rank: 2, live: foes(CAST.foe, guns("modern"), STEPPE) },
    {
      w: 70,
      rank: 3,
      still: truck,
      live: (c, t) => {
        for (let i = 0; i < 10; i++) {
          const q = loop(t / 5.5 + i / 10, 1);
          c.fillStyle = `rgba(${i % 2 ? "46,46,54" : "74,74,84"},${0.62 * (1 - q) * clamp(q * 7)})`;
          dot(c, -13 + (i % 3) * 7 + q * 26 + Math.sin(q * 5 + i) * 3, GROUND - 32 - q * 62, 4 + q * 12);
        }
        flame(c, -14, GROUND - 28, 15, t);
        flame(c, 5, GROUND - 24, 11, t + 1.7);
        flame(c, -22, GROUND - 30, 9, t + 0.6);
      },
    },
  ],
  back: (c, w, t, { card }) => {
    const k = loop(t + 1, 12) / 7;
    if (k > 1.5) return;
    const lead = mix(-60, w + 260, k);
    for (const [dx, y, color] of [[0, 17, "218,32,49"], [-26, 8, "29,111,192"], [-26, 27, "218,32,49"]] as const) {
      const x = lead + dx;
      const trail = c.createLinearGradient(x - 200, 0, x - 12, 0);
      trail.addColorStop(0, `rgba(${color},0)`);
      trail.addColorStop(1, `rgba(${color},${card ? 0.85 : 0.75})`);
      c.fillStyle = trail;
      c.beginPath();
      c.moveTo(x - 10, y - 0.8);
      c.quadraticCurveTo(x - 90, y - 3.4 + Math.sin(t * 2) * 1.2, x - 200, y - 5);
      c.lineTo(x - 200, y + 5);
      c.quadraticCurveTo(x - 90, y + 3.4 + Math.sin(t * 2 + 1) * 1.2, x - 10, y + 0.8);
      c.fill();
      at(c, x, y, 0.5, () => jet(c));
    }
  },
  // Цаана нь хуягт машинууд, далбаатай цэргүүд довтолно
  mid: (c, w, t, { flag: image }) => {
    barrage(c, w, t, STEPPE);
    const [speed, k] = [26, 0.42];
    const run = (i: number) => (x: number) => {
      const look = SQUAD[i % SQUAD.length];
      const p = { ...walking(look, k, t * speed, i, 1.35), bow: 0.22, blink: false };
      replay(c, `squad${i}${image ? "" : "?"}`, x, 95 + (i % 2) * 1.6, k, p.walk ?? 0, RUNNER, (own, walk) => {
        const pole = (hx: number, hy: number) => {
          line(own, "#e8c98a", 2.8, [hx - 6, hy + 26], [hx + 8, hy - 62]);
          flag(own, image, hx + 7.6, hy - 60, 60, (walk * TAU) / 5, -1);
        };
        person(own, look, 0, 0, 1, i === 2 ? { ...p, walk, arms: [[-0.14, -0.2, 0.44], [-0.1, -0.46, 0.46]], hold: [pole, null] } : armed(own, look, { ...p, walk }, "modern"), SHADE);
      });
    };
    const drive = (n: number) => (x: number) => at(c, x, 96, 0.5, () => carrier(c, t + n * 3.1, t * speed * 2, loop(t - FIRED - n * 3.1, SIEGE)));
    stream(w, t, speed, [[0, run(0)], [24, run(1)], [50, run(2)], [74, run(3)], [150, drive(0)], [218, run(4)], [242, run(5)], [318, drive(1)]], 380, 60);
  },
};
