"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteItem, listWardrobe, saveItem } from "@/app/actions/wardrobe";
import { collectionsOf, filterItems, wardrobeCategories, type WardrobeItem } from "@/lib/wardrobe";
import { blankItem, ItemForm } from "./ItemForm";
import { ItemCard } from "./ItemCard";

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";

export function Wardrobe() {
  const [items, setItems] = useState<WardrobeItem[] | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<WardrobeItem | null>(null);
  const [category, setCategory] = useState("");
  const [collection, setCollection] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  // Bumping this reloads the wardrobe (retry, or after a change).
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let live = true;
    listWardrobe().then(
      (result) => {
        if (!live) return;
        setItems(result.items);
        setError(result.error ?? "");
      },
      () => {
        if (!live) return;
        setItems((current) => current ?? []);
        setError("Your wardrobe couldn't be loaded. Check your connection and retry.");
      },
    );
    return () => { live = false; };
  }, [version]);

  if (!items) return <p role="status" className="p-10 text-center">Loading your wardrobe…</p>;
  const collections = collectionsOf(items);
  const shown = filterItems(items, category, collection, search);

  async function save(form: FormData) {
    const { error: message } = await saveItem(form);
    if (message) return message;
    setDraft(null);
    load();
  }

  async function remove(item: WardrobeItem) {
    if (!window.confirm(`Delete "${item.name}"? It will leave every trip's list and outfit too.`)) return;
    setBusy(true);
    try {
      const { error: message } = await deleteItem(item.id);
      if (message) setError(message); else load();
    } catch {
      setError("The item couldn't be deleted. Check your connection and retry.");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Link href="/dashboard" className="underline">← My trips</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl">My wardrobe</h1>
        {!draft && <button className="rounded-full bg-accent px-5 py-2 font-semibold text-white" onClick={() => setDraft(blankItem)}>+ Add item</button>}
      </div>
      <p className="mt-2 text-sm">Your clothes live here once. Group them into collections like Beach, then pick what each trip needs.</p>
      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
          <p>{error}</p><button className="font-semibold underline" onClick={load}>Retry</button>
        </div>
      )}
      {draft && (
        <div className="mt-6">
          <ItemForm key={draft.id || "new"} initial={draft} collections={collections.map(([c]) => c).filter(Boolean)} onSave={save} onCancel={() => setDraft(null)} />
        </div>
      )}
      {items.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          <input aria-label="Search your wardrobe" placeholder="Search" className={select} value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Filter by category" className={select} value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {wardrobeCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Filter by collection" className={select} value={collection} onChange={(e) => setCollection(e.target.value)}>
            <option value="">All collections</option>
            {collections.map(([name, n]) => <option key={name} value={name || "__none"}>{name || "No collection"} ({n})</option>)}
          </select>
        </div>
      )}
      {!error && items.length === 0 && !draft && (
        <div className="mt-10 rounded-3xl bg-white p-10 text-center">
          <p aria-hidden className="text-4xl">👗</p>
          <p className="mt-3 font-serif text-2xl">Nothing here yet</p>
          <p className="text-sm">Add your first item to start building collections.</p>
        </div>
      )}
      {items.length > 0 && shown.length === 0 && <p className="mt-6">Nothing matches those filters.</p>}
      <ul className="mt-6 flex flex-col gap-3">
        {shown.map((item) => (
          <ItemCard key={item.id} item={item}>
            <button disabled={busy} className="underline" onClick={() => setDraft(item)}>Edit</button>
            <button disabled={busy} className="underline" onClick={() => void remove(item)}>Delete</button>
          </ItemCard>
        ))}
      </ul>
    </main>
  );
}
