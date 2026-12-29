"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { listEntries } from "@/app/actions/journal";
import { createAlbum, deleteAlbum, deletePhoto, listPhotos, renameAlbum, updatePhoto, uploadPhoto } from "@/app/actions/photos";
import { listPlaces } from "@/app/actions/places";
import { themes } from "@/config/themes";
import { compressToBlob } from "@/lib/image";
import type { Entry } from "@/lib/journal";
import { groupByDate, parseTags, type Album, type Photo, type PhotoView } from "@/lib/photos";
import type { Place } from "@/lib/places";
import { useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const localDate = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const views: [PhotoView, string][] = [["grid", "Grid"], ["timeline", "Timeline"], ["albums", "Albums"], ["favourites", "Favourites"]];

export function Photos() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads everything (retry, or after a change).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [view, setView] = useState<PhotoView>("grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const [uploadAlbum, setUploadAlbum] = useState("");
  const [uploadDate, setUploadDate] = useState("");
  const [progress, setProgress] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [albumName, setAlbumName] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([listPhotos(tripId), listPlaces(tripId), listEntries(tripId)]).then(
      ([p, pl, en]) => {
        if (!live) return;
        setPhotos(p.photos); setAlbums(p.albums); setPlaces(pl.places); setEntries(en.entries);
        setError(p.error ?? "");
      },
      () => { if (!live) return; setPhotos((c) => c ?? []); setError("Your photos couldn't be loaded. Check your connection and retry."); },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !photos) return <p role="status" className="p-10 text-center">Loading your photos…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }
  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const list = Array.from(files);
    setProgress(list.map((f) => `${f.name}: waiting…`));
    const note = (i: number, text: string) => setProgress((p) => p.map((line, k) => (k === i ? `${list[i].name}: ${text}` : line)));
    let failed = 0;
    for (const [i, file] of list.entries()) {
      note(i, "uploading…");
      try {
        const blob = await compressToBlob(file, 1600);
        const form = new FormData();
        form.set("tripId", tripId);
        form.set("takenOn", uploadDate || localDate(file.lastModified));
        form.set("albumId", uploadAlbum);
        form.set("photo", blob, "photo.jpg");
        const { error: message } = await uploadPhoto(form);
        if (message) { failed++; note(i, `failed (${message})`); } else note(i, "done ✓");
      } catch (e) {
        failed++;
        note(i, `failed (${e instanceof Error ? e.message : "couldn't be read"})`);
      }
    }
    setUploading(false);
    if (failed) setError(`${failed} of ${list.length} photos didn't upload. The rest are saved.`); else setError("");
    reload();
  }

  async function run(task: () => Promise<{ error?: string }>, failure: string) {
    setBusy(true);
    try {
      const r = await task();
      if (r.error) setError(r.error); else { setError(""); reload(); }
    } catch {
      setError(failure);
    }
    setBusy(false);
  }

  const toggleFavourite = (p: Photo) => run(() => updatePhoto({ ...toInput(p), favourite: !p.favourite }), "That couldn't be saved.");
  const remove = (p: Photo) => { if (window.confirm("Delete this photo?")) return run(() => deletePhoto(p.id), "The photo couldn't be deleted."); };

  const visible = view === "favourites" ? photos.filter((p) => p.favourite) : photos;

  function card(p: Photo) {
    const open = openId === p.id;
    return (
      <li key={p.id} className="overflow-hidden rounded-2xl bg-white/90">
        {p.url ? (
          // Short-lived signed URL from private storage, so next/image can't optimise it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.url} alt={p.caption || "Trip photo"} className="aspect-square w-full object-cover" loading="lazy" />
        ) : <p className="grid aspect-square place-items-center text-sm">Photo unavailable</p>}
        <div className="p-2 text-sm">
          {p.caption && <p className="break-words">{p.caption}</p>}
          {p.tags.length > 0 && <p className="break-words opacity-80">{p.tags.map((t) => `#${t}`).join(" ")}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
            <button disabled={busy} aria-pressed={p.favourite} aria-label={p.favourite ? "Remove from favourites" : "Add to favourites"} onClick={() => void toggleFavourite(p)}>{p.favourite ? "♥" : "♡"}</button>
            <button className="underline" aria-expanded={open} onClick={() => setOpenId(open ? null : p.id)}>Details</button>
            <a className="underline" href={p.downloadUrl} download>Download</a>
            <button disabled={busy} className="underline" onClick={() => void remove(p)}>Delete</button>
          </div>
          {open && <Details key={p.id} photo={p} albums={albums} places={places} entries={entries} activities={trip!.activities ?? []} onSaved={() => { setOpenId(null); reload(); }} />}
        </div>
      </li>
    );
  }
  const grid = (list: Photo[]) => <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{list.map(card)}</ul>;

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Camera roll {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}

        <section aria-label="Add photos" className="rounded-2xl bg-white/85 p-4">
          <label className="font-semibold">Add photos
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={uploading} className="mt-1 block max-w-full" aria-label="Upload photos"
              onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
          </label>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="font-semibold">Date taken
              <input type="date" className={field} value={uploadDate} onChange={(e) => setUploadDate(e.target.value)} />
            </label>
            <label className="font-semibold">Album
              <select className={field} value={uploadAlbum} onChange={(e) => setUploadAlbum(e.target.value)}>
                <option value="">No album</option>{albums.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-1 text-sm">Leave the date empty to use each photo&apos;s own date. Photos are shrunk to save space.</p>
          {progress.length > 0 && <ul role="status" className="mt-2 text-sm">{progress.map((line, i) => <li key={i} className="break-words">{line}</li>)}</ul>}
        </section>

        <div role="group" aria-label="Layout" className="flex flex-wrap gap-2">
          {views.map(([v, label]) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)}
              className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">{label}</button>
          ))}
        </div>

        {!error && photos.length === 0 && (
          <div className="rounded-3xl bg-white p-8 text-center">
            <p aria-hidden className="text-4xl">📷</p>
            <p className="mt-2 font-serif text-2xl">No photos yet</p>
            <p className="text-sm">Add a few from your trip and they&apos;ll appear here by day.</p>
          </div>
        )}
        {photos.length > 0 && view === "favourites" && visible.length === 0 && <p>No favourites yet. Tap ♡ on a photo.</p>}

        {(view === "grid" || view === "favourites") && visible.length > 0 && grid(visible)}
        {view === "timeline" && groupByDate(photos).map((g) => (
          <section key={g.date} aria-label={dayLabel(g.date)}><h2 className="mb-2 font-serif text-2xl">{dayLabel(g.date)}</h2>{grid(g.photos)}</section>
        ))}
        {view === "albums" && (
          <>
            <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void run(() => createAlbum(tripId, albumName), "The album couldn't be created.").then(() => setAlbumName("")); }}>
              <label className="min-w-0 flex-1 font-semibold">New album
                <input className={field} maxLength={80} value={albumName} onChange={(e) => setAlbumName(e.target.value)} />
              </label>
              <button type="submit" disabled={busy || !albumName.trim()} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">Create</button>
            </form>
            {albums.map((a) => {
              const inAlbum = photos.filter((p) => p.albumId === a.id);
              return (
                <section key={a.id} aria-label={`Album ${a.name}`}>
                  <div className="mb-2 flex flex-wrap items-baseline gap-x-4">
                    <h2 className="font-serif text-2xl break-words">{a.name} <span className="text-base">({inAlbum.length})</span></h2>
                    <button className="text-sm font-semibold underline" onClick={() => { const n = window.prompt("Rename album", a.name); if (n !== null) void run(() => renameAlbum(a.id, n), "The album couldn't be renamed."); }}>Rename</button>
                    <button className="text-sm font-semibold underline" onClick={() => { if (window.confirm(`Delete the album "${a.name}"? Its photos are kept.`)) void run(() => deleteAlbum(a.id), "The album couldn't be deleted."); }}>Delete album</button>
                  </div>
                  {inAlbum.length ? grid(inAlbum) : <p className="text-sm">Empty. Add photos to it from a photo&apos;s Details.</p>}
                </section>
              );
            })}
            {photos.some((p) => !p.albumId) && <section aria-label="Not in an album"><h2 className="mb-2 font-serif text-2xl">Not in an album</h2>{grid(photos.filter((p) => !p.albumId))}</section>}
          </>
        )}
      </main>
    </div>
  );
}

const toInput = (p: Photo) => ({ id: p.id, takenOn: p.takenOn, caption: p.caption, tags: p.tags, favourite: p.favourite, placeId: p.placeId, entryId: p.entryId, activityId: p.activityId, albumId: p.albumId });

function Details({ photo, albums, places, entries, activities, onSaved }: {
  photo: Photo; albums: Album[]; places: Place[]; entries: Entry[]; activities: { id: string; title: string; date: string }[]; onSaved: () => void;
}) {
  const [caption, setCaption] = useState(photo.caption);
  const [tags, setTags] = useState(photo.tags.join(", "));
  const [takenOn, setTakenOn] = useState(photo.takenOn);
  const [albumId, setAlbumId] = useState(photo.albumId);
  const [placeId, setPlaceId] = useState(photo.placeId);
  const [entryId, setEntryId] = useState(photo.entryId);
  const [activityId, setActivityId] = useState(photo.activityId);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function save() {
    setPending(true);
    setError("");
    try {
      const r = await updatePhoto({ ...toInput(photo), caption, tags: parseTags(tags), takenOn, albumId, placeId, entryId, activityId });
      if (r.error) setError(r.error); else onSaved();
    } catch {
      setError("That couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  return (
    <div className="mt-2 flex flex-col gap-2 border-t border-black/10 pt-2">
      <label className="font-semibold">Caption<input className={field} maxLength={500} value={caption} onChange={(e) => setCaption(e.target.value)} /></label>
      <label className="font-semibold">Tags (comma separated)<input className={field} value={tags} onChange={(e) => setTags(e.target.value)} /></label>
      <label className="font-semibold">Date taken<input type="date" className={field} value={takenOn} onChange={(e) => setTakenOn(e.target.value)} /></label>
      <label className="font-semibold">Album
        <select className={field} value={albumId} onChange={(e) => setAlbumId(e.target.value)}><option value="">No album</option>{albums.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      <label className="font-semibold">Place
        <select className={field} value={placeId} onChange={(e) => setPlaceId(e.target.value)}><option value="">No place</option>{places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="font-semibold">Journal entry
        <select className={field} value={entryId} onChange={(e) => setEntryId(e.target.value)}><option value="">No entry</option>{entries.map((e) => <option key={e.id} value={e.id}>{e.date} {e.title || "Untitled"}</option>)}</select></label>
      <label className="font-semibold">Activity
        <select className={field} value={activityId} onChange={(e) => setActivityId(e.target.value)}><option value="">No activity</option>{activities.map((a) => <option key={a.id} value={a.id}>{a.date} {a.title}</option>)}</select></label>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <button disabled={pending} className="self-start rounded-full bg-(--primary) px-4 py-1.5 font-semibold text-(--on-primary) disabled:opacity-50" onClick={() => void save()}>{pending ? "Saving…" : "Save details"}</button>
    </div>
  );
}
