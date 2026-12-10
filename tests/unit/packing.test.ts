import assert from "node:assert/strict";
import { test } from "node:test";
import { addMissing, hasItem, percentPacked, suggestions } from "../../src/lib/packing.ts";
import type { PackingItem } from "../../src/types/packing.ts";

const item = (id: string, name: string, packed = false) => ({ id, name, packed }) as PackingItem;

test("percentage handles an empty list and rounds down", () => {
  assert.equal(percentPacked([]), 0);
  assert.equal(percentPacked([item("1", "a", true), item("2", "b"), item("3", "c")]), 33);
});

test("duplicates ignore case and spaces", () => {
  assert.equal(hasItem([item("1", "Sunscreen")], " sunscreen "), true);
  assert.equal(hasItem([item("1", "Sunscreen")], "Sunscreen", "1"), false);
});

test("clothing follows trip length, capped at a week", () => {
  assert.equal(suggestions(3)[0].quantity, 3);
  assert.equal(suggestions(20)[0].quantity, 7);
});

test("adding suggestions twice adds nothing new", () => {
  let n = 0;
  const once = addMissing([], suggestions(4), () => String(n++));
  assert.equal(addMissing(once, suggestions(4), () => String(n++)).length, once.length);
});
