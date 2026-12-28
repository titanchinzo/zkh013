import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusRoute from "@/lib/models/BusRoute";
import { getActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { toRouteView } from "@/lib/bus";
import { routeFields } from "@/lib/bus-route-fields";
import { ROUTE_LIMITS } from "@/lib/bus-route-shared";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };

/** Хүний нөөц, админ: бүх чиглэл (унтраасан ч) */
export async function GET() {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  await connectToDatabase();
  const routes = await BusRoute.find().sort({ createdAt: 1 }).lean<Parameters<typeof toRouteView>[0][]>();
  return NextResponse.json({ routes: routes.map((r) => ({ ...toRouteView(r, null), active: r.active !== false })) });
}

/** Шинэ чиглэл. body: { name, code?, color?, note?, stops, path?, times?, returnTimes?, bus? } → { id } */
export async function POST(req: NextRequest) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const fields = routeFields(await req.json().catch(() => null), true);
  if ("error" in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
  await connectToDatabase();
  if ((await BusRoute.countDocuments()) >= ROUTE_LIMITS.routes) return NextResponse.json({ error: "Хэт олон чиглэл" }, { status: 400 });
  if (fields.bus && !(await Bus.exists({ _id: fields.bus }))) return NextResponse.json({ error: "Автобус олдсонгүй" }, { status: 400 });
  const route = await BusRoute.create({ ...fields, createdBy: actor.userId });
  await logActivity(actor, "bus.route-create", route.name, `${route.stops.length} буудал`);
  return NextResponse.json({ id: String(route._id) });
}
