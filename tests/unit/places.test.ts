import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanWebsite, distanceKm, parseLink, placeSchema } from "../../src/lib/places.ts";

const trip = "11111111-1111-4111-8111-111111111111";
const base = { tripId: trip, name: "Cafe", category: "Cafes", address: "", lat: null, lng: null, website: "", notes: "", price: "", openingHours: "", rating: null, review: "", visited: false } as const;

test("website links keep only http(s)", () => {
  assert.equal(cleanWebsite("example.com/cafe"), "https://example.com/cafe");
  assert.equal(cleanWebsite("javascript:alert(1)"), null);
  assert.equal(cleanWebsite("  "), "");
  assert.equal(cleanWebsite("http://a.org"), "http://a.org/");
  assert.equal(cleanWebsite("nowhere land"), null);
  assert.equal(cleanWebsite("cafe"), null);
});

test("Google Maps links give a name and coordinates", () => {
  const r = parseLink("https://www.google.com/maps/place/Cafe+Mondegar/@18.9217,72.8317,17z/data=!3m1");
  assert.deepEqual([r?.name, r?.lat, r?.lng], ["Cafe Mondegar", 18.9217, 72.8317]);
  const q = parseLink("https://www.google.com/maps?q=Tuk+Tuk+Beach");
  assert.equal(q?.name, "Tuk Tuk Beach");
  assert.equal(q?.lat, null);
});

test("other links are kept as the website only", () => {
  const r = parseLink("https://example.com/best-cafe");
  assert.deepEqual([r?.name, r?.lat, r?.website], ["", null, "https://example.com/best-cafe"]);
  assert.equal(parseLink("not a link at all %%"), null);
  assert.equal(parseLink("ftp://x.org/file"), null);
  assert.equal(parseLink("Cafe Mondegar Mumbai"), null);
});

test("place validation", () => {
  assert.ok(placeSchema.safeParse(base).success);
  assert.ok(placeSchema.safeParse({ ...base, lat: 10, lng: 20 }).success);
  assert.ok(!placeSchema.safeParse({ ...base, lat: 10 }).success);
  assert.ok(!placeSchema.safeParse({ ...base, lat: 100, lng: 0 }).success);
  assert.ok(!placeSchema.safeParse({ ...base, name: "  " }).success);
  assert.ok(!placeSchema.safeParse({ ...base, rating: 6 }).success);
  assert.ok(!placeSchema.safeParse({ ...base, category: "Spa" }).success);
});

test("distance is straight-line km", () => {
  const d = distanceKm({ lat: 18.9217, lng: 72.8317 }, { lat: 19.076, lng: 72.8777 });
  assert.ok(d > 17 && d < 20, String(d));
  assert.equal(distanceKm({ lat: 1, lng: 1 }, { lat: 1, lng: 1 }), 0);
});
