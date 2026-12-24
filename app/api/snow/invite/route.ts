import { NextRequest, NextResponse } from "next/server";
import { approvedLastSeen, getChatUser, isOnline, isUserId } from "@/lib/chat";
import { contactRules, permittedWith } from "@/lib/chat-access";
import Personnel from "@/lib/models/Personnel";
import { pushToDevices } from "@/lib/push";
import { CLOSED, snowOpen } from "@/lib/snow/open";
import { memberOf } from "@/lib/snow/rooms";
import { isCode, type Seat } from "@/lib/snow/shared";

// «Цасны тулаан»: аппаас хамт олноо тоглоомд урих. Чатын жагсаалтад харагддаг хүмүүсээ л урина (удирдлагыг чатлах эрхгүй бол
// үгүй); мэдэгдэл нь энгийн, 5 минутын дараа хүчингүй. Шөнө зөвхөн апп дээрээ байгаа хүнийг урина — хэнийг ч сэрээхгүй.

export const dynamic = "force-dynamic";

const AGAIN_MS = 60_000;
const WINDOW_MS = 10 * 60_000;
const PER_WINDOW = 10;
const TTL_S = 300;

type Sent = { to: string; at: number };
const sent = ((globalThis as { __zkhSnowInvites?: Map<string, Sent[]> }).__zkhSnowInvites ??= new Map<string, Sent[]>());

/** Улаанбаатарын 22:00 – 08:00 */
const isNight = (now: number) => {
  const hour = new Date(now + 8 * 3_600_000).getUTCHours();
  return hour >= 22 || hour < 8;
};

type Colleague = { userId: string; rank: string; name: string; position: string; group?: string; photo?: string; hidePhone?: boolean };

async function colleagues(me: string, person: Parameters<typeof contactRules>[0]) {
  const now = Date.now();
  const seen = await approvedLastSeen();
  const ids = [...seen.keys()].filter((id) => id !== me && (!isNight(now) || isOnline(seen.get(id), now)));
  const [people, rules] = await Promise.all([
    Personnel.find({ userId: { $in: ids }, active: true }).select("userId rank name position group photo hidePhone").lean<Colleague[]>(),
    contactRules(person),
  ]);
  const closed = people.filter((p) => rules.closed(p)).map((p) => p.userId);
  const permitted = await permittedWith(me, closed);
  const shut = new Set(closed.filter((id) => !permitted.has(id)));
  return people
    .filter((p) => !shut.has(p.userId))
    .map(({ userId, rank, name, position, group, photo }) => ({ userId, rank, name, position: position || group || "", photo: photo ?? "", online: isOnline(seen.get(userId), now) }))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, "mn"));
}

/** Урьж болох хүмүүс — апп дээрээ байгаа нь эхэнд */
export async function GET() {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  return NextResponse.json({ people: await colleagues(auth.me, auth.person) });
}

/** body: { seat: { code, id, token }, to: userId } — өөрийн сууж буй өрөөнд урина */
export async function POST(req: NextRequest) {
  if (!(await snowOpen())) return NextResponse.json({ error: CLOSED }, { status: 403 });
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, person } = auth;
  const { seat, to } = ((await req.json().catch(() => null)) ?? {}) as { seat?: Seat; to?: unknown };
  if (!seat || !isCode(seat.code) || !isUserId(to)) return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });
  if (memberOf(seat)?.userId !== me) return NextResponse.json({ error: "Энэ тоглолт дууссан байна" }, { status: 404 });

  const now = Date.now();
  const recent = (sent.get(me) ?? []).filter((s) => now - s.at < WINDOW_MS);
  if (recent.length >= PER_WINDOW) return NextResponse.json({ error: "Олон хүн урьчихлаа. Хэдэн минутын дараа дахин оролдоно уу." }, { status: 429 });
  if (recent.some((s) => s.to === to && now - s.at < AGAIN_MS)) return NextResponse.json({ error: "Дөнгөж сая урьсан байна" }, { status: 429 });
  if (!(await colleagues(me, person)).some((p) => p.userId === to)) return NextResponse.json({ error: "Энэ хүнийг одоо урих боломжгүй" }, { status: 409 });
  sent.set(me, [...recent, { to, at: now }]);

  await pushToDevices(
    {
      title: "❄️ Цасны тулаан",
      body: `${[person.rank, person.name].filter(Boolean).join(" ")} таныг цасаар тоглохыг урьж байна`,
      url: `/app?snow=${seat.code}`,
      tag: `snow-${seat.code}`,
      level: "green",
    },
    [to],
    undefined,
    { ttl: TTL_S }
  );
  return NextResponse.json({ ok: true });
}
