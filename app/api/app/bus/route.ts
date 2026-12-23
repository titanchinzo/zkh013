import { NextResponse } from "next/server";
import { getApprovedDevice } from "@/lib/device";
import { listBusesForApp, listRoutesForApp } from "@/lib/bus";
import { listWatches } from "@/lib/bus-watch";

// Утсан дээрх аппын «Автобус»: автобусны одоогийн байршил, сүүлийн 30 минутын зам, чиглэлүүд (буудал, хуваарь) —
// зөвхөн зөвшөөрөгдсөн төхөөрөмжид. watches — миний сонгосон буудлууд («Автобус ойртлоо»), pushEnabled — энэ утсанд
// мэдэгдэл асаалттай эсэх
export async function GET() {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json({ error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  const buses = await listBusesForApp();
  const routes = await listRoutesForApp(buses);
  return NextResponse.json({
    buses,
    routes,
    watches: await listWatches(device.userId, routes),
    pushEnabled: Boolean(device.push?.endpoint),
    now: new Date().toISOString(),
  });
}
