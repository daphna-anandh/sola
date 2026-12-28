import assert from "node:assert/strict";
import { test } from "node:test";
import { byDay, entrySchema, hasWriting, type Entry } from "../../src/lib/journal.ts";

const base = {
  tripId: "11111111-1111-4111-8111-111111111111", date: "2026-01-02", title: "", body: "", mood: "",
  favouriteMoment: "", location: "", bestPart: "", surprise: "", discovery: "", doAgain: "", remember: "", draft: false,
} as const;

test("a mood alone isn't an entry, a prompt answer is", () => {
  assert.equal(hasWriting({ ...base, body: "  " }), false);
  assert.equal(hasWriting({ ...base, surprise: "A dolphin" }), true);
});

test("entries need a real date and a known mood", () => {
  assert.equal(entrySchema.safeParse(base).success, true);
  assert.equal(entrySchema.safeParse({ ...base, date: "2026-02-30" }).success, false);
  assert.equal(entrySchema.safeParse({ ...base, mood: "Furious" }).success, false);
});

test("days are listed in order", () => {
  const e = (id: string, date: string) => ({ id, date }) as Entry;
  const days = byDay([e("b", "2026-01-03"), e("a", "2026-01-02"), e("c", "2026-01-03")]);
  assert.deepEqual(days.map(([d, l]) => [d, l.map((x) => x.id)]), [["2026-01-02", ["a"]], ["2026-01-03", ["b", "c"]]]);
});
