import assert from "node:assert/strict";
import test from "node:test";
import { packingAIRequestSchema, packingAIResponseSchema } from "../../src/lib/ai/packing.ts";

test("AI request accepts only limited trip context", () => {
  const parsed = packingAIRequestSchema.safeParse({
    tripId: "9d3b0d1e-8aca-4b13-905b-90dd6a902348",
    durationDays: 4,
    activityCategories: ["Beach activities", "Restaurants"],
    preferences: ["pack_light", "rain_ready"],
  });

  assert.equal(parsed.success, true);
});

test("AI request rejects unapproved personal trip fields", () => {
  const parsed = packingAIRequestSchema.safeParse({
    tripId: "9d3b0d1e-8aca-4b13-905b-90dd6a902348",
    durationDays: 4,
    activityCategories: ["Beach activities"],
    preferences: [],
    address: "private address",
  });

  assert.equal(parsed.success, false);
});

test("AI response validation rejects unsupported categories and quantities", () => {
  const parsed = packingAIResponseSchema.safeParse({
    suggestions: [{
      name: "Rain jacket",
      category: "Invalid category",
      quantity: 0,
      notes: "",
      important: false,
      reason: "Rain is in the forecast.",
    }],
  });

  assert.equal(parsed.success, false);
});

test("AI response validation accepts an editable packing suggestion", () => {
  const parsed = packingAIResponseSchema.safeParse({
    suggestions: [{
      name: "Quick-dry towel",
      category: "Accessories",
      quantity: 1,
      notes: "",
      important: false,
      reason: "Useful for beach activities.",
    }],
  });

  assert.equal(parsed.success, true);
});
