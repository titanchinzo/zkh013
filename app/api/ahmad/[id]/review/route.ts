import { NextRequest, NextResponse, after } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import AhmadPost from "@/lib/models/AhmadPost";
import { ahmadViewer, postLabel, toView, type PostDoc } from "@/lib/ahmad-server";
import { logActivity, madeBy } from "@/lib/activity-server";
import { warmMgl } from "@/lib/mgl/convert";
import { announceMemory } from "@/lib/content-notify";

/** Хянагч, админ: body { action: "approve" | "reject" } — зөвшөөрвөл нийтэд гарна, буцаавал зөвхөн бичсэн хүнд харагдана */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await ahmadViewer();
  if (!viewer?.canReview) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  const action = (await req.json().catch(() => null))?.action;
  if (action !== "approve" && action !== "reject") return NextResponse.json({ error: "Буруу үйлдэл" }, { status: 400 });

  await connectToDatabase();
  const post = await AhmadPost.findById(id);
  if (!post) return NextResponse.json({ error: "Олдсонгүй" }, { status: 404 });
  // Анх нийтлэгдэж байгаа эсэх (нийтлэлээс авч дахин нийтлэхэд давтан мэдэгдэхгүй)
  const firstPublish = action === "approve" && !post.publishedAt;
  post.status = action === "approve" ? "published" : "rejected";
  post.reviewedBy = viewer.userId;
  post.reviewedAt = new Date();
  if (action === "approve" && !post.publishedAt) post.publishedAt = new Date();
  await post.save();
  const author = { id: post.author, name: post.authorName, at: post.createdAt };
  await logActivity(viewer.who, action === "approve" ? "ahmad.approve" : "ahmad.reject", postLabel(post), madeBy(viewer.who, "бичсэн", author));

  // Монгол бичгийн хувилбарыг урьдчилан бэлдэнэ
  if (action === "approve") warmMgl([post.text, post.authorName].filter(Boolean));
  // Бүх алба хаагчийн утсанд (бичсэн, зөвшөөрсөн хүнээс бусад)
  if (firstPublish) after(() => announceMemory(post, [post.author, viewer.userId]));
  return NextResponse.json({ post: toView(post.toObject() as PostDoc, viewer.userId) });
}
