import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { performance, type EventLoopUtilization } from "node:perf_hooks";
import { FACES, ROOM_MAX, type PlayerView, type RoomView, type RoundView, type Seat, type SnowAction } from "@/lib/snow/shared";
import { STEP_MS, Sim, snapshot, stateOf, type Side, type Slot } from "@/lib/snow/sim";

// «Цасны тулаан» — хүнтэй тоглох өрөөнүүд. Тоглолтыг сервер тооцож (lib/snow/sim.ts), хөтчүүдэд секундэд 20 удаа төлөвийг нь
// урсгалаар (Server-Sent Events) илгээнэ; тоглогчийн хөдөлгөөн POST-оор ирнэ (nginx WebSocket дамжуулдаггүй). Сервер ганц
// процесс тул бүгд санах ойд: дахин асахад өрөөнүүд арилж, хөтөч цэс рүүгээ буцна. Өгөгдлийн санд юу ч хадгалахгүй.

/**
 * Зарлан мэдээллийн дохио, апп, сайт тоглоомтой нэг процесст ажилладаг — тэднийг саатуулахгүйн тулд зэрэг тоглох хүн хязгаартай,
 * олуулаа болох тусам хөтчүүд чирэлтээ сийрэг илгээнэ (RoomView.gap). Процесс цагийнхаа MAX_LOAD-оос илүүд нь завгүй байвал
 * (аль ч шалтгаанаар) шинэ хүн авахгүй: сервер хэр хурдан болохоос үл хамаарна. Улаан дохио өгөхөд — stopGames.
 */
const MAX_PEOPLE = 40;
const MAX_LOAD = 0.5;
const gapFor = (n: number) => (n > 20 ? 120 : n > 8 ? 80 : 45);
/** Нэг хаягаас минутад (ангийн бүх төхөөрөмж нэг хаягаар гардаг тул өгөөмөр) */
const JOINS_PER_MINUTE = 120;

const COUNT_MS = 3200;
/** Найзуудын өрөө: хоёр тал хүнтэй болсноос хойш бусдыг хүлээх; дараагийн тоглолтод бэлэн болоогүй хүмүүсийг хүлээх */
const FIRST_WAIT_MS = 10_000;
const NEXT_WAIT_MS = 8_000;
/** Холболт нь тасарсан хүний суудлыг хадгалах: тоглож байхад, хүлээж байхад (холбоосоо өөр аппаар илгээж байж болно) */
const SEAT_PLAY_MS = 15_000;
const SEAT_LOBBY_MS = 3 * 60_000;
const SEAT_QUICK_MS = 12_000;
/** Хэн ч юу ч хийгээгүй өрөөг хаана */
const IDLE_MS = 30 * 60_000;

export type SnowClient = { send: (event: "room" | "round" | "snap" | "bye", data: unknown) => void; close: () => void };
export type Member = { userId: string; name: string };

type Player = {
  id: string;
  token: string;
  face: number;
  member: Member | null;
  side: Side;
  ready: boolean;
  wins: number;
  client: SnowClient | null;
  /** Холболт тасарсан цаг */
  goneAt: number;
};

type Room = {
  code: string;
  quick: boolean;
  host: string;
  players: Player[];
  phase: "lobby" | "count" | "play";
  startAt: number | null;
  round: number;
  sim: Sim | null;
  /** Хэдий хүртэл тооцсон (Date.now) */
  clock: number;
  steps: number;
  result: RoomView["result"];
  usedAt: number;
};

type Store = {
  rooms: Map<string, Room>;
  timer: NodeJS.Timeout | null;
  joins: Map<string, number[]>;
  swept: number;
  /** Процесс хэр завгүй байгаа (0–1), сүүлийн хэдэн секундийн дундаж; loop — өмнөх хэмжилт */
  load: number;
  loop: EventLoopUtilization | null;
};
const store: Store = ((globalThis as { __zkhSnow?: Store }).__zkhSnow ??= { rooms: new Map(), timer: null, joins: new Map(), swept: 0, load: 0, loop: null });

const people = () => [...store.rooms.values()].reduce((sum, room) => sum + room.players.length, 0);
const here = (room: Room) => room.players.filter((p) => p.client);
const count = (players: Player[], side: Side) => players.filter((p) => p.side === side).length;

/** Холболтыг таслана (хаагдсаны мэдэгдэл давхар ирэхгүйн тулд эхлээд салгана) */
function cut(player: Player, bye?: { moved?: boolean }) {
  const { client } = player;
  player.client = null;
  if (bye) client?.send("bye", bye);
  client?.close();
}

// ---------- Илгээх ----------

function viewFor(room: Room, me: Player, now: number, gap: number): RoomView {
  return {
    code: room.code,
    gap,
    quick: room.quick,
    host: room.host,
    phase: room.phase,
    startsIn: room.startAt === null ? null : Math.max(0, room.startAt - now),
    round: room.round,
    result: room.result,
    players: room.players.map((p): PlayerView => ({
      id: p.id,
      face: p.face,
      // Алба хаагчийн нэрийг зөвхөн алба хаагч харна
      name: me.member && p.member ? p.member.name : FACES[p.face][1],
      side: p.side,
      here: Boolean(p.client),
      ready: p.ready,
      wins: p.wins,
    })),
  };
}

function tellRoom(room: Room, now = Date.now()) {
  const gap = gapFor(people());
  for (const p of room.players) p.client?.send("room", viewFor(room, p, now, gap));
}

function roundView(room: Room, sim: Sim, now: number): RoundView {
  return {
    round: room.round,
    startsIn: room.phase === "count" && room.startAt !== null ? Math.max(0, room.startAt - now) : 0,
    kids: sim.kids.map(({ side, owner }) => ({ side, owner })),
    snap: { ...stateOf(sim), events: [] },
  };
}

// ---------- Өрөөний явц ----------

/** Багууд тэнцүү (зөрүү нь нэгээс ихгүй): хүн гарахад сүүлд орсон нь нөгөө тал руу шилжинэ */
function balance(room: Room) {
  for (;;) {
    const [a, b] = [count(room.players, 0), count(room.players, 1)];
    if (Math.abs(a - b) < 2) return;
    const from: Side = a > b ? 0 : 1;
    room.players.findLast((p) => p.side === from)!.side = from ? 0 : 1;
  }
}

/** Дараагийн тоглолт хэзээ эхлэхийг шийднэ */
function plan(room: Room, now: number, wait?: number) {
  if (room.phase !== "lobby") return;
  balance(room);
  const present = here(room);
  const ready = present.filter((p) => p.ready);
  if (!count(ready, 0) || !count(ready, 1)) {
    room.startAt = null;
    return;
  }
  if (wait === undefined) {
    if (room.quick || (room.round > 0 && ready.length === present.length)) wait = 0;
    else if (room.startAt !== null) return;
    else wait = room.round > 0 ? NEXT_WAIT_MS : FIRST_WAIT_MS;
  }
  room.startAt = now + wait;
}

function begin(room: Room, now: number) {
  const players = here(room).filter((p) => p.ready);
  // Хоёр талд ижил тооны хүүхэд: ганцаараа бол 3, олуулаа бол хүн бүрт 2
  const most = Math.max(count(players, 0), count(players, 1));
  const kids = most > 1 ? most * 2 : 3;
  const team = (side: Side): Slot[] => {
    const mine = players.filter((p) => p.side === side);
    return Array.from({ length: kids }, (_, i) => ({ owner: mine[i % mine.length].id }));
  };
  room.sim = new Sim([team(0), team(1)]);
  room.round++;
  room.phase = "count";
  room.startAt = now + COUNT_MS;
  room.steps = 0;
  room.result = null;
  room.usedAt = now;
  tellRoom(room, now);
  for (const p of room.players) p.client?.send("round", roundView(room, room.sim, now));
}

function end(room: Room, now: number, winner: Side | 2, left = false) {
  const played = new Set(room.sim?.kids.map((k) => k.owner));
  room.phase = "lobby";
  room.sim = null;
  room.startAt = null;
  room.result = { winner, left };
  room.usedAt = now;
  for (const p of room.players) {
    p.ready = false;
    if (p.side === winner && played.has(p.id)) p.wins++;
  }
  balance(room);
  tellRoom(room, now);
}

/** Гарсан эсвэл удаан тасарсан тоглогчийг хасна */
function drop(room: Room, player: Player, now: number) {
  cut(player);
  room.players = room.players.filter((p) => p !== player);
  if (!room.players.length) return void store.rooms.delete(room.code);
  if (room.host === player.id) room.host = (here(room)[0] ?? room.players[0]).id;
  if (room.phase !== "lobby") {
    // Талбай дээр хүүхэдтэй үлдсэн хүнгүй тал хожигдоно
    const owners = new Set(room.sim!.kids.filter((k) => room.players.some((p) => p.id === k.owner)).map((k) => k.side));
    if (!owners.has(0) || !owners.has(1)) return end(room, now, owners.has(0) ? 0 : 1, true);
  }
  plan(room, now);
  tellRoom(room, now);
}

function advance(room: Room, now: number) {
  if (room.phase === "lobby") {
    if (room.startAt !== null && now >= room.startAt) begin(room, now);
    return;
  }
  if (room.phase === "count") {
    if (now < room.startAt!) return;
    room.phase = "play";
    room.startAt = null;
    room.clock = now;
    return tellRoom(room, now);
  }
  const sim = room.sim!;
  // Сервер түр зогссон бол алдсан хугацааг нөхөж үсрэхгүй
  if (now - room.clock > 1000) room.clock = now - STEP_MS;
  while (now - room.clock >= STEP_MS && sim.winner === null) {
    sim.step();
    room.clock += STEP_MS;
    if (++room.steps % 2 && sim.winner === null) continue;
    const snap = snapshot(sim);
    for (const p of room.players) p.client?.send("snap", snap);
  }
  if (sim.winner !== null) end(room, now, sim.winner);
}

function sweep(now: number) {
  for (const room of store.rooms.values()) {
    const seat = room.phase !== "lobby" ? SEAT_PLAY_MS : room.quick ? SEAT_QUICK_MS : SEAT_LOBBY_MS;
    for (const p of room.players) if (!p.client && now - p.goneAt > seat) drop(room, p, now);
    if (room.phase === "lobby" && now - room.usedAt > IDLE_MS) {
      store.rooms.delete(room.code);
      for (const p of room.players) cut(p, {});
    }
  }
  for (const [ip, times] of store.joins) if (now - times[times.length - 1] > 60_000) store.joins.delete(ip);
}

function measure() {
  const loop = performance.eventLoopUtilization();
  if (store.loop) store.load += (performance.eventLoopUtilization(loop, store.loop).utilization - store.load) / 4;
  store.loop = loop;
}

function tick() {
  store.timer = null;
  const now = Date.now();
  for (const room of store.rooms.values()) {
    try {
      advance(room, now);
    } catch (err) {
      // Нэг өрөөний алдаа бусдыг зогсоохгүй
      console.error("[snow] өрөө унав:", err);
      store.rooms.delete(room.code);
      for (const p of room.players) cut(p, {});
    }
  }
  if (now - store.swept > 1000) {
    store.swept = now;
    measure();
    sweep(now);
  }
  run();
}

/** Тоглолт явж байвал алхам тутам, зөвхөн хүлээж байвал секундэд хэдхэн удаа; өрөөгүй бол зогсоно */
function run() {
  if (store.timer) return;
  if (!store.rooms.size) {
    store.load = 0;
    store.loop = null;
    return;
  }
  const busy = [...store.rooms.values()].some((r) => r.phase !== "lobby");
  store.timer = setTimeout(tick, busy ? STEP_MS - 5 : 200);
}

// ---------- Гаднаас ----------

const FULL = "Энэ тоглолт дүүрсэн байна";
const GONE = "Ийм кодтой тоглолт алга. Дууссан эсвэл код буруу байна.";
const BUSY = "Одоо хэт олон хүн тоглож байна. Түр хүлээгээд дахин оролдоорой, эсвэл компьютертэй тоглоорой.";

function newCode() {
  for (;;) {
    const code = String(randomInt(1000, 10_000));
    if (!store.rooms.has(code)) return code;
  }
}

function newRoom(quick: boolean, now: number): Room {
  const room: Room = { code: newCode(), quick, host: "", players: [], phase: "lobby", startAt: null, round: 0, sim: null, clock: 0, steps: 0, result: null, usedAt: now };
  store.rooms.set(room.code, room);
  return room;
}

/** Хэт олон өрөө нээх, код таахыг хязгаарлана */
export function allowJoin(ip: string) {
  const now = Date.now();
  const recent = (store.joins.get(ip) ?? []).filter((at) => now - at < 60_000);
  if (recent.length >= JOINS_PER_MINUTE) return false;
  recent.push(now);
  store.joins.set(ip, recent);
  return true;
}

/** quick — өрсөлдөгч хүлээж буй хүнтэй шууд, байхгүй бол өөрөө хүлээнэ; new — найзуудын өрөө; код — байгаа өрөөнд */
export function join(to: "quick" | "new" | { code: string }, face: number, member: Member | null): Seat | { error: string; status: number } {
  const now = Date.now();
  if (people() >= MAX_PEOPLE || store.load > MAX_LOAD) return { error: BUSY, status: 503 };
  let room: Room | undefined;
  if (typeof to === "object") {
    room = store.rooms.get(to.code);
    if (!room || room.quick) return { error: GONE, status: 404 };
    if (room.players.length >= ROOM_MAX) return { error: FULL, status: 409 };
  } else {
    if (to === "quick") room = [...store.rooms.values()].find((r) => r.quick && !r.round && r.phase === "lobby" && r.players.length === 1 && r.players[0].client);
    room ??= newRoom(to === "quick", now);
  }
  // Нэг өрөөнд ижил нэр давхцахгүй
  const taken = new Set(room.players.map((p) => p.face));
  while (taken.has(face)) face = (face + 1) % FACES.length;
  const player: Player = {
    id: randomBytes(4).toString("hex"),
    token: randomBytes(16).toString("base64url"),
    face,
    member,
    side: count(room.players, 0) > count(room.players, 1) ? 1 : 0,
    ready: true,
    wins: 0,
    client: null,
    goneAt: now,
  };
  room.players.push(player);
  room.host ||= player.id;
  room.usedAt = now;
  run();
  return { code: room.code, id: player.id, token: player.token };
}

function find(seat: Seat) {
  const room = store.rooms.get(seat.code);
  const player = room?.players.find((p) => p.id === seat.id);
  return room && player && player.token === seat.token ? { room, player } : null;
}

/** Урсгал нээсэн. Буцаах функц — хаагдсан үед; суудал алга бол null */
export function connect(seat: Seat, client: SnowClient) {
  const found = find(seat);
  if (!found) return null;
  const { room, player } = found;
  const now = Date.now();
  const fresh = !player.client;
  // Ижил суудлаар дахин холбогдвол (сүлжээ солигдсон, таб хуулсан) хуучин холболт хаагдаж, дахин холбогдохгүй
  cut(player, { moved: true });
  player.client = client;
  // Анхны тоглолтын өмнө ирсэн хүн бүрд 10 секунд дахин тоолно
  if (fresh) plan(room, now, room.round === 0 && !room.quick ? FIRST_WAIT_MS : undefined);
  tellRoom(room, now);
  if (room.sim) client.send("round", roundView(room, room.sim, now));
  return () => {
    if (player.client !== client) return;
    player.client = null;
    player.goneAt = Date.now();
    // Барьж байсан хүүхдээ тавина (шидэхгүй)
    for (const k of room.sim?.kids ?? []) if (k.owner === player.id) k.hold = null;
    if (store.rooms.get(room.code) !== room) return;
    plan(room, player.goneAt);
    tellRoom(room, player.goneAt);
  };
}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Тоглогчийн үйлдлүүд. Суудал алга бол false */
export function act(seat: Seat, actions: SnowAction[]) {
  const found = find(seat);
  if (!found) return false;
  const { room, player } = found;
  const now = Date.now();
  for (const [kind, kid, a, b, x, y] of actions as unknown[][]) {
    if (kind === "x") {
      drop(room, player, now);
      return true;
    }
    if (kind === "go") {
      if (room.phase !== "lobby") continue;
      room.usedAt = now;
      const first = room.round === 0 && player.id === room.host;
      player.ready = true;
      plan(room, now, first ? 0 : undefined);
      tellRoom(room, now);
      continue;
    }
    const sim = room.phase === "play" ? room.sim : null;
    if (!sim || !num(kid) || sim.kids[kid]?.owner !== player.id) continue;
    if (kind === "g") sim.grab(kid);
    else if (kind === "m" && num(a) && num(b)) sim.drag(kid, a, b);
    else if (kind === "r" && num(a) && num(b)) sim.release(kid, a, b, num(x) && num(y) ? { x, y } : undefined);
  }
  return true;
}

/** Улаан дохио өгөх мөчид (lib/alerts.ts): бүх тоглолт хаагдаж, сервер бүхэлдээ дохионд үлдэнэ. Хөтчүүд цэс рүүгээ буцна. */
export function stopGames() {
  const players = [...store.rooms.values()].flatMap((room) => room.players);
  store.rooms.clear();
  for (const p of players) {
    try {
      cut(p, {});
    } catch (err) {
      console.error("[snow] холболт хаагдсангүй:", err);
    }
  }
}

/** Өрөөнд сууж буй алба хаагч (урилга илгээхэд) */
export function memberOf(seat: Seat) {
  const found = find(seat);
  return found && !found.room.quick ? found.player.member : null;
}

/** Цэсэнд: хэдэн хүн тоглож байна, хэд нь өрсөлдөгч хүлээж байна */
export function crowd() {
  let playing = 0;
  let waiting = 0;
  for (const room of store.rooms.values()) {
    const n = here(room).length;
    if (room.phase !== "lobby") playing += n;
    else if (room.quick && !room.round) waiting += n;
  }
  return { playing, waiting };
}
