import "server-only";
import { connectToDatabase } from "@/lib/mongodb";
import Device from "@/lib/models/Device";

// Хүчингүй болсон төхөөрөмжийн мэдээллийг устгана: нэр, цол, и-мэйл, утасны дугаар, төхөөрөмжийн загвар, мэдэгдлийн
// захиалга, түгжээ, PIN, чатын түлхүүр, сүүлд нээсэн цаг. Зөвхөн «энэ төхөөрөмж хүчингүй» гэсэн тэмдэглэл үлдэнэ:
// - tokenHash, status: гээсэн утас хожим асахад хүчингүй болсноо мэдэж, дотроо байгаа чатын түүхийг арилгана;
// - userId, kind: урилгаар орж ирсэн хүний ДАРААГИЙН утас хүний нөөцийн зөвшөөрөлгүй идэвхжихгүй (directTrust).
// Устгах нь бус, үлдээх нь жагсаалттай — Device-д шинэ талбар нэмэхэд тэр нь өөрөө устдаг болно.
const KEPT = ["_id", "__v", "userId", "kind", "status", "tokenHash", "decidedBy", "decidedAt", "createdAt", "updatedAt"];
const WIPED = [...new Set(Object.keys(Device.schema.paths).map((path) => path.split(".")[0]))].filter((field) => !KEPT.includes(field));

/** Mongo-гийн $unset — төхөөрөмжийг хүчингүй болгож буй ТЭР ӨӨРЧЛӨЛТӨД хамт бичнэ (завсарт мэдээлэл үлдэхгүй) */
export const WIPE_DEVICE = Object.fromEntries(WIPED.map((field) => [field, 1 as const]));

/** Татгалзсан хүсэлтийг хүний нөөц эргэж харах, гомдолд хариулах хугацаа — дараа нь мэдээлэл нь мөн устна */
export const REJECTED_KEEP_DAYS = 30;

/**
 * Устах ёстой мэдээлэл үлдсэн төхөөрөмжүүдийг цэвэрлэнэ: энэ дүрэм гарахаас өмнө хүчингүй болсон; хүчингүй болох агшинд
 * нь өөрөө бичиж амжсан (мэдэгдлийн захиалга, сүүлд нээсэн цаг г.м); татгалзаад REJECTED_KEEP_DAYS хоног өнгөрсөн.
 */
export async function wipeClosedDevices() {
  await connectToDatabase();
  const rejectedBefore = new Date(Date.now() - REJECTED_KEEP_DAYS * 86_400_000);
  const { modifiedCount } = await Device.updateMany(
    {
      $and: [
        { $or: [{ status: "revoked" }, { status: "rejected", decidedAt: { $lt: rejectedBefore } }] },
        { $or: WIPED.map((field) => ({ [field]: { $exists: true } })) },
      ],
    },
    { $unset: WIPE_DEVICE }
  );
  if (modifiedCount) console.log(`[device] хүчингүй болсон ${modifiedCount} төхөөрөмжийн мэдээллийг устгалаа`);
}

/** Сервер асахад нэг удаа (instrumentation.ts) — тэр дороо, дараа нь цаг тутам */
export function startDeviceWiper() {
  const g = globalThis as { __deviceWiper?: ReturnType<typeof setInterval> };
  if (g.__deviceWiper) return;
  const tick = () => wipeClosedDevices().catch((err) => console.error("[device] хүчингүй болсон төхөөрөмжийн мэдээллийг устгаж чадсангүй:", err));
  g.__deviceWiper = setInterval(tick, 60 * 60 * 1000);
  tick();
}
