import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Song from "@/lib/models/Song";
import { getCurrentRole } from "@/lib/auth-role";
import { forgetSong, refreshFestiveSettings } from "@/lib/festive-settings";
import { cleanSongName } from "@/lib/songs";
import { deleteFile } from "@/lib/storage";

async function guard(params: Promise<{ id: string }>) {
  if ((await getCurrentRole()) !== "admin") return { error: NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 }) };
  const { id } = await params;
  if (!isValidObjectId(id)) return { error: NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 }) };
  await connectToDatabase();
  return { id, userId: (await auth()).userId ?? "" };
}

/** Дууны нэр, дуучныг засах. body: { title, artist } */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const body = await req.json().catch(() => null);
  const title = cleanSongName(body?.title);
  if (!title) return NextResponse.json({ error: "Дууны нэрийг бичнэ үү" }, { status: 400 });
  const updated = await Song.findByIdAndUpdate(g.id, { title, artist: cleanSongName(body?.artist) });
  if (!updated) return NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 });
  await refreshFestiveSettings();
  return NextResponse.json({ ok: true });
}

/** Дууг файлтай нь устгана. Сонгосон байсан баярууд анхны тохиргоо руугаа буцна. */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const song = await Song.findByIdAndDelete(g.id).lean<{ url: string }>();
  if (!song) return NextResponse.json({ error: "Дуу олдсонгүй" }, { status: 404 });
  await forgetSong(g.id, g.userId);
  await deleteFile(song.url);
  return NextResponse.json({ ok: true });
}
