"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  cleanCuisines, cleanDiets, cuisines, diets, fetchOverpass, overpassMirrors, overpassQuery, parseElements, rankRestaurants,
  type Cuisine, type Diet, type Ranked,
} from "@/lib/food";

async function context() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return typeof userId === "string" ? { supabase, userId } : null;
}

/** The person's saved food preferences, so the Eat page can start from them. */
export async function getFoodPreferences(): Promise<{ diets: Diet[]; cuisines: Cuisine[]; notes: string; error?: string }> {
  const ctx = await context();
  if (!ctx) return { diets: [], cuisines: [], notes: "", error: "Please log in again." };
  const { data, error } = await ctx.supabase.from("profiles").select("dietary_preferences").eq("id", ctx.userId).maybeSingle();
  if (error) return { diets: [], cuisines: [], notes: "", error: "Your saved food preferences couldn't be loaded. You can still pick them here." };
  const prefs = data?.dietary_preferences as { diets?: unknown; cuisines?: unknown; notes?: unknown } | null | undefined;
  return {
    diets: cleanDiets(prefs?.diets),
    cuisines: cleanCuisines(prefs?.cuisines),
    notes: typeof prefs?.notes === "string" ? prefs.notes : "",
  };
}

const searchSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusM: z.number().int().min(500).max(5000),
  diets: z.array(z.enum(diets)).max(diets.length),
  cuisines: z.array(z.enum(cuisines)).max(cuisines.length),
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

  const servers = process.env.OVERPASS_API_BASE ? [process.env.OVERPASS_API_BASE] : overpassMirrors;
  const out = await fetchOverpass(overpassQuery(lat, lng, radiusM), servers);
  if (!out.elements) {
    console.error("Overpass search failed", out.failures.join(","));
    const why = [...new Set(out.failures)].join(", ");
    return { ...none, error: `The map service didn't answer${why ? ` (${why})` : ""}. Please try again in a moment.` };
  }

  const all = parseElements(out.elements, { lat, lng });
  const { results, hidden } = rankRestaurants(all, { diets: parsed.data.diets, cuisines: parsed.data.cuisines });
  return { results: results.slice(0, 60), hidden, found: all.length };
}
