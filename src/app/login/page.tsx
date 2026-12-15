import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthTabs } from "@/components/auth/AuthTabs";

export const metadata: Metadata = { title: "Log in | SOLA" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <Suspense fallback={null}>
        <ConfirmationError searchParams={searchParams} />
      </Suspense>
      <AuthTabs initial="login" />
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
