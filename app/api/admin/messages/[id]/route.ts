import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import ContactMessage from "@/lib/models/ContactMessage";
import { getActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { handlesMessages } from "@/lib/roles";

async function guard(params: Promise<{ id: string }>) {
  const me = await getActor();
  if (!me || !handlesMessages(me.role)) return { error: NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 }) };
  const { id } = await params;
  if (!isValidObjectId(id)) return { error: NextResponse.json({ error: "Олдсонгүй" }, { status: 404 }) };
  await connectToDatabase();
  return { me, id };
}

const sender = (message: { name: string }) => `Илгээсэн: ${message.name}`;

/** Уншсан/уншаагүй болгох. body: { read: boolean } */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const { read } = (await req.json().catch(() => null)) ?? {};
  if (typeof read !== "boolean") return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  const before = await ContactMessage.findByIdAndUpdate(g.id, { read }).lean();
  if (!before) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  if (before.read !== read) await logActivity(g.me, read ? "messages.read" : "messages.unread", before.subject, sender(before));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const deleted = await ContactMessage.findByIdAndDelete(g.id).lean();
  if (deleted) await logActivity(g.me, "messages.delete", deleted.subject, sender(deleted), !deleted.read && "Уншаагүй байсан");
  return NextResponse.json({ ok: true });
}
