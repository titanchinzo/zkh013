import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import ChatDeletion from "@/lib/models/ChatDeletion";
import { getChatUser } from "@/lib/chat";
import { settleDeletions } from "@/lib/chat-delivery";

/**
 * Илгээгчийн устгасан зурвасуудыг энэ төхөөрөмж өөрийн түүхээс арилгасныг баталгаажуулна. body: { ids: string[] }.
 * Тэр хүний бүх төхөөрөмж арилгамагц тэмдэглэл устна.
 */
export async function POST(req: NextRequest) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids) ? body.ids.filter((id: unknown) => typeof id === "string" && isValidObjectId(id)).slice(0, 500) : [];
  if (ids.length) {
    await ChatDeletion.updateMany(
      { recipient: auth.me, messageId: { $in: ids }, doneBy: { $ne: auth.device } },
      { $addToSet: { doneBy: auth.device } }
    );
    await settleDeletions(auth.me);
  }
  return NextResponse.json({ ok: true });
}
