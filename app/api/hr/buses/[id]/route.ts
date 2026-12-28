import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusPoint from "@/lib/models/BusPoint";
import BusRoute from "@/lib/models/BusRoute";
import { getActor } from "@/lib/actor";
import { changedFields, logActivity } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { newBusToken } from "@/lib/bus";
import { busFields } from "@/lib/bus-fields";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
const NOT_FOUND = { error: "Автобус олдсонгүй" };

type BusDoc = { name: string; plate?: string; note?: string; active?: boolean };
// Үйлдлийн бүртгэлд: засварласан талбарууд
const FIELDS = { name: "нэр", plate: "улсын дугаар", note: "тайлбар" };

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
    const bus = await Bus.findByIdAndUpdate(id, { $set: { tokenHash } }).select("name plate").lean<BusDoc>();
    if (!bus) return NextResponse.json(NOT_FOUND, { status: 404 });
    await logActivity(actor, "bus.key", bus.name, bus.plate);
    return NextResponse.json({ token });
  }
  const fields = busFields(body, false);
  if ("error" in fields) return NextResponse.json({ error: fields.error }, { status: 400 });
  const before = await Bus.findByIdAndUpdate(id, { $set: fields }).select("name plate note active").lean<BusDoc>();
  if (!before) return NextResponse.json(NOT_FOUND, { status: 404 });
  const bus = { ...before, ...fields };
  const edited = changedFields(before, bus, FIELDS);
  const on = bus.active !== false;
  const switched = on !== (before.active !== false) && (on ? "Асаасан" : "Унтраасан");
  if (edited || switched) await logActivity(actor, "bus.edit", bus.name, edited, switched);
  return NextResponse.json({ ok: true });
}

/** Автобусыг явсан замын хамт устгана — чиглэлүүд нь «автобус оноогоогүй» болно */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  await connectToDatabase();
  const bus = await Bus.findByIdAndDelete(id).select("name plate").lean<BusDoc>();
  if (!bus) return NextResponse.json(NOT_FOUND, { status: 404 });
  await logActivity(actor, "bus.delete", bus.name, bus.plate);
  await Promise.all([BusPoint.deleteMany({ bus: id }), BusRoute.updateMany({ bus: id }, { $set: { bus: null } })]);
  return NextResponse.json({ ok: true });
}
