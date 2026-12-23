import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusRoute from "@/lib/models/BusRoute";
import BusWatch from "@/lib/models/BusWatch";
import { getActor } from "@/lib/actor";
import { isHrRole } from "@/lib/roles";
import { routeFields } from "@/lib/bus-route-fields";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
const NOT_FOUND = { error: "Чиглэл олдсонгүй" };

/** Засах: body-д ирсэн талбарууд л өөрчлөгдөнө (жишээ нь { active: false }) */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  const fields = routeFields(await req.json().catch(() => null), false);
  if ("error" in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
  await connectToDatabase();
  if (fields.bus && !(await Bus.exists({ _id: fields.bus }))) return NextResponse.json({ error: "Автобус олдсонгүй" }, { status: 400 });
  const { matchedCount } = await BusRoute.updateOne({ _id: id }, { $set: fields });
  return matchedCount ? NextResponse.json({ ok: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  await connectToDatabase();
  const { deletedCount } = await BusRoute.deleteOne({ _id: id });
  // Энэ чиглэлийн «Миний буудал» сонголтууд
  if (deletedCount) await BusWatch.deleteMany({ route: id });
  return deletedCount ? NextResponse.json({ ok: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}
