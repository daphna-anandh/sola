"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { themes } from "@/config/themes";
import { AIPackingSuggestions } from "@/components/packing/AIPackingSuggestions";
import { addMissing, hasItem, percentPacked, suggestions } from "@/lib/packing";
import { updateTrip, useTrips } from "@/lib/store";
import { readTemplates, writeTemplates } from "@/lib/templates";
import { duration } from "@/lib/trips";
import { packingCategories, type PackingItem, type PackingTemplate } from "@/types/packing";
import { themeVars } from "../ThemePreview";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const blank: PackingItem = { id: "", name: "", category: "Clothing", quantity: 1, notes: "", important: false, packed: false };

function ItemForm({ initial, onSave, onCancel }: { initial: PackingItem; onSave: (i: PackingItem) => Promise<boolean>; onCancel?: () => void }) {
  const [item, setItem] = useState(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<PackingItem>) => setItem((v) => ({ ...v, ...patch }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean = { ...item, name: item.name.trim() };
    if (!clean.name) return setError("Name the item first.");
    if (!Number.isInteger(clean.quantity) || clean.quantity < 1) return setError("Quantity must be a whole number, 1 or more.");
    setError("");
    setPending(true);
    try {
      if (await onSave(clean) && !initial.id) setItem({ ...blank, category: clean.category });
    } catch {
      setError("Item couldn't be saved. Please retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4">
      <label className="col-span-2 font-semibold">Item
        <input className={field} maxLength={80} value={item.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="font-semibold">Category
        <select className={field} value={item.category} onChange={(e) => set({ category: e.target.value as PackingItem["category"] })}>
          {packingCategories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="font-semibold">Quantity
        <input type="number" min="1" className={field} value={item.quantity || ""} onChange={(e) => set({ quantity: Number(e.target.value) })} />
      </label>
      <label className="col-span-2 font-semibold">Notes
        <input className={field} maxLength={4000} value={item.notes} onChange={(e) => set({ notes: e.target.value })} />
      </label>
      <label className="col-span-2 flex items-center gap-2">
        <input type="checkbox" checked={item.important} onChange={(e) => set({ important: e.target.checked })} /> Important
      </label>
      {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
      <div className="col-span-2 flex gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : initial.id ? "Save item" : "Add item"}
        </button>
        {onCancel && <button type="button" disabled={pending} className="underline disabled:opacity-50" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

export function Packing() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [editing, setEditing] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [templates, setTemplates] = useState<PackingTemplate[] | null>(null);
  const [templateName, setTemplateName] = useState("");

  if (!state) return <p role="status" className="p-10 text-center">Loading your packing list…</p>;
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
  const items = trip.packing ?? [];
  const percent = percentPacked(items);
  const saved = templates ?? readTemplates();
  const activityCategories = [...new Set((trip.activities ?? []).filter((activity) => !activity.done).map((activity) => activity.category))];

  async function commit(packing: PackingItem[], done: string) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    try {
      await updateTrip(tripId, { packing });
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

  async function save(item: PackingItem) {
    const renamed = items.find((i) => i.id === item.id)?.name !== item.name;
    if (renamed && hasItem(items, item.name, item.id) && !window.confirm(`"${item.name}" is already on your list. Add it anyway?`)) return false;
    const next = item.id
      ? items.map((i) => (i.id === item.id ? { ...item, packed: i.packed } : i))
      : [...items, { ...item, id: crypto.randomUUID() }];
    const ok = await commit(next, item.id ? "Item saved." : `Added ${item.name}.`);
    if (ok) setEditing("");
    return ok;
  }

  async function addMany(drafts: PackingTemplate["items"]): Promise<boolean> {
    const next = addMissing(items, drafts, () => crypto.randomUUID());
    const n = next.length - items.length;
    if (!n) {
      setMessage("Everything there is already on your list.");
      return true;
    }
    return commit(next, `Added ${n} ${n === 1 ? "item" : "items"}.`);
  }

  function keep(next: PackingTemplate[], done: string) {
    try {
      writeTemplates(next);
      setTemplates(next);
      setMessage(done);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn't save.");
    }
  }

  function saveTemplate(e: FormEvent) {
    e.preventDefault();
    const name = templateName.trim();
    if (!name) return setMessage("Name your template first.");
    if (saved.some((t) => t.name === name) && !window.confirm(`Replace the template "${name}"?`)) return;
    const copy = items.map(({ name, category, quantity, notes, important }) => ({ name, category, quantity, notes, important }));
    keep([...saved.filter((t) => t.name !== name), { name, items: copy }], `Template "${name}" saved.`);
    setTemplateName("");
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Packing {theme.motifs[1]}</h1>

        <div>
          <p className="font-semibold">{percent}% packed · {items.filter((i) => i.packed).length}/{items.length}</p>
          <div role="progressbar" aria-label="Packing progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 w-full overflow-hidden rounded-full bg-black/10">
            <div className="h-full bg-(--primary)" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <p role="status" className="sticky top-2 z-10 empty:hidden rounded-xl bg-white p-3 text-[#23414a] shadow">{message}</p>

        {items.length === 0 && <p>Your suitcase is empty. Add your own items or start with suggestions.</p>}
          <button disabled={saving} className="self-start font-semibold underline disabled:opacity-50" onClick={() => void addMany(suggestions(duration(trip.startDate, trip.endDate)))}>
          ✨ Add starter suggestions
        </button>
        <AIPackingSuggestions
          tripId={trip.id}
          durationDays={duration(trip.startDate, trip.endDate)}
          activityCategories={activityCategories}
          onAdd={addMany}
        />

        {packingCategories.map((category) => {
          const list = items.filter((i) => i.category === category);
          if (!list.length) return null;
          return (
            <section key={category}>
              <h2 className="font-serif text-2xl">{category}</h2>
              <ul className="mt-2 flex flex-col gap-2">
                {list.map((i) => (
                  <li key={i.id}>
                    {editing === i.id ? (
                      <ItemForm initial={i} onSave={save} onCancel={() => setEditing("")} />
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-white/70 px-4 py-3">
                        <label className="flex min-w-40 flex-1 items-center gap-3">
                          <input type="checkbox" className="size-4" checked={i.packed}
                            disabled={saving}
                            onChange={() => void commit(items.map((x) => (x.id === i.id ? { ...x, packed: !x.packed } : x)), "")} />
                          <span className="min-w-0 break-words">
                            <span className={i.packed ? "line-through opacity-60" : ""}>{i.name}</span>
                            {i.quantity > 1 && <span> × {i.quantity}</span>}
                            {i.important && <span title="Important"> ⭐<span className="sr-only">Important</span></span>}
                            {i.notes && <span className="block text-sm italic">{i.notes}</span>}
                          </span>
                        </label>
                        <button disabled={saving} className="text-sm font-semibold underline disabled:opacity-50" aria-label={`Edit ${i.name}`} onClick={() => setEditing(i.id)}>Edit</button>
                        <button disabled={saving} className="text-sm font-semibold underline disabled:opacity-50" aria-label={`Remove ${i.name}`} onClick={() => {
                          if (window.confirm(`Remove "${i.name}"?`)) void commit(items.filter((x) => x.id !== i.id), "Removed.");
                        }}>Remove</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <section>
          <h2 className="mb-2 font-serif text-2xl">Add an item</h2>
          <ItemForm initial={blank} onSave={save} />
        </section>

        <section>
          <h2 className="font-serif text-2xl">Templates</h2>
          <p className="text-sm">Save this list and reuse it on another trip.</p>
          {items.length > 0 && (
            <form onSubmit={saveTemplate} className="mt-2 flex gap-2">
              <input className={field} aria-label="Template name" placeholder="Beach weekend" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />
              <button type="submit" className="shrink-0 font-semibold underline">Save template</button>
            </form>
          )}
          <ul className="mt-3 flex flex-col gap-2">
            {saved.map((t) => (
              <li key={t.name} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white/70 px-4 py-3">
                <span className="flex-1 break-words">{t.name} ({t.items.length})</span>
                <button disabled={saving} className="font-semibold underline disabled:opacity-50" aria-label={`Use ${t.name}`} onClick={() => void addMany(t.items)}>Use</button>
                <button className="font-semibold underline" aria-label={`Delete template ${t.name}`} onClick={() => {
                  if (window.confirm(`Delete the template "${t.name}"?`)) keep(saved.filter((x) => x.name !== t.name), "Template deleted.");
                }}>Delete</button>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
