import type { Metadata } from "next";
import { Suspense } from "react";
import { signIn } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Log in | SOLA" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="font-serif text-4xl">Welcome back</h1>
      <p className="mt-2">Log in to pick up where your next trip begins.</p>
      <Suspense fallback={null}>
        <ConfirmationError searchParams={searchParams} />
      </Suspense>
      <AuthForm action={signIn} mode="login" />
    </main>
  );
}

async function ConfirmationError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (error !== "confirmation") return null;

  return (
    <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-800">
      That confirmation link is invalid or has expired. Try creating your account again.
    </p>
  );
}
