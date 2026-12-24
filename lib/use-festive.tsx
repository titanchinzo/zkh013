"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { festiveOn, festiveTime, snowGameOn, ubDay, type Festive, type FestiveSettings } from "@/lib/festive";

const Settings = createContext("");

/** Апп, таб нээлттэй үлдсэн бол буцаж ороход админы сонголтыг дахин асуух завсар */
const REFRESH_MS = 60_000;

/**
 * Админы сонголт («Баяр, дуу» — ямар дуу, аль баяр харагдах) бүх хуудсанд (app/layout.tsx). settings — серверээс JSON бичвэрээр:
 * дуу нь хуудастай хамт ирдэг тул iPhone дээр эхний товшилтоор шууд эхэлнэ. Утсан дээрх апп, компьютерийн аппын цонх хэдэн
 * өдөр дахин ачаалагдахгүй байж болох тул буцаж ороход нь шинэчилнэ.
 */
export function FestiveProvider({ settings, children }: { settings: string; children: React.ReactNode }) {
  // from — аль серверийн утгын дараа асуусан: хуудас шинэ утгатай ирвэл (router.refresh) тэр нь давамгайлна
  const [later, setLater] = useState({ from: settings, value: settings });
  useEffect(() => {
    let at = Date.now();
    const refresh = async () => {
      if (document.visibilityState !== "visible" || Date.now() - at < REFRESH_MS) return;
      at = Date.now();
      const res = await fetch("/api/festive").catch(() => null);
      const value = res?.ok ? await res.text().catch(() => null) : null;
      if (value) setLater({ from: settings, value });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [settings]);
  return <Settings value={later.from === settings ? later.value : settings}>{children}</Settings>;
}

// ?odor=2027-07-11 — тэр өдрийн төрхийг урьдчилж үзэх. Хуудас ачаалагдахад нэг удаа уншина: апп, сайт дотор шилжихэд хэвээр
// үлдэж, дахин ачаалахад арилна.
let preview: string | null | undefined;
// Сонголт бүрд сүүлд тооцсон нь — ижил өдөр, ижил сонголтод ижил объект (useSyncExternalStore)
type Today = { day: number; festive: Festive | null; game: Festive | null };
const known = new Map<string, Today>();

function current(settings: string): Today {
  if (preview === undefined) preview = new URLSearchParams(window.location.search).get("odor");
  const now = festiveTime(preview);
  const day = ubDay(now);
  const last = known.get(settings);
  if (last?.day === day) return last;
  const chosen = settings ? (JSON.parse(settings) as FestiveSettings) : undefined;
  const today = { day, festive: festiveOn(now, chosen), game: snowGameOn(now, chosen) };
  known.set(settings, today);
  return today;
}

/** Нээлттэй үлдсэн хуудас ч шөнө дунд өдөр солигдсоныг мэднэ (шинэ жилийн 00:00 цагт г.м): минут тутам, буцаж ороход */
function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Одоо харагдах баяр — зөвхөн хөтөч дээр тооцно (сервер дээр null — hydration зөрөхгүй) */
export function useFestive() {
  const settings = useContext(Settings);
  return useSyncExternalStore(subscribe, () => current(settings).festive, () => null);
}

/** «Цасны тулаан» тоглоом нээлттэй бол шинэ жил хүртэлх хоног (lib/festive.ts snowGameOn) */
export function useSnowGame() {
  const settings = useContext(Settings);
  return useSyncExternalStore(subscribe, () => current(settings).game, () => null);
}
