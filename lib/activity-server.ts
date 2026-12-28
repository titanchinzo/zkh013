import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { superAdminIds, userRole, type Actor } from "@/lib/actor";
import { ACTIVITIES, REMOVED_TAG, SUPER_ADMIN_ROLE, activityIds, activityRoleLabel, type ActivityId } from "@/lib/activity";
import { deviceKind } from "@/lib/device";
import { personnelLabel, todayUb } from "@/lib/hr";
import { connectToDatabase } from "@/lib/mongodb";
import Activity from "@/lib/models/Activity";
import Personnel from "@/lib/models/Personnel";
import { pushToDevices } from "@/lib/push";

export type Who = Pick<Actor, "userId" | "role" | "superAdmin" | "name">;
type Detail = string | false | null | undefined;

/** Мэдээ, дурсамжийн төлөв */
export const POST_STATUS: Record<string, string> = { pending: "хяналтад", published: "нийтлэгдсэн", rejected: "татгалзсан" };

// Ижил засварыг дараалан хадгалахад (бүлгийн байрыг товчоор хэд дахин зөөх г.м) бүртгэлд ийм хугацаанд нэг л удаа бичнэ
const REPEAT_MS = 10 * 60_000;
// Нэг хүн нэг цагт ийм олон зүйл устгатал мэдэгдэл бүр нь тусдаа дуугарна. Түүнээс олон бол (жагсаалт цэвэрлэх г.м) супер
// админы утас тасралтгүй дуугарахгүй: нэг мэдэгдэл дээр тоо нь нэмэгдэнэ
const SEPARATE_PER_HOUR = 5;

/** Нэг мөрөнд, max тэмдэгтээр */
export function oneLine(text: string, max: number) {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
}

/** Хэний, хэзээ хийсэн: «Бичсэн: а/т Б.Бат, 2026-12-24»; өөрийнх нь бол «Өөрөө бичсэн, 2026-12-24» */
export function madeBy(who: Who, verb: "бичсэн" | "оруулсан" | "илгээсэн", by: { id: string; name: string; at: Date }) {
  const text = by.id === who.userId ? `Өөрөө ${verb}` : `${verb[0].toUpperCase()}${verb.slice(1)}: ${by.name}`;
  return `${text}, ${todayUb(by.at)}`;
}

/** Өөрчлөгдсөн талбаруудын нэр: «Өөрчилсөн: гарчиг, агуулга»; өөрчлөлтгүй бол null */
export function changedFields<K extends string>(
  before: Partial<Record<NoInfer<K>, unknown>>,
  after: Partial<Record<NoInfer<K>, unknown>>,
  labels: Record<K, string>
) {
  const plain = (value: unknown) => JSON.stringify(value == null || (Array.isArray(value) && !value.length) ? "" : value);
  const names = (Object.keys(labels) as K[]).filter((key) => plain(before[key]) !== plain(after[key])).map((key) => labels[key]);
  return names.length ? `Өөрчилсөн: ${names.join(", ")}` : null;
}

/** Хүний цол, нэр — алба хаагчийн бүртгэлээс, бүртгэлгүй бол сайтад бүртгүүлсэн нэр */
export async function nameOfUser(userId: string): Promise<string> {
  const person = await Personnel.findOne({ userId }).select("rank name").lean<{ rank: string; name: string }>();
  return person ? personnelLabel(person) : (await userRole(userId)).name || "Тодорхойгүй";
}

/** Өнөөдөр (Улаанбаатарын цагаар) бүртгэгдсэн үйлдлийн тоо */
export async function activityToday(): Promise<number> {
  await connectToDatabase();
  return Activity.countDocuments({ createdAt: { $gte: new Date(`${todayUb()}T00:00:00+08:00`) } });
}

/**
 * Устгасныг супер админы утсанд мэдэгдэнэ — өөрийнх нь устгасныг биш. Дарахад аппын «Үйлдлийн бүртгэл» зөвхөн устгасан
 * үйлдлүүдээр нээгдэнэ.
 */
async function notifyRemoval(entry: { _id: unknown; userId: string; name: string; role: string; action: ActivityId; target: string }) {
  try {
    const owners = await superAdminIds(entry.userId);
    if (!owners.length) return;
    const lastHour = await Activity.countDocuments({
      userId: entry.userId,
      action: { $in: activityIds(null, true) },
      createdAt: { $gte: new Date(Date.now() - 3_600_000) },
    });
    const many = lastHour > SEPARATE_PER_HOUR;
    const { label } = ACTIVITIES[entry.action];
    const who = `${oneLine(entry.name, 40)} (${activityRoleLabel(entry.role)})`;
    const what = oneLine(entry.target, 100);
    await pushToDevices(
      {
        title: many ? `Нэг цагт ${lastHour} зүйл устгасан` : label,
        body: many ? `${who}. Сүүлд — ${label}: ${what}` : `${who}: ${what}`,
        url: "/app?activity=removed",
        tag: `${REMOVED_TAG}-${many ? entry.userId : String(entry._id)}`,
        kind: "request",
        silent: lastHour > SEPARATE_PER_HOUR + 1,
      },
      owners
    );
  } catch (err) {
    console.error("[activity] устгасныг супер админд мэдэгдэж чадсангүй:", err);
  }
}

/**
 * Үйлдлийг бүртгэнэ — үйлдэл амжилттай болсны ДАРАА, хариу илгээхээс өмнө дуудна. target — юунд (гарчиг, нэр), details —
 * нэмэлт тайлбарууд (хоосон нь алгасагдана). Route handler-аас дуудна. Бүртгэж чадахгүй бол үйлдлийг зогсоохгүй. Устгасан
 * бол хариу илгээсний дараа супер админд мэдэгдэнэ.
 */
export async function logActivity(who: Who, action: ActivityId, target: string, ...details: Detail[]) {
  try {
    await connectToDatabase();
    const entry = { userId: who.userId, action, target: oneLine(target, 200), detail: oneLine(details.filter(Boolean).join(" · "), 1000) };
    if (ACTIVITIES[action].kind === "edit") {
      const last = await Activity.findOne({ userId: who.userId })
        .sort({ _id: -1 })
        .select("action target detail createdAt")
        .lean<{ action: string; target: string; detail: string; createdAt: Date }>();
      const same = last && last.action === action && last.target === entry.target && last.detail === entry.detail;
      if (same && Date.now() - last.createdAt.getTime() < REPEAT_MS) return;
    }
    const person = await Personnel.findOne({ userId: who.userId }).select("rank name").lean<{ rank: string; name: string }>();
    const by = { name: person ? personnelLabel(person) : who.name, role: who.superAdmin ? SUPER_ADMIN_ROLE : (who.role ?? "") };
    const { _id } = await Activity.create({ ...entry, ...by, device: deviceKind((await headers()).get("user-agent")) });
    if (ACTIVITIES[action].kind === "delete") after(() => notifyRemoval({ _id, ...entry, ...by }));
  } catch (err) {
    console.error("[activity] үйлдлийг бүртгэж чадсангүй:", action, err);
  }
}
