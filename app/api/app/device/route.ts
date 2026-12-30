import { NextRequest, NextResponse, after } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Device from "@/lib/models/Device";
import Personnel from "@/lib/models/Personnel";
import {
  deviceKind,
  deviceLabel,
  getCurrentDevice,
  kindFilter,
  lockStateOf,
  newDeviceToken,
  setDeviceCookie,
  type DeviceKind,
} from "@/lib/device";
import { recordConsent } from "@/lib/consent";
import { notifyDeviceRequest } from "@/lib/device-notify";
import { pendingRedAlert } from "@/lib/alerts";
import { parsePersonnel } from "@/lib/hr";
import { trustOf } from "@/lib/invite";
import { consentError } from "@/lib/privacy";
import { isHrRole, resolveRole } from "@/lib/roles";
import { revokeDevices } from "@/lib/device-decision";

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
type Fields = { rank?: string; name?: string; position?: string; phone?: string };
type Profile = { rank: string; name: string; position: string; phone: string };

/**
 * Хүний нөөцөд бүртгэлтэй алба хаагчийн мэдээлэл — дахин асуухгүй. Энэ хэрэглэгчтэй холбогдсон бүртгэл (утсаараа
 * апп ашигладаг хүн), эсвэл урилгад заасан, хараахан холбогдоогүй бүртгэл (unlinked — холбохдоо ашиглана).
 * Утасны дугаараар хайхгүй: бүртгүүлэх нээлттэй тул хэн ч дугаар оруулж алба хаагчийн нэр, цолыг мэдэх болно.
 */
async function profileOf(user: ClerkUser): Promise<{ profile: Profile; unlinked?: string } | null> {
  await connectToDatabase();
  const fields = "rank name position phone";
  let p = await Personnel.findOne({ userId: user.id, active: { $ne: false } }).select(fields).lean<Partial<Profile>>();
  let unlinked: string | undefined;
  const invited = trustOf(user)?.personnelId;
  if (!p && invited && isValidObjectId(invited)) {
    p = await Personnel.findOne({ _id: invited, userId: null, active: { $ne: false } }).select(fields).lean<Partial<Profile>>();
    if (p) unlinked = invited;
  }
  if (!p?.name) return null;
  return { profile: { rank: p.rank ?? "", name: p.name, position: p.position ?? "", phone: p.phone ?? "" }, unlinked };
}

/** Админ, хүний нөөц бусдын төхөөрөмжийг зөвшөөрдөг тул өөрийн компьютерийг хүлээлгүй шууд ашиглана */
function approvesOwnComputer(user: ClerkUser, kind: DeviceKind) {
  const role = resolveRole(user.publicMetadata as { role?: string }, user.primaryEmailAddress?.emailAddress);
  return kind === "computer" && isHrRole(role);
}

/**
 * Урилгаар орж ирсэн (эсвэл админ нэмсэн) хүний АНХНЫ утас хүний нөөцийн зөвшөөрөлгүй шууд идэвхжинэ.
 * Утсаа солих, гээсэн бол дараагийн утсыг, компьютерийг үргэлж хүний нөөц зөвшөөрнө.
 */
async function directTrust(user: ClerkUser, kind: DeviceKind) {
  if (kind === "computer") return null;
  const trust = trustOf(user);
  if (!trust) return null;
  await connectToDatabase();
  return (await Device.exists({ userId: user.id, ...kindFilter("phone") })) ? null : trust;
}

/**
 * Урилгаар орж ирсэн хүний алба хаагчийн бүртгэлийг холбоно эсвэл шинээр үүсгэнэ. Хүний нөөц тэр хүнийг
 * урьдчилж бүртгэсэн бол (урилгад сонгосон, эсвэл ижил утасны дугаартай) тэр бүртгэлтэй нь холбогдож давхардахгүй.
 */
async function linkPersonnel(userId: string, fields: Fields, trust: { invitedBy: string; personnelId?: string }) {
  const invitedBy = trust.invitedBy === "role" ? undefined : trust.invitedBy;
  let person = await Personnel.findOne({ userId });
  if (!person && trust.personnelId && isValidObjectId(trust.personnelId)) {
    const target = await Personnel.findById(trust.personnelId);
    if (target && !target.userId) person = target;
  }
  if (!person && fields.phone) {
    // Ижил дугаартай холбогдоогүй бүртгэл нэгээс олон бол (дундын утас г.м) аль нь болохыг мэдэхгүй тул шинээр үүсгэнэ.
    // Хүний нөөцийн бүртгэлийн үндсэн эсвэл бусад дугаарын аль нэгтэй таарна.
    const samePhone = await Personnel.find({
      $or: [{ phone: fields.phone }, { extraPhones: fields.phone }],
      active: true,
      userId: null,
    }).limit(2);
    if (samePhone.length === 1) person = samePhone[0];
  }
  if (!person) {
    await Personnel.create({ ...fields, userId, invitedBy });
    return;
  }
  // Хүний нөөцийн бичсэн мэдээллийг хэвээр үлдээж, дутууг нь бөглөнө. Бусад дугаараараа бүртгүүлсэн бол тэр нь
  // үндсэн дугаар болж, хуучин үндсэн нь бусад дугаарт шилжинэ.
  const extras: string[] = person.extraPhones ?? [];
  const swapped = Boolean(fields.phone && extras.includes(fields.phone));
  person.set({
    userId,
    phone: fields.phone,
    extraPhones: swapped ? [person.phone, ...extras.filter((p) => p !== fields.phone)].filter(Boolean) : extras,
    rank: person.rank || fields.rank,
    name: person.name || fields.name,
    position: person.position || fields.position,
    invitedBy: person.invitedBy || invitedBy,
    active: true,
  });
  await person.save();
}

/**
 * Энэ утасны төлөв: { signedIn, direct, device, lock, alarm } — direct: урилгаар орж ирсэн тул бүртгэл шууд идэвхжинэ.
 * lock — зөвшөөрөгдсөн утасны апп түгжээ: "setup" (тохируулаагүй), "locked", "open" (тайлсан).
 * alarm — зөвшөөрөгдсөн утсанд хүлээн аваагүй улаан мэдээлэл (зөвхөн гарчиг): апп түгжээтэй ч дохио дуугарна.
 * Апп нээх бүрд, хүсэлт хүлээж буй утас 10 секунд тутам асуудаг тул Clerk-ээс хэрэглэгчийн мэдээллийг зөвхөн
 * бүртгэлгүй утсанд (урилгатай эсэхийг мэдэхэд) л татна.
 */
export async function GET(req: NextRequest) {
  const [{ userId }, current] = await Promise.all([auth(), getCurrentDevice()]);
  const d = current?.device;
  const user = userId && !d ? await currentUser() : null;
  const kind = deviceKind(req.headers.get("user-agent"));
  return NextResponse.json({
    signedIn: Boolean(userId),
    direct: user ? Boolean(await directTrust(user, kind)) : false,
    // Бүртгүүлэх үед: хүний нөөцийн бүртгэл (байвал маягт асуухгүй), админ/хүний нөөцийн компьютер шууд идэвхжих эсэх
    profile: user ? ((await profileOf(user))?.profile ?? null) : null,
    selfApprove: user ? approvesOwnComputer(user, kind) : false,
    // kind — утас эсвэл компьютер (компьютерийн апп түгжээ нь PIN); бүртгэлгүй бол энэ хөтчийн төрөл
    kind: d?.kind ?? kind,
    device: d ? { status: d.status, rank: d.rank, name: d.name, position: d.position, label: d.label, kind: d.kind ?? "phone" } : null,
    lock: d?.status === "approved" ? await lockStateOf(d) : null,
    alarm: d?.status === "approved" ? await pendingRedAlert(d.userId) : null,
    // Чатын шифрлэлт: серверт бүртгэгдсэн энэ төхөөрөмжийн түлхүүрийн тэмдэг — апп өөрийн түлхүүртэй тулгаж,
    // байхгүй/өөр бол бүртгэнэ (lib/chat-crypto.ts)
    key: d?.status === "approved" ? { userId: d.userId, id: d.keyId ?? null } : null,
  });
}

/**
 * Энэ утсыг (компьютерийг) бүртгүүлнэ. Нэвтэрсэн (и-мэйлээ баталгаажуулсан) хүн л илгээнэ. body: { rank, name,
 * position, phone, consent } — хүний нөөцөд бүртгэлтэй хүн нэргүй ({ consent }) илгээвэл бүртгэлийнх нь мэдээллээр.
 * consent — танилцсан нууцлалын бодлогын хувилбар: зөвшөөрөлгүйгээр юу ч хадгалахгүй.
 * Урилгаар орж ирсэн хүний анхны утас, админ/хүний нөөцийн компьютер шууд идэвхжинэ, бусдыг хүний нөөц зөвшөөрнө.
 */
export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Эхлээд нэвтэрнэ үү" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const refused = consentError(body?.consent);
  if (refused) return NextResponse.json({ error: refused }, { status: 400 });
  const known = body?.name === undefined ? await profileOf(user) : null;
  const parsed = known ? ({ ok: true, value: known.profile } as const) : parsePersonnel(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const current = await getCurrentDevice();
  if (current && current.device.userId === user.id && ["pending", "approved"].includes(current.device.status)) {
    return NextResponse.json({ status: current.device.status });
  }

  await connectToDatabase();
  await recordConsent(user.id, "register");
  const ua = req.headers.get("user-agent");
  const kind = deviceKind(ua);
  const direct = await directTrust(user, kind);
  const { token, tokenHash } = newDeviceToken();
  const device = {
    ...parsed.value,
    userId: user.id,
    email: user.primaryEmailAddress?.emailAddress ?? "",
    label: deviceLabel(ua),
    kind,
    tokenHash,
  };

  if (direct) {
    await linkPersonnel(user.id, parsed.value, direct);
    await Device.create({ ...device, status: "approved", decidedBy: direct.invitedBy, decidedAt: new Date() });
    await setDeviceCookie(token);
    return NextResponse.json({ status: "approved" }, { status: 201 });
  }

  if (approvesOwnComputer(user, kind)) {
    // Хүний нөөцийн зөвшөөрлийн адил: бүртгэлгүй бол шинээр бүртгэж, өмнөх компьютерийг хүчингүй болгоно
    const stamp = { decidedBy: user.id, decidedAt: new Date() };
    if (await Personnel.exists({ userId: user.id })) {
      // аль хэдийн холбогдсон
    } else if (known?.unlinked) {
      await Personnel.updateOne({ _id: known.unlinked, userId: null }, { $set: { userId: user.id } });
    } else {
      await Personnel.create({ ...parsed.value, userId: user.id });
    }
    await revokeDevices({ userId: user.id, status: "approved", ...kindFilter(kind) }, stamp);
    await Device.deleteMany({ userId: user.id, status: "pending", ...kindFilter(kind) });
    await Device.create({ ...device, status: "approved", ...stamp });
    await setDeviceCookie(token);
    return NextResponse.json({ status: "approved" }, { status: 201 });
  }

  // Нэг хүн төрөл бүрд (утас, компьютер) нэг л хүлээгдэж буй хүсэлттэй — шинэ утаснаас дахин илгээвэл хуучныг нь орлоно
  await Device.deleteMany({ userId: user.id, status: "pending", ...kindFilter(kind) });
  await Device.create(device);
  await setDeviceCookie(token);
  // Хүний нөөц, админуудын утсанд мэдэгдэнэ — зөвшөөрөл хүлээж буй хүн удаан хүлээхгүй
  after(() => notifyDeviceRequest({ userId: user.id, kind, ...parsed.value }));
  return NextResponse.json({ status: "pending" }, { status: 201 });
}
