import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import TrainingMaterial from "@/lib/models/TrainingMaterial";
import { getSessionActor } from "@/lib/actor";
import { changedFields, logActivity, madeBy, nameOfUser } from "@/lib/activity-server";
import { canManageTraining } from "@/lib/roles";
import { isStoredFileUrl } from "@/lib/images";
import { deleteFile } from "@/lib/storage";
import { parseTrainingInput, trainingTypeLabel } from "@/lib/training";
import { trainingCategoryLabel, trainingCategoryOf } from "@/lib/training-categories";
import { warmMgl } from "@/lib/mgl/convert";

type Params = { params: Promise<{ id: string }> };

// Үйлдлийн бүртгэлд: засварласан талбарууд
const FIELDS = { title: "гарчиг", description: "тайлбар", category: "ангилал" };
const uploader = async (m: { createdBy: string; createdAt: Date }) => ({ id: m.createdBy, name: await nameOfUser(m.createdBy), at: m.createdAt });

// Хуучирсан файлыг (сервер эсвэл Blob) устгана. Амжилтгүй болсон ч үндсэн үйлдлийг зогсоохгүй.
async function deleteStoredFile(url: string | undefined) {
  if (!url || !isStoredFileUrl(url)) return;
  try {
    await deleteFile(url);
  } catch (err) {
    console.error("[training] файл устгаж чадсангүй:", url, err);
  }
}

async function findMaterial(id: string) {
  await connectToDatabase();
  try {
    return await TrainingMaterial.findById(id);
  } catch {
    return null; // буруу ObjectId
  }
}

export async function GET(_req: NextRequest, { params }: Params) {
  const material = await findMaterial((await params).id);
  if (!material) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  // createdBy (оруулсан ажилтны Clerk ID)-г нийтэд харуулахгүй
  const data = material.toObject();
  delete data.createdBy;
  return NextResponse.json({ material: data });
}

export async function PUT(req: NextRequest, { params }: Params) {
  const actor = await getSessionActor();
  if (!actor || !canManageTraining(actor.role)) {
    return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  }

  const parsed = parseTrainingInput(await req.json().catch(() => null));
  if ("error" in parsed) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const material = await findMaterial((await params).id);
  if (!material) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  const { title, description, category, url } = material;
  material.set(parsed.data);
  await material.save();
  const labels = { ...FIELDS, url: material.kind === "link" ? "холбоос" : "файл" };
  const edited = changedFields({ title, description, category: trainingCategoryOf(category), url }, material, labels);
  if (edited) {
    const renamed = title !== material.title && `Өмнөх гарчиг: ${title}`;
    await logActivity(actor, "training.edit", material.title, edited, renamed, madeBy(actor, "оруулсан", await uploader(material)));
  }
  if (url !== material.url) await deleteStoredFile(url);
  // Монгол бичгийн хувилбарыг хариу илгээсний дараа бэлдэнэ
  warmMgl([material.title, material.description ?? ""]);

  return NextResponse.json({ material });
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const actor = await getSessionActor();
  if (!actor || !canManageTraining(actor.role)) {
    return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  }

  const material = await findMaterial((await params).id);
  if (!material) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });

  await material.deleteOne();
  await logActivity(
    actor,
    "training.delete",
    material.title,
    madeBy(actor, "оруулсан", await uploader(material)),
    trainingCategoryLabel(material.category),
    `${trainingTypeLabel(material)}${material.fileName ? `: ${material.fileName}` : ""}`
  );
  await deleteStoredFile(material.url);
  return NextResponse.json({ ok: true });
}
