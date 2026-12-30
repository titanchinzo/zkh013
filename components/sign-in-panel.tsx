"use client";

import Link from "next/link";
import { SignIn, SignUp } from "@clerk/nextjs";
import { DesktopBrowserSignIn, useInDesktopApp } from "@/components/app/desktop-login";
import { GOOGLE_SIGN_IN } from "@/lib/sign-in";

// Google товч: тохируулаагүй бол (lib/sign-in.ts) болон компьютерийн апп дотор (Google хориглодог) нууна
const HIDE_SOCIAL = { elements: { socialButtonsRoot: { display: "none" }, dividerRow: { display: "none" } } };

/** Нэвтрэх, бүртгүүлэх хуудас: компьютерийн апп дотор эхэнд «Хөтчөөр нэвтрэх», доор нь и-мэйлээр, нууцлалын бодлогын холбоос */
export function SignInPanel({ mode }: { mode: "sign-in" | "sign-up" }) {
  const desktop = useInDesktopApp();
  const appearance = GOOGLE_SIGN_IN && !desktop ? undefined : HIDE_SOCIAL;
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-6">
      {desktop && (
        <div className="w-full max-w-[25rem] rounded-xl border border-border bg-card p-4">
          <DesktopBrowserSignIn />
        </div>
      )}
      {mode === "sign-in" ? <SignIn appearance={appearance} /> : <SignUp appearance={appearance} />}
      <p className="max-w-[25rem] text-center text-xs text-muted-foreground">
        И-мэйл, нэрийг тань нэвтрэх, урилга илгээхэд ашиглана.
        <Link href="/privacy" className="block text-primary underline">
          Нууцлалын бодлого
        </Link>
      </p>
    </div>
  );
}
