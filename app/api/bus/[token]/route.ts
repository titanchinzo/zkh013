import { NextRequest } from "next/server";
import { findBusByToken, readPoints, recordPoints } from "@/lib/bus";

// Автобусны GPS төхөөрөмж (эсвэл Traccar Client зэрэг GPS апп) байршлаа энд илгээнэ: https://unit013.mn/api/bus/<түлхүүр>.
// Түлхүүрийг хүний нөөц /admin/bus-аас авна. Ойлгодог хэлбэрүүдийг lib/bus.ts-ээс үзнэ үү. Төхөөрөмжүүд хариуны биеийг
// уншдаггүй — зөвхөн 200 эсэхийг харж, амжилтгүй бол дахин илгээнэ.

const text = (body: string, status: number) =>
  new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

async function receive(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const bus = await findBusByToken(token);
  if (!bus) return text("Not found", 404);
  const points = await readPoints(req);
  if (!points.length) return text("No valid position", 400);
  await recordPoints(bus._id, points);
  return text("OK", 200);
}

export const GET = receive;
export const POST = receive;
