"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { deleteMemory, listEntries, listMemories, saveMemory } from "@/app/actions/journal";
import { listExpenses } from "@/app/actions/expenses";
import { listPhotos } from "@/app/actions/photos";
import { listPlaces } from "@/app/actions/places";
import { themes } from "@/config/themes";
import { formatMoney } from "@/lib/budget";
import type { Expense } from "@/lib/budget";
import { moodIcons, type Entry, type Memory } from "@/lib/journal";
import type { Photo } from "@/lib/photos";
import { categoryIcons, type Place } from "@/lib/places";
import { useTrips } from "@/lib/store";
import { buildTimeline, dayHasContent } from "@/lib/timeline";
import { themeVars } from "../ThemePreview";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

export function Memories() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [data, setData] = useState<{ entries: Entry[]; photos: Photo[]; memories: Memory[]; places: Place[]; expenses: Expense[] } | null>(null);
  const [error, setError] = useState("");
  // Bumping this reloads everything.
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [includePlanned, setIncludePlanned] = useState(false);
  const [includeExpenses, setIncludeExpenses] = useState(false);
  const [onlyBusy, setOnlyBusy] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ date: "", title: "", note: "" });
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([listEntries(tripId), listPhotos(tripId), listMemories(tripId), listPlaces(tripId), listExpenses(tripId)]).then(
      ([en, ph, me, pl, ex]) => {
        if (!live) return;
        setData({ entries: en.entries, photos: ph.photos, memories: me.memories, places: pl.places, expenses: ex.expenses });
        setError([en.error, ph.error, me.error, pl.error, ex.error].find(Boolean) ?? "");
      },
      () => { if (!live) return; setData((d) => d ?? { entries: [], photos: [], memories: [], places: [], expenses: [] }); setError("Your memories couldn't be loaded. Check your connection and retry."); },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  const timeline = useMemo(() => {
    if (!data || !trip) return null;
    return buildTimeline({
      tripStart: trip.startDate, tripEnd: trip.endDate,
      activities: (trip.activities ?? []).map((a) => ({ id: a.id, date: a.date, title: a.title, start: a.start, done: a.done, location: a.location })),
      places: data.places.map((p) => ({ id: p.id, name: p.name, planDate: p.planDate, visited: p.visited, category: p.category })),
      entries: data.entries.map((e) => ({ id: e.id, date: e.date, title: e.title, body: e.body, mood: e.mood, favouriteMoment: e.favouriteMoment, status: e.status })),
      photos: data.photos.map((p) => ({ id: p.id, takenOn: p.takenOn, addedOn: p.addedOn, caption: p.caption, url: p.url, favourite: p.favourite })),
      memories: data.memories,
      expenses: data.expenses.map((x) => ({ id: x.id, spentOn: x.spentOn, title: x.title, kind: x.kind, convertedAmount: x.convertedAmount })),
    }, { includePlanned, includeExpenses });
  }, [data, trip, includePlanned, includeExpenses]);

  if (!state || !data || !timeline) return <p role="status" className="p-10 text-center">Loading your memories…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }
  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const money = (n: number) => formatMoney(n, trip.currency);
  const days = onlyBusy ? timeline.days.filter(dayHasContent) : timeline.days;

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const { error: message } = await saveMemory({ tripId, ...form });
      if (message) setFormError(message); else { setAdding(false); setForm({ date: "", title: "", note: "" }); reload(); }
    } catch {
      setFormError("The memory couldn't be saved. Check your connection and retry.");
    }
    setBusy(false);
  }
  async function remove(m: { id: string; title: string }) {
    if (!window.confirm(`Delete "${m.title}"?`)) return;
    setBusy(true);
    try {
      const { error: message } = await deleteMemory(m.id);
      if (message) setError(message); else { setError(""); reload(); }
    } catch {
      setError("The memory couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  const isMine = (id: string) => data.memories.some((m) => m.id === id);

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Memories {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={includePlanned} onChange={(e) => setIncludePlanned(e.target.checked)} /> Include activities I didn&apos;t tick as done</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={includeExpenses} onChange={(e) => setIncludeExpenses(e.target.checked)} /> Show what I spent</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={onlyBusy} onChange={(e) => setOnlyBusy(e.target.checked)} /> Hide empty days</label>
          </div>
          {!adding && <button className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => setAdding(true)}>+ Save a memory</button>}
        </div>

        {adding && (
          <form onSubmit={(e) => void add(e)} noValidate className="flex flex-col gap-3 rounded-2xl bg-white/85 p-4">
            <label className="font-semibold">Title<input className={field} maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="font-semibold">Day (optional)<input type="date" className={field} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
            <label className="font-semibold">Note<textarea className={field} rows={3} maxLength={2000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
            {formError && <p role="alert" className="text-red-800">{formError}</p>}
            <div className="flex gap-4">
              <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">{busy ? "Saving…" : "Save memory"}</button>
              <button type="button" className="underline" onClick={() => { setAdding(false); setFormError(""); }}>Cancel</button>
            </div>
          </form>
        )}

        {days.length === 0 && (
          <div className="rounded-3xl bg-white p-8 text-center">
            <p aria-hidden className="text-4xl">🕰️</p>
            <p className="mt-2 font-serif text-2xl">Nothing to relive yet</p>
            <p className="text-sm">Tick activities as done, write a journal entry, add photos or save a memory and your days will appear here.</p>
          </div>
        )}

        <ol className="flex flex-col gap-4">
          {days.map((d) => (
            <li key={d.date} className="rounded-3xl bg-white/85 p-4">
              <h2 className="font-serif text-2xl">{dayLabel(d.date)}</h2>
              {!dayHasContent(d) && <p className="text-sm">Nothing saved for this day.</p>}
              {d.entries.map((e) => (
                <div key={e.id} className="mt-2">
                  <p className="font-semibold break-words">📖 {e.title || "Journal entry"}{e.mood && ` ${moodIcons[e.mood as keyof typeof moodIcons] ?? ""}`}{e.status === "draft" && " (draft)"}</p>
                  {e.body && <p className="text-sm break-words whitespace-pre-wrap">{e.body.length > 280 ? `${e.body.slice(0, 280)}…` : e.body}</p>}
                  {e.favouriteMoment && <p className="text-sm break-words">⭐ {e.favouriteMoment}</p>}
                </div>
              ))}
              {d.memories.map((m) => (
                <div key={m.id} className="mt-2">
                  <p className="font-semibold break-words">💭 {m.title}</p>
                  {m.note && <p className="text-sm break-words">{m.note}</p>}
                  {isMine(m.id) && <button disabled={busy} className="text-sm font-semibold underline" onClick={() => void remove(m)}>Delete</button>}
                </div>
              ))}
              {d.activities.length > 0 && (
                <ul className="mt-2 text-sm">
                  {d.activities.map((a) => <li key={a.id} className="break-words">{a.done ? "✅" : "⏳"} {a.start && `${a.start} `}{a.title}{a.location && ` · ${a.location}`}</li>)}
                </ul>
              )}
              {d.places.length > 0 && (
                <ul className="mt-2 text-sm">{d.places.map((p) => <li key={p.id} className="break-words">{categoryIcons[p.category as keyof typeof categoryIcons] ?? "📍"} Visited {p.name}</li>)}</ul>
              )}
              {d.photos.length > 0 && (
                <ul className="mt-2 grid grid-cols-3 gap-2">
                  {d.photos.map((p) => (
                    <li key={p.id}>
                      {p.url ? (
                        // Short-lived signed URL from private storage, so next/image can't optimise it.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.url} alt={p.caption || "Trip photo"} className="aspect-square w-full rounded-xl object-cover" loading="lazy" />
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
              {d.expenses.length > 0 && (
                <ul className="mt-2 text-sm">{d.expenses.map((x) => <li key={x.id} className="break-words">💸 {x.title}: {money(x.convertedAmount)}</li>)}</ul>
              )}
            </li>
          ))}
        </ol>

        {(timeline.undated.places.length > 0 || timeline.undated.memories.length > 0) && (
          <section aria-label="Not tied to a day" className="rounded-3xl bg-white/85 p-4">
            <h2 className="font-serif text-2xl">Not tied to a day</h2>
            <ul className="mt-2 text-sm">
              {timeline.undated.memories.map((m) => (
                <li key={m.id} className="break-words">💭 <span className="font-semibold">{m.title}</span>{m.note && `: ${m.note}`}{" "}
                  {isMine(m.id) && <button disabled={busy} className="font-semibold underline" onClick={() => void remove(m)}>Delete</button>}</li>
              ))}
              {timeline.undated.places.map((p) => <li key={p.id} className="break-words">📍 Visited {p.name}</li>)}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
