import type { PackingItem, PackingTemplate } from "../types/packing";

type Draft = PackingTemplate["items"][number];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const hasItem = (items: PackingItem[], name: string, ignoreId = "") =>
  items.some((i) => i.id !== ignoreId && same(i.name, name));

export const percentPacked = (items: PackingItem[]) =>
  items.length ? Math.floor((items.filter((i) => i.packed).length / items.length) * 100) : 0;

/** A starter list. Clothing counts follow the trip length, up to a week's worth. */
export function suggestions(days: number): Draft[] {
  const wear = Math.min(days, 7);
  const item = (name: string, category: Draft["category"], quantity = 1, important = false): Draft =>
    ({ name, category, quantity, important, notes: "" });
  return [
    item("Tops", "Clothing", wear),
    item("Bottoms", "Clothing", Math.ceil(wear / 2)),
    item("Underwear", "Clothing", wear),
    item("Socks", "Clothing", wear),
    item("Sleepwear", "Clothing", Math.ceil(wear / 4)),
    item("Toothbrush and toothpaste", "Toiletries"),
    item("Sunscreen", "Toiletries"),
    item("Shampoo", "Toiletries"),
    item("Sunglasses", "Accessories"),
    item("Phone charger", "Electronics", 1, true),
    item("ID or passport", "Documents", 1, true),
    item("Tickets and confirmations", "Documents", 1, true),
    item("Personal medicines", "Medication", 1, true),
    item("Comfortable shoes", "Footwear"),
  ];
}

/** Adds only the drafts whose names aren't on the list yet. */
export function addMissing(items: PackingItem[], drafts: Draft[], newId: () => string): PackingItem[] {
  const next = [...items];
  for (const d of drafts) {
    if (!hasItem(next, d.name)) next.push({ ...d, id: newId(), packed: false });
  }
  return next;
}
