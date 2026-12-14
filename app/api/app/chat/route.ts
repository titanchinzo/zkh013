import { NextRequest, NextResponse } from "next/server";
import ChatDeletion from "@/lib/models/ChatDeletion";
import ChatMessage from "@/lib/models/ChatMessage";
import Personnel from "@/lib/models/Personnel";
import { approvedLastSeen, getChatUser, isOnline } from "@/lib/chat";
import { contactRules, permittedWith } from "@/lib/chat-access";
import { groupOf, loadGroup, memberLabel } from "@/lib/chat-group";
import { previewText } from "@/lib/chat-shared";
import { previewFor, SEALED_PREVIEW, type Sealed, type Wraps } from "@/lib/chat-keys";
import { compareLeaders, leaderTier } from "@/lib/hr";
import { groupOrder } from "@/lib/personnel-groups";

type PersonDoc = {
  userId: string;
  rank: string;
  name: string;
  position: string;
  group?: string;
  photo?: string;
  active: boolean;
  hidePhone?: boolean;
};
type PendingDoc = {
  _id: string;
  count: number;
  text: string;
  file?: { name: string } | null;
  ephemeral?: boolean;
  at: Date;
  mine: boolean;
  enc?: Sealed | null;
  k?: string | null;
};
type GroupPendingDoc = {
  sender: string;
  text: string;
  file?: { name: string; type?: string } | null;
  createdAt: Date;
  enc?: Sealed | null;
  keys?: Wraps | null;
};

/** Жагсаалтад харагдах товч: шифрлэгдсэн бол утас өөрөө тайлна (secret), нууц зурвасынх — тайлахгүй */
type PreviewDoc = {
  text?: string;
  file?: { name: string; type?: string } | null;
  ephemeral?: boolean;
  enc?: Sealed | null;
  keys?: Wraps | null;
};
function pendingPreview(doc: PreviewDoc, device: string, pre = "") {
  if (!doc.enc || doc.ephemeral) return { text: `${pre}${previewText(doc)}`.slice(0, 200) };
  const secret = previewFor(doc, device, pre || undefined);
  return { text: `${pre}${SEALED_PREVIEW}`, ...(secret ? { secret } : {}) };
}

/**
 * Утсан дээрх чатын жагсаалт: апп ашиглаж буй алба хаагчид (идэвхтэй эсэх, сүүлд хэзээ идэвхтэй байсан), тэднээс
 * ирсэн уншаагүй зурвас (тоо, сүүлийнх нь). Өмнөх чатын түүх серверт байхгүй — утас өөрөө хадгалдаг.
 * ?summary=1 — зөвхөн уншаагүй нийт тоо (нүүр хуудсанд). removed — илгээгч нь «хоёулангаас устгасан» зурвасууд
 * (утас түүхээсээ арилгаад /api/app/chat/removed-д мэдэгдэнэ). group — миний бүлгийн чат (гишүүдийн тоо, уншаагүй
 * зурвас); бүлэггүй бол null. lead — удирдах албан тушаалтан (албан тушаал нь «…захирагч», «…дарга», «…орлогч»)
 * бол жагсаалтын хамгийн дээр гарах дараалал (0 — ангийн бүтцээр хамгийн эхэнд), бусдад байхгүй.
 * Удирдлага («Дугаар нууц» — захирагч, орлогч нар г.м) түрүүлж бичих эрхгүй хүний жагсаалтад гарахгүй: өмнө
 * бичилцээгүй бол (lib/chat-access.ts). Удирдлага бичихэд тэр хүнтэй бүртгэгдэж жагсаалтад гарна.
 */
export async function GET(req: NextRequest) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person } = auth;

  // Энэ төхөөрөмж хараахан аваагүй зурвасууд — хүн бүрээр: надад ирсэн, мөн миний өөр төхөөрөмжөөс илгээсэн (нууцаас
  // бусад). count — уншаагүй (миний аль ч төхөөрөмж аваагүй) нь; сүүлийн зурвас нь жагсаалтад харагдана.
  const pending = await ChatMessage.aggregate<PendingDoc>([
    {
      $match: {
        gotBy: { $ne: device },
        $or: [{ recipient: me }, { sender: me, recipient: { $type: "string" }, ephemeral: { $ne: true } }],
      },
    },
    { $sort: { _id: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ["$sender", me] }, "$recipient", "$sender"] },
        count: {
          $sum: { $cond: [{ $and: [{ $eq: ["$recipient", me] }, { $eq: [{ $ifNull: ["$readAt", null] }, null] }] }, 1, 0] },
        },
        text: { $first: "$text" },
        file: { $first: "$file" },
        ephemeral: { $first: "$ephemeral" },
        enc: { $first: "$enc" },
        k: { $first: `$keys.${device}` },
        at: { $first: "$createdAt" },
        mine: { $first: { $eq: ["$sender", me] } },
      },
    },
  ]);
  // Миний бүлгийн чат: гишүүд, бусдын илгээсэн миний уншаагүй зурвасууд
  const myGroup = await groupOf(person.group);
  const group = myGroup ? await loadGroup(myGroup.id, me) : null;
  const groupPending = group
    ? await ChatMessage.find({ group: group.id, readBy: { $ne: me } })
        .sort({ _id: -1 })
        .select({ sender: 1, text: 1, file: 1, createdAt: 1, enc: 1, [`keys.${device}`]: 1 })
        .lean<GroupPendingDoc[]>()
    : [];
  const unreadTotal = pending.reduce((sum, p) => sum + p.count, 0) + groupPending.length;
  if (req.nextUrl.searchParams.get("summary") === "1") return NextResponse.json({ unreadTotal });

  // Хүний нөөц зөвшөөрсөн утастай хүмүүс + надад уншаагүй зурвас үлдээсэн хүмүүс (халагдсан ч уншиж болно)
  const seen = await approvedLastSeen();
  const pendingOf = new Map(pending.map((p) => [p._id, p]));
  const ids = [...new Set([...seen.keys(), ...pendingOf.keys()])].filter((id) => id !== me);
  const people = await Personnel.find({ userId: { $in: ids } })
    .select("userId rank name position group photo active hidePhone")
    .lean<PersonDoc[]>();
  const personOf = new Map(people.map((p) => [p.userId, p]));

  // Надад хаалттай удирдлага — өмнө бичилцээгүй бол жагсаалтад гаргахгүй (тэр надад бичсэн бол хариулна)
  const rules = await contactRules(person);
  const closedIds = people.filter((p) => p.active && rules.closed(p)).map((p) => p.userId);
  const permitted = await permittedWith(me, closedIds);
  const shut = new Set(closedIds.filter((id) => !permitted.has(id)));

  // Удирдлага (идэвхтэй, утас нь зөвшөөрөгдсөн) — ангийн бүтцээр эрэмбэлж, жагсаалтын дээд талд
  const leaders = people.filter((p) => p.active && seen.has(p.userId) && leaderTier(p.position) !== null);
  if (leaders.length) leaders.sort(compareLeaders(await groupOrder()));
  const leadOf = new Map(leaders.map((p, i) => [p.userId, i]));

  const now = Date.now();
  const rows = ids.flatMap((id) => {
    const person = personOf.get(id);
    const waiting = pendingOf.get(id);
    const contact = seen.has(id) && Boolean(person?.active) && !shut.has(id);
    if (!contact && !waiting) return [];
    // Идэвхгүй болгосон (халагдсан) хүний төлөвийг харуулахгүй
    const lastSeenAt = person?.active ? (seen.get(id) ?? null) : null;
    return [
      {
        userId: id,
        rank: person?.rank ?? "",
        name: person?.name ?? "Хасагдсан хэрэглэгч",
        // Албан тушаалгүй бол бүлэг (рот, алба…) — олон хүнтэй жагсаалтад ялгагдана
        position: person?.position || person?.group || "",
        photo: person?.photo ?? "",
        online: !shut.has(id) && isOnline(lastSeenAt, now),
        lastSeenAt: shut.has(id) ? null : lastSeenAt,
        canMessage: Boolean(person?.active) && !shut.has(id),
        ...(leadOf.has(id) ? { lead: leadOf.get(id) } : {}),
        // Нууц зурвасын текстийг жагсаалтад харуулахгүй, файлыг нэрээр нь
        pending: waiting
          ? {
              count: waiting.count,
              ...pendingPreview({ ...waiting, keys: waiting.k ? { [device]: waiting.k } : null }, device),
              at: waiting.at,
              ...(waiting.mine ? { mine: true } : {}),
            }
          : null,
      },
    ];
  });

  // Энэ төхөөрөмж хараахан арилгаагүй устгасан зурвасууд: бусдынх, мөн миний өөр төхөөрөмжөөс устгасан миний (mine)
  const removed = await ChatDeletion.find({ recipient: me, doneBy: { $ne: device } })
    .select("sender messageId group peer")
    .limit(1000)
    .lean<{ sender: string; messageId: string; group?: string; peer?: string }[]>();

  const labelOf = new Map((group?.members ?? []).map((m) => [m.userId, memberLabel(m)]));
  const latest = groupPending[0];
  return NextResponse.json({
    me,
    unreadTotal,
    people: rows,
    group: group
      ? {
          id: group.id,
          name: group.name,
          members: group.members.length,
          pending: latest
            ? {
                count: groupPending.length,
                ...pendingPreview(latest, device, `${labelOf.get(latest.sender) ?? ""}: `),
                at: latest.createdAt,
              }
            : null,
        }
      : null,
    removed: removed.map((r) => ({
      sender: r.sender,
      id: r.messageId,
      ...(r.group ? { group: r.group } : {}),
      ...(r.sender === me ? { mine: true, ...(r.peer ? { peer: r.peer } : {}) } : {}),
    })),
  });
}
