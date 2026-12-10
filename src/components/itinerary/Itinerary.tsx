"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { themes } from "@/config/themes";
import { move, outOfRange, tripDays } from "@/lib/itinerary";
import { updateTrip, useTrips } from "@/lib/store";
import type { Activity } from "@/types/activity";
import { themeVars } from "../ThemePreview";
import { ActivityForm, blankActivity } from "./ActivityForm";

const dayLabel = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function Itinerary() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  // The activity being added (id "") or edited
  const [draft, setDraft] = useState<Activity | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  if (!state) return <p role="status" className="p-10 text-center">Loading your itinerary…</p>;
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip isn't saved in this browser."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const all = trip.activities ?? [];
  const days = tripDays(trip.startDate, trip.endDate);
  const stray = outOfRange(all, trip.startDate, trip.endDate);

  async function commit(activities: Activity[], done: string) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await updateTrip(tripId, { activities });
      setMessage(done);
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function save(a: Activity) {
    const old = all.find((x) => x.id === a.id);
    // A new or moved activity goes to the end of its day.
    const next = old && old.date === a.date
      ? all.map((x) => (x.id === a.id ? { ...a, done: x.done } : x))
      : [...all.filter((x) => x.id !== a.id), { ...a, id: a.id || crypto.randomUUID() }];
    const saved = await commit(next, "Activity saved ✨");
    if (saved) setDraft(null);
    return saved;
  }

  const form = draft && (
    <ActivityForm key={draft.id || draft.date} initial={draft} days={days} dayLabel={dayLabel}
      currency={trip.currency} onSave={save} onCancel={() => setDraft(null)} />
  );

  const row = (a: Activity, index: number, count: number) => (
    <li key={a.id}>
      {draft?.id === a.id ? form : (
        <div className="rounded-2xl bg-white/70 p-4">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1.5 size-4" checked={a.done}
              disabled={saving}
              onChange={() => void commit(all.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)), "")} />
            <span className="min-w-0 break-words">
              <span className={`font-semibold ${a.done ? "line-through opacity-60" : ""}`}>{a.title}</span>
              <span className="block text-sm">
                {[a.start && (a.end ? `${a.start} to ${a.end}` : a.start), a.category, a.location, a.cost !== null && `${trip.currency} ${a.cost}`]
                  .filter(Boolean).join(" · ")}
              </span>
              {a.address && <span className="block text-sm">📍 {a.address}</span>}
              {a.bookingRef && <span className="block text-sm">🎫 {a.bookingRef}</span>}
              {a.description && <span className="block text-sm whitespace-pre-wrap">{a.description}</span>}
              {a.notes && <span className="block text-sm whitespace-pre-wrap italic">{a.notes}</span>}
            </span>
          </label>
          <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
            {count > 1 && (
              <>
                <button disabled={saving || index === 0} aria-label={`Move ${a.title} up`} className="disabled:opacity-30" onClick={() => void commit(move(all, a.id, -1), "")}>↑ Up</button>
                <button disabled={saving || index === count - 1} aria-label={`Move ${a.title} down`} className="disabled:opacity-30" onClick={() => void commit(move(all, a.id, 1), "")}>↓ Down</button>
              </>
            )}
            <button disabled={saving} className="underline disabled:opacity-50" onClick={() => setDraft(a)}>Edit</button>
            <button disabled={saving} className="underline disabled:opacity-50" onClick={() => {
              if (window.confirm(`Delete "${a.title}"?`)) commit(all.filter((x) => x.id !== a.id), "Deleted.");
            }}>Delete</button>
          </div>
        </div>
      )}
    </li>
  );

  return (
    <div style={themeVars(theme)} className="flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Itinerary {theme.motifs[0]}</h1>
        <p role="status" className="sticky top-2 z-10 empty:hidden rounded-xl bg-white p-3 text-[#23414a] shadow">{message}</p>

        {stray.length > 0 && (
          <section className="rounded-2xl border-2 border-dashed border-(--accent) p-4">
            <h2 className="font-semibold">⚠️ Outside your trip dates</h2>
            <p className="mb-3 text-sm">Edit these to move them to a day, or delete them.</p>
            <ul className="flex flex-col gap-3">
              {stray.map((a) => row(a, 0, 1))}
            </ul>
          </section>
        )}

        {days.map((date, i) => {
          const list = all.filter((a) => a.date === date);
          return (
            <section key={date} aria-label={`Day ${i + 1}`}>
              <h2 className="font-serif text-2xl">Day {i + 1} <span className="text-base text-(--accent)">{dayLabel(date)}</span></h2>
              {list.length === 0 && <p className="mt-1 text-sm">Nothing planned yet.</p>}
              <ol className="mt-3 flex flex-col gap-3">{list.map((a, n) => row(a, n, list.length))}</ol>
              <div className="mt-3">
                {draft && !draft.id && draft.date === date ? form : (
                  <button disabled={saving} className="font-semibold underline disabled:opacity-50" onClick={() => setDraft(blankActivity(date))}>+ Add activity</button>
                )}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
