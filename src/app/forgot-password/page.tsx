import type { Metadata } from "next";
import { Suspense } from "react";
import { PasswordForm } from "@/components/auth/PasswordForm";

export const metadata: Metadata = { title: "Forgot password | SOLA" };

type Props = { searchParams: Promise<{ error?: string }> };

export default function ForgotPasswordPage({ searchParams }: Props) {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="font-serif text-4xl">Forgot your password?</h1>
      <p className="mt-2">We&apos;ll email you a link to choose a new one.</p>
      <Suspense fallback={null}>
        <LinkError searchParams={searchParams} />
      </Suspense>
      <PasswordForm mode="forgot" />
    </main>
  );
}

async function LinkError({ searchParams }: Props) {
  const { error } = await searchParams;
  if (error !== "link") return null;

  return (
    <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">
      That reset link didn&apos;t work. It may have expired or been opened in a different browser. Request a new one here.
    </p>
  );
}
