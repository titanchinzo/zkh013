import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { getActor } from "@/lib/actor";
import { isHrRole } from "@/lib/roles";
import { busTrack } from "@/lib/bus";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
// Нэг удаад татах хугацааны дээд хэмжээ
const MAX_SPAN_MS = 12 * 3600_000;

/**
 * Хүний нөөц: автобусны явсан зам ?from=<ISO>&to=<ISO> → { path } — чиглэлийн шугамыг зам дагуу зурахад.
 * Байршлын түүх 2 хоног хадгалагдана.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Автобус олдсонгүй" }, { status: 404 });
  const from = new Date(req.nextUrl.searchParams.get("from") ?? "");
  const to = new Date(req.nextUrl.searchParams.get("to") ?? "");
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) {
    return NextResponse.json({ error: "Эхлэх, дуусах цагаа зөв сонгоно уу" }, { status: 400 });
  }
  if (to.getTime() - from.getTime() > MAX_SPAN_MS) return NextResponse.json({ error: "12 цагаас ихгүй хугацаа сонгоно уу" }, { status: 400 });
  const path = await busTrack(id, from, to);
  if (path.length < 2) return NextResponse.json({ error: "Энэ хугацаанд автобусны байршил алга" }, { status: 404 });
  return NextResponse.json({ path });
}
