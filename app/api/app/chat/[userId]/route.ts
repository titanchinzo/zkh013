import { NextRequest, NextResponse, after } from "next/server";
import { isValidObjectId } from "mongoose";
import ChatDeletion from "@/lib/models/ChatDeletion";
import ChatFile from "@/lib/models/ChatFile";
import ChatMessage from "@/lib/models/ChatMessage";
import ChatReceipt from "@/lib/models/ChatReceipt";
import Personnel from "@/lib/models/Personnel";
import { pushToDevices } from "@/lib/push";
import { personnelLabel } from "@/lib/hr";
import { previewText, type ChatFileMeta } from "@/lib/chat-shared";
import { allowSend, approvedLastSeen, getChatUser, isOnline, isUserId, isViewing, markViewing } from "@/lib/chat";
import { chatAccess, CLOSED_ERROR, CLOSED_STATUS, rememberPair } from "@/lib/chat-access";
import { fileExpiry, isUploaded } from "@/lib/chat-files";
import { unreadTotal } from "@/lib/chat-group";
import { ephemeralGoneBefore, settleDeletions, settlePair } from "@/lib/chat-delivery";
import {
  messageFields,
  previewFor,
  readableBy,
  SEALED_PREVIEW,
  sealedForClient,
  sealedFromBody,
  type Sealed,
  type Wraps,
} from "@/lib/chat-keys";
import { deletePrivateFile } from "@/lib/storage";

type Params = { params: Promise<{ userId: string }> };
type MessageDoc = {
  _id: unknown;
  sender: string;
  text: string;
  file?: ChatFileMeta;
  ephemeral?: boolean;
  readAt?: Date | null;
  createdAt: Date;
  enc?: Sealed | null;
  keys?: Wraps | null;
};

const NOT_FOUND = { error: "Хэрэглэгч олдсонгүй" };

// Нууц зурвасыг хүлээн авагчийн өөр төхөөрөмж аль хэдийн уншсан бол тэр цагаас (readAt, мс) 2 минут тоолно.
// Шифрлэгдсэн зурвас: текст, файлын мэдээлэл enc дотор (энэ төхөөрөмжид боосон түлхүүртэй), боолт хүлээж буй бол locked.
const toClient = (me: string, device: string) => (m: MessageDoc) => ({
  id: String(m._id),
  text: m.text ?? "",
  mine: m.sender === me,
  at: m.createdAt,
  ...(m.file ? { file: m.file } : {}),
  ...sealedForClient(m, device),
  ...(m.ephemeral ? { ephemeral: true, ...(m.readAt ? { readAt: new Date(m.readAt).getTime() } : {}) } : {}),
});

/** Мэдэгдлийн товч: шифрлэгдсэн бол төхөөрөмж бүр өөрөө тайлна */
const pushText = (m: { text?: string; file?: ChatFileMeta | null; ephemeral?: boolean; enc?: Sealed | null }) => {
  const preview = m.enc && !m.ephemeral ? SEALED_PREVIEW : previewText(m);
  return preview.length > 140 ? `${preview.slice(0, 140)}…` : preview;
};

/** Хоёр хүний хоорондох зурвасууд (хоёр чиглэлд) */
const pairOf = (me: string, other: string) => ({
  $or: [
    { recipient: me, sender: other },
    { recipient: other, sender: me },
  ],
});

/**
 * Тухайн хүнтэй хийх чат: энэ төхөөрөмж хараахан аваагүй зурвасууд — тэр хүнээс ирсэн, мөн миний өөр төхөөрөмжөөс
 * (утас ↔ компьютер) илгээсэн (нууцаас бусад). Чатын түүх серверт үлддэггүй — төхөөрөмж зурвасыг өөртөө хадгалаад
 * ?ack=<сүүлийн id>-аар мэдэгдэнэ; тэр хүртэлх зурвас хамаарах бүх төхөөрөмжид хүрмэгц серверээс устна.
 * unreadFrom — миний илгээснээс нөгөө хүн хараахан уншаагүй хамгийн эртний зурвас (түүнээс өмнөх нь уншигдсан).
 * readUpTo — нөгөө хүн миний зурвасыг хэзээ хүртэл уншсан («Уншаад 2 минутад устах» зурвасыг хоёр утас устгахад).
 * files — бидний хооронд илгээсэн файлуудын төлөв (татаж авсан эсэх).
 * removed — тэр хүний «хоёулангаас устгасан» зурвасууд: утас түүхээсээ арилгаад /api/app/chat/removed-д мэдэгдэнэ.
 * closed — тэр хүн надад хаалттай удирдлага (захирагч, орлогч нар г.м): өмнө бичилцээгүй тул түрүүлж бичихгүй, төлөв
 * нь харагдахгүй (lib/chat-access.ts).
 */
export async function GET(req: NextRequest, { params }: Params) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person: mine } = auth;
  const { userId: other } = await params;
  if (!isUserId(other) || other === me) return NextResponse.json(NOT_FOUND, { status: 404 });
  const pair = pairOf(me, other);

  const ack = req.nextUrl.searchParams.get("ack");
  if (ack && isValidObjectId(ack)) {
    const upTo = { _id: { $lte: ack } };
    // Энэ төхөөрөмжид хараахан боогдоогүй (waiting) шифрлэгдсэн зурвасыг авсанд тооцохгүй — боолт ирмэгц дахин авна
    const got = { gotBy: { $ne: device }, waiting: { $ne: device } };
    await ChatMessage.updateMany({ $and: [pair, upTo, got] }, { $addToSet: { gotBy: device } });
    const read = await ChatMessage.updateMany(
      { recipient: me, sender: other, ...upTo, readAt: null, waiting: { $ne: device } },
      { $set: { readAt: new Date() } }
    );
    if (read.modifiedCount) {
      await ChatReceipt.updateOne({ reader: me, sender: other }, { $set: { upTo: ack, at: new Date() } }, { upsert: true });
    }
    await settlePair(me, other);
  }

  const [person, seen, incoming, myUnread, receipt, files, removed, retracted] = await Promise.all([
    Personnel.findOne({ userId: other })
      .select("rank name position group photo active hidePhone")
      .lean<{ rank: string; name: string; position: string; group?: string; photo?: string; active: boolean; hidePhone?: boolean }>(),
    approvedLastSeen([other]),
    // Миний нууц зурвас өөрийн бусад төхөөрөмжид очихгүй; уншаад 2 минут өнгөрсөн нууц зурвас хаана ч очихгүй
    ChatMessage.find({
      $and: [
        pair,
        { gotBy: { $ne: device } },
        { $nor: [{ ephemeral: true, sender: me }, { ephemeral: true, readAt: { $lt: ephemeralGoneBefore() } }] },
        readableBy(device),
      ],
    })
      .select(messageFields(device))
      .sort({ _id: 1 })
      .limit(200)
      .lean<MessageDoc[]>(),
    ChatMessage.findOne({ recipient: other, sender: me, readAt: null }).sort({ _id: 1 }).select("_id").lean<{ _id: unknown }>(),
    ChatReceipt.findOne({ reader: other, sender: me }).select("upTo at").lean<{ upTo: string; at: Date }>(),
    ChatFile.find({
      $or: [
        { sender: me, recipient: other },
        { sender: other, recipient: me },
      ],
      status: { $ne: "uploading" },
      expiresAt: { $gt: new Date() },
    })
      .select("sender status gotBy downloadedAt")
      .lean<{ _id: unknown; sender: string; status: string; gotBy?: string[]; downloadedAt?: Date | null }[]>(),
    // group: null — бүлгийн чатын устгалыг энд биш (бүлгийн чат өөрөө авна)
    ChatDeletion.find({ recipient: me, sender: other, group: null, doneBy: { $ne: device } })
      .select("messageId")
      .limit(500)
      .lean<{ messageId: string }[]>(),
    // Миний өөр төхөөрөмжөөс «хоёулангаас устгасан» миний зурвасууд — энэ төхөөрөмжөөс ч арилна
    ChatDeletion.find({ recipient: me, sender: me, peer: other, doneBy: { $ne: device } })
      .select("messageId")
      .limit(500)
      .lean<{ messageId: string }[]>(),
  ]);
  if (!person && !incoming.length) return NextResponse.json(NOT_FOUND, { status: 404 });
  markViewing(me, other);
  const closed = person?.active ? (await chatAccess(mine, { userId: other, group: person.group, hidePhone: person.hidePhone })).blocked : false;

  // Идэвхгүй болгосон (халагдсан) хүний, надад хаалттай удирдлагын төлөвийг харуулахгүй
  const lastSeenAt = person?.active && !closed ? (seen.get(other) ?? null) : null;
  return NextResponse.json({
    me,
    person: {
      userId: other,
      rank: person?.rank ?? "",
      name: person?.name ?? "Хасагдсан хэрэглэгч",
      position: person?.position || person?.group || "",
      photo: person?.photo ?? "",
    },
    online: isOnline(lastSeenAt),
    lastSeenAt,
    canMessage: Boolean(person?.active) && !closed,
    ...(closed ? { closed: true } : {}),
    messages: incoming.map(toClient(me, device)),
    unreadFrom: myUnread ? String(myUnread._id) : null,
    readUpTo: receipt ? { id: receipt.upTo, at: receipt.at } : null,
    // Илгээгчид: хүлээн авагч анх татмагц; хүлээн авагчийн төхөөрөмжид: өөрөө татмагц «татаж авсан»
    files: files.map((f) => ({
      id: String(f._id),
      status:
        f.status === "downloaded" || (f.sender === me ? Boolean(f.downloadedAt) : Boolean(f.gotBy?.includes(device)))
          ? "downloaded"
          : "ready",
    })),
    removed: removed.map((r) => r.messageId),
    retracted: retracted.map((r) => r.messageId),
  });
}

/**
 * Миний илгээсэн зурвасыг хоёулангаас устгана. body: { id, fileId? }. Нөгөө хүн хараахан аваагүй бол серверээс
 * шууд устна; утсандаа аль хэдийн авсан бол (эсвэл авч байх агшинд) дараагийн асуулгаар (removed) түүний утаснаас
 * устна. Хавсаргасан файл серверт байвал мөн устна. Уншаагүй зурвасын мэдэгдлийг дуугүй шинэчилнэ.
 */
export async function DELETE(req: NextRequest, { params }: Params) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person: sender } = auth;
  const { userId: other } = await params;
  if (!isUserId(other) || other === me) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" && isValidObjectId(body.id) ? body.id : null;
  if (!id) return NextResponse.json({ error: "Зурвас олдсонгүй" }, { status: 400 });
  if (!allowSend(me)) {
    return NextResponse.json({ error: "Хэт олон удаа устгалаа — түр хүлээгээд дахин оролдоно уу" }, { status: 429 });
  }

  // Хараахан хүргэгдээгүй бол серверээс; хүргэгдсэн бол файлын id-г утас өөрөө мэдэгдэнэ
  const waiting = await ChatMessage.findOneAndDelete({ _id: id, sender: me, recipient: other }).lean<MessageDoc>();
  const fileId = waiting?.file?.id ?? (typeof body?.fileId === "string" && isValidObjectId(body.fileId) ? body.fileId : null);
  if (fileId) {
    const file = await ChatFile.findOneAndDelete({ _id: fileId, sender: me, recipient: other }).select("_id").lean();
    if (file) await deletePrivateFile(String(fileId));
  }
  // Хүлээн авагчийн төхөөрөмжүүд энэ зурвасыг аль хэдийн авсан байж болно — тэд дараа нь өөрсдөө арилгана. Миний
  // бусад төхөөрөмж (утас ↔ компьютер) ч өөрийн хуулбараа арилгана.
  await ChatDeletion.bulkWrite([
    {
      updateOne: {
        filter: { recipient: other, sender: me, messageId: id },
        update: { $setOnInsert: { recipient: other, sender: me, messageId: id } },
        upsert: true,
      },
    },
    {
      updateOne: {
        filter: { recipient: me, sender: me, messageId: id },
        update: { $setOnInsert: { recipient: me, sender: me, messageId: id, peer: other }, $addToSet: { doneBy: device } },
        upsert: true,
      },
    },
  ]);
  await settleDeletions(me);

  // Уншаагүй зурвасын мэдэгдэлд энэ зурвасын текст харагдаж байж болно — дараагийн уншаагүй зурвасаар солино
  if (waiting && !waiting.readAt && !isViewing(other, me)) {
    after(async () => {
      const latest = await ChatMessage.findOne({ recipient: other, sender: me, readAt: null }).sort({ _id: -1 }).lean<MessageDoc>();
      if (latest && String(latest._id) > id) return; // мэдэгдэлд илүү шинэ зурвас харагдаж байна
      await pushToDevices(
        {
          kind: "chat",
          title: personnelLabel(sender),
          body: latest ? pushText(latest) : "Зурвасаа устгасан",
          url: `/app?chat=${me}`,
          tag: `chat-${me}`,
          icon: sender.photo || undefined,
          badge: await unreadTotal(other),
          silent: true,
        },
        [other],
        undefined,
        { secretFor: (d) => (latest && !latest.ephemeral ? previewFor(latest, d) : undefined) }
      );
    });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Зурвас илгээнэ. body: { enc, keys, ver, fileId?, ephemeral? } — enc: шифрлэгдсэн агуулга (текст, файлын нэр,
 * түлхүүр), keys: хоёр хүний түлхүүртэй бүх төхөөрөмжид боосон түлхүүр, ver: /api/app/chat/keys-ийн хувилбар
 * (lib/chat-keys.ts); fileId: /files-аар эхлүүлж бүрэн оруулсан (шифрлэгдсэн) файл; ephemeral: уншсанаас хойш 2
 * минутад хоёр утаснаас устна. Сервер агуулгыг уншиж чадахгүй. Нөгөө хүн тэр чатыг нээж хараагүй бол утсанд нь мэдэгдэл очно.
 * Удирдлагад (захирагч, орлогч нар г.м) өмнө бичилцээгүй бол түрүүлж бичихгүй — 409. Удирдлагатай бичилцвэл хосыг
 * бүртгэнэ: удирдлага түрүүлж бичсэн бол нөгөө нь хариулна (lib/chat-access.ts).
 */
export async function POST(req: NextRequest, { params }: Params) {
  const auth = await getChatUser();
  if ("error" in auth) return auth.error;
  const { me, device, person: sender } = auth;
  const { userId: other } = await params;
  if (!isUserId(other) || other === me) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = await req.json().catch(() => null);
  const fileId = typeof body?.fileId === "string" && isValidObjectId(body.fileId) ? body.fileId : null;
  const ephemeral = body?.ephemeral === true;

  const recipient = await Personnel.findOne({ userId: other, active: true })
    .select("group hidePhone")
    .lean<{ group?: string; hidePhone?: boolean }>();
  if (!recipient) return NextResponse.json({ error: "Энэ хүнд зурвас илгээх боломжгүй" }, { status: 404 });
  const access = await chatAccess(sender, { userId: other, ...recipient });
  if (access.blocked) return NextResponse.json({ error: CLOSED_ERROR }, { status: CLOSED_STATUS });
  const sealed = await sealedFromBody(body, [me, other], [other], device);
  if ("error" in sealed) return sealed.error;
  if (!allowSend(me)) {
    return NextResponse.json({ error: "Хэт олон зурвас илгээлээ — түр хүлээгээд дахин оролдоно уу" }, { status: 429 });
  }

  let file: ChatFileMeta | undefined;
  if (fileId) {
    const doc = await ChatFile.findOne({ _id: fileId, sender: me, recipient: other, status: "uploading", sealed: true });
    if (!doc || !(await isUploaded(doc))) {
      return NextResponse.json({ error: "Файл бүрэн оруулагдаагүй байна" }, { status: 400 });
    }
    doc.set({ status: "ready", expiresAt: fileExpiry.ready(), devices: sealed.fileDevices });
    await doc.save();
    file = { id: fileId, name: "", size: doc.size, type: "" };
  }

  // Илгээсэн төхөөрөмж зурвасаа өөрөө хадгалсан — бусад нь (хүлээн авагчийн, миний өөр төхөөрөмж) авна
  const message = await ChatMessage.create({
    sender: me,
    recipient: other,
    text: "",
    file,
    ephemeral,
    enc: sealed.enc,
    keys: sealed.keys,
    ...(sealed.waiting.length ? { waiting: sealed.waiting } : {}),
    gotBy: [device],
  });
  if (access.leaders) await rememberPair(me, other);

  after(async () => {
    if (isViewing(other, me)) return;
    await pushToDevices(
      {
        kind: "chat",
        title: personnelLabel(sender),
        body: pushText({ file, ephemeral, enc: sealed.enc }),
        url: `/app?chat=${me}`,
        tag: `chat-${me}`,
        icon: sender.photo || undefined,
        badge: await unreadTotal(other),
      },
      [other],
      undefined,
      { secretFor: (d) => (ephemeral ? undefined : previewFor({ enc: sealed.enc, keys: sealed.keys }, d)) }
    );
  });

  return NextResponse.json({ message: toClient(me, device)(message.toObject()) }, { status: 201 });
}
