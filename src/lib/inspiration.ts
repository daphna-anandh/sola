import { z } from "zod";

export const inspirationCategories = [
  "Overall", "Outfits", "Food and cafes", "Stays", "Activities", "Photo ideas", "Places", "Aesthetics",
] as const;
export const itemKinds = ["image", "link", "note"] as const;

export type BoardItem = {
  id: string;
  kind: (typeof itemKinds)[number];
  category: (typeof inspirationCategories)[number];
  caption: string;
  note: string;
  tags: string[];
  url: string;
  photoUrl: string; // short-lived signed link, "" unless it is an image
  favourite: boolean;
};
export type Board = { id: string; name: string; items: BoardItem[] };

/** "beach, Sunset ,beach" becomes ["beach", "sunset"]: at most 10, lower case, no repeats. */
export function parseTags(text: string): string[] {
  const tags = text.split(",").map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean);
  return [...new Set(tags)].slice(0, 10);
}

/** Only web links; anything else (javascript:, data:, file:) is refused. */
export function cleanUrl(text: string): string | null {
  const value = text.trim();
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
}

export const itemSchema = z.strictObject({
  id: z.uuid().optional(),
  boardId: z.uuid(),
  kind: z.enum(itemKinds),
  category: z.enum(inspirationCategories),
  caption: z.string().trim().max(120),
  note: z.string().trim().max(2000),
  tags: z.array(z.string().max(24)).max(10),
  url: z.string().trim().max(500),
  favourite: z.boolean(),
});

export function filterItems(items: BoardItem[], category: string, tag: string, favouritesOnly: boolean) {
  return items.filter((i) => (!category || i.category === category) && (!tag || i.tags.includes(tag)) && (!favouritesOnly || i.favourite));
}

export const tagsOf = (items: BoardItem[]) => [...new Set(items.flatMap((i) => i.tags))].sort();

/** The ids in their new order after one item is dropped on another. */
export function reorder(ids: string[], moving: string, over: string): string[] {
  const from = ids.indexOf(moving);
  const to = ids.indexOf(over);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = ids.filter((id) => id !== moving);
  next.splice(to, 0, moving);
  return next;
}
