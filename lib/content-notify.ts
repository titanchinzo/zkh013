import "server-only";
import { pushToDevices, type PushPayload } from "@/lib/push";
import { trainingCategoryLabel, trainingCategoryOf } from "@/lib/training-categories";

// Шинэ контент — нийтлэгдсэн мэдээ, сургалтын материал, «Дурсамж» пост — бүх алба хаагчийн утсанд (зөвшөөрөгдсөн,
// мэдэгдэл асаасан утас). Оруулсан, зөвшөөрсөн хүнд илгээхгүй. Дарахад апп дотор тухайн зүйл нээгдэнэ.
// Мэдэгдэл асаагаагүй хүнд апп-ын дээд хэсэгт байнгын сануулга гарна (components/app/alert-app.tsx PushBanner).

async function announce(payload: PushPayload, exclude: (string | null | undefined)[]) {
  try {
    const skip = [...new Set(exclude.filter((id): id is string => Boolean(id)))];
    await pushToDevices(payload, undefined, undefined, { exclude: skip });
  } catch (err) {
    console.error("[notify] шинэ контентын мэдэгдэл илгээж чадсангүй:", payload.tag, err);
  }
}

/** Мэдээ анх нийтлэгдэхэд (дахин хянагдаж зөвшөөрөгдөхөд биш — News.announcedAt) */
export function announceNews(news: { _id: unknown; title: string }, exclude: (string | null | undefined)[]) {
  const id = String(news._id);
  return announce({ title: "Шинэ мэдээ", body: news.title, url: `/app?news=${id}`, tag: `news-${id}`, kind: "news" }, exclude);
}

/** Шинэ сургалтын материал — дарахад апп-ын «Сургалт»-д тухайн ангилал нээгдэнэ */
export function announceTraining(
  material: { _id: unknown; title: string; category?: string | null; kind: string },
  exclude: (string | null | undefined)[]
) {
  const id = String(material._id);
  const category = trainingCategoryOf(material.category);
  return announce(
    {
      title: material.kind === "video" ? "Шинэ сургалтын бичлэг" : "Шинэ сургалтын материал",
      body: `${trainingCategoryLabel(material.category)} · ${material.title}`,
      url: category ? `/app?tab=training&cat=${category}` : "/app?tab=training",
      tag: `training-${id}`,
      kind: "news",
    },
    exclude
  );
}

/** «Дурсамж» пост анх нийтлэгдэхэд — дарахад апп-ын «Сайт»-д /ahmad нээгдэнэ */
export function announceMemory(
  post: { _id: unknown; authorName: string; text?: string | null },
  exclude: (string | null | undefined)[]
) {
  const id = String(post._id);
  const text = post.text?.trim();
  return announce(
    {
      title: "Дурсамж",
      body: `${post.authorName}: ${text ? (text.length > 100 ? `${text.slice(0, 100)}…` : text) : "шинэ зураг"}`,
      url: "/app?tab=news&page=/ahmad",
      tag: `ahmad-${id}`,
      kind: "news",
    },
    exclude
  );
}
