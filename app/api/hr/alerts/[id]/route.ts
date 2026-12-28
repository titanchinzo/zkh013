import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Alert from "@/lib/models/Alert";
import { getActor } from "@/lib/actor";
import { changedFields, logActivity, madeBy } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { ALERT_LEVEL_LABEL, alertLevel, parseAlert, toUbInput } from "@/lib/hr";
import { announceAlert } from "@/lib/alerts";

type Params = { params: Promise<{ id: string }> };

// Үйлдлийн бүртгэлд: засварласан талбарууд (цагийг минутаар — маягт секундгүй илгээдэг)
const FIELDS = { title: "гарчиг", body: "агуулга", level: "түвшин", startsAt: "эхлэх цаг", endsAt: "дуусах цаг" };
type Fields = { title: string; body: string; level?: string; startsAt?: Date; endsAt?: Date; createdAt: Date };
const fieldsOf = ({ title, body, level, startsAt, endsAt, createdAt }: Fields) => ({
  title,
  body,
  level: alertLevel(level),
  startsAt: toUbInput(startsAt ?? createdAt),
  endsAt: endsAt && toUbInput(endsAt),
});
const levelText = (level: string | undefined) => `Түвшин: ${ALERT_LEVEL_LABEL[alertLevel(level)]}`;

/**
 * Зарлан мэдээллийг засна. body: { title, body, startsAt?, endsAt, level?, renotify? } — renotify: true бол утсанд дахин
 * мэдэгдэнэ (эхлэх цаг нь болсон бол одоо, үгүй бол тэр цагт), «Хүлээн авлаа» тэмдэглэл шинээр эхэлнэ.
 * Мэдэгдэл нь хараахан очоогүй (товлосон) мэдээлэл эхлэх цагтаа очно.
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  // Сайтаас эсвэл утсан дээрх аппаас (зөвшөөрөгдсөн утас) — хүний нөөц, админ
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  const data = await req.json().catch(() => null);
  const parsed = parseAlert(data);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  await connectToDatabase();
  const alert = await Alert.findById(id);
  if (!alert) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  // Хугацаагүй хуучин мэдээлэл үүсгэхдээ шууд илгээгдсэн — засахад дахин очихгүй
  if (!alert.startsAt && !alert.notifiedAt) alert.notifiedAt = alert.createdAt;
  const before = fieldsOf(alert);
  alert.set({ ...parsed.value, editedAt: new Date() });
  const again = data?.renotify === true && Boolean(alert.notifiedAt);
  if (again) {
    alert.notifiedAt = undefined;
    alert.set("acks", []);
  }
  await alert.save();

  const edited = changedFields(before, fieldsOf(alert), FIELDS);
  const [result] = await Promise.all([
    announceAlert(alert._id),
    (edited || again) && logActivity(actor, "alerts.edit", alert.title, edited, again && "Утсанд дахин мэдэгдсэн", levelText(alert.level)),
  ]);
  return NextResponse.json({ ok: true, ...(result ?? {}) });
}

/** Зарлан мэдээллийг устгана — утсан дээрээс ч арилна */
export async function DELETE(_req: NextRequest, { params }: Params) {
  // Сайтаас эсвэл утсан дээрх аппаас (зөвшөөрөгдсөн утас) — хүний нөөц, админ
  const actor = await getActor();
  if (!actor || !isHrRole(actor.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  await connectToDatabase();
  const alert = await Alert.findByIdAndDelete(id).lean<{ title: string; level?: string; createdBy: string; createdByName: string; createdAt: Date }>();
  if (!alert) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const sender = { id: alert.createdBy, name: alert.createdByName, at: alert.createdAt };
  await logActivity(actor, "alerts.delete", alert.title, madeBy(actor, "илгээсэн", sender), levelText(alert.level));
  return NextResponse.json({ ok: true });
}
