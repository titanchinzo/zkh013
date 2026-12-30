import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { PrivacyPolicy } from "@/components/privacy-policy";

// Нууцлалын бодлого (бичвэр нь components/privacy-policy.tsx — аппад мөн харагдана). «Дурсамж», «Холбоо барих»,
// нэвтрэх хуудас, footer болон Google Auth Platform (Google-ээр нэвтрэх) энэ хаягийг заадаг.
export const metadata: Metadata = {
  title: "Нууцлалын бодлого",
  description: "Зэвсэгт хүчний 013 дугаар ангийн сайт, дотоод апп ямар мэдээлэл хадгалж, хэрхэн ашиглаж, хамгаалдаг тухай.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a0f0a" };

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Link href="/" className="text-sm text-muted-foreground hover:text-primary">
          ← Нүүр хуудас
        </Link>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground">Нууцлалын бодлого</h1>
          <p className="text-sm text-muted-foreground">Зэвсэгт хүчний 013 дугаар анги · unit013.mn сайт, дотоод апп</p>
        </div>
        <PrivacyPolicy />
      </div>
    </main>
  );
}
