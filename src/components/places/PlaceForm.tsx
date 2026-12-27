"use client";

import { useState, type FormEvent } from "react";
import { searchPlaces, type Found } from "@/app/actions/places";
import { compressToBlob } from "@/lib/image";
import { categoryIcons, parseLink, placeCategories, type Place } from "@/lib/places";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";

type Props = { initial?: Place; onSave: (form: FormData) => Promise<string | undefined>; onCancel: () => void };

export function PlaceForm({ initial, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState<Place["category"]>(initial?.category ?? "Cafes");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [lat, setLat] = useState<number | null>(initial?.lat ?? null);
  const [lng, setLng] = useState<number | null>(initial?.lng ?? null);
  const [website, setWebsite] = useState(initial?.website ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [price, setPrice] = useState(initial?.price ?? "");
  const [hours, setHours] = useState(initial?.openingHours ?? "");
  const [rating, setRating] = useState(initial?.rating ? String(initial.rating) : "");
  const [review, setReview] = useState(initial?.review ?? "");
  const [visited, setVisited] = useState(initial?.visited ?? false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const [searchNote, setSearchNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function find() {
    const link = parseLink(query);
    if (link) {
      setWebsite(link.website);
      if (link.name) setName(link.name);
      if (link.lat !== null && link.lng !== null) { setLat(link.lat); setLng(link.lng); setSearchNote("Link read. The pin is set from the link."); setFound([]); return; }
      if (link.name) { setQuery(link.name); setSearchNote("Link read. Searching for it on the map…"); }
      else { setSearchNote("Link saved as the website. Name the place below."); setFound([]); return; }
    }
    setSearchNote("Searching…");
    try {
      const result = await searchPlaces(link?.name || query);
      setFound(result.results);
      setSearchNote(result.error ?? "Pick the right one:");
    } catch {
      setSearchNote("Place search isn't available right now. You can still save the place without a pin.");
    }
  }

  function pick(r: Found) {
    setName((n) => n || r.name);
    setAddress(r.address);
    setLat(r.lat);
    setLng(r.lng);
    setFound([]);
    setSearchNote("Pinned on the map.");
  }

  async function choosePhoto(file?: File) {
    if (!file) return;
    try { setPhoto(await compressToBlob(file, 1000)); setRemovePhoto(false); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Couldn't read that image."); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Name the place first.");
    setPending(true);
    setError("");
    const form = new FormData();
    form.set("place", JSON.stringify({
      ...(initial ? { id: initial.id } : {}), tripId: "", name, category, address, lat, lng, website, notes, price,
      openingHours: hours, rating: rating ? Number(rating) : null, review, visited,
    }));
    if (photo) form.set("photo", photo, "place.jpg");
    if (removePhoto) form.set("removePhoto", "1");
    try {
      const message = await onSave(form);
      if (message) setError(message);
    } catch {
      setError("The place couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="grid grid-cols-2 gap-3 rounded-2xl bg-white/80 p-4">
      <div className="col-span-2">
        <label className="font-semibold">Find it on the map, or paste a link
          <input className={field} placeholder="Cafe Mondegar Mumbai, or a Google Maps link" maxLength={500} value={query}
            onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void find(); } }} />
        </label>
        <button type="button" className="mt-1 text-sm font-semibold underline" onClick={() => void find()}>Search</button>
        {searchNote && <p role="status" className="text-sm">{searchNote}</p>}
        {found.length > 0 && (
          <ul className="mt-1 flex flex-col gap-1">
            {found.map((r, i) => (
              <li key={i}><button type="button" className="w-full rounded-xl bg-black/5 px-3 py-2 text-left text-sm" onClick={() => pick(r)}>
                <span className="font-semibold">{r.name}</span><br />{r.address}</button></li>
            ))}
          </ul>
        )}
      </div>
      <label className="col-span-2 font-semibold">Name
        <input className={field} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="font-semibold">Type
        <select className={field} value={category} onChange={(e) => setCategory(e.target.value as Place["category"])}>
          {placeCategories.map((c) => <option key={c} value={c}>{categoryIcons[c]} {c}</option>)}
        </select>
      </label>
      <label className="font-semibold">Price
        <input className={field} placeholder="e.g. ₹500 per person" maxLength={60} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Address
        <input className={field} maxLength={500} value={address} onChange={(e) => setAddress(e.target.value)} />
      </label>
      <p className="col-span-2 text-sm">{lat !== null && lng !== null ? `📍 Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)}).` : "Not pinned on the map yet."}{" "}
        {lat !== null && <button type="button" className="underline" onClick={() => { setLat(null); setLng(null); setSearchNote(""); }}>Remove pin</button>}</p>
      <label className="col-span-2 font-semibold">Website
        <input className={field} inputMode="url" maxLength={500} value={website} onChange={(e) => setWebsite(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Opening hours
        <input className={field} placeholder="e.g. 8am to 11pm daily" maxLength={300} value={hours} onChange={(e) => setHours(e.target.value)} />
      </label>
      <label className="col-span-2 font-semibold">Notes
        <textarea className={field} rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <label className="col-span-2 flex items-center gap-2"><input type="checkbox" checked={visited} onChange={(e) => setVisited(e.target.checked)} /> Visited</label>
      {visited && (
        <>
          <label className="font-semibold">My rating
            <select className={field} value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">No rating</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}
            </select>
          </label>
          <label className="col-span-2 font-semibold">My review
            <textarea className={field} rows={2} maxLength={2000} value={review} onChange={(e) => setReview(e.target.value)} />
          </label>
        </>
      )}
      <div className="col-span-2">
        <p className="font-semibold">Photo</p>
        <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload a photo" className="mt-1 block max-w-full" onChange={(e) => void choosePhoto(e.target.files?.[0])} />
        {initial?.photoUrl && !photo && !removePhoto && (
          <p className="mt-1 text-sm"><button type="button" className="underline" onClick={() => setRemovePhoto(true)}>Remove current photo</button></p>
        )}
      </div>
      {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
      <div className="col-span-2 flex gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : initial ? "Save changes" : "Save place"}
        </button>
        <button type="button" className="underline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
