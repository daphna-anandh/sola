"use client";

import Link from "next/link";
import { themes } from "@/config/themes";
import { useTrips } from "@/lib/store";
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
        <div className="px-5 pt-4">
          <h3 className="font-serif text-2xl break-words">{trip.name}</h3>
          <p className="break-words">{trip.destinations.join(" · ")}</p>
          <p className="mt-1 text-sm text-(--accent)">{status(trip, today)} · {countdown(trip, today)}</p>
        </div>
      </Link>
      <div className="px-5 pt-3 pb-4">
        {clashes.length > 0 && <p className="mb-2 text-sm">💭 Dates overlap with {clashes.map((c) => c.name).join(", ")}</p>}
        <TripActions trip={trip} />
      </div>
    </li>
  );
}

export function Dashboard() {
  const state = useTrips();
  if (!state) return <p role="status" className="p-10 text-center">Loading your trips…</p>;
  const active = state.trips.filter((t) => !t.archived).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const archived = state.trips.filter((t) => t.archived);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl">My trips</h1>
        <Link href="/trips/new" className="rounded-full bg-accent px-5 py-2 font-semibold text-white">+ New trip</Link>
      </div>
      {state.error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">{state.error}</p>}
      <p className="mt-2 text-sm">Trips are saved only in this browser for now.</p>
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
