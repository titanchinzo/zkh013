import {
  ballAt,
  flightMs,
  HIT_X,
  HIT_Y,
  HIT_Z,
  HOLD,
  HP,
  inside,
  levelOf,
  MIN_HOLD_MS,
  PLACE_SLACK,
  reachOf,
  RELOAD_MS,
  ROUND_MS,
  SAFE,
  Sim,
  SPEED,
  STEP_MS,
  STUN,
  walk,
  type Ball,
  type KidState,
  type Side,
  type Slot,
  type Snapshot,
  type SnowEvent,
} from "@/lib/snow/sim";
import type { RoundView, SnowAction } from "@/lib/snow/shared";

// Дэлгэц дээр зурагдах нэг тоглолт. SoloMatch — компьютертэй, хөтөч өөрөө тооцно; OnlineMatch — хүнтэй, сервер тооцож
// (lib/snow/rooms.ts), хөтөч саатлыг нь нууна: өөрийн хүүхдүүд, цас шууд хөдөлж, серверийнхтэй аажмаар нийлнэ.
// Бүх цаг performance.now().

export type KidView = {
  side: Side;
  owner: string;
  mine: boolean;
  x: number;
  y: number;
  hp: number;
  max: number;
  stun: boolean;
  safe: boolean;
  /** Цэнэглэж буй хугацаа (мс), цэнэглээгүй бол null */
  held: number | null;
};
/** z — газраас дээш, toY — унах цэг */
export type BallView = { key: string; side: Side; x: number; y: number; z: number; s: number; toY: number };
/** throw — шидсэн; hit — оногдсон; puff — цас газарт унасан (z — агаарт) */
export type MatchEvent =
  | { k: "throw"; kid: number }
  | { k: "hit"; kid: number; x: number; y: number; out: boolean }
  | { k: "puff"; x: number; y: number; z: number };

export interface Match {
  /** Аль талаас харах: энэ баг дэлгэцийн доор (хэвтээ дэлгэцэнд баруун талд) */
  readonly me: Side;
  readonly kids: readonly KidView[];
  readonly balls: readonly BallView[];
  /** Эхэлсэн (3-2-1 дууссан) эсэх, дуусах хүртэл */
  readonly live: boolean;
  readonly left: number;
  update(now: number): MatchEvent[];
  grab(kid: number, now: number): void;
  drag(kid: number, x: number, y: number): void;
  release(kid: number, now: number): void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(v * 10) / 10;
const view = (b: Pick<Ball, "x" | "y" | "side" | "reach" | "t0" | "ms">, t: number, key: string): BallView => ({
  key,
  side: b.side,
  toY: b.y + (b.side ? -b.reach : b.reach),
  ...ballAt(b, t),
});

// ---------- Компьютертэй ----------

/** Ардаа тоглож буй үзүүлбэр (цэс): хоёр тал хоёулаа компьютер */
export const DEMO = 0;

export class SoloMatch implements Match {
  readonly me = 0;
  kids: KidView[];
  balls: BallView[] = [];
  private sim: Sim;
  private from: { x: number; y: number }[];
  private last: number;
  private lag = 0;
  private thrown = 0;

  /** level — шат (DEMO бол үзүүлбэр), startsAt — хэзээ эхлэх */
  constructor(
    level: number,
    readonly startsAt: number
  ) {
    const { kids, hp, skill } = levelOf(level || 4);
    const bots: Slot[] = Array.from({ length: level ? kids : 3 }, () => ({ owner: "", hp: level ? hp : HP, skill }));
    const own: Slot[] = Array.from({ length: 3 }, () => (level ? { owner: "me" } : { owner: "", skill }));
    this.sim = new Sim([own, bots]);
    this.from = this.sim.kids.map(({ x, y }) => ({ x, y }));
    this.kids = this.sim.kids.map((k) => ({ side: k.side, owner: k.owner, mine: k.owner === "me", x: k.x, y: k.y, hp: k.hp, max: k.hp, stun: false, safe: false, held: null }));
    this.last = startsAt;
  }

  get live() {
    return this.last > this.startsAt;
  }
  get left() {
    return Math.max(0, ROUND_MS - this.sim.t);
  }
  get winner() {
    return this.sim.winner;
  }

  update(now: number) {
    const { sim } = this;
    if (now <= this.startsAt) return [];
    // Таб далд орсон бол зогссон газраасаа
    this.lag += Math.min(100, now - this.last);
    this.last = now;
    while (this.lag >= STEP_MS) {
      this.lag -= STEP_MS;
      sim.kids.forEach((k, i) => Object.assign(this.from[i], { x: k.x, y: k.y }));
      sim.step();
    }
    const events: MatchEvent[] = [];
    for (const b of sim.balls) {
      if (b.id <= this.thrown) continue;
      this.thrown = b.id;
      events.push({ k: "throw", kid: b.kid });
    }
    for (const e of sim.events) events.push(e.k === "hit" ? { k: "hit", kid: e.kid, x: e.x, y: e.y, out: e.out } : { k: "puff", x: e.x, y: e.y, z: 0 });
    sim.events = [];
    const part = this.lag / STEP_MS;
    sim.kids.forEach((k, i) => {
      const from = this.from[i];
      Object.assign(this.kids[i], {
        x: from.x + (k.x - from.x) * part,
        y: from.y + (k.y - from.y) * part,
        hp: k.hp,
        stun: sim.t < k.stun,
        safe: sim.t < k.safe,
        held: k.hold === null || sim.t < k.hold ? null : sim.t + this.lag - k.hold,
      });
    });
    this.balls = sim.winner === null ? sim.balls.map((b) => view(b, sim.t + this.lag, String(b.id))) : [];
    return events;
  }

  grab(kid: number) {
    if (this.live) this.sim.grab(kid);
  }
  drag(kid: number, x: number, y: number) {
    if (this.live) this.sim.drag(kid, x, y);
  }
  release(kid: number) {
    this.sim.release(kid);
  }
}

// ---------- Хүнтэй ----------

/** Бусдын хүүхдүүдийг ингэж хоцорч зурна: сүүлийн хоёр төлөвийн хооронд жигд хөдөлнө */
const BEHIND_MS = 100;
/** Серверийн цагийг хамгийн бага саатсан төлөвөөр баримжаална — сүүлийн ийм хугацаанд ирснээс */
const CLOCK_WINDOW_MS = 4000;

type Own = { x: number; y: number; tx: number; ty: number; hold: number | null; busy: number; moved: number };
type Flight = {
  ball: Ball;
  mine: boolean;
  /** Серверээс баталгаажсан */
  known: boolean;
  /** Өөрийн цас: шидсэн цаг, унах цаг (хөтчийн цагаар) */
  from: number;
  land: number;
  /** Бусдын цас: серверийн ямар цагийнх нь байрлалаар зурж байна */
  shown: number;
  /** Өөрийн хүүхдэд хүрсэн — сервер шийдтэл харагдахгүй */
  touched: boolean;
};

export class OnlineMatch implements Match {
  readonly me: Side;
  /** Энэ тоглолтод хүүхэдгүй (дундуур нь орж ирсэн) */
  readonly watching: boolean;
  readonly startsAt: number;
  kids: KidView[];
  balls: BallView[] = [];
  private own = new Map<number, Own>();
  private snaps: { t: number; kids: KidState[] }[];
  private hits: Extract<SnowEvent, { k: "hit" }>[] = [];
  private events: MatchEvent[] = [];
  private flights: Flight[] = [];
  private done = new Set<number>();
  private holds: (number | null)[];
  private offsets: { at: number; offset: number }[] = [];
  private offset: number | null = null;
  private goal = 0;
  private last: number;
  private throws = 0;

  /** delay — үйлдэл серверт хүрээд хариу нь ирэх хүртэлх хугацаа (мс), send — серверт илгээх */
  constructor(
    round: RoundView,
    me: string,
    now: number,
    private delay: () => number,
    private send: (action: SnowAction) => void
  ) {
    const mine = round.kids.find((k) => k.owner === me);
    this.me = mine?.side ?? 0;
    this.watching = !mine;
    this.startsAt = now + round.startsIn;
    this.last = now;
    this.snaps = [{ t: round.snap.t, kids: round.snap.kids }];
    this.holds = round.kids.map(() => null);
    this.kids = round.kids.map(({ side, owner }, i) => {
      const [x, y, hp] = round.snap.kids[i];
      if (owner === me) this.own.set(i, { x, y, tx: x, ty: y, hold: null, busy: 0, moved: 0 });
      return { side, owner, mine: owner === me, x, y, hp, max: HP, stun: false, safe: false, held: null };
    });
    if (!round.startsIn) this.snap(round.snap, now);
    this.throws = Math.floor(now) % 1_000_000;
  }

  get live() {
    return this.last >= this.startsAt;
  }
  get left() {
    return clamp(ROUND_MS - this.time(this.last), 0, ROUND_MS);
  }

  /** Сервер дээрх цаг (хамгийн багадаа ирэх саатлаараа хоцорно) */
  private time(now: number) {
    return this.offset === null ? 0 : now + this.offset;
  }

  snap(snap: Snapshot, now: number) {
    this.offsets = this.offsets.filter((o) => now - o.at < CLOCK_WINDOW_MS);
    this.offsets.push({ at: now, offset: snap.t - now });
    this.goal = Math.max(...this.offsets.map((o) => o.offset));
    if (this.offset === null || Math.abs(this.goal - this.offset) > 250) this.offset = this.goal;
    this.snaps.push({ t: snap.t, kids: snap.kids });
    if (this.snaps.length > 30) this.snaps.shift();

    for (const e of snap.events) {
      if (e.k !== "hit") continue;
      const own = this.own.get(e.kid);
      // Өөрийн хүүхэд оногдвол шууд; бусдынхыг тэднийг зурж буй цагаар
      if (own) {
        Object.assign(own, { hold: null, tx: own.x, ty: own.y });
        this.strike(e);
      } else this.hits.push(e);
    }

    // Өөрийн хүүхдийг серверийнхтэй нийлүүлнэ: хөдөлж байхад сервер саатлаараа ард явдаг тул том зөрүүг л засна
    for (const [i, own] of this.own) {
      const [x, y, , flags] = snap.kids[i];
      const gap = Math.hypot(x - own.x, y - own.y);
      const still = Boolean(flags & STUN) || (own.x === own.tx && own.y === own.ty && now - own.moved > 400);
      if (gap > PLACE_SLACK + 15) Object.assign(own, { x, y, tx: x, ty: y });
      else if (gap > (still ? 0.4 : PLACE_SLACK)) {
        own.x += (x - own.x) * 0.3;
        own.y += (y - own.y) * 0.3;
        if (still) Object.assign(own, { tx: own.x, ty: own.y });
      }
    }

    for (const ball of snap.balls) {
      if (this.done.has(ball.id)) continue;
      const mine = this.own.has(ball.kid);
      const flight = this.flights.find((f) => (f.known ? f.ball.id === ball.id : mine && f.ball.n === ball.n));
      if (flight) {
        flight.ball = ball;
        flight.known = true;
        continue;
      }
      this.flights.push({ ball, mine: false, known: true, from: 0, land: 0, shown: ball.t0, touched: false });
      this.events.push({ k: "throw", kid: ball.kid });
    }
  }

  private strike(e: Extract<SnowEvent, { k: "hit" }>) {
    this.done.add(e.ball);
    this.flights = this.flights.filter((f) => !f.known || f.ball.id !== e.ball);
    this.events.push({ k: "hit", kid: e.kid, x: e.x, y: e.y, out: e.out });
  }

  update(now: number) {
    const dt = clamp(now - this.last, 0, 100);
    this.last = Math.max(now, this.last);
    if (this.offset !== null) this.offset += clamp(this.goal - this.offset, -dt * 0.05, dt * 0.05);
    const time = this.time(now);
    const at = time - BEHIND_MS;

    this.hits = this.hits.filter((e) => {
      if (at < e.t) return true;
      this.strike(e);
      return false;
    });

    // at цагийг хоёр талаас нь хаших төлөвүүд
    let next = this.snaps.findIndex((s) => s.t > at);
    if (next < 0) next = this.snaps.length - 1;
    const b = this.snaps[next];
    const a = this.snaps[Math.max(0, next - 1)];
    const part = b.t > a.t ? clamp((at - a.t) / (b.t - a.t), 0, 1) : 1;
    const latest = this.snaps[this.snaps.length - 1];
    this.kids.forEach((k, i) => {
      const own = this.own.get(i);
      const [, , hp, flags] = own ? latest.kids[i] : (part < 1 ? a : b).kids[i];
      k.hp = hp;
      k.stun = Boolean(flags & STUN);
      k.safe = Boolean(flags & SAFE);
      if (own) {
        if (k.stun || hp <= 0) own.hold = null;
        else if (this.live) walk(own, dt);
        k.x = own.x;
        k.y = own.y;
        k.held = own.hold === null || now < own.hold ? null : now - own.hold;
        return;
      }
      k.x = a.kids[i][0] + (b.kids[i][0] - a.kids[i][0]) * part;
      k.y = a.kids[i][1] + (b.kids[i][1] - a.kids[i][1]) * part;
      this.holds[i] = flags & HOLD ? (this.holds[i] ?? now) : null;
      k.held = this.holds[i] === null ? null : now - this.holds[i]!;
    });

    this.balls = [];
    this.flights = this.flights.filter((f) => this.fly(f, now, dt, time));
    const { events } = this;
    this.events = [];
    return events;
  }

  /** Цасыг зурна; дууссан бол false */
  private fly(f: Flight, now: number, dt: number, time: number) {
    const { ball } = f;
    if (f.mine) {
      // Шидсэн даруй нисээд, сервер дээрх нь унах мөчид (бусдын хүүхдийг зурж буй цагаар) хүрнэ
      if (f.known) f.land += (now + ball.t0 + ball.ms - (time - BEHIND_MS) - f.land) * Math.min(1, dt / 150);
      // Сервер хүлээж аваагүй (яг тэр мөчид оногдсон, сүлжээ тасарсан)
      else if (now - f.from > 700 + this.delay()) return false;
      const s = clamp((now - f.from) / Math.max(200, f.land - f.from), 0, 1);
      return this.show(ball, ball.t0 + s * ball.ms, `n${ball.n}`);
    }
    // Өөрийн хүүхэд рүү ирж буй цасыг түрүүлж зурна: дэлгэц дээр зугтсан бол сервер дээр ч амжсан байна
    let near = Infinity;
    if (ball.side !== this.me) for (const [i, own] of this.own) if (this.kids[i].hp > 0) near = Math.min(near, Math.abs(own.x - ball.x));
    const ahead = clamp((24 - near) / 12, 0, 1);
    const goal = time - BEHIND_MS + ahead * (BEHIND_MS + Math.min(200, this.delay() + 25));
    f.shown += dt + clamp(goal - f.shown - dt, -dt * 0.5, dt * 0.6);
    if (f.touched) return f.shown < ball.t0 + ball.ms + 400;
    if (ball.side !== this.me) {
      const p = ballAt(ball, f.shown);
      for (const [i, own] of this.own) {
        const k = this.kids[i];
        if (k.hp <= 0 || k.safe || p.z >= HIT_Z || Math.abs(own.x - p.x) >= HIT_X || Math.abs(own.y - p.y) >= HIT_Y) continue;
        f.touched = true;
        this.events.push({ k: "puff", x: p.x, y: p.y, z: p.z });
        return true;
      }
    }
    return this.show(ball, f.shown, String(ball.id));
  }

  private show(ball: Ball, t: number, key: string) {
    const v = view(ball, t, key);
    if (v.s < 0.999) {
      this.balls.push(v);
      return true;
    }
    // Оногдсон гэж мэдэгдсэн бол тэр мөчийг нь хүлээнэ
    if (this.hits.some((e) => e.ball === ball.id)) return true;
    this.done.add(ball.id);
    this.events.push({ k: "puff", x: v.x, y: v.y, z: 0 });
    return false;
  }

  private able(kid: number) {
    const k = this.kids[kid];
    return this.live && k.hp > 0 && !k.stun;
  }

  grab(kid: number, now: number) {
    const own = this.own.get(kid);
    if (!own || own.hold !== null || !this.able(kid)) return;
    own.hold = Math.max(now, own.busy);
    this.send(["g", kid]);
  }

  drag(kid: number, x: number, y: number) {
    const own = this.own.get(kid);
    if (!own || !this.able(kid)) return;
    const to = inside(this.kids[kid].side, x, y);
    if (Math.abs(to.x - own.tx) + Math.abs(to.y - own.ty) < 0.2) return;
    own.tx = to.x;
    own.ty = to.y;
    own.moved = this.last;
    this.send(["m", kid, tenth(to.x), tenth(to.y)]);
  }

  release(kid: number, now: number) {
    const own = this.own.get(kid);
    if (!own || own.hold === null) return;
    const held = Math.max(0, now - own.hold);
    own.hold = null;
    const n = ++this.throws;
    this.send(["r", kid, Math.round(held), n, tenth(own.x), tenth(own.y)]);
    if (held < MIN_HOLD_MS || !this.able(kid)) return;
    own.busy = now + RELOAD_MS;
    const reach = reachOf(held);
    const ms = flightMs(reach);
    const ball: Ball = { id: -n, side: this.me, kid, x: own.x, y: own.y, reach, t0: 0, ms, n };
    this.flights.push({ ball, mine: true, known: false, from: now, land: now + ms + this.delay() + BEHIND_MS, shown: 0, touched: false });
    this.events.push({ k: "throw", kid });
  }
}

/** Хөдөлгөөний хурд (нэгж/с) — алхах хөдөлгөөнийг зурахад */
export const RUN_SPEED = SPEED;
