"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera, MapPin, X } from "lucide-react";
import { festiveKey, type Festive } from "@/lib/festive";
import { useFestive } from "@/lib/use-festive";
import { FestiveGarland } from "@/components/festive/decor";
import { THEMES, type Photo, type Theme } from "@/components/festive/themes";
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

/** Мэндчилгээний зураг (зарим нь дотроо ангийн тэмдэгтэй) */
function CardArt({ card, zoom = 1 }: { card: Theme["card"]; zoom?: number }) {
  return (
    <span className="relative flex shrink-0 items-center justify-center">
      <Image src={card.src} alt="" width={card.w * zoom} height={card.h * zoom} />
      {card.logo && <Image src="/logo.png" alt="" width={32 * zoom} height={42 * zoom} className="absolute" />}
    </span>
  );
}

/** «Нүүр»: баяр хүртэлх хоног, баярын өдөр мэндчилгээ. Хаасан бол энэ баярт дахин гарахгүй. */
export function FestiveCard() {
  const festive = useFestive();
  return festive && <Card key={festiveKey("card", festive)} festive={festive} />;
}

function Card({ festive }: { festive: Festive }) {
  const key = festiveKey("card", festive);
  // Зөвхөн хөтөч дээр (useFestive) гарах тул localStorage-ийг шууд уншиж болно
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const { card, cardTone } = THEMES[festive.id];
  const hide = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {}
    setHidden(true);
  };
  return (
    <section
      className={cn("relative flex items-center gap-4 overflow-hidden rounded-xl border bg-gradient-to-br p-4", cardTone)}
      aria-label="Баярын мэндчилгээ"
      data-bayar="card"
    >
      <CardArt card={card} />
      <div className="min-w-0 flex-1 pr-4">
        <p className="text-base font-extrabold text-white">{festive.title}</p>
        <p className="mt-1 text-sm text-white/75">{festive.text}</p>
      </div>
      <button
        onClick={hide}
        aria-label="Мэндчилгээг хаах"
        className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-full text-white/60 active:bg-white/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </section>
  );
}

// Агуулга зургийн дээгүүр гүйдэг тул бичиг хаана ч таарсан уншигдана: хамгийн тод тэнгэр дээр ч 4.5:1 ялгарахаар зургийг
// барааруулж (0.7-оос доошгүй), саарал, ногоон бичгийг цайруулна
const PHOTO_SHADE = "linear-gradient(rgb(10 15 10 / .7) 40%, rgb(10 15 10 / .8) 60%, rgb(10 15 10))";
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
export function FestiveWelcome() {
  const festive = useFestive();
  if (!festive) return null;
  const { card, cardTone } = THEMES[festive.id];
  const photo = photoOf(festive);
  return (
    <>
      <FestiveGarland className="absolute inset-x-0 top-0" />
      {photo && <Backdrop photo={photo} className="absolute" />}
      <section
        className={cn("mx-8 mb-8 flex max-w-lg flex-col items-center gap-4 rounded-2xl border bg-gradient-to-br px-10 py-8 text-center shadow-xl shadow-black/40", cardTone)}
        aria-label="Баярын мэндчилгээ"
        data-bayar="welcome"
      >
        <CardArt card={card} zoom={2} />
        <p className="text-balance text-2xl font-extrabold text-white">{festive.title}</p>
        <p className="text-balance text-white/80">{festive.text}</p>
      </section>
      {photo && <Credit photo={photo} className="absolute inset-x-4 bottom-4" />}
    </>
  );
}
