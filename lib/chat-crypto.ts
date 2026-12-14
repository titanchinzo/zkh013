// Чатын төгсгөл хоорондын шифрлэлт (зөвхөн хөтөч, утас, компьютерийн апп дээр). Сервер зурвас, файлын агуулгыг
// уншиж чадахгүй — зөвхөн шифрлэгдсэн өгөгдөл, нийтийн түлхүүр хадгална.
//
// Түлхүүр: төхөөрөмж бүр (утас, компьютер) апп дотроо RSA-OAEP 3072 (SHA-256) хос түлхүүр үүсгэнэ. Нууц түлхүүр
// гаргаж авах боломжгүй (extractable: false) CryptoKey хэлбэрээр зөвхөн тэр төхөөрөмжийн IndexedDB-д хадгалагдана;
// нийтийн түлхүүрийг серверт (Device.publicKey) өгнө.
// Зурвас: зурвас бүрт санамсаргүй AES-256-GCM түлхүүр; агуулгыг (текст, файлын нэр, төрөл, файлын түлхүүр) түүгээр
// шифрлээд, AES түлхүүрийг хүлээн авагч(ид)-ын болон өөрийн БҮХ төхөөрөмжийн нийтийн түлхүүрээр тус тусад нь
// боож (wrap) илгээнэ. Мэдэгдэл, чатын жагсаалтад харагдах товчийг (preview) мөн тэр түлхүүрээр тусад нь шифрлэнэ.
// Файл: файл бүрт санамсаргүй AES-256-GCM түлхүүр; 4MB-ын хэсэг бүрийг тусад нь шифрлэж (IV = 8 байт санамсаргүй +
// хэсгийн дугаар) оруулна. Файлын түлхүүр зурвасын шифрлэгдсэн агуулга дотор явна.
// Зурвас доторх илгээгч (s), чат (c) — сервер шифрлэгдсэн зурвасыг өөр чат руу хуулж тавьсныг илрүүлнэ.

export const RSA_PARAMS: RsaHashedKeyGenParams = {
  name: "RSA-OAEP",
  modulusLength: 3072,
  publicExponent: new Uint8Array([1, 0, 1]),
  hash: "SHA-256",
};
const RSA_IMPORT: RsaHashedImportParams = { name: "RSA-OAEP", hash: "SHA-256" };

// Сервертэй ижил (lib/storage.ts CHUNK_BYTES): шифрлэгдсэн файлын хэсэг бүр яг ийм хэмжээтэй (сүүлийнхээс бусад)
export const SEALED_CHUNK = 4 * 1024 * 1024;
const TAG = 16;
const PLAIN_CHUNK = SEALED_CHUNK - TAG;

/** Шифрлэсний дараах файлын хэмжээ — хэсэг бүрт 16 байт (GCM tag) нэмэгдэнэ */
export const sealedSize = (size: number) => size + TAG * Math.max(1, Math.ceil(size / PLAIN_CHUNK));

// --- base64 ---

export function toB64(data: ArrayBuffer | Uint8Array): string {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromB64(value: string): Uint8Array<ArrayBuffer> {
  const s = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(s.length));
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

const utf8 = new TextEncoder();
const fromUtf8 = new TextDecoder();
const random = (n: number) => crypto.getRandomValues(new Uint8Array(new ArrayBuffer(n)));

/** Нийтийн түлхүүрийн товч таних тэмдэг — SPKI-ийн SHA-256-ийн эхний 16 hex (сервер ижлээр тооцно) */
export async function keyIdOf(spkiB64: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", fromB64(spkiB64)));
  return [...hash.subarray(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// --- Төхөөрөмжийн түлхүүр (IndexedDB) ---

// public/sw.js мэдэгдлийг тайлахдаа мөн уншина — нэр, бүтцийг хамт өөрчилнө
const KEY_DB = "zkh013-keys";
const KEY_STORE = "keys";
const CURRENT = "current";
type KeyRecord = { slot: string; me: string; privateKey: CryptoKey; publicKey: string; id: string };

let opening: Promise<IDBDatabase | null> | null = null;
function openKeyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  opening ??= new Promise((resolve) => {
    try {
      const request = indexedDB.open(KEY_DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(KEY_STORE)) request.result.createObjectStore(KEY_STORE, { keyPath: "slot" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return opening;
}

async function keyStore<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await openKeyDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(KEY_STORE, mode);
      const request = work(tx.objectStore(KEY_STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => resolve(undefined);
      tx.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

// IndexedDB ажиллахгүй бол (хувийн горим г.м) энэ хуудсыг нээлттэй байх хугацаанд санах ойд
let memoryKey: KeyRecord | null = null;
// Энэ хуудсанд ачаалсан түлхүүр; серверт бүртгэгдсэн түлхүүр
let loaded: { me: string; promise: Promise<KeyRecord> } | null = null;
let registered: { me: string; id: string } | null = null;

async function storedKey(me: string): Promise<KeyRecord | null> {
  const record = (await keyStore("readonly", (s) => s.get(CURRENT) as IDBRequest<KeyRecord>)) ?? memoryKey;
  return record && record.me === me && record.privateKey ? record : null;
}

async function createKey(me: string): Promise<KeyRecord> {
  const pair = await crypto.subtle.generateKey(RSA_PARAMS, false, ["encrypt", "decrypt"]);
  const publicKey = toB64(await crypto.subtle.exportKey("spki", pair.publicKey));
  const record: KeyRecord = { slot: CURRENT, me, privateKey: pair.privateKey, publicKey, id: await keyIdOf(publicKey) };
  // Өмнөх (өөр хүний) түлхүүрийг солино — нэг төхөөрөмж нэг л түлхүүртэй
  const saved = await keyStore("readwrite", (s) => s.put(record));
  memoryKey = saved === undefined ? record : null;
  return record;
}

/** Олон таб зэрэг нээгдэхэд хоёр өөр түлхүүр үүсгэхгүй */
function exclusive<T>(work: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  return locks ? (locks.request("zkh013-device-key", work) as Promise<T>) : work();
}

/** Энэ төхөөрөмж дээрх түлхүүр — байхгүй бол үүсгэнэ (серверт бүртгэхгүй) */
function localKey(me: string): Promise<KeyRecord> {
  if (loaded?.me === me) return loaded.promise;
  const promise = exclusive(async () => (await storedKey(me)) ?? (await createKey(me)));
  loaded = { me, promise };
  promise.catch(() => {
    if (loaded?.promise === promise) loaded = null;
  });
  return promise;
}

/**
 * Энэ төхөөрөмжийн түлхүүр — байхгүй бол үүсгэнэ; сервер мэдэх түлхүүр (serverKeyId) өөр бол нийтийн түлхүүрийг
 * серверт өгнө. serverKeyId === undefined — серверээс асуугаагүй (энэ хуудсанд бүртгээгүй бол бүртгэнэ).
 * true — сервер дээр өөр (хуучин) түлхүүр байсныг сольсон: хуучинд боосон зурвасууд дахин боолт хүлээнэ.
 */
export async function ensureDeviceKey(me: string, serverKeyId?: string | null): Promise<boolean> {
  const record = await localKey(me);
  const known = serverKeyId === undefined ? (registered?.me === me ? registered.id : null) : serverKeyId;
  let rekeyed = false;
  if (record.id !== known) {
    const res = await fetch("/api/app/device/key", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicKey: record.publicKey }),
    }).catch(() => null);
    if (!res?.ok) throw new Error("Шифрлэлтийн түлхүүрийг серверт бүртгэж чадсангүй — дахин оролдоно уу");
    rekeyed = (await res.json().catch(() => null))?.rekeyed === true;
  }
  registered = { me, id: record.id };
  return rekeyed;
}

/** Тайлахад: энэ төхөөрөмж дээр байгаа түлхүүр (шинээр үүсгэхгүй) */
async function privateKeyOf(me: string): Promise<CryptoKey> {
  const record = loaded?.me === me ? await loaded.promise.catch(() => null) : await storedKey(me);
  if (!record) throw new Error("Энэ төхөөрөмжид шифрлэлтийн түлхүүр алга");
  return record.privateKey;
}

/** Төхөөрөмжийн түлхүүрийг устгана (төхөөрөмжийг хүчингүй болгосон, чатын түүх арилсан үед) */
export async function forgetDeviceKey() {
  memoryKey = null;
  loaded = null;
  registered = null;
  await keyStore("readwrite", (s) => s.delete(CURRENT));
}

// --- Зурвас ---

export type DeviceKey = { id: string; key: string };
export type Sealed = { iv: string; d: string; piv?: string; p?: string };
export type Wraps = Record<string, string>;
export type FilePayload = { name: string; type: string; size: number; k: string; n: string };
// v — хувилбар; s — илгээгчийн userId; c — чатын id (хүний чат: хүлээн авагчийн userId биш, хосын түлхүүр — chatKey)
export type MessagePayload = { v: 1; s: string; c: string; t: string; f?: FilePayload };

/** Хоёр хүний чатыг хоёр талаас ижлээр нэрлэнэ; бүлгийн чат — "g:<id>" */
export const chatKey = (a: string, b: string) => (b.startsWith("g:") ? b : [a, b].sort().join("|"));

const publicKeys = new Map<string, Promise<CryptoKey>>();
function importPublic(spkiB64: string): Promise<CryptoKey> {
  let key = publicKeys.get(spkiB64);
  if (!key) {
    key = crypto.subtle.importKey("spki", fromB64(spkiB64), RSA_IMPORT, false, ["encrypt"]);
    publicKeys.set(spkiB64, key);
    key.catch(() => publicKeys.delete(spkiB64));
  }
  return key;
}

const aesKey = (raw: Uint8Array<ArrayBuffer>, usage: KeyUsage[]) => crypto.subtle.importKey("raw", raw, "AES-GCM", false, usage);

async function wrapFor(raw: Uint8Array<ArrayBuffer>, devices: DeviceKey[]): Promise<Wraps> {
  const entries = await Promise.all(
    devices.map(async (d) => [d.id, toB64(await crypto.subtle.encrypt(RSA_IMPORT, await importPublic(d.key), raw))] as const)
  );
  return Object.fromEntries(entries);
}

async function unwrap(me: string, wrapped: string): Promise<Uint8Array<ArrayBuffer>> {
  const privateKey = await privateKeyOf(me);
  return new Uint8Array(await crypto.subtle.decrypt(RSA_IMPORT, privateKey, fromB64(wrapped)));
}

/** Зурвасыг шифрлэнэ: агуулга, товч (мэдэгдэлд; null — товчгүй), төхөөрөмж бүрт боосон түлхүүр */
export async function sealMessage(payload: MessagePayload, preview: string | null, devices: DeviceKey[]) {
  const raw = random(32);
  const key = await aesKey(raw, ["encrypt"]);
  const iv = random(12);
  const enc: Sealed = {
    iv: toB64(iv),
    d: toB64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, utf8.encode(JSON.stringify(payload)))),
  };
  if (preview) {
    const piv = random(12);
    enc.piv = toB64(piv);
    enc.p = toB64(await crypto.subtle.encrypt({ name: "AES-GCM", iv: piv }, key, utf8.encode(preview)));
  }
  return { enc, keys: await wrapFor(raw, devices) };
}

/** Энэ төхөөрөмжид боосон түлхүүрээр зурвасыг тайлна (алдаатай, өөр чатынх бол алдаа шиднэ) */
export async function openMessage(me: string, sealed: Sealed & { k: string }, expect: { s: string; c: string }): Promise<MessagePayload> {
  const key = await aesKey(await unwrap(me, sealed.k), ["decrypt"]);
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(sealed.iv) }, key, fromB64(sealed.d));
  const payload = JSON.parse(fromUtf8.decode(plain)) as MessagePayload;
  if (payload?.v !== 1 || payload.s !== expect.s || payload.c !== expect.c || typeof payload.t !== "string") {
    throw new Error("Зурвас энэ чатынх биш байна");
  }
  return payload;
}

// Мэдэгдэл, чатын жагсаалтад: k — энэ төхөөрөмжид боосон түлхүүр, iv, d — шифрлэгдсэн товч, pre — өмнө нь нэмэх
// нээлттэй текст (бүлгийн чатад илгээгчийн нэр)
export type SealedPreview = { k: string; iv: string; d: string; pre?: string };

const previews = new Map<string, string>();
/** Товчийг тайлна (нэг товчийг дахин тайлахгүй) */
export async function openPreview(me: string, secret: SealedPreview): Promise<string> {
  const cacheKey = `${secret.k.slice(0, 24)}${secret.d}`;
  let text = previews.get(cacheKey);
  if (text === undefined) {
    const key = await aesKey(await unwrap(me, secret.k), ["decrypt"]);
    text = fromUtf8.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(secret.iv) }, key, fromB64(secret.d)));
    if (previews.size > 500) previews.clear();
    previews.set(cacheKey, text);
  }
  return `${secret.pre ?? ""}${text}`;
}

/** Өөрт боосон түлхүүрийг шинэ төхөөрөмжүүдэд дахин боож өгнө (түлхүүргүй байсан төхөөрөмж түлхүүртэй болоход) */
export async function rewrap(me: string, wrapped: string, devices: DeviceKey[]): Promise<Wraps> {
  return wrapFor(await unwrap(me, wrapped), devices);
}

// --- Файл ---

export type FileKey = { key: CryptoKey; raw: string; nonce: Uint8Array<ArrayBuffer> };

export async function newFileKey(): Promise<FileKey> {
  const raw = random(32);
  return { key: await aesKey(raw, ["encrypt"]), raw: toB64(raw), nonce: random(8) };
}

function chunkIv(nonce: Uint8Array, index: number) {
  const iv = new Uint8Array(new ArrayBuffer(12));
  iv.set(nonce.subarray(0, 8));
  new DataView(iv.buffer).setUint32(8, index);
  return iv;
}

/** Файлын index дэх хэсгийг (PLAIN_CHUNK байт хүртэл) шифрлэнэ — шифрлэгдсэн нь SEALED_CHUNK хүртэл байт */
export async function sealFileChunk(file: Blob, fk: FileKey, index: number): Promise<ArrayBuffer> {
  const plain = await file.slice(index * PLAIN_CHUNK, Math.min((index + 1) * PLAIN_CHUNK, file.size)).arrayBuffer();
  return crypto.subtle.encrypt({ name: "AES-GCM", iv: chunkIv(fk.nonce, index) }, fk.key, plain);
}

// Тайлсан хэсгүүдийг ийм хэмжээ хуримтлагдах бүрд Blob болгоно — хөтөч том файлыг санах ойд биш дискэнд хадгалж чадна
const FLUSH_BYTES = 64 * 1024 * 1024;

/**
 * Шифрлэгдсэн файлыг татаж тайлна. onProgress — 0…1. Хэмжээ таарахгүй (дутуу татагдсан), хэсэг өөрчлөгдсөн бол
 * алдаа шиднэ.
 */
export async function openSealedFile(
  res: Response,
  file: { size: number; type: string; k: string; n: string },
  onProgress?: (part: number) => void
): Promise<Blob> {
  if (!res.body) throw new Error("Файл хоосон байна");
  const key = await aesKey(fromB64(file.k), ["decrypt"]);
  const nonce = fromB64(file.n);
  const reader = res.body.getReader();
  let blob = new Blob([], { type: file.type });
  let parts: BlobPart[] = [];
  let partBytes = 0;
  let plainBytes = 0;
  let index = 0;
  let buffer = new Uint8Array(new ArrayBuffer(SEALED_CHUNK));
  let filled = 0;

  const flush = async (last: boolean) => {
    if (filled) {
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: chunkIv(nonce, index) }, key, buffer.subarray(0, filled));
      index++;
      parts.push(plain);
      partBytes += plain.byteLength;
      plainBytes += plain.byteLength;
      buffer = new Uint8Array(new ArrayBuffer(SEALED_CHUNK));
      filled = 0;
      onProgress?.(Math.min(1, plainBytes / file.size));
    }
    if (partBytes >= FLUSH_BYTES || (last && parts.length)) {
      blob = new Blob([blob, ...parts], { type: file.type });
      parts = [];
      partBytes = 0;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    let at = 0;
    while (at < value.length) {
      const take = Math.min(value.length - at, SEALED_CHUNK - filled);
      buffer.set(value.subarray(at, at + take), filled);
      filled += take;
      at += take;
      if (filled === SEALED_CHUNK) await flush(false);
    }
  }
  await flush(true);
  if (plainBytes !== file.size) throw new Error("Файл бүрэн татагдсангүй");
  return blob;
}
