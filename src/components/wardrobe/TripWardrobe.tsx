"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { deleteOutfit, getTripWardrobe, listWardrobe, saveOutfit, setTripItems } from "@/app/actions/wardrobe";
import { themes } from "@/config/themes";
import { useTrips } from "@/lib/store";
import { collectionsOf, missingFromTrip, type Outfit, type WardrobeItem } from "@/lib/wardrobe";
import { themeVars } from "../ThemePreview";
import { ItemCard } from "./ItemCard";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const blankOutfit: Outfit = { id: "", name: "", description: "", favourite: false, itemIds: [] };

export function TripWardrobe() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [library, setLibrary] = useState<WardrobeItem[] | null>(null);
  const [onTrip, setOnTrip] = useState<string[]>([]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Outfit | null>(null);
  const [draftError, setDraftError] = useState("");

  // Bumping this reloads the wardrobe (retry, or after a change).
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let live = true;
    Promise.all([listWardrobe(), getTripWardrobe(tripId)]).then(
      ([all, trip]) => {
        if (!live) return;
        setLibrary(all.items);
        setOnTrip(trip.itemIds);
        setOutfits(trip.outfits);
        setError(all.error ?? trip.error ?? "");
      },
      () => {
        if (!live) return;
        setLibrary((current) => current ?? []);
        setError("Your wardrobe couldn't be loaded. Check your connection and retry.");
      },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !library) return <p role="status" className="p-10 text-center">Loading your wardrobe…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const picked = new Set(onTrip);
  const packed = library.filter((i) => picked.has(i.id));
  const available = library.filter((i) => !picked.has(i.id));
  const collections = collectionsOf(library).filter(([name]) => name);

  async function change(add: string[], remove: string[]) {
    if (!add.length && !remove.length) return;
    setBusy(true);
    try {
      const { error: message } = await setTripItems(tripId, add, remove);
      if (message) setError(message); else load();
    } catch {
      setError("The trip list couldn't be updated. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function submitOutfit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setDraftError("");
    try {
      const { id, ...rest } = draft;
      const { error: message } = await saveOutfit(tripId, id ? draft : rest);
      if (message) setDraftError(message);
      else { setDraft(null); load(); }
    } catch {
      setDraftError("The outfit couldn't be saved. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function removeOutfit(o: Outfit) {
    if (!window.confirm(`Delete the outfit "${o.name}"?`)) return;
    setBusy(true);
    try {
      const { error: message } = await deleteOutfit(o.id);
      if (message) setError(message); else load();
    } catch {
      setError("The outfit couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function toggleFavourite(o: Outfit) {
    setBusy(true);
    try {
      const { error: message } = await saveOutfit(tripId, { ...o, favourite: !o.favourite });
      if (message) setError(message); else load();
    } catch {
      setError("The outfit couldn't be updated. Check your connection and retry.");
    }
    setBusy(false);
  }

  const names = new Map(library.map((i) => [i.id, i.name]));

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Wardrobe {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={load}>Retry</button>
          </div>
        )}

        <section aria-labelledby="on-trip">
          <h2 id="on-trip" className="font-serif text-2xl">On this trip ({packed.length})</h2>
          {packed.length === 0 && <p className="mt-1 text-sm">Nothing yet. Add clothes from your wardrobe below.</p>}
          <ul className="mt-3 flex flex-col gap-3">
            {packed.map((i) => (
              <ItemCard key={i.id} item={i}>
                <button disabled={busy} className="underline" onClick={() => void change([], [i.id])}>Remove from trip</button>
              </ItemCard>
            ))}
          </ul>
        </section>

        <section aria-labelledby="add-items">
          <h2 id="add-items" className="font-serif text-2xl">Add from your wardrobe</h2>
          {library.length === 0 && (
            <p className="mt-1 text-sm">Your wardrobe is empty. <Link href="/wardrobe" className="underline">Add clothes first</Link>.</p>
          )}
          {collections.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {collections.map(([name]) => {
                const missing = missingFromTrip(library, name, picked);
                return (
                  <button key={name} disabled={busy || missing.length === 0} onClick={() => void change(missing, [])}
                    className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold disabled:opacity-40">
                    {missing.length ? `Add all ${name} (${missing.length})` : `${name} added`}
                  </button>
                );
              })}
            </div>
          )}
          <ul className="mt-3 flex flex-col gap-3">
            {available.map((i) => (
              <ItemCard key={i.id} item={i}>
                <button disabled={busy} className="underline" onClick={() => void change([i.id], [])}>Add to trip</button>
              </ItemCard>
            ))}
          </ul>
          {library.length > 0 && available.length === 0 && <p className="mt-2 text-sm">Everything in your wardrobe is on this trip.</p>}
          <p className="mt-3 text-sm"><Link href="/wardrobe" className="underline">Manage my wardrobe</Link></p>
        </section>

        <section aria-labelledby="outfits">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="outfits" className="font-serif text-2xl">Outfits</h2>
            {!draft && <button disabled={packed.length === 0} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-40" onClick={() => setDraft(blankOutfit)}>+ New outfit</button>}
          </div>
          {packed.length === 0 && <p className="mt-1 text-sm">Add clothes to the trip to start combining outfits.</p>}
          {draft && (
            <form onSubmit={submitOutfit} noValidate aria-busy={busy} className="mt-3 flex flex-col gap-3 rounded-2xl bg-white/80 p-4">
              <label className="font-semibold">Outfit name
                <input className={field} maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
              <label className="font-semibold">Description
                <input className={field} maxLength={1000} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </label>
              <fieldset>
                <legend className="font-semibold">Items</legend>
                <div className="mt-1 flex flex-col gap-1">
                  {packed.map((i) => (
                    <label key={i.id} className="flex items-center gap-2">
                      <input type="checkbox" checked={draft.itemIds.includes(i.id)}
                        onChange={(e) => setDraft({ ...draft, itemIds: e.target.checked ? [...draft.itemIds, i.id] : draft.itemIds.filter((x) => x !== i.id) })} />
                      {i.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center gap-2"><input type="checkbox" checked={draft.favourite} onChange={(e) => setDraft({ ...draft, favourite: e.target.checked })} /> Favourite</label>
              {draftError && <p role="alert" className="text-red-800">{draftError}</p>}
              <div className="flex gap-4">
                <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">{draft.id ? "Save outfit" : "Create outfit"}</button>
                <button type="button" className="underline" onClick={() => { setDraft(null); setDraftError(""); }}>Cancel</button>
              </div>
            </form>
          )}
          <ul className="mt-3 flex flex-col gap-3">
            {outfits.map((o) => (
              <li key={o.id} className="rounded-2xl bg-white/70 p-4">
                <p className="font-semibold break-words">{o.favourite && "★ "}{o.name}</p>
                {o.description && <p className="text-sm break-words">{o.description}</p>}
                <p className="text-sm break-words">{o.itemIds.map((id) => names.get(id)).filter(Boolean).join(" + ") || "No items"}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
                  <button disabled={busy} className="underline" aria-pressed={o.favourite} onClick={() => void toggleFavourite(o)}>{o.favourite ? "Unfavourite" : "Favourite"}</button>
                  <button disabled={busy} className="underline" onClick={() => setDraft(o)}>Edit</button>
                  <button disabled={busy} className="underline" onClick={() => void removeOutfit(o)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
