import { NextRequest, NextResponse } from "next/server";
import { onShutdown } from "@/lib/shutdown";
import { act, connect } from "@/lib/snow/rooms";
import type { SnowAction } from "@/lib/snow/shared";

// Нэг өрөө: GET — тоглолтын урсгал (Server-Sent Events: room, round, snap, bye), POST — тоглогчийн хөдөлгөөн.

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ code: string }> };

// Cloudflare чимээгүй холболтыг 100 секундэд тасалдаг — хүн хүлээж байх хооронд «амьд» тэмдэг
const HEARTBEAT_MS = 20_000;
/** Сүлжээ нь хоцорсон хүнд хуримтлагдсан байрлалыг илгээхгүй алгасна (сүүлийнх нь л хэрэгтэй) */
const BACKLOG = 40;
const MAX_ACTIONS = 60;

export async function GET(req: NextRequest, { params }: Context) {
  const { code } = await params;
  const seat = { code, id: req.nextUrl.searchParams.get("p") ?? "", token: req.nextUrl.searchParams.get("k") ?? "" };
  const encoder = new TextEncoder();
  let cleanup = () => {};
  let seated = false;
  const stream = new ReadableStream({
    start(controller) {
      let open = true;
      let leave: (() => void) | null = null;
      const write = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);
      const forget = onShutdown(() => cleanup());
      cleanup = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        forget();
        leave?.();
        try {
          controller.close();
        } catch {}
      };
      write("retry: 1000\n\n");
      leave = connect(seat, {
        send: (event, data) => {
          if (event === "snap" && (controller.desiredSize ?? 0) < -BACKLOG) return;
          write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        },
        close: () => cleanup(),
      });
      seated = leave !== null;
      if (seated) req.signal.addEventListener("abort", cleanup);
      else cleanup();
    },
    cancel() {
      cleanup();
    },
  });
  // Суудал алга (өрөө хаагдсан, сервер дахин ассан) — хөтөч дахин холбогдохоо болино
  if (!seated) return NextResponse.json({ error: "Энэ тоглолт дууссан байна" }, { status: 404 });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

/** body: { p, k, a: SnowAction[] } — нэг тоглогчийн хүсэлт дараалж ирдэг (хөтөч өмнөхийнх нь хариуг хүлээнэ) */
export async function POST(req: NextRequest, { params }: Context) {
  const { code } = await params;
  const { p, k, a } = (await req.json().catch(() => null)) ?? {};
  if (typeof p !== "string" || typeof k !== "string" || !Array.isArray(a) || a.length > MAX_ACTIONS || !a.every(Array.isArray)) {
    return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  }
  if (!act({ code, id: p, token: k }, a as SnowAction[])) return NextResponse.json({ error: "Энэ тоглолт дууссан байна" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
