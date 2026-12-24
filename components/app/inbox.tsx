"use client";

import { useCallback } from "react";
import { Mail } from "lucide-react";
import { Screen } from "@/components/app/screen";
import { MessagesPanel } from "@/components/messages-panel";
import { MESSAGES_TAG } from "@/lib/contact";
import { closeNotifications } from "@/lib/notifications";

// Утсан дээрх апп (админ, хүний нөөц, нийтлэгч): сайтын «Холбоо барих»-аар ирсэн зурвас. Шинэ зурвас ирэхэд мэдэгдэл очиж
// (lib/message-notify.ts), дарахад энэ дэлгэц нээгдэнэ (/app?inbox=1).

/** «Нүүр» дээрх мөр — уншаагүй зурвас байвал тодорно */
export function InboxCard({ unread, onOpen }: { unread: number; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left hover:bg-muted active:bg-muted ${
        unread > 0 ? "border-primary/50 bg-primary/10" : "border-border bg-card"
      }`}
    >
      <Mail className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 font-semibold text-foreground">
        Ирсэн зурвас
        <span className="block text-xs font-normal text-muted-foreground">
          {unread > 0 ? `Сайтаас ирсэн ${unread} зурвас уншаагүй байна` : "Сайтын «Холбоо барих»-аар ирсэн зурвас"}
        </span>
      </span>
      {unread > 0 && (
        <span className="shrink-0 rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white" aria-hidden>
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
}

export function InboxScreen({ onBack, onUnread }: { onBack: () => void; onUnread: (count: number) => void }) {
  const onLoad = useCallback(
    (unread: number) => {
      onUnread(unread);
      // Зурвасууд дэлгэц дээр гарсан тул мэдэгдэл нь утсан дээр үлдэх хэрэггүй
      closeNotifications(MESSAGES_TAG);
    },
    [onUnread]
  );
  return (
    <Screen title="Ирсэн зурвас" onBack={onBack}>
      <p className="text-xs text-muted-foreground">
        Сайтын «Холбоо барих»-аар ирсэн зурвас. Хариуг утас (үлдээсэн бол), и-мэйл дээр нь дарж өгнө. Нэг хүн «Уншсан»
        болгоход хариуцсан бүх хүнд уншсан гэж харагдана.
      </p>
      <MessagesPanel onLoad={onLoad} />
    </Screen>
  );
}
