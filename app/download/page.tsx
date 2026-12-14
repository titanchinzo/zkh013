import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { BellRing, CalendarCheck, Download, Laptop, Siren, Smartphone } from "lucide-react";
import { DownloadSection } from "@/components/app/download-section";
import { ANDROID_APP } from "@/lib/android-app";
import { DESKTOP_APP } from "@/lib/desktop-app";

export const metadata: Metadata = {
  title: "Апп татах",
  description: "Зэвсэгт хүчний 013 дугаар ангийн алба хаагчдын «Зарлан мэдээлэх» апп — утас, компьютерт суулгах заавар.",
  alternates: { canonical: "/download" },
};

export const viewport: Viewport = { themeColor: "#0a0f0a" };

const FEATURES = [
  { icon: BellRing, text: "Зарлан мэдээлэл утсанд тань мэдэгдлээр шууд ирнэ" },
  { icon: CalendarCheck, text: "Өөрийн харуул, манааны хуваарийг харна" },
  ...(ANDROID_APP.released
    ? [{ icon: Siren, text: "Улаан дохио: Android апп дээр утасны дуу хаалттай ч сэрүүлгийн дуугаар дуугарна" }]
    : []),
  { icon: Smartphone, text: "Үнэгүй — App Store, Play Store хэрэггүй, сайтаас шууд суулгана" },
];

const AFTER_INSTALL = [
  "Суулгасан аппаа нээж, и-мэйлээрээ нэвтэрнэ (анх удаа бол «Шинээр бүртгүүлэх»).",
  "Цолоо сонгож, овог нэр, утасны дугаараа бичээд «Хүсэлт илгээх» дарна.",
  "Хүний нөөц таны утсыг зөвшөөрнө.",
  "Апп дээрх «Мэдэгдэл асаах» товчийг дарна.",
];

const DESKTOP_STEPS = [
  "Суулгасан «013 анги» аппаа нээж «Хөтчөөр нэвтрэх» дарна (хөтөч дээрээ нэвтэрсэн бол нэг товшилт) — эсвэл и-мэйлээрээ.",
  "«Хүсэлт илгээх» дарна — утсаараа бүртгүүлсэн бол мэдээллээ дахин бичихгүй.",
  "Хүний нөөц таны компьютерийг зөвшөөрнө (админ, хүний нөөцийнх шууд идэвхжинэ).",
  "Энэ компьютер дээрх аппаа хамгаалах 6 оронтой PIN тохируулна.",
];

const downloadButton =
  "flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-4 font-semibold text-primary-foreground";

/** Компьютерийн апп (Windows, Ubuntu) — суулгах файлыг серверт байршуулсны дараа (lib/desktop-app.ts released) */
function ComputerSection() {
  return (
    <section id="computer" className="scroll-mt-6 space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-3">
        <Laptop className="size-6 text-primary" aria-hidden />
        <div>
          <h2 className="font-bold text-foreground">Компьютерийн апп</h2>
          <p className="text-xs text-muted-foreground">Windows 10, 11 · Ubuntu 22.04, 24.04 · хувилбар {DESKTOP_APP.version}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Алба хаагчид хоорондоо компьютерээсээ чатлана: зурвас, файл утас, компьютер хоёуланд тань ирнэ. Апп хаалттай ч
        (цагны дэргэдэх дүрс) зарлан мэдээлэл, шинэ зурвасын мэдэгдэл ирнэ.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <a href={DESKTOP_APP.windows} download className={downloadButton}>
          <Download className="size-4" aria-hidden />
          Windows-д татах (.exe)
        </a>
        <a href={DESKTOP_APP.linux} download className={downloadButton}>
          <Download className="size-4" aria-hidden />
          Ubuntu-д татах (.deb)
        </a>
      </div>
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          <b className="text-foreground">Windows:</b> татсан файлаа нээнэ. «Windows protected your PC» гэж гарвал{" "}
          <b className="text-foreground">More info</b> → <b className="text-foreground">Run anyway</b> дарна. Админы эрх
          хэрэггүй.
        </p>
        <p>
          <b className="text-foreground">Ubuntu:</b> Downloads хавтсандаа Terminal нээгээд:
        </p>
        <pre className="overflow-x-auto rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground">
          sudo apt install ./{DESKTOP_APP.linux.split("/").pop()}
        </pre>
      </div>
      <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
        {DESKTOP_STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

// Алба хаагчдад зориулсан аппыг татах хуудас — сайтын цэсний «Апп татах»-аас орно
export default function DownloadPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        <Link href="/" className="text-sm text-muted-foreground hover:text-primary">
          ← Нүүр хуудас
        </Link>

        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-start">
          <section className="space-y-6">
            <div className="flex items-center gap-4">
              <Image
                src="/app-icon-192.png"
                alt=""
                width={72}
                height={72}
                priority
              />
              <div>
                <h1 className="text-2xl font-bold text-foreground">Апп татах</h1>
                <p className="text-sm text-muted-foreground">013 анги — Зарлан мэдээлэх</p>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              Зэвсэгт хүчний 013 дугаар ангийн алба хаагчдад зориулсан апп. Хүний нөөцийн зөвшөөрөлтэй хүн ашиглана.
            </p>

            <ul className="space-y-3">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm text-foreground">
                  <Icon className="w-5 h-5 text-primary shrink-0" />
                  {text}
                </li>
              ))}
            </ul>

            <div className="rounded-xl border border-border bg-card p-4">
              <DownloadSection />
            </div>
          </section>

          <aside className="hidden md:block rounded-xl border border-border bg-card p-4 text-center space-y-3 w-56">
            <Image src="/app-qr.png" alt="unit013.mn/download хаягийн QR код" width={192} height={192} className="mx-auto rounded-md" />
            <p className="text-xs text-muted-foreground">Компьютерээс нээсэн бол утасныхаа камераар уншуулна</p>
            <p className="text-xs text-foreground font-mono">unit013.mn/download</p>
          </aside>
        </div>

        <section className="space-y-3">
          <h2 className="font-bold text-foreground">Суулгасны дараа</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm text-muted-foreground">
            {AFTER_INSTALL.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">
            Нэг хүн нэг утас, нэг компьютер ашиглана. Солих, гээх үед хүний нөөцөд хандана.
          </p>
        </section>

        {DESKTOP_APP.released && <ComputerSection />}
      </div>
    </main>
  );
}
