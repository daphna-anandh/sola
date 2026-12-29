import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanCuisines, cleanDiets, fetchOverpass, overpassQuery, parseElements, rankRestaurants } from "../../src/lib/food.ts";

const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
const fake = (...answers: (Response | Error)[]) => {
  const calls: string[] = [];
  const doFetch = (async (url: string | URL | Request) => {
    calls.push(String(url));
    const next = answers.shift();
    if (!next) throw new Error("unexpected extra call");
    if (next instanceof Error) throw next;
    return next;
  }) as typeof fetch;
  return { doFetch, calls };
};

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

test("falls back to the next server when one refuses", async () => {
  const { doFetch, calls } = fake(reply(403), reply(200, { elements: [{ type: "node", id: 1 }] }));
  const out = await fetchOverpass("q", ["https://a.example/i", "https://b.example/i"], doFetch);
  assert.deepEqual(calls, ["https://a.example/i", "https://b.example/i"]);
  assert.equal(out.elements?.length, 1);
  assert.deepEqual(out.failures, ["403"]);
});

test("stops at the first server that works", async () => {
  const { doFetch, calls } = fake(reply(200, { elements: [] }));
  const out = await fetchOverpass("q", ["https://a.example/i", "https://b.example/i"], doFetch);
  assert.deepEqual(out.elements, []); // a genuinely empty area is a valid answer
  assert.equal(calls.length, 1);
});

test("treats a 200 that only carries an error remark as a failure", async () => {
  const { doFetch } = fake(reply(200, { elements: [], remark: "runtime error: Query timed out in \"query\" at line 1" }), reply(200, { elements: [{}] }));
  const out = await fetchOverpass("q", ["https://a.example/i", "https://b.example/i"], doFetch);
  assert.equal(out.elements?.length, 1);
  assert.deepEqual(out.failures, ["server timed out"]);
});

test("reports why every server failed", async () => {
  const timeout = Object.assign(new Error("t"), { name: "TimeoutError" });
  const { doFetch } = fake(reply(429), timeout, new Error("dns"), reply(200, "not an object"));
  const out = await fetchOverpass("q", ["https://a/i", "https://b/i", "https://c/i", "https://d/i"], doFetch);
  assert.equal(out.elements, null);
  assert.deepEqual(out.failures, ["429", "timeout", "network", "bad reply"]);
});
