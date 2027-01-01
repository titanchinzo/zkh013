"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircleQuestion, Send, X } from "lucide-react";
import { CHATBOT_LIMITS, type ChatbotReply, type ChatbotSuggestion } from "@/lib/chatbot";
import { useFestive } from "@/lib/use-festive";
import { cn } from "@/lib/utils";

// Сайтын чатбот: баруун доод булангийн «Асуух» товч, асуулт хариултын цонх (app/layout.tsx — нийтийн бүх хуудсанд). Асуулт,
// хариулт зөвхөн энэ цонхонд, хуудсыг дахин ачаалахад арилна. Хариулт хаанаас ирдгийг: app/api/chatbot/route.ts.

type Message = { from: "me"; text: string } | ({ from: "bot" } & ChatbotReply);

// Танилцуулах бөмбөлөг: хуудас нээгдсэнээс хойш гарах, өөрөө арилах хугацаа. Нэг зочлолтод нэг удаа
const HINT = { key: "zkh-chatbot-hint", after: 1500, lasts: 12_000 };
const HELLO = "Сайн байна уу! Ангийн тухай, холбоо барих, сайтын талаар асуугаарай.";
// Апп, админ, тоглоом, нэвтрэх хуудсанд гарахгүй
const HIDDEN = ["/app", "/admin", "/togloom", "/desktop-login", "/sign-in", "/sign-up"];
const chip = "rounded-full border border-primary/50 px-3 py-1.5 text-left text-sm text-foreground hover:bg-muted active:bg-muted disabled:opacity-50";

export function Chatbot() {
  const pathname = usePathname();
  if (HIDDEN.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  return <ChatbotWidget />;
}

function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [start, setStart] = useState<{ suggestions: ChatbotSuggestion[]; ai: boolean } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  // Баярын дууны товч (components/festive/music.tsx) яг энэ буланд — түүний дээр гарна
  const lifted = Boolean(useFestive()?.song);

  function show() {
    setOpen(true);
    setHint(false);
    if (start) return;
    fetch("/api/chatbot", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setStart(data))
      .catch(() => {});
  }
  function close() {
    setOpen(false);
    button.current?.focus();
  }

  useEffect(() => {
    try {
      if (sessionStorage.getItem(HINT.key)) return;
    } catch {
      return; // санах ой хаалттай: хуудас бүрд дахин гарч төвөг болохгүй
    }
    const on = window.setTimeout(() => {
      sessionStorage.setItem(HINT.key, "1");
      setHint(true);
    }, HINT.after);
    const off = window.setTimeout(() => setHint(false), HINT.after + HINT.lasts);
    return () => {
      window.clearTimeout(on);
      window.clearTimeout(off);
    };
  }, []);
  useEffect(() => {
    // Утсанд гарыг нь шууд гаргахгүй: асуултын товчнууд харагдаж байг
    if (open && window.matchMedia("(pointer: fine)").matches) input.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "nearest" });
  }, [open, messages, busy]);

  async function ask(shown: string, body: { id: string } | { question: string }) {
    if (busy) return;
    const before = messages.flatMap((m) => (m.from === "me" ? [m.text] : [])).slice(-2);
    setMessages((list) => [...list, { from: "me", text: shown }]);
    setBusy(true);
    setError("");
    const res = await fetch("/api/chatbot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, before }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok || !data) return setError(data?.error ?? "Холбогдож чадсангүй. Дахин оролдоно уу.");
    setMessages((list) => [...list, { from: "bot", ...(data as ChatbotReply) }]);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const question = text.trim();
    if (!question || busy) return;
    setText("");
    ask(question, { question });
  }
  const chips = (list: ChatbotSuggestion[]) =>
    list.length > 0 && (
      <div className="flex flex-wrap gap-2">
        {list.map((s) => (
          <button key={s.id} type="button" className={chip} disabled={busy} onClick={() => ask(s.question, { id: s.id })}>
            {s.question}
          </button>
        ))}
      </div>
    );
  const bubble = "w-fit max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm leading-relaxed wrap-anywhere";
  const place = lifted ? "bottom-[calc(env(safe-area-inset-bottom)+4rem)]" : "bottom-[calc(env(safe-area-inset-bottom)+1rem)]";

  return (
    <div lang="mn" className="in-app:hidden">
      {hint && !open && (
        <div
          data-chatbot-hint
          className={cn(
            "fixed right-22 z-40 flex max-w-[calc(100vw-7rem)] animate-[fade-in-up_0.4s_ease-out] items-center rounded-2xl rounded-br-sm bg-white text-neutral-900 shadow-xl shadow-black/50 motion-reduce:animate-none sm:right-44",
            place
          )}
        >
          <button type="button" onClick={show} className="py-2.5 pl-4 text-left text-sm font-semibold leading-snug">
            Асуух зүйл байна уу?
          </button>
          <button type="button" onClick={() => setHint(false)} aria-label="Санамжийг хаах" className="flex size-11 shrink-0 items-center justify-center text-neutral-600 hover:text-neutral-900">
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      <button
        ref={button}
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Асуулт асуух"
        className={cn(
          "fixed right-4 z-40 flex size-16 flex-col items-center justify-center rounded-full border-2 border-white bg-primary font-bold text-primary-foreground shadow-xl shadow-black/50 transition hover:brightness-110 active:scale-95 sm:h-14 sm:w-auto sm:min-w-14 sm:flex-row sm:gap-2 sm:px-5",
          place,
          open && "invisible"
        )}
      >
        {hint && <span className="absolute inset-0 -z-10 animate-[ping_1.5s_ease-out_4_both] rounded-full bg-primary motion-reduce:hidden" aria-hidden />}
        <MessageCircleQuestion className="size-6" aria-hidden />
        {/* Монгол бичгийн горимд зөвхөн дүрс */}
        <span className="text-xs leading-tight sm:text-base mgl:hidden">Асуух</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Асуулт, хариулт"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="fixed inset-x-2 bottom-2 z-50 flex h-[min(34rem,calc(100dvh-1rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/60 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-border py-2 pl-4 pr-2">
            <p className="font-bold text-foreground">Асуулт, хариулт</p>
            <button type="button" onClick={close} aria-label="Хаах" className="flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4" aria-live="polite">
            <p className={cn(bubble, "bg-muted text-foreground")}>{HELLO}</p>
            {chips(start?.suggestions ?? [])}
            {messages.map((m, i) =>
              m.from === "me" ? (
                <p key={i} className={cn(bubble, "ml-auto bg-primary text-primary-foreground")}>
                  {m.text}
                </p>
              ) : (
                <div key={i} className="space-y-2" data-source={m.source}>
                  <div className={cn(bubble, "bg-muted text-foreground")}>
                    {m.answer}
                    {m.link && (
                      <Link href={m.link} onClick={close} className="mt-1 block font-semibold text-primary hover:underline">
                        Дэлгэрэнгүй →
                      </Link>
                    )}
                    {m.source === "ai" && <span className="mt-1 block text-xs text-muted-foreground">Хиймэл оюуны хариулт, алдаатай байж болно</span>}
                  </div>
                  {chips(m.suggestions)}
                </div>
              )
            )}
            {busy && <p className={cn(bubble, "animate-pulse bg-muted text-muted-foreground")}>Хариулж байна…</p>}
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={submit} className="space-y-1.5 border-t border-border p-3">
            <div className="flex gap-2">
              <input
                ref={input}
                name="chatbot-question"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={CHATBOT_LIMITS.question}
                autoComplete="off"
                placeholder="Асуултаа бичнэ үү"
                aria-label="Асуулт"
                // 16px — iPhone талбар руу томруулж ойртохгүй
                className="h-11 min-w-0 flex-1 rounded-full border border-border bg-background px-4 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              />
              <button type="submit" disabled={busy || !text.trim()} aria-label="Илгээх" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50">
                <Send className="size-5" aria-hidden />
              </button>
            </div>
            <p className="px-1 text-xs text-muted-foreground">
              Хувийн мэдээллээ бүү бичээрэй.{start?.ai && " Зарим асуултыг гадаадын хиймэл оюунд (Claude, АНУ) илгээж хариулна."}{" "}
              <Link href="/privacy" onClick={close} className="underline hover:text-foreground">
                Нууцлал
              </Link>
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
