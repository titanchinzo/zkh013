import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { getActor } from "@/lib/actor";
import { changedFields, logActivity } from "@/lib/activity-server";
import { readDraft } from "@/lib/chatbot-server";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatbotAnswer } from "@/lib/models/Chatbot";
import { handlesMessages } from "@/lib/roles";

type Context = { params: Promise<{ id: string }> };
const LABELS = { question: "асуулт", keywords: "түлхүүр үг", answer: "хариулт", link: "холбоос", suggested: "товч болгох" };
const missing = () => NextResponse.json({ error: "Энэ хариулт олдсонгүй. Хуудсыг дахин нээнэ үү." }, { status: 404 });

async function guard(params: Context["params"]) {
  const me = await getActor();
  if (!me || !handlesMessages(me.role)) return { error: NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 }) };
  const { id } = await params;
  if (!isValidObjectId(id)) return { error: missing() };
  await connectToDatabase();
  return { me, id };
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const g = await guard(params);
  if (g.error) return g.error;
  const result = readDraft(await req.json().catch(() => null));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  const before = await ChatbotAnswer.findByIdAndUpdate(g.id, result.draft).lean();
  if (!before) return missing();
  const changed = changedFields(before, result.draft, LABELS);
  if (changed) await logActivity(g.me, "chatbot.edit", result.draft.question, changed);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const g = await guard(params);
  if (g.error) return g.error;
  const deleted = await ChatbotAnswer.findByIdAndDelete(g.id).lean();
  if (deleted) await logActivity(g.me, "chatbot.delete", deleted.question);
  return NextResponse.json({ ok: true });
}
