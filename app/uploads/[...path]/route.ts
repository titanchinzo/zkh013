import { NextRequest } from "next/server";
import { serveUpload } from "@/lib/serve-upload";

// Серверийн дискэнд хадгалсан файлууд (/uploads/...). Production-д nginx өөрөө шууд өгдөг; энэ нь
// локал хөгжүүлэлт болон next/image зургийг жижгэрүүлэхэд (дотоод хүсэлт) ашиглагдана.
export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return serveUpload(req, (await params).path.join("/"));
}
