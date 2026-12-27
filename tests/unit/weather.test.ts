import assert from "node:assert/strict";
import { test } from "node:test";
import { coverage, describeCode, type Day } from "../../src/lib/weather.ts";

const day = (date: string): Day => ({ date, code: 0, max: 30, min: 24, rain: 10 });
const forecast = ["2027-01-03", "2027-01-04", "2027-01-05", "2027-01-06"].map(day);

test("weather codes map to icons", () => {
  assert.equal(describeCode(0).icon, "☀️");
  assert.equal(describeCode(63).label, "Rain");
  assert.equal(describeCode(95).label, "Thunderstorm");
});

test("trip inside the forecast is fully covered", () => {
  const c = coverage("2027-01-04", "2027-01-05", forecast);
  assert.equal(c.covered.length, 2);
  assert.deepEqual([c.passed, c.later], [0, 0]);
});

test("days past the forecast are reported, never invented", () => {
  const c = coverage("2027-01-05", "2027-01-09", forecast);
  assert.deepEqual(c.covered.map((d) => d.date), ["2027-01-05", "2027-01-06"]);
  assert.deepEqual([c.passed, c.later], [0, 3]);
  assert.equal(c.lastDate, "2027-01-06");
});

test("days before the forecast count as already passed", () => {
  const c = coverage("2027-01-01", "2027-01-04", forecast);
  assert.deepEqual([c.passed, c.later, c.covered.length], [2, 0, 2]);
});

test("a trip far in the future has no covered days", () => {
  const c = coverage("2027-06-01", "2027-06-05", forecast);
  assert.deepEqual([c.covered.length, c.passed, c.later], [0, 0, 5]);
});

test("no forecast at all", () => {
  const c = coverage("2027-01-04", "2027-01-05", []);
  assert.deepEqual([c.covered.length, c.later], [0, 2]);
});
