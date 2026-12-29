// Food preferences and restaurant ranking. No imports, so it can be unit-tested on its own.

export const diets = ["vegetarian", "vegan", "pescatarian", "halal", "kosher", "gluten-free"] as const;
export type Diet = (typeof diets)[number];
export const dietLabels: Record<Diet, string> = {
  vegetarian: "Vegetarian", vegan: "Vegan", pescatarian: "Pescatarian", halal: "Halal", kosher: "Kosher", "gluten-free": "Gluten-free",
};

export const cuisines = [
  "Indian", "Italian", "Japanese", "Thai", "Chinese", "Mexican", "Mediterranean", "Seafood", "Street food", "Cafes and bakeries",
] as const;
export type Cuisine = (typeof cuisines)[number];

/** Words that appear in OpenStreetMap's `cuisine` tag for each cuisine we offer. */
const cuisineWords: Record<Cuisine, string[]> = {
  Indian: ["indian", "punjabi", "south_indian", "north_indian", "gujarati", "goan", "bengali", "kerala", "biryani"],
  Italian: ["italian", "pizza", "pasta"],
  Japanese: ["japanese", "sushi", "ramen"],
  Thai: ["thai"],
  Chinese: ["chinese", "dim_sum", "sichuan", "cantonese"],
  Mexican: ["mexican", "tacos"],
  Mediterranean: ["mediterranean", "greek", "turkish", "lebanese", "middle_eastern"],
  Seafood: ["seafood", "fish"],
  "Street food": ["street_food", "snack"],
  "Cafes and bakeries": ["coffee_shop", "bakery", "cake", "dessert", "ice_cream"],
};

/** The OpenStreetMap tag that says whether a place caters for each diet. */
const osmDietKey: Record<Diet, string> = {
  vegetarian: "diet:vegetarian", vegan: "diet:vegan", pescatarian: "diet:pescetarian",
  halal: "diet:halal", kosher: "diet:kosher", "gluten-free": "diet:gluten_free",
};

/** Keeps only known values, in a fixed order and without repeats. Safe for anything read from the database. */
function cleanList<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(value)) return [];
  return allowed.filter((a) => value.includes(a));
}
export const cleanDiets = (value: unknown) => cleanList(value, diets);
export const cleanCuisines = (value: unknown) => cleanList(value, cuisines);

export type DietStatus = "yes" | "only" | "no" | "unknown";
export type Kind = "restaurant" | "cafe" | "fast_food" | "food_court";
const kinds: readonly string[] = ["restaurant", "cafe", "fast_food", "food_court"];

export type Restaurant = {
  id: string; // e.g. "node/123"
  name: string;
  kind: Kind;
  lat: number;
  lng: number;
  cuisine: string[]; // raw OpenStreetMap values, lowercase
  address: string;
  website: string;
  openingHours: string; // as written on OpenStreetMap; not interpreted
  diets: Record<Diet, DietStatus>;
  distanceM: number;
};
export type Ranked = Restaurant & { confirmed: Diet[]; unconfirmed: Diet[]; cuisineMatch: Cuisine[] };

function tagStatus(value: string | undefined): DietStatus {
  const v = value?.trim().toLowerCase();
  return v === "yes" || v === "only" || v === "no" ? v : "unknown";
}

function dietStatuses(tags: Record<string, string>, cuisine: string[]): Record<Diet, DietStatus> {
  const raw = (d: Diet) => tagStatus(tags[osmDietKey[d]]);
  const positive = (s: DietStatus) => s === "yes" || s === "only";
  const vegan: DietStatus = cuisine.includes("vegan") ? "only" : raw("vegan");
  let vegetarian: DietStatus = cuisine.includes("vegan") || cuisine.includes("vegetarian") ? "only" : raw("vegetarian");
  // A vegan menu is vegetarian too, unless the place says otherwise.
  if (vegetarian === "unknown" && positive(vegan)) vegetarian = "yes";
  let pescatarian = raw("pescatarian");
  if (pescatarian === "unknown" && positive(vegetarian)) pescatarian = "yes";
  return { vegetarian, vegan, pescatarian, halal: raw("halal"), kosher: raw("kosher"), "gluten-free": raw("gluten-free") };
}

/** Only http(s) links with a real host are kept. */
function safeUrl(text: string): string {
  if (!text) return "";
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
    const ok = (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
    return ok && url.toString().length <= 500 ? url.toString() : "";
  } catch {
    return "";
  }
}

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${Math.round(meters / 10) * 10} m` : `${(meters / 1000).toFixed(1)} km`;
}

export function prettyCuisine(value: string): string {
  const text = value.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const directionsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;

/** The Overpass query for named food places around a point. Numbers are formatted here, never pasted in raw. */
export function overpassQuery(lat: number, lng: number, radiusM: number): string {
  if (![lat, lng, radiusM].every(Number.isFinite)) throw new Error("Bad search area.");
  return `[out:json][timeout:10];nwr["amenity"~"^(restaurant|cafe|fast_food|food_court)$"]["name"](around:${Math.round(radiusM)},${lat.toFixed(5)},${lng.toFixed(5)});out center tags 250;`;
}

/** Public Overpass servers, tried in order. Any one of them can be busy, slow, or refuse a cloud host. */
export const overpassMirrors = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
] as const;

/**
 * Runs a query against each server in turn until one gives a usable answer.
 * `failures` lists why each earlier attempt failed (an HTTP status, "timeout", "network", ...), so a failure can be diagnosed.
 */
export async function fetchOverpass(
  query: string,
  bases: readonly string[],
  doFetch: typeof fetch = fetch,
  timeoutMs = 6000,
): Promise<{ elements: unknown[] | null; failures: string[] }> {
  const failures: string[] = [];
  for (const base of bases) {
    try {
      const res = await doFetch(base, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)" },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (!res.ok) { failures.push(String(res.status)); continue; }
      const body = (await res.json()) as { elements?: unknown; remark?: unknown } | null;
      if (!body || !Array.isArray(body.elements)) { failures.push("bad reply"); continue; }
      // An overloaded server can answer 200 with nothing but an error remark.
      if (body.elements.length === 0 && typeof body.remark === "string" && /runtime error|timed out/i.test(body.remark)) {
        failures.push("server timed out");
        continue;
      }
      return { elements: body.elements, failures };
    } catch (e) {
      failures.push(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "network");
    }
  }
  return { elements: null, failures };
}

/** Turns Overpass `elements` into restaurants. Skips anything unnamed, unplaced or malformed. */
export function parseElements(elements: unknown, origin: { lat: number; lng: number }): Restaurant[] {
  if (!Array.isArray(elements)) return [];
  const seen = new Set<string>();
  const out: Restaurant[] = [];
  for (const el of elements) {
    if (!el || typeof el !== "object") continue;
    const e = el as { type?: unknown; id?: unknown; lat?: unknown; lon?: unknown; center?: { lat?: unknown; lon?: unknown }; tags?: unknown };
    if ((e.type !== "node" && e.type !== "way" && e.type !== "relation") || typeof e.id !== "number") continue;
    const lat = typeof e.lat === "number" ? e.lat : typeof e.center?.lat === "number" ? e.center.lat : NaN;
    const lng = typeof e.lon === "number" ? e.lon : typeof e.center?.lon === "number" ? e.center.lon : NaN;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;

    const tags: Record<string, string> = {};
    if (e.tags && typeof e.tags === "object") {
      for (const [k, v] of Object.entries(e.tags)) if (typeof v === "string") tags[k] = v.trim();
    }
    const name = (tags.name ?? "").slice(0, 120);
    if (!name || !kinds.includes(tags.amenity ?? "")) continue;
    const id = `${e.type}/${e.id}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const cuisine = (tags.cuisine ?? "").toLowerCase().split(";").map((s) => s.trim()).filter(Boolean).slice(0, 6);
    const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
    out.push({
      id, name, kind: tags.amenity as Kind, lat, lng, cuisine,
      address: [street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", ").slice(0, 300),
      website: safeUrl(tags.website || tags["contact:website"] || ""),
      openingHours: (tags.opening_hours ?? "").slice(0, 300),
      diets: dietStatuses(tags, cuisine),
      distanceM: Math.round(distanceMeters(origin, { lat, lng })),
    });
  }
  return out;
}

function matchesCuisine(r: Restaurant, c: Cuisine): boolean {
  if (c === "Cafes and bakeries" && r.kind === "cafe") return true;
  return r.cuisine.some((item) => cuisineWords[c].some((word) => item.includes(word)));
}

/**
 * Hides places that say they do NOT cater for a chosen diet, then ranks the rest:
 * confirmed diet matches first, then cuisine matches, then nearest. It never guesses a diet from a name.
 * This is a fit ranking, not a quality ranking: OpenStreetMap has no reviews.
 */
export function rankRestaurants(
  list: Restaurant[],
  prefs: { diets: readonly Diet[]; cuisines: readonly Cuisine[] },
): { results: Ranked[]; hidden: number } {
  let hidden = 0;
  const scored: { item: Ranked; score: number }[] = [];
  for (const r of list) {
    if (prefs.diets.some((d) => r.diets[d] === "no")) { hidden++; continue; }
    const confirmed = prefs.diets.filter((d) => r.diets[d] === "yes" || r.diets[d] === "only");
    const unconfirmed = prefs.diets.filter((d) => !confirmed.includes(d));
    const cuisineMatch = prefs.cuisines.filter((c) => matchesCuisine(r, c));
    const score = confirmed.length * 3 + (prefs.diets.length > 0 && unconfirmed.length === 0 ? 2 : 0) + (cuisineMatch.length > 0 ? 2 : 0);
    scored.push({ item: { ...r, confirmed, unconfirmed, cuisineMatch }, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.distanceM - b.item.distanceM);
  return { results: scored.map((s) => s.item), hidden };
}
