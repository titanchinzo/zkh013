// Сайтын чатбот — server болон client аль алинд хэрэглэх хэсэг: хязгаар, бэлэн хариулт хайх. Эхлээд ажилтны бичсэн бэлэн
// хариултаас хайна (үнэгүй, гадагш юу ч явахгүй), олдохгүй бол Claude-аас асууна (lib/chatbot-ai.ts). Өгөгдөл:
// lib/chatbot-server.ts; админ: /admin/chatbot.

export const CHATBOT_LIMITS = { question: 300, keywords: 500, answer: 1500, link: 300 } as const;

/** Хиймэл оюуны загвар — админ сонгоно. cost: нэг асуултын ойролцоо зардал ($), дээд хязгаарыг тооцож харуулахад */
export const CHATBOT_MODELS = {
  opus: { id: "claude-opus-5-6", label: "Чадварлаг (Claude Opus)", cost: 0.04 },
  haiku: { id: "claude-haiku-5-5", label: "Хямд (Claude Haiku)", cost: 0.001 },
} as const;
export type ChatbotModel = keyof typeof CHATBOT_MODELS;
export const isChatbotModel = (value: unknown): value is ChatbotModel => typeof value === "string" && Object.hasOwn(CHATBOT_MODELS, value);

/** ai — хиймэл оюуныг ашиглах эсэх; perDay — өдөрт хамгийн олондоо хэдэн асуултыг түүнээс асуух (зардлын хязгаар) */
export type ChatbotSettings = { ai: boolean; model: ChatbotModel; perDay: number };
export const CHATBOT_DEFAULTS: ChatbotSettings = { ai: true, model: "opus", perDay: 50 };
export const CHATBOT_MAX_PER_DAY = 1000;

export type ChatbotEntry = {
  id: string;
  question: string;
  /** Таслалаар тусгаарласан түлхүүр үг, хэллэг */
  keywords: string;
  answer: string;
  /** «Дэлгэрэнгүй» холбоос: /news г.м сайтын хуудас, эсвэл https://… ; хоосон байж болно */
  link: string;
  /** Чатыг нээхэд товч болж харагдах эсэх */
  suggested: boolean;
};

export type ChatbotSuggestion = Pick<ChatbotEntry, "id" | "question">;
/** ready — бэлэн хариулт, ai — хиймэл оюун, none — хариулт олдсонгүй */
export type ChatbotReply = { source: "ready" | "ai" | "none"; answer: string; link: string; suggestions: ChatbotSuggestion[] };

/** Хаяг нь сайтын хуудас эсвэл https холбоос мөн эсэх (javascript:, //өөр-сайт г.м биш) */
export const isChatbotLink = (link: string) => /^\/(?![/\\])[^\s\\]*$/.test(link) || /^https:\/\/[^\s]+$/.test(link);

const LETTERS: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n",
  о: "u", ө: "u", п: "p", р: "r", с: "s", т: "t", у: "u", ү: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh",
  ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya",
};

/**
 * Үгсийг кирилл, латин («utasnii dugaar») аль алинаар нь бичсэн ч ижил болгоно: о/ө/у/ү-г нэг үсэг болгож, давхар гийгүүлэгчийг
 * нэг болгоно.
 */
export function chatbotWords(text: string): string[] {
  const latin = text
    .toLowerCase()
    .replace(/[а-яёөү]/g, (letter) => LETTERS[letter] ?? "")
    .replace(/kh|x/g, "h")
    .replace(/w/g, "v")
    .replace(/vv/g, "uu")
    .replace(/c(?!h)/g, "ts")
    .replace(/o/g, "u")
    .replace(/y(?![aueo])/g, "i")
    .replace(/ye/g, "e")
    .replace(/([^aeu\d])\1+/g, "$1");
  return latin.match(/[a-z\d]+/g) ?? [];
}

const words = (list: string) => new Set(chatbotWords(list));
// Асуултын утгыг заадаггүй үгс — таарсан эсэхийг тооцохгүй
const FILLER = words(
  "анги ангийн ангид юу юуг юун вэ бэ уу үү юм бол байна байгаа байдаг байх болох болно би та танд танай тань манай надад нь гэж гэдэг гэсэн энэ тэр мөн ба болон " +
    "яаж хэрхэн хэд хэдэн хаана хаанаас хаашаа хэзээ хэн ямар талаар тухай хэлж өгөөч өгнө үү хүсэж мэдэх мэдмээр асуух асууя сайн уу za bn bna ve we be uu"
);

/**
 * Асуултын үг түлхүүр үгээр эхэлбэл таарна (утас → утасны, утсаар биш); үйл үг өөр залгавартай ч (татах → татаж); хоёр үсэгтэй
 * түлхүүр урт үгэнд таарахгүй
 */
function matches(word: string, key: string) {
  const stem = key.length >= 5 && /[aeiu]h$/.test(key) ? key.slice(0, -1) : key;
  return word.startsWith(stem) && (key.length > 2 || word.length <= key.length + 3);
}

export type ChatbotMatch<T> = { entry: T; score: number; /** Асуултын утга бүхий үгсийн хэдийг нь (0–1) таньсан */ coverage: number };

/** Асуултад тохирох хариултууд, хамгийн ойрыг нь эхэнд */
export function findAnswers<T extends Pick<ChatbotEntry, "question" | "keywords">>(question: string, entries: T[]): ChatbotMatch<T>[] {
  const asked = [...new Set(chatbotWords(question))];
  const plain = asked.join(" ");
  const found: ChatbotMatch<T>[] = [];
  for (const entry of entries) {
    const known = new Set<string>();
    let score = 0;
    for (const phrase of entry.keywords.split(/[,\n]/)) {
      const keys = chatbotWords(phrase);
      if (!keys.length || !keys.every((key) => asked.some((word) => matches(word, key)))) continue;
      // Олон үгтэй хэллэг («апп татах») ганц үгээс («утас») илүү тодорхой
      score += keys.join("").length + (keys.length - 1) * 6;
      for (const key of keys) for (const word of asked) if (matches(word, key)) known.add(word);
    }
    // Асуултыг яг өөрөөр нь бичсэн
    const own = [...new Set(chatbotWords(entry.question))];
    if (own.join(" ") === plain) {
      score += 1000;
      asked.forEach((word) => known.add(word));
    }
    if (!score) continue;
    const left = asked.filter((word) => !FILLER.has(word) && !known.has(word)).length;
    found.push({ entry, score, coverage: known.size / (known.size + left) });
  }
  return found.sort((a, b) => b.score - a.score);
}

/**
 * Хувийн мэдээллийг арилгана: и-мэйл, 6 ба түүнээс олон оронтой дугаар (утас, данс), регистрийн дугаар. Асуултыг хадгалах, Claude
 * руу илгээхээс өмнө.
 */
export function hidePersonal(text: string) {
  return text
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[и-мэйл]")
    .replace(/(?:(?<![а-яёөү])[а-яёөү]{2}(?=\d{8}))?\+?\d(?:[\s\-().]?\d){5,}/gi, "[дугаар]");
}
