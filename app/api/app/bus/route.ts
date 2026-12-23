import { NextResponse } from "next/server";
import { getApprovedDevice } from "@/lib/device";
import { listBusesForApp, listRoutesForApp } from "@/lib/bus";

// Утсан дээрх аппын «Автобус»: автобусны одоогийн байршил, сүүлийн 30 минутын зам, чиглэлүүд (буудал, хуваарь) —
// зөвхөн зөвшөөрөгдсөн төхөөрөмжид
export async function GET() {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json({ error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  const buses = await listBusesForApp();
  return NextResponse.json({ buses, routes: await listRoutesForApp(buses), now: new Date().toISOString() });
}
