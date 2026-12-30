import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/mongodb";
import BusWatch from "@/lib/models/BusWatch";
import Consent from "@/lib/models/Consent";
import Personnel from "@/lib/models/Personnel";
import { logActivity } from "@/lib/activity-server";
import { revokeDevices as revokeWhere } from "@/lib/device-decision";
import { manageUser, refuse, roleName } from "@/lib/user-admin";

/** Админ өөрийгөө хааж, устгаж чадахгүй; админыг зөвхөн супер админ (lib/user-admin.ts) */
async function guard(params: Promise<{ id: string }>) {
  const g = await manageUser(params);
  return !g.error && g.target.id === g.me.userId ? refuse("Өөрийгөө хааж, устгах боломжгүй", 400) : g;
}

/** Тэр хүний утсан дээрх аппыг хаана — хаагдсан, устгагдсан хүнд зарлан мэдээлэл очихгүй. Татгалзсан хүсэлтийнх нь мэдээлэл ч устна */
async function revokeDevices(userId: string, decidedBy: string) {
  await connectToDatabase();
  await revokeWhere({ userId, status: { $ne: "revoked" } }, { decidedBy, decidedAt: new Date() });
}

/** Хаах / нээх. body: { action: "ban" | "unban" } — хаагдсан хүн нэвтэрч чадахгүй, бүх нэвтрэлт нь дуусна */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const { action } = (await req.json().catch(() => null)) ?? {};
  if (action !== "ban" && action !== "unban") return NextResponse.json({ error: "Буруу үйлдэл" }, { status: 400 });

  const client = await clerkClient();
  if (action === "ban") {
    await client.users.banUser(g.target.id);
    await revokeDevices(g.target.id, g.me.userId);
  } else {
    await client.users.unbanUser(g.target.id);
  }
  await logActivity(g.me, action === "ban" ? "users.ban" : "users.unban", g.target.label, `Эрх: ${roleName(g.target.role)}`);
  return NextResponse.json({ ok: true });
}

/**
 * Устгах — алба хаагчийн бүртгэл (ирц, хуваарь) үлдэж, зөвхөн хэрэглэгчтэй холбоос нь салгагдана; өгсөн зөвшөөрөл,
 * автобусны сонгосон буудал нь хамт устна
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(params);
  if (g.error) return g.error;
  const client = await clerkClient();
  await client.users.deleteUser(g.target.id);
  await revokeDevices(g.target.id, g.me.userId);
  await Personnel.updateMany({ userId: g.target.id }, { $unset: { userId: 1 } });
  await Promise.all([Consent, BusWatch].map((model) => model.deleteMany({ userId: g.target.id })));
  await logActivity(g.me, "users.delete", g.target.label, `Эрх: ${roleName(g.target.role)}`);
  return NextResponse.json({ ok: true });
}
