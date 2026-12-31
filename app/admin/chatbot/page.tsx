import { requireMessagesRole } from "@/lib/admin-guard";
import { getCurrentRole } from "@/lib/auth-role";
import { chatbotAiReady } from "@/lib/chatbot-ai";
import { chatbotUsedToday, getChatbotEntries, getChatbotSettings, getOpenQuestions } from "@/lib/chatbot-server";
import { ChatbotAdmin } from "./chatbot-admin";

export const dynamic = "force-dynamic";

/** Сайтын чатбот: бэлэн хариулт, хариултгүй асуултууд; хиймэл оюуны тохиргоо зөвхөн админд */
export default async function ChatbotPage() {
  await requireMessagesRole();
  const [role, entries, questions, settings, used] = await Promise.all([
    getCurrentRole(),
    getChatbotEntries(),
    getOpenQuestions(),
    getChatbotSettings(),
    chatbotUsedToday(),
  ]);
  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Чатбот</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Сайтын баруун доод булангийн «Асуух» цонх. Зочны асуултад эхлээд доорх бэлэн хариултаас хайж, олдохгүй бол хиймэл оюунаас
          асууна. Хариулт бүр нийтэд ил тул албан хэрэгцээний мэдээлэл бүү бичээрэй.
        </p>
      </div>
      <ChatbotAdmin entries={entries} questions={questions} ai={role === "admin" ? { settings, used, ready: chatbotAiReady() } : null} />
    </div>
  );
}
