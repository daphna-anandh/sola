"use client";

import { useState, type FormEvent } from "react";
import { compressToBlob } from "@/lib/image";
import { inspirationCategories, parseTags, type BoardItem } from "@/lib/inspiration";

const field = "mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]";
const kinds = [["image", "Photo"], ["link", "Website link"], ["note", "Note"]] as const;

type Props = {
  boardId: string;
  initial?: BoardItem;
  onSave: (form: FormData) => Promise<string | undefined>;
  onCancel: () => void;
};

export function ItemForm({ boardId, initial, onSave, onCancel }: Props) {
  const [kind, setKind] = useState<BoardItem["kind"]>(initial?.kind ?? "image");
  const [category, setCategory] = useState<BoardItem["category"]>(initial?.category ?? "Overall");
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function choose(file?: File) {
    if (!file) return;
    try {
      setPhoto(await compressToBlob(file, 1000));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that image.");
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (kind === "image" && !photo && !initial?.photoUrl) return setError("Choose a photo first.");
    if (kind === "link" && !url.trim()) return setError("Paste a web link first.");
    if (kind === "note" && !note.trim()) return setError("Write the note first.");
    setPending(true);
    setError("");
    const form = new FormData();
    form.set("item", JSON.stringify({
      ...(initial ? { id: initial.id } : {}), boardId, kind, category, caption, note, tags: parseTags(tags), url,
      favourite: initial?.favourite ?? false,
    }));
    if (photo) form.set("photo", photo, "photo.jpg");
    try {
      const message = await onSave(form);
      if (message) setError(message);
    } catch {
      setError("The item couldn't be saved. Check your connection and retry.");
    }
    setPending(false);
  }

  const preview = photo ? URL.createObjectURL(photo) : initial?.photoUrl;

  return (
    <form onSubmit={submit} noValidate aria-busy={pending} className="flex flex-col gap-3 rounded-2xl bg-white/80 p-4">
      {!initial && (
        <div role="group" aria-label="What are you adding?" className="flex flex-wrap gap-2">
          {kinds.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)}
              className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">
              {label}
            </button>
          ))}
        </div>
      )}
      {kind === "image" && (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img src={preview} alt="" className="mb-2 h-32 rounded-xl object-cover" />}
          <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload a photo" className="block max-w-full" onChange={(e) => void choose(e.target.files?.[0])} />
        </div>
      )}
      {kind === "link" && (
        <label className="font-semibold">Web link
          <input className={field} maxLength={500} inputMode="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
      )}
      <label className="font-semibold">Caption
        <input className={field} maxLength={120} value={caption} onChange={(e) => setCaption(e.target.value)} />
      </label>
      <label className="font-semibold">{kind === "note" ? "Note" : "Notes (optional)"}
        <textarea className={field} rows={kind === "note" ? 4 : 2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="font-semibold">Category
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as BoardItem["category"])}>
            {inspirationCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="font-semibold">Tags
          <input className={field} placeholder="sunset, brunch" value={tags} onChange={(e) => setTags(e.target.value)} />
        </label>
      </div>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      <div className="flex gap-4">
        <button type="submit" disabled={pending} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">
          {pending ? "Saving…" : initial ? "Save changes" : "Add to board"}
        </button>
        <button type="button" className="underline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
