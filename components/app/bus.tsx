"use client";

import { useCallback, useEffect, useState } from "react";
import { Bus, ChevronRight } from "lucide-react";
import { Screen } from "@/components/app/screen";
import { BusMap } from "@/components/app/bus-map";
import { busStatus, busStatusLine, type BusStatus, type BusView } from "@/lib/bus-shared";
import { formatDateTime } from "@/lib/hr";
import { usePolling } from "@/lib/use-polling";

// Ангийн автобусны байршил: «Нүүр» дээр автобус бүрийн төлөв (?bus=<id> — газрын зураг). Байршлыг автобусанд
// суурилуулсан GPS төхөөрөмж илгээнэ (app/api/bus/[token]); хүний нөөц /admin/bus-аас автобус нэмнэ.

const STATUS_COLOR: Record<BusStatus, string> = {
  moving: "text-primary",
  stopped: "text-sky-400",
  offline: "text-muted-foreground",
  none: "text-muted-foreground",
};

function useBuses(ms: number, enabled = true) {
  const [buses, setBuses] = useState<BusView[] | null>(null);
  // Хэдэн минутын өмнө гэдгийг тооцох цаг — хариу ирэх бүрд шинэчилнэ
  const [now, setNow] = useState(0);
  const load = useCallback(async () => {
    const res = await fetch("/api/app/bus", { cache: "no-store" }).catch(() => null);
    // Сүлжээ тасарсан үед өмнөх байршлаа хэвээр үлдээнэ
    if (!res?.ok) return;
    setBuses((await res.json()).buses);
    setNow(Date.now());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    if (enabled) load();
  }, [load, enabled]);
  usePolling(load, ms, enabled);
  return { buses, now };
}

/** «Нүүр»: автобус бүрийн төлөв — автобус нэмээгүй бол юу ч харагдахгүй */
export function BusCard({ shown, onOpen }: { shown: boolean; onOpen: (id: string) => void }) {
  const { buses, now } = useBuses(30_000, shown);
  if (!buses?.length) return null;
  return (
    <section className="space-y-2" aria-label="Автобус">
      <h2 className="font-bold text-foreground">Автобус</h2>
      {buses.map((b) => {
        const status = busStatus(b.last, now);
        return (
          <button
            key={b.id}
            onClick={() => onOpen(b.id)}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left active:bg-muted"
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                status === "moving" || status === "stopped" ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
              }`}
            >
              <Bus className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-foreground">
                {b.name}
                {b.plate && <span className="font-normal text-muted-foreground"> · {b.plate}</span>}
              </span>
              <span className={`block text-sm ${STATUS_COLOR[status]}`}>{busStatusLine(b.last, now)}</span>
              {b.note && <span className="block truncate text-xs text-muted-foreground">{b.note}</span>}
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        );
      })}
    </section>
  );
}

/** Газрын зураг: сонгосон автобусыг дагаж, 5 секунд тутам шинэчилнэ */
export function BusScreen({ selected, onBack, onSelect }: { selected: string; onBack: () => void; onSelect: (id: string) => void }) {
  const { buses, now } = useBuses(5_000);
  const bus = buses?.find((b) => b.id === selected) ?? buses?.[0] ?? null;
  const status = bus ? busStatus(bus.last, now) : "none";

  return (
    <Screen title={bus?.name ?? "Автобус"} onBack={onBack}>
      {buses && buses.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Автобус сонгох">
          {buses.map((b) => (
            <button
              key={b.id}
              role="tab"
              aria-selected={b.id === bus?.id}
              onClick={() => onSelect(b.id)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                b.id === bus?.id ? "border-primary bg-primary/15 text-primary" : "border-border text-foreground"
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      )}
      <BusMap buses={buses ?? []} selected={bus?.id ?? null} className="h-[58vh] overflow-hidden rounded-xl border border-border" />
      {!buses ? (
        <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
      ) : !bus ? (
        <p className="text-sm text-muted-foreground">Автобус бүртгэгдээгүй байна.</p>
      ) : (
        <div className="space-y-1 rounded-xl border border-border bg-card p-4">
          <p className={`font-semibold ${STATUS_COLOR[status]}`}>{busStatusLine(bus.last, now)}</p>
          {bus.plate && <p className="text-sm text-foreground">Улсын дугаар: {bus.plate}</p>}
          {bus.note && <p className="text-sm text-foreground whitespace-pre-line">{bus.note}</p>}
          {bus.last && <p className="text-xs text-muted-foreground">Сүүлийн байршил: {formatDateTime(bus.last.at)}</p>}
          {status === "offline" && (
            <p className="text-xs text-muted-foreground">
              GPS төхөөрөмжөөс байршил ирэхгүй байна (унтарсан эсвэл сүлжээгүй газар). Зураг дээр сүүлд мэдэгдсэн байршил харагдана.
            </p>
          )}
          {status === "none" && <p className="text-xs text-muted-foreground">GPS төхөөрөмж холбогдоогүй байна.</p>}
        </div>
      )}
    </Screen>
  );
}
