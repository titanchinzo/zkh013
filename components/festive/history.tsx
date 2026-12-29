import Link from "next/link";
import { ChevronRight, ScrollText } from "lucide-react";
import { FestiveIcon } from "@/components/festive/icon";
import { FestivePill } from "@/components/festive/pill";
import { FestiveScene } from "@/components/festive/scene";
import type { SceneProps } from "@/components/festive/scene/canvas";
import { StoryScene } from "@/components/festive/story-scene";
import { Sources } from "@/components/history-parts";
import { Reveal } from "@/components/reveal";
import type { Festive } from "@/lib/festive";
import { HISTORY_IDS, HOLIDAY_HISTORY, type HistoryId } from "@/lib/holiday-history";
import { cn } from "@/lib/utils";

// Баярын түүх (lib/holiday-history.ts): картыг, хөдөлгөөнт зургийг, мэндчилгээг дарахад нээгдэнэ. Сайтад /bayar/<баяр> хуудас
// (app/bayar), утас, компьютерийн аппад бүтэн дэлгэцийн цонх (components/app/alert-app.tsx, /app?bayar=<баяр>).

/** Сайтын хуудасны хаяг; odor — урьдчилж үзэж буй өдөр хэвээр үлдэнэ */
export const historyHref = (id: HistoryId, odor?: string | null) => `/bayar/${id}${odor ? `?odor=${encodeURIComponent(odor)}` : ""}`;

export const HistoryBadge = () => (
  <>
    <ScrollText className="size-3.5" aria-hidden /> Түүх
  </>
);

/** Мэндчилгээ, баяр хүртэлх хоног — дарахад түүх нь. href — сайт, onOpen — апп */
export function HistoryPill({ festive, href, onOpen }: { festive: Festive; href?: string; onOpen?: () => void }) {
  return <FestivePill festive={festive} badge={<HistoryBadge />} href={href} onClick={onOpen} data-bayar={href ? "greeting" : "history"} className="rounded-3xl" />;
}

/** Сайтын нүүрний хөдөлгөөнт зураг; түүхтэй баярт (href) дарахад түүх нь нээгдэнэ */
export function LinkedScene({ href, label, className, ...scene }: SceneProps & { href: string | null; label: string; className: string }) {
  if (!href) return <FestiveScene {...scene} className={className} />;
  return (
    <Link href={href} prefetch={false} aria-label={label} title={label} data-bayar="history" className={cn("block", className)}>
      <FestiveScene {...scene} className="absolute inset-0 rounded-[inherit]" />
    </Link>
  );
}

const PLACES = {
  /** Цэс (h-16) бэхлэгдсэн тул зураг түүний доор тогтоно; утсанд дэлгэцийн өргөнөөр */
  site: { picture: "top-16 h-52 md:h-72 md:rounded-2xl md:border md:border-gold/40", body: "px-4 md:px-0" },
  /** Screen-ий захын зайг (px-4 py-4) давж, утасны дэлгэцийн өргөнөөр */
  app: { picture: "-mx-4 -mt-4 top-0 h-52 desktop:mx-0 desktop:mt-0 desktop:h-72 desktop:rounded-2xl desktop:border desktop:border-gold/40", body: "" },
};

/**
 * Дээр нь хөдөлгөөнт зураг (бүлгүүдийг уншиж дуустал дэлгэцийн дээд хэсэгт үлдэж, уншиж байгаа бүлгийн үйл явдлыг үзүүлнэ),
 * доор нь он дараалсан бүлгүүд, бусад баярын түүх, эх сурвалж. onOpen — аппад өөр баярын түүх рүү шилжих; үгүй бол холбоос
 */
export function HolidayStory({ id, place, onOpen }: { id: HistoryId; place: keyof typeof PLACES; onOpen?: (id: HistoryId) => void }) {
  const { title, date, lead, chapters, sources } = HOLIDAY_HISTORY[id];
  const { picture, body } = PLACES[place];
  return (
    <article data-bayar="story">
      <div>
        <StoryScene
          key={id}
          scenes={[id, ...chapters.map(({ scene }) => scene)]}
          marks={chapters.map(({ when }) => when)}
          // Хажуугаар нь барьсан утсанд бичигт зай үлдээнэ
          className={cn("sticky z-10 bg-[#16305e] shadow-xl shadow-black/50 [@media(max-height:30rem)]:static", picture)}
        />
        <header data-part className={cn("mt-6", body)}>
          <p className="text-sm font-bold text-gold">{date}</p>
          <h1 className="mt-1 text-balance text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-relaxed text-foreground/90 md:text-lg">{lead}</p>
        </header>

        <div className={cn("mt-8", body)}>
          <ol className="ml-1.5 border-l-2 border-gold/35 pl-6">
            {chapters.map((chapter) => (
              <li key={chapter.title} data-part className="group/part relative pb-7 last:pb-0">
                <span aria-hidden className="absolute -left-6 top-1 size-3.5 -translate-x-[calc(50%+1px)] rounded-full border-2 border-gold bg-background transition-[background-color,box-shadow] duration-500 group-data-now/part:bg-gold group-data-now/part:shadow-[0_0_0_5px] group-data-now/part:shadow-gold/25" />
                <Reveal>
                  <p className="text-sm font-bold tabular-nums text-gold">{chapter.when}</p>
                  <h2 className="mt-0.5 text-lg font-bold text-foreground md:text-xl">{chapter.title}</h2>
                  <p className="mt-1.5 leading-relaxed text-foreground/85">{chapter.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className={body}>
        <nav aria-label="Бусад баярын түүх" className="mt-10 space-y-2">
          <p className="text-sm font-semibold text-muted-foreground">Бусад баярын түүх</p>
          {HISTORY_IDS.filter((other) => other !== id).map((other) => {
            const row = "flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left font-semibold text-foreground transition-colors hover:border-gold/60";
            const content = (
              <>
                {/* Далбаа эможиноос өргөн — нэрс нь нэг шугамаас эхэлнэ */}
                <span className="flex w-10 shrink-0 justify-center"><FestiveIcon festive={{ id: other }} /></span>
                <span className="flex-1">{HOLIDAY_HISTORY[other].title}</span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </>
            );
            return onOpen ? (
              <button key={other} type="button" onClick={() => onOpen(other)} className={row}>
                {content}
              </button>
            ) : (
              <Link key={other} href={historyHref(other)} prefetch={false} className={row}>
                {content}
              </Link>
            );
          })}
        </nav>

        <Sources sources={sources} label="Эх сурвалж" />
        <p className="mt-3 text-xs text-muted-foreground">Хөдөлгөөнт зургууд нь бэлгэдлийнх.</p>
      </div>
    </article>
  );
}
