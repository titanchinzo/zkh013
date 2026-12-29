import { CAST, child, shirt, soldier, summer, winter } from "@/components/festive/scene/cast";
import type { Look } from "@/components/festive/scene/people";
import type { BuildId } from "@/components/festive/scene/skeleton";

// Түүхийн бүлгүүдийн дүрүүд: лам, ноёд, хаан, журамт цэрэг, 1930-аад оны цэрэг, 1960–1990-ээд оны хотынхон, гадаад зочид.

const SKIN = "#eebd96";
const FAIR = "#f4cba9";
const TAN = "#dda479";
const DARK = "#7a4a2e";
const BLACK = "#2a1f1e";
const BROWN = "#5a3a26";
const GREY = "#bdb9b6";
const WHITE = "#f3f0ec";
const short = { kind: "short", color: BLACK } as const;
const bun = { kind: "bun", color: BLACK } as const;

/** Хослол, пальтотой хотын хүн */
const suit = (build: BuildId, main: string, dark: string, skin = SKIN, hair: Look["hair"] = short): Look => ({ ...shirt(build, main, dark, main, skin), shoe: "#241e1e", hair });
const coat = (build: BuildId, main: string, dark: string, fur: string, furDark: string, hat: Look["hat"], skin = SKIN): Look => ({ build, wear: "coat", skin, hand: "#3a3038", main, dark, trim: dark, sash: "", legs: "#2c3040", shoe: "#241e1e", fur, furDark, hat });
/** 1930–1940-өөд оны цэрэг: ногоовтор шаргал гимнастёрк */
const khaki = (skin: string, hat: Look["hat"]): Look => ({ build: "man", wear: "coat", skin, hand: skin, main: "#a2955c", dark: "#776c3e", trim: "#5d5430", sash: "#5a3a22", legs: "#8f834f", shoe: "#2f2620", hat, hair: short });

export const ROLE = {
  // Лам нар: нүцгэн толгой, хүрэн улаан лавшиг, шар бүс
  lama: summer("man", "#98282c", "#6a1a20", "#f2a62c", "#ffcf4a", TAN),
  lamaYoung: summer("youth", "#a8322f", "#7c1f22", "#f2a62c", "#ffcf4a"),
  lamaOld: { ...summer("grandpa", "#8a2428", "#5f161c", "#e8b53a", "#ffcf4a", TAN), beard: WHITE },
  highLama: { ...summer("grandpa", "#dc9a26", "#a06a14", "#a8262e", "#fff1c4", TAN), hat: { kind: "toorts", color: "#f2bd36" } },
  novice: { ...CAST.boy, main: "#a8322f", dark: "#7c1f22", trim: "#ffcf4a", sash: "#f2a62c", hat: undefined, hair: undefined },
  /** VIII Богд: шар торгон дээл, хар нүдний шилтэй */
  bogd: { ...summer("man", "#f0b429", "#b97a14", "#c2303a", "#fff6d0"), hat: { kind: "toorts", color: "#f7c93f", trim: "#fff6d0" }, hair: short, glasses: true },
  zanabazar: { ...summer("man", "#a8302c", "#741c20", "#f2b63a", "#ffd166"), hair: undefined },
  zanabazarBoy: { ...CAST.kidWinter, main: "#f0b429", dark: "#b97a14", trim: "#fff6d0", sash: "#c2303a", fur: undefined, furDark: undefined, hand: FAIR, hat: { kind: "toorts", color: "#f7c93f" } } as Look,
  /** Түмэдийн Алтан хаан, Халхын Автай хан */
  altan: { ...summer("man", "#d99a2b", "#9c6716", "#a8262e", "#fff1c4", TAN), fur: "#6b4a30", furDark: "#4a3220", hat: { kind: "dome", color: "#a8262e", trim: "#ffcf4a" }, beard: "#4a3a34" },
  avtai: { ...summer("man", "#2f5fae", "#1d3f7c", "#f0b43c", "#ffd166", TAN), fur: "#7a5638", furDark: "#54381f", hat: { kind: "peak", color: "#a8262e", trim: "#ffcf4a" }, beard: "#3a2c28" },
  mason: { ...summer("man", "#8a6a44", "#5f472b", "#4a7a9c", "#c9a878", TAN), hat: { kind: "scarf", color: "#e6dcc4" } },
  masonYoung: { ...summer("youth", "#6a7c52", "#485638", "#b5562e", "#c2cc9e", SKIN), hat: { kind: "scarf", color: "#d8a24a" } },
  /** Зурхайч лам */
  astrologer: { ...summer("grandpa", "#8a2428", "#5f161c", "#e8b53a", "#ffcf4a", TAN), beard: WHITE, glasses: true, hat: { kind: "toorts", color: "#f2bd36" } },
  // Ноёд, түшмэд
  nobleBlue: { ...summer("man", "#234a8f", "#152f63", "#f0b43c", "#ffd166"), hat: { kind: "toorts", color: "#b3262e" }, hair: short },
  nobleGreen: { ...summer("man", "#2c6a58", "#1b463a", "#f0b43c", "#ffe08a", TAN), hat: { kind: "toorts", color: "#234a8f" }, hair: short },
  noblePurple: { ...summer("grandpa", "#5c3a7a", "#3d2456", "#f0b43c", "#ffe08a", TAN), hat: { kind: "toorts", color: "#7a2430" }, beard: "#5a504e" },
  nobleWinter: { ...winter("man", "#234a8f", "#152f63", "#f0b43c", "#5a3a26", "#3c2618", SKIN), hat: { kind: "peak", color: "#7a2430" } },
  crier: { ...winter("man", "#2a5a9c", "#1a3c70", "#f0b43c", "#6b4330", "#4b2d1f", SKIN), hat: { kind: "peak", color: "#c2303a" } },
  amban: { ...winter("man", "#3c4050", "#262935", "#6a5a4a", "#4a4448", "#322e33", SKIN), hat: { kind: "dome", color: "#2c2f3a" } },
  // Их Монголын үе
  khan: { ...summer("man", "#f2efe6", "#c8c0ae", "#c08a2e", "#e0b04a", TAN), fur: "#8a6242", furDark: "#5f4028", hat: { kind: "dome", color: "#e9dfca", trim: "#e0b04a" }, beard: "#7d7672" },
  khanYoung: { ...summer("man", "#2f5fae", "#1d3f7c", "#e0a53a", "#ffd166", TAN), fur: "#7a5638", furDark: "#54381f", hat: { kind: "dome", color: "#234a8f", trim: "#e0b04a" }, beard: "#3a2c28" },
  khatun: { ...summer("woman", "#f4f1ea", "#cfc6b6", "#5ab0a0", "#e0b04a", FAIR), hair: { kind: "braids", color: BLACK }, hat: { kind: "toorts", color: "#e9e2d2", trim: "#e0b04a" } },
  scribe: { ...summer("grandpa", "#4a6a5c", "#30483e", "#c9a25e", "#e6dcc0", SKIN), hat: { kind: "scarf", color: "#d9cdb4" }, beard: "#8a827c" },
  judge: { ...summer("man", "#38508c", "#22335e", "#e0a53a", "#ffd166", TAN), hat: { kind: "toorts", color: "#a8262e" }, hair: short, beard: "#3a2c28" },
  whiteMan: { ...summer("man", "#f7f5ef", "#cbc5b8", "#5aa8e0", "#ffd166", TAN), hat: { kind: "toorts", color: "#f1ece0" }, hair: short },
  whiteWoman: { ...summer("woman", "#fbf9f4", "#d3cdc0", "#e0a53a", "#ffd166", FAIR), hair: { kind: "braids", color: BLACK } },
  whiteElder: { ...summer("grandpa", "#f2efe6", "#c4bdae", "#5aa8e0", "#ffd166", TAN), hat: { kind: "toorts", color: "#efe8d8" }, beard: WHITE },
  /** Марко Поло */
  marco: { ...summer("man", "#7a2f3c", "#521d28", "#c9a25e", "#e8d3a0", FAIR), hat: { kind: "beret", color: "#2f3d5c", trim: "#c9a25e" }, hair: { kind: "short", color: BROWN }, beard: "#6a4630" },
  elderWinter: { ...winter("grandpa", "#6b5236", "#4a3722", "#3f8fd0", "#cfc4b2", "#a89a86", TAN, TAN), hat: { kind: "dome", color: "#5a4028" }, beard: WHITE },
  // 1921: журамт цэрэг
  commander: { ...winter("man", "#24407a", "#152a56", "#c2303a", "#5a3a26", "#3c2618", SKIN), hat: { kind: "peak", color: "#1f3a70", trim: "#ffd166" }, strap: "#7a4a2a" },
  summerRed: { ...summer("man", "#b0343a", "#7c2027", "#f0b43c"), hat: { kind: "toorts", color: "#234a8f" }, hair: short, strap: "#7a4a2a" },
  summerBlue: { ...summer("man", "#2c5ca6", "#1a3e78", "#f0b43c", "#ffd166", TAN), hat: { kind: "toorts", color: "#a8262e" }, hair: short, strap: "#7a4a2a" },
  summerBrown: { ...summer("man", "#8a5a30", "#5f3a1b", "#3f8fd0", "#ffe08a", TAN), hat: { kind: "toorts", color: "#7a2430" }, hair: short, strap: "#4b2d1f" },
  summerGreen: { ...summer("youth", "#2f7a5a", "#1e5440", "#f0b43c"), hat: { kind: "toorts", color: "#a8262e" }, hair: short, strap: "#7a4a2a" },
  // 1929–1945 оны цэрэг
  signalman: khaki(SKIN, { kind: "cap", color: "#8f834f", trim: "#5d5430" }),
  signalmanTan: khaki(TAN, { kind: "cap", color: "#8f834f", trim: "#5d5430" }),
  rifleman: khaki(TAN, { kind: "helmet", color: "#7d7a4a" }),
  trooper: khaki(SKIN, { kind: "officer", color: "#8f834f", trim: "#2f2620" }),
  janchiv: { ...khaki(SKIN, undefined), medals: undefined },
  // Гадаад төлөөлөгч, зочид
  envoy: suit("man", "#32405e", "#212b42", FAIR, { kind: "short", color: "#7a5a3a" }),
  envoyDark: { ...suit("man", "#3a3a40", "#26262b"), glasses: true },
  // 1920-иод оны хурлын төлөөлөгчид: дээлтэй ардууд
  herder: { ...CAST.fighterBrown, strap: undefined },
  herderBlue: { ...CAST.fighterBlue, strap: undefined },
  herderRed: { ...CAST.fighterRed, strap: undefined },
  herderGreen: { ...CAST.fighterGreen, strap: undefined },
  /** Эрх ямбаа орхисон ноён: малгайгаа авсан */
  nobleBare: { ...summer("man", "#2c6a58", "#1b463a", "#f0b43c", "#ffe08a", TAN), hair: short },
  chairman: { ...winter("man", "#4a3a6a", "#30254a", "#f0b43c", "#3c2c22", "#281c14", SKIN), hat: undefined, hair: short, glasses: true } as Look,
  youthLeader: { ...summer("youth", "#2a4a80", "#1a3058", "#c2303a"), hair: short },
  youthWoman: { ...summer("woman", "#3c7a70", "#275248", "#f0b43c", "#ffe08a", FAIR), hair: { kind: "braids", color: BLACK } },
  student21: { ...suit("youth", "#4a5268", "#30374a"), hat: { kind: "cap", color: "#3a4054", trim: "#22263a" } },
  // 1950–1980-аад он
  builder: { ...shirt("man", "#3f6fa8", "#294d7a", "#34507a", TAN), shoe: "#3a2c22", hair: short, hat: { kind: "helmet", color: "#f2b632" } },
  builderWoman: { ...shirt("woman", "#c0563f", "#8a3828", "#34507a", FAIR), shoe: "#3a2c22", hair: bun, hat: { kind: "scarf", color: "#e9e2d2" } },
  welder: { ...shirt("man", "#5a6472", "#3c4450", "#3c4450"), shoe: "#241e1e", hat: { kind: "helmet", color: "#e8743a" }, hair: short },
  pioneerBoy: { ...child("boy", "#ffffff", "#c9d4e8", "#2c3f6e"), hair: short },
  pioneerGirl: { ...child("girl", "#ffffff", "#c9d4e8", "#ffffff"), hair: { kind: "bows", color: BLACK } },
  pioneerKid: { ...child("kid", "#ffffff", "#c9d4e8", "#2c3f6e"), hair: { kind: "short", color: BROWN } },
  // 1967: дэлхийн оюутнууд
  worldAfrica: { ...shirt("youth", "#e8a33a", "#b27420", "#2f3a56", DARK), hair: short },
  worldIndia: { ...shirt("woman", "#e0567a", "#a8385a", "#f4cba9", "#a8704a"), skirt: true, hair: { kind: "braids", color: BLACK }, shoe: "#7a2f48" },
  worldEurope: { ...shirt("youth", "#4a9ad8", "#2c70a8", "#c9b48a", "#f8d6bc"), hair: { kind: "short", color: "#d8a850" } },
  worldLatin: { ...shirt("woman", "#38a878", "#237a55", "#f4cba9", "#d8a07a"), skirt: true, short: true, hair: { kind: "long", color: "#3a2418" }, shoe: "#1f5a40" },
  // 1989–1992: өвлийн пальтотой хотынхон
  city1: coat("man", "#44506e", "#2c3650", "#4a3a30", "#32261f", { kind: "dome", color: "#3a2c24" }),
  city2: coat("woman", "#a8485a", "#78303e", "#e9dcc8", "#c4b39a", { kind: "knit", color: "#f0e2ce" }, FAIR),
  city3: coat("youth", "#5a6a4a", "#3c4832", "#5a4030", "#3c2a1e", { kind: "knit", color: "#c2404a" }),
  city4: coat("man", "#6a5240", "#48382a", "#3a2c24", "#261c16", { kind: "dome", color: "#4a382c" }, TAN),
  city5: coat("woman", "#3a7a94", "#265468", "#f0e8da", "#cabfae", { kind: "knit", color: "#ffffff" }, FAIR),
  speaker: { ...coat("youth", "#2f3d5c", "#1f2940", "#4a3a30", "#32261f", undefined), hair: short },
  member: suit("man", "#3a4660", "#262f44"),
  memberTan: suit("man", "#54504c", "#383532", TAN),
  memberWoman: { ...suit("woman", "#8a3a56", "#5f263a", FAIR, bun), skirt: true, legs: "#f4cba9" },
  memberDeel: { ...summer("man", "#2f5f9c", "#1d406e", "#f0b43c", "#ffd166", TAN), hair: short },
  memberOld: { ...suit("grandpa", "#4a4a54", "#30303a", TAN, { kind: "short", color: GREY }), glasses: true },
  // Энхийг сахиулагчид, тэдний туслах хүүхдүүд
  peacekeeper: { ...soldier("man"), main: "#b39a6c", dark: "#8d7750", legs: "#a68d60", trim: "#6e5c3a", camo: ["#8a744c", "#d0bb90"], hat: { kind: "helmet", color: "#4b8fdc" } } as Look,
  peaceWoman: { ...soldier("woman", FAIR), main: "#b39a6c", dark: "#8d7750", legs: "#a68d60", trim: "#6e5c3a", camo: ["#8a744c", "#d0bb90"], hat: { kind: "beret", color: "#4b8fdc" }, hair: bun } as Look,
  savannaBoy: { ...child("boy", "#f2a03d", "#c07420", "#3b6fa8", DARK), hair: short },
  savannaGirl: { ...child("girl", "#4ac0a8", "#2c8a78", "#7a4a2e", DARK), skirt: true, hair: { kind: "bows", color: BLACK } },
  savannaKid: { ...child("kid", "#e8567a", "#b03a58", "#4a5a9c", DARK), hair: short },
  savannaMother: { ...shirt("woman", "#8a4fc0", "#5f3088", DARK, DARK), skirt: true, hair: bun, hat: { kind: "scarf", color: "#f2b63a" } },
} satisfies Record<string, Look>;
