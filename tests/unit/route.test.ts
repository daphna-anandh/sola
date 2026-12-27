import assert from "node:assert/strict";
import { test } from "node:test";
import { formatKm, formatMinutes, orderDay, thin } from "../../src/lib/route.ts";

test("a day's stops are ordered by start time, untimed last", () => {
  const day = [{ n: "dinner", start: "19:30" }, { n: "free", start: "" }, { n: "breakfast", start: "08:00" }, { n: "free2", start: "" }, { n: "lunch", start: "13:00" }];
  assert.deepEqual(orderDay(day).map((a) => a.n), ["breakfast", "lunch", "dinner", "free", "free2"]);
  assert.deepEqual(orderDay([]), []);
});

test("same start time keeps listed order", () => {
  assert.deepEqual(orderDay([{ n: "a", start: "10:00" }, { n: "b", start: "10:00" }]).map((a) => a.n), ["a", "b"]);
});

test("distances and durations read naturally", () => {
  assert.equal(formatKm(0.42), "420 m");
  assert.equal(formatKm(1.234), "1.2 km");
  assert.equal(formatKm(12.6), "13 km");
  assert.equal(formatMinutes(0.2), "1 min");
  assert.equal(formatMinutes(45), "45 min");
  assert.equal(formatMinutes(60), "1 h");
  assert.equal(formatMinutes(135), "2 h 15 min");
});

test("thinning keeps the ends", () => {
  const pts = Array.from({ length: 1000 }, (_, i) => i);
  const t = thin(pts, 100);
  assert.equal(t.length, 100);
  assert.deepEqual([t[0], t[99]], [0, 999]);
  assert.equal(thin([1, 2, 3], 100).length, 3);
});
