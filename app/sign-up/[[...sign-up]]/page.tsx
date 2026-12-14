import { SignInPanel } from "@/components/sign-in-panel";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background tactical-grid">
      {/* Google-ээр бүртгүүлэх: lib/sign-in.ts (GOOGLE_SIGN_IN) */}
      <SignInPanel mode="sign-up" />
    </div>
  );
}
