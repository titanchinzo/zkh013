import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { logActivity } from "@/lib/activity-server";
import { isRole } from "@/lib/roles";
import { ONLY_SUPER_ADMIN, manageUser, roleName } from "@/lib/user-admin";

/** Эрхийг солих. body: { role } — "none" бол эрхгүй. Админ эрхийг зөвхөн супер админ олгож, хасна */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await manageUser(params);
  if (g.error) return g.error;
  const newRole = (await req.json().catch(() => null))?.role;

  if (newRole !== "none" && !isRole(newRole)) {
    return NextResponse.json({ error: "Буруу role" }, { status: 400 });
  }
  // Админ өөрийн эрхийг андуурч хасаад самбараас гарахгүйн тулд
  if (g.target.id === g.me.userId) {
    return NextResponse.json({ error: "Өөрийн эрхийг өөрчлөх боломжгүй" }, { status: 400 });
  }
  if (newRole === "admin" && !g.me.superAdmin) return NextResponse.json({ error: ONLY_SUPER_ADMIN }, { status: 403 });

  const client = await clerkClient();
  await client.users.updateUserMetadata(g.target.id, {
    publicMetadata: { role: newRole === "none" ? null : newRole },
  });
  await logActivity(g.me, "users.role", g.target.label, `${roleName(g.target.role)} → ${roleName(newRole)}`);

  return NextResponse.json({ ok: true });
}
