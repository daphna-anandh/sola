import type { Metadata } from "next";
import { signUp } from "@/app/actions/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create an account | SOLA" };

export default function SignupPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-12 sm:px-6">
      <section className="rounded-[2rem] border border-white/90 bg-[#fffdf8]/80 p-6 shadow-[0_18px_50px_rgba(101,76,71,0.09)] backdrop-blur-sm sm:p-9">
        <p className="font-serif text-lg italic text-[#ad746e]">a new little chapter</p>
        <h1 className="mt-1 font-serif text-4xl text-[#26433e]">Start your SOLA story</h1>
        <p className="mt-2 text-[#53645e]">Create an account to keep your trips together.</p>
        <AuthForm action={signUp} mode="signup" />
      </section>
    </main>
  );
}
