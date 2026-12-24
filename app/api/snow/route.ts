import { NextRequest, NextResponse } from "next/server";
import { peekApprovedDevice } from "@/lib/device";
import Personnel from "@/lib/models/Personnel";
import { CLOSED, snowOpen } from "@/lib/snow/open";
import { allowJoin, crowd, join, type Member } from "@/lib/snow/rooms";
import { FACES, isCode } from "@/lib/snow/shared";

// «Цасны тулаан» (lib/snow/rooms.ts): өрөө нээх, орох. Сайтын зочин ч, аппын хэрэглэгч ч нэвтрэлгүй тоглоно.

export const dynamic = "force-dynamic";

/** Цэсэнд: хэдэн хүн тоглож байна */
export async function GET() {
  return NextResponse.json({ open: await snowOpen(), ...crowd() });
}

/** Аппаа тайлсан (зөвшөөрөгдсөн утас, компьютер) алба хаагч бол нэр нь; үгүй бол зочин */
async function memberOfDevice(): Promise<Member | null> {
  const device = await peekApprovedDevice().catch(() => null);
  if (!device) return null;
  const person = await Personnel.findOne({ userId: device.userId, active: true }).select("name").lean<{ name: string }>();
  return person ? { userId: device.userId as string, name: person.name } : null;
}

/** body: { kind: "quick" | "new" | "join", code?, face } → { code, id, token } — id, token нь энэ өрөөн дэх суудал */
export async function POST(req: NextRequest) {
  if (!(await snowOpen())) return NextResponse.json({ error: CLOSED }, { status: 403 });
  if (!allowJoin(req.headers.get("x-real-ip") ?? "local")) {
    return NextResponse.json({ error: "Хэт олон удаа оролдлоо. Нэг минутын дараа дахин оролдоно уу." }, { status: 429 });
  }
  const { kind, code, face } = (await req.json().catch(() => null)) ?? {};
  const to = kind === "quick" || kind === "new" ? kind : kind === "join" && isCode(code) ? { code } : null;
  if (!to) return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  const seat = join(to, Number.isInteger(face) && face >= 0 && face < FACES.length ? face : 0, await memberOfDevice());
  return "error" in seat ? NextResponse.json({ error: seat.error }, { status: seat.status }) : NextResponse.json(seat);
}
