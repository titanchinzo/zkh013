import "server-only";
import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import { accessOf, getSessionActor, type Actor } from "@/lib/actor";
import { connectToDatabase } from "@/lib/mongodb";
import Personnel from "@/lib/models/Personnel";
import { personnelLabel } from "@/lib/hr";
import { ROLE_LABELS, isRole, type Role } from "@/lib/roles";

// «Хэрэглэгч, эрх» хуудасны API-уудын дүрэм: админ нийтлэгч, хянагч, хүний нөөц, эрхгүй хүмүүсийг удирдана; админ эрхийг
// олгох, хасах, админыг хаах, устгахыг зөвхөн супер админ хийнэ; супер админыг өөрийг нь ч өөр хэн ч өөрчлөхгүй.

export const ONLY_SUPER_ADMIN = "Админ эрхийг зөвхөн супер админ олгож, хасна";

export const refuse = (error: string, status: number) => ({ error: NextResponse.json({ error }, { status }) });

/** Үйлдлийн бүртгэлд: эрхийн нэр («none», null — эрхгүй) */
export const roleName = (role: unknown) => (isRole(role) ? ROLE_LABELS[role] : "Эрхгүй");

/** Сайтад нэвтэрсэн админ (супер админ мөн) */
export async function requireAdminActor(): Promise<{ error: NextResponse } | { error?: undefined; me: Actor }> {
  const me = await getSessionActor();
  return me?.role === "admin" ? { me } : refuse("Зөвшөөрөлгүй", 403);
}

type Target = { id: string; role: Role; label: string };

/** Өөрчлөх гэж буй хэрэглэгч — энэ админ түүнийг өөрчилж болох эсэхийг шалгана. label — бүртгэлд: цол нэр (и-мэйл) */
export async function manageUser(
  params: Promise<{ id: string }>
): Promise<{ error: NextResponse } | { error?: undefined; me: Actor; target: Target }> {
  const admin = await requireAdminActor();
  if (admin.error) return admin;
  const { me } = admin;
  const { id } = await params;
  const client = await clerkClient();
  const user = await client.users.getUser(id).catch((err: unknown) => {
    if (isClerkAPIResponseError(err) && err.status === 404) return null;
    throw err;
  });
  if (!user) return refuse("Хэрэглэгч олдсонгүй", 404);

  const { role, superAdmin, name } = accessOf(user);
  if (id !== me.userId) {
    if (superAdmin) return refuse("Супер админы бүртгэлийг өөрчлөх боломжгүй", 403);
    if (role === "admin" && !me.superAdmin) return refuse("Админы бүртгэлийг зөвхөн супер админ өөрчилнө", 403);
  }

  await connectToDatabase();
  const person = await Personnel.findOne({ userId: id }).select("rank name").lean<{ rank: string; name: string }>();
  const email = user.primaryEmailAddress?.emailAddress ?? "";
  const shown = person ? personnelLabel(person) : name;
  return { me, target: { id, role, label: email && shown !== email ? `${shown} (${email})` : shown } };
}
