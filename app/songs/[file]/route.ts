import { NextRequest } from "next/server";
import { serveUpload } from "@/lib/serve-upload";
import { usesLocalStorage } from "@/lib/storage";
import { contentTypeOfExt } from "@/lib/uploads";

// Админы оруулсан баярын дуу: /songs/<файл> (lib/festive-settings.ts). Production-ий nginx /uploads/-ийг дискнээс шууд өгөхдөө
// дууны төрлийг мэддэггүй (octet-stream, nosniff — хөтөч тоглуулахгүй) тул дууг энэ хаягаар, зөв төрөлтэй нь өгнө.
export async function GET(req: NextRequest, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const ext = /^[\w-]+\.(mp3|m4a)$/.exec(file)?.[1];
  const type = ext ? contentTypeOfExt(ext) : null;
  if (!type) return new Response("Not found", { status: 404 });

  // nginx-ээр ирсэн (X-Real-IP-г тэр тавьдаг) бол файлыг nginx-ээр дискнээс өгүүлнэ, төрөл нь эндхээрээ үлдэнэ. Next нь route-ийн
  // хариунаас Content-Length-ийг хасдаг: түүнгүй бол Cloudflare хэсэгчилсэн (Range) хүсэлтэд бүтэн файл өгч, iPhone тоглуулахгүй.
  if (usesLocalStorage() && req.headers.has("x-real-ip")) {
    return new Response(null, { headers: { "X-Accel-Redirect": `/uploads/songs/${file}`, "Content-Type": type } });
  }
  return serveUpload(req, `songs/${file}`);
}
