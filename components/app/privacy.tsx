"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Screen } from "@/components/app/screen";
import { PrivacyPolicy } from "@/components/privacy-policy";
import { PRIVACY_VERSION } from "@/lib/privacy";

// Аппын «Нууцлалын бодлого» (/app?privacy=1): бүртгүүлэх маягтаас, «Нүүр»-ээс нээнэ.

/**
 * «Нүүр» дээрх мөр — бодлогын одоогийн хувилбарыг зөвшөөрөөгүй хүнд (энэ алхам гарахаас өмнө бүртгүүлсэн, эсвэл бодлого
 * шинэчлэгдсэн). Аппыг хаахгүй: улаан дохио, чат зөвшөөрөл өгөхөөс өмнө ч ажиллана.
 */
export function ConsentCard({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-xl border border-primary/50 bg-primary/10 p-4 text-left hover:bg-muted active:bg-muted"
    >
      <ShieldCheck className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 flex-1 font-semibold text-foreground">
        Нууцлалын бодлоготой танилцаж, зөвшөөрнө үү
        <span className="block text-xs font-normal text-muted-foreground">
          Апп таны ямар мэдээллийг, юунд ашиглаж, хэдий хугацаанд хадгалдаг тухай
        </span>
      </span>
    </button>
  );
}

/** onAgreed — өгсөн бол доор нь зөвшөөрөх товчтой; rail — компьютерт зүүн талын цэс харагдаж байгаа эсэх */
export function PrivacyScreen({ onBack, onAgreed, rail = true }: { onBack: () => void; onAgreed?: () => void; rail?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function agree() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/app/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: PRIVACY_VERSION }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError((await res?.json().catch(() => null))?.error ?? "Хадгалж чадсангүй. Дахин оролдоно уу.");
    onAgreed?.();
  }

  return (
    <Screen title="Нууцлалын бодлого" onBack={onBack} rail={rail}>
      <PrivacyPolicy />
      {onAgreed && (
        <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-border bg-background px-4 py-3 desktop:mx-0 desktop:px-0">
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button
            onClick={agree}
            disabled={busy}
            className="h-11 w-full rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-50"
          >
            {busy ? "Хадгалж байна..." : "Танилцлаа, зөвшөөрч байна"}
          </button>
        </div>
      )}
    </Screen>
  );
}
