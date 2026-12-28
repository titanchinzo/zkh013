import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { logActivity } from "@/lib/activity-server";
import { manageUser } from "@/lib/user-admin";

/**
 * Админ: «Дурсамж» эрх олгох / хасах. body: { ahmad: boolean } — сайтын «Дурсамж» хэсэгт пост бичнэ (хянагч зөвшөөрнө).
 * Clerk-ийн publicMetadata-д бусад утгыг (role г.м) хэвээр үлдээж нэмнэ (null бол хасна).
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await manageUser(params);
  if (g.error) return g.error;
  const ahmad = (await req.json().catch(() => null))?.ahmad;
  if (typeof ahmad !== "boolean") return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });

  const client = await clerkClient();
  await client.users.updateUserMetadata(g.target.id, { publicMetadata: { ahmad: ahmad ? true : null } });
  await logActivity(g.me, ahmad ? "users.ahmad-on" : "users.ahmad-off", g.target.label);
  return NextResponse.json({ ok: true });
}
