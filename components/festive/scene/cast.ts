import type { Look } from "@/components/festive/scene/people";

// Баярын зургийн дүрүүд: хэн юу өмссөн. Хувцасны өнгө, малгай, үс — зурдаг нь people.ts.

const SKIN = "#f9d3b0";
const FAIR = "#fbdcc0";
const TAN = "#f0bf96";
const BLACK = "#2f2220";
const BROWN = "#5b3a29";
const GREY = "#c9c6c4";
const WHITE = "#f3f0ec";

const summer = (main: string, dark: string, sash: string, trim = "#ffd166", skin = SKIN): Look => ({ wear: "deel", skin, hand: skin, main, dark, trim, sash });
const winter = (main: string, dark: string, sash: string, fur: string, furDark: string, hand: string, skin = SKIN): Look => ({ wear: "deel", skin, hand, main, dark, trim: "#ffd166", sash, fur, furDark });
const shirt = (main: string, dark: string, legs: string, skin = SKIN): Look => ({ wear: "shirt", skin, hand: skin, main, dark, trim: "rgba(255,255,255,.55)", sash: "", legs, shoe: "#f4f6fb" });
const child = (main: string, dark: string, legs: string, skin = FAIR): Look => ({ ...shirt(main, dark, legs, skin), short: true });

const camo: [string, string] = ["#5b6b3c", "#a89468"];
const soldier = (skin = SKIN): Look => ({
  wear: "coat", skin, hand: skin, main: "#7d8a53", dark: "#5b6b3c", trim: "#46522f", sash: "#4c4633", legs: "#6d7a48", shoe: "#3a3026", camo,
  hat: { kind: "helmet", color: "#76834f" },
});

export const CAST = {
  // Өвлийн дээлтэй хүүхдүүд
  boyWinter: { ...winter("#e23b45", "#b3212f", "#f4a72c", "#e9863a", "#c5642a", "#ffd166"), hat: { kind: "dome", color: "#a51c2c" } },
  girlWinter: { ...winter("#4aa3e8", "#2b78b8", "#ff8fab", "#fffaf2", "#cbd3e2", "#ffffff", FAIR), hat: { kind: "peak", color: "#2f6fc4" }, hair: { kind: "braids", color: "#33211c" } },
  kidWinter: { ...winter("#35a06d", "#22774e", "#ffe08a", "#8a5a3e", "#643c27", "#ffe08a"), hat: { kind: "knit", color: "#e8505b" } },
  manWinter: { ...winter("#2f6fc4", "#1d4f97", "#ffb347", "#6b4330", "#4b2d1f", "#e8c98a"), hat: { kind: "dome", color: "#1c4e9c" } },
  womanWinter: { ...winter("#c93a6a", "#982550", "#7fd0a8", "#fffaf2", "#d9cbb9", "#fff1d6", FAIR), hat: { kind: "peak", color: "#a52a56" }, hair: { kind: "braids", color: "#33211c" } },
  // Өвлийн өвгөн, Цасан охин
  frost: { ...winter("#d8323c", "#a71f2a", "#ffd34d", "#ffffff", "#d5dcea", "#ffffff"), hat: { kind: "peak", color: "#c22a34" }, beard: "#ffffff" },
  snowMaiden: { ...winter("#8fd0f7", "#5fa6dc", "#ffffff", "#ffffff", "#cfdcf0", "#ffffff", FAIR), hat: { kind: "peak", color: "#6bb8ee" }, hair: { kind: "braids", color: "#e0b45c" } },
  // Зуны дээлтэй хүмүүс
  man: { ...summer("#2f6fc4", "#1d4f97", "#ffb347"), hat: { kind: "toorts", color: "#c92f3e" }, hair: { kind: "short", color: BLACK } },
  woman: { ...summer("#c93a6a", "#982550", "#7fd0a8", "#ffe08a", FAIR), hair: { kind: "bun", color: BLACK } },
  girl: { ...summer("#f0803c", "#c65f22", "#5ac8c0", "#fff1d6", FAIR), hair: { kind: "braids", color: "#33211c" } },
  boy: { ...summer("#3f9e8f", "#2a776b", "#ffd166"), hat: { kind: "toorts", color: "#2f5fb0" }, hair: { kind: "short", color: BLACK } },
  // Ахмадууд
  grandpa: { ...summer("#7a4a2e", "#5a331d", "#e8a53a", "#ffd166", TAN), hat: { kind: "toorts", color: "#8a2f34" }, hair: { kind: "short", color: GREY }, beard: WHITE },
  grandma: { ...summer("#4d6a9c", "#364d78", "#c98fd6", "#e6eefc", TAN), hair: { kind: "bun", color: GREY }, glasses: true },
  grandpaWinter: { ...winter("#7a4a2e", "#5a331d", "#e8a53a", "#6b4330", "#4b2d1f", TAN, TAN), hat: { kind: "peak", color: "#8a2f34" }, beard: WHITE },
  // Цэрэг
  soldier: soldier(),
  soldierTan: soldier(TAN),
  soldierWoman: { ...soldier(FAIR), hat: { kind: "beret", color: "#2f5fb0" }, hair: { kind: "bun", color: BLACK } } as Look,
  officer: { wear: "coat", skin: SKIN, hand: SKIN, main: "#2f4a3b", dark: "#1f3429", trim: "#ffd34d", sash: "#ffd34d", legs: "#26392f", shoe: "#1c1a1a", hat: { kind: "cap", color: "#2f4a3b", trim: "#141414" }, hair: { kind: "short", color: BLACK }, medals: true },
  guard: { wear: "deel", skin: SKIN, hand: "#ffffff", main: "#c22a34", dark: "#8d1a24", trim: "#ffd34d", sash: "#ffd34d", hat: { kind: "duulga", color: "#b9c3d3", trim: "#ffd34d" } },
  warrior: { wear: "deel", skin: TAN, hand: TAN, main: "#5a6f94", dark: "#3f5275", trim: "#ffcf4a", sash: "#a8322f", hat: { kind: "duulga", color: "#aab4c4", trim: "#e0a93a" } },
  // Наадам
  wrestlerRed: { wear: "wrestler", skin: "#eebc92", hand: "#eebc92", main: "#d8323c", dark: "#a71f2a", trim: "#ffd34d", sash: "", hat: { kind: "toorts", color: "#c92f3e" }, hair: { kind: "short", color: BLACK } },
  wrestlerBlue: { wear: "wrestler", skin: "#e8b286", hand: "#e8b286", main: "#2a6fd0", dark: "#1c4f9a", trim: "#ffd34d", sash: "", hat: { kind: "toorts", color: "#2f5fb0" }, hair: { kind: "short", color: BLACK } },
  jockeyRed: { ...child("#e8434f", "#b92a37", "#3b5fa8"), hat: { kind: "cap", color: "#ffd23f", trim: "#e8434f" }, hair: { kind: "short", color: BLACK } },
  jockeyBlue: { ...child("#3a86e0", "#2563ad", "#e8434f"), hat: { kind: "cap", color: "#ff7f50", trim: "#2563ad" }, hair: { kind: "short", color: BLACK } },
  jockeyGreen: { ...child("#38b27a", "#24875a", "#6a4fc0"), hat: { kind: "cap", color: "#ffffff", trim: "#38b27a" }, hair: { kind: "short", color: BLACK } },
  // Зуны хүүхдүүд
  childYellow: { ...child("#ffc93c", "#e6a817", "#3b78c9"), hair: { kind: "short", color: BROWN } },
  childPink: { ...child("#ff8fb8", "#e06a98", "#ff8fb8"), skirt: true, hair: { kind: "bows", color: BLACK } },
  childGreen: { ...child("#5cc98a", "#3aa069", "#4a5a9c"), hair: { kind: "short", color: BLACK } },
  childPurple: { ...child("#a78bfa", "#7f63d6", "#a78bfa"), skirt: true, hair: { kind: "braids", color: BROWN } },
  // Гэр бүл
  dad: { ...shirt("#4f8fd6", "#356fb3", "#3d4a63"), hair: { kind: "short", color: BLACK } },
  mom: { ...shirt("#f0708a", "#cf4f6b", "#f0708a", FAIR), skirt: true, hair: { kind: "long", color: BROWN } },
  // Бүсгүйчүүд
  lady: { ...shirt("#8d6be8", "#6c4cc4", "#8d6be8", FAIR), skirt: true, hair: { kind: "long", color: BLACK } },
  ladyMint: { ...shirt("#2fb8a6", "#1f8f80", "#2fb8a6", FAIR), skirt: true, hair: { kind: "bun", color: BROWN } },
  // Залуус
  youthBlue: { ...shirt("#2f7fe0", "#1d59ab", "#2b3350"), hat: { kind: "cap", color: "#ff7a45", trim: "#d8572a" }, hair: { kind: "short", color: BLACK } },
  youthOrange: { ...shirt("#ff7a45", "#d8572a", "#33415c"), hair: { kind: "short", color: BLACK } },
  youthPurple: { ...shirt("#a855f7", "#7c2fd0", "#2b2f45", FAIR), hair: { kind: "long", color: "#3a2436" } },
  // Сурагчид, багш
  pupilBoy: { ...shirt("#2c4a86", "#1d3566", "#27355a"), sash: "", hair: { kind: "short", color: BLACK }, bag: "#ff8a3c" },
  pupilGirl: { ...shirt("#2c4a86", "#1d3566", "#2c4a86", FAIR), skirt: true, hair: { kind: "bows", color: BLACK }, bag: "#ff6f91" },
  pupilSmall: { ...shirt("#2c4a86", "#1d3566", "#27355a", FAIR), hair: { kind: "short", color: BROWN }, bag: "#37b67c" },
  teacher: { ...shirt("#b8406e", "#8f2c53", "#3a2f45", FAIR), skirt: true, hair: { kind: "bun", color: BROWN }, glasses: true },
} satisfies Record<string, Look>;
