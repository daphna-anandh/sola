"use client";

import Link from "next/link";
import { useState } from "react";
import { deleteTrip, duplicateTrip, updateTrip } from "@/lib/store";
import type { Trip } from "@/types/trip";

export function TripActions({ trip, onDeleted }: { trip: Trip; onDeleted?: () => void }) {
  const [message, setMessage] = useState("");

  function run(action: () => void, done: string) {
    try {
      action();
      setMessage(done);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "That didn't work.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
      <Link className="underline" href={`/trips/${trip.id}/edit`}>Edit</Link>
      <button className="underline" onClick={() => run(() => duplicateTrip(trip.id), "Duplicated.")}>Duplicate</button>
      <button className="underline" onClick={() => run(() => updateTrip(trip.id, { archived: !trip.archived }), trip.archived ? "Restored." : "Archived.")}>
        {trip.archived ? "Unarchive" : "Archive"}
      </button>
      <button className="underline" onClick={() => {
        if (!window.confirm(`Delete "${trip.name}"? This can't be undone.`)) return;
        run(() => { deleteTrip(trip.id); onDeleted?.(); }, "Deleted.");
      }}>Delete</button>
      <span role="status">{message}</span>
    </div>
  );
}
