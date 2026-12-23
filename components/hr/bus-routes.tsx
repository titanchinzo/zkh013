"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { RouteMapEditor, type EditorMode } from "@/components/hr/route-map-editor";
import { ROUTE_COLORS, ROUTE_LIMITS, type LatLon, type RouteStop, type RouteView } from "@/lib/bus-route-shared";
import type { BusPosition } from "@/lib/bus-shared";

// Автобусны чиглэл үүсгэх, засах — хүний нөөц, админ (/admin/bus). Газрын зураг дээр дарж буудал нэмнэ (явах
// дарааллаар), шаардлагатай бол зам дагуу шугам зурна эсвэл автобусны явсан замаас татна, автобус оноож, хуваарь бичнэ.

export type BusOption = { id: string; name: string; plate: string; active: boolean; last: BusPosition | null };
type RouteRow = RouteView & { active: boolean };

const JSON_HEADERS = { "Content-Type": "application/json" };
const small = "rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground disabled:opacity-50";
const primary = "h-10 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50";

/** "07:30, 12:00" → ["07:30", "12:00"] */
const parseTimes = (text: string) => text.split(/[\s,;]+/).map((t) => t.trim()).filter(Boolean);

export function RoutesSection({ buses }: { buses: BusOption[] }) {
  const [routes, setRoutes] = useState<RouteRow[] | null>(null);
  // null — жагсаалт, "new" — шинэ чиглэл, id — засаж буй
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/hr/bus-routes", { cache: "no-store" }).catch(() => null);
    if (res?.ok) setRoutes((await res.json()).routes);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);

  async function send(url: string, method: string, body?: unknown) {
    setError("");
    const res = await fetch(url, { method, headers: JSON_HEADERS, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setError(data?.error ?? "Алдаа гарлаа");
      return null;
    }
    return data;
  }

  async function toggle(r: RouteRow) {
    setBusy(r.id);
    await send(`/api/hr/bus-routes/${r.id}`, "PATCH", { active: !r.active });
    await load();
    setBusy("");
  }

  async function remove(r: RouteRow) {
    if (!confirm(`«${r.name}» чиглэлийг устгах уу?`)) return;
    setBusy(r.id);
    await send(`/api/hr/bus-routes/${r.id}`, "DELETE");
    await load();
    setBusy("");
  }

  if (!routes) return null;
  const current = editing && editing !== "new" ? routes.find((r) => r.id === editing) : undefined;

  return (
    <section className="space-y-3" aria-label="Чиглэлүүд">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-foreground">Чиглэлүүд ({routes.length})</h2>
        {!editing && (
          <button className={primary} onClick={() => setEditing("new")}>
            Чиглэл нэмэх
          </button>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Чиглэл бүр аппын «Автобус» хэсэгт харагдана: буудлууд, хуваарь, автобус аль буудал руу явж байгаа, хэдэн минутад ирэх.
      </p>
      {error && !editing && <p className="text-sm text-red-400">{error}</p>}

      {editing ? (
        <RouteEditor
          key={editing}
          route={current}
          buses={buses}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      ) : (
        <>
          {routes.length === 0 && <p className="text-sm text-muted-foreground">Чиглэл нэмээгүй байна.</p>}
          <ul className="space-y-2">
            {routes.map((r) => {
              const bus = buses.find((b) => b.id === r.busId);
              return (
                <li key={r.id} className="flex gap-3 rounded-xl border border-border p-4" aria-label={r.name}>
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: r.color }}
                    aria-hidden
                  >
                    {r.code}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-foreground">
                      {r.name}
                      {!r.active && <span className="ml-2 text-xs font-semibold text-yellow-400">Унтраасан</span>}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {r.stops[0]?.name} → {r.stops.at(-1)?.name} · {r.stops.length} буудал
                      {r.path.length >= 2 ? " · зам зурсан" : ""}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Автобус: {bus ? `${bus.name}${bus.plate ? ` · ${bus.plate}` : ""}` : <span className="text-yellow-400">оноогоогүй</span>}
                    </p>
                    {(r.times.length > 0 || r.returnTimes.length > 0) && (
                      <p className="text-sm text-muted-foreground">
                        {r.times.length > 0 && `Явах: ${r.times.join(", ")}`}
                        {r.times.length > 0 && r.returnTimes.length > 0 && " · "}
                        {r.returnTimes.length > 0 && `Буцах: ${r.returnTimes.join(", ")}`}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button className={small} disabled={busy === r.id} onClick={() => setEditing(r.id)}>Засах</button>
                      <button className={small} disabled={busy === r.id} onClick={() => toggle(r)}>
                        {r.active ? "Унтраах" : "Асаах"}
                      </button>
                      <button className={`${small} text-red-400`} disabled={busy === r.id} onClick={() => remove(r)}>Устгах</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function RouteEditor({
  route,
  buses,
  onCancel,
  onSaved,
}: {
  route?: RouteRow;
  buses: BusOption[];
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [code, setCode] = useState(route?.code ?? "");
  const [name, setName] = useState(route?.name ?? "");
  const [color, setColor] = useState(route?.color || ROUTE_COLORS[0].value);
  const [busId, setBusId] = useState(route?.busId ?? (buses.length === 1 ? buses[0].id : ""));
  const [times, setTimes] = useState(route?.times.join(", ") ?? "");
  const [returnTimes, setReturnTimes] = useState(route?.returnTimes.join(", ") ?? "");
  const [note, setNote] = useState(route?.note ?? "");
  const [stops, setStops] = useState<RouteStop[]>(route?.stops ?? []);
  const [path, setPath] = useState<LatLon[]>(route?.path ?? []);
  const [mode, setMode] = useState<EditorMode>("stops");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const bus = buses.find((b) => b.id === busId);
  const start: LatLon | null = bus?.last ? [bus.last.lat, bus.last.lon] : null;

  function add(at: LatLon) {
    const [lat, lon] = [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6];
    if (mode === "path") {
      if (path.length < ROUTE_LIMITS.path) setPath((p) => [...p, [lat, lon]]);
      return;
    }
    if (stops.length >= ROUTE_LIMITS.stops) return;
    setStops((s) => [...s, { name: "", lat, lon }]);
    // Шинэ буудлын нэрийг шууд бичүүлнэ
    setTimeout(() => document.querySelector<HTMLInputElement>(`[data-stop="${stops.length}"]`)?.focus(), 0);
  }

  function moveStop(i: number, dir: -1 | 1) {
    setStops((s) => {
      const j = i + dir;
      if (j < 0 || j >= s.length) return s;
      const copy = [...s];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (stops.length < 2) {
      setError("Газрын зураг дээр дарж хамгийн багадаа 2 буудал нэмнэ үү");
      return;
    }
    setSaving(true);
    const body = {
      code,
      name,
      color,
      note,
      bus: busId || null,
      times: parseTimes(times),
      returnTimes: parseTimes(returnTimes),
      stops,
      path,
    };
    const res = await fetch(route ? `/api/hr/bus-routes/${route.id}` : "/api/hr/bus-routes", {
      method: route ? "PATCH" : "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      setError(data?.error ?? "Алдаа гарлаа");
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-primary/40 p-4" aria-label={route ? "Чиглэл засах" : "Чиглэл нэмэх"}>
      <h3 className="font-bold text-foreground">{route ? `«${route.name}» засах` : "Шинэ чиглэл"}</h3>
      <div className="grid gap-2 sm:grid-cols-[6rem_1fr]">
        <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={ROUTE_LIMITS.code} placeholder="Дугаар" aria-label="Дугаар" />
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={ROUTE_LIMITS.name}
          placeholder="Чиглэлийн нэр (жишээ нь: Зүүн чиглэл)"
          aria-label="Чиглэлийн нэр"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Өнгө">
        <span className="text-sm text-muted-foreground">Өнгө:</span>
        {ROUTE_COLORS.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={color === c.value}
            aria-label={c.label}
            title={c.label}
            onClick={() => setColor(c.value)}
            className={`size-7 rounded-full border-2 ${color === c.value ? "border-foreground" : "border-transparent"}`}
            style={{ backgroundColor: c.value }}
          />
        ))}
      </div>

      <label className="block space-y-1 text-sm text-muted-foreground">
        Автобус
        <select
          value={busId}
          onChange={(e) => setBusId(e.target.value)}
          className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground"
          aria-label="Автобус"
        >
          <option value="">— Оноогоогүй —</option>
          {buses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.plate ? ` · ${b.plate}` : ""}
              {b.active ? "" : " (унтраасан)"}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="space-y-1 text-sm text-muted-foreground">
          Эхний буудлаас явах цаг
          <Input value={times} onChange={(e) => setTimes(e.target.value)} placeholder="07:30, 12:30" aria-label="Явах цаг" />
        </label>
        <label className="space-y-1 text-sm text-muted-foreground">
          Эцсийн буудлаас буцах цаг
          <Input value={returnTimes} onChange={(e) => setReturnTimes(e.target.value)} placeholder="18:00" aria-label="Буцах цаг" />
        </label>
      </div>
      <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={ROUTE_LIMITS.note} placeholder="Тайлбар (заавал биш)" aria-label="Тайлбар" />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Засах горим">
          {(
            [
              ["stops", "Буудал нэмэх"],
              ["path", "Зам зурах"],
            ] as const
          ).map(([m, text]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                mode === m ? "border-primary bg-primary/15 text-primary" : "border-border text-foreground"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          {mode === "stops"
            ? "Газрын зураг дээр явах дарааллаар нь дарж буудал нэмнэ, нэрийг доор бичнэ. Буудлыг чирж зөөнө."
            : "Зам дагуу дараалан дарж шугам зурна (зураагүй бол буудлуудыг шулуунаар холбоно). Цэгийг чирж зөөнө."}
        </p>
        <RouteMapEditor
          stops={stops}
          path={path}
          color={color}
          mode={mode}
          start={start}
          onAdd={add}
          onMoveStop={(i, at) => setStops((s) => s.map((st, k) => (k === i ? { ...st, lat: at[0], lon: at[1] } : st)))}
          onMovePath={(i, at) => setPath((p) => p.map((pt, k) => (k === i ? at : pt)))}
        />
        {mode === "path" && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Замын цэг: {path.length}</span>
            <button type="button" className={small} disabled={!path.length} onClick={() => setPath((p) => p.slice(0, -1))}>
              Сүүлийн цэгийг буцаах
            </button>
            <button type="button" className={small} disabled={!path.length} onClick={() => setPath([])}>
              Замыг арилгах
            </button>
          </div>
        )}
        {mode === "path" && <TrackImport bus={bus} onPath={setPath} />}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-foreground">Буудлууд ({stops.length})</p>
        {stops.length === 0 && <p className="text-sm text-muted-foreground">Газрын зураг дээр дарж буудал нэмнэ үү.</p>}
        <ol className="space-y-2">
          {stops.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-right text-sm font-semibold text-muted-foreground">{i + 1}.</span>
              <Input
                value={s.name}
                data-stop={i}
                onChange={(e) => setStops((list) => list.map((st, k) => (k === i ? { ...st, name: e.target.value } : st)))}
                maxLength={ROUTE_LIMITS.stop}
                placeholder="Буудлын нэр"
                aria-label={`${i + 1}-р буудлын нэр`}
              />
              <button type="button" className={small} disabled={i === 0} onClick={() => moveStop(i, -1)} aria-label="Дээш">
                <ArrowUp className="size-4" aria-hidden />
              </button>
              <button type="button" className={small} disabled={i === stops.length - 1} onClick={() => moveStop(i, 1)} aria-label="Доош">
                <ArrowDown className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                className={`${small} text-red-400`}
                onClick={() => setStops((list) => list.filter((_, k) => k !== i))}
                aria-label="Буудал хасах"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ol>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button className={primary} disabled={saving}>Хадгалах</button>
        <button type="button" className={small} onClick={onCancel}>Болих</button>
      </div>
    </form>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
/** datetime-local-ийн утга (хөтчийн цагаар) */
const localValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Автобусны явсан замаас (сүүлийн 2 хоногийн дотор) шугам татах — замаар нэг явж гарсны дараа */
function TrackImport({ bus, onPath }: { bus?: BusOption; onPath: (path: LatLon[]) => void }) {
  const [from, setFrom] = useState(() => localValue(new Date(Date.now() - 2 * 3600_000)));
  const [to, setTo] = useState(() => localValue(new Date()));
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  if (!bus) return <p className="text-xs text-muted-foreground">Автобус оноовол түүний явсан замаас шугам татаж болно.</p>;

  async function load() {
    setMessage("");
    setLoading(true);
    const q = new URLSearchParams({ from: new Date(from).toISOString(), to: new Date(to).toISOString() });
    const res = await fetch(`/api/hr/buses/${bus!.id}/track?${q}`, { cache: "no-store" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setLoading(false);
    if (!res?.ok) {
      setMessage(data?.error ?? "Алдаа гарлаа");
      return;
    }
    onPath(data.path);
    setMessage(`Автобусны замаас ${data.path.length} цэгтэй шугам татлаа.`);
  }

  return (
    <div className="space-y-2 rounded-lg border border-border p-3" aria-label="Автобусны замаас татах">
      <p className="text-sm text-foreground">«{bus.name}»-ийн явсан замаас (сүүлийн 2 хоногийн дотор)</p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="datetime-local"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
          aria-label="Эхлэх цаг"
        />
        <span className="text-muted-foreground">—</span>
        <input
          type="datetime-local"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
          aria-label="Дуусах цаг"
        />
        <button type="button" className={small} disabled={loading} onClick={load}>
          Замаас татах
        </button>
      </div>
      {message && <p className="text-xs text-muted-foreground">{message}</p>}
    </div>
  );
}
