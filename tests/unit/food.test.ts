import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCuisines, cleanDiets, overpassQuery, parseElements, rankRestaurants, matchStars, starsFromRating } from "../../src/lib/food.ts";

const here = { lat: 19.07, lng: 72.87 };
const node = (id: number, tags: Record<string, string>, over: Record<string, unknown> = {}) =>
  ({ type: "node", id, lat: 19.071, lon: 72.871, tags: { amenity: "restaurant", name: `Place ${id}`, ...tags }, ...over });

test("parses named food places and skips everything else", () => {
  const list = parseElements([
    node(1, { cuisine: "Indian;Punjabi", "addr:street": "MG Road", "addr:housenumber": "4", website: "example.com" }),
    node(2, { name: "" }),
    node(3, { amenity: "bank" }),
    node(4, {}, { lat: undefined, lon: undefined }),
    { type: "way", id: 5, center: { lat: 19.08, lon: 72.88 }, tags: { amenity: "cafe", name: "Corner Cafe" } },
    node(1, {}),
    "junk", null,
  ], here);
  assert.deepEqual(list.map((r) => r.id), ["node/1", "way/5"]);
  assert.deepEqual(list[0].cuisine, ["indian", "punjabi"]);
  assert.equal(list[0].address, "4 MG Road");
  assert.equal(list[0].website, "https://example.com/");
  assert.ok(list[0].distanceM > 0 && list[0].distanceM < 500);
});

test("only keeps real http(s) links", () => {
  const [r] = parseElements([node(1, { website: "javascript:alert(1)" })], here);
  assert.equal(r.website, "");
  const [s] = parseElements([node(2, { "contact:website": "https://shop.example.org/menu" })], here);
  assert.equal(s.website, "https://shop.example.org/menu");
});

test("diet statuses come from tags and are never guessed from names", () => {
  const [veg, vegan, unknown] = parseElements([
    node(1, { "diet:vegetarian": "only", name: "Steak House" }),
    node(2, { "diet:vegan": "yes" }),
    node(3, { name: "Green Vegan Bowl" }),
  ], here);
  assert.equal(veg.diets.vegetarian, "only");
  assert.equal(vegan.diets.vegan, "yes");
  assert.equal(vegan.diets.vegetarian, "yes"); // vegan implies vegetarian
  assert.equal(vegan.diets.pescatarian, "yes");
  assert.equal(unknown.diets.vegan, "unknown");
  assert.equal(unknown.diets.vegetarian, "unknown");
});

test("hides places that say they don't cater, ranks confirmed matches first", () => {
  const list = parseElements([
    node(1, {}, { lat: 19.0701, lon: 72.8701 }), // nearest, nothing listed
    node(2, { "diet:vegetarian": "yes" }, { lat: 19.075, lon: 72.875 }), // farther, confirmed
    node(3, { "diet:vegetarian": "no" }),
    node(4, { "diet:vegetarian": "yes", cuisine: "italian" }, { lat: 19.08, lon: 72.88 }),
  ], here);
  const { results, hidden } = rankRestaurants(list, { diets: ["vegetarian"], cuisines: ["Italian"] });
  assert.equal(hidden, 1);
  assert.deepEqual(results.map((r) => r.id), ["node/4", "node/2", "node/1"]);
  assert.deepEqual(results[0].confirmed, ["vegetarian"]);
  assert.deepEqual(results[0].cuisineMatch, ["Italian"]);
  assert.deepEqual(results[2].unconfirmed, ["vegetarian"]);
});

test("with no preferences, nearest comes first and nothing is hidden", () => {
  const list = parseElements([node(1, {}, { lat: 19.09, lon: 72.89 }), node(2, { "diet:vegan": "no" })], here);
  const { results, hidden } = rankRestaurants(list, { diets: [], cuisines: [] });
  assert.equal(hidden, 0);
  assert.deepEqual(results.map((r) => r.id), ["node/2", "node/1"]);
});

test("cafes match the cafes and bakeries cuisine", () => {
  const list = parseElements([{ type: "node", id: 9, lat: 19.07, lon: 72.87, tags: { amenity: "cafe", name: "Beans" } }], here);
  assert.deepEqual(rankRestaurants(list, { diets: [], cuisines: ["Cafes and bakeries"] }).results[0].cuisineMatch, ["Cafes and bakeries"]);
});

test("cleaners drop unknown values and repeats", () => {
  assert.deepEqual(cleanDiets(["vegan", "nonsense", "vegan", 3]), ["vegan"]);
  assert.deepEqual(cleanDiets("vegan"), []);
  assert.deepEqual(cleanCuisines(["Thai", "Klingon"]), ["Thai"]);
});

test("overpass query is well formed and rejects bad numbers", () => {
  assert.match(overpassQuery(19.07, 72.87, 1500), /around:1500,19\.07000,72\.87000/);
  assert.throws(() => overpassQuery(NaN, 1, 1000));
});

test("Foursquare ratings become stars out of 5", () => {
  assert.equal(starsFromRating(8.6), 4.3);
  assert.equal(starsFromRating(10), 5);
  assert.equal(starsFromRating(0), null);
  assert.equal(starsFromRating(undefined), null);
  assert.equal(starsFromRating("9"), null);
  assert.equal(starsFromRating(11), null);
});

test("a rating only counts for the same place: similar name and within 150 m", () => {
  const me = { name: "Café Luna", lat: 13.75, lng: 100.5 };
  const luna = { name: "Cafe Luna!", latitude: 13.7501, longitude: 100.5001, rating: 9 };
  assert.equal(matchStars(me, [luna]), 4.5);
  assert.equal(matchStars(me, [{ ...luna, latitude: 13.76 }]), null); // about 1 km away
  assert.equal(matchStars(me, [{ ...luna, name: "Burger Hut" }]), null);
  assert.equal(matchStars(me, [{ ...luna, rating: undefined }]), null);
  assert.equal(matchStars(me, [{ name: "Luna Cafe Bangkok", geocodes: { main: { latitude: 13.75, longitude: 100.5 } }, rating: 7 }]), null); // names differ too much
  assert.equal(matchStars(me, [{ name: "Cafe Luna Bangkok", geocodes: { main: { latitude: 13.75, longitude: 100.5 } }, rating: 7 }]), 3.5);
  assert.equal(matchStars(me, "nonsense"), null);
});

test("kid friendly and outdoor seating come from listed tags and rank first", () => {
  const list = parseElements([
    node(1, {}),
    node(2, { highchair: "yes", outdoor_seating: "garden", smoking: "no" }),
  ], here);
  const out = rankRestaurants(list, { diets: [], cuisines: [], features: ["kids", "outdoor"] }).results;
  assert.equal(out[0].id, "node/2");
  assert.deepEqual(out[0].has, ["kids", "outdoor"]);
  assert.deepEqual(out[0].extras, ["No smoking"]);
  assert.deepEqual(out[1].missing, ["kids", "outdoor"]);
});

test("pubs and bars only appear when asked for", () => {
  const list = parseElements([node(1, { amenity: "pub" })], here);
  assert.equal(rankRestaurants(list, { diets: [], cuisines: [] }).results.length, 0);
  assert.equal(rankRestaurants(list, { diets: [], cuisines: [], features: ["bars"] }).results.length, 1);
  assert.match(overpassQuery(19, 72, 1000, true), /\|bar\|pub/);
  assert.doesNotMatch(overpassQuery(19, 72, 1000), /pub/);
});
