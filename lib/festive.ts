// Баярын төрх: баяр бүр хугацаа нь дөхөхөд (Улаанбаатарын цагаар) апп, сайт, компьютерийн аппын цонхонд өөрөө гарч, дуусахад
// өөрөө арилна — жил бүр давтагдана. Энд: өдөр, хэдэн хоногийн өмнөөс гарах, мэндчилгээ. Зураг, өнгө: components/festive/
// themes.ts. Ямар дуу тоглох, аль баярыг харуулахгүйг админ «Баяр, дуу» хуудсаас сонгоно (lib/festive-settings.ts).
// Урьдчилж үзэх: хаягийн ард ?odor=2027-07-11 (тэр өдөр ямар харагдахыг зөвхөн үзэж буй хүнд харуулна).

export type HolidayId =
  | "shine-jil"
  | "undsen-huuli"
  | "tsagaan-sar"
  | "martiin-8"
  | "tsergiin-odor"
  | "ger-bul"
  | "eh-ures"
  | "burhan-bagsh"
  | "naadam"
  | "zaluuchuud"
  | "hicheel"
  | "ahmad"
  | "chinggis-haan"
  | "uls-tunhaglasan"
  | "tusgaar-togtnol";

/** Ард нь намуухан тоглох дуу (components/festive/music.tsx) */
export type Song = { src: string; title: string; artist: string };

/**
 * Кодтой хамт ирдэг дуу — админ устгахгүй, дурын баярт сонгож болно. Файл нь зохиогчийн эрхтэй тул нийтийн GitHub репод
 * орохгүй (.gitignore) — сервер дээр public/music-д гараар хуулсан. Бусад дууг админ хуудаснаасаа оруулна.
 */
export const BUILT_IN_SONGS = {
  "shine-jil-1": { src: "/music/shine-jil-1.mp3", title: "Шинэ жил", artist: "Хурд" },
} satisfies Record<string, Song>;
export type BuiltInSongId = keyof typeof BUILT_IN_SONGS;
/** Админы «Дуугүй» сонголт */
export const NO_SONG = "none";

/**
 * Админы сонголт: баяр бүрийн дуу (null — дуугүй; сонгоогүй бол анхных нь), харуулахгүй баярууд; gameOff — шинэ жилийн «Цасны
 * тулаан» тоглоомыг хаасан
 */
export type FestiveSettings = { songs: Partial<Record<HolidayId, Song | null>>; hidden: HolidayId[]; gameOff?: boolean };

type Holiday = {
  id: HolidayId;
  name: string;
  /** Тухайн жилийн баярын эхний өдөр (dayNumber); огноо нь тодорхойгүй жил бол null */
  first: (year: number) => number | null;
  /** Баяр хэдэн өдөр үргэлжлэх */
  days: number;
  /** Хэдэн хоногийн өмнөөс гарах, баяр дууссанаас хойш хэдэн хоног үлдэх */
  before: number;
  after: number;
  /** left — үлдсэн хоног (2-оос дээш), маргааш баяр бол, баярын өдрөөс эхлэн */
  title: { before: (left: number, year: number) => string; eve: (year: number) => string; day: (year: number) => string };
  text: { before: (year: number) => string; day: (year: number) => string };
  /** Админ сонгоогүй үед тоглох дуу */
  song?: BuiltInSongId;
};

const DAY_MS = 86400_000;
const UB_OFFSET_MS = 8 * 3600_000;
/** Улаанбаатарын өдрийн дугаар (1970-01-01 — 0) */
export const ubDay = (now: number) => Math.floor((now + UB_OFFSET_MS) / DAY_MS);
const ubYear = (now: number) => new Date(now + UB_OFFSET_MS).getUTCFullYear();
const dayNumber = (year: number, month: number, day: number) => Date.UTC(year, month - 1, day) / DAY_MS;
const isoDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const fixed = (month: number, day: number) => (year: number) => dayNumber(year, month, day);

// Билгийн тооллоор тогтдог баярууд, жил бүр: [Цагаан сарын шинийн нэгэн; Бурхан багшийн Их дүйчин өдөр — зуны тэргүүн сарын
// шинийн 15; Чингис хааны өдөр — өвлийн тэргүүн сарын шинийн нэгэн]. Төгсбуянт зурхайгаар бодсон (S. Janson, «Tibetan calendar
// mathematics», A.3) — 1989–2026 оны Цагаан сар, 2020–2026 оны Их дүйчин өдөр, 2015–2026 оны Чингис хааны өдрийн албан ёсны
// огноотой бүгд таарсан. Засгийн газар өөр өдөр зарлавал энд засна. Ялангуяа шалгах жилүүд: 2035, 2054 — өвлийн тэргүүн сар
// илүү сартай (2035: 11/1 эсвэл 11/30, 2054: 10/31 эсвэл 11/30); 2033, 2034, 2060 — шинийн 15 хоёр өдрийн зааг дээр.
const LUNAR: Record<number, readonly [tsagaanSar: string, duichin: string, chinggis: string]> = {
  2026: ["02-18", "05-31", "11-10"], 2027: ["02-07", "05-20", "11-29"], 2028: ["02-26", "06-07", "11-17"],
  2029: ["02-14", "05-27", "11-07"], 2030: ["02-03", "05-17", "11-26"], 2031: ["02-22", "06-05", "11-15"],
  2032: ["02-12", "05-25", "11-04"], 2033: ["01-31", "06-12", "11-22"], 2034: ["02-19", "06-02", "11-11"],
  2035: ["02-09", "05-22", "11-01"], 2036: ["02-28", "06-08", "11-18"], 2037: ["02-16", "05-29", "11-08"],
  2038: ["02-05", "05-18", "11-27"], 2039: ["02-24", "06-06", "11-17"], 2040: ["02-13", "05-26", "11-05"],
  2041: ["02-02", "06-14", "11-24"], 2042: ["02-21", "06-03", "11-13"], 2043: ["02-10", "05-23", "11-02"],
  2044: ["02-29", "06-10", "11-20"], 2045: ["02-17", "05-30", "11-09"], 2046: ["02-06", "05-20", "11-28"],
  2047: ["02-25", "06-08", "11-18"], 2048: ["02-14", "05-27", "11-07"], 2049: ["02-03", "05-17", "11-26"],
  2050: ["02-22", "06-05", "11-15"], 2051: ["02-12", "05-25", "11-04"], 2052: ["02-01", "06-12", "11-22"],
  2053: ["02-19", "06-01", "11-11"], 2054: ["02-08", "05-21", "10-31"], 2055: ["02-27", "06-09", "11-19"],
  2056: ["02-16", "05-29", "11-08"], 2057: ["02-04", "05-18", "11-27"], 2058: ["02-23", "06-06", "11-17"],
  2059: ["02-13", "05-27", "11-06"], 2060: ["02-03", "06-14", "11-23"],
};
const lunar = (which: 0 | 1 | 2) => (year: number) => {
  const date = LUNAR[year]?.[which];
  return date ? dayNumber(year, Number(date.slice(0, 2)), Number(date.slice(3))) : null;
};

const COLORS = ["цагаан", "цагаагчин", "хар", "харагчин", "хөх", "хөхөгчин", "улаан", "улаагчин", "шар", "шарагчин"];
const ANIMALS = [
  ["хулгана", "🐀"], ["үхэр", "🐂"], ["бар", "🐅"], ["туулай", "🐇"], ["луу", "🐉"], ["могой", "🐍"],
  ["морин", "🐎"], ["хонин", "🐑"], ["бичин", "🐒"], ["тахиа", "🐓"], ["нохой", "🐕"], ["гахай", "🐖"],
] as const;
const animalOf = (year: number) => ANIMALS[(year - 4) % 12];
/** Билгийн тооллын жил: 2027 — «улаагчин хонин» жил */
export const lunarYearName = (year: number) => `${COLORS[year % 10]} ${animalOf(year)[0]}`;
/** Он өгөхгүй бол энэ жилийн амьтан */
export const lunarYearEmoji = (year = ubYear(Date.now())) => animalOf(year)[1];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Нэр ба гарчиг: «Баяр наадам хүртэл 9 хоног», «Маргааш Баяр наадам», баярын өдөр мэндчилгээ */
const named = (name: string, day: string): Pick<Holiday, "name" | "title"> => ({
  name,
  title: {
    before: (left) => `${name} хүртэл ${left} хоног`,
    eve: () => `Маргааш ${name}`,
    day: () => day,
  },
});
const texts = (before: string, day: string): Holiday["text"] => ({ before: () => before, day: () => day });

// Нэг өдөр хоёр баяр таарвал жагсаалтад түрүүлсэн нь гарна
const HOLIDAYS: Holiday[] = [
  {
    id: "shine-jil", // 12/15 – 1/15
    name: "Шинэ жил",
    first: fixed(1, 1),
    days: 1,
    before: 17,
    after: 14,
    title: {
      before: (left, year) => `Шинэ ${year} он хүртэл ${left} хоног`,
      eve: (year) => `Өнөө шөнө шинэ ${year} он!`,
      day: (year) => `Шинэ ${year} оны мэнд хүргэе!`,
    },
    text: texts(
      "Ирж буй шинэ оны баярын мэнд хүргэе! Эрүүл энх, амжилт хүсье.",
      "Энэ жил эрүүл энх, амжилт бүтээлээр дүүрэн байхыг хүсье."
    ),
    song: "shine-jil-1",
  },
  {
    id: "undsen-huuli", // 1/12 – 1/13 (шинэ жилийн төрхийг энэ хоёр өдөр түр солино)
    ...named("Үндсэн хуулийн өдөр", "Үндсэн хуулийн өдрийн мэнд хүргэе!"),
    first: fixed(1, 13),
    days: 1,
    before: 1,
    after: 0,
    text: texts(
      "1992 онд ардчилсан шинэ Үндсэн хуулиа баталсан түүхт өдөр айсуй.",
      "1992 онд ардчилсан шинэ Үндсэн хуулиа баталсан түүхт өдөр."
    ),
  },
  {
    id: "tsagaan-sar", // шинийн нэгнээс 14 хоногийн өмнөөс шинийн 15 хүртэл
    name: "Цагаан сар",
    first: lunar(0),
    days: 3,
    before: 14,
    after: 12,
    title: { ...named("Цагаан сар", "Сар шинийн мэнд хүргэе!").title, eve: () => "Өнөөдөр битүүн" },
    text: {
      before: (year) => `Угтаж буй ${lunarYearName(year)} жил тань энх мэнд, өлзий хутагтай байх болтугай.`,
      day: (year) => `${capital(lunarYearName(year))} жилдээ энх амгалан, элбэг дэлбэг аж төрөхийн ерөөл дэвшүүлье.`,
    },
  },
  {
    id: "martiin-8", // 3/1 – 3/8
    ...named("Эмэгтэйчүүдийн баяр", "Эмэгтэйчүүдийн баярын мэнд хүргэе!"),
    first: fixed(3, 8),
    days: 1,
    before: 7,
    after: 0,
    text: texts(
      "Ээж, эмээ, эгч дүүс, хамт олныхоо бүсгүйчүүдийг баярлуулахаа бүү мартаарай.",
      "Эрхэм бүсгүйчүүд та бүхэндээ эрүүл энх, аз жаргал, хамгийн сайн сайхныг хүсье."
    ),
  },
  {
    id: "tsergiin-odor", // 3/9 – 3/19
    ...named("Монгол цэргийн өдөр", "Монгол цэргийн өдрийн мэнд хүргэе!"),
    first: fixed(3, 18),
    days: 1,
    before: 9,
    after: 1,
    text: texts(
      "Эх орныхоо төлөө зүтгэсэн үе үеийн дайчдын баяр айсуй.",
      "Эх орон, ард түмнийхээ төлөө зүтгэж буй алба хаагчид, ахмад дайчиддаа эрүүл энх, амжилт хүсье."
    ),
  },
  {
    id: "ger-bul", // 5/13 – 5/15
    ...named("Гэр бүлийн өдөр", "Гэр бүлийн өдрийн мэнд хүргэе!"),
    first: fixed(5, 15),
    days: 1,
    before: 2,
    after: 0,
    text: texts(
      "Ойр дотныхоо хүмүүстэй хамт өнгөрүүлэх сайхан өдөр айсуй.",
      "Гэр бүл бүр эрүүл энх, аз жаргалтай, элэг бүтэн байх болтугай."
    ),
  },
  {
    id: "eh-ures", // 5/25 – 6/1
    ...named("Эх үрсийн баяр", "Эх үрсийн баярын мэнд хүргэе!"),
    first: fixed(6, 1),
    days: 1,
    before: 7,
    after: 0,
    text: texts("Бяцхан үрсийнхээ баярыг хамтдаа угтацгаая.", "Бяцхан үрс тань эрүүл саруул өсөж, инээд хөөрөөр дүүрэн байх болтугай."),
  },
  {
    id: "burhan-bagsh", // зуны тэргүүн сарын шинийн 15, 3 хоногийн өмнөөс
    ...named("Их дүйчин өдөр", "Бурхан багшийн Их дүйчин өдрийн мэнд хүргэе!"),
    name: "Бурхан багшийн Их дүйчин өдөр",
    first: lunar(1),
    days: 1,
    before: 3,
    after: 0,
    text: texts(
      "Зуны тэргүүн сарын шинийн арван тавны буянт өдөр айсуй.",
      "Энэрэл нигүүлсэл, энх амгалан хүн бүрд, гэр бүл бүрд түгэн дэлгэрэх болтугай."
    ),
  },
  {
    id: "naadam", // 7/1 – 7/15
    ...named("Баяр наадам", "Баяр наадамдаа сайхан наадаарай!"),
    first: fixed(7, 11),
    days: 5,
    before: 10,
    after: 0,
    text: texts("Үндэсний их баяр наадам айсуй.", "Үндэсний их баяр наадмын мэнд хүргэе! Эрүүл энх, амар амгаланг хүсье."),
  },
  {
    id: "zaluuchuud", // 8/23 – 8/25
    ...named("Залуучуудын өдөр", "Залуучуудын өдрийн мэнд хүргэе!"),
    first: fixed(8, 25),
    days: 1,
    before: 2,
    after: 0,
    text: texts(
      "Эрч хүч, санаачилга, шинэ сэтгэлгээний баяр айсуй.",
      "Эх орныхоо ирээдүйг бүтээж буй залуус та бүхэнд эрч хүч, амжилт хүсье."
    ),
  },
  {
    id: "hicheel", // 8/28 – 9/1
    ...named("Хичээлийн шинэ жил", "Хичээлийн шинэ жилийн мэнд хүргэе!"),
    first: fixed(9, 1),
    days: 1,
    before: 4,
    after: 0,
    text: texts("Сурагч, оюутнуудынхаа эрдмийн баярыг хамтдаа угтацгаая.", "Сурагч, оюутан, багш нартаа эрдмийн өндөр амжилт хүсье."),
  },
  {
    id: "ahmad", // 9/27 – 10/1
    ...named("Ахмадын өдөр", "Ахмадын өдрийн мэнд хүргэе!"),
    first: fixed(10, 1),
    days: 1,
    before: 4,
    after: 0,
    text: texts(
      "Ачлалт ахмад буурлууддаа хүндэтгэл үзүүлэх өдөр айсуй.",
      "Эрхэм хүндэт ахмад буурлууд та бүхэнд урт удаан наслахын ерөөл өргөн дэвшүүлье."
    ),
  },
  {
    id: "chinggis-haan", // өвлийн тэргүүн сарын шинийн нэгэн, 7 хоногийн өмнөөс
    ...named("Чингис хааны өдөр", "Их эзэн Чингис хааны өдрийн мэнд хүргэе!"),
    first: lunar(2),
    days: 1,
    before: 7,
    after: 0,
    text: texts(
      "Монгол бахархлын өдөр айсуй.",
      "Монгол бахархлын өдрийн мэнд хүргэе! Төрт ёс, түүх, соёлоороо үеийн үед бахархах болтугай."
    ),
  },
  {
    id: "uls-tunhaglasan", // 11/20 – 11/26
    ...named("Улс тунхагласны баяр", "Улс тунхагласны баярын мэнд хүргэе!"),
    first: fixed(11, 26),
    days: 1,
    before: 6,
    after: 0,
    text: texts(
      "1924 онд анхдугаар Үндсэн хуулиа баталж, Бүгд Найрамдах Улсаа тунхагласан түүхт өдөр айсуй.",
      "1924 онд анхдугаар Үндсэн хуулиа баталж, Бүгд Найрамдах Улсаа тунхагласан түүхт өдөр."
    ),
  },
  {
    id: "tusgaar-togtnol", // 12/27 – 12/29 (шинэ жилийн төрхийг энэ гурван өдөр түр солино)
    ...named("Тусгаар тогтнолын өдөр", "Тусгаар тогтнолын өдрийн мэнд хүргэе!"),
    first: fixed(12, 29),
    days: 1,
    before: 2,
    after: 0,
    text: texts(
      "1911 онд үндэсний эрх чөлөө, тусгаар тогтнолоо сэргээн мандуулсан түүхт өдөр айсуй.",
      "1911 онд үндэсний эрх чөлөө, тусгаар тогтнолоо сэргээн мандуулсан түүхт өдөр."
    ),
  },
];

export type Festive = {
  id: HolidayId;
  /** Баярын он (12-р сард угтаж буй шинэ он) */
  year: number;
  /** Баяр хүртэл үлдсэн хоног; баярын өдрөөс эхлэн 0 */
  left: number;
  /** Өнөөдөр баярын өдөр мөн үү */
  today: boolean;
  title: string;
  text: string;
  song: Song | null;
};

type Match = { rank: number; holiday: Holiday; year: number; left: number };

/** Баяр энэ үед харагдах бол; rank бага нь давамгайлна: өнөөдөр тохиож буй → айсуй (ойр нь) → саяхан өнгөрсөн */
function matchOf(holiday: Holiday, now: number): Match | null {
  const today = ubDay(now);
  const thisYear = ubYear(now);
  let best: Match | null = null;
  for (const year of [thisYear, thisYear + 1]) {
    const first = holiday.first(year);
    if (first === null) continue;
    const left = first - today;
    const passed = today - (first + holiday.days - 1);
    if (left > holiday.before || passed > holiday.after) continue;
    const rank = left > 0 ? 1000 + left : passed > 0 ? 2000 + passed : 0;
    if (!best || rank < best.rank) best = { rank, holiday, year, left };
  }
  return best;
}

function describe({ rank, holiday, year, left }: Match, settings?: FestiveSettings): Festive {
  const { title, text } = holiday;
  const chosen = settings?.songs[holiday.id];
  return {
    id: holiday.id,
    year,
    left: Math.max(0, left),
    today: rank === 0,
    title: left > 1 ? title.before(left, year) : left === 1 ? title.eve(year) : title.day(year),
    text: left > 0 ? text.before(year) : text.day(year),
    song: chosen !== undefined ? chosen : holiday.song ? BUILT_IN_SONGS[holiday.song] : null,
  };
}

/**
 * Тухайн үед харагдах баяр, байхгүй бол null. Хугацаа нь давхцвал: өнөөдөр тохиож буй баяр → хамгийн ойрын айсуй баяр →
 * саяхан өнгөрсөн баяр. settings — админы сонголт (өгөхгүй бол бүх баяр анхны дуутайгаа).
 */
export function festiveOn(now = Date.now(), settings?: FestiveSettings): Festive | null {
  let best: Match | null = null;
  for (const holiday of HOLIDAYS) {
    if (settings?.hidden.includes(holiday.id)) continue;
    const match = matchOf(holiday, now);
    if (match && (!best || match.rank < best.rank)) best = match;
  }
  return best && describe(best, settings);
}

/**
 * «Цасны тулаан» тоглоом нээлттэй бол шинэ жил хүртэлх хоног, мэндчилгээ (дарахад тоглоом нээгдэнэ), үгүй бол null. 12/15 – 1/15;
 * Тусгаар тогтнол, Үндсэн хуулийн өдрийн төрх түр давамгайлсан өдрүүдэд ч.
 */
export function snowGameOn(now = Date.now(), settings?: FestiveSettings): Festive | null {
  if (settings?.gameOff || settings?.hidden.includes("shine-jil")) return null;
  const match = matchOf(HOLIDAYS.find((h) => h.id === "shine-jil")!, now);
  return match && describe(match, settings);
}

/** Бүх баяр: id → админ сонгоогүй үед тоглох дуу (байхгүй бол null) */
export const DEFAULT_SONGS = Object.fromEntries(HOLIDAYS.map((h) => [h.id, h.song ?? null])) as Record<HolidayId, BuiltInSongId | null>;
export const holidayName = (id: HolidayId) => HOLIDAYS.find((h) => h.id === id)!.name;
export const isHolidayId = (value: unknown): value is HolidayId => typeof value === "string" && Object.hasOwn(DEFAULT_SONGS, value);

/** day — баярын эхний өдөр, from/to — төрх нь харагдах хугацаа (бүгд "YYYY-MM-DD") */
export type HolidayDates = { id: HolidayId; name: string; day: string; days: number; from: string; to: string };

/** Баяр бүрийн дараагийн (эсвэл одоо үргэлжилж буй) удаа, хамгийн ойрынхоос нь — админы «Баяр, дуу» хуудсанд */
export function holidayDates(now = Date.now()): HolidayDates[] {
  const today = ubDay(now);
  const thisYear = ubYear(now);
  return HOLIDAYS.flatMap(({ id, name, first, days, before, after }) => {
    for (const year of [thisYear, thisYear + 1]) {
      const day = first(year);
      if (day === null || day + days - 1 + after < today) continue;
      return [{ id, name, day: isoDay(day), days, from: isoDay(day - before), to: isoDay(day + days - 1 + after) }];
    }
    return [];
  }).sort((a, b) => (a.day < b.day ? -1 : 1));
}

/** Урьдчилж үзэх өдөр (?odor=2027-07-11) — буруу эсвэл хоосон бол одоо */
export function festiveTime(odor?: string | null): number {
  const time = odor && /^\d{4}-\d{2}-\d{2}$/.test(odor) ? Date.parse(`${odor}T12:00:00+08:00`) : NaN;
  return Number.isNaN(time) ? Date.now() : time;
}

/** Хэрэглэгчийн сонголт (дуу зогсоосон, картыг хаасан) — баяр бүрийн жил бүрд тусдаа */
export const festiveKey = (kind: "music" | "card", f: Pick<Festive, "id" | "year">) =>
  `zkh-${f.id === "shine-jil" ? "ny" : f.id}-${kind}-${f.year}`;

/** Шинэ жилийн өдрүүд (12/15 – 1/15) эсэх — автобусны «Тун удахгүй» зурагт */
export function isNewYearSeason(now = Date.now()): boolean {
  const d = new Date(now + UB_OFFSET_MS);
  const today = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  return today >= 1215 || today <= 115;
}
