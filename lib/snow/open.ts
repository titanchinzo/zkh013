import "server-only";
import { snowGameOn } from "@/lib/festive";
import { getFestiveSettings } from "@/lib/festive-settings";

/** Тоглоом одоо нээлттэй эсэх: 12/15 – 1/15, админ хаагаагүй. Хөгжүүлэлтэд огноо харгалзахгүй */
export async function snowOpen() {
  const settings = await getFestiveSettings();
  if (process.env.NODE_ENV !== "production") return !settings.gameOff;
  return snowGameOn(Date.now(), settings) !== null;
}

export const CLOSED = "Цасны тулаан одоо хаалттай байна";
