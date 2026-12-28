import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Bus from "@/lib/models/Bus";
import BusRoute from "@/lib/models/BusRoute";
import BusWatch from "@/lib/models/BusWatch";
import { getActor } from "@/lib/actor";
import { changedFields, logActivity } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { routeFields, type RouteFields } from "@/lib/bus-route-fields";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
const NOT_FOUND = { error: "Чиглэл олдсонгүй" };

type RouteDoc = Omit<RouteFields, "name"> & { name: string };
// Үйлдлийн бүртгэлд: засварласан талбарууд
const FIELDS = {
  code: "дугаар",
  name: "нэр",
  color: "өнгө",
  note: "тайлбар",
  stops: "буудал",
  path: "зам",
  times: "явах цаг",
  returnTimes: "буцах цаг",
  bus: "автобус",
};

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
  const before = await BusRoute.findByIdAndUpdate(id, { $set: fields }).lean<RouteDoc>();
  if (!before) return NextResponse.json(NOT_FOUND, { status: 404 });
  const route = { ...before, ...fields };
  const edited = changedFields(before, route, FIELDS);
  const on = route.active !== false;
  const switched = on !== (before.active !== false) && (on ? "Асаасан" : "Унтраасан");
  if (edited || switched) await logActivity(actor, "bus.route-edit", route.name ?? before.name, edited, switched);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json(NOT_FOUND, { status: 404 });
  await connectToDatabase();
  const route = await BusRoute.findByIdAndDelete(id).select("name").lean<{ name: string }>();
  if (!route) return NextResponse.json(NOT_FOUND, { status: 404 });
  await logActivity(actor, "bus.route-delete", route.name);
  // Энэ чиглэлийн «Миний буудал» сонголтууд
  await BusWatch.deleteMany({ route: id });
  return NextResponse.json({ ok: true });
}
