import assert from "node:assert/strict";
import { test } from "node:test";
import { byTime, calendarWeeks, drop, move, outOfRange, tripDays, validateActivity } from "../../src/lib/itinerary.ts";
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

const ids = (list: Activity[]) => list.map((a) => `${a.id}@${a.date}`);

test("drag reorders within a day, both directions", () => {
  const all = [act("a", "d1"), act("b", "d1"), act("c", "d1")];
  assert.deepEqual(ids(drop(all, "a", "c")), ["b@d1", "c@d1", "a@d1"]);
  assert.deepEqual(ids(drop(all, "c", "a")), ["c@d1", "a@d1", "b@d1"]);
  assert.equal(drop(all, "a", "a"), all);
});

test("drag moves to another day, before the target or at the end", () => {
  const all = [act("a", "d1"), act("b", "d2"), act("c", "d2")];
  assert.deepEqual(ids(drop(all, "a", "c")), ["b@d2", "a@d2", "c@d2"]);
  assert.deepEqual(ids(drop(all, "a", "day:d3")), ["b@d2", "c@d2", "a@d3"]);
  assert.equal(drop(all, "a", "day:d1"), all);
});

test("timeline puts untimed activities last", () => {
  const timed = (id: string, start: string) => ({ id, start }) as Activity;
  assert.deepEqual(byTime([timed("x", ""), timed("b", "14:00"), timed("a", "09:00")]).map((a) => a.id), ["a", "b", "x"]);
});

test("calendar covers whole weeks starting Monday", () => {
  const weeks = calendarWeeks("2027-01-06", "2027-01-12"); // Wednesday to Tuesday
  assert.equal(weeks.length, 2);
  assert.equal(weeks[0][0], "2027-01-04");
  assert.equal(weeks[1][6], "2027-01-17");
});
