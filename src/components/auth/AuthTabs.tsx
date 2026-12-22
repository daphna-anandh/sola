"use client";

import { useState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { AuthForm } from "./AuthForm";
import { OAuthButtons } from "./OAuthButtons";

type Mode = "login" | "signup";

export function AuthTabs({ initial }: { initial: Mode }) {
  const [mode, setMode] = useState<Mode>(initial);
  const choose = (next: Mode) => {
    setMode(next);
    window.history.replaceState(null, "", next === "login" ? "/login" : "/signup");
  };

  return (
    <>
      <h1 className="font-serif text-4xl">{mode === "login" ? "Welcome back" : "Start your SOLA story"}</h1>
      <div role="group" aria-label="Log in or sign up" className="mt-5 flex gap-2">
        {(["login", "signup"] as const).map((m) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => choose(m)}
            className="rounded-full border-2 border-accent px-5 py-1.5 font-semibold aria-pressed:bg-accent aria-pressed:text-white">
            {m === "login" ? "Log in" : "Sign up"}
          </button>
        ))}
      </div>
      <OAuthButtons key={`oauth-${mode}`} mode={mode} />
      {/* The key resets typed values and messages when switching. */}
      <AuthForm key={mode} action={mode === "login" ? signIn : signUp} mode={mode} />
      {mode === "signup" && (
        <p className="mt-4 text-sm">By signing up you agree to the <a href="/terms" className="underline">terms</a> and <a href="/privacy" className="underline">privacy notice</a>.</p>
      )}
    </>
  );
}
