import { ROLE_LABELS, SUPER_ADMIN_LABEL, isRole } from "@/lib/roles";

// Үйлдлийн бүртгэл: админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу хийснийг хадгална (бичих нь lib/activity-server.ts).
// Зөвхөн супер админ харна — «Үйлдлийн бүртгэл» (/admin/activity, утсан дээрх апп). Сайтаас хэн ч засаж, устгаж чадахгүй.
// Чатын агуулга, хэн юу уншсаныг бүртгэхгүй. Server болон client аль алинд.

/** Хэсгүүд — үйлдлийн нэрийн цэгээс өмнөх үг */
export const ACTIVITY_AREAS = {
  news: "Мэдээ",
  training: "Сургалт",
  ahmad: "Дурсамж",
  messages: "Ирсэн зурвас",
  chatbot: "Чатбот",
  users: "Хэрэглэгч, эрх",
  holidays: "Баяр, дуу",
  alerts: "Зарлан мэдээлэл",
  duty: "Ирц, манаа",
  personnel: "Алба хаагчид",
  devices: "Утасны бүртгэл",
  readiness: "Дохионы бэлэн байдал",
  bus: "Автобус",
} as const;

/** add — нэмсэн, нийтэлсэн; edit — өөрчилсөн; stop — татгалзсан, хаасан, цуцалсан; delete — устгасан */
export type ActivityKind = "add" | "edit" | "stop" | "delete";

const entry = (label: string, kind: ActivityKind) => ({ label, kind });

export const ACTIVITIES = {
  "news.create": entry("Мэдээ оруулсан", "add"),
  "news.edit": entry("Мэдээ зассан", "edit"),
  "news.approve": entry("Мэдээг зөвшөөрч нийтэлсэн", "add"),
  "news.reject": entry("Мэдээг татгалзсан", "stop"),
  "news.delete": entry("Мэдээ устгасан", "delete"),

  "training.create": entry("Сургалтын материал оруулсан", "add"),
  "training.edit": entry("Сургалтын материал зассан", "edit"),
  "training.delete": entry("Сургалтын материал устгасан", "delete"),

  "ahmad.create": entry("Дурсамжийн пост бичсэн", "add"),
  "ahmad.approve": entry("Дурсамжийн постыг зөвшөөрч нийтэлсэн", "add"),
  "ahmad.reject": entry("Дурсамжийн постыг буцаасан", "stop"),
  "ahmad.delete": entry("Дурсамжийн пост устгасан", "delete"),

  "messages.read": entry("Зурвасыг уншсан болгосон", "edit"),
  "messages.unread": entry("Зурвасыг уншаагүй болгосон", "edit"),
  "messages.delete": entry("Зурвас устгасан", "delete"),

  "chatbot.create": entry("Чатботын хариулт нэмсэн", "add"),
  "chatbot.edit": entry("Чатботын хариултыг зассан", "edit"),
  "chatbot.settings": entry("Чатботын хиймэл оюуны тохиргоог өөрчилсөн", "edit"),
  "chatbot.dismiss": entry("Чатботын хариултгүй асуултыг хассан", "stop"),
  "chatbot.delete": entry("Чатботын хариулт устгасан", "delete"),

  "users.create": entry("Хэрэглэгч нэмсэн", "add"),
  "users.invite": entry("Урилга илгээсэн", "add"),
  "users.uninvite": entry("Урилгыг цуцалсан", "stop"),
  "users.role": entry("Эрхийг нь өөрчилсөн", "edit"),
  "users.ahmad-on": entry("«Дурсамж» эрх олгосон", "add"),
  "users.ahmad-off": entry("«Дурсамж» эрхийг нь хассан", "stop"),
  "users.ban": entry("Хэрэглэгчийг хаасан", "stop"),
  "users.unban": entry("Хаасан хэрэглэгчийг нээсэн", "edit"),
  "users.delete": entry("Хэрэглэгч устгасан", "delete"),

  "holidays.song": entry("Баярын дууг сольсон", "edit"),
  "holidays.show": entry("Баярын төрхийг асаасан", "add"),
  "holidays.hide": entry("Баярын төрхийг унтраасан", "stop"),
  "holidays.game-on": entry("«Цасны тулаан» тоглоомыг нээсэн", "add"),
  "holidays.game-off": entry("«Цасны тулаан» тоглоомыг хаасан", "stop"),
  "holidays.song-add": entry("Дуу оруулсан", "add"),
  "holidays.song-edit": entry("Дууны нэрийг зассан", "edit"),
  "holidays.song-delete": entry("Дуу устгасан", "delete"),

  "alerts.create": entry("Зарлан мэдээлэл илгээсэн", "add"),
  "alerts.edit": entry("Зарлан мэдээлэл зассан", "edit"),
  "alerts.delete": entry("Зарлан мэдээлэл устгасан", "delete"),

  "duty.attendance": entry("Ирц бүртгэсэн", "edit"),
  "duty.roster": entry("Манааны хуваарийг өөрчилсөн", "edit"),

  "personnel.create": entry("Алба хаагч нэмсэн", "add"),
  "personnel.import": entry("Жагсаалтаас алба хаагч оруулсан", "add"),
  "personnel.edit": entry("Алба хаагчийн бүртгэлийг зассан", "edit"),
  "personnel.delete": entry("Алба хаагчийг устгасан", "delete"),
  "personnel.group": entry("Бүлгийн тохиргоог өөрчилсөн", "edit"),
  "personnel.order": entry("Бүлгүүдийн дарааллыг өөрчилсөн", "edit"),
  "personnel.invite": entry("Алба хаагчид урилга илгээсэн", "add"),
  "personnel.uninvite": entry("Алба хаагчийн урилгыг цуцалсан", "stop"),

  "devices.approve": entry("Төхөөрөмжийг зөвшөөрсөн", "add"),
  "devices.reject": entry("Төхөөрөмжийн хүсэлтийг татгалзсан", "stop"),
  "devices.revoke": entry("Төхөөрөмжийг хүчингүй болгосон", "stop"),

  "readiness.numbers": entry("Яаралтай үед залгах дугаарыг өөрчилсөн", "edit"),
  "readiness.test": entry("Утас дуугарахыг шалгасан", "edit"),
  "readiness.alarm": entry("Улаан дохио илгээхийг өөрчилсөн", "edit"),

  "bus.create": entry("Автобус нэмсэн", "add"),
  "bus.edit": entry("Автобусны мэдээллийг зассан", "edit"),
  "bus.key": entry("Автобусны GPS хаягийг шинэчилсэн", "edit"),
  "bus.delete": entry("Автобус устгасан", "delete"),
  "bus.route-create": entry("Чиглэл нэмсэн", "add"),
  "bus.route-edit": entry("Чиглэлийг зассан", "edit"),
  "bus.route-delete": entry("Чиглэл устгасан", "delete"),
} as const;

export type ActivityId = keyof typeof ACTIVITIES;
export type ActivityArea = keyof typeof ACTIVITY_AREAS;

const IDS = Object.keys(ACTIVITIES) as ActivityId[];
export const isActivityArea = (value: unknown): value is ActivityArea => typeof value === "string" && Object.hasOwn(ACTIVITY_AREAS, value);
export const areaOf = (id: ActivityId) => id.slice(0, id.indexOf(".")) as ActivityArea;
/** Шүүлтэд тохирох үйлдлүүд; шүүлтгүй бол null */
export function activityIds(area: ActivityArea | null, removedOnly: boolean): ActivityId[] | null {
  if (!area && !removedOnly) return null;
  return IDS.filter((id) => (!area || areaOf(id) === area) && (!removedOnly || ACTIVITIES[id].kind === "delete"));
}

/** Хэн нэгэн юм устгахад супер админд очих мэдэгдлийн tag-ийн эхлэл (lib/activity-server.ts) */
export const REMOVED_TAG = "activity-removed";

/** Бүртгэлийг ийм хоног хадгална, дараа нь өөрөө устна */
export const ACTIVITY_KEEP_DAYS = 2 * 365;

/** Бүртгэлд супер админыг ялгаж тэмдэглэнэ (бусад нь lib/roles.ts-ийн эрх; эрхгүй хүн — хоосон) */
export const SUPER_ADMIN_ROLE = "super";
export const activityRoleLabel = (role: string) =>
  role === SUPER_ADMIN_ROLE ? SUPER_ADMIN_LABEL : isRole(role) ? ROLE_LABELS[role] : "Алба хаагч";

export type ActivityView = {
  id: string;
  at: string;
  userId: string;
  // Тухайн үеийн цол, нэр, эрх
  name: string;
  role: string;
  action: ActivityId;
  // Юунд: мэдээний гарчиг, хүний нэр г.м; detail — нэмэлт тайлбар
  target: string;
  detail: string;
  device: "phone" | "computer";
};
