import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { getCurrentRole } from "@/lib/auth-role";
import { NO_SONG, isHolidayId } from "@/lib/festive";
import { chooseSong, isBuiltInSong, openGame, showHoliday } from "@/lib/festive-settings";

const optional = (value: unknown, type: "string" | "boolean") => value === undefined || typeof value === type;

/**
 * Админ: нэг баярын тохиргоо. body: { song } — «none», кодтой хамт ирсэн дуу эсвэл оруулсан дууны id; { shown } — төрхийг нь
 * харуулах эсэх; { game } — шинэ жилийн «Цасны тулаан» тоглоом нээлттэй эсэх. Апп, сайтад шууд хүчинтэй.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if ((await getCurrentRole()) !== "admin") return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isHolidayId(id)) return NextResponse.json({ error: "Баяр олдсонгүй" }, { status: 404 });
  const { song, shown, game } = (await req.json().catch(() => null)) ?? {};
  const empty = song === undefined && shown === undefined && game === undefined;
  if (empty || !optional(song, "string") || !optional(shown, "boolean") || !optional(game, "boolean") || (game !== undefined && id !== "shine-jil"))
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });

  if (song !== undefined && song !== NO_SONG && !isBuiltInSong(song)) {
    await connectToDatabase();
    if (!isValidObjectId(song) || !(await Song.exists({ _id: song })))
      return NextResponse.json({ error: "Энэ дуу олдсонгүй. Хуудсаа дахин ачаална уу." }, { status: 400 });
  }
  const userId = (await auth()).userId ?? "";
  if (song !== undefined) await chooseSong(id, song, userId);
  if (shown !== undefined) await showHoliday(id, shown, userId);
  if (game !== undefined) await openGame(game, userId);
  return NextResponse.json({ ok: true });
}
