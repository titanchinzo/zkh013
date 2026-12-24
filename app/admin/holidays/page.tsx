import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { requireAdmin } from "@/lib/admin-guard";
import { BUILT_IN_SONGS, DEFAULT_SONGS, NO_SONG, festiveOn, festiveTime, holidayDates } from "@/lib/festive";
import { getFestiveChoices, getFestiveSettings, songSrc } from "@/lib/festive-settings";
import { todayUb } from "@/lib/hr";
import { HolidaySongs, type SongItem } from "./holiday-songs";

export const dynamic = "force-dynamic";

/** Админ: баяр бүрд ямар дуу тоглох, аль баярын төрхийг харуулах; дуу оруулах */
export default async function AdminHolidaysPage() {
  await requireAdmin();
  await connectToDatabase();
  const [uploaded, choices, settings] = await Promise.all([
    Song.find().sort({ createdAt: -1 }).lean<{ _id: unknown; title: string; artist: string; url: string; size: number }[]>(),
    getFestiveChoices(),
    getFestiveSettings(),
  ]);
  const songs: SongItem[] = [
    ...uploaded.map((s) => ({ id: String(s._id), title: s.title, artist: s.artist, src: songSrc(s.url), size: s.size, builtIn: false })),
    ...Object.entries(BUILT_IN_SONGS).map(([id, song]) => ({ id, ...song, size: 0, builtIn: true })),
  ];
  const known = new Set(songs.map((s) => s.id));
  const now = festiveOn(festiveTime(), settings)?.id;
  const holidays = holidayDates().map((h) => {
    // Сонгоогүй эсвэл сонгосон дуу нь устсан бол анхных нь
    const chosen = choices.songs[h.id];
    const song = chosen && (chosen === NO_SONG || known.has(chosen)) ? chosen : (DEFAULT_SONGS[h.id] ?? NO_SONG);
    const game = h.id === "shine-jil" ? !choices.gameOff : undefined;
    return { ...h, song, shown: !choices.hidden.includes(h.id), active: h.id === now, game };
  });

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Баяр, дуу</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Баяр бүр хугацаа нь дөхөхөд апп, сайт, компьютерийн апп дээр өөрөө гарч ирнэ. Ард нь ямар дуу намуухан тоглохыг,
          аль баярыг харуулахыг эндээс сонгоно — өөрчлөлт шууд хүчинтэй.
        </p>
      </div>
      <HolidaySongs holidays={holidays} songs={songs} today={todayUb()} />
    </div>
  );
}
