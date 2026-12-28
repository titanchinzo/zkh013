import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { logActivity } from "@/lib/activity-server";
import { ONLY_SUPER_ADMIN, requireAdminActor, roleName } from "@/lib/user-admin";

// Илгээсэн урилгыг цуцална — холбоос нь ажиллахаа болино
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminActor();
  if (admin.error) return admin.error;

  const { id } = await params;
  const client = await clerkClient();
  const { data } = await client.invitations.getInvitationList({ status: "pending", limit: 500 });
  const invitation = data.find((inv) => inv.id === id);
  if (!invitation) return NextResponse.json({ error: "Урилга олдсонгүй" }, { status: 404 });
  const role = invitation.publicMetadata?.role;
  if (role === "admin" && !admin.me.superAdmin) return NextResponse.json({ error: ONLY_SUPER_ADMIN }, { status: 403 });
  await client.invitations.revokeInvitation(id);
  await logActivity(admin.me, "users.uninvite", invitation.emailAddress, `Эрх: ${roleName(role)}`);
  return NextResponse.json({ ok: true });
}
