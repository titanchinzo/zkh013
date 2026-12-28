import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { isSuperAdmin, resolveRole, type Role } from "@/lib/roles";

/** Сайтад нэвтэрсэн хүний эрх, супер админ эсэх */
export async function getCurrentAccess(): Promise<{ role: Role; superAdmin: boolean }> {
  const user = await currentUser();
  if (!user) return { role: null, superAdmin: false };
  const email = user.primaryEmailAddress?.emailAddress ?? null;
  return { role: resolveRole(user.publicMetadata as { role?: string }, email), superAdmin: isSuperAdmin(email) };
}

export async function getCurrentRole(): Promise<Role> {
  return (await getCurrentAccess()).role;
}
