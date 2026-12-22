import { NextResponse } from "next/server";
import { getApprovedDevice } from "@/lib/device";
import { listBusesForApp } from "@/lib/bus";

// Утсан дээрх апп: ангийн автобусны одоогийн байршил, сүүлийн 30 минутын зам — зөвхөн зөвшөөрөгдсөн төхөөрөмжид
export async function GET() {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json({ error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  return NextResponse.json({ buses: await listBusesForApp(), now: new Date().toISOString() });
}
