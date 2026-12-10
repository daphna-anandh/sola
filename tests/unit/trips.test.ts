import assert from "node:assert/strict";
import { test } from "node:test";
import { countdown, duration, overlapping, status, validate } from "../../src/lib/trips.ts";
import type { Trip } from "../../src/types/trip.ts";

const trip: Trip = {
  id: "a", archived: false, name: "Bali", destinations: ["Bali"], startDate: "2027-03-10", endDate: "2027-03-14",
  travellers: "solo", theme: "tropical", cover: "", budget: null, currency: "INR", description: "",
};

test("duration counts both ends, across a leap day", () => {
  assert.equal(duration("2028-02-28", "2028-03-01"), 3);
});

test("status follows the dates", () => {
  assert.equal(status(trip, "2027-01-01"), "Planning");
  assert.equal(status(trip, "2027-03-01"), "Upcoming");
  assert.equal(status(trip, "2027-03-14"), "Ongoing");
  assert.equal(status(trip, "2027-03-15"), "Completed");
  assert.equal(status({ ...trip, archived: true }, "2027-03-01"), "Archived");
});

test("countdown", () => {
  assert.equal(countdown(trip, "2027-03-09"), "1 day to go");
  assert.equal(countdown(trip, "2027-03-11"), "Day 2 of 5");
});

test("overlap includes a shared day and skips archived trips", () => {
  const other = { ...trip, id: "b", startDate: "2027-03-14", endDate: "2027-03-20" };
  assert.equal(overlapping(trip, [trip, other]).length, 1);
  assert.equal(overlapping(trip, [{ ...other, archived: true }]).length, 0);
});

test("validation rejects a backwards trip", () => {
  assert.equal(validate({ ...trip, endDate: "2027-03-01" }).length, 1);
  assert.equal(validate(trip).length, 0);
});
