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
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-12 sm:px-6">
      <section className="rounded-[2rem] border border-white/90 bg-[#fffdf8]/80 p-6 shadow-[0_18px_50px_rgba(101,76,71,0.09)] backdrop-blur-sm sm:p-9">
        <p className="font-serif text-lg italic text-[#ad746e]">your plans missed you</p>
        <h1 className="mt-1 font-serif text-4xl text-[#26433e]">Welcome back</h1>
        <p className="mt-2 text-[#53645e]">Log in to pick up where your next trip begins.</p>
        <Suspense fallback={null}>
          <ConfirmationError searchParams={searchParams} />
        </Suspense>
        <AuthForm action={signIn} mode="login" />
      </section>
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
