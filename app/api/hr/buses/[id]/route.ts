import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusPoint from "@/lib/models/BusPoint";
import BusRoute from "@/lib/models/BusRoute";
import { getActor } from "@/lib/actor";
import { isHrRole } from "@/lib/roles";
import { newBusToken } from "@/lib/bus";
import { busFields } from "@/lib/bus-fields";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
const NOT_FOUND = { error: "Автобус олдсонгүй" };

/**
 * Засах: body: { name?, plate?, note?, active? }
 * Шинэ түлхүүр: body: { newToken: true } → { token } — хуучин түлхүүрээр илгээсэн байршлыг хүлээж авахаа болино
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  const body = await req.json().catch(() => null);
  await connectToDatabase();

  if (body?.newToken === true) {
    const { token, tokenHash } = newBusToken();
    const { matchedCount } = await Bus.updateOne({ _id: id }, { $set: { tokenHash } });
    return matchedCount ? NextResponse.json({ token }) : NextResponse.json(NOT_FOUND, { status: 404 });
  }
  const fields = busFields(body, false);
  if ("error" in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
  const { matchedCount } = await Bus.updateOne({ _id: id }, { $set: fields });
  return matchedCount ? NextResponse.json({ ok: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}

/** Автобусыг явсан замын хамт устгана — чиглэлүүд нь «автобус оноогоогүй» болно */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  await connectToDatabase();
  const { deletedCount } = await Bus.deleteOne({ _id: id });
  if (!deletedCount) return NextResponse.json(NOT_FOUND, { status: 404 });
  await Promise.all([BusPoint.deleteMany({ bus: id }), BusRoute.updateMany({ bus: id }, { $set: { bus: null } })]);
  return NextResponse.json({ ok: true });
}
