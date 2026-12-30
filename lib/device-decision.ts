import "server-only";
import { after } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Device from "@/lib/models/Device";
import Personnel from "@/lib/models/Personnel";
import { kindFilter } from "@/lib/device";
import { logActivity, nameOfUser, type Who } from "@/lib/activity-server";
import { personnelLabel } from "@/lib/hr";
import { dropDesktopDevices } from "@/lib/desktop-events";
import { settleChat } from "@/lib/chat-delivery";
import { WIPE_DEVICE, wipeClosedDevices } from "@/lib/device-wipe";

type Stamp = { decidedBy: string; decidedAt: Date };

/** Хүчингүй болгох өөрчлөлт: төлөв солигдохтой зэрэг төхөөрөмжийн мэдээлэл серверээс устна (lib/device-wipe.ts) */
const revoked = (stamp: Stamp) => ({ $set: { status: "revoked", ...stamp }, $unset: WIPE_DEVICE });

/**
 * Хүчингүй болгосны дараа: компьютерийн аппын мэдэгдлийн холболтыг тасална; хариуны дараа тэдгээрийг хүлээж серверт
 * үлдсэн чатын зурвас, файлыг, мөн яг тэр агшинд өөрсдөө бичиж амжсан мэдээллийг нь цэвэрлэнэ.
 */
function afterRevoke(ids: string[]) {
  dropDesktopDevices(ids);
  after(async () => {
    await settleChat().catch((err) => console.error("[chat] хүчингүй болсон төхөөрөмжийн чатыг цэвэрлэж чадсангүй:", err));
    await wipeClosedDevices().catch((err) => console.error("[device] хүчингүй болсон төхөөрөмжийн мэдээллийг устгаж чадсангүй:", err));
  });
}

/**
 * Шүүлтэд тохирох төхөөрөмжүүдийг хүчингүй болгож, мэдээллийг нь устгана (мэдэгдэл, чат очихоо болино). Route
 * handler-аас дуудна.
 */
export async function revokeDevices(filter: Record<string, unknown>, stamp: Stamp) {
  const ids = (await Device.find(filter).select("_id").lean<{ _id: unknown }[]>()).map((d) => String(d._id));
  if (!ids.length) return;
  await Device.updateMany({ _id: { $in: ids } }, revoked(stamp));
  afterRevoke(ids);
}

// Утасны хүсэлтийн шийдвэр (хүний нөөц, админ) — сайтын «Утасны бүртгэл» хуудас болон утсан дээрх апп хоёулаа ашиглана.

export type DeviceDecision = {
  action: "approve" | "reject" | "revoke";
  /** approve: холбох алба хаагчийн id, эсвэл "new" — хүсэлтэд бичсэн мэдээллээр шинээр бүртгэнэ */
  personnelId?: unknown;
  /** revoke: тэр хүнийг сайтын бүх нэвтрэлтээс мөн гаргана */
  signOut?: boolean;
};

export type DecisionResult = { ok: true } | { ok: false; status: number; error: string };

// Үйлдлийн бүртгэлд
const LOGGED = { approve: "devices.approve", reject: "devices.reject", revoke: "devices.revoke" } as const;

const fail = (status: number, error: string): DecisionResult => ({ ok: false, status, error });

/**
 * Утасны (компьютерийн) хүсэлтийг шийднэ.
 * - approve: personnelId — холбох алба хаагч, "new" бол хүсэлтэд бичсэн мэдээллээр шинээр бүртгэнэ. Хүн бүр нэг утас,
 *   нэг компьютертэй: тэр хүний өмнөх зөвшөөрөгдсөн ижил төрлийн төхөөрөмж хүчингүй болно.
 * - reject: хүсэлтийг татгалзана. Мэдээлэл нь REJECTED_KEEP_DAYS хоногийн дараа устна (lib/device-wipe.ts).
 * - revoke: гээсэн/солисон утас. Мэдээлэл нь тэр дороо устна. signOut: true бол тэр хүнийг бүх төхөөрөмжөөс сайтаас гаргана.
 * me — шийдэж буй хүн.
 */
export async function decideDevice(id: string, decision: DeviceDecision, me: Who): Promise<DecisionResult> {
  if (!isValidObjectId(id)) return fail(404, "Олдсонгүй");
  const { action } = decision;

  await connectToDatabase();
  const device = await Device.findById(id);
  if (!device) return fail(404, "Олдсонгүй");
  const allowed = action === "revoke" ? device.status === "approved" : device.status === "pending";
  if (!allowed) return fail(409, "Энэ хүсэлтийг аль хэдийн шийдсэн байна");

  const stamp = { decidedBy: me.userId, decidedAt: new Date() };

  if (action === "approve") {
    const personnelId = decision.personnelId;
    if (personnelId === "new") {
      // Энэ хүн өөр алба хаагчтай холбогдсон бол давхар бүртгэл үүсгэхгүй
      const linked = await Personnel.exists({ userId: device.userId });
      if (!linked) {
        await Personnel.create({
          rank: device.rank,
          name: device.name,
          position: device.position,
          phone: device.phone,
          userId: device.userId,
        });
      }
    } else if (personnelId) {
      if (typeof personnelId !== "string" || !isValidObjectId(personnelId)) return fail(400, "Алба хаагч олдсонгүй");
      const person = await Personnel.findById(personnelId);
      if (!person) return fail(400, "Алба хаагч олдсонгүй");
      if (person.userId && person.userId !== device.userId) {
        return fail(409, "Энэ алба хаагч өөр хэрэглэгчтэй холбогдсон байна");
      }
      // Хэрэглэгч нэг л алба хаагчтай холбогдоно
      await Personnel.updateMany({ userId: device.userId, _id: { $ne: person._id } }, { $unset: { userId: 1 } });
      person.userId = device.userId;
      // Хүсэлтэд бичсэн утасны дугаараар дутууг нь бөглөнө
      if (!person.phone && device.phone) person.phone = device.phone;
      await person.save();
    } else {
      return fail(400, "Алба хаагчийг сонгоно уу");
    }
    await revokeDevices({ userId: device.userId, status: "approved", _id: { $ne: device._id }, ...kindFilter(device.kind) }, stamp);
    device.set({ status: "approved", ...stamp });
    await device.save();
  } else {
    // device нь өмнөх хэвээр (зөвхөн сан дээр өөрчилнө) — нэр, загвар нь доорх бүртгэлд хэрэгтэй
    const change = action === "revoke" ? revoked(stamp) : { $set: { status: "rejected", ...stamp } };
    const { matchedCount } = await Device.updateOne({ _id: device._id, status: device.status }, change);
    if (!matchedCount) return fail(409, "Энэ хүсэлтийг аль хэдийн шийдсэн байна");
  }
  const linked = await Personnel.exists({ userId: device.userId });
  await logActivity(
    me,
    LOGGED[action],
    linked ? await nameOfUser(device.userId) : personnelLabel(device),
    device.kind === "computer" ? "Компьютер" : "Утас",
    device.label,
    action === "revoke" && decision.signOut === true && "Сайтаас бүх төхөөрөмж дээрээс нь гаргасан"
  );
  if (action === "revoke") afterRevoke([String(device._id)]);

  if (action === "revoke" && decision.signOut === true) {
    const client = await clerkClient();
    const { data } = await client.sessions.getSessionList({ userId: device.userId, status: "active" });
    await Promise.all(data.map((s) => client.sessions.revokeSession(s.id)));
  }

  return { ok: true };
}
