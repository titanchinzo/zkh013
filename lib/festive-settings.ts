import "server-only";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import SongModel from "@/lib/models/Song";
import Setting from "@/lib/models/Setting";
import { BUILT_IN_SONGS, NO_SONG, isHolidayId, type BuiltInSongId, type FestiveSettings, type HolidayId, type Song } from "@/lib/festive";

// Админы «Баяр, дуу» хуудасны сонголт: баяр бүрд ямар дуу тоглох, аль баярыг харуулахгүй. Сонгоогүй баяр анхны дуутайгаа
// (lib/festive.ts). Бүх хуудсанд (app/layout.tsx) хэрэгтэй тул санах ойд хадгалж, өөрчилмөгц шинэчилнэ.

const KEY = "festive";

/** Хадгалсан хэлбэр: дуу — NO_SONG, кодтой хамт ирсэн дууны id эсвэл Song-ийн _id */
export type FestiveChoices = { songs: Partial<Record<HolidayId, string>>; hidden: HolidayId[]; gameOff: boolean };

export const isBuiltInSong = (id: string): id is BuiltInSongId => Object.hasOwn(BUILT_IN_SONGS, id);

const PRIVATE_PREFIX = "/uploads/songs/";
/** Хадгалсан файлын хаяг → тоглуулах хаяг (app/songs) */
export const songSrc = (url: string) => (url.startsWith(PRIVATE_PREFIX) ? `/songs/${url.slice(PRIVATE_PREFIX.length)}` : url);

export async function getFestiveChoices(): Promise<FestiveChoices> {
  await connectToDatabase();
  const doc = await Setting.findById(KEY).lean<{ value?: { songs?: Record<string, unknown>; hidden?: unknown; gameOff?: unknown } }>();
  const songs = Object.entries(doc?.value?.songs ?? {}).filter(([id, song]) => isHolidayId(id) && typeof song === "string");
  const hidden = Array.isArray(doc?.value?.hidden) ? doc.value.hidden.filter(isHolidayId) : [];
  return { songs: Object.fromEntries(songs), hidden, gameOff: doc?.value?.gameOff === true };
}

async function read(): Promise<FestiveSettings> {
  const choices = await getFestiveChoices();
  const ids = Object.values(choices.songs).filter((id) => isValidObjectId(id));
  const uploaded = ids.length
    ? await SongModel.find({ _id: { $in: ids } }).select("title artist url").lean<{ _id: unknown; title: string; artist: string; url: string }[]>()
    : [];
  const byId = new Map(uploaded.map((s) => [String(s._id), { src: songSrc(s.url), title: s.title, artist: s.artist }]));
  const songs: Partial<Record<HolidayId, Song | null>> = {};
  for (const [holiday, id] of Object.entries(choices.songs) as [HolidayId, string][]) {
    if (id === NO_SONG) songs[holiday] = null;
    else if (isBuiltInSong(id)) songs[holiday] = BUILT_IN_SONGS[id];
    // Устсан дуу — анхных руугаа буцна
    else if (byId.has(id)) songs[holiday] = byId.get(id)!;
  }
  return { songs, hidden: choices.hidden, gameOff: choices.gameOff };
}

const NONE: FestiveSettings = { songs: {}, hidden: [] };
const TTL_MS = 60_000;
// Мэдээллийн сан хариу өгөхгүй бол хуудас үүнээс удаан хүлээхгүй — баяр анхны тохиргоотойгоо харагдана
const FIRST_WAIT_MS = 1500;

type Cache = { value: FestiveSettings | null; at: number; started: number; applied: number; loading: Promise<unknown> | null };
const cache = ((globalThis as { __zkhFestive?: Cache }).__zkhFestive ??= { value: null, at: 0, started: 0, applied: 0, loading: null });

/** Дахин уншина (өөрчилмөгц). Зэрэг уншилтын хоцорсон хариу шинээр хадгалсныг дарж бичихгүй. */
export async function refreshFestiveSettings() {
  const turn = ++cache.started;
  const value = await read();
  if (turn <= cache.applied) return;
  cache.value = value;
  cache.at = Date.now();
  cache.applied = turn;
}

function loadOnce() {
  return (cache.loading ??= refreshFestiveSettings()
    .catch((err) => {
      console.error("[festive] баярын тохиргоог уншиж чадсангүй:", err);
      // Дараагийн хүсэлт бүр дахин оролдож ачаалал нэмэхгүй
      cache.at = Date.now();
      cache.value ??= NONE;
    })
    .finally(() => {
      cache.loading = null;
    }));
}

/** Бүх хуудсанд: санах ойгоос; хугацаа нь дууссан бол хуучныг өгөөд ард нь шинэчилнэ */
export async function getFestiveSettings(): Promise<FestiveSettings> {
  if (cache.value && Date.now() - cache.at < TTL_MS) return cache.value;
  const loading = loadOnce();
  if (!cache.value) {
    await Promise.race([loading, new Promise((resolve) => setTimeout(resolve, FIRST_WAIT_MS))]);
    // Хариу ирээгүй бол дараагийн хуудаснууд дахин хүлээхгүй — уншиж дуусмагц жинхэнэ нь солино
    cache.value ??= NONE;
  }
  return cache.value;
}

async function save(update: Record<string, unknown>, userId: string) {
  await connectToDatabase();
  await Setting.updateOne({ _id: KEY }, { ...update, $set: { ...(update.$set as object), updatedBy: userId } }, { upsert: true });
  await refreshFestiveSettings();
}

export const chooseSong = (holiday: HolidayId, song: string, userId: string) =>
  save({ $set: { [`value.songs.${holiday}`]: song } }, userId);

export const showHoliday = (holiday: HolidayId, shown: boolean, userId: string) =>
  save(shown ? { $pull: { "value.hidden": holiday } } : { $addToSet: { "value.hidden": holiday } }, userId);

/** Шинэ жилийн «Цасны тулаан» тоглоомыг нээх, хаах */
export const openGame = (open: boolean, userId: string) => save({ $set: { "value.gameOff": !open } }, userId);

/** Дууг устгасны дараа: түүнийг сонгосон баярууд анхны тохиргоо руугаа буцна */
export async function forgetSong(song: string, userId: string) {
  const { songs } = await getFestiveChoices();
  const used = Object.keys(songs).filter((id) => songs[id as HolidayId] === song);
  await save(used.length ? { $unset: Object.fromEntries(used.map((id) => [`value.songs.${id}`, 1])) } : {}, userId);
}
