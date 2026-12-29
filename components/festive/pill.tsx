import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { FestiveIcon } from "@/components/festive/icon";
import { THEMES } from "@/components/festive/themes";
import type { Festive } from "@/lib/festive";
import { cn } from "@/lib/utils";

type Props = {
  festive: Festive;
  /** Баруун талын цагаан тэмдэгт: дарахад юу нээгдэх */
  badge: ReactNode;
  /** Холбоос (сайт); өгөхгүй бол товч (апп) */
  href?: string;
  onClick?: (e: MouseEvent) => void;
  "data-bayar": string;
  /** Урт мэндчилгээ нарийн утсанд хоёр мөр болно */
  className?: string;
};

/** Баяр хүртэлх хоног, мэндчилгээтэй товч — дарахад тоглоом (components/snow/entry.tsx) эсвэл түүх (history.tsx) нээгдэнэ */
export function FestivePill({ festive, badge, href, className, ...rest }: Props) {
  const props = {
    ...rest,
    className: cn(
      "mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border bg-gradient-to-r py-1 pl-3.5 pr-1.5 text-sm font-semibold text-white shadow-lg shadow-black/40 transition hover:brightness-125 active:scale-95",
      THEMES[festive.id].pillTone,
      className
    ),
  };
  const content = (
    <>
      {/* Нарийн утсанд нэг мөрөнд багтана */}
      <span className="contents max-[400px]:hidden">
        <FestiveIcon festive={festive} />
      </span>
      <span className="min-w-0 text-balance">{festive.title}</span>
      <span className="flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-[#17265c]">{badge}</span>
    </>
  );
  if (href)
    return (
      <Link href={href} prefetch={false} {...props}>
        {content}
      </Link>
    );
  return (
    <button type="button" {...props}>
      {content}
    </button>
  );
}
