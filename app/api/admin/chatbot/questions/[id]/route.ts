import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatbotQuestion } from "@/lib/models/Chatbot";
import { handlesMessages } from "@/lib/roles";

/** Бэлэн хариултгүй асуултыг жагсаалтаас хасах */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getActor();
  if (!me || !handlesMessages(me.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  await connectToDatabase();
  const deleted = await ChatbotQuestion.findByIdAndDelete((await params).id).lean<{ text: string }>();
  if (deleted) await logActivity(me, "chatbot.dismiss", deleted.text);
  return NextResponse.json({ ok: true });
}
