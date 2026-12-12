"use client";

import { useState } from "react";
import { signOut } from "@/app/actions/auth";

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function logOut() {
    setPending(true);
    setError("");
    try {
      const result = await signOut();
      if (!result.error) {
        // A full page load drops the trips held in memory for this account.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/login");
        return;
      }
      setError(result.error);
    } catch {
      setError("We couldn't log you out. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={() => void logOut()} className="hover:underline disabled:opacity-50">
        {pending ? "Signing out…" : "Sign out"}
      </button>
      {error && <span role="alert" className="text-sm text-red-800">{error}</span>}
    </>
  );
}
