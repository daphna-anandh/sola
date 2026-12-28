"use client";

import { useState, type FormEvent } from "react";
import { moodIcons, moods, prompts, type Entry, type EntryInput } from "@/lib/journal";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";

type Props = {
  initial?: Entry;
  days: string[];
  dayLabel: (iso: string) => string;
  onSave: (entry: Omit<EntryInput, "tripId">) => Promise<string | undefined>;
  onCancel: () => void;
};

export function EntryForm({ initial, days, dayLabel, onSave, onCancel }: Props) {
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the person's own zone
  const [date, setDate] = useState(initial?.date ?? (days.includes(today) ? today : days[0] ?? ""));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [mood, setMood] = useState<Entry["mood"]>(initial?.mood ?? "");
  const [favouriteMoment, setFavouriteMoment] = useState(initial?.favouriteMoment ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [answers, setAnswers] = useState({
    bestPart: initial?.bestPart ?? "", surprise: initial?.surprise ?? "", discovery: initial?.discovery ?? "",
    doAgain: initial?.doAgain ?? "", remember: initial?.remember ?? "",
  });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  // An entry keeps its day even if the trip's dates were changed afterwards.
  const choices = !date || days.includes(date) ? days : [date, ...days];

  async function save(draft: boolean) {
    setPending(true);
    setError("");
    try {
      const message = await onSave({ ...(initial ? { id: initial.id } : {}), date, title, body, mood, favouriteMoment, location, ...answers, draft });
      if (message) setError(message);
    } catch {
      setError("The entry couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); void save(false); }} noValidate aria-busy={pending} className="grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4">
      <label className="font-semibold">Day
        <select className={field} value={date} onChange={(e) => setDate(e.target.value)}>
          {choices.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
        </select>
      </label>
      <label className="font-semibold">Mood
        <select className={field} value={mood} onChange={(e) => setMood(e.target.value as Entry["mood"])}>
          <option value="">No mood</option>{moods.map((m) => <option key={m} value={m}>{moodIcons[m]} {m}</option>)}
        </select>
      </label>
      <label className="col-span-2 font-semibold">Title
        <input className={field} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Your day
        <textarea className={field} rows={8} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Favourite moment
        <textarea className={field} rows={2} maxLength={2000} value={favouriteMoment} onChange={(e) => setFavouriteMoment(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Where you were
        <input className={field} maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} />
      </label>
      <details className="col-span-2" open={Object.values(answers).some(Boolean)}>
        <summary className="cursor-pointer font-semibold">Need a prompt?</summary>
        {prompts.map(([key, , question]) => (
          <label key={key} className="mt-2 block font-semibold">{question}
            <textarea className={field} rows={2} maxLength={2000} value={answers[key]} onChange={(e) => setAnswers((a) => ({ ...a, [key]: e.target.value }))} />
          </label>
        ))}
      </details>
      {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
      <div className="col-span-2 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : "Save entry"}
        </button>
        <button type="button" disabled={pending} className="rounded-full border-2 border-(--primary) px-4 py-1.5 font-semibold disabled:opacity-50" onClick={() => void save(true)}>Save as draft</button>
        <button type="button" className="underline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
