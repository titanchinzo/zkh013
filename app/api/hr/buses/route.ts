import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import { getActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { newBusToken, toPosition } from "@/lib/bus";
import { busFields } from "@/lib/bus-fields";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };

type BusDoc = {
  _id: unknown;
  name: string;
  plate?: string;
  note?: string;
  active?: boolean;
  last?: { lat?: number; lon?: number; speed?: number; course?: number; at?: Date };
  receivedAt?: Date;
};

/** Хүний нөөц, админ: бүх автобус (унтраасан ч), төхөөрөмж хамгийн сүүлд хэзээ холбогдсон */
export async function GET() {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  await connectToDatabase();
  const buses = await Bus.find().sort({ createdAt: 1 }).select("name plate note active last receivedAt").lean<BusDoc[]>();
  return NextResponse.json({
    buses: buses.map((b) => ({
      id: String(b._id),
      name: b.name,
      plate: b.plate ?? "",
      note: b.note ?? "",
      active: b.active !== false,
      last: toPosition(b.last),
      receivedAt: b.receivedAt ?? null,
    })),
  });
}

/** Шинэ автобус. body: { name, plate?, note? } → { id, token } — түлхүүрийг зөвхөн энэ удаа буцаана */
export async function POST(req: NextRequest) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const fields = busFields(await req.json().catch(() => null), true);
  if ("error" in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
  await connectToDatabase();
  if ((await Bus.countDocuments()) >= 20) return NextResponse.json({ error: "Хэт олон автобус" }, { status: 400 });
  const { token, tokenHash } = newBusToken();
  const bus = await Bus.create({ ...fields, tokenHash, createdBy: actor.userId });
  await logActivity(actor, "bus.create", bus.name, bus.plate);
  return NextResponse.json({ id: String(bus._id), token });
}
