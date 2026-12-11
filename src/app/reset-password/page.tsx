import type { Metadata } from "next";
import { PasswordForm } from "@/components/auth/PasswordForm";

export const metadata: Metadata = { title: "New password | SOLA" };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="font-serif text-4xl">Choose a new password</h1>
      <PasswordForm mode="reset" />
    </main>
  );
}
