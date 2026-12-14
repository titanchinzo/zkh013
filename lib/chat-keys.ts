import "server-only";
import { createHash, createPublicKey } from "node:crypto";
import { NextResponse } from "next/server";
import Device from "@/lib/models/Device";
import ChatMessage from "@/lib/models/ChatMessage";

// Чатын шифрлэлтийн серверийн тал (lib/chat-crypto.ts-ийг үз): төхөөрөмжүүдийн нийтийн түлхүүрийг хадгалж, илгээгчид
// өгнө; шифрлэгдсэн зурвасын хэлбэрийг шалгана. Сервер агуулгыг тайлж чадахгүй.
// keys — төхөөрөмж бүрт (Device _id) боосон зурвасын түлхүүр; waiting — илгээх үед түлхүүргүй байсан (аппаа
// хараахан нээгээгүй) зөвшөөрөгдсөн төхөөрөмжүүд: тэд түлхүүртэй болмогц уг зурвасыг авсан төхөөрөмж түлхүүрийг
// дахин боож өгнө (/api/app/chat/rewrap).

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const OBJECT_ID = /^[a-f0-9]{24}$/;
// RSA-3072-аар боосон түлхүүр яг 384 байт → base64 512 тэмдэгт
const WRAP_LENGTH = 512;
const IV_LENGTH = 16;
// Зурвасын шифрлэгдсэн агуулга: 2000 тэмдэгт (UTF-8-д 4 байт хүртэл) + файлын мэдээлэл
const MAX_DATA = 16_000;
const MAX_PREVIEW = 1_200;
// Нэг зурвасыг хамгийн олон хэдэн төхөөрөмжид боох (бүлгийн чат — гишүүн бүр утас, компьютер)
const MAX_WRAPS = 600;

export type Sealed = { iv: string; d: string; piv?: string; p?: string };
export type Wraps = Record<string, string>;
export type DeviceKey = { id: string; key: string };
export type SealedPreview = { k: string; iv: string; d: string; pre?: string };

const isB64 = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max && B64.test(v);

/** Нийтийн түлхүүрийн товч таних тэмдэг — SPKI-ийн SHA-256-ийн эхний 16 hex (хөтөч ижлээр тооцно) */
export const keyIdOf = (spkiB64: string) => createHash("sha256").update(Buffer.from(spkiB64, "base64")).digest("hex").slice(0, 16);

/** RSA-3072 нийтийн түлхүүр (SPKI, base64) мөн эсэх */
export function validPublicKey(value: unknown): value is string {
  if (!isB64(value, 1000)) return false;
  try {
    const key = createPublicKey({ key: Buffer.from(value, "base64"), format: "der", type: "spki" });
    return key.asymmetricKeyType === "rsa" && key.asymmetricKeyDetails?.modulusLength === 3072;
  } catch {
    return false;
  }
}

/**
 * Эдгээр хүмүүсийн зөвшөөрөгдсөн төхөөрөмжүүдийн түлхүүр: devices — түлхүүртэй, waiting — түлхүүргүй (аппаа
 * шинэчлэгдсэнээс хойш нээгээгүй). ver — жагсаалтын хувилбар: илгээгч хуучин жагсаалтаар боосон бол дахин асууна.
 */
export async function deviceKeys(userIds: string[]) {
  const docs = await Device.find({ userId: { $in: [...new Set(userIds)] }, status: "approved" })
    .select("userId publicKey keyId")
    .sort({ _id: 1 })
    .lean<{ _id: unknown; userId: string; publicKey?: string; keyId?: string }[]>();
  const devices = docs.filter((d) => d.publicKey).map((d) => ({ id: String(d._id), userId: d.userId, key: d.publicKey!, kid: d.keyId ?? "" }));
  const waiting = docs.filter((d) => !d.publicKey).map((d) => ({ id: String(d._id), userId: d.userId }));
  const ver = createHash("sha256")
    .update(devices.map((d) => `${d.id}:${d.kid}`).join(","))
    .digest("hex")
    .slice(0, 16);
  return { devices, waiting, ver };
}

export type KeySet = Awaited<ReturnType<typeof deviceKeys>>;

/** Илгээгчид өгөх хэлбэр (userId, kid-гүй) */
export const publicKeySet = (set: KeySet) => ({ devices: set.devices.map((d) => ({ id: d.id, key: d.key })), ver: set.ver });

/** Шифрлэгдсэн агуулга { iv, d, piv?, p? } — буруу бол null */
export function parseSealed(value: unknown): Sealed | null {
  const v = (value ?? {}) as Record<string, unknown>;
  if (!isB64(v.iv, IV_LENGTH) || !isB64(v.d, MAX_DATA)) return null;
  const sealed: Sealed = { iv: v.iv, d: v.d };
  if (v.p !== undefined || v.piv !== undefined) {
    if (!isB64(v.piv, IV_LENGTH) || !isB64(v.p, MAX_PREVIEW)) return null;
    sealed.piv = v.piv;
    sealed.p = v.p;
  }
  return sealed;
}

/** Боосон түлхүүрүүд { deviceId: wrap } — буруу бол null */
export function parseWraps(value: unknown): Wraps | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value as Record<string, unknown>);
  if (!entries.length || entries.length > MAX_WRAPS) return null;
  const wraps: Wraps = {};
  for (const [id, wrap] of entries) {
    if (!OBJECT_ID.test(id) || typeof wrap !== "string" || wrap.length !== WRAP_LENGTH || !B64.test(wrap)) return null;
    wraps[id] = wrap;
  }
  return wraps;
}

/**
 * Илгээгчийн боосон түлхүүрүүдийг одоогийн жагсаалттай тулгана: хувилбар нь өөр, эсвэл түлхүүртэй аль нэг
 * төхөөрөмжид боогоогүй бол null (илгээгч жагсаалтыг дахин авч боох ёстой). Жагсаалтад байхгүй төхөөрөмжийнхийг хасна.
 */
export function matchWraps(set: KeySet, ver: unknown, wraps: Wraps): Wraps | null {
  if (ver !== set.ver) return null;
  const kept: Wraps = {};
  for (const d of set.devices) {
    if (!wraps[d.id]) return null;
    kept[d.id] = wraps[d.id];
  }
  return kept;
}

/** Мэдэгдэл, чатын жагсаалтад: энэ төхөөрөмжид шифрлэгдсэн товч (боогдоогүй бол undefined) */
export function previewFor(
  doc: { enc?: Sealed | null; keys?: Wraps | null },
  deviceId: string,
  pre?: string
): SealedPreview | undefined {
  const k = doc.keys?.[deviceId];
  if (!doc.enc?.p || !doc.enc.piv || !k) return undefined;
  return { k, iv: doc.enc.piv, d: doc.enc.p, ...(pre ? { pre } : {}) };
}

/**
 * Төхөөрөмж шинэ түлхүүртэй болсон (хуучныг нь утаснаас арилгасан г.м): хуучин түлхүүрт боосон, хараахан аваагүй
 * зурвасуудыг хүлээлтэд (waiting) шилжүүлнэ — бусад төхөөрөмж шинэ түлхүүрт дахин боож өгнө.
 */
export async function rekeyDevice(deviceId: string) {
  const field = `keys.${deviceId}`;
  await ChatMessage.updateMany(
    { [field]: { $exists: true }, gotBy: { $ne: deviceId } },
    { $unset: { [field]: 1 }, $addToSet: { waiting: deviceId } }
  );
}

export const KEYS_CHANGED = 412;

/**
 * Илгээх зурвасын шифрлэлтийг шалгана. body: { enc, keys, ver } — оролцогчдын (participants) түлхүүртэй бүх
 * төхөөрөмжид боосон байх ёстой; жагсаалт өөрчлөгдсөн бол 412 + шинэ жагсаалт (апп дахин боож илгээнэ).
 * Шифрлээгүй зурвасыг хүлээж авахгүй (хуучин хуудас — дахин ачаалах). receivers — файлыг татах хүмүүс.
 */
export async function sealedFromBody(
  body: Record<string, unknown> | null,
  participants: string[],
  receivers: string[],
  myDevice: string
): Promise<{ error: NextResponse } | { enc: Sealed; keys: Wraps; waiting: string[]; fileDevices: string[] }> {
  if (!body?.enc) {
    return {
      error: NextResponse.json(
        { error: "Апп шинэчлэгдсэн — хуудсаа дахин ачаалаад (аппаа хаагаад нээгээд) дахин илгээнэ үү" },
        { status: 426 }
      ),
    };
  }
  const enc = parseSealed(body.enc);
  const wraps = parseWraps(body.keys);
  if (!enc || !wraps) return { error: NextResponse.json({ error: "Шифрлэгдсэн зурвас буруу байна" }, { status: 400 }) };
  const set = await deviceKeys(participants);
  const keys = matchWraps(set, body.ver, wraps);
  if (!keys) return { error: NextResponse.json({ error: "keys", ...publicKeySet(set) }, { status: KEYS_CHANGED }) };
  // Илгээж буй төхөөрөмж өөрөө түлхүүргүй (бүртгэл нь алга болсон) — апп түлхүүрээ дахин бүртгээд илгээнэ
  if (!keys[myDevice]) {
    return { error: NextResponse.json({ error: "keys", register: true, ...publicKeySet(set) }, { status: KEYS_CHANGED }) };
  }
  const receiving = new Set(receivers);
  const fileDevices = [...set.devices, ...set.waiting].filter((d) => receiving.has(d.userId)).map((d) => d.id);
  return { enc, keys, waiting: set.waiting.map((d) => d.id), fileDevices };
}

/** Энэ төхөөрөмж уншиж болох зурвасууд: шифрлээгүй (хуучин), энэ төхөөрөмжид боосон, эсвэл боолт хүлээж буй */
export const readableBy = (deviceId: string) => ({
  $or: [{ enc: { $exists: false } }, { [`keys.${deviceId}`]: { $exists: true } }, { waiting: deviceId }],
});

/** Зурвасыг уншихад хэрэгтэй талбарууд — бусад төхөөрөмжийн боолтыг (бүлэгт олон зуу) татахгүй */
export const messageFields = (deviceId: string) => ({
  sender: 1,
  recipient: 1,
  group: 1,
  text: 1,
  file: 1,
  ephemeral: 1,
  readAt: 1,
  createdAt: 1,
  enc: 1,
  [`keys.${deviceId}`]: 1,
});

/**
 * Утсанд өгөх шифрлэгдсэн хэсэг: { enc: { iv, d, k } } — k нь энэ төхөөрөмжид боосон түлхүүр; боолт хүлээж буй бол
 * { locked: true }. Файлын нэр, төрөл шифрлэгдсэн агуулга дотор — энд зөвхөн id.
 */
export function sealedForClient(m: { enc?: Sealed | null; keys?: Wraps | null; file?: { id: string } | null }, deviceId: string) {
  if (!m.enc) return null;
  const k = m.keys?.[deviceId];
  return {
    text: "",
    ...(k ? { enc: { iv: m.enc.iv, d: m.enc.d, k } } : { locked: true }),
    ...(m.file ? { file: { id: m.file.id } } : {}),
  };
}

/** Мэдэгдэлд — шифрлэгдсэн зурвасын товч тайлагдаагүй үед харагдах текст */
export const SEALED_PREVIEW = "Шинэ зурвас";
