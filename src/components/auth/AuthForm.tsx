"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { AuthActionState } from "@/app/actions/auth";

type AuthAction = (
  previousState: AuthActionState,
  formData: FormData,
) => Promise<AuthActionState>;

type AuthFormProps = {
  action: AuthAction;
  mode: "login" | "signup";
};

export function AuthForm({ action, mode }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      {isSignup && (
        <div className="flex flex-col gap-1">
          <label htmlFor="displayName" className="font-semibold">Name</label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={80}
            required
            className="rounded-xl border border-foreground/20 bg-white px-4 py-3"
          />
        </div>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="font-semibold">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          className="rounded-xl border border-foreground/20 bg-white px-4 py-3"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="font-semibold">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          minLength={isSignup ? 8 : undefined}
          maxLength={128}
          required
          className="rounded-xl border border-foreground/20 bg-white px-4 py-3"
        />
      </div>
      {!isSignup && (
        <Link href="/forgot-password" className="self-start text-sm underline underline-offset-2">
          Forgot password?
        </Link>
      )}
      {state.error && <p role="alert" className="text-sm text-red-800">{state.error}</p>}
      {state.notice && <p role="status" className="text-sm">{state.notice}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Please wait…" : isSignup ? "Create account" : "Log in"}
      </button>
      <p className="text-sm">
        {isSignup ? "Already have an account? " : "New to SOLA? "}
        <Link href={isSignup ? "/login" : "/signup"} className="underline underline-offset-2">
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}
