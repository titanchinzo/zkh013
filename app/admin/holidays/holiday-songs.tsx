"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Music, Pause, Play } from "lucide-react";
import { FestiveIcon } from "@/components/festive/icon";
import { Input } from "@/components/ui/input";
import { NO_SONG, type HolidayDates } from "@/lib/festive";
import { addDays, formatDay, relativeDay } from "@/lib/hr";
import { SONG_ACCEPT, SONG_MAX_MB, SONG_NAME_MAX, songNameOf, songType } from "@/lib/songs";
import { formatFileSize } from "@/lib/training";
import { uploadFile } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

export type SongItem = { id: string; title: string; artist: string; src: string; size: number; builtIn: boolean };
/** game — баярын тоглоомтой бол (шинэ жил) нээлттэй эсэх */
type HolidayItem = HolidayDates & { song: string; shown: boolean; active: boolean; game?: boolean };
type Choice = Partial<Pick<HolidayItem, "song" | "shown" | "game">>;

const LISTEN_VOLUME = 0.6;
const select =
  "h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50";
const smallButton = "rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50";

const songName = (s: Pick<SongItem, "title" | "artist">) => (s.artist ? `${s.artist} — ${s.title}` : s.title);

async function send(url: string, method: string, body?: unknown): Promise<string | null> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (res?.ok) return null;
  return (await res?.json().catch(() => null))?.error ?? "Алдаа гарлаа. Дахин оролдоно уу.";
}

export function HolidaySongs({ holidays, songs, today }: { holidays: HolidayItem[]; songs: SongItem[]; today: string }) {
  // Сонсож үзэх: нэг л дуу зэрэг. Хуудсан дээрх <audio> тул ард тоглож буй баярын дуу түр зогсоно (components/festive/music.tsx)
  const player = useRef<HTMLAudioElement>(null);
  const [listening, setListening] = useState<string | null>(null);

  function listen(song: SongItem) {
    const el = player.current;
    if (!el) return;
    if (listening === song.id) return el.pause();
    el.src = song.src;
    el.volume = LISTEN_VOLUME;
    setListening(song.id);
    el.play().catch(() => setListening((id) => (id === song.id ? null : id)));
  }

  return (
    <>
      <audio ref={player} preload="none" onPause={(e) => e.currentTarget.paused && setListening(null)} />
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Дуунууд</h2>
        <SongForm holidays={holidays} />
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {songs.map((song) => (
            <SongRow
              key={song.id}
              song={song}
              usedFor={holidays.filter((h) => h.song === song.id)}
              listening={listening === song.id}
              onListen={() => listen(song)}
              onRemoved={() => listening === song.id && player.current?.pause()}
            />
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Баярууд</h2>
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {holidays.map((holiday) => (
            <HolidayRow key={holiday.id} holiday={holiday} songs={songs} today={today} />
          ))}
        </ul>
      </section>
    </>
  );
}

/** Хөтөч тоглуулж чадах эсэх, хэр урт (секунд) — чадахгүй бол null */
function durationOf(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const probe = new Audio();
    const done = (seconds: number | null) => {
      window.clearTimeout(timer);
      probe.onloadedmetadata = probe.onerror = null;
      probe.removeAttribute("src");
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const timer = window.setTimeout(() => done(null), 15_000);
    probe.preload = "metadata";
    probe.onloadedmetadata = () => done(probe.duration);
    probe.onerror = () => done(null);
    probe.src = url;
  });
}
const formatDuration = (s: number) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "");

type Picked = { file: File; type: string; seconds: number };

/** Компьютерээс дуу сонгох → нэр, дуучныг шалгах → оруулах (хүсвэл баярт шууд тавих) */
function SongForm({ holidays }: { holidays: HolidayItem[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [name, setName] = useState({ title: "", artist: "" });
  const [holiday, setHoliday] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const uploading = progress !== null;

  async function pick(file: File) {
    setError("");
    setNotice("");
    setPicked(null);
    const type = songType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!type) return setError("Энэ файл MP3, M4A дуу биш байна (өргөтгөл нь .mp3 байсан ч өөр төрлийн файл байж болно).");
    if (file.size > SONG_MAX_MB * 1024 * 1024) return setError(`Дууны хэмжээ ${SONG_MAX_MB}MB-аас ихгүй байх ёстой.`);
    const seconds = await durationOf(file);
    if (seconds === null) return setError("Энэ файлыг тоглуулж болохгүй байна. Өөр файл сонгоно уу.");
    setPicked({ file, type, seconds });
    setName(songNameOf(file.name));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked || uploading) return;
    setError("");
    setProgress(0);
    try {
      const url = await uploadFile("song", picked.file, picked.type, setProgress);
      const failed = await send("/api/admin/songs", "POST", { url, ...name, holiday });
      if (failed) throw new Error(failed);
      const chosen = holidays.find((h) => h.id === holiday);
      setNotice(`«${name.title.trim()}» дуу нэмэгдлээ.${chosen ? ` ${chosen.name} дээр тоглоно.` : " Доороос баяраа сонгож тавина уу."}`);
      setPicked(null);
      setHoliday("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Дуу оруулахад алдаа гарлаа");
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <input
        ref={input}
        type="file"
        accept={SONG_ACCEPT}
        aria-label="Дууны файл"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) pick(file);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={uploading}
          onClick={() => input.current?.click()}
          className="flex h-10 items-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
        >
          <Music className="size-4" aria-hidden />
          {picked ? "Өөр дуу сонгох" : "Компьютерээс дуу сонгох"}
        </button>
        {picked ? (
          <p className="min-w-0 break-all text-sm text-muted-foreground">
            {[picked.file.name, formatDuration(picked.seconds), formatFileSize(picked.file.size)].filter(Boolean).join(" · ")}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">MP3, M4A · {SONG_MAX_MB}MB хүртэл</p>
        )}
      </div>
      {picked && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1.5 text-sm font-semibold text-foreground">
              Дууны нэр
              <Input value={name.title} onChange={(e) => setName({ ...name, title: e.target.value })} required maxLength={SONG_NAME_MAX} disabled={uploading} />
            </label>
            <label className="space-y-1.5 text-sm font-semibold text-foreground">
              Дуучин, хамтлаг
              <Input value={name.artist} onChange={(e) => setName({ ...name, artist: e.target.value })} maxLength={SONG_NAME_MAX} disabled={uploading} />
            </label>
            <label className="space-y-1.5 text-sm font-semibold text-foreground">
              Аль баярт тавих
              <select value={holiday} onChange={(e) => setHoliday(e.target.value)} disabled={uploading} className={select}>
                <option value="">Дараа сонгоно</option>
                {holidays.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" disabled={uploading} className="h-10 rounded-md bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {uploading ? `Оруулж байна... ${progress}%` : "Оруулах"}
          </button>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {notice && <p role="status" className="text-sm text-primary">✓ {notice}</p>}
    </form>
  );
}

function SongRow({
  song,
  usedFor,
  listening,
  onListen,
  onRemoved,
}: {
  song: SongItem;
  usedFor: HolidayItem[];
  listening: boolean;
  onListen: () => void;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [name, setName] = useState<{ title: string; artist: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change(run: () => Promise<string | null>, done: () => void) {
    setBusy(true);
    setError("");
    const failed = await run();
    setBusy(false);
    if (failed) return setError(failed);
    startRefresh(() => {
      done();
      router.refresh();
    });
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    change(() => send(`/api/admin/songs/${song.id}`, "PATCH", name), () => setName(null));
  }
  function remove() {
    const used = usedFor.length ? `\n\nОдоо энд тоглодог: ${usedFor.map((h) => h.name).join(", ")}.` : "";
    if (!confirm(`«${song.title}» дууг устгах уу? Файл нь мөн устана.${used}`)) return;
    change(() => send(`/api/admin/songs/${song.id}`, "DELETE"), onRemoved);
  }

  return (
    <li data-song={song.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <button
        type="button"
        onClick={onListen}
        aria-pressed={listening}
        aria-label={listening ? `Зогсоох: ${song.title}` : `Сонсох: ${song.title}`}
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full border",
          listening ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:bg-muted"
        )}
      >
        {listening ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
      </button>
      {name ? (
        <form onSubmit={save} className="flex min-w-0 flex-1 flex-wrap gap-2">
          <Input value={name.title} onChange={(e) => setName({ ...name, title: e.target.value })} required maxLength={SONG_NAME_MAX} aria-label="Дууны нэр" className="w-auto min-w-40 flex-1" />
          <Input value={name.artist} onChange={(e) => setName({ ...name, artist: e.target.value })} maxLength={SONG_NAME_MAX} aria-label="Дуучин, хамтлаг" placeholder="Дуучин, хамтлаг" className="w-auto min-w-40 flex-1" />
          <button type="submit" disabled={busy || refreshing} className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            Хадгалах
          </button>
          <button type="button" onClick={() => setName(null)} className="h-10 px-2 text-sm text-muted-foreground hover:text-foreground">
            Болих
          </button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="break-words font-semibold text-foreground">{songName(song)}</p>
            <p className="text-xs text-muted-foreground">
              {[song.builtIn ? "Анхнаасаа байсан дуу" : formatFileSize(song.size), usedFor.length ? usedFor.map((h) => h.name).join(", ") : "Баярт тавиагүй"]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          {!song.builtIn && (
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setName({ title: song.title, artist: song.artist })} disabled={busy || refreshing} className={smallButton}>
                Нэр засах
              </button>
              <button type="button" onClick={remove} disabled={busy || refreshing} className={cn(smallButton, "border-red-400/40 text-red-400")}>
                {busy ? "Түр хүлээнэ үү..." : "Устгах"}
              </button>
            </div>
          )}
        </>
      )}
      {error && <p role="alert" className="w-full text-sm text-red-400">{error}</p>}
    </li>
  );
}

const monthDay = (date: string) => `${Number(date.slice(5, 7))} сарын ${Number(date.slice(8))}`;
/** «7 сарын 11 – 15», өөр сард дуусвал «12 сарын 15 – 1 сарын 15» */
const range = (from: string, to: string) =>
  `${monthDay(from)} – ${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : monthDay(to)}`;

function HolidayRow({ holiday, songs, today }: { holiday: HolidayItem; songs: SongItem[]; today: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  // Хадгалж байх хооронд шинэ сонголтыг харуулна; серверийн утга ирмэгц түүгээр солигдоно
  const [pending, setPending] = useState<Choice | null>(null);
  const [status, setStatus] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");
  const { id, name, day, from, to, active } = holiday;
  const { song, shown, game } = { ...holiday, ...pending };
  const year = Number(day.slice(0, 4));

  async function save(change: Choice) {
    setPending(change);
    setStatus("saving");
    setError("");
    const failed = await send(`/api/admin/holidays/${id}`, "PUT", change);
    setStatus(failed ? "" : "saved");
    if (failed) {
      setPending(null);
      return setError(failed);
    }
    startRefresh(() => {
      setPending(null);
      router.refresh();
    });
  }

  return (
    <li data-holiday={id} className="grid items-center gap-x-4 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_17rem_auto]">
      <div className={cn("flex min-w-0 items-center gap-3", !shown && "opacity-60")}>
        <span className="flex w-10 shrink-0 justify-center text-xl">
          <FestiveIcon festive={{ id, year }} />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-foreground">
            {name}
            {active && <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">Одоо харагдаж байна</span>}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {day.slice(0, 4) !== today.slice(0, 4) && `${year} оны `}
            {holiday.days > 1 ? range(day, addDays(day, holiday.days - 1)) : formatDay(day)}
            {day >= today && ` · ${relativeDay(day, today)}`}
          </p>
          <p className="text-xs text-muted-foreground">{shown ? `Төрх нь харагдах: ${range(from, to)}` : "Төрх нь харагдахгүй"}</p>
        </div>
      </div>
      <select
        value={song}
        onChange={(e) => save({ song: e.target.value })}
        disabled={!shown || status === "saving"}
        aria-label={`${name}: дуу`}
        className={select}
      >
        <option value={NO_SONG}>Дуугүй</option>
        {songs.map((s) => (
          <option key={s.id} value={s.id}>
            {songName(s)}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-4 text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-foreground">
          <input
            type="checkbox"
            checked={shown}
            onChange={(e) => save({ shown: e.target.checked })}
            disabled={status === "saving"}
            className="size-4 accent-primary"
          />
          Харуулах
        </label>
        <a
          href={`/?odor=${day}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name}: сайт дээр урьдчилж үзэх`}
          className={cn("flex items-center gap-1 text-primary hover:underline", !shown && "pointer-events-none opacity-40")}
        >
          Үзэх <ExternalLink className="size-3.5" aria-hidden />
        </a>
        <span className="w-24 text-xs text-muted-foreground" role="status">
          {status === "saving" || refreshing ? "Хадгалж байна..." : status === "saved" ? <span className="text-primary">✓ Хадгаллаа</span> : ""}
        </span>
      </div>
      {game !== undefined && (
        <label className={cn("flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground lg:col-span-3 lg:pl-13", !shown && "opacity-60")}>
          <input
            type="checkbox"
            checked={game}
            onChange={(e) => save({ game: e.target.checked })}
            disabled={!shown || status === "saving"}
            className="size-4 accent-primary"
          />
          «Цасны тулаан» тоглоом — баяр хүртэлх хоногийг дарахад нээгдэнэ
        </label>
      )}
      {error && <p role="alert" className="text-sm text-red-400 lg:col-span-3">{error}</p>}
    </li>
  );
}
