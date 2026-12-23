import { NextResponse } from "next/server";
import { getFestiveSettings } from "@/lib/festive-settings";

export const dynamic = "force-dynamic";

// Баярын дуу, харуулахгүй баярууд — нээлттэй үлдсэн апп, таб буцаж ороход шинэчилнэ (lib/use-festive.tsx)
export async function GET() {
  return NextResponse.json(await getFestiveSettings());
}
