import "server-only";
import { messageStaffIds } from "@/lib/actor";
import { MESSAGES_TAG } from "@/lib/contact";
import ContactMessage from "@/lib/models/ContactMessage";
import { pushToDevices } from "@/lib/push";

// Сайтын «Холбоо барих»-аар зурвас ирэхэд хариуцсан хүмүүсийн (админ, хүний нөөц, нийтлэгч) утсанд мэдэгдэнэ. Дарахад апп-ын
// «Ирсэн зурвас» нээгдэнэ (components/app/inbox.tsx).

// Маягт нийтэд нээлттэй тул зурвас цувуулж хүмүүсийн утсыг тасралтгүй дуугаргахаас сэргийлнэ: цагт эхний хэд нь л
// дуугарна, дараагийнх нь утсан дээрх мэдэгдлийг дуугүй шинэчилнэ, түүнээс олон бол мэдэгдэхгүй (тоо нь аппад харагдана)
const RINGS_PER_HOUR = 5;
const PUSHES_PER_HOUR = 20;

/** Нэг мөрөнд, max тэмдэгтээр — иргэний бичсэн текстийг мэдэгдэлд */
function oneLine(text: string, max: number) {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

/** Шинэ зурвасыг мэдэгдэнэ. lastHour — түүнээс өмнөх нэг цагт ирсэн зурвасын тоо */
export async function notifyContactMessage(message: { name: string; subject: string }, lastHour: number) {
  if (lastHour >= PUSHES_PER_HOUR) return;
  try {
    const ids = await messageStaffIds();
    if (!ids.length) return;
    const unread = await ContactMessage.countDocuments({ read: false });
    await pushToDevices(
      {
        title: "Сайтаас зурвас ирлээ",
        body: `${oneLine(message.name, 40)}: ${oneLine(message.subject, 100)}${unread > 1 ? ` · нийт ${unread} уншаагүй` : ""}`,
        url: "/app?inbox=1",
        tag: MESSAGES_TAG,
        kind: "request",
        silent: lastHour >= RINGS_PER_HOUR,
      },
      ids
    );
  } catch (err) {
    console.error("[messages] ирсэн зурвасыг мэдэгдэж чадсангүй:", err);
  }
}
