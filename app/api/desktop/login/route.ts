import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

// Тасалбар нь зөвхөн компьютерийн апп руу (127.0.0.1) шууд дамжина — хэрэглэгдээгүй бол удалгүй хүчингүй болно
const TICKET_SECONDS = 120;

/**
 * Компьютерийн аппад нэвтрэх нэг удаагийн тасалбар (Clerk sign-in token). Хөтөч дээр нэвтэрсэн хүн /desktop-login
 * хуудсанд «Апп-д нэвтрэх» дарахад дуудагдана. Хуудас тасалбарыг тэр компьютерийн 127.0.0.1 дээр хүлээж буй апп руу
 * илгээж, апп түүгээр (/sign-in?__clerk_ticket=) нэвтэрнэ. Зөвхөн өөрийнхөө нэрээр, зөвхөн энэ сайтын хуудаснаас.
 */
export async function POST(req: NextRequest) {
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү" }, { status: 401 });
  const ticket = await (await clerkClient()).signInTokens.createSignInToken({ userId, expiresInSeconds: TICKET_SECONDS });
  return NextResponse.json({ ticket: ticket.token }, { headers: { "Cache-Control": "no-store" } });
}
