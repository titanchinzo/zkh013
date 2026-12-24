// «Цасны тулаан» — тоглоомын дүрэм, тооцоо. SnowCraft-ийн санаа: гурван хүүхдээ чирж хөдөлгөнө, дарж байх хооронд цас нь хол
// нисэхээр цэнэглэгдэнэ, тавихад урагшаа шиднэ. Хүнтэй тоглох өрөө (сервер, lib/snow/rooms.ts), компьютертэй тоглох (хөтөч,
// lib/snow/match.ts) хоёр яг энэ кодоор тооцно. Туршилт Node-оор шууд ачаалдаг тул «@/» import хэрэглэхгүй.

/** 0 — талбайн доод (y бага) талын баг, 1 — эсрэг тал */
export type Side = 0 | 1;

/** Талбай: W — хөндлөн, L — хоёр багийн ар хоорондын зай (нэгж ≈ хүүхдийн өндрийн 1/14) */
export const W = 100;
export const L = 160;
const EDGE = 7;
// Баг бүр өөрийн талаасаа гарахгүй — голд нь хэн ч ордоггүй зурвас
const BACK = 9;
const FRONT = 66;

export const STEP_MS = 25;
export const ROUND_MS = 120_000;
export const HP = 3;
export const SPEED = 88;
/** Оногдсон хүүхэд суугаад босох, дараа нь дахин оногдохгүй байх хугацаа (оногдсоноос хойш) */
export const STUN_MS = 1100;
const SAFE_MS = 2500;
/** Шидсэний дараа дараагийн цасаа базах */
export const RELOAD_MS = 650;
/** Үүнээс богино дарвал шидэхгүй (зүгээр товшсон) */
export const MIN_HOLD_MS = 140;
/** Хамгийн ойроос хамгийн хол хүртэл цэнэглэгдэх хугацаа; цааш дарвал эргэж ойртоно */
const RISE_MS = 1250;
export const MIN_REACH = 34;
export const MAX_REACH = 146;
/** Цас хүүхдийг онох зай (хөндлөн, урагш), өндөр */
export const HIT_X = 5.2;
export const HIT_Y = 4.8;
export const HIT_Z = 10;
/**
 * Утас, сүлжээний саатлаас болж хүний дэлгэц дээрх нь серверийнхээс зөрж болох хэмжээ: дарсан хугацаа, гүйж буй хүүхдийн байрлал
 * (чирэлт 120 мс тутам ирж, 100 мс саатахад бүтэн хурдтай хүүхэд 20 орчим нэгж түрүүлнэ)
 */
const HOLD_SLACK_MS = 450;
export const PLACE_SLACK = 20;

export type Kid = {
  side: Side;
  /** Хөдөлгөж буй тоглогч; компьютерынх бол "" */
  owner: string;
  x: number;
  y: number;
  /** Очих цэг */
  tx: number;
  ty: number;
  hp: number;
  /** Энэ цаг хүртэл сууж байна / оногдохгүй / цасаа базаж байна */
  stun: number;
  safe: number;
  busy: number;
  /** Цэнэглэж эхэлсэн цаг, цэнэглээгүй бол null */
  hold: number | null;
  mind: Mind | null;
};

export type Ball = {
  id: number;
  side: Side;
  kid: number;
  /** Шидсэн цэг, нисэх зай, эхэлсэн цаг, нисэх хугацаа */
  x: number;
  y: number;
  reach: number;
  t0: number;
  ms: number;
  /** Шидсэн тоглогчийн өөрийн дугаар — хөтөч урьдчилж зурсан цасаа таньна */
  n: number;
};

/** hit — оногдсон (out: унасан), land — газарт унасан */
export type SnowEvent = { t: number; ball: number; x: number; y: number } & ({ k: "hit"; kid: number; out: boolean } | { k: "land" });

export type Slot = { owner: string; hp?: number; skill?: Skill };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Дарсан хугацаа → цас нисэх зай: ойроос хол руу, дараа нь буцаж ойртоно */
export function reachOf(holdMs: number) {
  const p = Math.max(0, holdMs - MIN_HOLD_MS) / RISE_MS;
  const wave = 1 - Math.abs(1 - (p % 2));
  return MIN_REACH + (MAX_REACH - MIN_REACH) * wave;
}
export const flightMs = (reach: number) => 430 + reach * 5;

/** t цагт нисэж буй цас хаана байна (z — газраас дээш), s — замын хэдэн хувь (0–1) */
export function ballAt(b: Pick<Ball, "x" | "y" | "side" | "reach" | "t0" | "ms">, t: number) {
  const s = clamp((t - b.t0) / b.ms, 0, 1);
  return { x: b.x, y: b.y + (b.side ? -b.reach : b.reach) * s, z: 9 * (1 - s) + (7 + b.reach * 0.13) * 4 * s * (1 - s), s };
}

/** Багийн хүрээнд оруулна */
export function inside(side: Side, x: number, y: number) {
  return { x: clamp(x, EDGE, W - EDGE), y: side ? clamp(y, L - FRONT, L - BACK) : clamp(y, BACK, FRONT) };
}

/** Очих цэг рүүгээ ms хугацаанд хөдөлнө (хөтөч өөрийн хүүхдийг мөн үүгээр хөдөлгөнө — серверийнхтэй ижил) */
export function walk(k: Pick<Kid, "x" | "y" | "tx" | "ty">, ms: number, speed = SPEED) {
  const dx = k.tx - k.x;
  const dy = k.ty - k.y;
  const left = Math.hypot(dx, dy);
  const step = (speed * ms) / 1000;
  if (left <= step) {
    k.x = k.tx;
    k.y = k.ty;
  } else {
    k.x += (dx / left) * step;
    k.y += (dy / left) * step;
  }
}

// ---------- Компьютерын тоглогч ----------

export type Skill = {
  /** Ирж буй цаснаас зугтах магадлал; хэдэн мс-ийн өмнө анзаарах */
  dodge: number;
  see: number;
  /** Онилох алдаа (нэгж) */
  aim: number;
  /** Баг нь хэдэн мс тутам шидэх (дунджаар) */
  gap: number;
  /** Хүний хүүхдийн хурдтай харьцуулсан */
  pace: number;
};

type Mind = Skill & {
  mode: "rest" | "aim" | "hold";
  /** Үүнээс өмнө шидэхээр завдахгүй / үүнээс хойш онилохоо больж шиднэ */
  next: number;
  stroll: number;
  target: number;
  offX: number;
  want: number;
  seen: number;
};

export const LEVELS = 10;
/** Компьютертэй тоглох шат: ахих тусам олуулаа, илүү сайн бултаж, ойр ойрхон, оноолттой шиднэ */
export function levelOf(n: number): { kids: number; hp: number; skill: Skill } {
  const k = clamp((n - 1) / (LEVELS - 1), 0, 1);
  const mix = (from: number, to: number) => from + (to - from) * k;
  return {
    kids: [3, 4, 5, 6, 4, 5, 5, 6, 6, 7][clamp(n, 1, LEVELS) - 1],
    hp: n < 5 ? 1 : 2,
    skill: { dodge: mix(0.06, 0.5), see: mix(420, 700), aim: mix(16, 10), gap: mix(2700, 1900), pace: mix(0.3, 0.55) },
  };
}

// ---------- Нэг тоглолт ----------

export class Sim {
  t = 0;
  kids: Kid[] = [];
  balls: Ball[] = [];
  /** Дуудсан тал уншаад хоосолно */
  events: SnowEvent[] = [];
  /** Дууссан бол ялсан баг; 2 — тэнцсэн */
  winner: Side | 2 | null = null;
  private lastBall = 0;
  /** Компьютерын баг дараагийн удаа шидэж эхлэх цаг */
  private turn = 1200;
  private rand: () => number;

  constructor(teams: [Slot[], Slot[]], rand: () => number = Math.random) {
    this.rand = rand;
    teams.forEach((slots, s) => {
      const side = s as Side;
      slots.forEach((slot, i) => {
        // Хоёр эгнээгээр жигд зогсоно; эсрэг тал нь төвийн цэгээр тусгасан
        const x = ((i + 0.5) / slots.length) * (W - 2 * EDGE) + EDGE;
        const y = i % 2 ? 48 : 30;
        const at = side ? { x: W - x, y: L - y } : { x, y };
        const mind = slot.skill ? { ...slot.skill, mode: "rest" as const, next: 0, stroll: 0, target: -1, offX: 0, want: 0, seen: 0 } : null;
        this.kids.push({ side, owner: slot.owner, ...at, tx: at.x, ty: at.y, hp: slot.hp ?? HP, stun: 0, safe: 0, busy: 0, hold: null, mind });
      });
    });
  }

  /** Хөдөлж, шидэж чадах эсэх */
  able(k: Kid) {
    return this.winner === null && k.hp > 0 && this.t >= k.stun;
  }

  /** Хүүхдээ барьсан — цэнэглэж эхэлнэ (цасаа базаж дуусаагүй бол дууссанаас нь хойш) */
  grab(i: number) {
    const k = this.kids[i];
    if (this.able(k) && k.hold === null) k.hold = Math.max(this.t, k.busy);
  }

  drag(i: number, x: number, y: number) {
    const k = this.kids[i];
    if (!this.able(k)) return;
    const to = inside(k.side, x, y);
    k.tx = to.x;
    k.ty = to.y;
  }

  /** Тавьсан: heldMs, at — тоглогчийн дэлгэц дээр дарсан хугацаа, хүүхэд нь байсан цэг (сүлжээний саатлаар бага зэрэг зөрнө) */
  release(i: number, heldMs?: number, n = 0, at?: { x: number; y: number }) {
    const k = this.kids[i];
    const since = k.hold;
    k.hold = null;
    if (since === null || !this.able(k)) return;
    const real = this.t - since;
    const held = heldMs === undefined ? real : clamp(heldMs, real - HOLD_SLACK_MS, real + HOLD_SLACK_MS);
    if (held < MIN_HOLD_MS) return;
    const from = at && inside(k.side, clamp(at.x, k.x - PLACE_SLACK, k.x + PLACE_SLACK), clamp(at.y, k.y - PLACE_SLACK, k.y + PLACE_SLACK));
    this.throwBall(i, reachOf(held), n, from);
  }

  private throwBall(i: number, reach: number, n: number, from: { x: number; y: number } = this.kids[i]) {
    const k = this.kids[i];
    k.busy = this.t + RELOAD_MS;
    this.balls.push({ id: ++this.lastBall, side: k.side, kid: i, x: from.x, y: from.y, reach, t0: this.t, ms: flightMs(reach), n });
  }

  step() {
    if (this.winner !== null) return;
    this.t += STEP_MS;
    this.kids.forEach((k, i) => {
      if (!this.able(k)) return;
      if (k.mind) this.think(k, k.mind, i);
      walk(k, STEP_MS, k.mind ? SPEED * k.mind.pace : SPEED);
    });
    this.balls = this.balls.filter((b) => !this.fly(b));
    this.finish();
  }

  /** Цас оносон эсвэл унасан бол true */
  private fly(b: Ball) {
    const p = ballAt(b, this.t);
    if (p.z < HIT_Z) {
      const i = this.kids.findIndex(
        (k) => k.side !== b.side && k.hp > 0 && this.t >= k.safe && Math.abs(k.x - p.x) < HIT_X && Math.abs(k.y - p.y) < HIT_Y
      );
      if (i >= 0) {
        const k = this.kids[i];
        k.hp--;
        k.hold = null;
        k.tx = k.x;
        k.ty = k.y;
        k.stun = this.t + STUN_MS;
        k.safe = this.t + SAFE_MS;
        if (k.mind) k.mind.mode = "rest";
        this.events.push({ k: "hit", t: this.t, ball: b.id, kid: i, x: p.x, y: p.y, out: k.hp === 0 });
        return true;
      }
    }
    if (p.s < 1) return false;
    this.events.push({ k: "land", t: this.t, ball: b.id, x: p.x, y: p.y });
    return true;
  }

  private finish() {
    const hp: [number, number] = [0, 0];
    for (const k of this.kids) hp[k.side] += k.hp;
    if (hp[0] > 0 && hp[1] > 0 && this.t < ROUND_MS) return;
    this.winner = hp[0] === hp[1] ? 2 : hp[0] > hp[1] ? 0 : 1;
  }

  private think(k: Kid, m: Mind, i: number) {
    const r = this.rand;
    // Ирж буй цаснаас зугтах — цас бүрийг нэг л удаа анзаарна
    for (const b of this.balls) {
      if (b.side === k.side || b.id <= m.seen) continue;
      const along = b.side ? b.y - k.y : k.y - b.y;
      if (Math.abs(b.x - k.x) > HIT_X + 4 || along < b.reach * 0.8 - HIT_Y || along > b.reach + HIT_Y) continue;
      const left = b.t0 + (along / b.reach) * b.ms - this.t;
      if (left > m.see) continue;
      m.seen = b.id;
      if (left < 0 || r() > m.dodge) continue;
      let away = k.x >= b.x ? 1 : -1;
      const room = away > 0 ? W - EDGE - b.x : b.x - EDGE;
      if (room < HIT_X + 5) away = -away;
      k.tx = clamp(b.x + away * (HIT_X + 6 + r() * 6), EDGE, W - EDGE);
      m.next = Math.max(m.next, this.t + 300);
      if (m.mode === "aim") m.mode = "rest";
      return;
    }
    if (m.mode === "rest") {
      if (this.t >= this.turn && this.t >= m.next && this.t >= k.busy && r() < 0.2) {
        const foes = this.kids.flatMap((o, j) => (o.side !== k.side && o.hp > 0 ? [j] : []));
        if (foes.length) {
          // Ойр эгнээнийхийг илүү онилно
          foes.sort((a, b) => Math.abs(this.kids[a].x - k.x) - Math.abs(this.kids[b].x - k.x));
          m.target = foes[Math.floor(r() * r() * foes.length)];
          m.offX = (r() + r() - 1) * m.aim;
          m.mode = "aim";
          m.next = this.t + 1800;
          this.turn = this.t + m.gap * (0.6 + r() * 0.8);
          return;
        }
      }
      if (this.t >= m.stroll) {
        m.stroll = this.t + 900 + r() * 2200;
        const to = inside(k.side, k.x + (r() - 0.5) * 46, k.side ? L - (BACK + 8 + r() * (FRONT - BACK - 10)) : BACK + 8 + r() * (FRONT - BACK - 10));
        k.tx = to.x;
        k.ty = to.y;
      }
      return;
    }
    const foe = this.kids[m.target];
    if (foe.hp <= 0) {
      m.mode = "rest";
      k.hold = null;
      return;
    }
    k.tx = clamp(foe.x + m.offX, EDGE, W - EDGE);
    k.ty = k.y;
    if (m.mode === "aim") {
      if (Math.abs(k.x - k.tx) > 2 && this.t < m.next) return;
      m.mode = "hold";
      k.hold = this.t;
      // Цас газарт унахынхаа өмнө 17 нэгж орчим намуухан нисдэг тул бага зэрэг цааш онилно
      m.want = clamp(Math.abs(foe.y - k.y) + 4 + (r() + r() - 1) * m.aim, MIN_REACH, MAX_REACH - 1);
      return;
    }
    const held = this.t - (k.hold ?? this.t);
    if (reachOf(held) < m.want && held < RISE_MS + MIN_HOLD_MS) return;
    k.hold = null;
    this.throwBall(i, m.want, 0);
    m.mode = "rest";
    m.next = this.t + 600;
  }
}

// ---------- Дамжуулах хэлбэр (сервер → хөтөч) ----------

export const STUN = 1;
export const SAFE = 2;
export const HOLD = 4;

/** [x, y, үлдсэн амь, төлөв (STUN | SAFE | HOLD)] */
export type KidState = [x: number, y: number, hp: number, flags: number];
export type Snapshot = { t: number; kids: KidState[]; balls: Ball[]; events: SnowEvent[] };

const round = (v: number) => Math.round(v * 10) / 10;

export function stateOf(sim: Sim): Omit<Snapshot, "events"> {
  const { t } = sim;
  return {
    t,
    kids: sim.kids.map((k) => [
      round(k.x),
      round(k.y),
      k.hp,
      (t < k.stun ? STUN : 0) | (t < k.safe ? SAFE : 0) | (k.hold !== null && t >= k.hold ? HOLD : 0),
    ]),
    balls: sim.balls.map((b) => ({ ...b, x: round(b.x), y: round(b.y), reach: round(b.reach) })),
  };
}

/** Одоогийн байдал, өмнөх удаагаас хойшхи үйл явдлууд (sim.events хоосорно) */
export function snapshot(sim: Sim): Snapshot {
  const events = sim.events.map((e) => ({ ...e, x: round(e.x), y: round(e.y) }));
  sim.events = [];
  return { ...stateOf(sim), events };
}
