import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { HolidayStory } from "@/components/festive/history";
import { StoryScene } from "@/components/festive/story-scene";
import { Sources } from "@/components/history-parts";
import { MglHeading } from "@/components/mgl/mgl-heading";
import { MglBand } from "@/components/mgl/mgl-ornaments";
import { MglScroller } from "@/components/mgl/mgl-scroller";
import { HOLIDAY_HISTORY, historyId, type HistoryId } from "@/lib/holiday-history";
import { toMgl } from "@/lib/mgl/convert";
import { getTranslator, type Translate } from "@/lib/mgl/server";
import { SITE_NAME, SITE_OG_IMAGE } from "@/lib/site";

/** Баярын түүх (lib/holiday-history.ts) — нүүр хуудасны хөдөлгөөнт зураг, мэндчилгээг дарахад; жилийн аль ч үед нээлттэй */
export async function generateMetadata({ params }: PageProps<"/bayar/[id]">): Promise<Metadata> {
  const id = historyId((await params).id);
  if (!id) return { title: "Баярын түүх олдсонгүй" };
  const { title, lead: description } = HOLIDAY_HISTORY[id];
  const url = `/bayar/${id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: SITE_NAME, locale: "mn_MN", url, title, description, images: [SITE_OG_IMAGE] },
  };
}

export default async function HolidayPage({ params }: PageProps<"/bayar/[id]">) {
  const id = historyId((await params).id);
  if (!id) notFound();
  const { script, t } = await getTranslator();
  if (script === "mgl") return <MglStory id={id} t={t} />;
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Nav />
      {/* Утсанд зураг нь цэсний доороос дэлгэцийн өргөнөөр эхэлнэ */}
      <main className="mx-auto w-full max-w-3xl flex-1 pb-20 pt-16 md:px-4 md:pt-28">
        <HolidayStory id={id} place="site" />
        <Link href="/" className="mx-4 mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline md:mx-0">
          <ArrowLeft className="size-4" aria-hidden /> Нүүр хуудас
        </Link>
      </main>
      <Footer />
    </div>
  );
}

/** Монгол бичгийн горим: зургийн доор босоо бичвэр, хэвтээ гүйлгэнэ. Хоёулаа нэг дэлгэцэнд багтаж, зураг нь уншиж байгаа бүлгээ дагана */
async function MglStory({ id, t }: { id: HistoryId; t: Translate }) {
  const history = HOLIDAY_HISTORY[id];
  // Толь бичигт (mgl:sync) хараахан ороогүй бол мэдээ шиг хөрвүүлж кэшлэнэ
  const [title, date, lead, ...rest] = await toMgl([
    history.title,
    history.date,
    history.lead,
    ...history.sources.map((source) => source.label),
    ...history.chapters.flatMap(({ when, title, text }) => [when, title, text]),
  ]);
  const sources = history.sources.map((source, i) => ({ ...source, label: rest[i] }));
  const chapters = history.chapters.map((_, i) => rest.slice(sources.length + i * 3, sources.length + i * 3 + 3));
  return (
    <div className="flex min-h-screen flex-col bg-background md:pl-24">
      <Nav />
      <main className="flex-1 pb-20 pt-24 md:pt-12">
        <article className="container mx-auto max-w-6xl px-4" data-bayar="story">
          <MglBand className="mb-4" />
          <StoryScene scenes={[id, ...history.chapters.map(({ scene }) => scene)]} className="relative mb-4 h-44 rounded-2xl border border-gold/40 md:h-56" />
          <MglScroller label={title} className="flex h-(--tall) flex-row gap-8 pb-4 [--tall:max(100svh-21.5rem,420px)]">
            <div data-part className="flex shrink-0 flex-row gap-8">
              {/* Урт гарчиг намхан дэлгэцэнд тасрахгүй, дараагийн багана руу шилжинэ (оройн өлзий, доод зай 3.5rem) */}
              <MglHeading as="h1" eyebrow={date} title={title} className="[&_h1]:max-h-[calc(var(--tall)-3.5rem)]" />
              <p className="mgl-v shrink-0 border-l-4 border-primary pl-3 text-xl leading-relaxed text-foreground/90">{lead}</p>
            </div>
            {chapters.map(([when, name, text]) => (
              <section key={name} data-part className="flex shrink-0 flex-row gap-3 border-l border-gold/35 pl-4">
                <p className="mgl-v text-sm text-gold">{when}</p>
                <h2 className="mgl-v text-2xl leading-snug text-foreground">{name}</h2>
                <p className="mgl-v text-lg leading-relaxed text-foreground/85">{text}</p>
              </section>
            ))}
            <Sources vertical label={t("Эх сурвалж")} sources={sources} />
          </MglScroller>
        </article>
      </main>
      <Footer />
    </div>
  );
}
