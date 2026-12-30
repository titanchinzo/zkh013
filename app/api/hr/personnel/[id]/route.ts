import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import ChatDeletion from "@/lib/models/ChatDeletion";
import ChatMessage from "@/lib/models/ChatMessage";
import DayRecord from "@/lib/models/DayRecord";
import Personnel from "@/lib/models/Personnel";
import { getSessionActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { revokeDevices } from "@/lib/device-decision";
import { isHrRole } from "@/lib/roles";
import { parsePersonnel, personnelLabel } from "@/lib/hr";
import { personnelChanges } from "@/lib/personnel-changes";
import { deleteFile } from "@/lib/storage";
import { pendingPersonnelInvitations, revokeInvitation } from "@/lib/invitation-list";
import { ensureGroups } from "@/lib/personnel-groups";
import { deleteChatFilesOf } from "@/lib/chat-files";
import { rememberConversations } from "@/lib/chat-access";
import ChatPermit from "@/lib/models/ChatPermit";
import BusWatch from "@/lib/models/BusWatch";

type Params = { params: Promise<{ id: string }> };

/**
 * Алба хаагчийн мэдээллийг засах (үг үсгийн алдаа г.м). body: { rank?, name?, position?, phone?, group?,
 * extraPhones?, emergencyPhone?, active?, canRegister?, seesAllPhones?, hidePhone?, noAlarm?, photo: null } — active:
 * false — халагдсан хүнийг түүхтэй нь үлдээж идэвхгүй болгоно; photo: null — зургийг нь арилгана; canRegister —
 * «Бүртгэх эрх» (доод хүмүүсээ урьж бүртгэх); seesAllPhones — «Бүх утас харна» (бүлгээс үл хамааран нууц болон
 * «Шаардлагатай үед» дугааруудыг харна); hidePhone — «Дугаар нууц» (аппын утасны жагсаалтад зөвхөн «Бүх утас харна»
 * эрхтэй хүмүүс, өөрийн бүлгийнхэн нь харна, бусад түрүүлж чат бичихгүй); noAlarm — улаан (цугларалтын) дохио
 * илгээхгүй. Удирдлага болсон (hidePhone, эсвэл тийм бүлэгт шилжсэн) хүний өмнөх чатуудыг хадгална
 * (rememberConversations — өмнө бичилцсэн хүмүүс чатаа үргэлжлүүлнэ).
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const me = await getSessionActor();
  if (!me || !isHrRole(me.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  await connectToDatabase();
  const person = await Personnel.findById(id);
  if (!person) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const body = await req.json().catch(() => null);
  // Жагсаалтаас дугааргүй орж ирсэн хүнийг дугааргүйгээр засаж болно
  const parsed = parsePersonnel(body, { partial: true, keepRank: person.rank, phoneOptional: !person.phone, hr: true });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const before = person.toObject();
  const oldPhoto = body?.photo === null ? person.photo : "";
  person.set({
    ...parsed.value,
    ...(typeof body?.active === "boolean" ? { active: body.active } : {}),
    ...(typeof body?.canRegister === "boolean" ? { canRegister: body.canRegister } : {}),
    ...(typeof body?.seesAllPhones === "boolean" ? { seesAllPhones: body.seesAllPhones } : {}),
    ...(typeof body?.hidePhone === "boolean" ? { hidePhone: body.hidePhone } : {}),
    ...(typeof body?.noAlarm === "boolean" ? { noAlarm: body.noAlarm } : {}),
    ...(body?.photo === null ? { photo: "" } : {}),
  });
  await person.save();
  const changes = personnelChanges(before, person.toObject());
  if (changes.length) await logActivity(me, "personnel.edit", personnelLabel(person), ...changes);
  if (parsed.value.group) await ensureGroups([parsed.value.group]);
  if (person.userId && (body?.hidePhone === true || parsed.value.group)) await rememberConversations([person.userId]);
  if (oldPhoto) await deleteFile(oldPhoto).catch(() => {});
  return NextResponse.json({ person });
}

/**
 * Алба хаагчийг бүр мөсөн устгана: ирц, харуулын хуваарийн бүх өдрөөс хасаж, профайл зургийг нь устгана. Апп-д
 * холбогдсон бол утсыг нь хүчингүй болгож (дахин бүртгүүлэхэд хүний нөөц зөвшөөрнө), түүнд ирсэн чатын зурвас,
 * автобусны сонгосон буудлыг нь устгана. Түүний илгээсэн болон түүний бүртгэлтэй холбохоор илгээсэн хүлээгдэж буй урилгыг цуцална.
 * Сайтын бүртгэл (Clerk) нь үлдэнэ — түүнийг админ «Хэрэглэгчид» хэсгээс устгана.
 */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const me = await getSessionActor();
  if (!me || !isHrRole(me.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  await connectToDatabase();
  const person = await Personnel.findById(id);
  if (!person) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const userId: string | undefined = person.userId;

  await DayRecord.updateMany(
    { $or: [{ guard: person._id }, { watch: person._id }, { reminded: person._id }, { "attendance.personnel": person._id }] },
    { $pull: { guard: person._id, watch: person._id, reminded: person._id, attendance: { personnel: person._id } } }
  );
  if (userId) {
    // Татгалзсан хүсэлтийг ч: мэдээлэл нь төхөөрөмжтэй хамт устна
    await revokeDevices({ userId, status: { $ne: "revoked" } }, { decidedBy: me.userId, decidedAt: new Date() });
    await ChatMessage.deleteMany({ recipient: userId });
    await ChatDeletion.deleteMany({ recipient: userId });
    await ChatPermit.deleteMany({ $or: [{ a: userId }, { b: userId }] });
    await BusWatch.deleteMany({ userId });
    // Түүний илгээсэн, түүнд ирсэн чатын файлууд (серверийн хувийн хавтсаас)
    await deleteChatFilesOf(userId);
  }
  try {
    const invitations = await pendingPersonnelInvitations();
    const stale = invitations.filter((inv) => (userId && inv.invitedBy === userId) || inv.personnelId === id);
    await Promise.all(stale.map((inv) => revokeInvitation(inv.id)));
  } catch (err) {
    console.error("[personnel] урилгыг цуцалж чадсангүй:", err);
  }

  await person.deleteOne();
  const linked = userId && "Аппад холбогдсон байсан";
  await logActivity(me, "personnel.delete", personnelLabel(person), person.position, person.group && `Бүлэг: ${person.group}`, linked);
  if (person.photo) await deleteFile(person.photo).catch(() => {});
  return NextResponse.json({ ok: true });
}
