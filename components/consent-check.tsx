"use client";

import { PRIVACY_VERSION } from "@/lib/privacy";
import { cn } from "@/lib/utils";

/**
 * Маягт дахь «зөвшөөрч байна» тэмдэглэгээ — урьдчилж тэмдэглээгүй, тэмдэглэхгүй бол маягт илгээгдэхгүй. Тэмдэглэвэл
 * consent талбарт энэ хүний харж буй бодлогын хувилбар орно (сервер consentError-оор шалгана, lib/privacy.ts).
 */
export function ConsentCheck({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 text-sm text-foreground", className)}>
      <input
        type="checkbox"
        name="consent"
        value={PRIVACY_VERSION}
        required
        // Тэмдэглэхгүй илгээхэд хөтөч өөрийн хэлээр биш, монголоор хэлнэ
        onInvalid={(e) => e.currentTarget.setCustomValidity("Зөвшөөрч байвал энд тэмдэглэнэ үү")}
        onChange={(e) => e.currentTarget.setCustomValidity("")}
        className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]"
      />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
