import { NextRequest, NextResponse } from "next/server";
import { CHATBOT_LIMITS, findAnswers, type ChatbotEntry, type ChatbotReply } from "@/lib/chatbot";
import { askClaude, chatbotAiReady } from "@/lib/chatbot-ai";
import { getChatbotEntries, getChatbotSettings, rememberQuestion, takeChatbotTurn } from "@/lib/chatbot-server";
import { CONTACT } from "@/lib/contact";

// Сайтын чатбот — нэвтрээгүй зочдод нээлттэй. Нэг хүнээс нэг цагт хэдэн асуулт авахыг санах ойд тоолно (хаягийг хадгалахгүй);
// хиймэл оюуны өдрийн нийт хязгаар санд байдаг тул дахин асаахад тэглэгдэхгүй (lib/chatbot-server.ts)
const HOUR = 60 * 60 * 1000;
const PER_HOUR = { any: 60, ai: 12 };
// Хиймэл оюунтай үед бэлэн хариулт асуултын утга бүхий үгсийн багадаа хагасыг таньсан байх ёстой
const SURE = 0.5;

type Counter = { any: number; ai: number; until: number };
const store = globalThis as { __zkhChatbot?: Map<string, Counter> };
const counters = (store.__zkhChatbot ??= new Map());

function counterOf(req: NextRequest): Counter {
  const now = Date.now();
  if (counters.size > 1000) for (const [key, c] of counters) if (c.until < now) counters.delete(key);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  let counter = counters.get(ip);
  if (!counter || counter.until < now) counters.set(ip, (counter = { any: 0, ai: 0, until: now + HOUR }));
  return counter;
}

const brief = (entries: ChatbotEntry[]) => entries.slice(0, 3).map(({ id, question }) => ({ id, question }));
const ready = (entry: ChatbotEntry, related: ChatbotEntry[]) =>
  NextResponse.json({ source: "ready", answer: entry.answer, link: entry.link, suggestions: brief(related) } satisfies ChatbotReply);

/** Чатыг нээхэд: товч болж харагдах асуултууд, хиймэл оюун хариулж болох эсэх (мэдэгдэх ёстой) */
export async function GET() {
  const [entries, settings] = await Promise.all([getChatbotEntries(), getChatbotSettings()]);
  const suggestions = entries.filter((e) => e.suggested).map(({ id, question }) => ({ id, question }));
  return NextResponse.json({ suggestions, ai: settings.ai && chatbotAiReady() });
}

/** body: { id } — товч болсон асуулт; эсвэл { question, before? } — чөлөөтэй асуулт, өмнөх асуултууд */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const counter = counterOf(req);
  if (++counter.any > PER_HOUR.any) {
    return NextResponse.json({ error: "Хэт олон асуулт илгээлээ. Түр хүлээгээд дахин оролдоно уу." }, { status: 429 });
  }
  const entries = await getChatbotEntries();
  if (typeof body?.id === "string") {
    const entry = entries.find((e) => e.id === body.id);
    if (!entry) return NextResponse.json({ error: "Энэ асуулт өөрчлөгдсөн байна. Асуултаа бичнэ үү." }, { status: 404 });
    return ready(entry, []);
  }

  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) return NextResponse.json({ error: "Асуултаа бичнэ үү" }, { status: 400 });
  if (question.length > CHATBOT_LIMITS.question) return NextResponse.json({ error: "Асуулт хэт урт байна" }, { status: 400 });

  const found = findAnswers(question, entries);
  const [best, ...others] = found;
  const related = others.map((m) => m.entry);
  const settings = await getChatbotSettings();
  const ai = settings.ai && chatbotAiReady();
  if (best && (!ai || best.coverage >= SURE)) return ready(best.entry, related);

  let answer: string | null = null;
  if (ai && counter.ai < PER_HOUR.ai && (await takeChatbotTurn(settings.perDay))) {
    counter.ai++;
    const before = (Array.isArray(body.before) ? (body.before as unknown[]) : [])
      .filter((text): text is string => typeof text === "string" && text.length <= CHATBOT_LIMITS.question)
      .slice(-2);
    answer = await askClaude(question, before, entries, settings.model);
  }
  await rememberQuestion(question, answer ?? "");
  if (answer) return NextResponse.json({ source: "ai", answer, link: "", suggestions: [] } satisfies ChatbotReply);
  // Хиймэл оюун хариулж чадсангүй: ойролцоо бэлэн хариултуудыг санал болгоно
  return NextResponse.json({
    source: "none",
    answer: `Уучлаарай, энэ асуултад хариулж чадсангүй. ${CONTACT.phone} дугаарт залгах, эсвэл «Холбоо барих» хэсгээр зурвас үлдээвэл ажилтан хариулна.`,
    link: "/#contact",
    suggestions: brief(found.map((m) => m.entry)),
  } satisfies ChatbotReply);
}
