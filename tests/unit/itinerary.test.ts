import assert from "node:assert/strict";
import { test } from "node:test";
import { move, outOfRange, tripDays, validateActivity } from "../../src/lib/itinerary.ts";
import type { Activity } from "../../src/types/activity.ts";

const act = (id: string, date: string) => ({ id, date }) as Activity;

test("one entry per day, across a month end", () => {
  assert.deepEqual(tripDays("2027-01-30", "2027-02-01"), ["2027-01-30", "2027-01-31", "2027-02-01"]);
});

test("flags activities outside the trip", () => {
  const all = [act("a", "2027-01-01"), act("b", "2027-01-05")];
  assert.deepEqual(outOfRange(all, "2027-01-04", "2027-01-06").map((a) => a.id), ["a"]);
});

test("reorders within a day only", () => {
  const all = [act("a", "d1"), act("x", "d2"), act("b", "d1")];
  assert.deepEqual(move(all, "b", -1).map((a) => a.id), ["b", "x", "a"]);
  assert.equal(move(all, "a", -1), all);
  assert.equal(move(all, "x", 1), all);
});

test("rejects an end time before the start", () => {
  assert.equal(validateActivity({ title: "Swim", start: "10:00", end: "09:00", cost: null }).length, 1);
});
