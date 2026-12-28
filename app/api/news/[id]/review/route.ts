import { NextRequest, NextResponse, after } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import News from "@/lib/models/News";
import { getActor } from "@/lib/actor";
import { logActivity, madeBy } from "@/lib/activity-server";
import { notifyAuthor } from "@/lib/news-notify";
import { announceNews } from "@/lib/content-notify";

// Хянагч (эсвэл админ) мэдээг зөвшөөрөх/татгалзах — сайтаас эсвэл утсан дээрх аппаас.
// body: { action: "approve" | "reject" }. Зохиогчийн утсанд шийдвэрийг мэдэгдэнэ; анх нийтлэгдэхэд бүх алба
// хаагчид «Шинэ мэдээ» мэдэгдэл очно.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getActor();
  if (actor?.role !== "admin" && actor?.role !== "moderator") {
    return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  }

  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const { action } = (await req.json().catch(() => null)) ?? {};

  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Буруу үйлдэл" }, { status: 400 });
  }

  await connectToDatabase();
  const news = await News.findByIdAndUpdate(
    id,
    {
      status: action === "approve" ? "published" : "rejected",
      reviewedBy: actor.userId,
      reviewedAt: new Date(),
    },
    { returnDocument: "after" }
  );

  if (!news) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const author = { id: news.authorId, name: news.authorName, at: news.createdAt };
  await logActivity(actor, action === "approve" ? "news.approve" : "news.reject", news.title, madeBy(actor, "бичсэн", author));
  if (news.authorId !== actor.userId) after(() => notifyAuthor(news, action === "approve"));
  if (action === "approve") {
    after(async () => {
      // Нэг л удаа (зэрэг хоёр зөвшөөрөл ирсэн ч) — announcedAt-ийг анх тавьсан хүсэлт мэдэгдэнэ
      const first = await News.updateOne({ _id: news._id, announcedAt: null }, { $set: { announcedAt: new Date() } });
      if (first.modifiedCount) await announceNews(news, [news.authorId, actor.userId]);
    });
  }
  return NextResponse.json({ news });
}
