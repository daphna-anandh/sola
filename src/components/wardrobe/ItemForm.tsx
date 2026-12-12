"use client";

import { useState, type FormEvent } from "react";
import { compressToBlob } from "@/lib/image";
import { seasons, wardrobeCategories, type WardrobeItem } from "@/lib/wardrobe";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";

export const blankItem: WardrobeItem = {
  id: "", name: "", category: "Tops", collection: "", colour: "", style: "", season: "", notes: "", photoUrl: "",
};

type Props = {
  initial: WardrobeItem;
  collections: string[];
  onSave: (form: FormData) => Promise<string | undefined>;
  onCancel: () => void;
};

export function ItemForm({ initial, collections, onSave, onCancel }: Props) {
  const [item, setItem] = useState(initial);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<WardrobeItem>) => setItem((v) => ({ ...v, ...patch }));

  async function choose(file?: File) {
    if (!file) return;
    try {
      setPhoto(await compressToBlob(file));
      setRemovePhoto(false);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that image.");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!item.name.trim()) return setError("Name the item first.");
    setPending(true);
    setError("");
    const { photoUrl: _photoUrl, id, ...rest } = item;
    void _photoUrl;
    const form = new FormData();
    form.set("item", JSON.stringify({ ...rest, ...(id ? { id } : {}) }));
    if (photo) form.set("photo", photo, "photo.jpg");
    if (removePhoto) form.set("removePhoto", "1");
    try {
      const message = await onSave(form);
      if (message) setError(message);
    } catch {
      setError("The item couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  const preview = photo ? URL.createObjectURL(photo) : removePhoto ? "" : item.photoUrl;

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4">
      <label className="col-span-2 font-semibold">Name
        <input className={field} maxLength={80} value={item.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <label className="font-semibold">Category
        <select className={field} value={item.category} onChange={(e) => set({ category: e.target.value as WardrobeItem["category"] })}>
          {wardrobeCategories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="font-semibold">Collection
        <input className={field} list="collections" maxLength={40} placeholder="e.g. Beach" value={item.collection} onChange={(e) => set({ collection: e.target.value })} />
        <datalist id="collections">{collections.map((c) => <option key={c} value={c} />)}</datalist>
      </label>
      <label className="font-semibold">Colour
        <input className={field} maxLength={40} value={item.colour} onChange={(e) => set({ colour: e.target.value })} />
      </label>
      <label className="font-semibold">Style
        <input className={field} maxLength={40} placeholder="e.g. casual" value={item.style} onChange={(e) => set({ style: e.target.value })} />
      </label>
      <label className="col-span-2 font-semibold">Season
        <select className={field} value={item.season} onChange={(e) => set({ season: e.target.value as WardrobeItem["season"] })}>
          {seasons.map((s) => <option key={s} value={s}>{s || "Any"}</option>)}
        </select>
      </label>
      <label className="col-span-2 font-semibold">Notes
        <input className={field} maxLength={1000} value={item.notes} onChange={(e) => set({ notes: e.target.value })} />
      </label>
      <div className="col-span-2">
        <p className="font-semibold">Photo</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && <img src={preview} alt="" className="mt-2 h-32 rounded-xl object-cover" />}
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload a photo" className="mt-2 block max-w-full" onChange={(e) => void choose(e.target.files?.[0])} />
        {(item.photoUrl || photo) && !removePhoto && (
          <button type="button" className="mt-1 underline" onClick={() => { setPhoto(null); setRemovePhoto(true); }}>Remove photo</button>
        )}
      </div>
      {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
      <div className="col-span-2 flex gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : initial.id ? "Save changes" : "Add item"}
        </button>
        <button type="button" className="underline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
