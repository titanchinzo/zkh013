import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import ChatDeletion from "@/lib/models/ChatDeletion";
import ChatFile from "@/lib/models/ChatFile";
import ChatMessage from "@/lib/models/ChatMessage";
import Device from "@/lib/models/Device";
import Personnel from "@/lib/models/Personnel";
import PersonnelGroup from "@/lib/models/PersonnelGroup";
import { EPHEMERAL_MS } from "@/lib/chat-shared";
import { fileExpiry } from "@/lib/chat-files";
import { deletePrivateFile } from "@/lib/storage";

// Чатыг хүний БҮХ төхөөрөмжид (утас, компьютер) хүргэх. Сервер чатын түүх хадгалдаггүй хэвээр — зурвас, файл, устгалын
// тэмдэглэл бүр «аль төхөөрөмж аль хэдийн авсан» (gotBy, doneBy — Device _id) жагсаалттай бөгөөд хамаарах бүх
// зөвшөөрөгдсөн төхөөрөмж авмагц серверээс устна:
// - Хоёр хүний зурвас: хүлээн авагчийн бүх төхөөрөмж + илгээгчийн бусад төхөөрөмж (өөрийн илгээснийг тэнд ч харна;
//   нууц зурвас илгээгчийн бусад төхөөрөмжид очихгүй). «Уншсан» нь хүний түвшинд: хүлээн авагчийн аль нэг төхөөрөмж
//   авмагц readAt.
// - Бүлгийн зурвас: бүх гишүүний бүх төхөөрөмж (readBy — уншсан гишүүд хэвээр).
// - Файл: хүлээн авагч(ид)-ын төхөөрөмж бүр нэг удаа татна (эсвэл татгалзана); бүгд авмагц дискнээс устна.
// - «Хоёулангаас устгах» тэмдэглэл: хүлээн авагчийн бүх төхөөрөмж арилгамагц устна; өөрийн бусад төхөөрөмжөөс ч арилгана.
// Хүчингүй болсон төхөөрөмжийг хүлээхгүй (settleChat).
// Шифрлэгдсэн зурвас (lib/chat-keys.ts): зөвхөн тайлж чадах төхөөрөмжүүдийг (түлхүүр боосон эсвэл боолт хүлээж буй)
// хүлээнэ — илгээснээс хойш зөвшөөрөгдсөн төхөөрөмж түүнийг уншиж чадахгүй тул авахгүй. Файл — devices. Удаан нээгээгүй төхөөрөмжийн зурвас хуучнаараа CHAT_TTL_DAYS
// хоногийн дараа өөрөө устна.

/** Хүн бүрийн зөвшөөрөгдсөн төхөөрөмжүүдийн id */
export async function approvedDevices(userIds: string[]): Promise<Map<string, string[]>> {
  const devices = userIds.length
    ? await Device.find({ userId: { $in: [...new Set(userIds)] }, status: "approved" })
        .select("userId")
        .lean<{ _id: unknown; userId: string }[]>()
    : [];
  const map = new Map<string, string[]>();
  for (const d of devices) map.set(d.userId, [...(map.get(d.userId) ?? []), String(d._id)]);
  return map;
}

const allOf = (devices: Map<string, string[]>, userIds: string[]) => userIds.flatMap((id) => devices.get(id) ?? []);
const covers = (got: string[] | undefined, need: string[]) => {
  const have = new Set(got ?? []);
  return need.every((id) => have.has(id));
};

/** Нууц зурвас уншсанаас хойш 2 минут өнгөрсөн (бүх төхөөрөмжөөс устсан) эсэхийн хил */
export const ephemeralGoneBefore = () => new Date(Date.now() - EPHEMERAL_MS);

type DirectDoc = {
  _id: unknown;
  sender: string;
  recipient: string;
  ephemeral?: boolean;
  readAt?: Date | null;
  gotBy?: string[];
  // Шифрлэгдсэн зурвасыг тайлж чадах төхөөрөмжүүд (боосон + боолт хүлээж буй); шифрлээгүй (хуучин) бол null
  readers?: string[] | null;
};

/** Зурвасыг тайлж чадах төхөөрөмжүүд — keys-ийн нэрс (боолтыг өөрийг нь татахгүй) + waiting */
const READERS = {
  $cond: [
    { $ifNull: ["$enc", false] },
    {
      $concatArrays: [
        { $map: { input: { $objectToArray: { $ifNull: ["$keys", {}] } }, in: "$$this.k" } },
        { $ifNull: ["$waiting", []] },
      ],
    },
    null,
  ],
};

/** Хүлээх төхөөрөмжүүд: эдгээр хүмүүсийн зөвшөөрөгдсөн төхөөрөмж, шифрлэгдсэн бол тайлж чадах нь л */
const needOf = (devices: Map<string, string[]>, userIds: string[], readers?: string[] | null) => {
  const all = allOf(devices, userIds);
  if (!readers) return all;
  const can = new Set(readers);
  return all.filter((id) => can.has(id));
};

/** Бүх төхөөрөмжид хүрсэн (эсвэл хугацаа нь дууссан нууц) хоёр хүний зурвасуудыг устгана */
function deliveredDirect(docs: DirectDoc[], devices: Map<string, string[]>) {
  const gone = ephemeralGoneBefore();
  return docs.filter((m) => {
    if (!m.readAt) return false;
    if (m.ephemeral && m.readAt < gone) return true;
    const need = needOf(devices, m.ephemeral ? [m.recipient] : [m.sender, m.recipient], m.readers);
    return covers(m.gotBy, need);
  });
}

const DIRECT_FIELDS = { sender: 1, recipient: 1, ephemeral: 1, readAt: 1, gotBy: 1, readers: READERS };

/** Хоёр хүний хооронд бүх төхөөрөмжид хүрсэн зурвасуудыг серверээс устгана */
export async function settlePair(a: string, b: string) {
  const docs = await ChatMessage.aggregate<DirectDoc>([
    {
      $match: {
        $or: [
          { sender: a, recipient: b },
          { sender: b, recipient: a },
        ],
        readAt: { $ne: null },
      },
    },
    { $project: DIRECT_FIELDS },
  ]);
  if (!docs.length) return;
  const done = deliveredDirect(docs, await approvedDevices([a, b]));
  if (done.length) await ChatMessage.deleteMany({ _id: { $in: done.map((m) => m._id) } });
}

/** Бүлгийн бүх гишүүн уншсан, бүх гишүүний бүх төхөөрөмжид хүрсэн зурвасуудыг устгана */
export async function settleGroup(groupId: string, memberIds: string[]) {
  if (!memberIds.length) return;
  const docs = await ChatMessage.aggregate<{ _id: unknown; gotBy?: string[]; readers?: string[] | null }>([
    { $match: { group: groupId, readBy: { $all: memberIds } } },
    { $project: { gotBy: 1, readers: READERS } },
  ]);
  if (!docs.length) return;
  const devices = await approvedDevices(memberIds);
  const done = docs.filter((m) => covers(m.gotBy, needOf(devices, memberIds, m.readers)));
  if (done.length) await ChatMessage.deleteMany({ _id: { $in: done.map((m) => m._id) } });
}

/** Энэ хүний бүх төхөөрөмж арилгасан «устгасан зурвас»-ын тэмдэглэлүүдийг устгана */
export async function settleDeletions(userId: string) {
  const mine = (await approvedDevices([userId])).get(userId) ?? [];
  if (mine.length) await ChatDeletion.deleteMany({ recipient: userId, doneBy: { $all: mine } });
}

/** Бүлгийн гишүүдийн userId (идэвхтэй, аппаа бүртгүүлсэн) — lib/chat-group.ts-ийн membersOf-той ижил дүрэм */
async function groupMemberIds(groupId: string) {
  const doc = await PersonnelGroup.findById(groupId).select("name").lean<{ name: string }>();
  if (!doc) return [];
  const people = await Personnel.find({ group: doc.name, active: true, userId: { $type: "string" } })
    .select("userId")
    .lean<{ userId: string }[]>();
  return people.map((p) => p.userId);
}

type FileDoc = {
  _id: unknown;
  sender: string;
  recipient?: string;
  group?: string;
  gotBy?: string[];
  downloadedAt?: Date | null;
  devices?: string[] | null;
};

/** Файлыг хүлээх ёстой бүх төхөөрөмж авсан (татсан, татгалзсан) бол дискнээс устгана */
async function settleFile(file: FileDoc) {
  const id = String(file._id);
  const receivers = file.group ? (await groupMemberIds(file.group)).filter((u) => u !== file.sender) : file.recipient ? [file.recipient] : [];
  const need = needOf(await approvedDevices(receivers), receivers, file.devices);
  if (!covers(file.gotBy, need)) return;
  if (file.group || file.downloadedAt) {
    // Илгээгч «Татаж авсан» гэж харах хугацаанд бичлэг нь үлдэнэ
    await ChatFile.updateOne(
      { _id: id, status: "ready" },
      { $set: { status: "downloaded", downloadedAt: file.downloadedAt ?? new Date(), expiresAt: fileExpiry.downloaded() } }
    );
  } else {
    // Хүний чатын файлыг хүлээн авагч огт татаагүй (бүх төхөөрөмжөөсөө татгалзсан) — бичлэг нь ч устна
    await ChatFile.deleteOne({ _id: id, status: "ready" });
  }
  await deletePrivateFile(id);
}

/**
 * Энэ төхөөрөмж файлыг татаж авлаа (downloaded) эсвэл татахаас татгалзлаа («Надаас устгах»). Хүлээх ёстой бүх төхөөрөмж
 * авмагц файл дискнээс устна. Хүний чатын файлыг анх татмагц илгээгч «Татаж авсан» гэж харна.
 */
export async function markFileGot(fileId: string, deviceId: string, downloaded: boolean) {
  const file = await ChatFile.findOneAndUpdate(
    { _id: fileId, status: "ready" },
    { $addToSet: { gotBy: deviceId } },
    { returnDocument: "after" }
  )
    .select("sender recipient group gotBy downloadedAt devices")
    .lean<FileDoc>();
  if (!file) return;
  if (downloaded && !file.downloadedAt) {
    file.downloadedAt = new Date();
    await ChatFile.updateOne({ _id: fileId, downloadedAt: null }, { $set: { downloadedAt: file.downloadedAt } });
  }
  await settleFile(file);
}

/**
 * Бүгдийг дахин шалгана — цаг тутам болон төхөөрөмж хүчингүй болох бүрд: хүчингүй болсон төхөөрөмжийг хүлээж үлдсэн
 * зурвас, файл, тэмдэглэлийг устгана. Чатын цуглуулгууд жижиг (уншаагүй зүйл л) тул бүгдийг уншина.
 */
export async function settleChat() {
  await connectToDatabase();
  const direct = await ChatMessage.aggregate<DirectDoc>([
    { $match: { recipient: { $type: "string" }, readAt: { $ne: null } } },
    { $project: DIRECT_FIELDS },
  ]);
  const groups = await ChatMessage.distinct<string>("group", { group: { $type: "string" } });
  const files = await ChatFile.find({ status: "ready", expiresAt: { $gt: new Date() } })
    .select("sender recipient group gotBy downloadedAt devices")
    .lean<FileDoc[]>();
  const deletionUsers = await ChatDeletion.distinct<string>("recipient");

  const devices = await approvedDevices([...direct.flatMap((m) => [m.sender, m.recipient])]);
  const done = deliveredDirect(direct, devices);
  if (done.length) await ChatMessage.deleteMany({ _id: { $in: done.map((m) => m._id) } });
  for (const g of groups) await settleGroup(g, await groupMemberIds(g));
  for (const f of files) if (f.gotBy?.length) await settleFile(f);
  await pruneWaiting();
  for (const u of deletionUsers) await settleDeletions(u);
}

/** Хүчингүй болсон төхөөрөмжийг дахин боолт хүлээлгээс хасна (тэд зурвасыг хэзээ ч авахгүй) */
async function pruneWaiting() {
  const ids = await ChatMessage.distinct<string>("waiting");
  if (!ids.length) return;
  const live = new Set(
    (await Device.find({ _id: { $in: ids }, status: "approved" }).select("_id").lean<{ _id: unknown }[]>()).map((d) => String(d._id))
  );
  const dead = ids.filter((id) => !live.has(id));
  if (dead.length) await ChatMessage.updateMany({ waiting: { $in: dead } }, { $pull: { waiting: { $in: dead } } });
}

/** Сервер асахад нэг удаа (instrumentation.ts) — цаг тутам settleChat */
export function startChatSettler() {
  const g = globalThis as { __chatSettler?: ReturnType<typeof setInterval> };
  if (g.__chatSettler) return;
  const tick = () => settleChat().catch((err) => console.error("[chat] хүргэгдсэн зурвасыг цэвэрлэж чадсангүй:", err));
  g.__chatSettler = setInterval(tick, 60 * 60 * 1000);
}

/**
 * 2026-12-14: чат нэг хүний бүх төхөөрөмжид очдог болсон. Өмнөх (нэг хүн — нэг утас) үеийн зурвас, файлд gotBy
 * тавина: хүний чатын зурвасыг илгээгчийн утас аль хэдийн авсан, бүлгийнхийг уншсан гишүүдийн утас авсан, бүлгийн
 * файлыг татсан гишүүдийн утас авсан. Сервер асах бүрд шалгана; gotBy-тай болсны дараа юу ч хийхгүй.
 */
export async function migrateChatDelivery() {
  await connectToDatabase();
  const legacy = await ChatMessage.find({ gotBy: { $exists: false } })
    .select("sender recipient readBy")
    .lean<{ _id: unknown; sender: string; recipient?: string; readBy?: string[] }[]>();
  const legacyFiles = await ChatFile.find({ gotBy: { $exists: false } })
    .select("group downloadedBy")
    .lean<{ _id: unknown; group?: string; downloadedBy?: string[] }[]>();
  if (!legacy.length && !legacyFiles.length) return;
  const devices = await approvedDevices([
    ...legacy.flatMap((m) => [m.sender, ...(m.readBy ?? [])]),
    ...legacyFiles.flatMap((f) => f.downloadedBy ?? []),
  ]);
  if (legacy.length) {
    await ChatMessage.bulkWrite(
      legacy.map((m) => ({
        updateOne: {
          filter: { _id: m._id, gotBy: { $exists: false } },
          update: { $set: { gotBy: allOf(devices, m.recipient ? [m.sender] : (m.readBy ?? [])) } },
        },
      }))
    );
  }
  if (legacyFiles.length) {
    await ChatFile.bulkWrite(
      legacyFiles.map((f) => ({
        updateOne: {
          filter: { _id: f._id, gotBy: { $exists: false } },
          update: { $set: { gotBy: f.group ? allOf(devices, f.downloadedBy ?? []) : [] } },
        },
      }))
    );
  }
  console.log(`[chat] олон төхөөрөмжийн хүргэлтэд шилжүүлэв: ${legacy.length} зурвас, ${legacyFiles.length} файл`);
}
