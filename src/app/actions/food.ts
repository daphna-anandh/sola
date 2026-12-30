"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  cleanCuisines, cleanDiets, cleanFeatures, cuisines, diets, features, matchStars, overpassQuery, parseElements, rankRestaurants,
  type Cuisine, type Diet, type Feature, type Ranked,
} from "@/lib/food";

async function context() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return typeof userId === "string" ? { supabase, userId } : null;
}

/** The person's saved food preferences, so the Eat page can start from them. */
export async function getFoodPreferences(): Promise<{ diets: Diet[]; cuisines: Cuisine[]; features: Feature[]; notes: string; error?: string }> {
  const ctx = await context();
  if (!ctx) return { diets: [], cuisines: [], features: [], notes: "", error: "Please log in again." };
  const { data, error } = await ctx.supabase.from("profiles").select("dietary_preferences").eq("id", ctx.userId).maybeSingle();
  if (error) return { diets: [], cuisines: [], features: [], notes: "", error: "Your saved food preferences couldn't be loaded. You can still pick them here." };
  const prefs = data?.dietary_preferences as { diets?: unknown; cuisines?: unknown; features?: unknown; notes?: unknown } | null | undefined;
  return {
    diets: cleanDiets(prefs?.diets),
    cuisines: cleanCuisines(prefs?.cuisines),
    features: cleanFeatures(prefs?.features),
    notes: typeof prefs?.notes === "string" ? prefs.notes : "",
  };
}

const searchSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusM: z.number().int().min(500).max(5000),
  diets: z.array(z.enum(diets)).max(diets.length),
  cuisines: z.array(z.enum(cuisines)).max(cuisines.length),
  features: z.array(z.enum(features)).max(features.length),
});

export type FoodSearch = {
  results: Ranked[];
  hidden: number; // places left out because they say they don't cater for a chosen diet
  found: number; // named food places OpenStreetMap lists in the area
  error?: string;
};

/**
 * Food places near a point, from OpenStreetMap (Overpass API: free, no key). Ranks by how well each place fits the
 * chosen diets and cuisines, then distance. OpenStreetMap has no reviews, so nothing here is a quality score.
 */
export async function findRestaurants(input: unknown): Promise<FoodSearch> {
  const out = await searchRestaurants(input);
  if (out.results.length > 0) await addStars(out.results);
  return out;
}

async function searchRestaurants(input: unknown): Promise<FoodSearch> {
  const none = { results: [], hidden: 0, found: 0 };
  const ctx = await context();
  if (!ctx) return { ...none, error: "Please log in again." };
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return { ...none, error: "Choose a place to search around first." };
  const { lat, lng, radiusM } = parsed.data;

  const unavailable = "The map service didn't answer. Please try again in a moment.";

  // SOLA's own saved copy first: a fresh earlier search of this area needs no outside call.
  let saved: unknown[] = [];
  try {
    const { data } = await ctx.supabase.rpc("food_cached", { p_lat: lat, p_lng: lng, p_radius: radiusM });
    const c = z.object({ covered: z.boolean(), elements: z.array(z.unknown()) }).safeParse(data);
    if (c.success) {
      saved = c.data.elements;
      // An area that is "loaded" but has nothing in it is checked live once, in case the load missed it.
      if (c.data.covered && saved.length > 0) return rank(saved, parsed.data, { lat, lng });
    }
  } catch { /* the saved copy is a bonus, never required */ }
  // The main public Overpass server is often overloaded, so try a second one before giving up.
  const bases = process.env.OVERPASS_API_BASE
    ? [process.env.OVERPASS_API_BASE]
    : [
        "https://overpass-api.de/api/interpreter",
        "https://overpass.private.coffee/api/interpreter",
        "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
      ];
  let busy = false;
  let json: unknown = null;
  for (const base of bases) {
    try {
      const res = await fetch(base, {
        method: "POST",
        body: new URLSearchParams({ data: overpassQuery(lat, lng, radiusM, true) }),
        headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)", Accept: "application/json" },
        signal: AbortSignal.timeout(8000), cache: "no-store",
      });
      if (res.status === 429 || res.status === 503 || res.status === 504) { busy = true; continue; }
      if (!res.ok) continue;
      json = await res.json();
      break;
    } catch {
      continue;
    }
  }
  let elements: unknown[] | null = null;
  let complete = false;
  if (json !== null) {
    const body = z.object({ elements: z.array(z.unknown()) }).safeParse(json);
    if (body.success) { elements = body.data.elements; complete = true; }
  }
  // Last resort: the OpenStreetMap search service (a different server from Overpass, same data).
  if (elements === null && !process.env.OVERPASS_API_BASE) elements = await searchViaNominatim(lat, lng, radiusM, parsed.data.features.includes("bars"));
  if (elements === null && saved.length > 0) {
    // Nothing answered live, but we've seen places here before: show those rather than nothing.
    const out = rank(saved, parsed.data, { lat, lng });
    return { ...out, error: out.results.length ? "Showing saved results from earlier. The map services didn't answer just now." : out.error };
  }
  if (elements === null) {
    return { ...none, error: busy ? "The map service is busy right now. Wait a few seconds and try again." : unavailable };
  }
  try {
    try {
      await ctx.supabase.rpc("food_store", { p_lat: lat, p_lng: lng, p_radius: radiusM, p_elements: elements, p_covers: complete });
    } catch { /* saving is a bonus; the search itself worked */ }
    return rank(elements, parsed.data, { lat, lng });
  } catch {
    return { ...none, error: unavailable };
  }
}

function rank(elements: unknown[], input: z.infer<typeof searchSchema>, origin: { lat: number; lng: number }): FoodSearch {
  const all = parseElements(elements, origin);
  const { results, hidden } = rankRestaurants(all, { diets: input.diets, cuisines: input.cuisines, features: input.features });
  return { results: results.slice(0, 60), hidden, found: all.length };
}

const nominatimItem = z.object({
  osm_type: z.string(), osm_id: z.number(), lat: z.string(), lon: z.string(), category: z.string().optional(), type: z.string().optional(),
  name: z.string().optional(), extratags: z.record(z.string(), z.unknown()).nullish(),
  address: z.record(z.string(), z.unknown()).optional(),
});

/** Food places from Nominatim, shaped like Overpass elements so the same parser reads both. Null if it fails. */
async function searchViaNominatim(lat: number, lng: number, radiusM: number, bars: boolean): Promise<unknown[] | null> {
  const base = process.env.GEOCODE_API_BASE ?? "https://nominatim.openstreetmap.org";
  const dLat = radiusM / 111320;
  const dLng = radiusM / (111320 * Math.max(0.1, Math.cos((lat * Math.PI) / 180)));
  const box = [lng - dLng, lat + dLat, lng + dLng, lat - dLat].map((n) => n.toFixed(5)).join(",");
  const out: unknown[] = [];
  let worked = false;
  for (const term of ["restaurant", "cafe", "fast food", ...(bars ? ["bar", "pub"] : [])]) {
    try {
      const res = await fetch(
        `${base}/search?format=jsonv2&limit=40&bounded=1&extratags=1&addressdetails=1&viewbox=${box}&q=${encodeURIComponent(term)}`,
        { headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)", "Accept-Language": "en" }, signal: AbortSignal.timeout(8000), cache: "no-store" },
      );
      if (!res.ok) continue;
      const list = z.array(z.unknown()).safeParse(await res.json());
      if (!list.success) continue;
      worked = true;
      for (const raw of list.data) {
        const r = nominatimItem.safeParse(raw);
        if (!r.success || r.data.category !== "amenity" || !r.data.name) continue;
        const tags: Record<string, string> = { amenity: r.data.type ?? "", name: r.data.name };
        for (const [k, v] of Object.entries(r.data.extratags ?? {})) if (typeof v === "string") tags[k] = v;
        const a = r.data.address ?? {};
        const pick = (k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
        if (pick("house_number")) tags["addr:housenumber"] = pick("house_number");
        if (pick("road")) tags["addr:street"] = pick("road");
        if (pick("suburb")) tags["addr:suburb"] = pick("suburb");
        const city = pick("city") || pick("town") || pick("village");
        if (city) tags["addr:city"] = city;
        out.push({ type: r.data.osm_type, id: r.data.osm_id, lat: Number(r.data.lat), lon: Number(r.data.lon), tags });
      }
    } catch {
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 1100)); // Nominatim allows one request a second
  }
  return worked ? out : null;
}

const STAR_LOOKUPS = 24; // places per search that get a star rating (the rest of the list shows none)

/**
 * Adds star ratings from Foursquare to the first results. Needs FOURSQUARE_API_KEY on the server; without it, or if
 * Foursquare doesn't answer, results simply have no stars. Ratings are saved for 30 days so a place is looked up once.
 */
async function addStars(results: Ranked[]): Promise<void> {
  const key = process.env.FOURSQUARE_API_KEY;
  if (!key) return;
  try {
    const ctx = await context();
    if (!ctx) return;
    const head = results.slice(0, STAR_LOOKUPS);
    const known = new Map<string, number | null>();
    const { data } = await ctx.supabase.from("food_ratings").select("id, stars, fetched_at").in("id", head.map((r) => r.id));
    const cutoff = Date.now() - 30 * 24 * 3600 * 1000;
    for (const row of z.array(z.object({ id: z.string(), stars: z.coerce.number().nullable(), fetched_at: z.string() })).catch([]).parse(data)) {
      if (Date.parse(row.fetched_at) > cutoff) known.set(row.id, row.stars);
    }
    const base = process.env.FOURSQUARE_API_BASE ?? "https://places-api.foursquare.com";
    const fresh: { id: string; stars: number | null }[] = [];
    await Promise.all(head.filter((r) => !known.has(r.id)).map(async (r) => {
      try {
        const url = `${base}/places/search?query=${encodeURIComponent(r.name)}&ll=${r.lat.toFixed(5)},${r.lng.toFixed(5)}&radius=200&limit=5&fields=fsq_place_id,name,latitude,longitude,rating`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${key}`, "X-Places-Api-Version": "2025-06-17", Accept: "application/json" },
          signal: AbortSignal.timeout(6000), cache: "no-store",
        });
        if (!res.ok) return; // not saved, so it is tried again next time
        const body = (await res.json()) as { results?: unknown };
        const stars = matchStars(r, body.results);
        known.set(r.id, stars);
        fresh.push({ id: r.id, stars });
      } catch { /* a slow or failed lookup just means no stars for this place */ }
    }));
    if (fresh.length > 0) await ctx.supabase.rpc("food_rate", { p_rows: fresh }).then(() => undefined, () => undefined);
    for (const r of head) {
      const s = known.get(r.id);
      if (typeof s === "number") r.stars = s;
    }
  } catch { /* stars are a bonus */ }
}
