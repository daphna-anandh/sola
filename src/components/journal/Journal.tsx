"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { deleteEntry, listEntries, saveEntry } from "@/app/actions/journal";
import { themes } from "@/config/themes";
import { moodIcons, moods, prompts, type Entry } from "@/lib/journal";
import { useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

type Draft = Omit<Entry, "id" | "mine"> & { id?: string };
const blank = (date: string): Draft => ({ date, title: "", body: "", mood: "", favouriteMoment: "", location: "", bestPart: "", surprise: "", discovery: "", doAgain: "", remember: "", status: "published" });

export function Journal() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads the journal.
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState("");
  const [showPrompts, setShowPrompts] = useState(false);

  useEffect(() => {
    let live = true;
    listEntries(tripId).then(
      (r) => { if (!live) return; setEntries(r.entries); setError(r.error ?? ""); },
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
  const today = new Date().toISOString().slice(0, 10);
  const defaultDate = today >= trip.startDate && today <= trip.endDate ? today : trip.startDate;

  function edit(e: Entry) {
    const { id, mine: _mine, ...rest } = e;
    void _mine;
    setDraft({ ...rest, id });
    setShowPrompts(prompts.some((p) => e[p.key]));
    setFormError("");
  }

  async function submit(event: FormEvent, status: "draft" | "published") {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    setFormError("");
    try {
      const { error: message } = await saveEntry({ ...draft, status, tripId });
      if (message) setFormError(message); else { setDraft(null); reload(); }
    } catch {
      setFormError("The entry couldn't be saved. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function remove(e: Entry) {
    if (!window.confirm(`Delete "${e.title || dayLabel(e.date)}"?`)) return;
    setBusy(true);
    try {
      const { error: message } = await deleteEntry(e.id);
      if (message) setError(message); else { setError(""); reload(); }
    } catch {
      setError("The entry couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d));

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
        {!draft && <button className="self-start rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => { setDraft(blank(defaultDate)); setShowPrompts(false); setFormError(""); }}>+ New entry</button>}

        {draft && (
          <form onSubmit={(e) => void submit(e, "published")} noValidate aria-busy={busy} className="flex flex-col gap-3 rounded-2xl bg-white/85 p-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="font-semibold">Day
                <input type="date" className={field} value={draft.date} onChange={(e) => set("date", e.target.value)} />
              </label>
              <label className="font-semibold">Mood
                <select className={field} value={draft.mood} onChange={(e) => set("mood", e.target.value as Draft["mood"])}>
                  <option value="">No mood</option>{moods.map((m) => <option key={m} value={m}>{moodIcons[m]} {m}</option>)}
                </select>
              </label>
            </div>
            <label className="font-semibold">Title
              <input className={field} maxLength={120} value={draft.title} onChange={(e) => set("title", e.target.value)} />
            </label>
            <label className="font-semibold">Your day
              <textarea className={field} rows={7} maxLength={20000} value={draft.body} onChange={(e) => set("body", e.target.value)} />
            </label>
            <label className="font-semibold">Favourite moment
              <input className={field} maxLength={1000} value={draft.favouriteMoment} onChange={(e) => set("favouriteMoment", e.target.value)} />
            </label>
            <label className="font-semibold">Where
              <input className={field} maxLength={200} value={draft.location} onChange={(e) => set("location", e.target.value)} />
            </label>
            <button type="button" className="self-start text-sm font-semibold underline" aria-expanded={showPrompts} onClick={() => setShowPrompts((v) => !v)}>
              {showPrompts ? "Hide the prompts" : "Need a nudge? Show some prompts"}
            </button>
            {showPrompts && prompts.map((p) => (
              <label key={p.key} className="font-semibold">{p.label}
                <textarea className={field} rows={2} maxLength={2000} value={draft[p.key]} onChange={(e) => set(p.key, e.target.value)} />
              </label>
            ))}
            {formError && <p role="alert" className="text-red-800">{formError}</p>}
            <div className="flex flex-wrap gap-4">
              <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">{busy ? "Saving…" : "Publish"}</button>
              <button type="button" disabled={busy} className="rounded-full border-2 border-(--primary) px-5 py-2 font-semibold disabled:opacity-50" onClick={(e) => void submit(e, "draft")}>Save as draft</button>
              <button type="button" className="underline" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </form>
        )}

        {!error && entries.length === 0 && !draft && (
          <div className="rounded-3xl bg-white p-8 text-center">
            <p aria-hidden className="text-4xl">📖</p>
            <p className="mt-2 font-serif text-2xl">No entries yet</p>
            <p className="text-sm">Write a little about each day. Every prompt is optional.</p>
          </div>
        )}

        <ul className="flex flex-col gap-4">
          {entries.map((e) => (
            <li key={e.id} className="rounded-2xl bg-white/85 p-4">
              <p className="text-sm">{dayLabel(e.date)}{e.mood && ` · ${moodIcons[e.mood]} ${e.mood}`}{e.location && ` · 📍 ${e.location}`}</p>
              <h2 className="font-serif text-2xl break-words">{e.title || "Untitled"}{e.status === "draft" && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 align-middle font-sans text-sm text-amber-900">Draft</span>}</h2>
              {e.body && <p className="mt-1 break-words whitespace-pre-wrap">{e.body}</p>}
              {e.favouriteMoment && <p className="mt-2 break-words">⭐ <span className="font-semibold">Favourite moment:</span> {e.favouriteMoment}</p>}
              {prompts.filter((p) => e[p.key]).map((p) => (
                <p key={p.key} className="mt-2 text-sm break-words"><span className="font-semibold">{p.label}</span><br />{e[p.key]}</p>
              ))}
              {e.mine && (
                <div className="mt-3 flex gap-4 text-sm font-semibold">
                  <button disabled={busy} className="underline" onClick={() => edit(e)}>Edit</button>
                  <button disabled={busy} className="underline" onClick={() => void remove(e)}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
