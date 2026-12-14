import { NextRequest, NextResponse } from "next/server";
import Personnel from "@/lib/models/Personnel";
import { getChatUser, isUserId } from "@/lib/chat";
import { loadGroup } from "@/lib/chat-group";
import { parseChatId } from "@/lib/chat-shared";
import { deviceKeys, publicKeySet } from "@/lib/chat-keys";

/**
 * Чатад зурвас шифрлэхэд: оролцогчдын (хүний чат — тэр хүн ба би, бүлгийн чат — бүх гишүүн) зөвшөөрөгдсөн
 * төхөөрөмжүүдийн нийтийн түлхүүр. ?chat=<userId | g:<бүлгийн id>> → { devices: [{ id, key }], ver }.
 * Нийтийн түлхүүр нууц биш — гэхдээ зөвхөн чатлах боломжтой хүмүүсийнхийг өгнө.
 */
export async function GET(req: NextRequest) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me } = auth;
  const chat = parseChatId(req.nextUrl.searchParams.get("chat") ?? "");
  let people: string[];
  if (chat.group) {
    const group = await loadGroup(chat.id, me);
    if (!group) return NextResponse.json({ error: "Бүлэг олдсонгүй" }, { status: 404 });
    people = group.members.map((m) => m.userId);
  } else {
    if (!isUserId(chat.id) || chat.id === me || !(await Personnel.exists({ userId: chat.id, active: true }))) {
      return NextResponse.json({ error: "Хэрэглэгч олдсонгүй" }, { status: 404 });
    }
    people = [me, chat.id];
  }
  return NextResponse.json(publicKeySet(await deviceKeys(people)), { headers: { "Cache-Control": "no-store" } });
}
