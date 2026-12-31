import "server-only";
import { createHash } from "node:crypto";
import {
  CHATBOT_DEFAULTS,
  CHATBOT_LIMITS,
  CHATBOT_MAX_PER_DAY,
  chatbotWords,
  hidePersonal,
  isChatbotLink,
  isChatbotModel,
  type ChatbotEntry,
  type ChatbotSettings,
} from "@/lib/chatbot";
import { CONTACT } from "@/lib/contact";
import { todayUb } from "@/lib/hr";
import { connectToDatabase } from "@/lib/mongodb";
import { ChatbotAnswer, ChatbotQuestion } from "@/lib/models/Chatbot";
import Setting from "@/lib/models/Setting";

const SETTINGS = "chatbot";
const SEEDED = "chatbotSeeded";
const USAGE = "chatbotUsage";
// Бэлэн хариултгүй асуултыг хамгийн олондоо ийм тоогоор хадгална (хэн нэгэн санаатай дүүргэхээс)
const MAX_QUESTIONS = 500;

type Draft = Omit<ChatbotEntry, "id">;

// Анхны хариултууд — сайтад нийтэд ил байгаа мэдээлэл. Сан руу нэг л удаа орно; дараа нь ажилтан засаж, устгана
const FIRST_ANSWERS: Draft[] = [
  {
    question: "Ангитай яаж холбогдох вэ?",
    keywords: "утас, утсаар, дугаар, холбоо барих, холбогдох, и-мэйл, имэйл, майл, залгах, лавлах",
    answer: `Утас: ${CONTACT.phone}\nИ-мэйл: ${CONTACT.email}\nСайтын «Холбоо барих» хэсгээр зурвас үлдээж ч болно.`,
    link: "/#contact",
    suggested: true,
  },
  {
    question: "Анги хаана байрладаг вэ?",
    keywords: "хаяг, байршил, байрладаг, байрлал, хаана байдаг, яаж очих",
    answer: `Хаяг: ${CONTACT.address}. Ирэхээсээ өмнө ${CONTACT.phone} дугаарт залгаж тодруулна уу.`,
    link: "/#contact",
    suggested: true,
  },
  {
    question: "Хугацаат цэргийн эргэлт хэзээ, хаана болох вэ?",
    keywords:
      "эргэлт, эргэл, эргэх, эргэ хугацаа, эргэ цаг, эргэ хэзээ, эргэ хаана, эргэ байршил, эргэ хаяг, цэрэг уулзах, цэрэгтэй уулзах, уулзах цаг, уулзах хаана, уулзалт, хугацаат цэрэг",
    answer: `Хугацаат цэргийн эргэлтийн хугацааг Facebook-ээс, байршлыг Google Maps-ээс хайж үзнэ үү. Явахаасаа өмнө ${CONTACT.phone} дугаарт залгаж тодруулаарай.`,
    link: "",
    suggested: true,
  },
  {
    question: "Ажлын цаг хэд вэ?",
    keywords: "ажлын цаг, цагийн хуваарь, хэдэн цаг, хэдээс, ажлын өдөр, амралтын өдөр, ажилладаг, нээлттэй",
    answer: "Даваа – Баасан гарагт 09:00 – 18:00. Бямба, Ням гарагт амарна.",
    link: "",
    suggested: true,
  },
  {
    question: "Ангийн түүх",
    keywords: "ангийн түүх, анги түүх, түүхэн, байгуулагдсан, хэдэн онд, ангийн тухай",
    answer:
      "Зэвсэгт хүчний 013 дугаар анги 1929 онд холбооны тусгай суман болж байгуулагдсан, Монголын цэргийн ууган ангиудын нэг. Халхын голын байлдаан, 1945 оны Чөлөөлөх дайнд оролцсон.",
    link: "/#about",
    suggested: true,
  },
  {
    question: "Анги хэний нэрэмжит вэ?",
    keywords: "нэрэмжит, гаваа",
    answer: "Анги 2009 оноос хошууч генерал Рашмаагийн Гаваагийн нэрэмжит болсон. Тэрээр 1990–1996 онд Зэвсэгт хүчний Жанжин штабын даргаар ажилласан.",
    link: "/#hun-gavaa",
    suggested: false,
  },
  {
    question: "Анги ямар одонгоор шагнагдсан бэ?",
    keywords: "одон, одонгоор, шагнал, шагнагдсан",
    answer: "Алтан гадас одон (1936 он), Цэргийн гавьяаны улаан тугийн одон (2019 он).",
    link: "/#about",
    suggested: false,
  },
  {
    question: "Ангийн мэдээг хаанаас унших вэ?",
    keywords: "мэдээ унших, мэдээ хаана, сүүлийн мэдээ, шинэ мэдээ, ангийн мэдээ",
    answer: "Ангийн мэдээ, үйл ажиллагааг сайтын «Мэдээ» хэсгээс уншина уу.",
    link: "/news",
    suggested: false,
  },
  {
    question: "Сургалтын материал хаана байгаа вэ?",
    keywords: "сургалт, сургалтын материал, хичээл",
    answer: "Сургалтын материалууд нүүр хуудасны «Сургалт» хэсэгт ангиллаараа байгаа.",
    link: "/#training",
    suggested: false,
  },
  {
    question: "Ангийн аппыг хэн ашиглах вэ?",
    keywords: "апп, апп татах, апп суулгах, апп ашиглах, программ татах",
    answer: "Аппыг зөвхөн тус ангийн алба хаагчид ашиглана: суулгаад бүртгүүлэхэд хүний нөөцийн ажилтан зөвшөөрнө.",
    link: "/download",
    suggested: true,
  },
  {
    question: "«Дурсамж» хэсэг гэж юу вэ?",
    keywords: "дурсамж, ахмад дайчид, ахмадын",
    answer: "Ахмад дайчид, ахмад алба хаагчдын түүхэн зураг, дурсамжийг «Дурсамж» хэсгээс үзнэ үү.",
    link: "/ahmad",
    suggested: false,
  },
  {
    question: "Миний хувийн мэдээллийг яаж хамгаалдаг вэ?",
    keywords: "хувийн мэдээлэл, нууцлал, нууцлалын бодлого",
    answer: "Ямар мэдээллийг, юунд ашиглаж, хэдий хугацаанд хадгалдгийг «Нууцлалын бодлого»-оос уншина уу.",
    link: "/privacy",
    suggested: false,
  },
  {
    question: "Сайн байна уу",
    keywords: "сайн байна уу, сайн уу, сайн байцгаана уу, hello, sn bnu",
    answer: "Сайн байна уу! Ангийн тухай, холбоо барих, сайтын талаар асуугаарай.",
    link: "",
    suggested: false,
  },
  {
    question: "Баярлалаа",
    keywords: "баярлалаа, баярлаа, гялайлаа",
    answer: "Зүгээр ээ! Өөр асуух зүйл байвал бичээрэй.",
    link: "",
    suggested: false,
  },
];

async function seed() {
  if (await Setting.exists({ _id: SEEDED })) return;
  try {
    await Setting.create({ _id: SEEDED, value: true });
  } catch (err) {
    // Зэрэг ирсэн өөр хүсэлт аль хэдийн оруулж байна
    if ((err as { code?: number }).code === 11000) return;
    throw err;
  }
  try {
    await ChatbotAnswer.insertMany(FIRST_ANSWERS);
  } catch (err) {
    await Setting.deleteOne({ _id: SEEDED });
    throw err;
  }
}

type AnswerDoc = Draft & { _id: unknown };

export async function getChatbotEntries(): Promise<ChatbotEntry[]> {
  await connectToDatabase();
  await seed();
  const docs = await ChatbotAnswer.find().sort({ createdAt: 1, _id: 1 }).lean<AnswerDoc[]>();
  return docs.map(({ _id, question, keywords, answer, link, suggested }) => ({ id: String(_id), question, keywords, answer, link, suggested }));
}

/** Маягтаас ирсэн хариултыг шалгана: буруу бол хүнд хэлэх алдаа */
export function readDraft(body: unknown): { draft: Draft } | { error: string } {
  const data = (body ?? {}) as Record<string, unknown>;
  const text = (key: keyof typeof CHATBOT_LIMITS) => (typeof data[key] === "string" ? (data[key] as string).trim() : "");
  const draft = { question: text("question"), keywords: text("keywords"), answer: text("answer"), link: text("link"), suggested: data.suggested === true };
  if (!draft.question || !draft.answer) return { error: "Асуулт, хариултаа бичнэ үү" };
  const long = (Object.keys(CHATBOT_LIMITS) as (keyof typeof CHATBOT_LIMITS)[]).some((key) => draft[key].length > CHATBOT_LIMITS[key]);
  if (long) return { error: "Бичвэр хэт урт байна" };
  if (draft.link && !isChatbotLink(draft.link)) return { error: "Холбоос / эсвэл https:// гэж эхэлнэ. Жишээ нь: /news" };
  return { draft };
}

export async function getChatbotSettings(): Promise<ChatbotSettings> {
  await connectToDatabase();
  const doc = await Setting.findById(SETTINGS).lean<{ value?: Partial<ChatbotSettings> }>();
  return { ...CHATBOT_DEFAULTS, ...doc?.value };
}

export function readSettings(body: unknown): ChatbotSettings | null {
  const { ai, model, perDay } = (body ?? {}) as Record<string, unknown>;
  if (typeof ai !== "boolean" || !isChatbotModel(model)) return null;
  if (typeof perDay !== "number" || !Number.isInteger(perDay) || perDay < 1 || perDay > CHATBOT_MAX_PER_DAY) return null;
  return { ai, model, perDay };
}

export async function saveChatbotSettings(settings: ChatbotSettings, userId: string) {
  await connectToDatabase();
  await Setting.updateOne({ _id: SETTINGS }, { $set: { value: settings, updatedBy: userId } }, { upsert: true });
}

type Usage = { day: string; count: number };

/** Өнөөдөр хиймэл оюунаас хэдэн удаа асуусан */
export async function chatbotUsedToday(): Promise<number> {
  await connectToDatabase();
  const usage = (await Setting.findById(USAGE).lean<{ value?: Usage }>())?.value;
  return usage?.day === todayUb() ? usage.count : 0;
}

/** Хиймэл оюунаас асуухаас ӨМНӨ өдрийн хязгаараас нэгийг авна; дүүрсэн бол false. Зэрэг ирсэн хүсэлтүүд ч хэтрүүлэхгүй */
export async function takeChatbotTurn(perDay: number): Promise<boolean> {
  await connectToDatabase();
  const day = todayUb();
  // Шинэ өдөр: тоолуурыг тэглэнэ (тэр өдрийнх аль хэдийн байвал юу ч өөрчлөхгүй)
  await Setting.updateOne({ _id: USAGE }, { $setOnInsert: { value: { day, count: 0 } } }, { upsert: true });
  await Setting.updateOne({ _id: USAGE, "value.day": { $ne: day } }, { $set: { value: { day, count: 0 } } });
  const taken = await Setting.updateOne({ _id: USAGE, "value.day": day, "value.count": { $lt: perDay } }, { $inc: { "value.count": 1 } });
  return taken.modifiedCount === 1;
}

/** Бэлэн хариулт олдоогүй асуултыг тэмдэглэнэ — ажилтан «Чатбот» хуудаснаас хараад хариулт нэмнэ */
export async function rememberQuestion(question: string, answer: string) {
  const text = hidePersonal(question);
  const key = createHash("sha256").update(chatbotWords(text).join(" ") || text).digest("hex").slice(0, 32);
  try {
    const known = await ChatbotQuestion.exists({ _id: key });
    if (!known && (await ChatbotQuestion.estimatedDocumentCount()) >= MAX_QUESTIONS) return;
    await ChatbotQuestion.updateOne({ _id: key }, { $set: { text, answer, lastAt: new Date() }, $inc: { count: 1 } }, { upsert: true });
  } catch (err) {
    console.error("[chatbot] асуултыг тэмдэглэж чадсангүй:", err);
  }
}

export type OpenQuestion = { id: string; text: string; answer: string; count: number; lastAt: string };

export async function getOpenQuestions(): Promise<OpenQuestion[]> {
  await connectToDatabase();
  const docs = await ChatbotQuestion.find()
    .sort({ lastAt: -1 })
    .limit(100)
    .lean<{ _id: string; text: string; answer: string; count: number; lastAt: Date }[]>();
  return docs.map(({ _id, text, answer, count, lastAt }) => ({ id: _id, text, answer, count, lastAt: lastAt.toISOString() }));
}
