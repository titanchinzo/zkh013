"use client";

import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { RoutesSection } from "@/components/hr/bus-routes";
import { BUS_LIMITS, agoLabel, busStatusLine, type BusPosition } from "@/lib/bus-shared";
import { usePolling } from "@/lib/use-polling";

// Автобус нэмэх, засах, GPS төхөөрөмжийн хаяг (түлхүүр) авах, чиглэл (буудал, зам, хуваарь) — хүний нөөц, админ
// (/admin/bus). Түлхүүрийг сервер хадгалдаггүй тул зөвхөн нэмэх, «Шинэ түлхүүр» дарах үед нэг удаа харагдана.

type BusRow = {
  id: string;
  name: string;
  plate: string;
  note: string;
  active: boolean;
  last: BusPosition | null;
  receivedAt: string | null;
};

const JSON_HEADERS = { "Content-Type": "application/json" };
const small = "rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground disabled:opacity-50";
const primary = "h-10 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50";

export function BusPanel() {
  const [buses, setBuses] = useState<BusRow[] | null>(null);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  // Дөнгөж үүсгэсэн түлхүүр — хаалгах хүртэл харагдана
  const [secret, setSecret] = useState<{ id: string; name: string; token: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/hr/buses", { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return;
    setBuses((await res.json()).buses);
    setNow(Date.now());
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount
    load();
  }, [load]);
  usePolling(load, 15_000);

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

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = String(f.get("name") ?? "");
    setBusy("new");
    const data = await send("/api/hr/buses", "POST", { name, plate: f.get("plate"), note: f.get("note") });
    if (data) {
      form.reset();
      setSecret({ id: data.id, name: name.trim(), token: data.token });
      await load();
    }
    setBusy("");
  }

  async function update(bus: BusRow, body: Record<string, unknown>) {
    setBusy(bus.id);
    const data = await send(`/api/hr/buses/${bus.id}`, "PATCH", body);
    if (data?.token) setSecret({ id: bus.id, name: bus.name, token: data.token });
    if (data && !data.token) setEditing(null);
    await load();
    setBusy("");
  }

  async function remove(bus: BusRow) {
    if (!confirm(`«${bus.name}»-г устгах уу? Явсан замын түүх хамт устна.`)) return;
    setBusy(bus.id);
    await send(`/api/hr/buses/${bus.id}`, "DELETE");
    if (secret?.id === bus.id) setSecret(null);
    await load();
    setBusy("");
  }

  function newToken(bus: BusRow) {
    if (!confirm(`«${bus.name}»: шинэ хаяг үүсгэх үү? Хуучин хаягаар илгээж буй төхөөрөмжийг шинэ хаягаар дахин тохируулна.`)) return;
    update(bus, { newToken: true });
  }

  if (!buses) return <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>;

  return (
    <div className="space-y-6">
      {error && <p className="text-sm text-red-400">{error}</p>}
      {secret && <SecretBox {...secret} onClose={() => setSecret(null)} />}

      <section className="space-y-3" aria-label="Автобусууд">
        <h2 className="font-bold text-foreground">Автобусууд ({buses.length})</h2>
        {buses.length === 0 && <p className="text-sm text-muted-foreground">Автобус нэмээгүй байна. Доорх маягтаар нэмнэ үү.</p>}
        <ul className="space-y-2">
          {buses.map((b) => (
            <li key={b.id} className="space-y-2 rounded-xl border border-border p-4" aria-label={b.name}>
              {editing === b.id ? (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    update(b, { name: f.get("name"), plate: f.get("plate"), note: f.get("note") });
                  }}
                >
                  <BusFields bus={b} />
                  <div className="flex gap-2">
                    <button className={primary} disabled={busy === b.id}>Хадгалах</button>
                    <button type="button" className={small} onClick={() => setEditing(null)}>Болих</button>
                  </div>
                </form>
              ) : (
                <>
                  <div>
                    <p className="font-semibold text-foreground">
                      {b.name}
                      {b.plate && <span className="font-normal text-muted-foreground"> · {b.plate}</span>}
                      {!b.active && <span className="ml-2 text-xs font-semibold text-yellow-400">Унтраасан</span>}
                    </p>
                    {b.note && <p className="text-sm text-muted-foreground">{b.note}</p>}
                  </div>
                  <p className="text-sm text-foreground">
                    {b.receivedAt ? (
                      <>
                        {busStatusLine(b.last, now)}
                        {b.last && (
                          <>
                            {" · "}
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${b.last.lat}&mlon=${b.last.lon}#map=16/${b.last.lat}/${b.last.lon}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary underline"
                            >
                              газрын зураг
                            </a>
                          </>
                        )}
                        <span className="block text-xs text-muted-foreground">Төхөөрөмжөөс сүүлд мэдээ ирсэн: {agoLabel(b.receivedAt, now)}</span>
                      </>
                    ) : (
                      <span className="text-yellow-400">GPS төхөөрөмж холбогдоогүй байна</span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button className={small} disabled={busy === b.id} onClick={() => setEditing(b.id)}>Засах</button>
                    <button className={small} disabled={busy === b.id} onClick={() => update(b, { active: !b.active })}>
                      {b.active ? "Унтраах" : "Асаах"}
                    </button>
                    <button className={small} disabled={busy === b.id} onClick={() => newToken(b)}>Шинэ хаяг</button>
                    <button className={`${small} text-red-400`} disabled={busy === b.id} onClick={() => remove(b)}>Устгах</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={create} className="space-y-3 rounded-xl border border-border p-4" aria-label="Автобус нэмэх">
        <h2 className="font-bold text-foreground">Автобус нэмэх</h2>
        <BusFields />
        <button className={primary} disabled={busy === "new"}>Нэмэх</button>
      </form>

      <RoutesSection buses={buses} />
    </div>
  );
}

function BusFields({ bus }: { bus?: BusRow }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <Input name="name" required maxLength={BUS_LIMITS.name} defaultValue={bus?.name} placeholder="Нэр (жишээ нь: Албаны автобус)" aria-label="Нэр" />
      <Input name="plate" maxLength={BUS_LIMITS.plate} defaultValue={bus?.plate} placeholder="Улсын дугаар" aria-label="Улсын дугаар" />
      <Input
        name="note"
        maxLength={BUS_LIMITS.note}
        defaultValue={bus?.note}
        placeholder="Чиглэл, явах цаг (заавал биш)"
        aria-label="Чиглэл"
        className="sm:col-span-2"
      />
    </div>
  );
}

/** GPS төхөөрөмжид тохируулах хаяг, заавар — зөвхөн нэг удаа */
function SecretBox({ name, token, onClose }: { name: string; token: string; onClose: () => void }) {
  const url = `${window.location.origin}/api/bus/${token}`;
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
  }
  return (
    <section className="space-y-3 rounded-xl border border-primary/50 bg-primary/10 p-4" aria-label="GPS төхөөрөмжийн хаяг">
      <p className="font-bold text-foreground">«{name}»: GPS төхөөрөмжийн хаяг</p>
      <p className="break-all rounded-md bg-background p-3 font-mono text-sm text-foreground" data-testid="bus-url">{url}</p>
      <div className="flex gap-2">
        <button className={primary} onClick={copy}>{copied ? "Хуулсан ✓" : "Хуулах"}</button>
        <button className={small} onClick={onClose}>Хаах</button>
      </div>
      <p className="text-sm text-yellow-400">
        Энэ хаягийг одоо хуулж авна уу — дахин харагдахгүй. Алдвал «Шинэ хаяг» дарж шинээр авна.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>
          <span className="text-foreground">GPS трекер:</span> HTTP(S)-ээр (OsmAnd протокол) илгээдэг трекерийн серверийн хаягт
          дээрх хаягийг бичнэ. TCP протоколоор (GT06, H02, Teltonika г.м) илгээдэг трекерийг сервер шууд хүлээж авахгүй —
          дундаа Traccar сервер хэрэгтэй.
        </li>
        <li>
          <span className="text-foreground">Утсаар турших:</span> Traccar Client аппыг (Android, iPhone) суулгаад Server URL-д
          дээрх хаягийг бичиж, Frequency-г 10 секунд болгоод асаана.
        </li>
      </ul>
    </section>
  );
}
