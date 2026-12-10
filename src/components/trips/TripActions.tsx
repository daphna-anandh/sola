"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteTrip, duplicateTrip, updateTrip } from "@/lib/store";
import type { Trip } from "@/types/trip";

export function TripActions({ trip, onDeleted }: { trip: Trip; onDeleted?: () => void }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function run(action: () => Promise<unknown>, done: string) {
    if (pending) return;
    setPending(true);
    try {
      await action();
      setMessage(done);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
      <Link className="underline" href={`/trips/${trip.id}/edit`}>Edit</Link>
      <button disabled={pending} className="underline disabled:opacity-50" onClick={() => void run(() => duplicateTrip(trip.id), "Duplicated.")}>Duplicate</button>
      <button disabled={pending} className="underline disabled:opacity-50" onClick={() => void run(() => updateTrip(trip.id, { archived: !trip.archived }), trip.archived ? "Restored." : "Archived.")}>
        {trip.archived ? "Unarchive" : "Archive"}
      </button>
      <button disabled={pending} className="underline disabled:opacity-50" onClick={() => {
        if (!window.confirm(`Delete "${trip.name}"? This can't be undone.`)) return;
        void run(async () => {
          await deleteTrip(trip.id);
          onDeleted?.();
        }, "Deleted.");
      }}>Delete</button>
      <span role="status">{message}</span>
    </div>
  );
}
