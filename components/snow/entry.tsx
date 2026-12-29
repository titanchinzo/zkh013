"use client";

import type { MouseEvent } from "react";
import { FestivePill } from "@/components/festive/pill";
import type { Festive } from "@/lib/festive";
import { OPEN_SNOW } from "@/lib/in-app";

// Шинэ жил хүртэлх хоног — дарахад «Цасны тулаан» нээгдэнэ. Сайтын нүүр, аппын «Нүүр», компьютерийн аппын мэндчилгээнд.

const CSS = `
.snow-hop { display: inline-block; transform-origin: 50% 90%; animation: snow-hop 2.8s ease-in-out infinite; }
@keyframes snow-hop { 0%, 62%, 100% { transform: none; } 68% { transform: translateY(-22%) rotate(-9deg); } 76% { transform: none; } 82% { transform: translateY(-14%) rotate(8deg); } 90% { transform: none; } }
html[data-desktop-app] .snow-hop { animation-timing-function: steps(24); }
@media (prefers-reduced-motion: reduce) { .snow-hop { animation: none; } }
`;

/** Үсрэх цасан хүн — тоглоом байгааг анзааруулна */
export function SnowHop() {
  return (
    <span className="snow-hop" aria-hidden>
      <style>{CSS}</style>⛄
    </span>
  );
}

/** onPlay — апп дотор; үгүй бол href (сайт). Аппын «Сайт» (iframe) дотор бол апп өөрөө бүтэн дэлгэцээр нээнэ. */
export function SnowPill({ game, href = "/togloom", onPlay }: { game: Festive; href?: string; onPlay?: () => void }) {
  const inApp = (e: MouseEvent) => {
    if (window.parent === window || !document.documentElement.hasAttribute("data-in-app")) return;
    e.preventDefault();
    window.parent.postMessage(OPEN_SNOW, window.location.origin);
  };
  const badge = (
    <>
      <SnowHop /> Тоглох
    </>
  );
  return <FestivePill festive={game} badge={badge} href={onPlay ? undefined : href} onClick={onPlay ?? inApp} data-bayar="play" />;
}
