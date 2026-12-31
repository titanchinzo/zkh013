"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { CHATBOT_LIMITS, CHATBOT_MAX_PER_DAY, CHATBOT_MODELS, type ChatbotEntry, type ChatbotModel, type ChatbotSettings } from "@/lib/chatbot";
import type { OpenQuestion } from "@/lib/chatbot-server";
import { formatDateTime } from "@/lib/hr";

type Draft = Omit<ChatbotEntry, "id">;
/** id — засаж буй хариулт; from — аль хариултгүй асуултаас үүсгэж буй */
type Editing = { draft: Draft; id?: string; from?: string };

const EMPTY: Draft = { question: "", keywords: "", answer: "", link: "", suggested: false };
const field =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50";
const smallButton = "rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50";
const mainButton = "h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50";
const label = "block space-y-1 text-sm font-semibold text-foreground";
const hint = "block text-xs font-normal text-muted-foreground";

async function send(url: string, method: string, body?: unknown): Promise<string | null> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (res?.ok) return null;
  return (await res?.json().catch(() => null))?.error ?? "Алдаа гарлаа. Дахин оролдоно уу.";
}

type Props = { entries: ChatbotEntry[]; questions: OpenQuestion[]; ai: { settings: ChatbotSettings; used: number; ready: boolean } | null };

export function ChatbotAdmin({ entries, questions, ai }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  const act = (work: () => Promise<string | null>, done?: () => void) =>
    start(async () => {
      const failed = await work();
      setError(failed ?? "");
      if (failed) return;
      done?.();
      router.refresh();
    });
  const open = (next: Editing | null) => {
    setError("");
    setEditing(next);
  };
  const save = ({ draft, id, from }: Editing) =>
    act(
      () => (id ? send(`/api/admin/chatbot/answers/${id}`, "PATCH", draft) : send("/api/admin/chatbot", "POST", { ...draft, from })),
      () => setEditing(null)
    );
  const form = editing && (
    <AnswerForm key={editing.id ?? editing.from ?? "new"} editing={editing} busy={busy} error={error} onSave={save} onCancel={() => open(null)} />
  );

  return (
    <>
      {error && !editing && <p className="text-sm text-red-400">{error}</p>}
      {ai && <AiSettings {...ai} busy={busy} onSave={(settings) => act(() => send("/api/admin/chatbot", "PATCH", settings))} />}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Бэлэн хариултгүй асуултууд</h2>
        <p className="text-sm text-muted-foreground">
          Зочдын асуусан, бэлэн хариулт олдоогүй асуултууд. Хэн асуусныг хадгалахгүй, 30 хоногийн дараа өөрөө устна.
        </p>
        {questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Одоогоор алга.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {questions.map((q) => (
              <li key={q.id} className="space-y-2 p-4 wrap-anywhere">
                <p className="font-semibold text-foreground">{q.text}</p>
                <p className="text-xs text-muted-foreground">
                  {q.count} удаа · сүүлд {formatDateTime(q.lastAt)}
                </p>
                {q.answer ? (
                  <p className="whitespace-pre-line text-sm text-muted-foreground">
                    <span className="font-semibold text-foreground">Хиймэл оюун хариулсан:</span> {q.answer}
                  </p>
                ) : (
                  <p className="text-sm text-red-400">Хариулт өгч чадаагүй</p>
                )}
                {editing?.from === q.id ? (
                  form
                ) : (
                  <div className="flex gap-2">
                    <button className={smallButton} disabled={busy} onClick={() => open({ draft: { ...EMPTY, question: q.text, answer: q.answer.slice(0, CHATBOT_LIMITS.answer) }, from: q.id })}>
                      Хариулт бичих
                    </button>
                    <button className={smallButton} disabled={busy} onClick={() => act(() => send(`/api/admin/chatbot/questions/${q.id}`, "DELETE"))}>
                      Жагсаалтаас хасах
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-foreground">Бэлэн хариултууд</h2>
          <button className={mainButton} disabled={busy} onClick={() => open({ draft: EMPTY })}>
            Хариулт нэмэх
          </button>
        </div>
        {editing && !editing.id && !editing.from && <div className="rounded-xl border border-primary/50 bg-card p-4">{form}</div>}
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {entries.map((entry) => (
            <li key={entry.id} className="space-y-2 p-4 wrap-anywhere">
              {editing?.id === entry.id ? (
                form
              ) : (
                <>
                  <p className="font-semibold text-foreground">
                    {entry.question}
                    {entry.suggested && <span className="ml-2 text-xs font-semibold text-primary">Товч болж харагдана</span>}
                  </p>
                  <p className="whitespace-pre-line text-sm text-foreground">{entry.answer}</p>
                  <p className="text-xs text-muted-foreground">
                    Түлхүүр үг: {entry.keywords || "—"}
                    {entry.link && <> · Холбоос: {entry.link}</>}
                  </p>
                  <div className="flex gap-2">
                    <button className={smallButton} disabled={busy} onClick={() => open({ draft: entry, id: entry.id })}>
                      Засах
                    </button>
                    <button
                      className={`${smallButton} border-red-400/40 text-red-400`}
                      disabled={busy}
                      onClick={() => confirm(`«${entry.question}» хариултыг устгах уу?`) && act(() => send(`/api/admin/chatbot/answers/${entry.id}`, "DELETE"))}
                    >
                      Устгах
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

type FormProps = { editing: Editing; busy: boolean; error: string; onSave: (editing: Editing) => void; onCancel: () => void };

function AnswerForm({ editing, busy, error, onSave, onCancel }: FormProps) {
  const [draft, setDraft] = useState(editing.draft);
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }));
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...editing, draft });
      }}
    >
      <label className={label}>
        Асуулт
        <Input name="question" required maxLength={CHATBOT_LIMITS.question} value={draft.question} onChange={(e) => set({ question: e.target.value })} />
      </label>
      <label className={label}>
        Хариулт
        <textarea name="answer" required rows={4} maxLength={CHATBOT_LIMITS.answer} className={field} value={draft.answer} onChange={(e) => set({ answer: e.target.value })} />
      </label>
      <label className={label}>
        Түлхүүр үг
        <span className={hint}>
          Таслалаар тусгаарлана: «ажлын цаг, цагийн хуваарь». Асуултад эдгээрийн аль нэг нь байвал энэ хариултыг өгнө. Латинаар бичсэн
          асуултад ч таарна.
        </span>
        <Input name="keywords" maxLength={CHATBOT_LIMITS.keywords} value={draft.keywords} onChange={(e) => set({ keywords: e.target.value })} />
      </label>
      <label className={label}>
        Холбоос (заавал биш)
        <span className={hint}>Хариултын доор «Дэлгэрэнгүй» гэж гарна. Жишээ нь: /news</span>
        <Input name="link" maxLength={CHATBOT_LIMITS.link} value={draft.link} onChange={(e) => set({ link: e.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm text-foreground">
        <input name="suggested" type="checkbox" className="size-4 accent-primary" checked={draft.suggested} onChange={(e) => set({ suggested: e.target.checked })} />
        Чатыг нээхэд товч болгож харуулах
      </label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" className={mainButton} disabled={busy}>
          Хадгалах
        </button>
        <button type="button" className={smallButton} disabled={busy} onClick={onCancel}>
          Болих
        </button>
      </div>
    </form>
  );
}

type AiProps = NonNullable<Props["ai"]> & { busy: boolean; onSave: (settings: ChatbotSettings) => void };

function AiSettings({ settings, used, ready, busy, onSave }: AiProps) {
  const [draft, setDraft] = useState(settings);
  const perDay = Number.isFinite(draft.perDay) ? draft.perDay : 0;
  const changed = draft.ai !== settings.ai || draft.model !== settings.model || draft.perDay !== settings.perDay;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-foreground">Хиймэл оюун</h2>
      <form
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(draft);
        }}
      >
        <p className={`text-sm ${ready ? "text-muted-foreground" : "text-red-400"}`}>
          {ready
            ? `Өнөөдөр ${used} асуултыг хиймэл оюунаас асуусан.`
            : "Түлхүүр тохируулаагүй тул хиймэл оюун ажиллахгүй байна. Чатбот зөвхөн бэлэн хариултаар ажиллаж байна."}
        </p>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input name="ai" type="checkbox" className="size-4 accent-primary" checked={draft.ai} onChange={(e) => setDraft({ ...draft, ai: e.target.checked })} />
          Бэлэн хариулт олдохгүй бол хиймэл оюунаас асуух
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Загвар
            <select name="model" className={`${field} h-10`} value={draft.model} onChange={(e) => setDraft({ ...draft, model: e.target.value as ChatbotModel })}>
              {Object.entries(CHATBOT_MODELS).map(([id, model]) => (
                <option key={id} value={id}>
                  {model.label}
                </option>
              ))}
            </select>
          </label>
          <label className={label}>
            Өдөрт хамгийн олондоо хэдэн асуулт
            <Input
              name="perDay"
              type="number"
              required
              min={1}
              max={CHATBOT_MAX_PER_DAY}
              value={Number.isFinite(draft.perDay) ? draft.perDay : ""}
              onChange={(e) => setDraft({ ...draft, perDay: e.target.valueAsNumber })}
            />
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          Хязгаар бүтэн дүүрвэл өдөрт ойролцоогоор {(perDay * CHATBOT_MODELS[draft.model].cost).toFixed(2)} $ зарцуулна.
        </p>
        <button type="submit" className={mainButton} disabled={busy || !changed}>
          Хадгалах
        </button>
      </form>
    </section>
  );
}
