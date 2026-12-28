import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { getSessionActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { BUILT_IN_SONGS, NO_SONG, holidayName, isHolidayId } from "@/lib/festive";
import { chooseSong, isBuiltInSong, openGame, showHoliday } from "@/lib/festive-settings";
import { songLabel } from "@/lib/songs";

/** Сонгосон дууны нэр; тийм дуу байхгүй бол null */
async function chosenSong(id: string): Promise<string | null> {
  if (id === NO_SONG) return "Дуугүй";
  if (isBuiltInSong(id)) return songLabel(BUILT_IN_SONGS[id]);
  if (!isValidObjectId(id)) return null;
  await connectToDatabase();
  const song = await Song.findById(id).select("title artist").lean<{ title: string; artist: string }>();
  return song && songLabel(song);
}

const optional = (value: unknown, type: "string" | "boolean") => value === undefined || typeof value === type;

/**
 * Админ: нэг баярын тохиргоо. body: { song } — «none», кодтой хамт ирсэн дуу эсвэл оруулсан дууны id; { shown } — төрхийг нь
 * харуулах эсэх; { game } — шинэ жилийн «Цасны тулаан» тоглоом нээлттэй эсэх. Апп, сайтад шууд хүчинтэй.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionActor();
  if (me?.role !== "admin") return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isHolidayId(id)) return NextResponse.json({ error: "Баяр олдсонгүй" }, { status: 404 });
  const { song, shown, game } = (await req.json().catch(() => null)) ?? {};
  const empty = song === undefined && shown === undefined && game === undefined;
  if (empty || !optional(song, "string") || !optional(shown, "boolean") || !optional(game, "boolean") || (game !== undefined && id !== "shine-jil"))
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });

  const chosen = song === undefined ? "" : await chosenSong(song);
  if (chosen === null) return NextResponse.json({ error: "Энэ дуу олдсонгүй. Хуудсаа дахин ачаална уу." }, { status: 400 });
  const name = holidayName(id);
  if (song !== undefined) {
    await chooseSong(id, song, me.userId);
    await logActivity(me, "holidays.song", name, `Дуу: ${chosen}`);
  }
  if (shown !== undefined) {
    await showHoliday(id, shown, me.userId);
    await logActivity(me, shown ? "holidays.show" : "holidays.hide", name);
  }
  if (game !== undefined) {
    await openGame(game, me.userId);
    await logActivity(me, game ? "holidays.game-on" : "holidays.game-off", name);
  }
  return NextResponse.json({ ok: true });
}
