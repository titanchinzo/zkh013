import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import BusRoute from "@/lib/models/BusRoute";
import BusWatch from "@/lib/models/BusWatch";
import { getApprovedDevice } from "@/lib/device";
import { WATCH_DIRS, WATCH_LEADS, type WatchDir } from "@/lib/bus-route-shared";

// «Автобус ойртлоо»: утасны аппаас чиглэл бүрд нэг буудал сонгоно (дахин сонговол солигдоно) — зөвхөн зөвшөөрөгдсөн
// төхөөрөмжөөс. Мэдэгдэл хүний бүх утсанд очно (lib/bus-watch.ts).

const FORBIDDEN = { error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" };
const BAD = { error: "Буруу хүсэлт" };
const NOT_FOUND = { error: "Чиглэл олдсонгүй" };

/** { route, stop: буудлын индекс, lead: 3 | 5 | 10, dir: "both" | "forward" | "reverse" } */
export async function PUT(req: NextRequest) {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json(FORBIDDEN, { status: 403 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const routeId = typeof body?.route === "string" && isValidObjectId(body.route) ? body.route : null;
  if (!body || !routeId) return NextResponse.json(BAD, { status: 400 });
  const lead = (WATCH_LEADS as readonly unknown[]).includes(body.lead) ? (body.lead as number) : null;
  if (lead === null) return NextResponse.json({ error: `Хугацааг ${WATCH_LEADS.join(", ")} минутаас сонгоно уу` }, { status: 400 });
  const dir = body.dir ?? "both";
  if (!WATCH_DIRS.includes(dir as WatchDir)) return NextResponse.json({ error: "Явах зүгийг сонгоно уу" }, { status: 400 });

  await connectToDatabase();
  const route = await BusRoute.findOne({ _id: routeId, active: true }).select("stops").lean<{ stops?: { name: string }[] }>();
  if (!route) return NextResponse.json(NOT_FOUND, { status: 404 });
  const index = typeof body.stop === "number" && Number.isInteger(body.stop) ? body.stop : -1;
  const stop = route.stops?.[index];
  if (!stop) return NextResponse.json({ error: "Буудал олдсонгүй" }, { status: 400 });

  // Тохиргоо өөрчилбөл дахин мэдэгдэхэд бэлэн
  await BusWatch.updateOne(
    { userId: device.userId, route: routeId },
    { $set: { stop: stop.name, index, lead, dir, armed: true } },
    { upsert: true }
  );
  return NextResponse.json({ ok: true });
}

/** ?route=<id> — тэр чиглэлийн мэдэгдлийг болино */
export async function DELETE(req: NextRequest) {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json(FORBIDDEN, { status: 403 });
  const routeId = req.nextUrl.searchParams.get("route");
  if (!routeId || !isValidObjectId(routeId)) return NextResponse.json(BAD, { status: 400 });
  await connectToDatabase();
  await BusWatch.deleteOne({ userId: device.userId, route: routeId });
  return NextResponse.json({ ok: true });
}
