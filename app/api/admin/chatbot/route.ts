import { NextRequest, NextResponse } from "next/server";
import { getActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { CHATBOT_MAX_PER_DAY, CHATBOT_MODELS } from "@/lib/chatbot";
import { readDraft, readSettings, saveChatbotSettings } from "@/lib/chatbot-server";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatbotAnswer, ChatbotQuestion } from "@/lib/models/Chatbot";
import { handlesMessages } from "@/lib/roles";

const refused = () => NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });

/** Бэлэн хариулт нэмэх — иргэдийн зурвасыг хариуцдаг хүмүүс. from — аль хариултгүй асуултаас (жагсаалтаас нь хасна) */
export async function POST(req: NextRequest) {
  const me = await getActor();
  if (!me || !handlesMessages(me.role)) return refused();
  const body = await req.json().catch(() => null);
  const result = readDraft(body);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  await connectToDatabase();
  await ChatbotAnswer.create(result.draft);
  if (typeof body.from === "string") await ChatbotQuestion.deleteOne({ _id: body.from });
  await logActivity(me, "chatbot.create", result.draft.question);
  return NextResponse.json({ ok: true });
}

/** Хиймэл оюуны тохиргоо — зардалтай тул зөвхөн админ */
export async function PATCH(req: NextRequest) {
  const me = await getActor();
  if (me?.role !== "admin") return refused();
  const settings = readSettings(await req.json().catch(() => null));
  if (!settings) return NextResponse.json({ error: `Өдрийн хязгаар 1–${CHATBOT_MAX_PER_DAY} хооронд байна` }, { status: 400 });
  await saveChatbotSettings(settings, me.userId);
  await logActivity(
    me,
    "chatbot.settings",
    settings.ai ? "Асаалттай" : "Унтраалттай",
    CHATBOT_MODELS[settings.model].label,
    `Өдөрт ${settings.perDay} асуулт хүртэл`
  );
  return NextResponse.json({ ok: true });
}
