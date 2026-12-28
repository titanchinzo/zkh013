import "server-only";
import webpush, { WebPushError } from "web-push";
import Device from "@/lib/models/Device";
import type { AlertLevel } from "@/lib/hr";
import { SITE_URL } from "@/lib/site";
import { emitToDesktops } from "@/lib/desktop-events";

// Утас руу мэдэгдэл (Web Push). Хөтчийн өөрийн push үйлчилгээгээр (Google, Apple, Mozilla) үнэгүй очно.
// VAPID түлхүүрийг .env.local-д: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (npx web-push generate-vapid-keys).

// kind: "chat" — чатын зурвас (дэлгэц дээр удаан үлдэхгүй, зурвас илгээсэн хүний зурагтай); "news" — мэдээний
// хяналт, шийдвэр (мөн удаан үлдэхгүй); "request" — хариуцсан хүнд очих хүсэлт: утас бүртгүүлэх (хүний нөөц, админд),
// сайтаар ирсэн зурвас (админ, хүний нөөц, нийтлэгчид); мөн хэн нэгэн юм устгасан (супер админд) — удаан үлдэхгүй;
// "bus" — автобус буудалд ойртлоо (мөн удаан үлдэхгүй);
// badge — аппын дүрс дээрх уншаагүй зурвасын тоо; silent — дуугүй, чичиргээгүй
// (ижил tag-тай мэдэгдлийг шинэчлэхэд, жишээ нь илгээгч зурвасаа устгасан үед); level — зарлан мэдээллийн түвшин
export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  kind?: "chat" | "news" | "request" | "bus";
  icon?: string;
  badge?: number;
  silent?: boolean;
  level?: AlertLevel;
};

// Шифрлэгдсэн чатын товч (lib/chat-keys.ts previewFor): утас (public/sw.js), компьютерийн апп өөрийн түлхүүрээр
// тайлж body-г орлуулна; тайлж чадахгүй бол body («Шинэ зурвас») хэвээр
export type PushSecret = { k: string; iv: string; d: string; pre?: string };

let configured = false;

export function vapidPublicKey() {
  return process.env.VAPID_PUBLIC_KEY || null;
}

function configure() {
  const publicKey = vapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;
  if (!configured) {
    // Push үйлчилгээ илгээгчтэй холбогдох хаяг — https: эсвэл mailto: байх ёстой (local-ийн http биш)
    const subject = process.env.VAPID_SUBJECT || (SITE_URL.startsWith("https://") ? SITE_URL : "https://unit013.mn");
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
    } catch (err) {
      console.error("[push] VAPID тохиргоо буруу:", err);
      return false;
    }
    configured = true;
  }
  return true;
}

/**
 * Зөвшөөрөгдсөн, мэдэгдэл асаасан утсууд руу илгээнэ (userIds өгвөл зөвхөн тэдгээр хүмүүсийн утас руу). Мөн
 * компьютерийн апп нээлттэй (холбогдсон) компьютерт ижил мэдэгдэл очно (lib/desktop-events.ts).
 * badges — хүн бүрийн аппын дүрс дээрх тоо (бүлгийн чат: хүн бүрд өөр); өгвөл payload.badge-ийг орлоно.
 * exclude — эдгээр хүмүүст илгээхгүй; ttl — утас холбогдоогүй бол мэдэгдэл хэдэн секунд хүлээх.
 * secretFor — төхөөрөмж бүрийн шифрлэгдсэн товч (чатын зурвас; тухайн төхөөрөмжид боосон түлхүүртэй).
 * desktop: false — компьютерийн апп руу илгээхгүй (зөвхөн утас руу).
 * Хүчингүй болсон захиалгыг (утаснаас аппыг устгасан г.м) арилгана. Алдаа гарсан ч үндсэн үйлдлийг зогсоохгүй.
 */
export async function pushToDevices(
  payload: PushPayload,
  userIds?: string[],
  badges?: Map<string, number>,
  {
    exclude,
    ttl = 24 * 60 * 60,
    secretFor,
    desktop = true,
  }: { exclude?: string[]; ttl?: number; secretFor?: (deviceId: string) => PushSecret | undefined; desktop?: boolean } = {}
) {
  const dataFor = (userId: string, deviceId: string) => {
    const secret = secretFor?.(deviceId);
    return {
      url: "/app",
      ...payload,
      ...(badges?.has(userId) ? { badge: badges.get(userId) } : {}),
      ...(secret ? { secret: { ...secret, u: userId } } : {}),
    };
  };
  if (desktop) emitToDesktops(dataFor, userIds, exclude);
  if (!configure()) return { sent: 0, failed: 0 };
  const devices = await Device.find({
    status: "approved",
    "push.endpoint": { $exists: true },
    ...(userIds || exclude
      ? { userId: { ...(userIds ? { $in: userIds } : {}), ...(exclude ? { $nin: exclude } : {}) } }
      : {}),
  })
    .select("userId push")
    .lean<{ _id: unknown; userId: string; push: webpush.PushSubscription }[]>();

  const bodyFor = (d: { _id: unknown; userId: string }) => JSON.stringify(dataFor(d.userId, String(d._id)));
  const results = await Promise.allSettled(
    devices.map((d) => webpush.sendNotification(d.push, bodyFor(d), { TTL: ttl, urgency: "high" }))
  );

  const gone = devices.filter((d, i) => {
    const r = results[i];
    return r.status === "rejected" && r.reason instanceof WebPushError && [404, 410].includes(r.reason.statusCode);
  });
  if (gone.length) await Device.updateMany({ _id: { $in: gone.map((d) => d._id) } }, { $unset: { push: 1 } });

  const failed = results.filter((r) => r.status === "rejected");
  for (const r of failed) console.error("[push] илгээж чадсангүй:", (r as PromiseRejectedResult).reason);
  return { sent: results.length - failed.length, failed: failed.length };
}
