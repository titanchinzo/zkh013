"use client";

import { useSyncExternalStore } from "react";

// Компьютерийн аппын цонх (<html data-desktop-app>, lib/in-app.ts) ба өргөн эсэх — app/globals.css-ийн desktop:,
// desktop-wide: хувилбаруудтай ижил. Сервер дээр, анхны зурагт false (hydration-д аюулгүй).
const WIDE = "(min-width: 56rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const inDesktopApp = () => document.documentElement.hasAttribute("data-desktop-app");
const wideDesktop = () => inDesktopApp() && window.matchMedia(WIDE).matches;

/** desktop — компьютерийн аппын цонх; wide — өргөн (чатын жагсаалт, яриа зэрэгцэнэ) */
export function useDesktopLayout() {
  const desktop = useSyncExternalStore(subscribe, inDesktopApp, () => false);
  const wide = useSyncExternalStore(subscribe, wideDesktop, () => false);
  return { desktop, wide };
}
