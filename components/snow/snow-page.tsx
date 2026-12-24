"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { SnowGame } from "@/components/snow/snow-game";

/** Сайтын тоглоомын хуудас: цонх дүүрэн */
export function SnowPage({ title, code }: { title: string; code: string | null }) {
  const router = useRouter();
  const forget = useCallback(() => window.history.replaceState(null, "", "/togloom"), []);
  // Сайтаас орсон бол байсан газар нь, холбоосоор шууд орсон бол нүүр рүү
  const close = useCallback(() => {
    if (document.referrer.startsWith(window.location.origin) || window.history.length > 2) router.back();
    else router.push("/");
  }, [router]);
  return (
    <main className="fixed inset-0 z-50 h-dvh">
      <SnowGame place="site" code={code} onCode={forget} onClose={close} title={title} music />
    </main>
  );
}
