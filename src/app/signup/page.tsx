import type { Metadata } from "next";
import { AuthTabs } from "@/components/auth/AuthTabs";

export const metadata: Metadata = { title: "Sign up | SOLA" };

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <AuthTabs initial="signup" />
    </main>
  );
}
