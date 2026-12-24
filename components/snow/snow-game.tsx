"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, Check, Copy, Dices, Hand, Share2, Snowflake, Timer, Volume2, VolumeX, WifiOff } from "lucide-react";
import { Avatar } from "@/components/app/avatar";
import { FestiveMusic } from "@/components/festive/music";
import { SnowController, type GameState } from "@/components/snow/controller";
import { CODE_LENGTH, FACES, isCode, ROOM_MAX, type PlayerView, type RoomView } from "@/lib/snow/shared";
import { LEVELS, type Side } from "@/lib/snow/sim";
import { useScrollLock } from "@/lib/use-scroll-lock";
import { cn } from "@/lib/utils";

// «Цасны тулаан» — шинэ жилийн тоглоом (12/15 – 1/15): гурван хүүхдээ чирж хөдөлгөөд цас шиднэ. Утас, компьютерээс зэрэг
// орж, танихгүй хүнтэй, найзуудтайгаа (код, холбоос) эсвэл компьютертэй тоглоно. Сайтын /togloom, аппын /app?snow=…

const TEAM = ["Улаан", "Цэнхэр"] as const;
const TEAM_TEXT = ["text-[#ff8089]", "text-[#8cc6ff]"] as const;
const TEAM_FILL = ["bg-[#e23b45]", "bg-[#2f7fe0]"] as const;

const button = "flex w-full items-center justify-center rounded-2xl px-4 font-extrabold text-white transition active:translate-y-1 disabled:opacity-50";
const TONES = {
  red: "bg-gradient-to-b from-[#ff6b76] to-[#dd3240] shadow-[0_5px_0_#a01f2c] active:shadow-[0_1px_0_#a01f2c]",
  blue: "bg-gradient-to-b from-[#55aef8] to-[#2a72de] shadow-[0_5px_0_#1b4f9f] active:shadow-[0_1px_0_#1b4f9f]",
  green: "bg-gradient-to-b from-[#45cf90] to-[#1d9560] shadow-[0_5px_0_#126a43] active:shadow-[0_1px_0_#126a43]",
  plain: "bg-white/12 shadow-[0_5px_0_rgb(0_0_0/.25)] active:shadow-[0_1px_0_rgb(0_0_0/.25)]",
} as const;

function Button({ tone, hint, className, ...props }: React.ComponentProps<"button"> & { tone: keyof typeof TONES; hint?: React.ReactNode }) {
  const { children, ...rest } = props;
  return (
    <button type="button" className={cn(button, TONES[tone], hint ? "min-h-16 flex-col py-2 text-lg leading-tight" : "h-13 text-base", className)} {...rest}>
      <span className="flex items-center gap-2">{children}</span>
      {hint && <span className="text-xs font-semibold text-white/85">{hint}</span>}
    </button>
  );
}

/** Дэлгэцийн голд гарах хавтан; дэлгэц намхан бол дотроо гүйнэ */
function Panel({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  return (
    <div className="absolute inset-0 z-10 overflow-y-auto overscroll-contain bg-[#0f1a40]/45">
      <div className="flex min-h-full items-center justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[calc(env(safe-area-inset-top)+3.75rem)]">
        <section aria-label={label} className={cn("w-full max-w-sm space-y-4 rounded-3xl border border-white/20 bg-[#17265c]/90 p-5 text-white shadow-2xl shadow-black/50", className)}>
          {children}
        </section>
      </div>
    </div>
  );
}

/** Секунд тутам дахин зурна: at хүртэл үлдсэн секунд */
function useSecondsTo(at: number | null) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setLeft(at === null ? null : Math.max(0, Math.ceil((at - performance.now()) / 1000)));
    update();
    if (at === null) return;
    const timer = window.setInterval(update, 200);
    return () => window.clearInterval(timer);
  }, [at]);
  return at === null ? null : left;
}

export type SnowGameProps = {
  /** app — апп дотор (хамт олноо нэрээр нь урина), site — сайтын хуудас */
  place: "app" | "site";
  /** Урилгын код (холбоос, мэдэгдлээс) */
  code: string | null;
  /** Кодыг уншсаны дараа хаягаас арилгана — гарсны дараа дахин орохгүй */
  onCode: () => void;
  onClose: () => void;
  /** «Шинэ жил хүртэл 8 хоног» */
  title: string;
  /** Баярын дууны товчийг энд харуулах (компьютерийн аппад зүүн цэсэнд нь бий) */
  music: boolean;
};

export function SnowGame({ place, code, onCode, onClose, title, music }: SnowGameProps) {
  const [game] = useState(() => new SnowController());
  const state = useSyncExternalStore(game.subscribe, game.get, game.get);
  const host = useRef<HTMLDivElement>(null);
  useScrollLock();

  useEffect(() => {
    game.mount(host.current!);
    return () => game.unmount();
  }, [game]);
  useEffect(() => {
    if (!code) return;
    game.invited(code);
    onCode();
  }, [game, code, onCode]);

  const { screen, room } = state;
  const close = useCallback(() => {
    game.leave();
    onClose();
  }, [game, onClose]);
  const back = screen === "menu" ? close : game.exit;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && back();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back]);

  const fighting = state.hud !== null && state.outcome === null;
  return (
    <div className="absolute inset-0 select-none overflow-hidden bg-[#1a2458] text-white [container-type:size]" data-snow-screen={screen} data-snow-phase={room?.phase ?? ""}>
      <div ref={host} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+0.6rem)]">
        <button
          type="button"
          onClick={back}
          aria-label={screen === "menu" ? "Тоглоомыг хаах" : "Тоглолтоос гарах"}
          className="pointer-events-auto flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0f1a40]/65 active:bg-[#0f1a40]"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <div className="flex min-w-0 flex-1 justify-center">{fighting && <Score state={state} />}</div>
        {music && (
          <div className="pointer-events-auto">
            <FestiveMusic placement="header" />
          </div>
        )}
        <button
          type="button"
          onClick={game.toggleSound}
          aria-label={state.sound ? "Тоглоомын дууг хаах" : "Тоглоомын дууг нээх"}
          aria-pressed={state.sound}
          className="pointer-events-auto flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0f1a40]/65 active:bg-[#0f1a40]"
        >
          {state.sound ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
        </button>
      </div>

      {screen === "menu" && <Menu game={game} state={state} title={title} />}
      {screen === "solo" && <Solo game={game} state={state} />}
      {screen === "online" && <Online game={game} state={state} place={place} />}
      {screen === "online" && !state.up && (
        <p role="status" className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4rem)] z-30 mx-auto flex w-fit items-center gap-2 rounded-full bg-[#7a1f2b]/95 px-4 py-2 text-sm font-semibold">
          <WifiOff className="size-4" aria-hidden /> Сүлжээ тасарлаа, дахин холбогдож байна…
        </p>
      )}
    </div>
  );
}

/** Тоглолтын үед: хоёр багийн үлдсэн амь, цаг */
function Score({ state }: { state: GameState }) {
  const { hud, side, screen, level } = state;
  if (!hud) return null;
  const time = `${Math.floor(hud.seconds / 60)}:${String(hud.seconds % 60).padStart(2, "0")}`;
  return (
    // Хэвтээ дэлгэцэнд миний баг баруун талд (components/snow/field.ts cameraFor)
    <div
      className="flex items-center gap-2 rounded-full bg-[#0f1a40]/65 px-3 py-1.5 text-sm font-bold tabular-nums [@container(min-aspect-ratio:11/10)]:flex-row-reverse"
      data-snow="score"
    >
      <Hearts side={side} count={hud.mine} label="Танай баг" />
      <span className="min-w-14 text-center text-xs font-semibold text-white/85">
        {screen === "solo" && <span className="block leading-tight">{level}-р шат</span>}
        <span className="block leading-tight">{time}</span>
      </span>
      <Hearts side={side ? 0 : 1} count={hud.theirs} label="Өрсөлдөгч" />
    </div>
  );
}

function Hearts({ side, count, label }: { side: Side; count: number; label: string }) {
  return (
    <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5", TEAM_FILL[side])} aria-label={`${label}: ${count} амь`}>
      <span aria-hidden>♥</span>
      {count}
    </span>
  );
}

// ---------- Цэс ----------

const STEPS = [
  { icon: Hand, text: "Хүүхдээ барьж чирэхэд хөдөлнө" },
  { icon: Timer, text: "Дарж байх тусам цас хол нисэх болно" },
  { icon: Snowflake, text: "Дугуй өрсөлдөгч дээр очмогц тавь" },
];

function Menu({ game, state, title }: { game: SnowController; state: GameState; title: string }) {
  const [code, setCode] = useState("");
  const [crowd, setCrowd] = useState<{ playing: number; waiting: number } | null>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/snow", { cache: "no-store" }).catch(() => null);
      const data = res?.ok ? await res.json().catch(() => null) : null;
      if (live && data) setCrowd(data);
    };
    load();
    const timer = window.setInterval(load, 8000);
    return () => {
      live = false;
      window.clearInterval(timer);
    };
  }, []);
  const [emoji, name] = FACES[state.face];
  return (
    <div className="absolute inset-0 z-10 overflow-y-auto overscroll-contain bg-[#0f1a40]/45">
      <div className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-[calc(env(safe-area-inset-top)+3.5rem)]">
        <div className="text-center">
          <h1 className="text-[2.7rem] font-black leading-none tracking-tight [text-shadow:0_3px_0_#2b57b8,0_8px_22px_rgb(0_0_0/.5)]">
            Цасны <span className="text-[#ffe08a] [text-shadow:0_3px_0_#b36a12,0_8px_22px_rgb(0_0_0/.5)]">тулаан</span>
          </h1>
          <p className="mx-auto mt-3 w-fit rounded-full bg-[#0f1a40]/70 px-4 py-1 text-sm font-semibold">❄️ {title}</p>
        </div>
        {state.error && (
          <p role="alert" className="rounded-2xl bg-[#7a1f2b]/95 px-4 py-3 text-center text-sm font-semibold">
            {state.error}
          </p>
        )}
        <div className="space-y-3.5">
          <Button tone="red" onClick={game.quick} hint={crowd?.waiting ? "Нэг хүн өрсөлдөгч хүлээж байна!" : "Утас, компьютерээс орсон хүнтэй шууд"}>
            Хүнтэй тоглох
          </Button>
          <Button tone="blue" onClick={game.create} hint={`Код, холбоосоор урина — ${ROOM_MAX} хүртэл хүн`}>
            Найзуудтайгаа тоглох
          </Button>
          <Button tone="green" onClick={() => game.playSolo(state.best)} hint={`${state.best}-р шат`}>
            Компьютертэй тоглох
          </Button>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (isCode(code)) game.enter(code);
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Найзын код"
            aria-label="Найзын код"
            className="h-12 min-w-0 flex-1 select-text rounded-2xl border border-white/25 bg-[#0f1a40]/70 px-4 text-center text-lg font-bold tracking-[0.2em] text-white placeholder:text-sm placeholder:font-semibold placeholder:tracking-normal placeholder:text-white/70"
          />
          <button type="submit" disabled={!isCode(code)} className="h-12 rounded-2xl bg-white/90 px-5 font-extrabold text-[#17265c] disabled:bg-white/25 disabled:text-white/60">
            Орох
          </button>
        </form>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#0f1a40]/70 py-1.5 pl-4 pr-1.5 text-sm">
          <span className="min-w-0 truncate">
            Таны нэр: <span className="font-bold">{emoji} {name}</span>
          </span>
          <button type="button" onClick={game.reroll} className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-white/12 px-3 font-semibold active:bg-white/25">
            <Dices className="size-4" aria-hidden /> Солих
          </button>
        </div>
        <ul className="grid grid-cols-3 gap-2 text-center text-[11px] font-medium leading-snug text-white/90">
          {STEPS.map(({ icon: Icon, text }) => (
            <li key={text} className="rounded-2xl bg-[#0f1a40]/60 px-2 py-2.5">
              <Icon className="mx-auto mb-1.5 size-5 text-[#ffe08a]" aria-hidden />
              {text}
            </li>
          ))}
        </ul>
        {crowd && crowd.playing > 0 && <p className="text-center text-xs font-medium text-white/85">Одоо {crowd.playing} хүн тоглож байна</p>}
      </div>
    </div>
  );
}

// ---------- Компьютертэй ----------

function Solo({ game, state }: { game: SnowController; state: GameState }) {
  const { level, outcome, startsAt } = state;
  if (outcome === null)
    return startsAt === null ? null : (
      <Banner>
        <p className="text-5xl font-black [text-shadow:0_3px_0_#2b57b8,0_8px_22px_rgb(0_0_0/.5)]">{level}-р шат</p>
        {level === 1 && <p className="mt-4 rounded-2xl bg-[#0f1a40]/80 px-4 py-3 text-base font-semibold">Хүүхдээ дарж барь. Дугуй өрсөлдөгч дээр очмогц тавь!</p>}
      </Banner>
    );
  const won = outcome === "won";
  const all = won && level === LEVELS;
  return (
    <Panel label="Дүн">
      <Title outcome={outcome} text={all ? "Бүх шатыг давлаа!" : won ? "Та яллаа!" : outcome === "draw" ? "Тэнцлээ" : "Энэ удаа болсонгүй"} />
      <p className="text-center text-sm text-white/85">
        {all ? "Та жинхэнэ цасны баатар байна." : won ? `Дараагийн шатанд өрсөлдөгчид илүү сэргэлэн.` : "Цас нисэж ирэхэд хажуу тийш зугтаж үзээрэй."}
      </p>
      <Button tone="green" onClick={() => game.playSolo(all ? 1 : won ? level + 1 : level)}>
        {all ? "Эхнээс нь тоглох" : won ? "Дараагийн шат" : "Дахин тоглох"}
      </Button>
      <Button tone="plain" onClick={game.exit}>
        Цэс рүү
      </Button>
    </Panel>
  );
}

const MEDAL = { won: "🏆", lost: "☃️", draw: "🤝" } as const;

function Title({ outcome, text }: { outcome: "won" | "lost" | "draw"; text: string }) {
  return (
    <div className="text-center" role="status" data-snow="outcome">
      <p className="text-5xl" aria-hidden>
        {MEDAL[outcome]}
      </p>
      <h2 className="mt-2 text-2xl font-black">{text}</h2>
    </div>
  );
}

/** Талбайн дээгүүр том бичиг — товшилтод саад болохгүй */
function Banner({ children }: { children: React.ReactNode }) {
  return <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">{children}</div>;
}

// ---------- Хүнтэй ----------

/** 3-2-1: 3-аас эхэлнэ (сервер арай илүү хугацаа өгдөг; анхны кадрт үлдсэн секунд хараахан тооцоогүй) */
function Count({ at }: { at: number | null }) {
  const seconds = useSecondsTo(at);
  if (at === null) return "Эхэл!";
  return seconds === null ? 3 : Math.min(3, seconds) || "Эхэл!";
}

function Online({ game, state, place }: { game: SnowController; state: GameState; place: "app" | "site" }) {
  const { room, me, startsAt, outcome, side, watching, hud } = state;
  const seconds = useSecondsTo(startsAt);
  if (!room) return <Banner><p className="rounded-full bg-[#0f1a40]/80 px-5 py-2.5 font-semibold">Холбогдож байна…</p></Banner>;

  if (room.phase === "count")
    return (
      <Banner>
        {watching ? (
          <p className="rounded-2xl bg-[#0f1a40]/80 px-5 py-3 font-semibold">Дараагийн тоглолтод орно</p>
        ) : (
          <>
            <p className="text-8xl font-black [text-shadow:0_4px_0_#2b57b8,0_8px_26px_rgb(0_0_0/.5)]" data-snow="count">
              <Count key={room.round} at={startsAt} />
            </p>
            <p className={cn("mt-4 rounded-full bg-[#0f1a40]/80 px-5 py-2 text-lg font-extrabold", TEAM_TEXT[side])}>Та {TEAM[side].toLowerCase()} баг</p>
          </>
        )}
      </Banner>
    );
  if (room.phase === "play") return watching ? <Banner><p className="absolute bottom-10 rounded-full bg-[#0f1a40]/80 px-5 py-2.5 text-sm font-semibold">Үзэж байна — дараагийн тоглолтод орно</p></Banner> : null;

  if (room.round > 0) {
    // Сүүлчийн цас нисэж байна
    if (outcome === null && hud) return null;
    return <Result game={game} state={state} room={room} seconds={seconds} />;
  }
  if (room.quick) return <Searching game={game} joined={room.players.length > 1} />;
  return <Lobby game={game} room={room} me={me} seconds={seconds} place={place} />;
}

/** Өрсөлдөгч хүлээх зуур компьютертэй дасгал хийнэ */
function Searching({ game, joined }: { game: SnowController; joined: boolean }) {
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLong(true), 20_000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+3.75rem)] z-10 mx-auto w-[calc(100%-1.5rem)] max-w-sm rounded-2xl bg-[#0f1a40]/85 px-4 py-3 text-center" data-snow="searching">
      <p className="flex items-center justify-center gap-2 font-bold">
        <Snowflake className="size-4 animate-spin text-[#8cc6ff] [animation-duration:2.5s]" aria-hidden />
        {joined ? "Өрсөлдөгч олдлоо!" : "Өрсөлдөгч хүлээж байна…"}
      </p>
      <p className="mt-0.5 text-xs text-white/85">Хүн ормогц тоглолт эхэлнэ. Тэр болтол дасгал хийгээрэй.</p>
      {long && !joined && (
        <button type="button" onClick={game.create} className="pointer-events-auto mt-2.5 h-10 w-full rounded-xl bg-[#2a72de] text-sm font-bold active:bg-[#1b4f9f]">
          Одоо хүн алга — найзаа урих
        </button>
      )}
    </div>
  );
}

function Player({ player, mine }: { player: PlayerView; mine: boolean }) {
  return (
    <li className={cn("flex items-center gap-2 rounded-xl bg-white/10 px-2.5 py-2 text-sm font-semibold", !player.here && "opacity-55")}>
      <span aria-hidden>{FACES[player.face][0]}</span>
      <span className={cn("line-clamp-2 min-w-0 text-[13px] leading-tight", !mine && "flex-1")}>{player.name}</span>
      {mine && <span className="mr-auto shrink-0 rounded-md bg-white/20 px-1.5 text-[10px] font-bold leading-4">та</span>}
      {!player.here && <WifiOff className="size-4 shrink-0" aria-label="Холболт тасарсан" />}
    </li>
  );
}

function Teams({ room, me }: { room: RoomView; me: string }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {([0, 1] as const).map((side) => (
        <div key={side} className="min-w-0">
          <p className={cn("mb-1.5 text-center text-xs font-bold", TEAM_TEXT[side])}>{TEAM[side]} баг</p>
          <ul className="space-y-1.5">
            {room.players.filter((p) => p.side === side).map((p) => <Player key={p.id} player={p} mine={p.id === me} />)}
            {!room.players.some((p) => p.side === side) && <li className="rounded-xl border border-dashed border-white/30 px-2 py-2 text-center text-xs text-white/75">Хүлээж байна…</li>}
          </ul>
        </div>
      ))}
    </div>
  );
}

const linkTo = (code: string) => `${window.location.origin}/togloom?o=${code}`;

function Lobby({ game, room, me, seconds, place }: { game: SnowController; room: RoomView; me: string; seconds: number | null; place: "app" | "site" }) {
  const [copied, setCopied] = useState(false);
  const [inviting, setInviting] = useState(false);
  const share = async () => {
    const url = linkTo(room.code);
    if (navigator.share) {
      await navigator.share({ title: "Цасны тулаан", text: `Цасаар тоглоё! Код: ${room.code}`, url }).catch(() => {});
      return;
    }
    await copy();
  };
  const copy = async () => {
    const ok = await navigator.clipboard?.writeText(linkTo(room.code)).then(() => true, () => false);
    setCopied(Boolean(ok));
    if (ok) window.setTimeout(() => setCopied(false), 2500);
  };
  if (inviting) return <Invite game={game} onBack={() => setInviting(false)} />;
  return (
    <Panel label="Найзуудын тоглолт">
      <div className="text-center">
        <p className="text-sm font-semibold text-white/85">Энэ кодыг найздаа хэл</p>
        <p className="mt-1 text-5xl font-black tracking-[0.18em] [text-indent:0.18em]" data-snow="code">
          {room.code}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button tone="blue" onClick={share} className="text-sm">
          <Share2 className="size-4" aria-hidden /> Илгээх
        </Button>
        <Button tone="plain" onClick={copy} className="text-sm">
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />} {copied ? "Хуулсан" : "Холбоос"}
        </Button>
      </div>
      {place === "app" && (
        <Button tone="green" onClick={() => setInviting(true)}>
          Хамт олноосоо урих
        </Button>
      )}
      <Teams room={room} me={me} />
      {seconds === null ? (
        <p className="text-center text-sm text-white/85">Нэг хүн ормогц тоглолт эхэлнэ</p>
      ) : (
        <div className="space-y-3 text-center">
          <p className="font-bold" role="status">
            {seconds} секундийн дараа эхэлнэ
          </p>
          {room.host === me && (
            <Button tone="red" onClick={game.go}>
              Одоо эхлэх
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}

type Colleague = { userId: string; rank: string; name: string; position: string; photo: string; online: boolean };

/** Апп: чатын жагсаалтын хүмүүсээ нэрээр нь урина — утас, компьютерт нь мэдэгдэл очно */
function Invite({ game, onBack }: { game: SnowController; onBack: () => void }) {
  const [people, setPeople] = useState<Colleague[] | null>(null);
  const [sent, setSent] = useState<Record<string, "sending" | "sent">>({});
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/snow/invite", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .then((data) => {
        if (!live) return;
        setPeople(data?.people ?? []);
        if (!data) setError("Жагсаалтыг ачаалж чадсангүй");
      });
    return () => {
      live = false;
    };
  }, []);
  const invite = async (to: string) => {
    setError("");
    setSent((s) => ({ ...s, [to]: "sending" }));
    const problem = await game.invite(to);
    setSent((s) => (problem ? Object.fromEntries(Object.entries(s).filter(([id]) => id !== to)) : { ...s, [to]: "sent" }));
    if (problem) setError(problem);
  };
  const found = people?.filter((p) => `${p.rank} ${p.name} ${p.position}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Panel label="Хамт олноосоо урих" className="space-y-3">
      <div className="flex items-center gap-2">
        <button type="button" onClick={onBack} aria-label="Буцах" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/12 active:bg-white/25">
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <h2 className="text-lg font-extrabold">Хамт олноосоо урих</h2>
      </div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Нэрээр хайх"
        aria-label="Нэрээр хайх"
        className="h-11 w-full select-text rounded-xl border border-white/25 bg-[#0f1a40]/70 px-3 text-white placeholder:text-white/70"
      />
      {error && (
        <p role="alert" className="text-sm font-semibold text-[#ffb3b8]">
          {error}
        </p>
      )}
      {!found ? (
        <p className="py-6 text-center text-sm text-white/85">Ачааллаж байна…</p>
      ) : found.length === 0 ? (
        <p className="py-6 text-center text-sm text-white/85">{people?.length ? "Ийм нэртэй хүн алга" : "Одоо урих хүн алга"}</p>
      ) : (
        <ul className="max-h-[46vh] space-y-2 overflow-y-auto overscroll-contain">
          {found.map((p) => (
            <li key={p.userId} className="flex items-center gap-3 rounded-xl bg-white/10 p-2">
              <Avatar person={p} size={40} online={p.online} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{[p.rank, p.name].filter(Boolean).join(" ")}</p>
                <p className="truncate text-xs text-white/80">{p.online ? "Апп дээрээ байна" : p.position}</p>
              </div>
              <button
                type="button"
                onClick={() => invite(p.userId)}
                disabled={Boolean(sent[p.userId])}
                className="h-9 shrink-0 rounded-xl bg-[#1d9560] px-3 text-sm font-bold active:bg-[#126a43] disabled:bg-white/15"
              >
                {sent[p.userId] === "sent" ? "Урьсан" : sent[p.userId] ? "…" : "Урих"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/** Тоглолтын дүн, дараагийн тоглолт */
function Result({ game, state, room, seconds }: { game: SnowController; state: GameState; room: RoomView; seconds: number | null }) {
  const { me, outcome, left, watching } = state;
  const mine = room.players.find((p) => p.id === me);
  const others = room.players.filter((p) => p.id !== me);
  const alone = others.length === 0;
  const duel = others.length === 1;
  const winner = room.result?.winner;
  const text = !outcome
    ? "Дараагийн тоглолт"
    : outcome === "draw"
      ? "Тэнцлээ!"
      : watching
        ? `${TEAM[winner as Side]} баг яллаа`
        : outcome === "won"
          ? duel || alone
            ? "Та яллаа!"
            : "Танай баг яллаа!"
          : "Энэ удаа ялагдлаа";
  return (
    <Panel label="Дүн">
      <Title outcome={outcome ?? "draw"} text={text} />
      {left && <p className="text-center text-sm text-white/85">Өрсөлдөгч гарчихлаа.</p>}
      {duel && mine && (
        <p className="flex items-center justify-center gap-3 text-center text-sm font-bold leading-tight" aria-label={`Та ${mine.wins}, ${others[0].name} ${others[0].wins}`}>
          <span className="min-w-0 flex-1 text-right">{FACES[mine.face][0]} Та</span>
          <span className="rounded-xl bg-[#0f1a40]/70 px-3 py-1 text-xl tabular-nums" data-snow="wins">
            {mine.wins} : {others[0].wins}
          </span>
          <span className="min-w-0 flex-1 text-left">
            {FACES[others[0].face][0]} {others[0].name}
          </span>
        </p>
      )}
      {others.length > 1 && <Teams room={room} me={me} />}
      {alone ? (
        room.quick ? (
          <Button tone="red" onClick={game.quick}>
            Шинэ өрсөлдөгч хайх
          </Button>
        ) : (
          <p className="text-center text-sm text-white/85">
            Найз тань буцаж орвол үргэлжилнэ. Код: <span className="font-bold">{room.code}</span>
          </p>
        )
      ) : mine?.ready ? (
        <p role="status" className="py-3 text-center font-semibold">
          {seconds === null ? "Өрсөлдөгчийг хүлээж байна…" : `${seconds} секундийн дараа эхэлнэ`}
        </p>
      ) : (
        <>
          {others.some((p) => p.ready) && <p className="text-center text-sm font-semibold text-[#ffe08a]">{duel ? "Өрсөлдөгч дахин тоглохыг хүсэж байна" : "Бусад нь бэлэн болсон"}</p>}
          <Button tone="green" onClick={game.go}>
            Дахин тоглох
          </Button>
        </>
      )}
      <Button tone="plain" onClick={game.exit}>
        Гарах
      </Button>
    </Panel>
  );
}
