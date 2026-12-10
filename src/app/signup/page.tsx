import type { Metadata } from "next";
import { signUp } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create an account | SOLA" };

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="font-serif text-4xl">Start your SOLA story</h1>
      <p className="mt-2">Create an account to keep your trips together.</p>
      <AuthForm action={signUp} mode="signup" />
    </main>
  );
}
