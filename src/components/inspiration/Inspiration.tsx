"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { deleteBoard, deleteItem, listBoards, reorderItems, saveBoard, saveItem, setFavourite } from "@/app/actions/inspiration";
import { themes } from "@/config/themes";
import { filterItems, inspirationCategories, reorder, tagsOf, type Board, type BoardItem } from "@/lib/inspiration";
import { useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";
import { ItemForm } from "./ItemForm";
import { Tile } from "./Tile";

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";

export function Inspiration() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads the boards (retry, or after a change).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [chosen, setChosen] = useState("");
  const [boardName, setBoardName] = useState<{ id?: string; name: string } | null>(null);
  const [boardError, setBoardError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<BoardItem | null>(null);
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  // Shown while a new order saves, so a dropped tile doesn't jump back.
  const [order, setOrder] = useState<string[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    let live = true;
    listBoards(tripId).then(
      (result) => {
        if (!live) return;
        setBoards(result.boards);
        setError(result.error ?? "");
        setOrder(null);
      },
      () => {
        if (!live) return;
        setBoards((current) => current ?? []);
        setError("Your boards couldn't be loaded. Check your connection and retry.");
      },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !boards) return <p role="status" className="p-10 text-center">Loading your boards…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const board = boards.find((b) => b.id === chosen) ?? boards[0];
  const sorted = board && order ? order.map((id) => board.items.find((i) => i.id === id)).filter((i): i is BoardItem => !!i) : board?.items ?? [];
  const filtering = !!(category || tag || favouritesOnly);
  const shown = filterItems(sorted, category, tag, favouritesOnly);

  async function run(task: () => Promise<{ error?: string }>, failure: string) {
    setBusy(true);
    try {
      const { error: message } = await task();
      if (message) setError(message); else { setError(""); reload(); }
    } catch {
      setError(`${failure} Check your connection and retry.`);
    }
    setBusy(false);
  }

  async function submitBoard(e: FormEvent) {
    e.preventDefault();
    if (!boardName) return;
    setBusy(true);
    setBoardError("");
    try {
      const { error: message } = await saveBoard(tripId, boardName.name, boardName.id);
      if (message) setBoardError(message); else { setBoardName(null); reload(); }
    } catch {
      setBoardError("The board couldn't be saved. Check your connection and retry.");
    }
    setBusy(false);
  }

  async function save(form: FormData) {
    const { error: message } = await saveItem(form);
    if (message) return message;
    setAdding(false);
    setEditing(null);
    reload();
  }

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || !board) return;
    const ids = sorted.map((i) => i.id);
    const next = reorder(ids, String(active.id), String(over.id));
    if (next === ids) return;
    setOrder(next);
    setBusy(true);
    try {
      const { error: message } = await reorderItems(board.id, next);
      if (message) setError(message);
    } catch {
      setError("The new order couldn't be saved. Check your connection and retry.");
    }
    reload();
    setBusy(false);
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Inspiration {theme.motifs[1] ?? theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {boards.map((b) => (
            <button key={b.id} type="button" aria-pressed={board?.id === b.id} onClick={() => { setChosen(b.id); setAdding(false); setEditing(null); setOrder(null); }}
              className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">
              {b.name}
            </button>
          ))}
          {!boardName && <button type="button" className="underline" onClick={() => setBoardName({ name: "" })}>+ New board</button>}
        </div>

        {boardName && (
          <form onSubmit={submitBoard} noValidate className="flex flex-wrap items-end gap-3 rounded-2xl bg-white/80 p-4">
            <label className="min-w-0 flex-1 font-semibold">Board name
              <input autoFocus className="mt-1 w-full rounded-xl border border-black/20 bg-white px-3 py-2 font-normal text-[#23414a]" maxLength={80}
                value={boardName.name} onChange={(e) => setBoardName({ ...boardName, name: e.target.value })} />
            </label>
            <button type="submit" disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50">{boardName.id ? "Rename" : "Create board"}</button>
            <button type="button" className="underline" onClick={() => { setBoardName(null); setBoardError(""); }}>Cancel</button>
            {boardError && <p role="alert" className="w-full text-red-800">{boardError}</p>}
          </form>
        )}

        {boards.length === 0 && !boardName && !error && (
          <div className="rounded-3xl bg-white p-10 text-center">
            <p aria-hidden className="text-4xl">📌</p>
            <p className="mt-3 font-serif text-2xl">No boards yet</p>
            <p className="text-sm">Make a board for outfits, cafés, stays or just the overall vibe.</p>
            <button className="mt-4 rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => setBoardName({ name: "" })}>Create your first board</button>
          </div>
        )}

        {board && (
          <section aria-label={board.name} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl break-words">{board.name}</h2>
              <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
                <button className="underline" disabled={busy} onClick={() => setBoardName({ id: board.id, name: board.name })}>Rename</button>
                <button className="underline" disabled={busy} onClick={() => {
                  if (window.confirm(`Delete the board "${board.name}" and everything on it?`)) void run(() => deleteBoard(board.id), "The board couldn't be deleted.");
                }}>Delete board</button>
                {!adding && !editing && <button className="rounded-full bg-(--primary) px-5 py-2 text-(--on-primary)" onClick={() => setAdding(true)}>+ Add</button>}
              </div>
            </div>

            {adding && <ItemForm boardId={board.id} onSave={save} onCancel={() => setAdding(false)} />}
            {editing && <ItemForm key={editing.id} boardId={board.id} initial={editing} onSave={save} onCancel={() => setEditing(null)} />}

            {board.items.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <select aria-label="Filter by category" className={select} value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All categories</option>
                  {inspirationCategories.map((c) => <option key={c}>{c}</option>)}
                </select>
                <select aria-label="Filter by tag" className={select} value={tag} onChange={(e) => setTag(e.target.value)}>
                  <option value="">All tags</option>
                  {tagsOf(board.items).map((t) => <option key={t}>{t}</option>)}
                </select>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={favouritesOnly} onChange={(e) => setFavouritesOnly(e.target.checked)} /> Favourites</label>
              </div>
            )}
            {filtering && <p className="text-sm">Reordering is off while filters are on.</p>}
            {board.items.length === 0 && !adding && <p className="text-sm">Nothing here yet. Add a photo, a website link or a note.</p>}
            {board.items.length > 0 && shown.length === 0 && <p>Nothing matches those filters.</p>}

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => void onDragEnd(e)}>
              <SortableContext items={shown.map((i) => i.id)} strategy={rectSortingStrategy}>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((item) => (
                    <Tile key={item.id} item={item} busy={busy} dragDisabled={busy || filtering || adding || !!editing}
                      onFavourite={() => void run(() => setFavourite(item.id, !item.favourite), "The item couldn't be updated.")}
                      onEdit={() => { setAdding(false); setEditing(item); }}
                      onDelete={() => {
                        if (window.confirm("Delete this item?")) void run(() => deleteItem(item.id), "The item couldn't be deleted.");
                      }} />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          </section>
        )}
      </main>
    </div>
  );
}
