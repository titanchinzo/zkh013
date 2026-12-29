// Kimo (https://kimo.mngl.net) нэг удаад 1200 тэмдэгт, цагт 5 удаа л үнэгүй хөрвүүлнэ (2026-12-оос). Тиймээс олон мөрийг нэг
// хүсэлтэд шахаж илгээнэ. Зарим мөрийг нийлүүлж буцаадаг тул мөр бүрийг Q<дугаар>Q-тэй илгээж (латин үсэг, тоог хөндөхгүй),
// хариуг дугаараар нь хуваана. Сайт (kimo.ts), толь бичиг (scripts/mgl-sync.mjs) хоёулаа ашиглана.

const MAX_CHARS = 1150;
const mark = (i: number) => `Q${i}Q `;

/** Нэг хүсэлтэд багтахгүй урт мөрийг өгүүлбэрийн төгсгөлөөр (үгүй бол зайгаар) хэсэглэнэ */
function pieces(line: string) {
  const max = MAX_CHARS - 10;
  const result: string[] = [];
  let rest = line;
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const cut = Math.max(...[". ", "! ", "? "].map((end) => head.lastIndexOf(end) + 1)) || head.lastIndexOf(" ");
    result.push(rest.slice(0, cut > 0 ? cut : max));
    rest = rest.slice(cut > 0 ? cut : max).trimStart();
  }
  return rest ? [...result, rest] : result;
}

function batches(lines: string[]) {
  const result: string[][] = [];
  let size = Infinity;
  for (const line of lines) {
    const cost = line.length + 6; // дугаар, шинэ мөр
    if (size + cost > MAX_CHARS) {
      result.push([]);
      size = 0;
    }
    result.at(-1)!.push(line);
    size += cost;
  }
  return result;
}

/**
 * Мөрүүдийг (мөр бүр дотроо шинэ мөргүй) хөрвүүлнэ. send — нэг хүсэлт; null буцаавал зогсоно (эрх, хугацаа дууссан).
 * Хөрвөгдөөгүй, эсвэл хэсэг нь дутуу мөр хариунд орохгүй.
 */
export async function convertLines(lines: string[], send: (text: string) => Promise<string | null>) {
  const split = new Map(lines.map((line) => [line, pieces(line)]));
  const done = new Map<string, string>();
  for (const batch of batches([...new Set([...split.values()].flat())])) {
    const output = await send(batch.map((line, i) => mark(i) + line).join("\n"));
    if (output === null) break;
    // ["", "0", "эхний мөр", "1", "хоёр дахь мөр", …]
    const parts = output.split(/Q\s?(\d+)\s?Q/);
    for (let i = 1; i < parts.length; i += 2) {
      const mgl = parts[i + 1].replace(/\s*\n\s*/g, " ").trim();
      if (mgl) done.set(batch[Number(parts[i])], mgl);
    }
  }
  const whole = [...split].filter(([, parts]) => parts.every((part) => done.has(part)));
  return new Map(whole.map(([line, parts]) => [line, parts.map((part) => done.get(part)).join(" ")]));
}
