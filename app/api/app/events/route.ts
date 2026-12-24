import { NextRequest, NextResponse } from "next/server";
import { getCurrentDevice } from "@/lib/device";
import Device from "@/lib/models/Device";
import { addDesktopClient } from "@/lib/desktop-events";
import { onShutdown } from "@/lib/shutdown";

// Компьютерийн апп (desktop/) серверээс мэдэгдэл авах урсгал (Server-Sent Events). Electron-д Web Push байхгүй тул
// апп энэ холболтыг байнга нээлттэй барьж, утсанд очих мэдэгдлийн адилыг "push" event-ээр авна (lib/push.ts). Апп
// түгжээтэй үед ч ирнэ (Web Push шиг) — зөвхөн хүний нөөц зөвшөөрсөн төхөөрөмж.

// Cloudflare (100 с), nginx (proxy_read_timeout 120 с) чимээгүй холболтыг тасалдаг — ийм давтамжтай «амьд» тэмдэг
const HEARTBEAT_MS = 25_000;
// Холболтын үед төхөөрөмж хүчингүй болсон эсэхийг ийм давтамжтай шалгана (хүчингүй болгоход шууд ч тасарна)
const RECHECK_MS = 5 * 60_000;

export async function GET(req: NextRequest) {
  const current = await getCurrentDevice();
  if (current?.device.status !== "approved") {
    return NextResponse.json({ error: "Энэ төхөөрөмжийг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  }
  const deviceId = String(current.device._id);
  const userId: string = current.device.userId;
  const encoder = new TextEncoder();

  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let open = true;
      const write = (chunk: string) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const remove = addDesktopClient({
        deviceId,
        userId,
        send: (event, data) => write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        close: () => {
          write("event: revoked\ndata: {}\n\n");
          cleanup();
        },
      });
      let lastCheck = Date.now();
      const heartbeat = setInterval(async () => {
        write(": ping\n\n");
        if (Date.now() - lastCheck < RECHECK_MS) return;
        lastCheck = Date.now();
        const still = await Device.exists({ _id: deviceId, status: "approved" }).catch(() => true);
        if (!still) {
          write("event: revoked\ndata: {}\n\n");
          cleanup();
        }
      }, HEARTBEAT_MS);
      // Апп хаагдсан урсгалыг мэдээд өөрөө дахин холбогдоно («revoked» илгээхгүй)
      const forget = onShutdown(() => cleanup());
      cleanup = () => {
        if (!open) return;
        open = false;
        clearInterval(heartbeat);
        remove();
        forget();
        try {
          controller.close();
        } catch {}
      };
      req.signal.addEventListener("abort", cleanup);
      // Апп холбогдсоноо мэднэ; retry — тасарвал хөтөч/апп хэдэн мс-ийн дараа дахин холбогдох
      write(`retry: 5000\nevent: ready\ndata: ${JSON.stringify({ device: deviceId })}\n\n`);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      // nginx хариуг буферлэхгүй — мэдэгдэл шууд очно
      "X-Accel-Buffering": "no",
    },
  });
}
