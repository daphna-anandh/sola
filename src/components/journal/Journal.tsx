"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { deleteEntry, listEntries, saveEntry } from "@/app/actions/journal";
import { themes } from "@/config/themes";
import { byDay, moodIcons, prompts, type Entry, type EntryInput } from "@/lib/journal";
import { useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";
import { EntryForm } from "./EntryForm";

function tripDays(start: string, end: string) {
  const days: string[] = [];
  const d = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (d <= last && days.length < 120) { days.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return days;
}
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function Journal() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads the entries (retry, or after a change).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);

  useEffect(() => {
    let live = true;
    listEntries(tripId).then(
      (result) => { if (!live) return; setEntries(result.entries); setError(result.error ?? ""); },
      () => { if (!live) return; setEntries((c) => c ?? []); setError("Your journal couldn't be loaded. Check your connection and retry."); },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !entries) return <p role="status" className="p-10 text-center">Loading your journal…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const days = tripDays(trip.startDate, trip.endDate);

  async function save(entry: Omit<EntryInput, "tripId">) {
    const { error: message } = await saveEntry({ ...entry, tripId });
    if (message) return message;
    setAdding(false);
    setEditing(null);
    reload();
  }

  async function remove(entry: Entry) {
    if (!window.confirm(`Delete ${entry.title ? `"${entry.title}"` : "this entry"}? This can't be undone.`)) return;
    setBusy(true);
    try {
      const result = await deleteEntry(entry.id);
      if (result.error) setError(result.error); else { setError(""); reload(); }
    } catch {
      setError("The entry couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Journal {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}
        {!adding && !editing && <button className="self-end rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => setAdding(true)}>+ New entry</button>}
        {adding && <EntryForm days={days} dayLabel={dayLabel} onSave={save} onCancel={() => setAdding(false)} />}
        {editing && <EntryForm key={editing.id} initial={editing} days={days} dayLabel={dayLabel} onSave={save} onCancel={() => setEditing(null)} />}

        {!error && entries.length === 0 && !adding && (
          <div className="rounded-3xl bg-white p-8 text-center">
            <p aria-hidden className="text-4xl">📔</p>
            <p className="mt-2 font-serif text-2xl">No journal entries yet</p>
            <p className="text-sm">Write down a day while it is still fresh.</p>
          </div>
        )}

        {byDay(entries).map(([date, list]) => (
          <section key={date} aria-label={dayLabel(date)} className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold">{dayLabel(date)}</h2>
            {list.map((e) => (
              <article key={e.id} className="rounded-2xl bg-white/80 p-4">
                <p className="font-semibold break-words">{e.mood && `${moodIcons[e.mood]} `}{e.title || "Untitled"}{e.draft && " · Draft"}</p>
                {e.location && <p className="text-sm break-words">📍 {e.location}</p>}
                {e.body && <p className="mt-2 whitespace-pre-wrap break-words">{e.body}</p>}
                {e.favouriteMoment && <p className="mt-2 whitespace-pre-wrap break-words italic">⭐ {e.favouriteMoment}</p>}
                {prompts.filter(([key]) => e[key]).map(([key, , question]) => (
                  <div key={key} className="mt-2 text-sm"><p className="font-semibold">{question}</p><p className="whitespace-pre-wrap break-words">{e[key]}</p></div>
                ))}
                {e.mine && (
                  <div className="mt-2 flex gap-4 text-sm font-semibold">
                    <button disabled={busy} className="underline" onClick={() => { setAdding(false); setEditing(e); }}>Edit</button>
                    <button disabled={busy} className="underline" onClick={() => void remove(e)}>Delete</button>
                  </div>
                )}
              </article>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
