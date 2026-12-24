import type { Side, Snapshot } from "@/lib/snow/sim";

// «Цасны тулаан»-ы сервер, хөтөч хоёрын хооронд дамжих өгөгдөл.

/** Нэг өрөөнд хамгийн олон тоглогч (3 × 3) */
export const ROOM_MAX = 6;
export const CODE_LENGTH = 4;
export const isCode = (value: unknown): value is string => typeof value === "string" && /^\d{4}$/.test(value);

/**
 * Тоглогчийн нэр: чөлөөтэй бичүүлэхгүй, эндээс сонгоно — нийтийн сайт дээр зохисгүй үг гарахгүй. Алба хаагчид бие биенээ жинхэнэ
 * нэрээр нь харна; сайтын зочинд алба хаагчийн нэр хэзээ ч очихгүй, зөвхөн энэ нэр.
 */
export const FACES = [
  ["🐆", "Цоохор ирвэс"],
  ["🐺", "Хөх чоно"],
  ["🦊", "Шар үнэг"],
  ["🐻", "Хүрэн баавгай"],
  ["🐇", "Цагаан туулай"],
  ["🦅", "Уулын бүргэд"],
  ["🐎", "Хурдан хүлэг"],
  ["🐪", "Ганган ботго"],
  ["🦌", "Гоёмсог буга"],
  ["🐿️", "Шаламгай хэрэм"],
  ["🦉", "Сэргэлэн ууль"],
  ["🐧", "Дэгжин пингвин"],
  ["🐑", "Буржгар хурга"],
  ["🐕", "Зоригт банхар"],
  ["🐈", "Зальтай мануул"],
  ["🦔", "Өргөст зараа"],
] as const;

export type PlayerView = {
  id: string;
  face: number;
  name: string;
  side: Side;
  /** Холболттой байгаа эсэх */
  here: boolean;
  ready: boolean;
  wins: number;
};

export type RoomView = {
  code: string;
  /** Чирэлтийг хэдэн мс тутам илгээх — сервер дээр олон хүн тоглож байвал сийрэг */
  gap: number;
  /** Танихгүй хүнтэй шууд холбогдсон (код, холбоосоор бус) */
  quick: boolean;
  host: string;
  phase: "lobby" | "count" | "play";
  /** Дараагийн тоглолт хэдэн мс-ийн дараа эхлэх */
  startsIn: number | null;
  round: number;
  players: PlayerView[];
  /** Сүүлийн тоглолтын дүн: winner 2 — тэнцсэн; left — нөгөө тал нь гарсан */
  result: { winner: Side | 2; left: boolean } | null;
};

/** Тоглолт эхлэх (эсвэл дундуур нь холбогдох) үед: хүүхэд бүр аль баг, хэнийх; startsIn — 3-2-1 тоолол */
export type RoundView = { round: number; startsIn: number; kids: { side: Side; owner: string }[]; snap: Snapshot };

/** g — хүүхдээ барих, m — чирэх (x, y), r — тавих (дарсан хугацаа, цасны дугаар, x, y), go — бэлэн / эхлэх, x — гарах */
export type SnowAction =
  | ["g", number]
  | ["m", number, number, number]
  | ["r", number, number, number, number, number]
  | ["go"]
  | ["x"];

export type Seat = { code: string; id: string; token: string };
