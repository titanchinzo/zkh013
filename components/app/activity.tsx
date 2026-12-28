"use client";

import { History } from "lucide-react";
import { ActivityPanel } from "@/components/activity-panel";
import { Screen } from "@/components/app/screen";

// Утсан дээрх апп (зөвхөн супер админ): админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу хийсэн (/app?activity=1).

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

export function ActivityScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen title="Үйлдлийн бүртгэл" onBack={onBack}>
      <p className="text-xs text-muted-foreground">
        Админ, хянагч, нийтлэгч, хүний нөөц хэн, хэзээ, юу нэмж, засаж, устгасан. Зөвхөн танд харагдана.
      </p>
      <ActivityPanel />
    </Screen>
  );
}
