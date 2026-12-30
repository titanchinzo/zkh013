"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, MapPin, ScrollText, X } from "lucide-react";
import { festiveKey, type Festive } from "@/lib/festive";
import { historyId, type HistoryId } from "@/lib/holiday-history";
import { useFestive, useSnowGame } from "@/lib/use-festive";
import { FestiveGarland } from "@/components/festive/decor";
import { HistoryPill } from "@/components/festive/history";
import { FestiveScene } from "@/components/festive/scene";
import { THEMES, type Photo } from "@/components/festive/themes";
import { SnowHop, SnowPill } from "@/components/snow/entry";
import { cn } from "@/lib/utils";

// Аппын баярын хэсгүүд (дээд чимэглэл, тэнгэр, дуу нь сайттай хуваалцана — decor.tsx, music.tsx): доод цэсний ирмэг,
// «Нүүр»-ийн мэндчилгээ, арын гэрэл зураг; компьютерийн аппын чатын хоосон талбарын мэндчилгээ.

/** Утасны доод цэсний дээд ирмэг дээр: цас, өвс, цэцэг, хээ (компьютерийн аппад цэс зүүн талдаа) */
export function FestiveCap() {
  const festive = useFestive();
  if (!festive) return null;
  const { src, w, h } = THEMES[festive.id].cap;
  return (
    <div
      aria-hidden
      data-bayar="cap"
      className="pointer-events-none absolute inset-x-0 bottom-full bg-repeat-x desktop:hidden"
      style={{ height: h, backgroundImage: `url(${src})`, backgroundSize: `${w}px ${h}px` }}
    />
  );
}

/** Картыг дарахад нээгдэх зүйлс. covered — тоглоом эсвэл түүх нээлттэй, картын зураг хөдлөхгүй */
type Actions = { onPlay: () => void; onHistory: (id: HistoryId) => void; covered: boolean };

/**
 * Картыг дарахад: шинэ жилээр «Цасны тулаан», түүхтэй баярт түүх нь нээгдэнэ. Товчны талбай (after) бүх картыг хамарна — эцэг нь
 * relative; товчинд transform (active:scale г.м) бүү тавь: дарах агшинд талбай нь товч хүртлээ агшиж, дарагдахгүй болно
 */
function CardButton({ kind, onClick, className }: { kind: "play" | "history"; onClick: () => void; className: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-bayar={kind}
      className={cn("flex w-fit items-center gap-1.5 rounded-full bg-white font-extrabold text-[#17265c] after:absolute after:inset-0 active:bg-sky-100", className)}
    >
      {kind === "play" ? (
        <>
          <SnowHop /> Цасаар тоглох
        </>
      ) : (
        <>
          <ScrollText className="size-4" aria-hidden /> Түүхийг нь үзэх
        </>
      )}
    </button>
  );
}

/**
 * «Нүүр»: баяр хүртэлх хоног, баярын өдөр мэндчилгээ. Хаасан бол энэ баярт дахин гарахгүй. Шинэ жилээр картыг дарахад тоглоом,
 * зарим баярт түүх нь нээгдэнэ; картыг хаасан бол тэр нь жижиг товчоор үлдэнэ. Өөр баярын төрх түр давамгайлсан өдрүүдэд ч шинэ
 * жил хүртэлх хоног, тоглоом нь товчоор харагдана.
 */
export function FestiveCard(actions: Actions) {
  const festive = useFestive();
  const game = useSnowGame();
  return festive && <Card key={festiveKey("card", festive)} festive={festive} game={game} {...actions} />;
}

function Card({ festive, game, onPlay, onHistory, covered }: Actions & { festive: Festive; game: Festive | null }) {
  const key = festiveKey("card", festive);
  // Зөвхөн хөтөч дээр (useFestive) гарах тул localStorage-ийг шууд уншиж болно
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const playable = game?.id === festive.id;
  const story = historyId(festive.id);
  const pill = game && (hidden || !playable) && <SnowPill game={game} onPlay={onPlay} />;
  if (hidden)
    return (
      <>
        {story && <HistoryPill festive={festive} onOpen={() => onHistory(story)} />}
        {pill}
      </>
    );
  const { cardTone } = THEMES[festive.id];
  const hide = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {}
    setHidden(true);
  };
  return (
    <>
      <section
        className={cn("relative overflow-hidden rounded-xl border bg-gradient-to-br", cardTone)}
        aria-label="Баярын мэндчилгээ"
        data-bayar="card"
      >
        <FestiveScene id={festive.id} year={festive.year} kind="card" covered={covered} className="relative h-44" />
        <div className="p-4">
          <p className="text-base font-extrabold text-white">{festive.title}</p>
          <p className="mt-1 text-sm text-white/75">{festive.text}</p>
          {playable && <CardButton kind="play" onClick={onPlay} className="mt-3 px-4 py-2 text-sm" />}
          {story && <CardButton kind="history" onClick={() => onHistory(story)} className="mt-3 px-4 py-2 text-sm" />}
        </div>
        <button
          onClick={hide}
          aria-label="Мэндчилгээг хаах"
          className="absolute right-1.5 top-1.5 z-10 flex size-8 items-center justify-center rounded-full bg-black/40 text-white active:bg-black/60"
        >
          <X className="size-4" aria-hidden />
        </button>
      </section>
      {pill}
    </>
  );
}

// Агуулга зургийн дээгүүр гүйдэг тул бичиг хаана ч таарсан уншигдана: хамгийн тод тэнгэр дээр ч 4.5:1 ялгарахаар зургийг
// барааруулж (0.72-оос доошгүй: цав цагаан тэнгэр дээр ногоон бичиг 4.54:1), саарал, ногоон бичгийг цайруулна
const PHOTO_SHADE = "linear-gradient(rgb(10 15 10 / .72) 40%, rgb(10 15 10 / .8) 60%, rgb(10 15 10))";
const PHOTO_CSS = `main { --muted-foreground: #d6ded6; --primary: #4ade80; }`;

/** Арын гэрэл зураг: баяр хүртэл өдөр бүр өөр зураг; зураггүй баярт null */
const photoOf = (festive: Festive | null): Photo | null => {
  const photos = festive && THEMES[festive.id].photos;
  return photos ? photos[festive.left % photos.length] : null;
};

/** Зураг агуулгын ард (-z-10), доошоо дэвсгэрт уусна. className — fixed (бүх дэлгэц) эсвэл absolute (эцгийн хэмжээгээр) */
function Backdrop({ photo, className }: { photo: Photo; className: string }) {
  return (
    <div className={cn("pointer-events-none inset-0 -z-10", className)} aria-hidden>
      <style>{PHOTO_CSS}</style>
      <Image src={photo.src} alt="" fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0" style={{ backgroundImage: PHOTO_SHADE }} />
    </div>
  );
}

/** Зургийг хаана авсан, эзэн нь */
function Credit({ photo, className }: { photo: Photo; className?: string }) {
  return (
    <a
      href={photo.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground", className)}
    >
      <span className="flex items-center gap-1">
        <MapPin className="size-3.5" aria-hidden /> {photo.place}
      </span>
      <span className="flex items-center gap-1">
        <Camera className="size-3.5" aria-label="Гэрэл зураг" /> {photo.credit}
      </span>
    </a>
  );
}

/** «Нүүр»-ийн ард нутаг усны гэрэл зураг. Энэ хэсгийг байрлуулсан газарт (агуулгын төгсгөлд) зургийн нэр, эзнийг бичнэ. */
export function FestivePhoto() {
  const photo = photoOf(useFestive());
  return (
    photo && (
      <div data-bayar="photo">
        <Backdrop photo={photo} className="fixed" />
        <Credit photo={photo} />
      </div>
    )
  );
}

/**
 * Компьютерийн апп нээгдэхэд хамгийн түрүүнд харагддаг чатын хоосон талбарт (яриа сонгоогүй үед): унжсан чимэглэл, том
 * мэндчилгээ, зарим баярт ард нь нутаг усны зураг. Эцэг нь байрлалтай (fixed), flex-col, голлуулсан байна.
 */
export function FestiveWelcome({ onPlay, onHistory, covered }: Actions) {
  const festive = useFestive();
  const game = useSnowGame();
  if (!festive) return null;
  const { cardTone } = THEMES[festive.id];
  const photo = photoOf(festive);
  const playable = game?.id === festive.id;
  const story = historyId(festive.id);
  return (
    <>
      <FestiveGarland className="absolute inset-x-0 top-0" />
      {photo && <Backdrop photo={photo} className="absolute" />}
      <section
        className={cn("relative mx-8 mb-8 w-full max-w-lg overflow-hidden rounded-2xl border bg-gradient-to-br text-center shadow-xl shadow-black/40", cardTone)}
        aria-label="Баярын мэндчилгээ"
        data-bayar="welcome"
      >
        {/* Намхан цонхонд мэндчилгээтэйгээ багтана */}
        <FestiveScene id={festive.id} year={festive.year} kind="card" covered={covered} className="relative h-[min(16rem,34vh)]" />
        <div className="flex flex-col items-center gap-3 px-10 pb-8 pt-6">
          <p className="text-balance text-2xl font-extrabold text-white">{festive.title}</p>
          <p className="text-balance text-white/80">{festive.text}</p>
          {playable && <CardButton kind="play" onClick={onPlay} className="mt-1 px-6 py-3 text-base" />}
          {story && <CardButton kind="history" onClick={() => onHistory(story)} className="mt-1 px-6 py-3 text-base" />}
        </div>
      </section>
      {game && !playable && (
        <div className="mb-8">
          <SnowPill game={game} onPlay={onPlay} />
        </div>
      )}
      {photo && <Credit photo={photo} className="absolute inset-x-4 bottom-4" />}
    </>
  );
}
