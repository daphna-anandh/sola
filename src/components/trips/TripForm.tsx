"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { themes } from "@/config/themes";
import { compressImage } from "@/lib/image";
import { createTrip, updateTrip } from "@/lib/store";
import { validate } from "@/lib/trips";
import type { Trip, TripInput } from "@/types/trip";
import { themeVars } from "../ThemePreview";
import { Cover } from "./Cover";

const blank: TripInput = {
  name: "", destinations: [""], startDate: "", endDate: "", travellers: "solo",
  theme: "tropical", cover: "", budget: null, currency: "INR", description: "",
};

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 text-[#23414a]";

export function TripForm({ trip }: { trip?: Trip }) {
  const router = useRouter();
  const [values, setValues] = useState<TripInput>(trip ?? blank);
  // What the form started from, to tell which fields were actually edited.
  const [base, setBase] = useState<TripInput>(trip ?? blank);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<TripInput>) => setValues((v) => ({ ...v, ...patch }));
  const theme = themes.find((t) => t.id === values.theme)!;

  async function onCover(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      set({ cover: await compressImage(file) });
      setErrors([]);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Couldn't read that image."]);
    }
    setBusy(false);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    // Only the form's own fields, so an older copy of the trip never overwrites its activities.
    const own = Object.fromEntries(Object.keys(blank).map((k) => [k, values[k as keyof TripInput]])) as TripInput;
    const clean = {
      ...own,
      name: values.name.trim(),
      destinations: values.destinations.map((d) => d.trim()).filter(Boolean),
    };
    const found = validate(clean);
    if (found.length) return setErrors(found);
    setBusy(true);
    try {
      let id: string;
      if (trip) {
        id = trip.id;
        // Untouched fields stay out, so they can't undo a newer change made elsewhere.
        const edited = Object.entries(clean).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k as keyof TripInput]));
        await updateTrip(id, Object.fromEntries(edited));
      } else {
        id = await createTrip(clean);
      }
      // Next.js keeps this page around after leaving, so clear the new-trip form.
      setValues(trip ? clean : blank);
      setBase(trip ? clean : blank);
      setErrors([]);
      router.push(`/trips/${id}?saved=1`);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "Couldn't save."]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <form onSubmit={onSubmit} noValidate className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-6 py-10">
        <h1 className="font-serif text-4xl">{trip ? "Edit trip" : "New trip"}</h1>
        <fieldset disabled={busy} className="contents">

        <label className="font-semibold">Trip name
          <input className={field} maxLength={120} value={values.name} placeholder="Summer in Bali" onChange={(e) => set({ name: e.target.value })} />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="font-semibold">Destinations</legend>
          {values.destinations.map((d, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className={field} maxLength={120} aria-label={`Destination ${i + 1}`} value={d} placeholder="City or country"
                onChange={(e) => set({ destinations: values.destinations.map((x, j) => (j === i ? e.target.value : x)) })}
              />
              {values.destinations.length > 1 && (
                <button type="button" className="underline" onClick={() => set({ destinations: values.destinations.filter((_, j) => j !== i) })}>
                  Remove
                </button>
              )}
            </div>
          ))}
          <button type="button" className="self-start underline" onClick={() => set({ destinations: [...values.destinations, ""] })}>
            + Add destination
          </button>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="font-semibold">Start date
            <input type="date" className={field} value={values.startDate} onChange={(e) => set({ startDate: e.target.value })} />
          </label>
          <label className="font-semibold">End date
            <input type="date" className={field} min={values.startDate} value={values.endDate} onChange={(e) => set({ endDate: e.target.value })} />
          </label>
          <label className="font-semibold">Travellers
            <select className={field} value={values.travellers} onChange={(e) => set({ travellers: e.target.value as TripInput["travellers"] })}>
              <option value="solo">Solo</option>
              <option value="group">Group</option>
            </select>
          </label>
          <div className="grid grid-cols-[1fr_6rem] gap-2">
            <label className="font-semibold">Budget
              <input type="number" min="0" className={field} value={values.budget ?? ""} placeholder="Optional"
                onChange={(e) => set({ budget: e.target.value === "" ? null : Number(e.target.value) })} />
            </label>
            <label className="font-semibold">Currency
              <select className={field} value={values.currency} onChange={(e) => set({ currency: e.target.value })}>
                {["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD", "THB", "IDR", "AUD"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
        </div>

        <fieldset>
          <legend className="font-semibold">Theme</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {themes.map((t) => (
              <label key={t.id} className="cursor-pointer rounded-xl border-2 p-3 text-center text-sm has-checked:ring-4 has-focus-visible:outline-2"
                style={{ background: t.colors.background, color: t.colors.text, borderColor: t.colors.primary, ["--tw-ring-color" as string]: t.colors.primary }}>
                <input type="radio" name="theme" className="sr-only" checked={values.theme === t.id} onChange={() => set({ theme: t.id })} />
                <span aria-hidden className="block text-2xl">{t.motifs[0]}</span>
                {t.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <p className="font-semibold">Cover</p>
          <div className="mt-2 overflow-hidden rounded-2xl"><Cover theme={theme} src={values.cover} /></div>
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload a cover photo" className="mt-2 block max-w-full"
            onChange={(e) => onCover(e.target.files?.[0])} />
          {busy && <p role="status">Preparing your photo…</p>}
          {values.cover && <button type="button" className="mt-1 underline" onClick={() => set({ cover: "" })}>Use theme cover instead</button>}
        </div>

        <label className="font-semibold">Description
          <textarea className={field} rows={3} maxLength={4000} value={values.description} placeholder="Optional" onChange={(e) => set({ description: e.target.value })} />
        </label>

        {errors.length > 0 && (
          <ul role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">
            {errors.map((x) => <li key={x}>{x}</li>)}
          </ul>
        )}

        <div className="flex items-center gap-4">
          <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary) disabled:opacity-50">
            {busy ? "Saving…" : trip ? "Save changes" : "Create trip"}
          </button>
          <Link href={trip ? `/trips/${trip.id}` : "/dashboard"} className="underline"
            onClick={() => { setValues(trip ?? blank); setBase(trip ?? blank); setErrors([]); }}>Cancel</Link>
        </div>
        </fieldset>
      </form>
    </div>
  );
}
