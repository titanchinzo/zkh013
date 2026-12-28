import { NextRequest, NextResponse } from "next/server";
import { logActivity } from "@/lib/activity-server";
import { parseEmail, sendInvitation } from "@/lib/invite";
import { isRole } from "@/lib/roles";
import { ONLY_SUPER_ADMIN, requireAdminActor, roleName } from "@/lib/user-admin";

/**
 * И-мэйлээр урилга илгээнэ. body: { email, role } — role "none" бол эрхгүй.
 * Урилгын холбоосоор бүртгүүлсэн хүн сонгосон эрхтэйгээ нэвтэрч, /app дээр бүртгэлээ шууд үүсгэнэ. Админ эрхтэй урилгыг
 * зөвхөн супер админ илгээнэ.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdminActor();
  if (admin.error) return admin.error;
  const { me } = admin;

  const body = await req.json().catch(() => null);
  const email = parseEmail(body?.email);
  if (!email) return NextResponse.json({ error: "И-мэйл хаяг буруу байна." }, { status: 400 });
  // "none" — эрхгүй (зөвхөн утасны апп ашиглана)
  if (body?.role !== "none" && !isRole(body?.role)) {
    return NextResponse.json({ error: "Эрхээ сонгоно уу." }, { status: 400 });
  }

  if (body.role === "admin" && !me.superAdmin) return NextResponse.json({ error: ONLY_SUPER_ADMIN }, { status: 403 });

  const invitedBy = me.userId;
  const result = await sendInvitation(email, body.role === "none" ? { invitedBy } : { role: body.role, invitedBy });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  await logActivity(me, "users.invite", email, `Эрх: ${roleName(body.role)}`);
  return NextResponse.json({ ok: true }, { status: 201 });
}
