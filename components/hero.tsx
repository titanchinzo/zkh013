import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { HeroSlideshow, type HeroSlide } from "@/components/hero-slideshow";
import { connectToDatabase } from "@/lib/mongodb";
import News from "@/lib/models/News";
import { isUsableImageUrl } from "@/lib/images";
import { toMgl } from "@/lib/mgl/convert";
import { getTranslator, type Translate } from "@/lib/mgl/server";
import { MglFrame } from "@/components/mgl/mgl-ornaments";
import { festiveOn, festiveTime, holidayName, snowGameOn } from "@/lib/festive";
import { getFestiveSettings } from "@/lib/festive-settings";
import { historyId } from "@/lib/holiday-history";
import { FestiveIcon } from "@/components/festive/icon";
import { HistoryPill, LinkedScene, historyHref } from "@/components/festive/history";
import { THEMES } from "@/components/festive/themes";
import { SnowPill } from "@/components/snow/entry";
import { cn } from "@/lib/utils";

const BASE_SLIDES: HeroSlide[] = [1, 2, 3, 4].map((n) => ({
  src: `/hero/hero-${n}.jpg`,
  alt: "Зэвсэгт хүчний 013 дугаар анги",
}));

// Hero-д ээлжлэн гарах нийтлэгдсэн мэдээний зургийн дээд тоо
const MAX_NEWS_SLIDES = 5;

async function getNewsSlides(): Promise<HeroSlide[]> {
  try {
    await connectToDatabase();
    const items = (await News.find({ status: "published", imageUrl: { $ne: "" } })
      .sort({ createdAt: -1 })
      .limit(MAX_NEWS_SLIDES)
      .select("title imageUrl")
      .lean()) as unknown as { _id: unknown; title: string; imageUrl: string }[];

    return items
      .filter((item) => isUsableImageUrl(item.imageUrl))
      .map((item) => ({
        src: item.imageUrl,
        alt: item.title,
        newsTitle: item.title,
        newsHref: `/news/${String(item._id)}`,
      }));
  } catch (err) {
    // Мэдээ татаж чадахгүй бол нүүр хуудсыг унагахгүй, үндсэн зургуудаа л харуулна
    console.error("[hero] мэдээний зураг татаж чадсангүй:", err);
    return [];
  }
}

export async function Hero({ odor }: { odor: string | null }) {
  const [newsSlides, { script, t }, settings] = await Promise.all([getNewsSlides(), getTranslator(), getFestiveSettings()]);
  // Баярын өдрүүдэд (lib/festive.ts): баяр хүртэлх хоног / мэндчилгээ, зарим баярт үндсэн зургийн оронд нутаг усны гэрэл
  // зураг — серверт тооцно (хуудас үсрэхгүй)
  const now = festiveTime(odor);
  const festive = festiveOn(now, settings);
  // Шинэ жил хүртэлх хоногийг дарахад тоглоом нээгдэнэ (өөр баярын төрх түр давамгайлсан өдөр доор нь гарна)
  const game = snowGameOn(now, settings);
  const photos = (festive && THEMES[festive.id].photos)?.map((photo) => ({ src: photo.src, alt: photo.place, photo }));
  const seen = new Set<string>();
  let slides: HeroSlide[] = [...(photos ?? []), ...newsSlides, ...(photos ? [] : BASE_SLIDES)].filter((slide) => {
    if (seen.has(slide.src)) return false;
    seen.add(slide.src);
    return true;
  });
  const mgl = script === "mgl";
  if (mgl) {
    // Мэдээний гарчгийг монгол бичигт хөрвүүлнэ
    const titles = await toMgl(slides.map((slide) => slide.newsTitle ?? ""));
    slides = slides.map((slide, i) => (slide.newsTitle ? { ...slide, newsTitle: titles[i] } : slide));
  }

  // Баярын хөдөлгөөнт зураг: том дэлгэцэнд доод ирмэгээр нь тууз, утсанд агуулгын дээр карт — түүхтэй баярт (lib/
  // holiday-history.ts) дарахад түүх нь нээгдэнэ; Их дүйчин өдөр Бурхан багш
  const story = historyId(festive?.id);
  const storyHref = story && historyHref(story, odor);
  const picture = festive && { id: festive.id, year: festive.year, href: storyHref, label: `${holidayName(festive.id)} — ${t("түүх")}` };
  const card = picture && (
    <LinkedScene
      {...picture}
      kind="card"
      className="relative mx-auto h-44 w-full max-w-md rounded-2xl border border-white/25 shadow-lg shadow-black/50 md:hidden"
    />
  );
  const buddha = festive?.id === "burhan-bagsh";
  const greeting = festive && festive.id !== game?.id;
  // Туузны өндөр: хүмүүс нь тод харагдахаар том, гэхдээ бичиг, товчтойгоо (570px; short дээр --tight-аар бага) эхний
  // дэлгэцэд багтана. Бурхан багштай өдөр, босоо бичигт зай бага
  const scene = buddha
    ? "clamp(96px, 18vh, 170px)"
    : mgl
      ? "clamp(96px, 22vh, 215px)"
      : "clamp(96px, min(26vh, 100vh - 570px + var(--tight, 0px)), 240px)";

  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center justify-center overflow-hidden tactical-grid bg-black short:[--tight:56px]"
      // Баярын хөдөлгөөнт зургийн өндөр — агуулга, слайдын цэгүүд түүнээс дээш байрлана
      style={{ "--scene": scene } as CSSProperties}
    >
      <HeroSlideshow slides={slides} newsLabel={t("МЭДЭЭ")} vertical={mgl} scene={Boolean(festive)} />
      {/* Бичиг тод харагдуулах бараан давхарга; баярын гэрэл зурагтай үед захаараа гэгээтэй — нутаг ус харагдана */}
      <div
        className={cn("absolute inset-0 z-20", !photos && "bg-black/65")}
        style={photos && { background: "radial-gradient(ellipse at center, rgb(0 0 0 / 0.64) 50%, rgb(0 0 0 / 0.38))" }}
      />
      <div className="absolute inset-0 flex items-center justify-center opacity-10 z-25">
        <div className="relative w-[600px] h-[600px]">
          <div className="absolute inset-0 border border-primary/30 rounded-full" />
          <div className="absolute inset-8 border border-primary/20 rounded-full" />
          <div className="absolute inset-16 border border-primary/10 rounded-full" />
          <div className="absolute top-1/2 left-1/2 w-1/2 h-0.5 bg-gradient-to-r from-primary/50 to-transparent origin-left radar-sweep" />
        </div>
      </div>
      {picture && <LinkedScene {...picture} kind="strip" className="absolute inset-x-0 bottom-0 z-[26] h-(--scene) max-md:hidden" />}
      {mgl ? (
        <MglHeroContent t={t} card={card} buddha={buddha} />
      ) : (
      // Захын зай нь доорх слайдын цэгүүд, зургийн эзний холбоосыг халхалж болох тул товшилтыг зөвхөн агуулга нь авна
      <div className={cn("pointer-events-none relative z-30 container mx-auto px-4 text-center", festive && "pt-28 pb-24 md:pb-[calc(var(--scene)+5.5rem)] lg:pb-[calc(var(--scene)+1rem)]")}>
        <div className={cn("pointer-events-auto max-w-4xl mx-auto space-y-6 animate-fade-in-up", festive && "short:space-y-3.5")}>
          {card}
          {buddha && <Buddha className="mx-auto max-md:hidden" />}
          {(greeting || game) && (
            <div className="mx-auto flex w-fit max-w-full flex-col gap-6 lg:flex-row lg:gap-3">
              {greeting && storyHref && <HistoryPill festive={festive} href={storyHref} />}
              {greeting && !storyHref && (
                <p
                  data-bayar="greeting"
                  className={cn(
                    "mx-auto flex w-fit items-center gap-2 rounded-3xl border bg-gradient-to-r px-4 py-1.5 text-sm font-semibold text-balance text-white shadow-lg shadow-black/40",
                    THEMES[festive.id].pillTone
                  )}
                >
                  <FestiveIcon festive={festive} />
                  {festive.title}
                </p>
              )}
              {game && <SnowPill game={game} href={odor ? `/togloom?odor=${encodeURIComponent(odor)}` : "/togloom"} />}
            </div>
          )}
          {/* Дарахад "Ангийн тухай" хэсэгт Р.Гаваагийн намтар нээгдэнэ (components/unit-history.tsx) */}
          <a
            href="#hun-gavaa"
            className={cn("inline-block px-4 py-1 border border-primary bg-primary/20 hover:bg-primary/35 transition-colors text-white text-sm font-semibold tracking-widest mb-4", festive && "short:mb-2")}
          >
            ХОШУУЧ ГЕНЕРАЛ Р.ГАВААГИЙН НЭРЭМЖИТ
          </a>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-white text-balance drop-shadow-[0_4px_12px_rgba(0,0,0,1)]">
            ЦЭРГИЙН ГАВЬЯАНЫ УЛААН ТУГИЙН БОЛОН АЛТАН ГАДАС ОДОНТ
            <span className="block text-primary mt-2 drop-shadow-[0_4px_12px_rgba(0,0,0,1)]">
              ЗЭВСЭГТ ХҮЧНИЙ 013 ДУГААР АНГИ
            </span>
          </h1>
          <p className="text-lg md:text-xl text-gray-200 max-w-2xl mx-auto leading-relaxed drop-shadow-[0_4px_8px_rgba(0,0,0,1)]">
            Эх орны бүрэн эрхт байдал, аюулгүй байдлыг хамгаалах, иргэдийн амь нас, эд хөрөнгийг хамгаалахад
            зориулагдсан.
          </p>
          <div className={cn("flex flex-col sm:flex-row items-center justify-center gap-4 pt-4", festive && "short:pt-1")}>
            <a
              href="#contact"
              className="inline-flex items-center justify-center h-12 px-8 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground font-semibold transition-all"
            >
              Холбоо барих
            </a>
            <a
              href="#about"
              className="inline-flex items-center justify-center h-12 px-8 rounded-md border border-primary text-primary hover:bg-primary/10 bg-black/40 font-semibold transition-all"
            >
              Дэлгэрэнгүй
            </a>
          </div>
        </div>
      </div>
      )}
    </section>
  );
}

const BUDDHA_CSS = `
.buddha-rays { background: repeating-conic-gradient(rgb(255 222 130 / .5) 0 5deg, transparent 5deg 15deg); mask: radial-gradient(closest-side, #000 35%, transparent); -webkit-mask: radial-gradient(closest-side, #000 35%, transparent); animation: buddha-rays 90s linear infinite; }
@keyframes buddha-rays { to { rotate: 1turn; } }
@media (prefers-reduced-motion: reduce) { .buddha-rays { animation: none; } }
`;

/** Их дүйчин өдөр: алтан туяатай Бурхан багш мэндчилгээний дээр (утсанд картын голд — components/festive/scene/buddha.ts) */
function Buddha({ className }: { className: string }) {
  return (
    <div className={cn("relative h-[clamp(150px,26vh,270px)] w-fit shrink-0", className)} data-bayar="buddha">
      <style>{BUDDHA_CSS}</style>
      {/* Туяа нь доорх мэндчилгээн дээр давхарладаг — түүхийн холбоосыг нь дарахад саад болохгүй */}
      <div aria-hidden className="buddha-rays pointer-events-none absolute -inset-x-[48%] top-1/2 aspect-square -translate-y-1/2" />
      <Image src="/holiday/buddha.svg" alt="Бурхан багш" width={240} height={284} preload className="relative h-full w-auto drop-shadow-[0_0_28px_rgba(255,214,120,.75)]" />
    </div>
  );
}

/**
 * Монгол бичгийн горим: гарчиг, тэмдэг нь алхан хээтэй хүрээн доторх босоо баганууд, товчнууд хажууд нь.
 * Утас, таблет дээр багтахгүй тул товчнууд хүрээний доор шилжинэ.
 */
function MglHeroContent({ t, card, buddha }: { t: Translate; card: ReactNode; buddha: boolean }) {
  return (
    <div className="pointer-events-none relative z-30 flex w-full justify-center px-4 py-24 lg:py-28">
      <div className="pointer-events-auto flex w-full max-w-full flex-col items-center gap-6 animate-fade-in-up lg:w-auto lg:flex-row lg:gap-8">
        {card}
        {buddha && <Buddha className="max-xl:hidden" />}
        <MglFrame className="h-[min(58vh,480px)] max-w-full bg-black/40 backdrop-blur-[2px] lg:h-[min(68vh,560px)]">
          <div className="flex h-full max-w-full flex-row items-stretch gap-2.5 overflow-x-auto px-2.5 py-5 sm:gap-6 sm:px-6 sm:py-7">
            <a
              href="#hun-gavaa"
              className="mgl-v self-center border border-gold/60 bg-gold/10 px-2 py-4 text-sm leading-relaxed text-gold transition-colors hover:bg-gold/20 sm:text-base"
            >
              {t("ХОШУУЧ ГЕНЕРАЛ Р.ГАВААГИЙН НЭРЭМЖИТ")}
            </a>
            <h1 className="mgl-v text-2xl leading-[1.45] text-white drop-shadow-[0_4px_12px_rgba(0,0,0,1)] sm:text-3xl lg:text-4xl xl:text-5xl">
              {t("ЦЭРГИЙН ГАВЬЯАНЫ УЛААН ТУГИЙН БОЛОН АЛТАН ГАДАС ОДОНТ")}
              <span className="block text-gold">{t("ЗЭВСЭГТ ХҮЧНИЙ 013 ДУГААР АНГИ")}</span>
            </h1>
            <p className="mgl-v text-base leading-relaxed text-gray-200 drop-shadow-[0_4px_8px_rgba(0,0,0,1)] sm:text-lg xl:text-xl">
              {t("Эх орны бүрэн эрхт байдал, аюулгүй байдлыг хамгаалах, иргэдийн амь нас, эд хөрөнгийг хамгаалахад зориулагдсан.")}
            </p>
          </div>
        </MglFrame>
        <div className="flex flex-row items-center gap-3">
          <a
            href="#contact"
            className="mgl-v rounded-md bg-primary px-3 py-5 text-base text-primary-foreground transition-all hover:bg-primary/90 sm:text-lg lg:py-6"
          >
            {t("Холбоо барих")}
          </a>
          <a
            href="#about"
            className="mgl-v rounded-md border border-primary bg-black/40 px-3 py-5 text-base text-primary transition-all hover:bg-primary/10 sm:text-lg lg:py-6"
          >
            {t("Дэлгэрэнгүй")}
          </a>
        </div>
      </div>
    </div>
  );
}
