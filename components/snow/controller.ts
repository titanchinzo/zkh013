import { Connection } from "@/lib/snow/connection";
import { DEMO, OnlineMatch, SoloMatch, type MatchEvent } from "@/lib/snow/match";
import { LEVELS, type Side } from "@/lib/snow/sim";
import { FACES, isCode, type RoomView, type RoundView, type Seat } from "@/lib/snow/shared";
import { SnowSound } from "@/components/snow/sound";
import { Stage } from "@/components/snow/stage";

// «Цасны тулаан»-ы явц: цэс → компьютертэй (шат ахина) эсвэл хүнтэй (өрсөлдөгч хайх, найзуудын өрөө) → дүн. Дэлгэцийн бичиг,
// товчийг components/snow/snow-game.tsx зурна (state-ийг useSyncExternalStore-оор уншина).

export type Outcome = "won" | "lost" | "draw";

export type GameState = {
  /** online — өрөөнд орж байгаа, орсон */
  screen: "menu" | "solo" | "online";
  level: number;
  /** Хүрсэн хамгийн өндөр шат */
  best: number;
  room: RoomView | null;
  /** Өрөөн дэх миний дугаар */
  me: string;
  /** Миний баг (энэ тоглолтод): 0 — улаан, 1 — цэнхэр */
  side: Side;
  /** Хүүхэдгүй, зөвхөн үзэж байгаа (дундуур нь орж ирсэн) */
  watching: boolean;
  outcome: Outcome | null;
  /** Өрсөлдөгч гарснаар дууссан */
  left: boolean;
  /** Тоглолт эхлэх цаг (performance.now) */
  startsAt: number | null;
  /** Үлдсэн секунд, хоёр багийн үлдсэн амь: миний, өрсөлдөгчийн */
  hud: { seconds: number; mine: number; theirs: number } | null;
  /** Урсгал холбоотой */
  up: boolean;
  error: string;
  sound: boolean;
  face: number;
};

const SEAT_KEY = "zkh-snow-seat";
const FACE_KEY = "zkh-snow-face";
const BEST_KEY = "zkh-snow-best";
const SEAT_MS = 15 * 60_000;
/** Сүүлчийн цас оногдсоныг харуулаад дараа нь дүнг гаргана */
const LINGER_MS = 1100;
const INTRO_MS = 1900;

function read(kind: "localStorage" | "sessionStorage", key: string) {
  try {
    return window[kind].getItem(key);
  } catch {
    return null;
  }
}
function write(kind: "localStorage" | "sessionStorage", key: string, value: string | null) {
  try {
    if (value === null) window[kind].removeItem(key);
    else window[kind].setItem(key, value);
  } catch {}
}

const FIRST: GameState = {
  screen: "menu",
  level: 1,
  best: 1,
  room: null,
  me: "",
  side: 0,
  watching: false,
  outcome: null,
  left: false,
  startsAt: null,
  hud: null,
  up: true,
  error: "",
  sound: true,
  face: 0,
};

export class SnowController {
  private state = FIRST;
  private listeners = new Set<() => void>();
  private stage: Stage | null = null;
  private sound: SnowSound | null = null;
  private link: Connection | null = null;
  private solo: SoloMatch | null = null;
  private online: OnlineMatch | null = null;
  private endedAt = 0;
  private counted = 0;
  private shownRound = 0;
  private timer = 0;
  private leaving = 0;
  /** Өрсөлдөгч хайх, өрөөнд орох хүсэлт цуцлагдсаныг ялгах */
  private attempt = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  get = () => this.state;
  private set(change: Partial<GameState>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }

  mount(host: HTMLElement) {
    window.clearTimeout(this.leaving);
    this.stage = new Stage(host);
    this.stage.onFrame = this.onFrame;
    this.sound = new SnowSound();
    const face = Number(read("localStorage", FACE_KEY) ?? NaN);
    const best = Number(read("localStorage", BEST_KEY)) || 1;
    this.set({
      ...FIRST,
      sound: this.sound.on,
      face: Number.isInteger(face) && FACES[face] ? face : Math.floor(Math.random() * FACES.length),
      best: Math.min(LEVELS, best),
    });
    this.demo();
    const seat = this.savedSeat();
    if (seat) this.connect(seat);
  }

  /** Урилгын холбоос, мэдэгдлээр орсон — аль хэдийн тэр өрөөнд байвал хэвээр */
  invited(code: string) {
    if (isCode(code) && this.link?.seat.code !== code) this.enter(code);
  }

  /**
   * Цонх хаагдсан. Апп далд орж түгжигдсэн бол суудал хэсэг хадгалагдана — тайлахад үргэлжилнэ; «Буцах» товчоор өөр хэсэг рүү
   * шилжсэн бол өрсөлдөгчийг хүлээлгүй гарна (хоцроох нь: React хөгжүүлэлтэд нэг mount-ыг шууд давтдаг)
   */
  unmount() {
    this.attempt++;
    window.clearTimeout(this.timer);
    const { link } = this;
    link?.close();
    if (link && document.visibilityState === "visible")
      this.leaving = window.setTimeout(() => {
        link.leave();
        write("sessionStorage", SEAT_KEY, null);
      });
    this.stage?.destroy();
    this.sound?.destroy();
    this.link = this.stage = this.sound = this.solo = this.online = null;
  }

  // ---------- Цэс ----------

  private demo() {
    this.online = null;
    this.solo = new SoloMatch(DEMO, performance.now() + 400);
    this.endedAt = 0;
    this.stage?.show(this.solo);
  }

  toggleSound = () => this.set({ sound: this.sound?.toggle() ?? false });

  reroll = () => {
    const face = (this.state.face + 1 + Math.floor(Math.random() * (FACES.length - 1))) % FACES.length;
    write("localStorage", FACE_KEY, String(face));
    this.set({ face });
  };

  /** Тоглолтоос гарч цэс рүү */
  exit = () => {
    this.leave();
    this.set({ screen: "menu", room: null, outcome: null, hud: null, startsAt: null, error: "", up: true });
    this.demo();
  };

  /** Хуудаснаас гарах — суудлаа шууд чөлөөлнө */
  leave() {
    this.attempt++;
    window.clearTimeout(this.timer);
    this.link?.leave();
    this.link = null;
    write("sessionStorage", SEAT_KEY, null);
  }

  // ---------- Компьютертэй ----------

  playSolo = (level: number) => {
    this.sound?.unlock();
    window.clearTimeout(this.timer);
    const startsAt = performance.now() + INTRO_MS;
    this.online = null;
    this.solo = new SoloMatch(level, startsAt);
    this.endedAt = 0;
    this.counted = 0;
    this.stage?.show(this.solo);
    this.set({ screen: "solo", level, side: 0, outcome: null, startsAt, hud: null, error: "" });
  };

  /** Өрсөлдөгч хүлээх зуур: дүнгүй, дуусмагц дахин */
  private practice() {
    this.solo = new SoloMatch(Math.min(this.state.best, 3), performance.now() + 300);
    this.endedAt = 0;
    this.stage?.show(this.solo);
  }

  // ---------- Хүнтэй ----------

  quick = () => void this.join({ kind: "quick" });
  create = () => void this.join({ kind: "new" });
  enter = (code: string) => void this.join({ kind: "join", code });

  private async join(body: { kind: "quick" | "new" } | { kind: "join"; code: string }) {
    this.sound?.unlock();
    this.leave();
    const attempt = this.attempt;
    this.set({ screen: "online", room: null, outcome: null, hud: null, startsAt: null, error: "", up: true });
    const res = await fetch("/api/snow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, face: this.state.face }),
    }).catch(() => null);
    const data: (Seat & { error?: string }) | null = (await res?.json().catch(() => null)) ?? null;
    if (attempt !== this.attempt) {
      // Хариу ирэхээс өмнө буцсан — авсан суудлаа чөлөөлнө
      if (res?.ok && data) new Connection(data, { room() {}, round() {}, snap() {}, link() {}, gone() {} }).leave();
      return;
    }
    if (!res?.ok || !data) return this.fail(data?.error ?? "Сүлжээнд холбогдож чадсангүй. Дахин оролдоно уу.");
    this.connect({ code: data.code, id: data.id, token: data.token });
  }

  private fail(error: string) {
    this.exit();
    this.set({ error });
  }

  private savedSeat(): Seat | null {
    try {
      const saved = JSON.parse(read("sessionStorage", SEAT_KEY) ?? "null") as (Seat & { at: number }) | null;
      return saved && Date.now() - saved.at < SEAT_MS ? saved : null;
    } catch {
      return null;
    }
  }

  private connect(seat: Seat) {
    write("sessionStorage", SEAT_KEY, JSON.stringify({ ...seat, at: Date.now() }));
    this.shownRound = 0;
    this.set({ screen: "online", me: seat.id, room: null, outcome: null, hud: null, startsAt: null, error: "", up: true });
    const link = new Connection(seat, {
      room: (view) => this.onRoom(view),
      round: (view) => this.onRound(view),
      snap: (snap) => this.online?.snap(snap, performance.now()),
      link: (up) => this.set({ up }),
      gone: (moved) => {
        this.link = null;
        this.fail(moved ? "Энэ тоглолт өөр цонхонд нээгдлээ" : "Тоглолт дууссан байна");
      },
    });
    this.link = link;
  }

  private onRoom(view: RoomView) {
    const before = this.state.room;
    if (this.link) Object.assign(this.link, { playing: view.phase === "play", gap: view.gap });
    this.set({ room: view, startsAt: view.startsIn === null ? null : performance.now() + view.startsIn });
    if (before && view.players.length > before.players.length) this.sound?.joined();
    const waiting = view.phase === "lobby" && !view.round;
    if (waiting && !this.online && (!before || this.solo === null)) {
      if (view.quick) this.practice();
      else this.demo();
    }
    // Тоглолт дуусав: сүүлчийн цас оногдохыг харуулаад дүнг гаргана
    if (view.phase === "lobby" && view.result && this.online && this.shownRound !== view.round) {
      this.shownRound = view.round;
      const { winner, left } = view.result;
      const { me, watching } = this.online;
      const outcome: Outcome = winner === 2 ? "draw" : winner === me ? "won" : "lost";
      this.timer = window.setTimeout(
        () => {
          if (this.stage && winner !== 2) this.stage.cheer = winner;
          if (!watching) this.ring(outcome);
          this.set({ outcome, left, hud: null });
        },
        left ? 200 : LINGER_MS
      );
    }
  }

  private onRound(view: RoundView) {
    const now = performance.now();
    window.clearTimeout(this.timer);
    this.solo = null;
    const link = this.link!;
    this.online = new OnlineMatch(view, link.seat.id, now, () => link.rtt, link.send);
    this.counted = 0;
    this.stage?.show(this.online);
    const { room } = this.state;
    if (this.stage) this.stage.label = room && room.players.length > 2 ? (owner) => FACES[this.state.room?.players.find((p) => p.id === owner)?.face ?? 0][0] : null;
    this.set({ outcome: null, left: false, side: this.online.me, watching: this.online.watching, startsAt: view.startsIn ? now + view.startsIn : null });
  }

  /** Дараагийн тоглолтод бэлэн; найзуудын өрөөнд анхны тоглолтыг хүлээлгүй эхлүүлэх */
  go = () => {
    this.sound?.unlock();
    this.link?.send(["go"]);
  };

  /** Аппын хамт олноо энэ өрөөндөө урина. Алдаатай бол тайлбарыг буцаана */
  async invite(to: string): Promise<string | null> {
    const seat = this.link?.seat;
    if (!seat) return "Энэ тоглолт дууссан байна";
    const res = await fetch("/api/snow/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seat, to }),
    }).catch(() => null);
    if (res?.ok) return null;
    return (await res?.json().catch(() => null))?.error ?? "Илгээж чадсангүй. Дахин оролдоно уу.";
  }

  // ---------- Кадр бүрд ----------

  private ring(outcome: Outcome) {
    if (outcome === "won") this.sound?.won();
    else this.sound?.lost();
  }

  private onFrame = (events: MatchEvent[], now: number) => {
    const { screen, room, startsAt, outcome } = this.state;
    const playing = screen === "solo" || (screen === "online" && this.online !== null);
    const practising = screen === "online" && this.solo !== null && room?.quick === true;
    if (playing || practising)
      for (const e of events) {
        if (e.k === "throw") this.sound?.throw();
        else if (e.k === "hit") this.sound?.hit(e.out);
        else this.sound?.land();
      }

    // 3-2-1
    if (playing && startsAt !== null && outcome === null) {
      const seconds = Math.ceil((startsAt - now) / 1000);
      if (seconds <= 3 && seconds > 0 && seconds !== this.counted && screen === "online") {
        this.counted = seconds;
        this.sound?.count();
      }
      if (seconds <= 0) {
        this.sound?.start();
        this.set({ startsAt: null });
      }
    }

    const match = this.online ?? this.solo;
    if (match && playing && outcome === null) {
      const seconds = Math.ceil(match.left / 1000);
      let [mine, theirs] = [0, 0];
      for (const k of match.kids) {
        if (k.side === match.me) mine += k.hp;
        else theirs += k.hp;
      }
      const { hud } = this.state;
      if (hud?.seconds !== seconds || hud.mine !== mine || hud.theirs !== theirs) this.set({ hud: { seconds, mine, theirs } });
    }

    const { solo } = this;
    if (!solo || solo.winner === null) return;
    if (!this.endedAt) {
      this.endedAt = now;
      if (this.stage && solo.winner !== 2) this.stage.cheer = solo.winner;
      if (screen === "solo") this.ring(solo.winner === 0 ? "won" : solo.winner === 1 ? "lost" : "draw");
      return;
    }
    if (now - this.endedAt < (screen === "solo" ? LINGER_MS : 3200)) return;
    if (screen === "solo") {
      if (outcome) return;
      const { level, best } = this.state;
      const next = solo.winner === 0 ? Math.min(LEVELS, Math.max(best, level + 1)) : best;
      if (next !== best) write("localStorage", BEST_KEY, String(next));
      this.set({ outcome: solo.winner === 0 ? "won" : solo.winner === 1 ? "lost" : "draw", best: next, hud: null });
    } else if (practising) this.practice();
    else this.demo();
  };
}
