import assert from "node:assert/strict";
import test from "node:test";
import { tripSchema } from "../../src/lib/trip-schema.ts";

const trip = {
  id: "9d3b0d1e-8aca-4b13-905b-90dd6a902348",
  name: "Beach week",
  destinations: ["Goa"],
  startDate: "2026-02-10",
  endDate: "2026-02-13",
  travellers: "group",
  theme: "tropical",
  cover: "",
  budget: 1200,
  currency: "INR",
  description: "",
  archived: false,
};

test("trip persistence accepts a valid trip and optional child lists", () => {
  assert.equal(tripSchema.safeParse(trip).success, true);
});

test("trip persistence rejects unsupported themes and reversed dates", () => {
  assert.equal(tripSchema.safeParse({ ...trip, theme: "custom" }).success, false);
  assert.equal(tripSchema.safeParse({ ...trip, startDate: "2026-02-14" }).success, false);
});

test("trip persistence rejects unapproved fields and malformed nested records", () => {
  assert.equal(tripSchema.safeParse({ ...trip, ownerId: "another-user" }).success, false);
  assert.equal(
    tripSchema.safeParse({
      ...trip,
      packing: [{
        id: "3858a897-b8ef-46c9-810c-a341e40f5f2d",
        name: "Passport",
        category: "Documents",
        quantity: 1,
        notes: "",
        important: false,
        packed: false,
        privateDocument: "not allowed",
      }],
    }).success,
    false,
  );
});

test("trip persistence rejects activity times that run backwards", () => {
  assert.equal(
    tripSchema.safeParse({
      ...trip,
      activities: [{
        id: "3858a897-b8ef-46c9-810c-a341e40f5f2d",
        date: "2026-02-11",
        title: "Walk",
        category: "Sightseeing",
        start: "17:00",
        end: "09:00",
        description: "",
        location: "",
        address: "",
        cost: null,
        bookingRef: "",
        notes: "",
        done: false,
      }],
    }).success,
    false,
  );
});
