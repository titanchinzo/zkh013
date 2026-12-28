import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { accessOf } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { personnelLabel } from "@/lib/hr";
import { clerkErrorMessage, parseEmail } from "@/lib/invite";
import { connectToDatabase } from "@/lib/mongodb";
import Personnel from "@/lib/models/Personnel";
import { isRole } from "@/lib/roles";
import { ONLY_SUPER_ADMIN, requireAdminActor, roleName } from "@/lib/user-admin";

type PersonDoc = { userId: string; rank: string; name: string; position?: string; group?: string; active: boolean };

/**
 * Хэрэглэгчид, хүлээгдэж буй урилгууд. Нэр нь алба хаагчийн бүртгэлээс (цол, нэр — хүний нөөцийн бичсэнээр); бүртгэлгүй
 * (утсаа бүртгүүлээгүй) хүнийх Clerk-ийн нэрээр. unit — бүлэг эсвэл албан тушаал. locked — эрхийг нь солих, хаах, устгах
 * боломжгүй (өөрөө, супер админ; админыг зөвхөн супер админ). canGrantAdmin — админ эрх олгож болох эсэх (супер админ).
 */
export async function GET() {
  const admin = await requireAdminActor();
  if (admin.error) return admin.error;
  const { me } = admin;

  const client = await clerkClient();
  const [{ data }, { data: pending }] = await Promise.all([
    client.users.getUserList({ limit: 500, orderBy: "-created_at" }),
    client.invitations.getInvitationList({ status: "pending", limit: 100 }),
  ]);

  await connectToDatabase();
  const people = await Personnel.find({ userId: { $in: data.map((u) => u.id) } })
    .select("userId rank name position group active")
    .lean<PersonDoc[]>();
  const personOf = new Map(people.map((p) => [p.userId, p]));

  const users = data.map((u) => {
    const person = personOf.get(u.id);
    const { role, superAdmin, ahmad } = accessOf(u);
    const isMe = u.id === me.userId;
    return {
      id: u.id,
      name: person ? personnelLabel(person) : (u.fullName ?? u.username ?? ""),
      unit: person ? person.group || person.position || "" : "",
      registered: Boolean(person),
      inactive: Boolean(person && !person.active),
      email: u.primaryEmailAddress?.emailAddress ?? "",
      role,
      superAdmin,
      ahmad,
      banned: u.banned,
      lastSignInAt: u.lastSignInAt,
      isMe,
      locked: isMe || superAdmin || (role === "admin" && !me.superAdmin),
    };
  });

  // Урилга илгээсэн боловч хараахан бүртгүүлээгүй хүмүүс
  const invitations = pending.map((inv) => {
    const invitedRole = inv.publicMetadata?.role;
    const role = isRole(invitedRole) ? invitedRole : null;
    return { id: inv.id, email: inv.emailAddress, role, createdAt: inv.createdAt, locked: role === "admin" && !me.superAdmin };
  });

  return NextResponse.json({ users, invitations, canGrantAdmin: me.superAdmin });
}

/**
 * Хэрэглэгчийг шууд нэмнэ (урилгагүй). body: { email, role } — role "none" бол эрхгүй (утасны апп ашиглагч).
 * Нууц үг шаардахгүй: тэр хүн /app дээр «Нэвтрэх» дараад и-мэйлээ бичиж, ирсэн кодоор нэвтэрч, бүртгэлээ шууд
 * үүсгэнэ (админ нэмсэн тул хүний нөөцийн зөвшөөрөл хэрэггүй). Админ эрхтэй хүнийг зөвхөн супер админ нэмнэ.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdminActor();
  if (admin.error) return admin.error;
  const { me } = admin;
  const body = await req.json().catch(() => null);
  const email = parseEmail(body?.email);
  if (!email) return NextResponse.json({ error: "И-мэйл хаяг буруу байна." }, { status: 400 });
  if (body?.role !== "none" && !isRole(body?.role)) {
    return NextResponse.json({ error: "Эрхээ сонгоно уу." }, { status: 400 });
  }
  if (body.role === "admin" && !me.superAdmin) return NextResponse.json({ error: ONLY_SUPER_ADMIN }, { status: 403 });

  const invitedBy = me.userId;
  const client = await clerkClient();
  try {
    await client.users.createUser({
      emailAddress: [email],
      publicMetadata: body.role === "none" ? { invitedBy } : { role: body.role, invitedBy },
      skipPasswordRequirement: true,
    });
  } catch (err) {
    const error = clerkErrorMessage(err, "Хэрэглэгч нэмж чадсангүй");
    if (error) return NextResponse.json({ error }, { status: 400 });
    throw err;
  }
  await logActivity(me, "users.create", email, `Эрх: ${roleName(body.role)}`);
  return NextResponse.json({ ok: true }, { status: 201 });
}
