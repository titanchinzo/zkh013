import type { MetadataRoute } from "next";
import { HISTORY_IDS } from "@/lib/holiday-history";
import { getPublishedNewsDates } from "@/lib/news";
import { SITE_URL } from "@/lib/site";

// Google-д сайтын бүх нийтийн хуудсыг (нүүр, мэдээ, баярын түүх) жагсааж өгнө. Шинэ мэдээ шууд орохын тулд build хийх
// үед биш, хүсэлт бүрд өгөгдлийн сангаас үүсгэнэ
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const news = await getPublishedNewsDates();
  const latest = news.length ? new Date(Math.max(...news.map((item) => item.lastModified.getTime()))) : undefined;
  return [
    { url: `${SITE_URL}/`, lastModified: latest },
    { url: `${SITE_URL}/news`, lastModified: latest },
    { url: `${SITE_URL}/ahmad` },
    ...HISTORY_IDS.map((id) => ({ url: `${SITE_URL}/bayar/${id}` })),
    ...news.map((item) => ({ url: `${SITE_URL}/news/${item.id}`, lastModified: item.lastModified })),
  ];
}
