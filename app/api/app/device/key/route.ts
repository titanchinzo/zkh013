import { NextRequest, NextResponse } from "next/server";
import Device from "@/lib/models/Device";
import { getChatUser } from "@/lib/chat";
import { keyIdOf, rekeyDevice, validPublicKey } from "@/lib/chat-keys";

/**
 * Энэ төхөөрөмжийн чатын шифрлэлтийн нийтийн түлхүүрийг бүртгэнэ. body: { publicKey } — RSA-OAEP 3072, SPKI base64
 * (lib/chat-crypto.ts). Нууц түлхүүр төхөөрөмжөөс гардаггүй. Түлхүүр солигдвол (утаснаас аппын өгөгдөл арилсан г.м)
 * хуучин түлхүүрт боосон, хараахан аваагүй зурвасуудыг бусад төхөөрөмж шинэ түлхүүрт дахин боож өгнө.
 */
export async function PUT(req: NextRequest) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const publicKey = body?.publicKey;
  if (!validPublicKey(publicKey)) return NextResponse.json({ error: "Түлхүүр буруу байна" }, { status: 400 });

  const keyId = keyIdOf(publicKey);
  const previous = await Device.findOneAndUpdate(
    { _id: auth.device, status: "approved" },
    { $set: { publicKey, keyId, keyAt: new Date() } }
  )
    .select("keyId")
    .lean<{ keyId?: string }>();
  if (!previous) return NextResponse.json({ error: "Энэ төхөөрөмжийг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  const rekeyed = Boolean(previous.keyId && previous.keyId !== keyId);
  if (rekeyed) await rekeyDevice(auth.device);
  return NextResponse.json({ keyId, rekeyed });
}
