import type { Look } from "@/components/festive/scene/people";
import type { BuildId } from "@/components/festive/scene/skeleton";

// Баярын зургийн дүрүүд: хэн, ямар биетэй (build), юу өмссөн. Хувцас, малгай, үсийг зурдаг нь people.ts, head.ts.

const SKIN = "#eebd96";
const FAIR = "#f4cba9";
const TAN = "#dda479";
const BLACK = "#2a1f1e";
const BROWN = "#4f3325";
const GREY = "#bdb9b6";
const WHITE = "#f3f0ec";

// Түүхийн бүлгүүдийн дүрүүдэд ч (story/cast.ts)
export const summer = (build: BuildId, main: string, dark: string, sash: string, trim = "#ffd166", skin = SKIN): Look => ({ build, wear: "deel", skin, hand: skin, main, dark, trim, sash });
export const winter = (build: BuildId, main: string, dark: string, sash: string, fur: string, furDark: string, hand: string, skin = SKIN): Look => ({ build, wear: "deel", skin, hand, main, dark, trim: "#ffd166", sash, fur, furDark });
export const shirt = (build: BuildId, main: string, dark: string, legs: string, skin = SKIN): Look => ({ build, wear: "shirt", skin, hand: skin, main, dark, trim: "rgba(255,255,255,.55)", sash: "", legs, shoe: "#f4f6fb" });
export const child = (build: BuildId, main: string, dark: string, legs: string, skin = FAIR): Look => ({ ...shirt(build, main, dark, legs, skin), short: true });

const camo: [string, string] = ["#5b6b3c", "#a89468"];
export const soldier = (build: BuildId, skin = SKIN): Look => ({
  build, wear: "coat", skin, hand: skin, main: "#7d8a53", dark: "#5b6b3c", trim: "#46522f", sash: "#4c4633", legs: "#6d7a48", shoe: "#3a3026", camo,
  hat: { kind: "helmet", color: "#76834f" },
});

export const CAST = {
  // Өвлийн дээлтэй хүүхдүүд
  boyWinter: { ...winter("boy", "#d5323f", "#a01f2f", "#f4a72c", "#d97c38", "#a9562a", "#ffd166"), hat: { kind: "dome", color: "#a51c2c" } },
  girlWinter: { ...winter("girl", "#3f97de", "#2769a6", "#ff8fab", "#fffaf2", "#cbd3e2", "#ffffff", FAIR), hat: { kind: "peak", color: "#2f6fc4" }, hair: { kind: "braids", color: "#33211c" } },
  kidWinter: { ...winter("kid", "#2f9a67", "#1f6d48", "#ffe08a", "#8a5a3e", "#643c27", "#ffe08a", FAIR), hat: { kind: "knit", color: "#e8505b" } },
  manWinter: { ...winter("man", "#2c67b8", "#1a4687", "#ffb347", "#6b4330", "#4b2d1f", "#d9b878"), hat: { kind: "dome", color: "#1c4e9c" } },
  womanWinter: { ...winter("woman", "#bf3464", "#8a2049", "#7fd0a8", "#fffaf2", "#d9cbb9", "#fff1d6", FAIR), hat: { kind: "peak", color: "#a52a56" }, hair: { kind: "braids", color: "#33211c" } },
  // Өвлийн өвгөн, Цасан охин
  frost: { ...winter("man", "#cc2b36", "#971a25", "#ffd34d", "#ffffff", "#d5dcea", "#ffffff"), hat: { kind: "peak", color: "#c22a34" }, beard: "#ffffff" },
  snowMaiden: { ...winter("woman", "#8fd0f7", "#5b9fd6", "#ffffff", "#ffffff", "#cfdcf0", "#ffffff", FAIR), hat: { kind: "peak", color: "#6bb8ee" }, hair: { kind: "braids", color: "#c9973f" } },
  // Зуны дээлтэй хүмүүс
  man: { ...summer("man", "#2c67b8", "#1a4687", "#ffb347"), hat: { kind: "toorts", color: "#c92f3e" }, hair: { kind: "short", color: BLACK } },
  woman: { ...summer("woman", "#bf3464", "#8a2049", "#7fd0a8", "#ffe08a", FAIR), hair: { kind: "bun", color: BLACK } },
  girl: { ...summer("girl", "#e67634", "#b4561c", "#5ac8c0", "#fff1d6", FAIR), hair: { kind: "braids", color: "#33211c" } },
  boy: { ...summer("boy", "#3a9484", "#24695e", "#ffd166"), hat: { kind: "toorts", color: "#2f5fb0" }, hair: { kind: "short", color: BLACK } },
  // Ахмадууд
  grandpa: { ...summer("grandpa", "#7a4a2e", "#55301b", "#e8a53a", "#ffd166", TAN), hat: { kind: "toorts", color: "#8a2f34" }, hair: { kind: "short", color: GREY }, beard: WHITE },
  grandma: { ...summer("grandma", "#4d6a9c", "#33496f", "#c98fd6", "#e6eefc", TAN), hair: { kind: "bun", color: GREY }, glasses: true },
  grandpaWinter: { ...winter("grandpa", "#7a4a2e", "#55301b", "#e8a53a", "#6b4330", "#4b2d1f", TAN, TAN), hat: { kind: "peak", color: "#8a2f34" }, beard: WHITE },
  grandmaWinter: { ...winter("grandma", "#6b4c93", "#4a3269", "#f0b43c", "#efe6d8", "#c9b9a2", TAN, TAN), hat: { kind: "dome", color: "#4a3269" }, hair: { kind: "bun", color: GREY }, glasses: true },
  // Цэрэг
  soldier: soldier("man"),
  soldierTan: soldier("man", TAN),
  soldierWoman: { ...soldier("woman", FAIR), hat: { kind: "beret", color: "#2f5fb0" }, hair: { kind: "bun", color: BLACK } } as Look,
  officer: { build: "man", wear: "coat", skin: SKIN, hand: SKIN, main: "#2f4a3b", dark: "#1b2e24", trim: "#e9bf45", sash: "#e9bf45", legs: "#26392f", shoe: "#1c1a1a", hat: { kind: "officer", color: "#2f4a3b", trim: "#141414" }, hair: { kind: "short", color: BLACK }, medals: true },
  guard: { build: "man", wear: "armor", skin: SKIN, hand: "#ffffff", main: "#c22a34", dark: "#861722", trim: "#ffd34d", sash: "#ffd34d", hat: { kind: "duulga", color: "#b9c3d3", trim: "#ffd34d" } },
  warrior: { build: "man", wear: "armor", skin: TAN, hand: TAN, main: "#4d6288", dark: "#334463", trim: "#d9a63a", sash: "#a8322f", hat: { kind: "duulga", color: "#aab4c4", trim: "#e0a93a" } },
  // Байлдаан: дээлтэй морин цэргүүд; дайсан — аль ч улсын тэмдэггүй, нүүрээ далдалсан
  fighterBlue: { ...winter("man", "#2c67b8", "#1a4687", "#ffb347", "#6b4330", "#4b2d1f", TAN), hat: { kind: "peak", color: "#1c4e9c" }, strap: "#c08a4a" },
  fighterRed: { ...winter("man", "#c0323b", "#8a1e28", "#ffd34d", "#6b4330", "#4b2d1f", SKIN), hat: { kind: "peak", color: "#a51c2c" }, strap: "#8a5a34" },
  fighterGreen: { ...winter("youth", "#2f8a5f", "#1f6244", "#f0b43c", "#8a5a3e", "#643c27", SKIN), hat: { kind: "dome", color: "#1f6244" }, strap: "#8a5a34" },
  fighterBrown: { ...winter("man", "#96632f", "#6b431c", "#3f9df0", "#efe6d8", "#c9b9a2", TAN, TAN), hat: { kind: "peak", color: "#7a4a22" }, strap: "#4b2d1f" },
  foe: { build: "man", wear: "coat", skin: SKIN, hand: "#2c2c31", main: "#565a64", dark: "#383b44", trim: "#26282e", sash: "#2a2420", legs: "#454850", shoe: "#1d1b1b", hat: { kind: "cap", color: "#3c3f48", trim: "#17171a" }, hair: { kind: "short", color: BLACK }, mask: "#2d2e35" },
  // Чингис хааны өдөр: алтан дуулгат жанжин, хар хуягт дайсан
  general: { build: "man", wear: "armor", skin: TAN, hand: TAN, main: "#a3322c", dark: "#6f1c1e", trim: "#ffd34d", sash: "#ffd34d", hat: { kind: "duulga", color: "#f0c04a", trim: "#fff1c4" }, hair: { kind: "short", color: BLACK } },
  raider: { build: "man", wear: "armor", skin: SKIN, hand: "#2c2c31", main: "#43464f", dark: "#282a31", trim: "#7d828e", sash: "#26282e", hat: { kind: "duulga", color: "#5b606b", trim: "#8a8f9b" }, mask: "#2d2e35" },
  // Наадам
  wrestlerRed: { build: "wrestler", wear: "wrestler", skin: "#dfa377", hand: "#dfa377", main: "#d8323c", dark: "#a71f2a", trim: "#ffd34d", sash: "", hat: { kind: "toorts", color: "#c92f3e" }, hair: { kind: "short", color: BLACK } },
  wrestlerBlue: { build: "wrestler", wear: "wrestler", skin: "#d5976b", hand: "#d5976b", main: "#2a6fd0", dark: "#1c4f9a", trim: "#ffd34d", sash: "", hat: { kind: "toorts", color: "#2f5fb0" }, hair: { kind: "short", color: BLACK } },
  jockeyRed: { ...child("kid", "#e8434f", "#b92a37", "#3b5fa8"), hat: { kind: "cap", color: "#ffd23f", trim: "#e8434f" }, hair: { kind: "short", color: BLACK } },
  jockeyBlue: { ...child("kid", "#3a86e0", "#2563ad", "#e8434f"), hat: { kind: "cap", color: "#ff7f50", trim: "#2563ad" }, hair: { kind: "short", color: BLACK } },
  jockeyGreen: { ...child("kid", "#38b27a", "#24875a", "#6a4fc0"), hat: { kind: "cap", color: "#ffffff", trim: "#38b27a" }, hair: { kind: "short", color: BLACK } },
  // Зуны хүүхдүүд
  childYellow: { ...child("boy", "#ffc93c", "#dd9c12", "#3b78c9"), hair: { kind: "short", color: BROWN } },
  childPink: { ...child("girl", "#ff8fb8", "#dd6592", "#ffffff"), skirt: true, hair: { kind: "bows", color: BLACK } },
  childGreen: { ...child("boy", "#5cc98a", "#349a62", "#4a5a9c"), hair: { kind: "short", color: BLACK } },
  childPurple: { ...child("girl", "#a78bfa", "#775bd0", "#ffffff"), skirt: true, hair: { kind: "braids", color: BROWN } },
  toddler: { ...child("kid", "#ffc93c", "#dd9c12", "#3b78c9"), hair: { kind: "short", color: BROWN } },
  // Гэр бүл
  dad: { ...shirt("man", "#4f8fd6", "#3067a6", "#3d4a63"), shoe: "#5a3a2a", hair: { kind: "short", color: BLACK } },
  mom: { ...shirt("woman", "#ec6a85", "#c24762", "#f4cba9", FAIR), skirt: true, short: true, shoe: "#b83a56", hair: { kind: "long", color: BROWN } },
  // Бүсгүйчүүд
  lady: { ...shirt("woman", "#8d6be8", "#6243b8", "#f4cba9", FAIR), skirt: true, shoe: "#4a3390", hair: { kind: "long", color: BLACK } },
  ladyMint: { ...shirt("woman", "#2fb8a6", "#1c8778", "#f4cba9", FAIR), skirt: true, short: true, shoe: "#17695e", hair: { kind: "bun", color: BROWN } },
  // Залуус
  youthBlue: { ...shirt("youth", "#2f7fe0", "#1d59ab", "#2b3350"), short: true, hat: { kind: "cap", color: "#ff7a45", trim: "#d8572a" }, hair: { kind: "short", color: BLACK } },
  youthOrange: { ...shirt("youth", "#ff7a45", "#cf4f22", "#33415c"), hair: { kind: "short", color: BLACK } },
  youthPurple: { ...shirt("woman", "#a855f7", "#742bc6", "#2b2f45", FAIR), short: true, hair: { kind: "long", color: "#3a2436" } },
  // Сурагчид, багш
  pupilBoy: { ...shirt("boy", "#2c4a86", "#1d3566", "#27355a"), shoe: "#2a2320", hair: { kind: "short", color: BLACK }, bag: "#ff8a3c" },
  pupilGirl: { ...shirt("girl", "#2c4a86", "#1d3566", "#ffffff", FAIR), skirt: true, shoe: "#2a2320", hair: { kind: "bows", color: BLACK }, bag: "#ff6f91" },
  pupilSmall: { ...shirt("kid", "#2c4a86", "#1d3566", "#27355a", FAIR), shoe: "#2a2320", hair: { kind: "short", color: BROWN }, bag: "#37b67c" },
  teacher: { ...shirt("woman", "#b8406e", "#8a2850", "#f4cba9", FAIR), skirt: true, shoe: "#5f1c37", hair: { kind: "bun", color: BROWN }, glasses: true },
} satisfies Record<string, Look>;
