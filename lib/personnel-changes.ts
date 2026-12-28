import "server-only";
import { changedFields } from "@/lib/activity-server";
import { personnelLabel } from "@/lib/hr";

// Алба хаагчийн бүртгэлд юу өөрчлөгдсөнийг үйлдлийн бүртгэлд бичих үгээр. Утасны дугаарыг өөрийг нь бичихгүй, солигдсоныг л.

const FIELDS = {
  rank: "цол",
  name: "нэр",
  position: "албан тушаал",
  phone: "утасны дугаар",
  extraPhones: "нэмэлт дугаар",
  emergencyPhone: "«Шаардлагатай үед» дугаар",
};

// Асаасан, унтраасан үеийнх
const SWITCHES = {
  active: ["Сэргээсэн", "Идэвхгүй болгосон"],
  canRegister: ["«Бүртгэх эрх» олгосон", "«Бүртгэх эрх»-ийг хассан"],
  seesAllPhones: ["«Бүх утас» эрх олгосон", "«Бүх утас» эрхийг хассан"],
  hidePhone: ["Дугаарыг нь нууц болгосон", "Дугаарыг нь ил болгосон"],
  noAlarm: ["Улаан дохио илгээхгүй болгосон", "Улаан дохио илгээдэг болгосон"],
} as const;

type Person = { rank: string; name: string; group: string; photo: string } & Partial<Record<keyof typeof FIELDS, unknown>> &
  Partial<Record<keyof typeof SWITCHES, boolean>>;

/** Өөрчлөлт бүр нэг бичвэр; өөрчлөлтгүй бол хоосон */
export function personnelChanges(before: Person, after: Person): string[] {
  const switched = (Object.keys(SWITCHES) as (keyof typeof SWITCHES)[]).filter((key) => Boolean(before[key]) !== Boolean(after[key]));
  return [
    changedFields(before, after, FIELDS),
    personnelLabel(before) !== personnelLabel(after) && `Өмнө нь: ${personnelLabel(before)}`,
    before.group !== after.group && `Бүлэг: ${before.group || "бүлэггүй"} → ${after.group || "бүлэггүй"}`,
    before.photo && !after.photo && "Зургийг нь арилгасан",
    ...switched.map((key) => SWITCHES[key][after[key] ? 0 : 1]),
  ].filter((text): text is string => Boolean(text));
}
