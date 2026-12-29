import "server-only";
import { convertLines } from "@/lib/mgl/batches";

// Kimo хөрвүүлэгч (Болорсофт ХХК, https://kimo.mngl.net) — кирилл бичвэрийг монгол бичигт хөрвүүлнэ. Нийтэд нээлттэй
// онлайн хувилбарын хязгаарт (batches.ts) багтана: хүсэлтийг дарааллаар илгээж, үр дүнг lib/mgl/convert.ts-д кэшлэнэ.

const ENDPOINT = "https://kimo.mngl.net/pub/convert";
const REQUEST_TIMEOUT_MS = 20000;
const PAUSE_MS = 300;

/** Цагийн эрх дууссан бол дараагийнх нь нээгдтэл огт хүсэлт илгээхгүй: хуудас дэмий саатахгүй */
let closedUntil = 0;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(text: string, retry = true): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Use-Variable-Words": "false",
      "Convert-Numbers": "false",
      "User-Agent": "zkh013-site/1.0 (+https://zkh013-topaz.vercel.app)",
    },
    body: JSON.stringify({ text, direction: "to-mng" }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  if (res.status === 429) {
    // Ойр ойрхон илгээвэл 2 секунд, цагийн эрх дуусвал бүтэн цаг хүртэл хүлээлгэдэг
    const wait = (Number(res.headers.get("retry-after")) || 2) * 1000;
    if (wait > 5000) closedUntil = Date.now() + wait;
    else if (retry) {
      await pause(wait + 500);
      return request(text, false);
    }
    throw new Error("Kimo: хэт олон хүсэлт");
  }
  if (!res.ok) throw new Error(`Kimo: HTTP ${res.status}`);
  const data = (await res.json()) as { result?: unknown };
  return String(data.result ?? "");
}

/** Мөрүүдийг (мөр бүр дотроо шинэ мөргүй) хөрвүүлнэ. deadline өнгөрвөл, цагийн эрх дуусвал үлдсэнийг орхино */
export async function kimoConvertLines(lines: string[], { deadline = Infinity } = {}) {
  return convertLines(lines, async (text) => {
    if (Date.now() > deadline || Date.now() < closedUntil) return null;
    try {
      const output = await request(text);
      await pause(PAUSE_MS);
      return output;
    } catch (err) {
      console.warn("[kimo] хөрвүүлж чадсангүй:", err instanceof Error ? err.message : err);
      return null;
    }
  });
}
