"use client";

import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";

export function DayDropZone({ date, children }: { date: string; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `day:${date}` });
  return (
    <div ref={setNodeRef} className={`rounded-2xl ${isOver ? "outline-2 outline-dashed outline-(--accent)" : ""}`}>
      {children}
    </div>
  );
}

export function SortableItem({ id, title, disabled, children }: {
  id: string;
  title: string;
  disabled: boolean;
  children: (handle: ReactNode) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const handle = (
    // touch-none on the handle only, so the rest of the card still scrolls the page.
    <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={disabled}
      aria-label={`Drag ${title}`} className="touch-none cursor-grab px-2 py-1 text-xl leading-none disabled:opacity-30">
      ⠿
    </button>
  );
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-20 opacity-80 shadow-lg" : ""}>
      {children(handle)}
    </li>
  );
}
