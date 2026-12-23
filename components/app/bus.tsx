"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Bell, BellRing, Bus, ChevronRight, Clock, X } from "lucide-react";
import { Screen } from "@/components/app/screen";
import { BusMap } from "@/components/app/bus-map";
import { BusComingSoon } from "@/components/app/bus-coming-soon";
import { busStatus, busStatusLine, type BusStatus, type BusView } from "@/lib/bus-shared";
import {
  etaLabel,
  nextDeparture,
  routeGeometry,
  routeLine,
  routeProgress,
  routeStatusLine,
  stopOrder,
  WATCH_DIRS,
  WATCH_LEAD_DEFAULT,
  WATCH_LEADS,
  type BusWatchView,
  type RouteProgress,
  type RouteTone,
  type RouteView,
  type WatchDir,
} from "@/lib/bus-route-shared";
import { formatDateTime } from "@/lib/hr";
import { usePolling } from "@/lib/use-polling";

// Утасны аппын «Автобус» (?tab=bus): чиглэл бүр (дугаар, эхний → эцсийн буудал, дараагийн хөдлөх цаг, автобус аль
// буудал руу явааг), чиглэлгүй автобусууд. Чиглэл дээр дарахад (?route=<id>) газрын зураг дээр зам, буудлууд, автобус,
// доор нь буудлууд (хэдэн минутад ирэх), хуваарь. Буудлын хонх дээр дарж «Миний буудал» сонговол автобус ойртоход
// утсанд мэдэгдэл ирнэ (lib/bus-watch.ts). Чиглэлгүй автобус (?bus=<id>) — зөвхөн газрын зураг.
// Байршлыг автобусанд суурилуулсан GPS төхөөрөмж илгээнэ (app/api/bus/[token]); хүний нөөц /admin/bus-аас тохируулна.

const STATUS_COLOR: Record<BusStatus, string> = {
  moving: "text-primary",
  stopped: "text-sky-400",
  offline: "text-muted-foreground",
  none: "text-muted-foreground",
};

const TONE_COLOR: Record<RouteTone, string> = {
  live: "text-primary",
  idle: "text-sky-400",
  off: "text-muted-foreground",
};

type BusData = { buses: BusView[]; routes: RouteView[]; watches: BusWatchView[]; pushEnabled: boolean };

function useBusData(ms: number) {
  const [data, setData] = useState<BusData | null>(null);
  // Хэдэн минутын өмнө, хуваарь тооцох цаг — хариу ирэх бүрд шинэчилнэ
  const [now, setNow] = useState(0);
  const load = useCallback(async () => {
    const res = await fetch("/api/app/bus", { cache: "no-store" }).catch(() => null);
    // Сүлжээ тасарсан үед өмнөх байршлаа хэвээр үлдээнэ
    if (!res?.ok) return;
    const json = await res.json();
    setData({ buses: json.buses ?? [], routes: json.routes ?? [], watches: json.watches ?? [], pushEnabled: Boolean(json.pushEnabled) });
    setNow(Date.now());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);
  usePolling(load, ms);
  return { data, now, reload: load };
}

function useProgress(route: RouteView | null, bus: BusView | null, now: number) {
  const geo = useMemo(() => (route ? routeGeometry(route) : null), [route]);
  return route && geo ? routeProgress(route, geo, bus, now) : null;
}

/** Чиглэлийн дугаарын тэмдэг */
function RouteBadge({ route, className = "" }: { route: Pick<RouteView, "code" | "color">; className?: string }) {
  return (
    <span
      className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white shadow-sm ${className}`}
      style={{ backgroundColor: route.color }}
      aria-hidden
    >
      {route.code || <Bus className="size-5" />}
    </span>
  );
}

function Departure({ route, now }: { route: RouteView; now: number }) {
  const next = nextDeparture(route, now);
  if (!next) return null;
  return (
    <span className="shrink-0 text-right">
      <span className="block text-base font-bold tabular-nums text-foreground">{next.time}</span>
      <span className="block text-[11px] text-muted-foreground">{next.tomorrow ? "маргааш" : "дараагийн"}</span>
    </span>
  );
}

/** «Автобус» таб. Аль ч автобуснаас GPS байршил ирээгүй бол «Тун удахгүй» — 10 секунд тутам шалгаж, анхны байршил
 * ирмэгц чиглэлүүд өөрөө гарч ирнэ. */
export function BusTab({ onRoute, onBus }: { onRoute: (id: string) => void; onBus: (id: string) => void }) {
  const { data, now } = useBusData(10_000);
  if (!data) return <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>;
  const { buses, routes } = data;
  if (!buses.some((b) => b.last)) return <BusComingSoon now={now} />;
  const routed = new Set(routes.map((r) => r.busId).filter(Boolean));
  const loose = buses.filter((b) => !routed.has(b.id));
  if (!routes.length && !loose.length) return <p className="text-sm text-muted-foreground">Автобус бүртгэгдээгүй байна.</p>;
  return (
    <div className="space-y-6">
      {routes.length > 0 && (
        <section className="space-y-2" aria-label="Чиглэлүүд">
          <h2 className="font-bold text-foreground">Чиглэлүүд</h2>
          {routes.map((r) => (
            <RouteCard
              key={r.id}
              route={r}
              bus={buses.find((b) => b.id === r.busId) ?? null}
              watch={data.watches.find((w) => w.route === r.id) ?? null}
              now={now}
              onOpen={() => onRoute(r.id)}
            />
          ))}
        </section>
      )}
      {loose.length > 0 && (
        <section className="space-y-2" aria-label="Автобусууд">
          <h2 className="font-bold text-foreground">{routes.length ? "Бусад автобус" : "Автобусууд"}</h2>
          {loose.map((b) => {
            const status = busStatus(b.last, now);
            return (
              <button
                key={b.id}
                onClick={() => onBus(b.id)}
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
      )}
    </div>
  );
}

function RouteCard({
  route,
  bus,
  watch,
  now,
  onOpen,
}: {
  route: RouteView;
  bus: BusView | null;
  watch: BusWatchView | null;
  now: number;
  onOpen: () => void;
}) {
  const progress = useProgress(route, bus, now)!;
  const line = routeStatusLine(route, bus, progress, now);
  const order = stopOrder(route, progress.reverse);
  return (
    <button
      onClick={onOpen}
      aria-label={route.name}
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left active:bg-muted"
    >
      <RouteBadge route={route} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-semibold text-foreground">
          <span className="truncate">{route.name}</span>
          {watch && (
            <span role="img" aria-label={`Миний буудал: «${watch.stopName}»`} className="shrink-0 text-primary">
              <BellRing className="size-3.5" aria-hidden />
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {route.stops[order[0]]?.name} → {route.stops[order.at(-1)!]?.name}
        </span>
        {/* Ирэх минут хамгийн чухал — таслахгүй, 2 мөр хүртэл */}
        <span className={`mt-0.5 flex items-start gap-1.5 text-sm ${TONE_COLOR[line.tone]}`}>
          {line.tone === "live" && <span className="mt-1.5 size-2 shrink-0 animate-pulse rounded-full bg-primary" aria-hidden />}
          <span className="line-clamp-2 break-words">{line.text}</span>
        </span>
      </span>
      <Departure route={route} now={now} />
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}

/** Чиглэл: газрын зураг (зам, буудлууд, автобус), автобусны төлөв, буудлууд, хуваарь — 5 секунд тутам шинэчилнэ */
export function RouteScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const { data, now, reload } = useBusData(5_000);
  const route = data?.routes.find((r) => r.id === id) ?? null;
  const bus = (route && data?.buses.find((b) => b.id === route.busId)) ?? null;
  const watch = (route && data?.watches.find((w) => w.route === route.id)) ?? null;
  const progress = useProgress(route, bus, now);
  // «Автобус ойртоход мэдэгдэх» цонх нээсэн буудал
  const [sheet, setSheet] = useState<number | null>(null);
  // Жагсаалтаас дарсан буудал руу газрын зураг төвлөрнө
  const [focus, setFocus] = useState<{ index: number; seq: number } | null>(null);
  const line = useMemo(() => (route ? routeLine(route) : []), [route]);

  const title = route ? [route.code, route.name].filter(Boolean).join(" · ") : "Чиглэл";
  if (data && !route) {
    return (
      <Screen title={title} onBack={onBack}>
        <p className="text-sm text-muted-foreground">Энэ чиглэл олдсонгүй (устгасан эсвэл унтраасан байж магадгүй).</p>
      </Screen>
    );
  }
  return (
    <Screen title={title} onBack={onBack}>
      {/* Газрын зураг дээд талдаа тогтож, доор нь буудлууд гүйнэ */}
      <div className="sticky top-0 z-10 -mx-4 -mt-4 bg-background px-4 pb-3 pt-4">
        {/* Чиглэл ачаалагдсаны дараа — эхлээд бүх зам харагдана */}
        {route ? (
          <BusMap
            buses={bus ? [bus] : []}
            selected={bus?.id ?? null}
            route={{ color: route.color, line, stops: route.stops, next: progress?.nextStop ?? null, focus }}
            className="h-[38vh] overflow-hidden rounded-xl border border-border"
          />
        ) : (
          <div className="h-[38vh] rounded-xl border border-border bg-muted" />
        )}
      </div>
      {!route || !progress ? (
        <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
      ) : (
        <>
          <BusStatusCard route={route} bus={bus} progress={progress} now={now} />
          {watch && <MyStopCard route={route} watch={watch} pushEnabled={data?.pushEnabled ?? false} onEdit={setSheet} />}
          <StopList
            route={route}
            bus={bus}
            progress={progress}
            now={now}
            mine={watch ? watch.stop : null}
            onStop={(index) => setFocus((f) => ({ index, seq: (f?.seq ?? 0) + 1 }))}
            onWatch={setSheet}
          />
          <Schedule route={route} now={now} />
          {route.note && <p className="whitespace-pre-line rounded-xl border border-border bg-card p-4 text-sm text-foreground">{route.note}</p>}
        </>
      )}
      {route && sheet !== null && route.stops[sheet] && (
        <WatchSheet
          key={sheet}
          route={route}
          stop={sheet}
          watch={watch}
          pushEnabled={data?.pushEnabled ?? false}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            reload();
          }}
        />
      )}
    </Screen>
  );
}

function BusStatusCard({ route, bus, progress, now }: { route: RouteView; bus: BusView | null; progress: RouteProgress; now: number }) {
  const line = routeStatusLine(route, bus, progress, now);
  return (
    <section className="space-y-1 rounded-xl border border-border bg-card p-4" aria-label="Автобусны төлөв">
      {bus && (
        <p className="text-sm text-muted-foreground">
          <Bus className="mr-1 inline size-4 align-[-3px]" aria-hidden />
          {bus.name}
          {bus.plate && ` · ${bus.plate}`}
        </p>
      )}
      <p className={`font-semibold ${TONE_COLOR[line.tone]}`}>{line.text}</p>
      {bus?.last && progress.status !== "none" && (
        <p className="text-xs text-muted-foreground">
          {busStatusLine(bus.last, now)} · {formatDateTime(bus.last.at)}
        </p>
      )}
      {progress.status === "offline" && (
        <p className="text-xs text-muted-foreground">GPS төхөөрөмжөөс байршил ирэхгүй байна (унтарсан эсвэл сүлжээгүй газар).</p>
      )}
      {line.tone === "live" && <p className="text-[11px] text-muted-foreground">Ирэх хугацаа ойролцоогоор, автобусны хурдаар тооцов.</p>}
    </section>
  );
}

/** Буудлууд явах зүгийн дагуу — өнгөрсөн нь бүдэг, автобус хаана явааг, үлдсэн буудал хүртэл хэдэн минут */
function StopList({
  route,
  bus,
  progress,
  now,
  mine,
  onStop,
  onWatch,
}: {
  route: RouteView;
  bus: BusView | null;
  progress: RouteProgress;
  now: number;
  // «Миний буудал»-ын индекс
  mine: number | null;
  onStop: (index: number) => void;
  onWatch: (index: number) => void;
}) {
  const order = stopOrder(route, progress.reverse);
  // Автобус хоёр буудлын хооронд явж байвал дараагийн буудлын өмнө
  const between = progress.onRoute && progress.atStop === null && progress.nextStop !== null;
  return (
    <section className="space-y-2" aria-label="Буудлууд">
      <h2 className="font-bold text-foreground">
        Буудлууд <span className="text-sm font-normal text-muted-foreground">· {route.stops.length}</span>
      </h2>
      {mine === null && (
        <p className="text-xs text-muted-foreground">
          <Bell className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
          дээр дарж буудлаа сонговол автобус ойртоход утсанд мэдэгдэл ирнэ.
        </p>
      )}
      <ol className="rounded-xl border border-border bg-card px-2 py-1">
        {order.map((i, k) => {
          const stop = route.stops[i];
          const passed = progress.passed[i];
          const here = progress.atStop === i;
          const next = progress.nextStop === i;
          const eta = progress.eta[i];
          const first = k === 0;
          const last = k === order.length - 1;
          // Шугамын өнгө: өнгөрсөн хэсэг саарал
          const railBefore = passed || here || (next && between) ? "#6b7280" : route.color;
          const railAfter = passed ? "#6b7280" : route.color;
          return (
            <Fragment key={i}>
              {next && between && bus && (
                <li className="relative flex min-h-11 items-center gap-3 pl-10" aria-label="Автобус энд явж байна">
                  <span className="absolute inset-y-0 left-[17px] w-1" style={{ backgroundColor: "#6b7280" }} aria-hidden />
                  <span className="absolute left-[7px] flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-card">
                    <Bus className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-xs font-semibold text-primary">{busStatusLine(bus.last, now)}</span>
                </li>
              )}
              <li className="relative flex min-h-12 items-center gap-3 pl-10">
                {!first && <span className="absolute left-[17px] top-0 h-1/2 w-1" style={{ backgroundColor: railBefore }} aria-hidden />}
                {!last && <span className="absolute bottom-0 left-[17px] h-1/2 w-1" style={{ backgroundColor: railAfter }} aria-hidden />}
                {here ? (
                  <span className="absolute left-[7px] flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground ring-4 ring-card">
                    <Bus className="size-3.5" aria-hidden />
                  </span>
                ) : (
                  <span
                    className="absolute left-[11px] size-4 rounded-full border-4 bg-card"
                    style={{ borderColor: passed ? "#6b7280" : route.color, backgroundColor: next ? route.color : undefined }}
                    aria-hidden
                  />
                )}
                <button
                  onClick={() => onStop(i)}
                  className={`min-w-0 flex-1 py-2 text-left text-sm ${
                    passed ? "text-muted-foreground" : next || here ? "font-bold text-foreground" : "text-foreground"
                  }`}
                >
                  <span className="block truncate">{stop.name}</span>
                  {(first || last) && <span className="block text-[11px] font-normal text-muted-foreground">{first ? "Эхний буудал" : "Эцсийн буудал"}</span>}
                </button>
                <span className={`shrink-0 text-sm tabular-nums ${here || next ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                  {here ? "Энд байна" : eta !== null ? `~${etaLabel(eta)}` : passed ? "Өнгөрсөн" : ""}
                </span>
                <button
                  onClick={() => onWatch(i)}
                  aria-label={mine === i ? `«${stop.name}» — миний буудал` : `«${stop.name}» буудалд автобус ойртоход мэдэгдэх`}
                  aria-pressed={mine === i}
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full active:bg-muted ${
                    mine === i ? "text-primary" : "text-muted-foreground/60"
                  }`}
                >
                  {mine === i ? <BellRing className="size-4" aria-hidden /> : <Bell className="size-4" aria-hidden />}
                </button>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </section>
  );
}

/** «Хоёр зүгт», «“Анги” руу явахад» */
function dirLabel(route: RouteView, dir: WatchDir) {
  if (dir === "both") return "Хоёр зүгт";
  return `«${(dir === "forward" ? route.stops.at(-1) : route.stops[0])?.name}» руу явахад`;
}

const PUSH_OFF = "Энэ утсанд мэдэгдэл унтраалттай байна — «Нүүр» хэсгээс «Мэдэгдэл асаах» дарвал мэдэгдэл ирнэ.";

/** Миний буудал: аль буудал, хэдэн минутын өмнө, аль зүгт мэдэгдэх */
function MyStopCard({
  route,
  watch,
  pushEnabled,
  onEdit,
}: {
  route: RouteView;
  watch: BusWatchView;
  pushEnabled: boolean;
  onEdit: (stop: number) => void;
}) {
  const stop = watch.stop;
  return (
    <section className="flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4" aria-label="Миний буудал">
      <BellRing className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-foreground">Миний буудал: «{watch.stopName}»</p>
        {stop === null ? (
          <p className="text-sm text-muted-foreground">Энэ буудал чиглэлээс хасагдсан байна. Доорх буудлуудаас дахин сонгоно уу.</p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Автобус {watch.lead} минутын зайд ирэхэд мэдэгдэнэ
            {stop > 0 && stop < route.stops.length - 1 && ` · ${dirLabel(route, watch.dir)}`}
          </p>
        )}
        {!pushEnabled && <p className="pt-1 text-xs text-amber-400">{PUSH_OFF}</p>}
      </div>
      {stop !== null && (
        <button
          onClick={() => onEdit(stop)}
          className="shrink-0 rounded-md border border-border bg-background px-3 py-1.5 text-sm font-semibold text-foreground active:bg-muted"
        >
          Өөрчлөх
        </button>
      )}
    </section>
  );
}

/** «Автобус ойртоход мэдэгдэх»: хэдэн минутын өмнө, аль зүгт явахад — чиглэлд нэг буудал (өөрийг сонговол солигдоно) */
function WatchSheet({
  route,
  stop,
  watch,
  pushEnabled,
  onClose,
  onSaved,
}: {
  route: RouteView;
  stop: number;
  watch: BusWatchView | null;
  pushEnabled: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const same = watch?.stop === stop;
  // Эхний, эцсийн буудалд автобус зөвхөн нэг зүгээс ирнэ — зүг сонгох шаардлагагүй
  const middle = stop > 0 && stop < route.stops.length - 1;
  const [lead, setLead] = useState<number>(same ? watch.lead : WATCH_LEAD_DEFAULT);
  const [dir, setDir] = useState<WatchDir>(same && middle ? watch.dir : "both");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (remove: boolean) => {
    setBusy(true);
    setError("");
    const res = await fetch(remove ? `/api/app/bus/watch?route=${route.id}` : "/api/app/bus/watch", {
      method: remove ? "DELETE" : "PUT",
      headers: remove ? undefined : { "Content-Type": "application/json" },
      body: remove ? undefined : JSON.stringify({ route: route.id, stop, lead, dir }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      setError((await res?.json().catch(() => null))?.error ?? "Сүлжээний алдаа. Дахин оролдоно уу.");
      return;
    }
    onSaved();
  };

  const pill =
    "block rounded-lg border border-border text-sm text-foreground peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring";
  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/60 desktop:justify-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Автобус ойртоход мэдэгдэх"
        onClick={(e) => e.stopPropagation()}
        className="mx-auto w-full max-w-md space-y-4 rounded-t-2xl border border-border bg-background p-4 desktop:rounded-2xl"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
      >
        <div className="flex items-start gap-2">
          <BellRing className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground">«{route.stops[stop].name}» буудал</p>
            <p className="text-sm text-muted-foreground">Автобус ойртоход утсанд мэдэгдэл ирнэ.</p>
          </div>
          <button onClick={onClose} aria-label="Хаах" className="flex size-9 shrink-0 items-center justify-center rounded-full active:bg-muted">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <fieldset className="space-y-2">
          <legend className="pb-2 text-xs font-semibold text-muted-foreground">Хэдэн минутын өмнө мэдэгдэх</legend>
          <div className="flex gap-2">
            {WATCH_LEADS.map((m) => (
              <label key={m} className="flex-1">
                <input type="radio" name="lead" className="peer sr-only" checked={lead === m} onChange={() => setLead(m)} />
                <span className={`${pill} py-2 text-center font-semibold peer-checked:bg-primary peer-checked:text-primary-foreground`}>{m} мин</span>
              </label>
            ))}
          </div>
        </fieldset>
        {middle && (
          <fieldset className="space-y-2">
            <legend className="pb-2 text-xs font-semibold text-muted-foreground">Аль зүгт явахад</legend>
            {WATCH_DIRS.map((d) => (
              <label key={d} className="block">
                <input type="radio" name="dir" className="peer sr-only" checked={dir === d} onChange={() => setDir(d)} />
                <span className={`${pill} px-3 py-2.5 peer-checked:bg-primary/15 peer-checked:font-semibold`}>{dirLabel(route, d)}</span>
              </label>
            ))}
          </fieldset>
        )}
        {!pushEnabled && <p className="rounded-lg bg-amber-500/15 p-3 text-xs text-amber-300">{PUSH_OFF}</p>}
        {watch && !same && (
          <p className="text-xs text-muted-foreground">Чиглэл бүрд нэг буудал — «{watch.stopName}»-ийн оронд энэ буудал болно.</p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <button
          onClick={() => send(false)}
          disabled={busy}
          className="h-11 w-full rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {same ? "Хадгалах" : "Миний буудал болгох"}
        </button>
        {same && (
          <button onClick={() => send(true)} disabled={busy} className="h-11 w-full rounded-md border border-border font-semibold text-red-400 disabled:opacity-50">
            Мэдэгдэл болих
          </button>
        )}
      </div>
    </div>
  );
}

/** Хуваарь: эхний буудлаас явах, эцсийн буудлаас буцах цаг — дараагийнх нь тодоор */
function Schedule({ route, now }: { route: RouteView; now: number }) {
  const next = nextDeparture(route, now);
  const first = route.stops[0]?.name ?? "";
  const last = route.stops.at(-1)?.name ?? "";
  const rows = [
    { label: `${first} → ${last}`, times: route.times, reverse: false },
    { label: `${last} → ${first}`, times: route.returnTimes, reverse: true },
  ].filter((r) => r.times.length);
  return (
    <section className="space-y-2" aria-label="Хуваарь">
      <h2 className="flex items-center gap-1.5 font-bold text-foreground">
        <Clock className="size-4" aria-hidden />
        Хуваарь
      </h2>
      {!rows.length ? (
        <p className="text-sm text-muted-foreground">Хуваарь оруулаагүй байна.</p>
      ) : (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          {rows.map((row) => (
            <div key={row.label} className="space-y-1.5">
              <p className="text-xs text-muted-foreground">{row.label}</p>
              <div className="flex flex-wrap gap-2">
                {row.times.map((t) => {
                  const isNext = next?.time === t && next.reverse === row.reverse;
                  return (
                    <span
                      key={t}
                      className={`rounded-md px-2.5 py-1 text-sm font-semibold tabular-nums ${
                        isNext ? "bg-primary text-primary-foreground" : "border border-border text-foreground"
                      }`}
                      aria-current={isNext ? "time" : undefined}
                    >
                      {t}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
          {next?.tomorrow && <p className="text-xs text-muted-foreground">Өнөөдрийн хуваарь дууссан.</p>}
        </div>
      )}
    </section>
  );
}

/** Чиглэлгүй автобус: газрын зураг, сонгосон автобусыг дагаж, 5 секунд тутам шинэчилнэ */
export function BusScreen({ selected, onBack, onSelect }: { selected: string; onBack: () => void; onSelect: (id: string) => void }) {
  const { data, now } = useBusData(5_000);
  const buses = data?.buses ?? null;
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
