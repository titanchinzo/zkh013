"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Music, VolumeX } from "lucide-react";
import { NEW_YEAR_SONG, newYearOf } from "@/lib/festive";
import { ALARM_EVENT } from "@/lib/sound";
import { cn } from "@/lib/utils";

// Шинэ жилийн дуу (lib/festive.ts-ийн NEW_YEAR_SONG) — баярын өдрүүдэд апп, сайтын ард намуухан тоглоно.
// - Хөтөч хүн дэлгэц дарахаас өмнө дуу гаргахыг хориглодог тул эхний товшилтоор эхэлнэ. Товчоор зогсооно — зогсоосон
//   бол энэ баярт дахин өөрөө эхлэхгүй (localStorage), товчоор дахин асаана.
// - Намуухан: iPhone дээр audio.volume өөрчлөгддөггүй тул тэнд Web Audio-ийн gain-аар намсгана. iPhone-ий дуугүй
//   товчлуурт захирагдаж (ambient), хүний сонсож буй хөгжмийг зогсоохгүй.
// - Апп/таб далд ороход түр зогсоод, буцахад үргэлжилнэ; хуудас дахин ачаалагдвал зогссон газраасаа үргэлжилнэ.
// - Өөр бичлэг, дуу тоглоход зогсож, дуусахад үргэлжилнэ.
// - Зарлан мэдээллийн дохио (components/app/alarm.tsx) дуугарахад шууд зогсоно, дахин өөрөө эхлэхгүй. Дохионы audio
//   session-д (iPhone-д дуугүй горимд ч дуугаргах «playback») хэзээ ч хүрэхгүй.
// - Утасны аппын «Сайт» (iframe — апп өөрөө тоглуулна) болон компьютерийн аппын цонхонд (ажлын орчин) тоглохгүй.

const VOLUME = 0.2;
const FADE_S = 2.5;
const LABEL_MS = 5000;
const POS_KEY = "zkh-ny-music-pos";
const prefKey = (year: number) => `zkh-ny-music-${year}`;
const GESTURES = ["touchend", "click", "keydown"] as const;

function store(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

type AudioSession = { type: string };
const audioSession = () => (navigator as Navigator & { audioSession?: AudioSession }).audioSession;

/** iPhone: Web Audio-ийн холболт элемент бүрд нэг л удаа үүсдэг тул дахин mount хийхэд (React StrictMode) дахин ашиглана */
type Graph = { ctx: AudioContext; gain: GainNode };
const graphs = new WeakMap<HTMLAudioElement, Graph>();

const subscribe = () => () => {};
/** Аппын «Сайт» (iframe) эсвэл компьютерийн аппын цонх биш (lib/in-app.ts — hydration-аас өмнө тавигдана) */
function useAllowed() {
  return useSyncExternalStore(
    subscribe,
    () => !document.documentElement.hasAttribute("data-in-app") && !document.documentElement.hasAttribute("data-desktop-app"),
    () => false
  );
}

type Placement = "corner" | "header";

/** corner — сайтын баруун доод буланд; header — утасны аппын толгойд */
export function NewYearMusic({ placement }: { placement: Placement }) {
  return useAllowed() ? <Player placement={placement} /> : null;
}

type Engine = { play: () => void; stop: () => void };

function Player({ placement }: { placement: Placement }) {
  const audio = useRef<HTMLAudioElement>(null);
  const engine = useRef<Engine | null>(null);
  const labelShown = useRef(false);
  const labelTimer = useRef(0);
  const [year] = useState(() => newYearOf());
  // Энэ баярт зогсоогоогүй (анх асаалттай)
  const [on, setOn] = useState(() => store("local")?.getItem(prefKey(year)) !== "off");
  const [playing, setPlaying] = useState(false);
  const [label, setLabel] = useState(false);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const wanted = () => store("local")?.getItem(prefKey(year)) !== "off";
    let graph = graphs.get(el) ?? null;
    let volumeWorks: boolean | null = null;
    let waiting = false;
    let hiddenPaused = false;
    let mediaPaused = false;
    let alarmed = false;
    // Тоглуулагч хаагдсан (апп түгжигдсэн, өөр хуудас г.м). Дуусаагүй play()-ийн хариу үүнээс хойш ирж болно — тэр үед
    // юу ч эхлүүлэхгүй, товшилт хүлээхгүй: эс бөгөөс салгагдсан элемент түгжээний дэлгэцийн товшилтоор дуугарна.
    let disposed = false;
    let fade = 0;
    const others = new Set<HTMLMediaElement>();

    // Намсгах арга: audio.volume (Android, компьютер), iPhone-д Web Audio-ийн gain (volume өөрчлөгдөхгүй). AudioContext-ыг
    // товшилтын дотор (await-аас өмнө) үүсгэнэ — эс бөгөөс iPhone түүнийг зогсоосон чигээр нь үлдээнэ.
    function prepare() {
      if (volumeWorks === null) {
        el!.volume = 0.5;
        volumeWorks = Math.abs(el!.volume - 0.5) < 0.01;
      }
      if (volumeWorks) {
        cancelAnimationFrame(fade);
        el!.volume = 0;
        return;
      }
      if (!graph) {
        const AC = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        try {
          const ctx = new AC();
          const gain = ctx.createGain();
          ctx.createMediaElementSource(el!).connect(gain).connect(ctx.destination);
          graph = { ctx, gain };
          graphs.set(el!, graph);
        } catch {
          return;
        }
      }
      graph.gain.gain.cancelScheduledValues(graph.ctx.currentTime);
      graph.gain.gain.value = 0;
    }

    function fadeIn() {
      if (graph && !volumeWorks) {
        const t = graph.ctx.currentTime;
        graph.gain.gain.setValueAtTime(0, t);
        graph.gain.gain.linearRampToValueAtTime(VOLUME, t + FADE_S);
        return;
      }
      const t0 = performance.now();
      const step = (now: number) => {
        // rAF-ийн цаг t0-оос бага байж болно — сөрөг volume алдаа шидэж, чангарах нь зогсоно
        const k = Math.min(1, Math.max(0, (now - t0) / (FADE_S * 1000)));
        el!.volume = VOLUME * k;
        if (k < 1) fade = requestAnimationFrame(step);
      };
      fade = requestAnimationFrame(step);
    }

    // iPhone (Safari 16.4+): «ambient» — дуугүй товчлуурт захирагдаж, бусдын хөгжимтэй холилдоно. Дохионы тавьсан
    // «playback»-ийг хэзээ ч өөрчлөхгүй — зөвхөн «auto» ↔ «ambient».
    function ambient() {
      const session = audioSession();
      if (session?.type === "auto") session.type = "ambient";
    }
    function release() {
      const session = audioSession();
      if (session?.type === "ambient") session.type = "auto";
    }

    /** Тоглож эхэлбэл true; хөтөч товшилт шаардвал false */
    function start(): Promise<boolean> {
      if (disposed) return Promise.resolve(false);
      prepare();
      ambient();
      const ctx = graph && !volumeWorks ? graph.ctx : null;
      const resumed = ctx && ctx.state !== "running" ? ctx.resume().catch(() => undefined) : undefined;
      return Promise.all([el!.play(), resumed]).then(
        () => {
          // Хүлээх хооронд хаагдсан бол зогсооно. iPhone: товшилтгүйгээр (апп руу буцахад г.м) Web Audio сэргээгдээгүй
          // бол дуугүй тоглоно — товшилтыг хүлээнэ
          if (disposed || (ctx && ctx.state !== "running")) {
            el!.pause();
            return false;
          }
          fadeIn();
          return true;
        },
        () => {
          release();
          return false;
        }
      );
    }

    function begin() {
      if (disposed || !wanted() || alarmed) return;
      start().then((ok) => (ok ? stopWaiting() : waitForGesture()));
    }

    const onGesture = (e: Event) => {
      // Дууны товч өөрөө шийднэ (анх дарахад тоглуулах эсвэл зогсоох)
      if (e.target instanceof Element && e.target.closest("[data-ny-music]")) return;
      if (!wanted() || alarmed || !el.paused) return stopWaiting();
      start().then((ok) => ok && stopWaiting());
    };
    function waitForGesture() {
      if (waiting || disposed || alarmed) return;
      waiting = true;
      GESTURES.forEach((name) => document.addEventListener(name, onGesture, true));
    }
    function stopWaiting() {
      if (!waiting) return;
      waiting = false;
      GESTURES.forEach((name) => document.removeEventListener(name, onGesture, true));
    }

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (!el.paused) {
          hiddenPaused = true;
          el.pause();
        }
      } else if (hiddenPaused) {
        hiddenPaused = false;
        begin();
      }
    };

    // Өөр бичлэг, дуу (мэдээний бичлэг г.м) — тоглож байх хооронд зогсоно. Дуугүй бичлэгийг тооцохгүй. Зогсохыг тухайн
    // элемент дээр нь сонсоно: тоглож байхдаа хуудаснаас хасагдвал (өөр хуудас руу шилжих) document-д үйл явдал хүрэхгүй.
    const onMediaStop = (e: Event) => {
      const media = e.target;
      if (!(media instanceof HTMLMediaElement) || !others.delete(media) || others.size > 0 || !mediaPaused) return;
      mediaPaused = false;
      if (document.visibilityState === "visible") begin();
    };
    const onMediaPlay = (e: Event) => {
      const media = e.target;
      if (media === el || !(media instanceof HTMLMediaElement) || media.muted || others.has(media)) return;
      others.add(media);
      media.addEventListener("pause", onMediaStop, { once: true });
      if (!el.paused) {
        mediaPaused = true;
        el.pause();
      }
    };

    const onAlarm = () => {
      alarmed = true;
      hiddenPaused = false;
      mediaPaused = false;
      stopWaiting();
      if (!el.paused) el.pause();
    };

    const savePos = () => {
      if (el.currentTime > 0) store("session")?.setItem(POS_KEY, String(el.currentTime));
    };
    const onMeta = () => {
      const t = Number(store("session")?.getItem(POS_KEY));
      if (t > 0 && t < el.duration - 1) el.currentTime = t;
    };

    engine.current = {
      play() {
        alarmed = false;
        start().then((ok) => (ok ? stopWaiting() : waitForGesture()));
      },
      stop() {
        hiddenPaused = false;
        mediaPaused = false;
        stopWaiting();
        el.pause();
      },
    };

    if ("mediaSession" in navigator && typeof MediaMetadata === "function") {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: NEW_YEAR_SONG.title,
        artist: NEW_YEAR_SONG.artist,
        artwork: [{ src: "/app-icon-512.png", sizes: "512x512", type: "image/png" }],
      });
    }

    el.addEventListener("loadedmetadata", onMeta, { once: true });
    el.addEventListener("pause", release);
    el.addEventListener("error", stopWaiting);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("play", onMediaPlay, true);
    window.addEventListener(ALARM_EVENT, onAlarm);
    window.addEventListener("pagehide", savePos);

    if (wanted()) {
      // Энэ хуудсанд аль хэдийн товшсон бол (сайтаас апп руу шилжих, түгжээ тайлах г.м) шууд эхэлнэ
      const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
      if (activation?.hasBeenActive) begin();
      else waitForGesture();
    }

    return () => {
      disposed = true;
      savePos();
      stopWaiting();
      cancelAnimationFrame(fade);
      window.clearTimeout(labelTimer.current);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("pause", release);
      el.removeEventListener("error", stopWaiting);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("play", onMediaPlay, true);
      others.forEach((media) => media.removeEventListener("pause", onMediaStop));
      window.removeEventListener(ALARM_EVENT, onAlarm);
      window.removeEventListener("pagehide", savePos);
      el.pause();
      release();
      graph?.ctx.suspend().catch(() => undefined);
      engine.current = null;
    };
  }, [year]);

  function toggle() {
    if (playing) {
      store("local")?.setItem(prefKey(year), "off");
      setOn(false);
      engine.current?.stop();
    } else {
      store("local")?.setItem(prefKey(year), "on");
      setOn(true);
      engine.current?.play();
    }
  }

  function onPlaying() {
    setPlaying(true);
    // Анх эхлэхэд юу тоглож байгааг, хаанаас зогсоохыг харуулна (сайтын буланд)
    if (labelShown.current || placement !== "corner") return;
    labelShown.current = true;
    setLabel(true);
    labelTimer.current = window.setTimeout(() => setLabel(false), LABEL_MS);
  }

  const song = `${NEW_YEAR_SONG.artist} — «${NEW_YEAR_SONG.title}»`;
  return (
    <>
      <audio
        ref={audio}
        src={NEW_YEAR_SONG.src}
        preload="none"
        loop
        onPlaying={onPlaying}
        onPause={() => setPlaying(false)}
        onError={() => setBroken(true)}
      />
      {!broken && (
        <button
          type="button"
          onClick={toggle}
          data-ny-music
          aria-pressed={playing}
          aria-label={`Шинэ жилийн дуу: ${song}`}
          title={playing ? "Дууг зогсоох" : "Шинэ жилийн дуу тоглуулах"}
          className={cn(
            "flex h-9 items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors",
            playing
              ? "border-red-400/40 bg-gradient-to-r from-emerald-900/90 to-red-900/90 text-white"
              : "border-border bg-background/80 text-muted-foreground hover:text-foreground",
            label ? "px-3.5" : "w-9",
            placement === "corner"
              ? "fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 shadow-lg shadow-black/40 backdrop-blur"
              : "ml-auto shrink-0"
          )}
        >
          {playing ? <Equalizer /> : on ? <Music className="size-4" aria-hidden /> : <VolumeX className="size-4" aria-hidden />}
          {label && <span className="whitespace-nowrap">{song}</span>}
        </button>
      )}
    </>
  );
}

const EQ_CSS = `
.ny-eq { display: inline-flex; align-items: flex-end; gap: 2px; height: 14px; }
.ny-eq > span { width: 3px; height: 100%; border-radius: 1px; background: currentColor; transform-origin: bottom; animation: ny-eq .9s ease-in-out infinite alternate; }
.ny-eq > span:nth-of-type(2) { animation-delay: -.3s; }
.ny-eq > span:nth-of-type(3) { animation-delay: -.6s; }
@keyframes ny-eq { from { transform: scaleY(.3); } to { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) { .ny-eq > span { animation: none; transform: scaleY(.7); } }
`;

/** Тоглож байгааг илтгэх гурван багана (зөвхөн transform — батерейд хөнгөн) */
function Equalizer() {
  return (
    <span className="ny-eq" aria-hidden>
      <style>{EQ_CSS}</style>
      <span />
      <span />
      <span />
    </span>
  );
}
