"use client";

import Link from "next/link";
import { FestiveIcon } from "@/components/festive/icon";
import { THEMES } from "@/components/festive/themes";
import type { Festive } from "@/lib/festive";
import { OPEN_SNOW } from "@/lib/in-app";
import { cn } from "@/lib/utils";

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
  const props = {
    "data-bayar": "play",
    className: cn(
      "mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border bg-gradient-to-r py-1 pl-3.5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-black/40 transition hover:brightness-125 active:scale-95",
      THEMES[game.id].pillTone
    ),
  };
  const content = (
    <>
      {/* Нарийн утсанд нэг мөрөнд багтана */}
      <span className="contents max-[400px]:hidden">
        <FestiveIcon festive={game} />
      </span>
      <span className="min-w-0">{game.title}</span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#17265c]">
        <SnowHop /> Тоглох
      </span>
    </>
  );
  if (onPlay)
    return (
      <button type="button" onClick={onPlay} {...props}>
        {content}
      </button>
    );
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={(e) => {
        if (window.parent === window || !document.documentElement.hasAttribute("data-in-app")) return;
        e.preventDefault();
        window.parent.postMessage(OPEN_SNOW, window.location.origin);
      }}
      {...props}
    >
      {content}
    </Link>
  );
}
