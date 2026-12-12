import type { ReactNode } from "react";
import type { WardrobeItem } from "@/lib/wardrobe";

export function ItemCard({ item, children }: { item: WardrobeItem; children?: ReactNode }) {
  return (
    <li className="flex gap-3 rounded-2xl bg-white/70 p-3">
      {item.photoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={item.photoUrl} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
        : <span aria-hidden className="grid size-20 shrink-0 place-items-center rounded-xl bg-black/5 text-2xl">👗</span>}
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words">{item.name}</p>
        <p className="text-sm break-words">{[item.category, item.collection, item.colour, item.style, item.season].filter(Boolean).join(" · ")}</p>
        {item.notes && <p className="text-sm break-words italic">{item.notes}</p>}
        <div className="mt-1 flex flex-wrap gap-3 text-sm font-semibold">{children}</div>
      </div>
    </li>
  );
}
