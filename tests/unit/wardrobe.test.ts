import assert from "node:assert/strict";
import { test } from "node:test";
import { collectionsOf, filterItems, itemSchema, missingFromTrip, outfitSchema, type WardrobeItem } from "../../src/lib/wardrobe.ts";

const item = (id: string, over: Partial<WardrobeItem> = {}): WardrobeItem => ({
  id, name: id, category: "Tops", collection: "", colour: "", style: "", season: "", notes: "", photoUrl: "", ...over,
});
const items = [
  item("bikini", { category: "Swimwear", collection: "Beach", colour: "Teal" }),
  item("sarong", { category: "Bottoms", collection: "Beach" }),
  item("coat", { category: "Outerwear", collection: "Winter" }),
  item("tee"),
];

test("lists collections alphabetically with counts, uncollected last", () => {
  assert.deepEqual(collectionsOf(items), [["Beach", 2], ["Winter", 1], ["", 1]]);
});

test("filters by category, collection and search together", () => {
  const ids = (l: WardrobeItem[]) => l.map((i) => i.id);
  assert.deepEqual(ids(filterItems(items, "", "Beach", "")), ["bikini", "sarong"]);
  assert.deepEqual(ids(filterItems(items, "Swimwear", "Beach", "")), ["bikini"]);
  assert.deepEqual(ids(filterItems(items, "", "", "TEAL")), ["bikini"]);
  assert.deepEqual(ids(filterItems(items, "", "__none", "")), ["tee"]);
  assert.equal(filterItems(items, "", "", "").length, 4);
});

test("adding a collection to a trip skips what is already there", () => {
  assert.deepEqual(missingFromTrip(items, "Beach", new Set(["bikini"])), ["sarong"]);
});

test("rejects blank names, unknown categories and oversized outfits", () => {
  const ok = { name: "Tee", category: "Tops", collection: "", colour: "", style: "", season: "", notes: "" };
  assert.ok(itemSchema.safeParse(ok).success);
  assert.ok(!itemSchema.safeParse({ ...ok, name: "  " }).success);
  assert.ok(!itemSchema.safeParse({ ...ok, category: "Hats" }).success);
  assert.ok(!outfitSchema.safeParse({ name: "x", description: "", favourite: false, itemIds: Array(31).fill("11111111-1111-4111-8111-111111111111") }).success);
});
