import "server-only";
import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/mongodb";
import Device from "@/lib/models/Device";
import Personnel from "@/lib/models/Personnel";
import { getApprovedDevice } from "@/lib/device";
import { personnelLabel } from "@/lib/hr";
import { canReview, handlesMessages, isHrRole, isSuperAdmin, resolveRole, type Role } from "@/lib/roles";
import { hasAhmadFlag } from "@/lib/ahmad";

// Хүсэлт илгээсэн хүн — сайтад нэвтэрсэн (Clerk) эсвэл хүний нөөцийн зөвшөөрсөн утсан дээрх апп.
// Эрх нь аль алинд Clerk-ийн publicMetadata.role. Апп Clerk-ийн 7 хоногийн нэвтрэлтээс хамаардаггүй тул утасны
// эзний эрхийг Clerk-ээс серверт уншина (минут тутам шинэчилнэ).

// superAdmin — серверийн тохиргоогоор тогтоосон супер админ (role нь admin); ahmad — админы олгосон «Дурсамж» эрх (сайтын
// «Дурсамж» хэсэгт пост бичнэ)
type Access = { role: Role; superAdmin: boolean; name: string; ahmad: boolean };
type Staff = Pick<Access, "role" | "superAdmin">;
export type Actor = Access & { userId: string; via: "session" | "device" };

type ClerkUser = {
  fullName: string | null;
  publicMetadata: unknown;
  primaryEmailAddress?: { emailAddress: string } | null;
};

const ROLE_TTL_MS = 60_000;
const STAFF_TTL_MS = 5 * 60_000;
const store = globalThis as {
  __zkhUserRoles?: Map<string, Access & { at: number }>;
  __zkhStaff?: { people: Map<string, Staff>; at: number };
};
const roles = (store.__zkhUserRoles ??= new Map());

const nameOf = (user: ClerkUser) => user.fullName ?? user.primaryEmailAddress?.emailAddress ?? "Тодорхойгүй";
const roleOf = (user: ClerkUser) =>
  resolveRole(user.publicMetadata as { role?: string }, user.primaryEmailAddress?.emailAddress);

/** Clerk-ийн хэрэглэгчийн эрх, нэр */
export const accessOf = (user: ClerkUser): Access => ({
  role: roleOf(user),
  superAdmin: isSuperAdmin(user.primaryEmailAddress?.emailAddress),
  name: nameOf(user),
  ahmad: hasAhmadFlag(user.publicMetadata),
});

/** Хэрэглэгчийн эрх, нэр (кэштэй). Clerk хариу өгөхгүй бол өмнөх утгаа, байхгүй бол эрхгүй. */
export async function userRole(userId: string): Promise<Access> {
  const hit = roles.get(userId);
  if (hit && Date.now() - hit.at < ROLE_TTL_MS) return hit;
  try {
    const user = await (await clerkClient()).users.getUser(userId);
    const value = { ...accessOf(user), at: Date.now() };
    roles.set(userId, value);
    return value;
  } catch {
    return hit ?? { role: null, superAdmin: false, name: "", ahmad: false };
  }
}

/** Зөвхөн сайтад нэвтэрсэн хүн — утсан дээрх аппаар хийдэггүй үйлдэлд (хэрэглэгч, эрх, баярын дуу г.м) */
export async function getSessionActor(): Promise<Actor | null> {
  const user = await currentUser();
  return user && { ...accessOf(user), userId: user.id, via: "session" };
}

export async function getActor(): Promise<Actor | null> {
  const session = await getSessionActor();
  if (session) return session;
  const device = await getApprovedDevice();
  if (!device) return null;
  const { role, superAdmin, name, ahmad } = await userRole(device.userId);
  // Апп-д хүний нөөцийн бүртгэлийн нэр (цолтой) — Clerk-д нэр бичээгүй бол и-мэйл гарахаас сэргийлнэ
  const person = await Personnel.findOne({ userId: device.userId }).select("rank name").lean<{ rank: string; name: string }>();
  return { userId: device.userId, role, superAdmin, name: person ? personnelLabel(person) : name, ahmad, via: "device" };
}

/** Хэн бэ гэдгийг л (эрхгүйгээр, Clerk API дуудахгүй) — файлын хэсэг илгээх г.м */
export async function getActorId(): Promise<string | null> {
  const { userId } = await auth();
  return userId ?? (await getApprovedDevice())?.userId ?? null;
}

/** Эрхтэй бүх хэрэглэгч (Clerk-ээс, 5 минутын кэштэй) — мэдэгдэл хэнд илгээхийг шийдэхэд */
async function staffAccess(): Promise<Map<string, Staff>> {
  const cached = store.__zkhStaff;
  if (cached && Date.now() - cached.at < STAFF_TTL_MS) return cached.people;
  const client = await clerkClient();
  const people = new Map<string, Staff>();
  for (let offset = 0; ; offset += 500) {
    const { data } = await client.users.getUserList({ limit: 500, offset });
    for (const user of data) {
      const { role, superAdmin } = accessOf(user);
      if (role) people.set(user.id, { role, superAdmin });
    }
    if (data.length < 500) break;
  }
  store.__zkhStaff = { people, at: Date.now() };
  return people;
}

/** Эрх нь can-д таарсан, утсаа бүртгүүлсэн хүмүүс — except-ийг хасна */
async function staffWithApp(can: (who: Staff) => boolean, except?: string): Promise<string[]> {
  await connectToDatabase();
  const [staff, withApp] = await Promise.all([staffAccess(), Device.distinct("userId", { status: "approved" })]);
  return (withApp as string[]).filter((id) => {
    const who = staff.get(id);
    return id !== except && who && can(who);
  });
}

/** Хүний нөөцийн эрхтэй хүмүүс: хүний нөөц, админ */
export const hrStaffIds = (except?: string) => staffWithApp((who) => isHrRole(who.role), except);

/** Мэдээ хянах эрхтэй хүмүүс: хянагч, админ */
export const newsReviewerIds = (except?: string) => staffWithApp((who) => canReview(who.role), except);

/** Сайтаар ирсэн зурвасыг хариуцдаг хүмүүс: админ, хүний нөөц, нийтлэгч */
export const messageStaffIds = () => staffWithApp((who) => handlesMessages(who.role));

/** Супер админ — үйлдлийн бүртгэлийн мэдэгдэл */
export const superAdminIds = (except?: string) => staffWithApp((who) => who.superAdmin, except);
