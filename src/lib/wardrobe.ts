import { z } from "zod";

export const wardrobeCategories = [
  "Tops", "Bottoms", "Dresses", "Swimwear", "Outerwear", "Shoes", "Bags", "Accessories", "Jewellery", "Other",
] as const;
export const seasons = ["", "Summer", "Winter", "Monsoon", "Spring", "Autumn", "All year"] as const;

export type WardrobeItem = {
  id: string;
  name: string;
  category: (typeof wardrobeCategories)[number];
  collection: string;
  colour: string;
  style: string;
  season: (typeof seasons)[number];
  notes: string;
  photoUrl: string; // short-lived signed link, "" when there is no photo
};

export type Outfit = { id: string; name: string; description: string; favourite: boolean; itemIds: string[] };

export const itemSchema = z.strictObject({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name the item first.").max(80),
  category: z.enum(wardrobeCategories),
  collection: z.string().trim().max(40),
  colour: z.string().trim().max(40),
  style: z.string().trim().max(40),
  season: z.enum(seasons),
  notes: z.string().trim().max(1000),
});

export const outfitSchema = z.strictObject({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name the outfit first.").max(80),
  description: z.string().trim().max(1000),
  favourite: z.boolean(),
  itemIds: z.array(z.uuid()).max(30),
});

/** Collections in alphabetical order, with their item counts; items without one come last. */
export function collectionsOf(items: Pick<WardrobeItem, "collection">[]) {
  const counts = new Map<string, number>();
  for (const { collection } of items) counts.set(collection, (counts.get(collection) ?? 0) + 1);
  return [...counts].sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)));
}

export function filterItems(items: WardrobeItem[], category: string, collection: string, search: string) {
  const q = search.trim().toLowerCase();
  return items.filter((i) =>
    (!category || i.category === category) &&
    (collection === "" || (collection === "__none" ? i.collection === "" : i.collection === collection)) &&
    (!q || [i.name, i.colour, i.style, i.collection].some((t) => t.toLowerCase().includes(q))));
}

/** Collection-mates not yet on a trip's list. */
export const missingFromTrip = (items: WardrobeItem[], collection: string, onTrip: Set<string>) =>
  items.filter((i) => i.collection === collection && !onTrip.has(i.id)).map((i) => i.id);
