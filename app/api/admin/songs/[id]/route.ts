import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { getSessionActor } from "@/lib/actor";
import { logActivity, madeBy, nameOfUser } from "@/lib/activity-server";
import { forgetSong, refreshFestiveSettings } from "@/lib/festive-settings";
import { cleanSongName, songLabel } from "@/lib/songs";
import { deleteFile } from "@/lib/storage";

type SongDoc = { title: string; artist: string; url: string; createdBy: string; createdAt: Date };

async function guard(params: Promise<{ id: string }>) {
  const me = await getSessionActor();
  if (me?.role !== "admin") return { error: NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 }) };
  const { id } = await params;
  if (!isValidObjectId(id)) return { error: NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 }) };
  await connectToDatabase();
  return { id, me };
}

/** Дууны нэр, дуучныг засах. body: { title, artist } */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const body = await req.json().catch(() => null);
  const title = cleanSongName(body?.title);
  if (!title) return NextResponse.json({ error: "Дууны нэрийг бичнэ үү" }, { status: 400 });
  const song = { title, artist: cleanSongName(body?.artist) };
  const before = await Song.findByIdAndUpdate(g.id, song).lean<SongDoc>();
  if (!before) return NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 });
  if (songLabel(before) !== songLabel(song)) await logActivity(g.me, "holidays.song-edit", songLabel(song), `Өмнө нь: ${songLabel(before)}`);
  await refreshFestiveSettings();
  return NextResponse.json({ ok: true });
}

/** Дууг файлтай нь устгана. Сонгосон байсан баярууд анхны тохиргоо руугаа буцна. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const song = await Song.findByIdAndDelete(g.id).lean<SongDoc>();
  if (!song) return NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 });
  const uploader = { id: song.createdBy, name: await nameOfUser(song.createdBy), at: song.createdAt };
  await logActivity(g.me, "holidays.song-delete", songLabel(song), madeBy(g.me, "оруулсан", uploader));
  await forgetSong(g.id, g.me.userId);
  await deleteFile(song.url);
  return NextResponse.json({ ok: true });
}
