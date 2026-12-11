"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, updatePassword } from "@/app/actions/auth";

export function PasswordForm({ mode }: { mode: "forgot" | "reset" }) {
  const isReset = mode === "reset";
  const [state, formAction, pending] = useActionState(isReset ? updatePassword : requestPasswordReset, {});
  const name = isReset ? "password" : "email";

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={name} className="font-semibold">{isReset ? "New password" : "Email"}</label>
        <input
          id={name}
          name={name}
          type={name}
          autoComplete={isReset ? "new-password" : "email"}
          minLength={isReset ? 8 : undefined}
          maxLength={isReset ? 128 : 254}
          required
          className="rounded-xl border border-foreground/20 bg-white px-4 py-3"
        />
      </div>
      {state.error && <p role="alert" className="text-sm text-red-800">{state.error}</p>}
      {state.notice && <p role="status" className="text-sm">{state.notice}</p>}
      <button type="submit" disabled={pending} className="rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Please wait…" : isReset ? "Save new password" : "Send reset link"}
      </button>
      <Link href="/login" className="text-sm underline underline-offset-2">Back to log in</Link>
    </form>
  );
}
