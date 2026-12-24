import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SnowPage } from "@/components/snow/snow-page";
import { festiveTime, snowGameOn } from "@/lib/festive";
import { getFestiveSettings } from "@/lib/festive-settings";
import { isCode } from "@/lib/snow/shared";

const description = "Шинэ жилийн цасаар тоглох тоглоом — утас, компьютерээсээ найзтайгаа холбогдож тоглоорой.";

// Улирлын тоглоом тул хайлтад оруулахгүй
export const metadata: Metadata = {
  title: "Цасны тулаан",
  description,
  robots: { index: false },
  openGraph: { title: "Цасны тулаан ❄️", description, images: [{ url: "/snow/og.jpg", width: 1200, height: 630 }] },
};

export const viewport: Viewport = { themeColor: "#1a2458", width: "device-width", initialScale: 1, viewportFit: "cover" };

/** «Цасны тулаан» — 12/15 – 1/15-нд нээлттэй. ?o=1234 — найзын урилгын код */
export default async function TogloomPage({ searchParams }: PageProps<"/togloom">) {
  const { o, odor } = await searchParams;
  const game = snowGameOn(festiveTime(typeof odor === "string" ? odor : null), await getFestiveSettings());
  if (game) return <SnowPage title={game.title} code={isCode(o) ? o : null} />;
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#1a2458] px-6 text-center text-white">
      <p className="text-6xl" aria-hidden>
        ⛄
      </p>
      <h1 className="text-2xl font-extrabold">Цасны тулаан одоо хаалттай</h1>
      <p className="max-w-sm text-white/85">Энэ тоглоом шинэ жилийн үеэр, 12-р сарын 15-наас нээгддэг.</p>
      <Link href="/" className="mt-2 rounded-full bg-white px-6 py-3 font-bold text-[#17265c]">
        Нүүр хуудас руу
      </Link>
    </main>
  );
}
