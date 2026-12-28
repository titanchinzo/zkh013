"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ACTIVITIES, ACTIVITY_AREAS, activityRoleLabel, type ActivityKind, type ActivityView } from "@/lib/activity";
import { onAppMessage } from "@/lib/desktop-client";
import { addDays, formatDay, toUbInput, todayUb } from "@/lib/hr";
import { usePolling } from "@/lib/use-polling";

// Үйлдлийн бүртгэлийн жагсаалт — супер админд. Вэб хуудас (/admin/activity) болон утсан дээрх апп хоёулаа ашиглана.

type Person = { id: string; name: string; role: string };
type Page = { items: ActivityView[]; more: boolean; people?: Person[] };

const KIND_TONE: Record<ActivityKind, string> = {
  add: "text-primary",
  edit: "text-foreground",
  stop: "text-yellow-400",
  delete: "text-red-400",
};

const selectClass = "h-10 w-full min-w-0 rounded-md border border-border bg-background px-2 text-sm text-foreground";

/** Өдрийн гарчиг: «Өнөөдөр», «Өчигдөр», «12 сарын 26, Бямба» (өмнөх он бол онтой) */
function dayTitle(date: string, today: string) {
  if (date === today) return "Өнөөдөр";
  if (date === addDays(today, -1)) return "Өчигдөр";
  return `${date.slice(0, 4) === today.slice(0, 4) ? "" : `${date.slice(0, 4)} оны `}${formatDay(date)}`;
}

/** onlyRemoved — «Зөвхөн устгасан»-аар нээнэ (мэдэгдлээс); onSeen — сүүлийн үйлдлүүд дэлгэц дээр гарсан */
export function ActivityPanel({ onlyRemoved = false, onSeen }: { onlyRemoved?: boolean; onSeen?: () => void }) {
  const [items, setItems] = useState<ActivityView[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState("");
  const [area, setArea] = useState("");
  const [removed, setRemoved] = useState(onlyRemoved);
  // Цааш нь үзэж байхад жагсаалт өөрөө шинэчлэгдэж эхлэл рүүгээ үсрэхгүй
  const [paged, setPaged] = useState(false);
  // Шүүлтийг хурдан солиход хоцорсон хариу шинийг дарж бичихгүй
  const turn = useRef(0);

  const read = useCallback(
    async (before?: string): Promise<Page | null> => {
      const mine = ++turn.current;
      const query = new URLSearchParams({ ...(who && { who }), ...(area && { area }), ...(removed && { removed: "1" }), ...(before && { before }) });
      const res = await fetch(`/api/admin/activity?${query}`, { cache: "no-store" }).catch(() => null);
      const page: Page | null = res?.ok ? await res.json().catch(() => null) : null;
      if (mine !== turn.current) return null;
      setError(page ? "" : "Бүртгэлийг ачаалж чадсангүй. Дахин оролдоно уу.");
      return page;
    },
    [who, area, removed]
  );

  const load = useCallback(async () => {
    const page = await read();
    if (!page) return;
    setItems(page.items);
    setMore(page.more);
    setPaged(false);
    if (page.people) setPeople(page.people);
    if (!who && !area) onSeen?.();
  }, [read, who, area, onSeen]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch on mount, and when a filter changes
    load();
  }, [load]);
  usePolling(load, 30_000, !paged);
  // Нээлттэй байхад ирсэн мэдэгдлийг дарвал шууд шинэчилнэ; өөр хүн, хэсгээр шүүсэн байсан ч дөнгөж хийсэн нь харагдана
  useEffect(
    () =>
      onAppMessage((data) => {
        if (data?.type !== "open") return;
        setWho("");
        setArea("");
        load();
      }),
    [load]
  );

  async function older() {
    const last = items?.at(-1);
    if (!last) return;
    setBusy(true);
    setPaged(true);
    const page = await read(last.id);
    setBusy(false);
    if (!page) return;
    setItems((list) => [...(list ?? []), ...page.items]);
    setMore(page.more);
  }

  const filtered = Boolean(who || area || removed);
  const today = todayUb();
  const days = new Map<string, ActivityView[]>();
  for (const item of items ?? []) {
    const day = todayUb(new Date(item.at));
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select value={who} onChange={(e) => setWho(e.target.value)} className={selectClass} aria-label="Хэн">
          <option value="">Бүх хүн</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {activityRoleLabel(p.role)}
            </option>
          ))}
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className={selectClass} aria-label="Аль хэсэг">
          <option value="">Бүх хэсэг</option>
          {Object.entries(ACTIVITY_AREAS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <button
          onClick={() => setRemoved(!removed)}
          aria-pressed={removed}
          className={`h-10 whitespace-nowrap rounded-md border px-4 text-sm font-semibold ${
            removed ? "border-red-400 bg-red-400/10 text-red-400" : "border-border text-muted-foreground"
          }`}
        >
          Зөвхөн устгасан
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {!items ? (
        !error && <p className="text-sm text-muted-foreground">Ачааллаж байна...</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {filtered ? "Ийм үйлдэл бүртгэгдээгүй байна." : "Одоогоор үйлдэл бүртгэгдээгүй байна. Үүнээс хойш хийсэн үйлдэл бүр энд гарна."}
        </p>
      ) : (
        [...days].map(([day, list]) => (
          <section key={day} className="space-y-2">
            <h2 className="text-sm font-bold text-foreground">{dayTitle(day, today)}</h2>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {list.map((item) => (
                // wrap-anywhere — урт гарчиг, хаяг утасны нарийн дэлгэцээс хальж гарахгүй
                <li key={item.id} className="space-y-0.5 px-4 py-3 text-sm wrap-anywhere">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 font-semibold text-foreground">
                      {item.name}
                      <span className="font-normal text-muted-foreground"> · {activityRoleLabel(item.role)}</span>
                    </p>
                    <p className="shrink-0 text-xs text-muted-foreground">
                      {toUbInput(item.at).slice(11)}, {item.device === "phone" ? "утаснаас" : "компьютероос"}
                    </p>
                  </div>
                  <p>
                    <span className={`font-semibold ${KIND_TONE[ACTIVITIES[item.action]?.kind ?? "edit"]}`}>
                      {ACTIVITIES[item.action]?.label ?? item.action}
                    </span>
                    {item.target && <span className="text-foreground">: {item.target}</span>}
                  </p>
                  {item.detail && <p className="text-xs text-muted-foreground">{item.detail}</p>}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {more && (
        <button
          onClick={older}
          disabled={busy}
          className="h-10 w-full rounded-md border border-border text-sm font-semibold text-foreground disabled:opacity-50"
        >
          {busy ? "Ачааллаж байна..." : "Өмнөхийг үзэх"}
        </button>
      )}
    </div>
  );
}
