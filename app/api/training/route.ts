import { NextRequest, NextResponse, after } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import TrainingMaterial from "@/lib/models/TrainingMaterial";
import { getSessionActor } from "@/lib/actor";
import { logActivity } from "@/lib/activity-server";
import { canManageTraining } from "@/lib/roles";
import { parseTrainingInput, trainingTypeLabel } from "@/lib/training";
import { trainingCategoryLabel } from "@/lib/training-categories";
import { warmMgl } from "@/lib/mgl/convert";
import { announceTraining } from "@/lib/content-notify";

export async function GET() {
  await connectToDatabase();
  // createdBy (оруулсан ажилтны Clerk ID)-г нийтэд харуулахгүй
  const materials = await TrainingMaterial.find().sort({ createdAt: -1 }).select("-createdBy").lean();
  return NextResponse.json({ materials });
}

export async function POST(req: NextRequest) {
  const actor = await getSessionActor();
  // Админ, нийтлэгч (сургалт бэлтгэлийг хариуцна)
  if (!actor || !canManageTraining(actor.role)) {
    return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  }

  const parsed = parseTrainingInput(await req.json().catch(() => null));
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  await connectToDatabase();
  const material = await TrainingMaterial.create({ ...parsed.data, createdBy: actor.userId });
  await logActivity(actor, "training.create", material.title, trainingCategoryLabel(material.category), trainingTypeLabel(material));
  // Монгол бичгийн хувилбарыг хариу илгээсний дараа бэлдэнэ
  warmMgl([material.title, material.description ?? ""]);
  // Бүх алба хаагчийн утсанд «Шинэ сургалтын материал» (оруулсан хүнээс бусад)
  after(() => announceTraining(material, [actor.userId]));
  return NextResponse.json({ material }, { status: 201 });
}
