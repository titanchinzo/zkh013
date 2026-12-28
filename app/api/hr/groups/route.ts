import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import ChatDeletion from "@/lib/models/ChatDeletion";
import ChatFile from "@/lib/models/ChatFile";
import ChatMessage from "@/lib/models/ChatMessage";
import Personnel from "@/lib/models/Personnel";
import PersonnelGroup from "@/lib/models/PersonnelGroup";
import { getSessionActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { PERSONNEL_LIMITS } from "@/lib/hr";
import { ensureGroups } from "@/lib/personnel-groups";
import { rememberConversations } from "@/lib/chat-access";

const FORBIDDEN = { error: "Зөвшөөрөлгүй" };
const cleanName = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");

/** Бүлгүүдийн дараалал. body: { order: string[] } — жагсаалтад байгаа бүлгүүд энэ дарааллаар */
export async function PUT(req: NextRequest) {
  const me = await getSessionActor();
  if (!me || !isHrRole(me.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const body = await req.json().catch(() => null);
  const order = Array.isArray(body?.order) ? [...new Set(body.order.map(cleanName).filter(Boolean))] : [];
  if (!order.length || order.length > 500 || order.some((n) => (n as string).length > PERSONNEL_LIMITS.group)) {
    return NextResponse.json({ error: "Дараалал буруу" }, { status: 400 });
  }
  await connectToDatabase();
  await PersonnelGroup.bulkWrite(
    order.map((name, i) => ({ updateOne: { filter: { name }, update: { $set: { order: i + 1 } }, upsert: true } }))
  );
  await logActivity(me, "personnel.order", "");
  return NextResponse.json({ ok: true });
}

/**
 * Бүлгийн нэрийг солино (байгаа бүлгийн нэр өгвөл нийлүүлнэ): body: { from, to }.
 * Эсвэл бүлгийнхэн аппын утасны жагсаалтад нууц болон «Шаардлагатай үед» дугааруудыг харах эсэх: body: { name, seesAll }.
 * Эсвэл бүлгийнхэн удирдлага эсэх — дугаар нь нууц (зөвхөн «Бүх утас харна» эрхтэй хүмүүс, бүлгийнхэн нь харна), бусад
 * түрүүлж чат бичихгүй: body: { name, hidesPhones }. Асаахад бүлгийнхний өмнөх чатуудыг хадгална.
 * Эсвэл бүлгийн бүх идэвхтэй хүнд улаан дохио илгээх эсэх: body: { name, alarm } — хүн бүрийн тэмдэглэгээг солино
 * (дараа нь бүлэгт нэмэгдсэн хүн анхнаасаа дохио авна).
 */
export async function PATCH(req: NextRequest) {
  const me = await getSessionActor();
  if (!me || !isHrRole(me.role)) return NextResponse.json(FORBIDDEN, { status: 403 });
  const body = await req.json().catch(() => null);
  if (typeof body?.seesAll === "boolean") {
    const name = cleanName(body?.name);
    if (!name) return NextResponse.json({ error: "Бүлгийн нэрийг бичнэ үү" }, { status: 400 });
    await connectToDatabase();
    await ensureGroups([name]);
    await PersonnelGroup.updateOne({ name }, { $set: { seesAll: body.seesAll } });
    await logActivity(me, "personnel.group", name, `«Бүх утас харна»-г ${body.seesAll ? "асаасан" : "унтраасан"}`);
    return NextResponse.json({ ok: true });
  }
  if (typeof body?.hidesPhones === "boolean") {
    const name = cleanName(body?.name);
    if (!name) return NextResponse.json({ error: "Бүлгийн нэрийг бичнэ үү" }, { status: 400 });
    await connectToDatabase();
    await ensureGroups([name]);
    await PersonnelGroup.updateOne({ name }, { $set: { hidesPhones: body.hidesPhones } });
    if (body.hidesPhones) {
      const members = await Personnel.find({ group: name, userId: { $type: "string" } }).select("userId").lean<{ userId: string }[]>();
      if (members.length) await rememberConversations(members.map((m) => m.userId));
    }
    await logActivity(me, "personnel.group", name, `«Дугаар нууц»-ыг ${body.hidesPhones ? "асаасан" : "унтраасан"}`);
    return NextResponse.json({ ok: true });
  }
  if (typeof body?.alarm === "boolean") {
    const name = cleanName(body?.name);
    if (!name) return NextResponse.json({ error: "Бүлгийн нэрийг бичнэ үү" }, { status: 400 });
    await connectToDatabase();
    const { matchedCount } = await Personnel.updateMany({ group: name, active: true }, { $set: { noAlarm: !body.alarm } });
    await logActivity(me, "personnel.group", name, body.alarm ? "Улаан дохио илгээдэг болгосон" : "Улаан дохио илгээхгүй болгосон", `${matchedCount} хүн`);
    return NextResponse.json({ ok: true, people: matchedCount });
  }
  const from = cleanName(body?.from);
  const to = cleanName(body?.to);
  if (!from || !to) return NextResponse.json({ error: "Бүлгийн нэрийг бичнэ үү" }, { status: 400 });
  if (to.length > PERSONNEL_LIMITS.group) return NextResponse.json({ error: "Хэт урт нэр" }, { status: 400 });
  if (from === to) return NextResponse.json({ ok: true });

  await connectToDatabase();
  const { modifiedCount } = await Personnel.updateMany({ group: from }, { $set: { group: to } });
  const [source, target] = await Promise.all([
    PersonnelGroup.findOne({ name: from }).select("_id").lean<{ _id: unknown }>(),
    PersonnelGroup.findOne({ name: to }).select("_id").lean<{ _id: unknown }>(),
  ]);
  if (target) {
    // Нийлүүлэх: бүлгийн чатын зурвас, файл, устгалын тэмдэглэлийг нийлүүлсэн бүлгийн чат руу шилжүүлнэ
    if (source) {
      const move = { $set: { group: String(target._id) } };
      const old = { group: String(source._id) };
      await Promise.all([ChatMessage.updateMany(old, move), ChatFile.updateMany(old, move), ChatDeletion.updateMany(old, move)]);
      await PersonnelGroup.deleteOne({ _id: source._id });
    }
  } else {
    // Нэр солиход бүлгийн id хэвээр тул бүлгийн чат, түүний түүх хадгалагдана
    await PersonnelGroup.updateOne({ name: from }, { $set: { name: to } }, { upsert: true });
  }
  await logActivity(me, "personnel.group", `${from} → ${to}`, target ? "Байсан бүлэгт нийлүүлсэн" : "Нэрийг нь сольсон", `${modifiedCount} хүн`);
  return NextResponse.json({ ok: true, moved: modifiedCount });
}
