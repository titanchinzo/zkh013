import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import ChatMessage from "@/lib/models/ChatMessage";
import Device from "@/lib/models/Device";
import { getChatUser } from "@/lib/chat";
import { groupOf } from "@/lib/chat-group";
import { parseWraps } from "@/lib/chat-keys";

// Дахин боолт: зурвас илгээх үед аппаа хараахан нээгээгүй (түлхүүргүй) байсан төхөөрөмж түлхүүртэй болмогц, уг
// зурвасын түлхүүр боогдсон төхөөрөмж (илгээгчийн эсвэл хүлээн авагчийн аль нэг) түүнийг шинэ төхөөрөмжид боож өгнө.
// Сервер түлхүүрийг өөрөө харахгүй — зөвхөн боосон хувийг дамжуулна. Апп нээлттэй үед минут тутам асууна.

const LIMIT = 100;

type WaitingDoc = { _id: unknown; waiting: string[]; keys?: Record<string, string> };

/** Энэ төхөөрөмжийн оролцсон (уншиж чаддаг) зурвасууд */
async function mineFilter(me: string, group: string | undefined, device: string) {
  const myGroup = await groupOf(group);
  return {
    waiting: { $exists: true, $ne: [] },
    [`keys.${device}`]: { $exists: true },
    $or: [{ sender: me }, { recipient: me }, ...(myGroup ? [{ group: myGroup.id }] : [])],
  };
}

/** Боолт хүлээж буй, одоо түлхүүртэй болсон төхөөрөмжүүд → [{ id, k (миний боолт), devices: [{ id, key, kid }] }] */
export async function GET() {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person } = auth;
  const docs = await ChatMessage.find(await mineFilter(me, person.group, device))
    .select({ waiting: 1, [`keys.${device}`]: 1 })
    .sort({ _id: 1 })
    .limit(LIMIT)
    .lean<WaitingDoc[]>();
  if (!docs.length) return NextResponse.json({ items: [] });
  const ids = [...new Set(docs.flatMap((d) => d.waiting))].filter((id) => isValidObjectId(id));
  const ready = await Device.find({ _id: { $in: ids }, status: "approved", publicKey: { $type: "string" } })
    .select("publicKey keyId")
    .lean<{ _id: unknown; publicKey: string; keyId: string }[]>();
  const keyOf = new Map(ready.map((d) => [String(d._id), d]));
  const items = docs.flatMap((d) => {
    const devices = d.waiting.flatMap((id) => {
      const k = keyOf.get(id);
      return k ? [{ id, key: k.publicKey, kid: k.keyId }] : [];
    });
    const k = d.keys?.[device];
    return devices.length && k ? [{ id: String(d._id), k, devices }] : [];
  });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * Дахин боосон түлхүүрүүд. body: { items: [{ id, keys: { deviceId: wrap }, kids: { deviceId: keyId } }] } — kids:
 * боохдоо ашигласан түлхүүрийн тэмдэг (тэр хооронд төхөөрөмж түлхүүрээ сольсон бол хүлээж авахгүй).
 */
export async function POST(req: NextRequest) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person } = auth;
  const body = await req.json().catch(() => null);
  const items: unknown[] = Array.isArray(body?.items) ? body.items.slice(0, LIMIT) : [];
  const filter = await mineFilter(me, person.group, device);
  let done = 0;
  for (const raw of items) {
    const item = (raw ?? {}) as { id?: unknown; keys?: unknown; kids?: unknown };
    const wraps = parseWraps(item.keys);
    const kids = (item.kids ?? {}) as Record<string, unknown>;
    if (typeof item.id !== "string" || !isValidObjectId(item.id) || !wraps) continue;
    const ids = Object.keys(wraps);
    const current = await Device.find({ _id: { $in: ids }, status: "approved" })
      .select("keyId")
      .lean<{ _id: unknown; keyId?: string }[]>();
    const valid = current.filter((d) => d.keyId && kids[String(d._id)] === d.keyId).map((d) => String(d._id));
    if (!valid.length) continue;
    const set = Object.fromEntries(valid.map((id) => [`keys.${id}`, wraps[id]]));
    const res = await ChatMessage.updateOne(
      { ...filter, _id: item.id, waiting: { $in: valid } },
      { $set: set, $pull: { waiting: { $in: valid } } }
    );
    done += res.modifiedCount;
  }
  return NextResponse.json({ done });
}
