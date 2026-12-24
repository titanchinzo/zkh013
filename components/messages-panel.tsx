"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Phone } from "lucide-react";
import { onAppMessage } from "@/lib/desktop-client";
import { formatDateTime, formatPhone, toUbInput, todayUb } from "@/lib/hr";
import { usePolling } from "@/lib/use-polling";

// Ирсэн зурвас: сайтын «Холбоо барих» маягтаар иргэдийн илгээсэн зурвасыг унших, «Уншсан» болгох, устгах.
// Вэб хуудас (/admin/messages) болон утсан дээрх апп хоёулаа ашиглана.

type Message = {
  _id: string;
  name: string;
  email: string;
  // Үлдээсэн бол; 2026-12-24-нөөс өмнөх зурваст байхгүй
  phone?: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
};

const smallButton = "h-9 rounded-md border px-4 text-xs font-semibold disabled:opacity-50";
const replyLink =
  "inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border border-border px-3 py-1 text-sm font-semibold text-primary hover:bg-muted active:bg-muted";

/** Ирсэн цаг — өмнөх оных бол онтой нь (зурвас өөрөө устдаггүй) */
function receivedAt(iso: string) {
  const year = toUbInput(iso).slice(0, 4);
  return `${todayUb().startsWith(year) ? "" : `${year} оны `}${formatDateTime(iso)}`;
}

/** onLoad — жагсаалт ачаалагдах бүрд уншаагүй зурвасын тоо (аппын нүүр, цэсний тэмдэгт) */
export function MessagesPanel({ onLoad }: { onLoad?: (unread: number) => void }) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/messages", { cache: "no-store" }).catch(() => null);
    // Сүлжээ тасарсан үед өмнөх жагсаалтаа хэвээр үлдээнэ
    if (!res?.ok) return setError("Зурвас ачаалж чадсангүй");
    const list: Message[] = (await res.json()).messages ?? [];
    setError("");
    setMessages(list);
    onLoad?.(list.filter((m) => !m.read).length);
  }, [onLoad]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);
  // Нээлттэй байхад ирсэн зурвас өөрөө гарна; мэдэгдлийг нь дарвал шууд
  usePolling(load, 30_000);
  useEffect(() => onAppMessage((data) => void (data?.type === "open" && load())), [load]);

  async function change(m: Message, init: RequestInit) {
    setBusy(m._id);
    const res = await fetch(`/api/admin/messages/${m._id}`, init).catch(() => null);
    await load();
    setBusy("");
    // 404 — өөр хүн аль хэдийн устгасан: шинэчилсэн жагсаалтад байхгүй
    if (!res?.ok && res?.status !== 404) setError("Хадгалж чадсангүй. Дахин оролдоно уу.");
  }

  const setRead = (m: Message, read: boolean) =>
    change(m, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read }) });

  function remove(m: Message) {
    if (confirm(`${m.name}-ийн «${m.subject}» зурвасыг устгах уу?`)) change(m, { method: "DELETE" });
  }

  const unread = messages?.filter((m) => !m.read).length ?? 0;

  return (
    <div className="space-y-4">
      {unread > 0 && <p className="text-sm font-semibold text-primary">Уншаагүй: {unread}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!messages ? (
        !error && <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
      ) : messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">Зурвас ирээгүй байна.</p>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            // wrap-anywhere — иргэний бичсэн урт холбоос утасны нарийн дэлгэцээс хальж гарахгүй
            <li
              key={m._id}
              className={`space-y-2 rounded-xl border bg-card p-4 wrap-anywhere ${m.read ? "border-border" : "border-primary/60"}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold text-foreground">
                  {!m.read && <span className="mr-2 text-xs font-semibold uppercase text-primary">Шинэ</span>}
                  {m.subject}
                </p>
                <p className="text-xs text-muted-foreground">{receivedAt(m.createdAt)}</p>
              </div>
              <p className="text-sm text-muted-foreground">{m.name}</p>
              <p className="whitespace-pre-line text-sm text-foreground">{m.message}</p>
              {/* Хариулах: залгах, и-мэйл бичих */}
              <div className="flex flex-wrap gap-2">
                {m.phone && (
                  <a href={`tel:${m.phone}`} className={replyLink}>
                    <Phone className="size-3.5 shrink-0" aria-label="Залгах" />
                    {formatPhone(m.phone)}
                  </a>
                )}
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className={replyLink}>
                  <Mail className="size-3.5 shrink-0" aria-label="И-мэйл бичих" />
                  {m.email}
                </a>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setRead(m, !m.read)}
                  disabled={busy === m._id}
                  className={`${smallButton} border-border text-foreground`}
                >
                  {m.read ? "Уншаагүй болгох" : "Уншсан"}
                </button>
                <button
                  onClick={() => remove(m)}
                  disabled={busy === m._id}
                  className={`${smallButton} border-red-400/40 text-red-400`}
                >
                  Устгах
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
