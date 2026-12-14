"use client";

import { useState, useSyncExternalStore } from "react";
import { useClerk } from "@clerk/nextjs";
import { desktopApp } from "@/lib/desktop-client";
import { GOOGLE_SIGN_IN } from "@/lib/sign-in";

const button =
  "flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60";

/**
 * /desktop-login (үндсэн хөтөч дээр): нэвтэрсэн хүн өөрийнхөө нэрийг шалгаад «Апп-д нэвтрэх» дарна — нэг удаагийн
 * тасалбар зөвхөн энэ компьютер дээр хүлээж буй апп руу (127.0.0.1) очно.
 */
export function DesktopLoginConfirm({ port, state, name }: { port: number; state: string; name: string }) {
  const { signOut } = useClerk();
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  async function send() {
    setStatus("sending");
    const res = await fetch("/api/desktop/login", { method: "POST" }).catch(() => null);
    const ticket = res?.ok ? ((await res.json().catch(() => null))?.ticket as string | undefined) : undefined;
    if (!ticket) {
      setStatus("error");
      return;
    }
    const query = new URLSearchParams({ state, ticket });
    window.location.href = `http://127.0.0.1:${port}/signed-in?${query}`;
  }

  // Өөр хүний нэрээр нэвтэрсэн хөтөч (дундын компьютер г.м) — гараад өөрийнхөөрөө нэвтэрнэ
  const here = `/desktop-login?port=${port}&state=${encodeURIComponent(state)}`;

  return (
    <div className="space-y-4">
      {name && (
        <p className="text-sm text-muted-foreground">
          Нэвтэрсэн бүртгэл: <span className="font-semibold text-foreground">{name}</span>
        </p>
      )}
      <p className="text-sm text-muted-foreground">Энэ компьютер дээрх «013 анги» апп энэ бүртгэлээр нэвтэрнэ.</p>
      <button onClick={send} disabled={status === "sending"} className={button}>
        {status === "sending" ? "Нэвтэрч байна..." : "Апп-д нэвтрэх"}
      </button>
      {status === "error" && (
        <p className="text-sm text-red-400">Алдаа гарлаа. Хуудсаа шинэчлээд дахин оролдоно уу.</p>
      )}
      <button
        onClick={() => signOut({ redirectUrl: here })}
        className="w-full text-sm text-muted-foreground hover:text-primary"
      >
        Өөр бүртгэлээр нэвтрэх
      </button>
    </div>
  );
}

type BrowserSignIn = { signInWithBrowser?: () => Promise<boolean> };

const subscribe = () => () => {};
const bridge = () => desktopApp() as (ReturnType<typeof desktopApp> & BrowserSignIn) | null;

/**
 * Компьютерийн апп дотор: «Хөтчөөр нэвтрэх» — Chrome, Edge г.м үндсэн хөтөч нээгдэж тэнд нэвтэрнэ (Google-ээр ч).
 * Хөтөч дээр аль хэдийн нэвтэрсэн бол нэг товшоод л болно. Хөтөч дээр, хуучин хувилбарын апп дотор харагдахгүй.
 */
export function DesktopBrowserSignIn({ className = "" }: { className?: string }) {
  const available = useSyncExternalStore(subscribe, () => Boolean(bridge()?.signInWithBrowser), () => false);
  const [status, setStatus] = useState<"idle" | "waiting" | "error">("idle");
  if (!available) return null;

  async function start() {
    const ok = await bridge()?.signInWithBrowser?.().catch(() => false);
    setStatus(ok ? "waiting" : "error");
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <button onClick={start} className={button}>
        Хөтчөөр нэвтрэх{GOOGLE_SIGN_IN ? " (Google, и-мэйл)" : ""}
      </button>
      <p className="text-xs text-muted-foreground">
        {status === "waiting"
          ? "Хөтөч дээр нээгдсэн хуудсанд нэвтэрч, «Апп-д нэвтрэх» товчийг дарна уу."
          : status === "error"
            ? "Хөтөч нээж чадсангүй. Дахин оролдох эсвэл доороос и-мэйлээр нэвтэрнэ үү."
            : "Chrome, Edge зэрэг хөтөч нээгдэнэ — тэнд аль хэдийн нэвтэрсэн бол нэг товшоод л болно."}
      </p>
    </div>
  );
}

/** Компьютерийн апп дотор эсэх (hydration-д аюулгүй: сервер дээр, анхны зурагт false) */
export function useInDesktopApp() {
  return useSyncExternalStore(subscribe, () => Boolean(desktopApp()), () => false);
}
