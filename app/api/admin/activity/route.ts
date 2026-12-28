import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Activity from "@/lib/models/Activity";
import { getActor } from "@/lib/actor";
import { activityIds, isActivityArea, type ActivityId, type ActivityView } from "@/lib/activity";

const PAGE = 50;

type Doc = Omit<ActivityView, "id" | "at" | "action"> & { _id: unknown; action: ActivityId; createdAt: Date };

/**
 * Үйлдлийн бүртгэл, шинэ нь эхэндээ — зөвхөн супер админ (сайтаас эсвэл утсан дээрх аппаас). ?who=<userId>, ?area=<хэсэг>,
 * ?removed=1 (зөвхөн устгасан), ?before=<id> (цааш нь). people — бүртгэлд байгаа хүмүүс, сүүлийн нэр, эрхээрээ (эхний
 * хуудсанд). Засах, устгах зам байхгүй.
 */
export async function GET(req: NextRequest) {
  if (!(await getActor())?.superAdmin) return NextResponse.json({ error: "Зөвшөөрөлгүй" }, { status: 403 });
  const query = req.nextUrl.searchParams;
  const who = query.get("who");
  const area = query.get("area");
  const before = query.get("before");
  if (before && !isValidObjectId(before)) return NextResponse.json({ error: "Буруу хүсэлт" }, { status: 400 });

  await connectToDatabase();
  const actions = activityIds(isActivityArea(area) ? area : null, query.get("removed") === "1");
  const [docs, people] = await Promise.all([
    Activity.find({
      ...(who ? { userId: who } : {}),
      ...(actions ? { action: { $in: actions } } : {}),
      ...(before ? { _id: { $lt: before } } : {}),
    })
      .sort({ _id: -1 })
      .limit(PAGE + 1)
      .lean<Doc[]>(),
    before
      ? null
      : Activity.aggregate<{ _id: string; name: string; role: string }>([
          { $sort: { userId: 1, _id: -1 } },
          { $group: { _id: "$userId", name: { $first: "$name" }, role: { $first: "$role" } } },
        ]),
  ]);

  const items: ActivityView[] = docs.slice(0, PAGE).map(({ _id, createdAt, ...d }) => ({ ...d, id: String(_id), at: createdAt.toISOString() }));
  return NextResponse.json({
    items,
    more: docs.length > PAGE,
    ...(people ? { people: people.map((p) => ({ id: p._id, name: p.name, role: p.role })).sort((a, b) => a.name.localeCompare(b.name, "mn")) } : {}),
  });
}
