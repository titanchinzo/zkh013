import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import ContactMessage from "@/lib/models/ContactMessage";
import { getActor } from "@/lib/actor";
import { handlesMessages } from "@/lib/roles";

// Сайтын «Холбоо барих» маягтаар ирсэн зурвасууд — админ, хүний нөөц, нийтлэгч уншина: сайтаас эсвэл утсан дээрх
// аппаас (зөвшөөрөгдсөн утас)
export async function GET() {
  if (!handlesMessages((await getActor())?.role ?? null)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  await connectToDatabase();
  // sender — илгээгчийн IP-ийн hash, зөвхөн хязгаарлалтад хэрэгтэй
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(300).select("-sender").lean();
  return NextResponse.json({ messages });
}
