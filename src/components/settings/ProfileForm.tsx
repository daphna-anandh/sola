"use client";

import { useState, type FormEvent } from "react";
import { saveProfile } from "@/app/actions/account";
import { cuisines, dietLabels, diets, featureLabels, features } from "@/lib/food";
import { currencies, type Profile } from "@/lib/profile";

const chip = "rounded-full border-2 border-accent px-4 py-1.5 text-sm font-semibold aria-pressed:bg-accent aria-pressed:text-white";
const field ="mt-1 block w-full rounded-xl border border-foreground/20 bg-white px-4 py-3 font-normal";

export function ProfileForm({ initial }: { initial: Profile }) {
  const [values, setValues] = useState(initial);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ error?: string; saved?: boolean }>({});
  const set = (patch: Partial<Profile>) => {
    setValues((v) => ({ ...v, ...patch }));
    setResult({});
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      const { error } = await saveProfile(values);
      setResult(error ? { error } : { saved: true });
    } catch {
      setResult({ error: "Your profile couldn't be saved. Check your connection and retry." });
    }
    setPending(false);
  }

  const toggle = <T extends string>(list: readonly T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <label className="font-semibold">Name
        <input className={field} required minLength={2} maxLength={80} value={values.displayName} onChange={(e) => set({ displayName: e.target.value })} />
      </label>
      <label className="font-semibold">Username
        <input className={field} maxLength={30} placeholder="Optional" value={values.username} onChange={(e) => set({ username: e.target.value })} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="font-semibold">Home currency
          <select className={field} value={values.homeCurrency} onChange={(e) => set({ homeCurrency: e.target.value as Profile["homeCurrency"] })}>
            {currencies.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="font-semibold">Units
          <select className={field} value={values.unitSystem} onChange={(e) => set({ unitSystem: e.target.value as Profile["unitSystem"] })}>
            <option value="metric">Metric (km, °C)</option>
            <option value="imperial">Imperial (miles, °F)</option>
          </select>
        </label>
      </div>
      <fieldset className="flex flex-col gap-3 rounded-2xl border border-foreground/20 p-4">
        <legend className="px-1 font-semibold">Food preferences</legend>
        <p className="text-sm">Used by the Eat page in each trip to suggest places near you.</p>
        <div>
          <p className="text-sm font-semibold">I eat</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {diets.map((d) => (
              <button key={d} type="button" aria-pressed={values.diets.includes(d)} onClick={() => set({ diets: toggle(values.diets, d) })} className={chip}>
                {dietLabels[d]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">I like</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {cuisines.map((c) => (
              <button key={c} type="button" aria-pressed={values.cuisines.includes(c)} onClick={() => set({ cuisines: toggle(values.cuisines, c) })} className={chip}>
                {c}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">I look for</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {features.map((f) => (
              <button key={f} type="button" aria-pressed={values.features.includes(f)} onClick={() => set({ features: toggle(values.features, f) })} className={chip}>
                {featureLabels[f]}
              </button>
            ))}
          </div>
        </div>
        <label className="font-semibold">Allergies and other food notes
          <textarea className={field} rows={2} maxLength={500} placeholder="Optional. Shown to you on the Eat page as a reminder to ask the restaurant." value={values.dietary} onChange={(e) => set({ dietary: e.target.value })} />
        </label>
      </fieldset>
      <label className="font-semibold">Accessibility needs
        <textarea className={field} rows={2} maxLength={500} placeholder="Optional" value={values.accessibility} onChange={(e) => set({ accessibility: e.target.value })} />
      </label>
      {result.error && <p role="alert" className="text-sm text-red-800">{result.error}</p>}
      {result.saved && <p role="status" className="text-sm">Profile saved.</p>}
      <button type="submit" disabled={pending} className="self-start rounded-full bg-accent px-6 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}
