import { SignInPanel } from "@/components/sign-in-panel";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background tactical-grid">
      {/* Google-ээр нэвтрэх: lib/sign-in.ts (GOOGLE_SIGN_IN). Компьютерийн апп дотор «Хөтчөөр нэвтрэх» нэмэгдэнэ */}
      <SignInPanel mode="sign-in" />
    </div>
  );
}
