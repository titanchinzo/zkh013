import { lunarYearEmoji, type HolidayId } from "@/lib/festive";

// Баяр бүрийн төрх: чимэглэл (public/holiday — өөрсдөө зурсан SVG, хээ нь зөрөөгүй давтагдана), өнгө, арын гэрэл зураг.
// Хэзээ гарах, мэндчилгээ: lib/festive.ts; хөдөлгөөнт зураг (дүрүүд, амьтад): scene/.

/** Зураг ба нэг хээний хэмжээ (px) */
export type Art = { src: string; w: number; h: number };
const art = (name: string, w: number, h: number): Art => ({ src: `/holiday/${name}.svg`, w, h });

/** Тэнгэрт хөдлөх давхарга: dur секундэд нэг хээгээр x, y чиглэлд гулсана. top — бүх дэлгэцэнд биш, тэр өндөрт нэг эгнээ */
export type SkyLayer = Art & { dur: number; x?: 1 | -1; y?: 1 | -1; top?: number };

/** Унжсан чимэглэл: blink — ээлжлэн асах гэрлүүд, move — салхинд намирах эсвэл гялалзах */
export type Garland = Art & { blink?: [string, string]; move?: "swing" | "shine" };

/** Арын гэрэл зураг — эзнийг нь үргэлж харуулна (Creative Commons лицензийн болзол) */
export type Photo = { src: string; place: string; credit: string; href: string };

export type Theme = {
  icon: string | Art | ((year: number) => string);
  sky: SkyLayer[];
  garland: Garland;
  /** Аппын доод цэсний дээд ирмэг */
  cap: Art;
  /** Аппын мэндчилгээний картын өнгө */
  cardTone: string;
  /** Сайтын мэндчилгээ, тоглож буй дууны товч */
  pillTone: string;
  /** Баярын өдрөө салют */
  fireworks?: boolean;
  /** Хөдөлгөөнт зураг нь картад өндөр */
  tall?: boolean;
  photos?: Photo[];
};

const SNOW: SkyLayer[] = [
  { ...art("sky-snow-far", 170, 190), dur: 26, y: 1 },
  { ...art("sky-snow-near", 240, 300), dur: 13, y: 1 },
];
const GOLD_DUST: SkyLayer[] = [
  { ...art("sky-gold-far", 210, 250), dur: 50, y: -1 },
  { ...art("sky-gold-near", 330, 390), dur: 38, y: -1 },
];

const LEAVES: SkyLayer[] = [
  { ...art("sky-leaves-far", 240, 300), dur: 34, x: 1, y: 1 },
  { ...art("sky-leaves-near", 360, 440), dur: 26, x: 1, y: 1 },
];

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`;
const photo = (name: string, place: string, credit: string, file: string): Photo => ({
  src: `/holiday/photos/${name}.jpg`,
  place,
  credit,
  href: commons(file),
});
// Их эзэн Чингис хааны нутаг ус — Хэнтий, Онон, Хэрлэн
const HOH_NUUR = photo("hoh-nuur", "Хар зүрхний Хөх нуур, Хэнтий", "Munkhzaya.E, CC BY-SA 4.0", "Хар_зүрхний_Хөх_нуур-1.jpg");
const ONON = photo("onon", "Онон гол, Дадал, Хэнтий", "Chinneeb, CC BY-SA 3.0", "OnonRiver.jpg");
const HERLEN = photo("herlen", "Хэрлэн гол", "Chinneeb, CC BY-SA 3.0", "Kherlen_River.jpg");
const HERLEN_HONDII = photo("herlen-hondii", "Хэрлэн голын хөндий", "Christopher Michel, CC BY 2.0", "Mongolia_(35352880322).jpg");
const RASHAAN_HAD = photo("rashaan-had", "Рашаан хад, Хэнтий", "GerritR, CC BY-SA 4.0", "Rashaan_Khad,_Mongolei.jpg");
const SUR_HARVAA = photo("naadam-sur", "Наадмын сур харваа, 2014", "Chinneeb, CC BY-SA 4.0", "Naadam2014Archery.JPG");
// Их дүйчин өдөр — Амарбаясгалант (урд нь алтан Бурхан багшийн хөшөө), Эрдэнэзуугийн суваргууд
const AMARBAYASGALANT = photo("amarbayasgalant", "Амарбаясгалант хийд, Сэлэнгэ", "Florian Nessler, CC BY-SA 4.0", "Kloster_Monastery_Amarbajasgalant.jpg");
const ERDENE_ZUU = photo("erdene-zuu", "Эрдэнэзуу хийд, Хархорин", "Alexandr frolov, CC BY-SA 4.0", "Erdene_Zuu_Monastery_04.jpg");
const SUVARGA = photo("erdene-zuu-suvarga", "Эрдэнэзуугийн суваргууд, Хархорин", "Rob Oo, CC BY 2.0", "Erdene_Zuu_(20328127960).jpg");

const FLAG = art("flag-mn", 72, 36);
// Төрийн баярууд: далбаа, алтан тоос, нутгийн зураг; өнгө нь өөр өөр (хөх, улаан, далбааны)
const STATE = {
  icon: FLAG,
  sky: GOLD_DUST,
  garland: { ...art("garland-flag", 200, 42), move: "swing" },
  cap: art("cap-flag", 24, 6),
  cardTone: "border-amber-300/40 from-red-950 via-blue-950 to-red-950",
  pillTone: "border-amber-300/50 from-red-900/90 via-blue-900/90 to-red-900/90",
  fireworks: true,
} satisfies Theme;
/** Өвлийн дундах баярт: хааяа цас, алтан тоос */
const SNOW_GOLD = [SNOW[0], GOLD_DUST[1]];

export const THEMES: Record<HolidayId, Theme> = {
  "shine-jil": {
    icon: "🎄",
    sky: SNOW,
    garland: { ...art("garland-lights", 140, 26), blink: ["/holiday/garland-lights-a.svg", "/holiday/garland-lights-b.svg"] },
    cap: art("cap-snow", 200, 12),
    cardTone: "border-red-500/30 from-emerald-950 via-emerald-900/70 to-red-950/80",
    pillTone: "border-red-400/40 from-emerald-900/85 to-red-900/85",
    fireworks: true,
  },
  "undsen-huuli": {
    ...STATE,
    sky: SNOW_GOLD,
    cardTone: "border-amber-300/40 from-blue-950 via-slate-900 to-blue-950",
    pillTone: "border-amber-300/50 from-blue-900/90 via-slate-800/90 to-blue-900/90",
    photos: [HOH_NUUR, HERLEN_HONDII, ONON],
  },
  "tsagaan-sar": {
    icon: lunarYearEmoji,
    sky: [SNOW[0], { ...art("sky-ulzii", 380, 460), dur: 45, y: 1 }],
    garland: { ...art("garland-hadag", 190, 44), move: "swing" },
    cap: art("cap-snow", 200, 12),
    cardTone: "border-sky-300/40 from-sky-950 via-sky-900/80 to-blue-950",
    pillTone: "border-sky-300/50 from-sky-800/90 to-blue-900/90",
  },
  "martiin-8": {
    icon: "🌷",
    sky: [
      { ...art("sky-petals-far", 230, 270), dur: 32, x: 1, y: 1 },
      { ...art("sky-petals-near", 340, 400), dur: 24, x: 1, y: 1 },
    ],
    garland: { ...art("garland-flowers", 176, 38), move: "swing" },
    cap: art("cap-flowers", 160, 18),
    cardTone: "border-pink-300/40 from-pink-950 via-pink-900/70 to-fuchsia-950",
    pillTone: "border-pink-300/50 from-pink-800/90 to-fuchsia-900/90",
  },
  "tsergiin-odor": {
    icon: "🎖️",
    sky: GOLD_DUST,
    garland: { ...art("garland-tug", 180, 34), move: "swing" },
    cap: art("cap-flag", 24, 6),
    cardTone: "border-gold/50 from-red-950 via-stone-950 to-blue-950",
    pillTone: "border-gold/60 from-red-900/90 to-blue-900/90",
    fireworks: true,
  },
  "ger-bul": {
    icon: "🧡",
    sky: [
      { ...art("sky-hearts-far", 260, 320), dur: 40, y: -1 },
      { ...art("sky-hearts-near", 380, 460), dur: 30, y: -1 },
    ],
    garland: { ...art("garland-hearts", 180, 36), move: "swing" },
    cap: art("cap-grass", 160, 14),
    cardTone: "border-orange-300/40 from-orange-950 via-rose-950 to-amber-950",
    pillTone: "border-orange-300/50 from-orange-800/90 to-rose-800/90",
  },
  "eh-ures": {
    icon: "🎈",
    sky: [
      { ...art("sky-balloons-far", 310, 430), dur: 42, y: -1 },
      { ...art("sky-balloons-near", 460, 640), dur: 30, y: -1 },
    ],
    garland: { ...art("garland-children", 186, 32), move: "swing" },
    cap: art("cap-grass", 160, 14),
    cardTone: "border-sky-300/40 from-sky-900 via-indigo-900/80 to-fuchsia-950",
    pillTone: "border-sky-300/50 from-sky-700/90 to-violet-800/90",
  },
  "burhan-bagsh": {
    icon: art("icon-lotus", 72, 80),
    sky: [{ ...art("sky-petals-far", 230, 270), dur: 44, x: 1, y: 1 }, GOLD_DUST[1]],
    garland: { ...art("garland-lotus", 180, 44), move: "swing" },
    cap: art("cap-lotus", 48, 12),
    cardTone: "border-amber-300/50 from-red-950 via-rose-950 to-amber-950",
    pillTone: "border-amber-300/60 from-red-900/90 to-amber-800/90",
    tall: true,
    photos: [AMARBAYASGALANT, ERDENE_ZUU, SUVARGA],
  },
  naadam: {
    icon: "🏇",
    sky: [{ ...art("sky-clouds-white", 1080, 160), dur: 110, x: 1, top: 72 }],
    garland: { ...art("garland-naadam", 200, 36), move: "swing" },
    cap: art("cap-grass", 160, 14),
    cardTone: "border-sky-300/40 from-sky-900 via-sky-950 to-emerald-950",
    pillTone: "border-amber-300/50 from-sky-800/90 to-emerald-800/90",
    fireworks: true,
    photos: [SUR_HARVAA, HERLEN, HERLEN_HONDII],
  },
  zaluuchuud: {
    icon: "🎉",
    sky: [
      { ...art("sky-confetti-far", 220, 260), dur: 26, y: 1 },
      { ...art("sky-confetti-near", 320, 380), dur: 17, y: 1 },
    ],
    garland: { ...art("garland-youth", 192, 34), move: "swing" },
    cap: art("cap-grass", 160, 14),
    cardTone: "border-cyan-300/40 from-blue-950 via-violet-950 to-fuchsia-950",
    pillTone: "border-cyan-300/50 from-blue-800/90 via-violet-800/90 to-fuchsia-800/90",
  },
  hicheel: {
    icon: "📚",
    sky: LEAVES,
    garland: { ...art("garland-school", 240, 42), move: "swing" },
    cap: art("cap-pencils", 160, 14),
    cardTone: "border-amber-300/40 from-emerald-950 via-teal-950 to-orange-950",
    pillTone: "border-amber-300/50 from-emerald-800/90 to-orange-800/90",
  },
  ahmad: {
    icon: "🍂",
    sky: LEAVES,
    garland: { ...art("garland-leaves", 180, 42), move: "swing" },
    cap: art("cap-leaves", 160, 16),
    cardTone: "border-amber-300/40 from-amber-950 via-orange-950 to-sky-950",
    pillTone: "border-amber-300/50 from-amber-800/90 to-sky-900/90",
  },
  "chinggis-haan": {
    icon: art("icon-suld", 72, 80),
    sky: [{ ...art("sky-clouds-gold", 1080, 160), dur: 130, x: 1, top: 72 }, ...GOLD_DUST],
    garland: { ...art("garland-alhan", 48, 22), move: "shine" },
    cap: art("cap-gold", 48, 8),
    cardTone: "border-gold/60 from-blue-950 via-slate-950 to-stone-950",
    pillTone: "border-gold/70 from-blue-950/95 to-slate-900/95",
    photos: [HOH_NUUR, ONON, RASHAAN_HAD, HERLEN],
  },
  "uls-tunhaglasan": {
    ...STATE,
    cardTone: "border-amber-300/40 from-red-950 via-red-900/70 to-amber-950",
    pillTone: "border-amber-300/50 from-red-900/90 via-red-800/90 to-amber-900/90",
    photos: [ONON, HERLEN_HONDII, HOH_NUUR],
  },
  "tusgaar-togtnol": { ...STATE, sky: SNOW_GOLD, photos: [HERLEN_HONDII, HOH_NUUR, ONON] },
};
