import { requireSuperAdmin } from "@/lib/admin-guard";
import { ActivityPanel } from "@/components/activity-panel";

/** Супер админ: админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу хийсэн */
export default async function ActivityPage() {
  await requireSuperAdmin();
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Үйлдлийн бүртгэл</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Админ, хянагч, нийтлэгч, хүний нөөц сайт, аппад хэн, хэзээ, юу нэмж, засаж, устгасан. Зөвхөн танд харагдана, бүртгэлийг
          хэн ч засаж, устгаж чадахгүй. Хоёр жил хадгална. Хэн нэгэн юм устгавал таны утсан дээрх аппад мэдэгдэл очно.
        </p>
      </div>
      <ActivityPanel />
    </div>
  );
}
