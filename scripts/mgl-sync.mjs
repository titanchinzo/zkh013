// Монгол бичгийн толь бичгийг (lib/mgl/dictionary.json) шинэчилнэ.
//
//   npm run mgl:sync    — кодонд байгаа t("…") бичвэрүүд болон өгөгдлийн файлуудын кирилл бичвэрүүдээс
//                         толь бичигт байхгүйг нь Kimo-оор (https://kimo.mngl.net) хөрвүүлж нэмнэ,
//                         ашиглагдахаа больсныг хасна.
//   npm run mgl:check   — дутуу орчуулга байвал алдаа өгнө (сүлжээ шаардахгүй).
//
// Kimo буруу хөрвүүлсэн үгийг dictionary.json-д гараар засаж болно — дахин sync хийхэд засвар хэвээр үлдэнэ.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { convertLines } from "../lib/mgl/batches.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DICTIONARY_FILE = path.join(ROOT, "lib/mgl/dictionary.json");

// t("…") дуудлага хайх хавтсууд (админы хэсэг кириллээр үлдэнэ)
const SCAN_DIRS = ["app", "components", "lib"];
const SKIP_DIRS = ["app/admin", "app/api", "app/sign-in", "app/sign-up"];
// Эдгээр файлын бүх кирилл бичвэр сайтад харагддаг өгөгдөл тул бүгдийг хөрвүүлнэ
const DATA_FILES = ["lib/unit-history.ts", "lib/holiday-history.ts", "lib/site.ts", "lib/contact.ts", "lib/training-categories.ts"];

const KIMO = "https://kimo.mngl.net/pub/convert"; // хязгаар нь lib/mgl/batches.ts-д
const PAUSE_MS = 3000; // ойр ойрхон хүсэлтийг ч хязгаарладаг (429) тул завсарлана

const hasCyrillic = (text) => /[А-Яа-яЁёӨөҮү]/.test(text);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = path.relative(ROOT, full).replace(/\\/g, "/");
    if (SKIP_DIRS.some((skip) => rel === skip || rel.startsWith(skip + "/"))) continue;
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.(ts|tsx)$/.test(name)) files.push(full);
  }
  return files;
}

const unescape = (raw, quote) => {
  if (quote === "`") return raw.replace(/\\`/g, "`").replace(/\\\\/g, "\\");
  return JSON.parse(`"${raw.replace(/\\'/g, "'").replace(/(?<!\\)"/g, '\\"')}"`);
};

/** t("…"), t('…'), t(`…`) дуудлагын бичвэрүүд */
function extractCalls(source) {
  const found = [];
  const pattern = /\bt\(\s*(["'`])((?:\\.|(?!\1)[^\\\n])*)\1\s*[,)]/g;
  for (const match of source.matchAll(pattern)) {
    if (match[1] === "`" && match[2].includes("${")) continue;
    found.push(unescape(match[2], match[1]));
  }
  return found;
}

/** Файлын бүх string literal (тайлбар мөрийг алгасна) */
function extractLiterals(source) {
  const found = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === "/" && next === "/") {
      i = source.indexOf("\n", i);
      if (i < 0) break;
      continue;
    }
    if (ch === "/" && next === "*") {
      i = source.indexOf("*/", i + 2) + 2;
      if (i < 2) break;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      let j = i + 1;
      let raw = "";
      while (j < source.length && source[j] !== ch) {
        if (source[j] === "\\") {
          raw += source[j] + source[j + 1];
          j += 2;
          continue;
        }
        raw += source[j];
        j++;
      }
      if (!(ch === "`" && raw.includes("${"))) found.push(unescape(raw, ch));
      i = j + 1;
      continue;
    }
    i++;
  }
  return found;
}

function collect() {
  const strings = new Set();
  for (const dir of SCAN_DIRS) {
    for (const file of walk(path.join(ROOT, dir))) {
      for (const text of extractCalls(readFileSync(file, "utf8"))) strings.add(text);
    }
  }
  for (const file of DATA_FILES) {
    for (const text of extractLiterals(readFileSync(path.join(ROOT, file), "utf8"))) {
      if (hasCyrillic(text)) strings.add(text);
    }
  }
  return [...strings].filter((text) => text.trim() !== "");
}

/** Нэг хүсэлт; цагийн эрх дууссан, эсвэл сүлжээ тасарсан бол null — тэр хүртэл хөрвүүлснийг хадгална */
async function send(text) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(KIMO, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Use-Variable-Words": "false",
          "Convert-Numbers": "false",
          "User-Agent": "zkh013-site/1.0 (+https://zkh013-topaz.vercel.app)",
        },
        body: JSON.stringify({ text, direction: "to-mng" }),
        signal: AbortSignal.timeout(30000),
      });
      const wait = Number(res.headers.get("retry-after")) || 0;
      if (res.status === 429 && wait > 60) {
        const open = new Date(Date.now() + wait * 1000).toLocaleTimeString("en-GB");
        console.log(`Kimo: цагийн эрх дууслаа, ${open}-аас хойш дахин ажиллуулна уу.`);
        return null;
      }
      if (!res.ok) throw new Error(`Kimo HTTP ${res.status}`);
      const { result } = await res.json();
      await pause(PAUSE_MS);
      return String(result ?? "");
    } catch (err) {
      // Түр алдаа — хүлээгээд дахин оролдоно
      if (attempt === 3) {
        console.error(err);
        return null;
      }
      await pause(5000 * attempt);
    }
  }
}

async function main() {
  const check = process.argv.includes("--check");
  const dictionary = JSON.parse(readFileSync(DICTIONARY_FILE, "utf8"));
  const needed = collect();
  const missing = needed.filter((text) => !(text in dictionary));
  const unused = Object.keys(dictionary).filter((key) => !needed.includes(key));

  console.log(`Бичвэр: ${needed.length}, толь бичигт байхгүй: ${missing.length}, ашиглагдаагүй: ${unused.length}`);
  if (check) {
    if (missing.length > 0) {
      console.error("Монгол бичгийн орчуулга дутуу:\n" + missing.map((text) => `  - ${text}`).join("\n"));
      console.error('"npm run mgl:sync" ажиллуулна уу.');
      process.exit(1);
    }
    return;
  }

  // Бичвэр бүрийг мөрөөр нь хөрвүүлнэ. Бүгд амжаагүй бол дахин ажиллуулахад үлдсэнээс нь үргэлжилнэ.
  const converted = await convertLines([...new Set(missing.flatMap((text) => text.split("\n")).filter(hasCyrillic))], send);
  const ready = missing.filter((text) => text.split("\n").every((line) => !hasCyrillic(line) || converted.has(line)));
  for (const text of ready) {
    dictionary[text] = text
      .split("\n")
      .map((line) => converted.get(line) ?? line)
      .join("\n");
  }
  for (const key of unused) delete dictionary[key];
  const sorted = Object.fromEntries(Object.keys(dictionary).sort().map((key) => [key, dictionary[key]]));
  writeFileSync(DICTIONARY_FILE, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`Хадгаллаа: ${Object.keys(dictionary).length} бичвэр (${ready.length} шинэ, ${unused.length} хассан), дутуу ${missing.length - ready.length}`);
  if (ready.length < missing.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
