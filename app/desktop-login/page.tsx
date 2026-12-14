import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectToDatabase } from "@/lib/mongodb";
import Personnel from "@/lib/models/Personnel";
import { personnelLabel } from "@/lib/hr";
import { isLoopbackPort, isSignInState } from "@/lib/sign-in";
import { DesktopLoginConfirm } from "@/components/app/desktop-login";

export const metadata: Metadata = { title: "Компьютерийн апп-д нэвтрэх", robots: { index: false, follow: false } };

/**
 * Компьютерийн аппын «Хөтчөөр нэвтрэх»: апп энэ хуудсыг үндсэн хөтөч дээр нээнэ (?port=&state=). Хөтөч дээр нэвтэрсэн
 * (Google, и-мэйл) хүн «Апп-д нэвтрэх» дарахад нэг удаагийн тасалбар тэр компьютерийн апп руу (127.0.0.1) очно.
 */
export default async function DesktopLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const port = Number(params.port);
  const state = typeof params.state === "string" ? params.state : "";
  const valid = isLoopbackPort(port) && isSignInState(state);

  const { userId } = await auth();
  if (valid && !userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/desktop-login?port=${port}&state=${state}`)}`);

  let name = "";
  if (valid && userId) {
    await connectToDatabase();
    const person = await Personnel.findOne({ userId }).select("rank name").lean<{ rank: string; name: string }>();
    const user = person ? null : await currentUser();
    name = person ? personnelLabel(person) : (user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? "");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-background tactical-grid px-4">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 text-center">
        <Image src="/app-icon-192.png" alt="" width={72} height={72} className="mx-auto" priority />
        <h1 className="text-lg font-bold text-foreground">Компьютерийн апп-д нэвтрэх</h1>
        {valid ? (
          <DesktopLoginConfirm port={port} state={state} name={name} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Холбоос буруу байна. «013 анги» апп дээрх «Хөтчөөр нэвтрэх» товчийг дахин дарна уу.
          </p>
        )}
      </div>
    </main>
  );
}
