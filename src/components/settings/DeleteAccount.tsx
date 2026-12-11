"use client";

import { useState, type FormEvent } from "react";
import { deleteAccount } from "@/app/actions/account";

export function DeleteAccount() {
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!window.confirm("Delete your account and every trip in it? This can't be undone.")) return;
    setPending(true);
    setError("");
    try {
      const result = await deleteAccount(password);
      if (!result.error) {
        // A full page load drops everything held in memory for this account.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
        return;
      }
      setError(result.error);
    } catch {
      setError("Your account couldn't be deleted. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3">
      <p className="text-sm">This permanently removes your account, trips, itineraries and packing lists. Download your data first if you want a copy.</p>
      <label className="font-semibold">Your password
        <input type="password" required maxLength={128} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
          className="mt-1 block w-full rounded-xl border border-foreground/20 bg-white px-4 py-3 font-normal" />
      </label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button type="submit" disabled={pending} className="self-start rounded-full border border-red-800 px-6 py-3 font-semibold text-red-800 disabled:opacity-60">
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
