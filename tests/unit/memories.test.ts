import assert from "node:assert/strict";
import { test } from "node:test";
import { entrySchema, memorySchema } from "../../src/lib/journal.ts";
import { groupByDate, parseTags, photoUpdateSchema } from "../../src/lib/photos.ts";
import { buildTimeline, dayHasContent, type TimelineInput } from "../../src/lib/timeline.ts";

const trip = "11111111-1111-4111-8111-111111111111";
const entry = { tripId: trip, date: "2027-01-05", title: "", body: "", mood: "", favouriteMoment: "", location: "", bestPart: "", surprise: "", discovery: "", doAgain: "", remember: "", status: "published" } as const;

test("a published entry needs some content, a draft does not", () => {
  assert.ok(!entrySchema.safeParse(entry).success);
  assert.ok(entrySchema.safeParse({ ...entry, status: "draft" }).success);
  assert.ok(entrySchema.safeParse({ ...entry, title: "Beach day" }).success);
  assert.ok(entrySchema.safeParse({ ...entry, bestPart: "Sunset" }).success);
  assert.ok(!entrySchema.safeParse({ ...entry, title: "x", mood: "Furious" }).success);
  assert.ok(!entrySchema.safeParse({ ...entry, title: "x", date: "05/01/2027" }).success);
});

test("memories need a title and an optional date", () => {
  assert.ok(memorySchema.safeParse({ tripId: trip, date: "", title: "Sunrise", note: "" }).success);
  assert.ok(!memorySchema.safeParse({ tripId: trip, date: "", title: " ", note: "" }).success);
});

test("tags are tidied", () => {
  assert.deepEqual(parseTags("Sun, sea ,SUN, #  Beach  day"), ["sun", "sea", "beach day"]);
  assert.equal(parseTags(Array.from({ length: 20 }, (_, i) => `t${i}`).join(",")).length, 10);
  assert.deepEqual(parseTags(" , ,"), []);
});

test("photo edits are validated", () => {
  const ok = { id: trip, takenOn: "", caption: "", tags: [], favourite: false, placeId: "", entryId: "", activityId: "", albumId: "" };
  assert.ok(photoUpdateSchema.safeParse(ok).success);
  assert.ok(!photoUpdateSchema.safeParse({ ...ok, takenOn: "yesterday" }).success);
  assert.ok(!photoUpdateSchema.safeParse({ ...ok, albumId: "nope" }).success);
});

test("photos group by the day taken, else the day added", () => {
  const g = groupByDate([{ takenOn: "2027-01-06", addedOn: "2027-02-01" }, { takenOn: "", addedOn: "2027-01-05" }, { takenOn: "2027-01-06", addedOn: "2027-02-02" }]);
  assert.deepEqual(g.map((x) => [x.date, x.photos.length]), [["2027-01-05", 1], ["2027-01-06", 2]]);
});

const input = (): TimelineInput => ({
  tripStart: "2027-01-05", tripEnd: "2027-01-07",
  activities: [
    { id: "a1", date: "2027-01-05", title: "Dinner", start: "19:00", done: true, location: "" },
    { id: "a2", date: "2027-01-05", title: "Beach", start: "09:00", done: true, location: "" },
    { id: "a3", date: "2027-01-06", title: "Spa", start: "", done: false, location: "" },
  ],
  places: [{ id: "p1", name: "Cafe", planDate: "2027-01-05", visited: true, category: "Cafes" }, { id: "p2", name: "Fort", planDate: "", visited: true, category: "Attractions" }, { id: "p3", name: "Not yet", planDate: "2027-01-06", visited: false, category: "Cafes" }],
  entries: [{ id: "e1", date: "2027-01-05", title: "Day 1", body: "", mood: "Happy", favouriteMoment: "", status: "published" }],
  photos: [{ id: "f1", takenOn: "2027-01-08", addedOn: "2027-01-20", caption: "", url: "", favourite: false }, { id: "f2", takenOn: "", addedOn: "2027-01-05", caption: "", url: "", favourite: true }],
  memories: [{ id: "m1", date: "", title: "Sunrise", note: "" }],
  expenses: [{ id: "x1", spentOn: "2027-01-05", title: "Lunch", kind: "actual", convertedAmount: 250 }, { id: "x2", spentOn: "2027-01-05", title: "Hotel", kind: "estimate", convertedAmount: 600 }],
});

test("timeline: every trip day appears, only done activities by default, ordered by time", () => {
  const t = buildTimeline(input(), { includePlanned: false, includeExpenses: false });
  assert.deepEqual(t.days.map((d) => d.date), ["2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08"]);
  assert.deepEqual(t.days[0].activities.map((a) => a.id), ["a2", "a1"]);
  assert.equal(t.days[1].activities.length, 0);
  assert.equal(t.days[0].expenses.length, 0);
  assert.equal(dayHasContent(t.days[2]), false);
});

test("timeline: photos outside the trip dates get their own day; undated things stay undated", () => {
  const t = buildTimeline(input(), { includePlanned: false, includeExpenses: false });
  assert.equal(t.days[3].photos[0].id, "f1");
  assert.equal(t.days[0].photos[0].id, "f2");
  assert.deepEqual(t.undated.places.map((p) => p.id), ["p2"]);
  assert.deepEqual(t.undated.memories.map((m) => m.id), ["m1"]);
  assert.deepEqual(t.days[1].places, []); // not visited, so not a place "visited"
});

test("timeline options: planned activities and actual spending are opt-in", () => {
  const t = buildTimeline(input(), { includePlanned: true, includeExpenses: true });
  assert.equal(t.days[1].activities.length, 1);
  assert.deepEqual(t.days[0].expenses.map((x) => x.id), ["x1"]); // planned estimates are never "spent"
});
