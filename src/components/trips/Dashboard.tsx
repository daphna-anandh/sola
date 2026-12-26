"use client";

import Link from "next/link";
import { useState } from "react";
import { themes } from "@/config/themes";
import {
  clearLegacyTrips,
  importLegacyTrips,
  refreshTrips,
  useLegacyTrips,
  useTrips,
} from "@/lib/store";
import { countdown, localToday, overlapping, status } from "@/lib/trips";
import type { Trip } from "@/types/trip";
import { themeVars } from "../ThemePreview";
import { Cover } from "./Cover";
import { TripActions } from "./TripActions";

function Card({ trip, all }: { trip: Trip; all: Trip[] }) {
  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const today = localToday();
  const clashes = trip.archived ? [] : overlapping(trip, all);
  return (
    <li style={{ ...themeVars(theme), borderRadius: "1.5rem", border: theme.card.border }} className="overflow-hidden">
      <Link href={`/trips/${trip.id}`} className="block">
        <Cover theme={theme} src={trip.cover} />
        <div className={`px-5 pt-4 ${theme.backgroundImage ? "backdrop-blur-[2px]" : ""}`} style={theme.panel ? { background: theme.panel } : undefined}>
          <h3 className="font-serif text-2xl break-words">{trip.name}</h3>
          <p className="break-words">{trip.destinations.join(" · ")}</p>
          <p className="mt-1 text-sm text-(--accent)">{status(trip, today)} · {countdown(trip, today)}</p>
        </div>
      </Link>
      <div className={`px-5 pt-3 pb-4 ${theme.backgroundImage ? "backdrop-blur-[2px]" : ""}`} style={theme.panel ? { background: theme.panel } : undefined}>
        {clashes.length > 0 && <p className="mb-2 text-sm">💭 Dates overlap with {clashes.map((c) => c.name).join(", ")}</p>}
        <TripActions trip={trip} />
      </div>
    </li>
  );
}

export function Dashboard() {
  const state = useTrips();
  const legacy = useLegacyTrips();
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");

  async function importTrips() {
    if (!legacy?.trips.length) return;
    const confirmed = window.confirm(
      `Import ${legacy.trips.length} browser-saved ${legacy.trips.length === 1 ? "trip" : "trips"} into your SOLA account? This sends the trip details, itinerary, packing lists, and cover images to Supabase. Your browser copy will stay until the import is verified.`,
    );
    if (!confirmed) return;

    setImporting(true);
    setImportError("");
    try {
      const error = await importLegacyTrips(legacy.trips);
      if (error) {
        setImportError(error);
        return;
      }

      const refreshError = await refreshTrips();
      if (refreshError) {
        setImportError("The trips were sent, but SOLA couldn't verify the saved records. Your browser copy is unchanged; retry the import.");
        return;
      }

      clearLegacyTrips();
    } catch {
      setImportError("The trips couldn't be imported. Your browser copy is unchanged; retry when your connection is available.");
    } finally {
      setImporting(false);
    }
  }

  if (!state) return <p role="status" className="p-10 text-center">Loading your trips…</p>;
  const active = state.trips.filter((t) => !t.archived).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const archived = state.trips.filter((t) => t.archived);
  const today = localToday();
  const destinationCount = new Set(
    state.trips.flatMap((trip) => trip.destinations.map((destination) => destination.trim().toLocaleLowerCase())),
  ).size;
  const upcomingCount = active.filter((trip) => trip.startDate > today).length;
  const completedCount = active.filter((trip) => status(trip, today) === "Completed").length;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">My trips</h1>
        <div className="flex items-center gap-4">
          <Link href="/wardrobe" className="underline">Wardrobe</Link>
          <Link href="/settings" className="underline">Settings</Link>
          <Link href="/trips/new" className="rounded-full bg-accent px-5 py-2 font-semibold text-white">+ New trip</Link>
        </div>
      </div>
      {state.error && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
          <p>{state.error}</p>
          <button className="font-semibold underline" onClick={() => void refreshTrips()}>Retry</button>
        </div>
      )}
      {!state.error && <p className="mt-2 text-sm">Your trips are saved to your SOLA account.</p>}
      {legacy?.error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">{legacy.error}</p>}
      {legacy && legacy.trips.length > 0 && (
        <section className="mt-6 rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="font-serif text-2xl">Import trips from this browser</h2>
          <p className="mt-1 text-sm">
            Found {legacy.trips.length} saved {legacy.trips.length === 1 ? "trip" : "trips"} on this device.
            Importing copies their details, itinerary, packing lists, and cover images to your account.
            The browser copy is kept unless the import is verified.
          </p>
          {importError && <p role="alert" className="mt-3 text-red-800">{importError}</p>}
          <button
            type="button"
            disabled={importing || Boolean(state.error)}
            onClick={() => void importTrips()}
            className="mt-4 rounded-full bg-accent px-5 py-2 font-semibold text-white disabled:opacity-50"
          >
            {importing ? "Importing trips…" : `Import ${legacy.trips.length} ${legacy.trips.length === 1 ? "trip" : "trips"}`}
          </button>
        </section>
      )}
      {!state.error && (
        <section aria-labelledby="travel-stats-title" className="mt-8">
          <h2 id="travel-stats-title" className="font-serif text-2xl">Your travel stats</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {[
              ["Trips", String(state.trips.length), "Across your account"],
              ["Destinations", String(destinationCount), "Distinct saved names"],
              ["Upcoming", String(upcomingCount), "Trips not yet started"],
              ["Completed", String(completedCount), "Trips that have ended"],
              ["Countries", "—", "Available when places are mapped"],
              ["Memories", "—", "Available with the memories milestone"],
            ].map(([label, value, note]) => (
              <div key={label} className="rounded-2xl bg-white/80 p-4">
                <dt className="text-sm">{label}</dt>
                <dd className="mt-1 font-serif text-3xl">{value}</dd>
                <p className="mt-1 text-xs">{note}</p>
              </div>
            ))}
          </dl>
        </section>
      )}
      {!state.error && active.length === 0 && (
        <div className="mt-10 rounded-3xl bg-white p-10 text-center">
          <p aria-hidden className="text-4xl">🏝️</p>
          <p className="mt-3 font-serif text-2xl">Where to first?</p>
          <Link href="/trips/new" className="mt-2 inline-block underline">Plan a trip</Link>
        </div>
      )}
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {active.map((t) => <Card key={t.id} trip={t} all={state.trips} />)}
      </ul>
      {archived.length > 0 && (
        <>
          <h2 className="mt-12 font-serif text-2xl">Archived</h2>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {archived.map((t) => <Card key={t.id} trip={t} all={state.trips} />)}
          </ul>
        </>
      )}
    </main>
  );
}
