"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  cleanCuisines, cleanDiets, cleanFeatures, cuisines, diets, features, overpassQuery, parseElements, rankRestaurants,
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
  const none = { results: [], hidden: 0, found: 0 };
  const ctx = await context();
  if (!ctx) return { ...none, error: "Please log in again." };
  const parsed = searchSchema.safeParse(input);
  if (!parsed.success) return { ...none, error: "Choose a place to search around first." };
  const { lat, lng, radiusM } = parsed.data;

  const unavailable = "The map service didn't answer. Please try again in a moment.";
  // The main public Overpass server is often overloaded, so try a second one before giving up.
  const bases = process.env.OVERPASS_API_BASE
    ? [process.env.OVERPASS_API_BASE]
    : ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
  let busy = false;
  let json: unknown = null;
  for (const base of bases) {
    try {
      const res = await fetch(base, {
        method: "POST",
        body: new URLSearchParams({ data: overpassQuery(lat, lng, radiusM, parsed.data.features.includes("bars")) }),
        headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)", Accept: "application/json" },
        signal: AbortSignal.timeout(12000), cache: "no-store",
      });
      if (res.status === 429 || res.status === 503 || res.status === 504) { busy = true; continue; }
      if (!res.ok) continue;
      json = await res.json();
      break;
    } catch {
      continue;
    }
  }
  if (json === null) {
    return { ...none, error: busy ? "The map service is busy right now. Wait a few seconds and try again." : unavailable };
  }
  try {
    const body = z.object({ elements: z.array(z.unknown()) }).safeParse(json);
    if (!body.success) return { ...none, error: unavailable };

    const all = parseElements(body.data.elements, { lat, lng });
    const { results, hidden } = rankRestaurants(all, { diets: parsed.data.diets, cuisines: parsed.data.cuisines, features: parsed.data.features });
    return { results: results.slice(0, 60), hidden, found: all.length };
  } catch {
    return { ...none, error: unavailable };
  }
}
