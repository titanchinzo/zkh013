import { createHash } from "node:crypto";
import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import ContactMessage from "@/lib/models/ContactMessage";
import { CONTACT_LIMITS, contactPhone } from "@/lib/contact";
import { notifyContactMessage } from "@/lib/message-notify";
import { PRIVACY_VERSION, consentError } from "@/lib/privacy";

// Спам, хэт олон/урт зурвасаар өгөгдлийн санг дүүргэхээс сэргийлэх хязгаар (сүүлийн 1 цагт)
const PER_IP_PER_HOUR = 5;
const TOTAL_PER_HOUR = 200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = keyof typeof CONTACT_LIMITS;
const FIELDS = Object.keys(CONTACT_LIMITS) as Field[];

/** Илгээгчийн IP-ийн hash (IP-г өөрийг нь хадгалахгүй). Vercel x-forwarded-for-ийг өөрөө тавьдаг. */
function senderHash(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const data = {} as Record<Field, string>;
  for (const field of FIELDS) {
    const value = body?.[field];
    data[field] = typeof value === "string" ? value.trim() : "";
  }

  // Утас заавал биш
  if (FIELDS.some((field) => field !== "phone" && !data[field])) {
    return NextResponse.json({ error: "Бүх талбарыг бөглөнө үү" }, { status: 400 });
  }
  if (FIELDS.some((field) => data[field].length > CONTACT_LIMITS[field])) {
    return NextResponse.json({ error: "Зурвас хэт урт байна" }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(data.email)) {
    return NextResponse.json({ error: "И-мэйл хаяг буруу байна" }, { status: 400 });
  }
  const phone = contactPhone(data.phone);
  if (phone === null) return NextResponse.json({ error: "Утасны дугаар буруу байна" }, { status: 400 });
  data.phone = phone;
  // Хүнд харагдахгүй "website" талбарыг зөвхөн бот бөглөнө — амжилттай мэт хариулаад хадгалахгүй
  if (body?.website) return NextResponse.json({ ok: true });
  const refused = consentError(body?.consent);
  if (refused) return NextResponse.json({ error: refused }, { status: 400 });

  await connectToDatabase();
  const sender = senderHash(req);
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [fromSender, total] = await Promise.all([
    ContactMessage.countDocuments({ sender, createdAt: { $gte: since } }),
    ContactMessage.countDocuments({ createdAt: { $gte: since } }),
  ]);
  if (fromSender >= PER_IP_PER_HOUR || total >= TOTAL_PER_HOUR) {
    return NextResponse.json({ error: "Хэт олон зурвас илгээлээ. Түр хүлээгээд дахин оролдоно уу." }, { status: 429 });
  }

  await ContactMessage.create({ ...data, sender, consent: PRIVACY_VERSION });
  // Админ, хүний нөөц, нийтлэгчийн утсанд — илгээсэн хүнийг хүлээлгэхгүй
  after(() => notifyContactMessage(data, total));
  return NextResponse.json({ ok: true });
}
