"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { BoardItem } from "@/lib/inspiration";

type Props = {
  item: BoardItem;
  busy: boolean;
  dragDisabled: boolean;
  onFavourite: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function Tile({ item, busy, dragDisabled, onFavourite, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: dragDisabled });
  const title = item.caption || (item.kind === "link" ? item.url : item.kind === "note" ? "note" : "photo");
  let host = "";
  try { host = item.kind === "link" ? new URL(item.url).hostname : ""; } catch { /* shown as plain text below */ }

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex flex-col overflow-hidden rounded-2xl bg-white/80 ${isDragging ? "relative z-20 opacity-80 shadow-lg" : ""}`}>
      {item.kind === "image" && item.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.photoUrl} alt={item.caption} className="aspect-4/3 w-full object-cover" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        {item.kind === "link" && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold break-words underline">
            🔗 {item.caption || host || item.url}
          </a>
        )}
        {item.kind !== "link" && item.caption && <p className="font-semibold break-words">{item.caption}</p>}
        {item.kind === "link" && item.caption && <p className="text-sm break-all">{host}</p>}
        {item.note && <p className="text-sm break-words whitespace-pre-line">{item.note}</p>}
        <p className="text-xs">{[item.category, ...item.tags.map((t) => `#${t}`)].join(" · ")}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm font-semibold">
          <button type="button" disabled={dragDisabled} ref={setActivatorNodeRef} {...attributes} {...listeners}
            aria-label={`Drag ${title}`} className="touch-none cursor-grab text-xl leading-none disabled:opacity-30">⠿</button>
          <button type="button" disabled={busy} aria-pressed={item.favourite} aria-label={`${item.favourite ? "Unfavourite" : "Favourite"} ${title}`}
            className="text-lg leading-none" onClick={onFavourite}>{item.favourite ? "★" : "☆"}</button>
          <button type="button" disabled={busy} className="underline" onClick={onEdit}>Edit</button>
          <button type="button" disabled={busy} className="underline" onClick={onDelete}>Delete</button>
        </div>
      </div>
    </li>
  );
}
