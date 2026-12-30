import { NextRequest, NextResponse } from "next/server";
import { hasConsent, recordConsent } from "@/lib/consent";
import { getApprovedDevice } from "@/lib/device";
import { consentError } from "@/lib/privacy";

/** Аппад бүртгэлтэй хүн нууцлалын бодлогыг «Нүүр»-ээс зөвшөөрнө. body: { consent } — уншсан бодлогын хувилбар */
export async function POST(req: NextRequest) {
  const device = await getApprovedDevice();
  if (!device) return NextResponse.json({ error: "Энэ утсыг хүний нөөц зөвшөөрөөгүй байна" }, { status: 403 });
  const problem = consentError((await req.json().catch(() => null))?.consent);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  // Утас, компьютероосоо хоёр удаа дарсан ч эхнийх нь л бүртгэгдэнэ
  if (!(await hasConsent(device.userId))) await recordConsent(device.userId, "home");
  return NextResponse.json({ ok: true });
}
