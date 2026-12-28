import { NextRequest, NextResponse } from "next/server";
import { getSessionActor } from "@/lib/actor";
import { logActivity, madeBy, nameOfUser } from "@/lib/activity-server";
import { isHrRole } from "@/lib/roles";
import { pendingPersonnelInvitations, revokeInvitation } from "@/lib/invitation-list";

/** Алба хаагчид илгээсэн урилгыг цуцлах (эрхтэй ажилтны урилгыг зөвхөн админ цуцална) */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await getSessionActor();
  if (!me || !isHrRole(me.role)) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  const invitation = (await pendingPersonnelInvitations()).find((inv) => inv.id === id);
  if (!invitation) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  await revokeInvitation(id);
  const sender = { id: invitation.invitedBy, name: await nameOfUser(invitation.invitedBy), at: new Date(invitation.createdAt) };
  await logActivity(me, "personnel.uninvite", invitation.email, madeBy(me, "илгээсэн", sender));
  return NextResponse.json({ ok: true });
}
