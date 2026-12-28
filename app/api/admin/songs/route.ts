import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { getSessionActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { holidayName, isHolidayId } from "@/lib/festive";
import { chooseSong } from "@/lib/festive-settings";
import { cleanSongName, songLabel } from "@/lib/songs";
import { storedFileSize } from "@/lib/storage";

// /api/uploads-аар («song» төрөл) оруулсан файлын хаяг
const SONG_URL = /^(?:\/uploads|https:\/\/[\w.-]+)\/songs\/[\w-]+\.(?:mp3|m4a)$/;

/**
 * Админ: оруулсан файлыг баярын дуугаар бүртгэнэ. body: { url, title, artist?, holiday? } — holiday өгвөл тэр баярт шууд
 * тавина («Баяр, дуу» хуудас).
 */
export async function POST(req: NextRequest) {
  const me = await getSessionActor();
  if (me?.role !== "admin") return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const title = cleanSongName(body?.title);
  const artist = cleanSongName(body?.artist);
  const holiday = body?.holiday || null;
  if (!title) return NextResponse.json({ error: "Дууны нэрийг бичнэ үү" }, { status: 400 });
  if (holiday !== null && !isHolidayId(holiday)) return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  const url = typeof body?.url === "string" && SONG_URL.test(body.url) ? body.url : null;
  const size = url && (await storedFileSize(url));
  if (!url || !size) return NextResponse.json({ error: "Дууны файл олдсонгүй. Дахин оруулна уу." }, { status: 400 });

  await connectToDatabase();
  if (await Song.exists({ url })) return NextResponse.json({ error: "Энэ файл аль хэдийн бүртгэгдсэн байна" }, { status: 409 });
  const song = await Song.create({ title, artist, url, size, createdBy: me.userId });
  if (holiday) await chooseSong(holiday, String(song._id), me.userId);
  await logActivity(me, "holidays.song-add", songLabel(song), holiday && `«${holidayName(holiday)}» баярт тавьсан`);
  return NextResponse.json({ id: String(song._id) }, { status: 201 });
}
