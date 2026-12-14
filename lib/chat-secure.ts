// Чатын шифрлэлтийг апп-д холбох (зөвхөн хөтөч): зурвас шифрлэж илгээх, ирсэн зурвасыг тайлах, жагсаалт/мэдэгдлийн
// товчийг тайлах, түлхүүргүй байсан төхөөрөмжүүдэд дахин боож өгөх. Криптографи — lib/chat-crypto.ts, сервер —
// lib/chat-keys.ts.

import {
  chatKey,
  ensureDeviceKey,
  openMessage,
  openPreview,
  rewrap,
  sealMessage,
  type DeviceKey,
  type FilePayload,
  type Sealed,
  type SealedPreview,
} from "@/lib/chat-crypto";
import { isGroupChat, previewText } from "@/lib/chat-shared";

type KeySet = { devices: DeviceKey[]; ver: string; at: number };
const keySets = new Map<string, KeySet>();
// Оролцогчдын түлхүүрийн жагсаалтыг ийм хугацаанд дахин асуухгүй (өөрчлөгдсөн бол сервер 412-оор шинийг өгнө)
const KEYS_TTL = 5 * 60_000;

async function keysFor(chatId: string, fresh: boolean): Promise<KeySet> {
  const cached = keySets.get(chatId);
  if (cached && !fresh && Date.now() - cached.at < KEYS_TTL) return cached;
  const res = await fetch(`/api/app/chat/keys?chat=${encodeURIComponent(chatId)}`, { cache: "no-store" });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Шифрлэлтийн түлхүүр авч чадсангүй");
  const body: { devices: DeviceKey[]; ver: string } = await res.json();
  const set = { ...body, at: Date.now() };
  keySets.set(chatId, set);
  return set;
}

export type SealedContent = { text: string; file?: FilePayload; ephemeral?: boolean; fileId?: string };

/**
 * Зурвасыг шифрлэж илгээнэ (POST api). Оролцогчдын төхөөрөмжийн жагсаалт өөрчлөгдсөн бол (412) шинэ жагсаалтаар
 * дахин шифрлэж илгээнэ. Сүлжээгүй бол null.
 */
export async function postSealed(api: string, me: string, chatId: string, content: SealedContent): Promise<Response | null> {
  await ensureDeviceKey(me);
  let set = await keysFor(chatId, false);
  for (let attempt = 0; ; attempt++) {
    const payload = { v: 1 as const, s: me, c: chatKey(me, chatId), t: content.text, ...(content.file ? { f: content.file } : {}) };
    const preview = content.ephemeral
      ? null
      : previewText({ text: content.text, file: content.file ? { name: content.file.name, type: content.file.type } : null }).slice(0, 140);
    const { enc, keys } = await sealMessage(payload, preview, set.devices);
    const res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enc, keys, ver: set.ver, ephemeral: content.ephemeral === true, fileId: content.fileId }),
    }).catch(() => null);
    if (res?.status !== 412 || attempt >= 2) return res;
    const body: { devices?: DeviceKey[]; ver?: string; register?: boolean } | null = await res.json().catch(() => null);
    if (body?.register) {
      // Сервер энэ төхөөрөмжийн түлхүүрийг мэдэхгүй байна — дахин бүртгээд шинэ жагсаалт авна
      await ensureDeviceKey(me, null);
      set = await keysFor(chatId, true);
    } else if (body?.devices && body.ver) {
      set = { devices: body.devices, ver: body.ver, at: Date.now() };
      keySets.set(chatId, set);
    } else return res;
  }
}

// Серверээс ирсэн зурвасын шифрлэгдсэн хэсэг (lib/chat-keys.ts sealedForClient)
type Incoming = {
  mine: boolean;
  text: string;
  enc?: Sealed & { k: string };
  locked?: boolean;
  file?: { id: string; name?: string; size?: number; type?: string };
  from?: { userId: string; name: string };
};

// Тайлсан зурвас: locked — энэ төхөөрөмжид хараахан боогдоогүй (дахин боолт хүлээж байна), broken — тайлж чадсангүй
export type Opened<T> = Omit<T, "enc"> & {
  text: string;
  locked?: boolean;
  broken?: boolean;
  file?: { id: string; name: string; size: number; type: string; k?: string; n?: string };
};

/** Ирсэн зурвасыг тайлна; шифрлээгүй (хуучин) зурвасыг хэвээр */
export async function openIncoming<T extends Incoming>(me: string, chatId: string, m: T): Promise<Opened<T>> {
  if (!m.enc && !m.locked) return m as Opened<T>;
  const rest = { ...m };
  delete rest.enc;
  if (m.locked || !m.enc) return { ...rest, text: "", locked: true, file: undefined } as Opened<T>;
  const sender = m.mine ? me : isGroupChat(chatId) ? (m.from?.userId ?? "") : chatId;
  try {
    const payload = await openMessage(me, m.enc, { s: sender, c: chatKey(me, chatId) });
    const f = payload.f;
    return {
      ...rest,
      locked: undefined,
      text: payload.t,
      file: f && m.file ? { id: m.file.id, name: f.name, size: f.size, type: f.type, k: f.k, n: f.n } : undefined,
    } as Opened<T>;
  } catch {
    return { ...rest, text: "", broken: true, locked: undefined, file: undefined } as Opened<T>;
  }
}

/** Жагсаалтын товч (pending.secret) — тайлж чадвал текстийг нь, үгүй бол серверийн текст («Шинэ зурвас») */
export async function openPending<T extends { text: string; secret?: SealedPreview }>(me: string, pending: T): Promise<T> {
  if (!pending.secret) return pending;
  try {
    return { ...pending, text: await openPreview(me, pending.secret) };
  } catch {
    return pending;
  }
}

type RewrapItem = { id: string; k: string; devices: (DeviceKey & { kid: string })[] };

let rewrapping = false;
/**
 * Миний уншиж чаддаг (түлхүүр нь надад боогдсон) зурвасуудыг түлхүүргүй байсан, одоо түлхүүртэй болсон
 * төхөөрөмжүүдэд дахин боож өгнө. Апп нээлттэй үед тогтмол дуудна.
 */
export async function rewrapPending(me: string) {
  if (rewrapping) return;
  rewrapping = true;
  try {
    const res = await fetch("/api/app/chat/rewrap", { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    const { items }: { items: RewrapItem[] } = await res.json();
    if (!items?.length) return;
    const done = [];
    for (const item of items) {
      try {
        const keys = await rewrap(me, item.k, item.devices);
        done.push({ id: item.id, keys, kids: Object.fromEntries(item.devices.map((d) => [d.id, d.kid])) });
      } catch {
        // Энэ төхөөрөмж тайлж чадахгүй (түлхүүр солигдсон г.м) — өөр төхөөрөмж боож өгнө
      }
    }
    if (done.length) {
      await fetch("/api/app/chat/rewrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: done }),
      }).catch(() => null);
    }
  } finally {
    rewrapping = false;
  }
}
