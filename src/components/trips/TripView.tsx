"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { themes } from "@/config/themes";
import { percentPacked } from "@/lib/packing";
import { useTrips } from "@/lib/store";
import { countdown, duration, localToday, overlapping, status } from "@/lib/trips";
import { themeVars } from "../ThemePreview";
import { Cover } from "./Cover";
import { TripActions } from "./TripActions";
import { TripForm } from "./TripForm";

export function TripView({ editing = false }: { editing?: boolean }) {
  const { tripId } = useParams<{ tripId: string }>();
  const saved = useSearchParams().get("saved");
  const router = useRouter();
  const state = useTrips();

  if (!state) return <p role="status" className="p-10 text-center">Loading your trip…</p>;
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip isn't saved in this browser."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }
  if (editing) return <TripForm key={trip.id} trip={trip} />;

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const today = localToday();
  const days = duration(trip.startDate, trip.endDate);
  const activities = [...(trip.activities ?? [])]
    .filter((activity) => activity.date >= trip.startDate && activity.date <= trip.endDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const activityPreview = activities.slice(0, 3);
  const clashes = trip.archived ? [] : overlapping(trip, state.trips);
  const date = (d: string) =>
    new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-6 py-8">
        <Link href="/dashboard" className="underline">← My trips</Link>
        {saved && <p role="status" className="rounded-xl bg-white/80 p-3 text-green-800">Trip saved ✨</p>}
        <div className="overflow-hidden rounded-3xl"><Cover theme={theme} src={trip.cover} className="h-56" /></div>
        <h1 className="text-4xl break-words" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>{trip.name}</h1>
        <p className="break-words">{trip.destinations.join(" · ")}</p>
        <p className="text-2xl text-(--accent)">{countdown(trip, today)}</p>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Dates", `${date(trip.startDate)} to ${date(trip.endDate)}`],
            ["Length", `${days} ${days === 1 ? "day" : "days"}`],
            ["Status", status(trip, today)],
            ["Travellers", trip.travellers === "solo" ? "Solo" : "Group"],
            ...(trip.budget !== null ? [["Budget", `${trip.currency} ${trip.budget.toLocaleString("en-IN")}`]] : []),
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-white/70 p-3">
              <dt className="text-sm">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        {trip.description && <p className="whitespace-pre-wrap break-words">{trip.description}</p>}
        {clashes.length > 0 && <p>💭 Dates overlap with {clashes.map((c) => c.name).join(", ")}</p>}
        <section aria-labelledby="itinerary-preview-title" className="rounded-3xl bg-white/70 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="itinerary-preview-title" className="font-serif text-2xl">Itinerary preview</h2>
            <span className="text-sm">{activities.length} {activities.length === 1 ? "activity" : "activities"} planned</span>
          </div>
          {activityPreview.length === 0 ? (
            <p className="mt-3 text-sm">No activities planned yet. Add the first stop to your itinerary.</p>
          ) : (
            <ol className="mt-3 flex flex-col gap-3">
              {activityPreview.map((activity) => (
                <li key={activity.id} className="rounded-2xl bg-white p-3">
                  <p className="font-semibold">{activity.title}</p>
                  <p className="text-sm">
                    {date(activity.date)}
                    {activity.start && ` · ${activity.start}${activity.end ? `–${activity.end}` : ""}`}
                    {` · ${activity.category}`}
                  </p>
                  {activity.location && <p className="text-sm">{activity.location}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
        <div className="flex flex-wrap gap-3">
          <Link href={`/trips/${trip.id}/itinerary`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Open itinerary
          </Link>
          <Link href={`/trips/${trip.id}/packing`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Packing · {percentPacked(trip.packing ?? [])}%
          </Link>
          <Link href={`/trips/${trip.id}/wardrobe`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Wardrobe
          </Link>
          <Link href={`/trips/${trip.id}/inspiration`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Inspiration
          </Link>
          <Link href={`/trips/${trip.id}/places`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Wishlist
          </Link>
          <Link href={`/trips/${trip.id}/food`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Eat
          </Link>
          <Link href={`/trips/${trip.id}/journal`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Journal
          </Link>
          <Link href={`/trips/${trip.id}/photos`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Photos
          </Link>
          <Link href={`/trips/${trip.id}/memories`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Memories
          </Link>
          <Link href={`/trips/${trip.id}/weather`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Weather
          </Link>
          <Link href={`/trips/${trip.id}/budget`} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary)">
            Budget
          </Link>
        </div>
        <TripActions trip={trip} onDeleted={() => router.push("/dashboard")} />
      </main>
    </div>
  );
}
