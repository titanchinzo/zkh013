import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { CONTACT } from "@/lib/contact";

// Google-ээр нэвтрэх (OAuth) болон Google Auth Platform-д заавал шаардагддаг нууцлалын бодлого. Энгийн, бодит
// хувь хүний мэдээлэл агуулахгүй — зөвхөн ямар мэдээлэл цуглуулж, хэрхэн ашигладгийг ерөнхийд нь тайлбарлана.
export const metadata: Metadata = {
  title: "Нууцлалын бодлого",
  description: "Зэвсэгт хүчний 013 дугаар ангийн дотоод аппын нууцлалын бодлого — ямар мэдээлэл цуглуулж, хэрхэн хамгаалдаг тухай.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a0f0a" };

const UPDATED = "2026-12-28";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Link href="/" className="text-sm text-muted-foreground hover:text-primary">
          ← Нүүр хуудас
        </Link>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground">Нууцлалын бодлого</h1>
          <p className="text-sm text-muted-foreground">Зэвсэгт хүчний 013 дугаар анги · Дотоод апп (unit013.mn)</p>
        </div>

        <section className="space-y-3 text-sm text-foreground">
          <p>
            Энэ апп нь Зэвсэгт хүчний 013 дугаар ангийн алба хаагчдад зориулсан дотоод хэрэгцээний систем юм. Зөвхөн
            хүний нөөцийн зөвшөөрөлтэй алба хаагчид ашиглана. Энэхүү бодлого нь ямар мэдээлэл цуглуулж, хэрхэн
            ашиглаж, хамгаалдгийг тайлбарлана.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-foreground">Цуглуулдаг мэдээлэл</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>
              <span className="text-foreground">Нэвтрэлт:</span> Google эсвэл и-мэйлээр нэвтрэхэд таны нэр, и-мэйл
              хаягийг (Google-ээс ирэх үндсэн мэдээлэл) л авна. Бид таны Google-ийн нууц үг, бусад өгөгдлийг хардаггүй.
            </li>
            <li>
              <span className="text-foreground">Бүртгэл:</span> цол, овог нэр, албан тушаал, утасны дугаар — алба
              хаагчийн бүртгэлд.
            </li>
            <li>
              <span className="text-foreground">Төхөөрөмж:</span> аппаа суулгасан утас, компьютерийг таних техникийн
              мэдээлэл (мэдэгдэл илгээх, аппын аюулгүй байдалд).
            </li>
            <li>
              <span className="text-foreground">Чат:</span> алба хаагчид хоорондын зурвас, файл нь төхөөрөмж дээр
              төгсгөлөөс төгсгөл хүртэл шифрлэгдэнэ — сервер агуулгыг нь уншиж чадахгүй.
            </li>
            <li>
              <span className="text-foreground">Сайтын «Холбоо барих»:</span> таны бичсэн нэр, и-мэйл, утасны дугаар
              (заавал биш), зурвас — зөвхөн танд хариу өгөхөд. Үүнийг хариуцсан алба хаагчид л уншина.
            </li>
            <li>
              <span className="text-foreground">Үйлдлийн бүртгэл:</span> сайт, аппын мэдээлэл, бүртгэлийг хариуцдаг алба
              хаагчид юу нэмж, засаж, устгасан нь нэр, цагтайгаа хадгалагдана. Үүнийг зөвхөн супер админ харна, 2 жилийн
              дараа устна.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-foreground">Хэрхэн ашигладаг</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            <li>Алба хаагчдыг таньж нэвтрүүлэх, аппын эрхийг тогтоох.</li>
            <li>Зарлан мэдээлэл, харуул манааны хуваарь, сургалт, алба хаагчид хоорондын чат зэрэг дотоод үйл ажиллагаа.</li>
            <li>Мэдэгдэл (push) илгээх.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-foreground">Хэнд дамжуулдаг</h2>
          <p className="text-sm text-muted-foreground">
            Таны мэдээллийг гуравдагч этгээдэд зарж, сурталчилгаанд ашигладаггүй. Зөвхөн ангийн дотоод хэрэгцээнд,
            эрх бүхий алба хаагчид л хандана. Нэвтрэлтийг Google болон Clerk (нэвтрэлтийн үйлчилгээ) дамжуулна.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-foreground">Хамгаалалт, хадгалалт</h2>
          <p className="text-sm text-muted-foreground">
            Мэдээлэл ангийн сервер дээр хандалт хязгаарлагдсан байдлаар хадгалагдана. Чатын зурвас, файл шифрлэгдэж
            явдаг тул зөвхөн илгээгч, хүлээн авагч уншина. Алба хаагчийн бүртгэлийг хүний нөөц хариуцна; аппаа устгах,
            төхөөрөмжийг хүчингүй болгоход тухайн төхөөрөмж дээрх мэдээлэл арилна.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-bold text-foreground">Холбоо барих</h2>
          <p className="text-sm text-muted-foreground">
            Нууцлалтай холбоотой асуулт байвал{" "}
            <a href={`mailto:${CONTACT.email}`} className="text-primary hover:underline">
              {CONTACT.email}
            </a>{" "}
            хаягаар хандана уу.
          </p>
        </section>

        <p className="text-xs text-muted-foreground">Сүүлд шинэчилсэн: {UPDATED}</p>
      </div>
    </main>
  );
}
