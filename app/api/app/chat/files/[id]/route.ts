import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import ChatFile from "@/lib/models/ChatFile";
import { getChatUser } from "@/lib/chat";
import { markFileGot } from "@/lib/chat-delivery";
import { loadGroup } from "@/lib/chat-group";
import { privateFilePath } from "@/lib/storage";

type FileDoc = {
  _id: unknown;
  sender: string;
  recipient?: string;
  group?: string;
  gotBy?: string[];
  name: string;
  size: number;
  type: string;
  status: string;
  expiresAt: Date;
};

// Зураг, бичлэг, дуу, PDF-ийг утас өөрийн программаар нээх боломжтой төрлөөр нь; бусдыг (HTML г.м) зөвхөн файл болгон
const SAFE_TYPE = /^(image\/(jpeg|png|gif|webp|heic|heif)|video\/[\w.+-]+|audio\/[\w.+-]+|application\/pdf)$/;

/**
 * Чатаар ирсэн файлыг татна — зөвхөн хүлээн авагч, түүний төхөөрөмж (утас, компьютер) бүр нэг удаа. Бүх төхөөрөмж
 * татмагц серверээс устна (дахин татах боломжгүй).
 * Үргэлж «хавсралт» хэлбэрээр өгнө — хөтөч дотроо нээж ажиллуулахгүй.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  const notFound = NextResponse.json({ error: "Файл олдсонгүй" }, { status: 404 });
  if (!isValidObjectId(id)) return notFound;

  const file = await ChatFile.findById(id).lean<FileDoc>();
  if (!file) return notFound;
  // Бүлгийн файлыг гишүүн бүр (илгээгчээс бусад) нэг удаа татна; хүний чатын файлыг зөвхөн хүлээн авагч
  const allowed = file.group ? file.sender !== auth.me && Boolean(await loadGroup(file.group, auth.me)) : file.recipient === auth.me;
  if (!allowed) return notFound;
  if (file.status === "downloaded" || file.gotBy?.includes(auth.device)) {
    return NextResponse.json({ error: "Энэ файлыг аль хэдийн татаж авсан тул серверээс устсан" }, { status: 410 });
  }
  const full = privateFilePath(id);
  const info = full && file.status === "ready" && file.expiresAt > new Date() ? await stat(full).catch(() => null) : null;
  if (!full || !info) return NextResponse.json({ error: "Файлын хугацаа дууссан эсвэл устсан" }, { status: 410 });

  const stream = createReadStream(full);
  // Сүүлийн байт хүртэл илгээгдмэгц устгана; дундуур тасарвал (end ирэхгүй) дахин татаж болно
  stream.on("end", () => {
    // Хүлээх ёстой бүх төхөөрөмж (бүлгийнх — бүх гишүүний) татмагц устна
    markFileGot(id, auth.device, true).catch((err) => console.error("[chat] татсан файлыг устгаж чадсангүй:", err));
  });

  const ascii = file.name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": SAFE_TYPE.test(file.type) ? file.type : "application/octet-stream",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      // nginx хариуг өөртөө буферлэхгүй — утас бодитоор татаж дуусахад л «татаж авсан» гэж тооцож устгана
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Хүлээн авагч татаагүй файлтай зурвасаа энэ төхөөрөмжөөсөө устгалаа — энэ төхөөрөмж файлыг хүлээхгүй. Хүлээх ёстой
 * бүх төхөөрөмж татсан/татгалзсан бол серверээс устна (бусад гишүүн, миний өөр төхөөрөмж татаж болно).
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Файл олдсонгүй" }, { status: 404 });
  const file = await ChatFile.findById(id).select("group sender recipient").lean<{ group?: string; sender: string; recipient?: string }>();
  const mine = file
    ? file.group
      ? file.sender !== auth.me && Boolean(await loadGroup(file.group, auth.me))
      : file.recipient === auth.me
    : false;
  if (mine) await markFileGot(id, auth.device, false);
  return NextResponse.json({ ok: true });
}
