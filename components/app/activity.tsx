"use client";

import { History } from "lucide-react";
import { ActivityPanel } from "@/components/activity-panel";
import { Screen } from "@/components/app/screen";
import { REMOVED_TAG } from "@/lib/activity";
import { closeNotifications } from "@/lib/notifications";

// Утсан дээрх апп (зөвхөн супер админ): админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу хийсэн (/app?activity=1). Хэн нэгэн
// юм устгахад мэдэгдэл очиж (lib/activity-server.ts), дарахад зөвхөн устгасан үйлдлүүд нээгдэнэ (/app?activity=removed).

/** «Нүүр» дээрх мөр. today — өнөөдөр бүртгэгдсэн үйлдлийн тоо */
export function ActivityCard({ today, onOpen }: { today: number; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-muted active:bg-muted"
    >
      <History className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 font-semibold text-foreground">
        Үйлдлийн бүртгэл
        <span className="block text-xs font-normal text-muted-foreground">
          {today > 0 ? `Өнөөдөр ${today} үйлдэл` : "Хэн, хэзээ, юу нэмж, засаж, устгасан"}
        </span>
      </span>
    </button>
  );
}

// Бүртгэл дэлгэц дээр гарсан тул мэдэгдэл нь утсан дээр үлдэх хэрэггүй
const clearNotifications = () => closeNotifications(REMOVED_TAG);

export function ActivityScreen({ onlyRemoved, onBack }: { onlyRemoved: boolean; onBack: () => void }) {
  return (
    <Screen title="Үйлдлийн бүртгэл" onBack={onBack}>
      <p className="text-xs text-muted-foreground">
        Админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу нэмж, засаж, устгасан. Зөвхөн танд харагдана. Хэн нэгэн юм
        устгавал танд мэдэгдэл очно.
      </p>
      <ActivityPanel onlyRemoved={onlyRemoved} onSeen={clearNotifications} />
    </Screen>
  );
}
