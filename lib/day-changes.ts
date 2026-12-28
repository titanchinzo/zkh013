import "server-only";
import Personnel from "@/lib/models/Personnel";
import { ATTENDANCE_LABELS, ATTENDANCE_STATUSES, personnelLabel, type AttendanceStatus } from "@/lib/hr";

// Ирц, харуул хоногийн манаанд юу өөрчлөгдсөнийг үйлдлийн бүртгэлд бичих үгээр; өөрчлөлтгүй бол null.

type Attendance = { personnel: unknown; status: string }[];

async function names(ids: string[]) {
  const people = await Personnel.find({ _id: { $in: ids } }).select("rank name").lean<{ _id: unknown; rank: string; name: string }[]>();
  const labels = new Map(people.map((p) => [String(p._id), personnelLabel(p)]));
  return (id: string) => labels.get(id) ?? "Хасагдсан хүн";
}

const statusName = (status: string | undefined) => ATTENDANCE_LABELS[status as AttendanceStatus] ?? "тэмдэглээгүй";

/** Шинээр тэмдэглэснийг төлөвөөр нь тоолж, өмнө нь тэмдэглэснийг зассан бол хүн бүрээр: «а/т Б.Бат: Тасалсан → Ирсэн» */
export async function attendanceChanges(before: Attendance, after: Attendance): Promise<string | null> {
  const was = new Map(before.map((a) => [String(a.personnel), a.status]));
  const now = new Map(after.map((a) => [String(a.personnel), a.status]));
  const marked = [...now].filter(([id]) => !was.has(id)).map(([, status]) => status);
  const edited = [...was.keys()].filter((id) => now.get(id) !== was.get(id));
  if (!marked.length && !edited.length) return null;

  const name = await names(edited);
  const counts = ATTENDANCE_STATUSES.map((s) => [s, marked.filter((m) => m === s).length] as const).filter(([, n]) => n > 0);
  return [
    ...(counts.length ? [`Тэмдэглэсэн: ${counts.map(([s, n]) => `${ATTENDANCE_LABELS[s]} ${n}`).join(", ")}`] : []),
    ...(edited.length ? [`Зассан ${edited.length}: ${edited.map((id) => `${name(id)}: ${statusName(was.get(id))} → ${statusName(now.get(id))}`).join(", ")}`] : []),
  ].join(" · ");
}

/** Өдөр бүрд нэмсэн (+), хассан (−) хүмүүс: «12/28: +а/т Б.Бат, −д/а Д.Дорж» */
export async function rosterChanges(before: Map<string, string[]>, after: Map<string, string[]>): Promise<string | null> {
  const days = [...after]
    .map(([day, ids]) => {
      const old = before.get(day) ?? [];
      return { day, added: ids.filter((id) => !old.includes(id)), removed: old.filter((id) => !ids.includes(id)) };
    })
    .filter((d) => d.added.length || d.removed.length)
    .sort((a, b) => (a.day < b.day ? -1 : 1));
  if (!days.length) return null;
  const name = await names(days.flatMap((d) => [...d.added, ...d.removed]));
  return days
    .map(({ day, added, removed }) => `${day.slice(5).replace("-", "/")}: ${[...added.map((id) => `+${name(id)}`), ...removed.map((id) => `−${name(id)}`)].join(", ")}`)
    .join("; ");
}
