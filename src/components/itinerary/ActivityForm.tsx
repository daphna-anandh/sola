"use client";

import { useState, type FormEvent } from "react";
import { validateActivity } from "@/lib/itinerary";
import { categories, type Activity } from "@/types/activity";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";

export function blankActivity(date: string): Activity {
  return {
    id: "", date, title: "", category: "Sightseeing", start: "", end: "", description: "",
    location: "", address: "", cost: null, bookingRef: "", notes: "", done: false,
  };
}

type Props = {
  initial: Activity;
  days: string[];
  dayLabel: (date: string) => string;
  currency: string;
  onSave: (a: Activity) => Promise<boolean>;
  onCancel: () => void;
};

export function ActivityForm({ initial, days, dayLabel, currency, onSave, onCancel }: Props) {
  // An out-of-range activity must be moved onto a trip day before saving.
  const [a, setA] = useState(() => (days.includes(initial.date) ? initial : { ...initial, date: days[0] }));
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<Activity>) => setA((v) => ({ ...v, ...patch }));
  const text = (key: "title" | "location" | "address" | "bookingRef", label: string) => (
    <label className="font-semibold">{label}
      <input
        className={field}
        maxLength={key === "title" ? 120 : key === "location" ? 300 : key === "address" ? 500 : 200}
        value={a[key]}
        onChange={(e) => set({ [key]: e.target.value })}
      />
    </label>
  );
  const area = (key: "description" | "notes", label: string) => (
    <label className="font-semibold sm:col-span-2">{label}
      <textarea rows={2} maxLength={4000} className={field} value={a[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = { ...a, title: a.title.trim() };
    const found = validateActivity(clean);
    if (found.length) return setErrors(found);
    setPending(true);
    setErrors([]);
    try {
      await onSave(clean);
    } catch {
      setErrors(["Activity couldn't be saved. Please retry."]);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="grid gap-3 rounded-2xl bg-white/80 p-4 sm:grid-cols-2">
      {text("title", "Activity")}
      <label className="font-semibold">Category
        <select className={field} value={a.category} onChange={(e) => set({ category: e.target.value as Activity["category"] })}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="font-semibold">Day
        <select className={field} value={a.date} onChange={(e) => set({ date: e.target.value })}>
          {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
        </select>
      </label>
      <label className="font-semibold">Cost ({currency})
        <input type="number" min="0" className={field} value={a.cost ?? ""}
          onChange={(e) => set({ cost: e.target.value === "" ? null : Number(e.target.value) })} />
      </label>
      <label className="font-semibold">Starts
        <input type="time" className={field} value={a.start} onChange={(e) => set({ start: e.target.value })} />
      </label>
      <label className="font-semibold">Ends
        <input type="time" className={field} value={a.end} onChange={(e) => set({ end: e.target.value })} />
      </label>
      {text("location", "Location")}
      {text("address", "Address")}
      {text("bookingRef", "Booking reference")}
      {area("description", "Description")}
      {area("notes", "Notes")}
      {errors.length > 0 && (
        <ul role="alert" className="rounded-xl bg-red-50 p-3 text-red-800 sm:col-span-2">
          {errors.map((x) => <li key={x}>{x}</li>)}
        </ul>
      )}
      <div className="flex gap-4 sm:col-span-2">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : "Save activity"}
        </button>
        <button type="button" disabled={pending} className="underline disabled:opacity-50" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
