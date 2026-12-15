import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanUrl, filterItems, parseTags, reorder, tagsOf, type BoardItem } from "../../src/lib/inspiration.ts";

const item = (id: string, over: Partial<BoardItem> = {}): BoardItem => ({
  id, kind: "note", category: "Overall", caption: "", note: "n", tags: [], url: "", photoUrl: "", favourite: false, ...over,
});

test("tags are trimmed, lower case, unique and capped", () => {
  assert.deepEqual(parseTags(" Beach, sunset ,BEACH,, "), ["beach", "sunset"]);
  assert.equal(parseTags(Array.from({ length: 15 }, (_, i) => `t${i}`).join(",")).length, 10);
  assert.deepEqual(parseTags(""), []);
});

test("only http and https links are accepted", () => {
  assert.equal(cleanUrl("example.com/x"), "https://example.com/x");
  assert.equal(cleanUrl("http://example.com"), "http://example.com/");
  assert.equal(cleanUrl("javascript:alert(1)"), null);
  assert.equal(cleanUrl("data:text/html,hi"), null);
  assert.equal(cleanUrl("file:///etc/passwd"), null);
  assert.equal(cleanUrl("not a url"), null);
});

test("filters by category, tag and favourites together", () => {
  const items = [
    item("a", { category: "Food and cafes", tags: ["brunch"], favourite: true }),
    item("b", { category: "Food and cafes", tags: ["dinner"] }),
    item("c", { tags: ["brunch"] }),
  ];
  const ids = (l: BoardItem[]) => l.map((i) => i.id);
  assert.deepEqual(ids(filterItems(items, "Food and cafes", "", false)), ["a", "b"]);
  assert.deepEqual(ids(filterItems(items, "", "brunch", false)), ["a", "c"]);
  assert.deepEqual(ids(filterItems(items, "", "", true)), ["a"]);
  assert.deepEqual(tagsOf(items), ["brunch", "dinner"]);
});

test("reorder moves an item onto another's place", () => {
  assert.deepEqual(reorder(["a", "b", "c"], "a", "c"), ["b", "c", "a"]);
  assert.deepEqual(reorder(["a", "b", "c"], "c", "a"), ["c", "a", "b"]);
  const same = ["a", "b"];
  assert.equal(reorder(same, "a", "a"), same);
  assert.equal(reorder(same, "z", "a"), same);
});
