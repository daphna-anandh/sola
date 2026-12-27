"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanWebsite, placeCategories, placeSchema, type Place } from "@/lib/places";

const BUCKET = "places";
const row = z.object({
  id: z.uuid(), name: z.string(), category: z.enum(placeCategories), address: z.string(),
  lat: z.number().nullable(), lng: z.number().nullable(), website: z.string(), notes: z.string(), price: z.string(),
  opening_hours: z.string(), rating: z.number().nullable(), review: z.string(), visited: z.boolean(),
  photo_path: z.string(), plan_date: z.string().nullable(), activity_id: z.string().nullable(),
});

async function context() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  return typeof userId === "string" ? { supabase, userId } : null;
}
const signIn = { error: "Please log in again." } as const;
const fail = (what: string, code?: string) => {
  if (code) console.error(what, code);
  return { error: `${what}. Please retry.` };
};

export async function listPlaces(tripId: unknown): Promise<{ places: Place[]; error?: string }> {
  const ctx = await context();
  const trip = z.uuid().safeParse(tripId);
  if (!ctx || !trip.success) return { places: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("saved_places")
    .select("id,name,category,address,lat,lng,website,notes,price,opening_hours,rating,review,visited,photo_path,plan_date,activity_id")
    .eq("trip_id", trip.data).order("created_at", { ascending: true });
  const parsed = z.array(row).safeParse(data);
  if (error || !parsed.success) return { places: [], error: fail("Your places couldn't be loaded", error?.code).error };

  const paths = parsed.data.map((r) => r.photo_path).filter(Boolean);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  return {
    places: parsed.data.map((r) => ({
      id: r.id, name: r.name, category: r.category, address: r.address, lat: r.lat, lng: r.lng, website: r.website,
      notes: r.notes, price: r.price, openingHours: r.opening_hours, rating: r.rating, review: r.review, visited: r.visited,
      photoUrl: urls.get(r.photo_path) ?? "", planDate: r.plan_date ?? "", activityId: r.activity_id ?? "",
    })),
  };
}

export type Found = { name: string; address: string; lat: number; lng: number };

/**
 * Looks a place up on OpenStreetMap (Nominatim) so it can be pinned on the map.
 * Used one search at a time, when the person asks, which is what Nominatim's usage policy allows.
 */
export async function searchPlaces(query: unknown): Promise<{ results: Found[]; error?: string }> {
  const ctx = await context();
  if (!ctx) return { results: [], error: signIn.error };
  const q = z.string().trim().min(2).max(200).safeParse(query);
  if (!q.success) return { results: [], error: "Type at least 2 letters to search." };
  const unavailable = "Place search isn't available right now. You can still save the place without a pin.";
  try {
    const base = process.env.GEOCODE_API_BASE ?? "https://nominatim.openstreetmap.org";
    const res = await fetch(`${base}/search?format=jsonv2&limit=5&q=${encodeURIComponent(q.data)}`, {
      headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)", "Accept-Language": "en" },
      signal: AbortSignal.timeout(8000), cache: "no-store",
    });
    if (!res.ok) return { results: [], error: unavailable };
    const body = z.array(z.object({ name: z.string().optional(), display_name: z.string(), lat: z.string(), lon: z.string() })).safeParse(await res.json());
    if (!body.success) return { results: [], error: unavailable };
    const results = body.data.flatMap((r) => {
      const lat = Number(r.lat);
      const lng = Number(r.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
      return [{ name: (r.name || r.display_name.split(",")[0]).slice(0, 120), address: r.display_name.slice(0, 500), lat, lng }];
    });
    return results.length ? { results } : { results: [], error: "Nothing found. Try a shorter name or add the city." };
  } catch {
    return { results: [], error: unavailable };
  }
}

/** FormData: "place" (JSON), optional "photo" (a compressed JPEG), optional "removePhoto". */
export async function savePlace(form: FormData): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  let raw: unknown;
  try { raw = JSON.parse(String(form.get("place"))); } catch { return { error: "That place is invalid." }; }
  const parsed = placeSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const p = parsed.data;
  const website = cleanWebsite(p.website);
  if (website === null) return { error: "Website must be a normal http or https link." };

  const fields = {
    name: p.name, category: p.category, address: p.address, lat: p.lat, lng: p.lng, website, notes: p.notes, price: p.price,
    opening_hours: p.openingHours, rating: p.rating, review: p.review, visited: p.visited,
  };

  const photo = form.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto && (photo.type !== "image/jpeg" || photo.size > 2 * 1024 * 1024)) return { error: "Photos must be JPEG and under 2 MB." };
  let newPath = "";
  if (hasPhoto) {
    newPath = `${ctx.userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await ctx.supabase.storage.from(BUCKET).upload(newPath, photo, { contentType: "image/jpeg" });
    if (error) return fail("The photo couldn't be uploaded");
  }

  let oldPath = "";
  let failure: { error: string } | null = null;
  if (p.id) {
    const { data: existing } = await ctx.supabase.from("saved_places").select("photo_path").eq("id", p.id).eq("trip_id", p.tripId).maybeSingle();
    if (!existing) failure = { error: "That place no longer exists." };
    else {
      const drop = form.get("removePhoto") === "1";
      const { error } = await ctx.supabase.from("saved_places")
        .update({ ...fields, ...(newPath ? { photo_path: newPath } : drop ? { photo_path: "" } : {}) }).eq("id", p.id);
      if (error) failure = fail("The place couldn't be saved", error.code);
      else if (newPath || drop) oldPath = existing.photo_path;
    }
  } else {
    const { error } = await ctx.supabase.from("saved_places").insert({ ...fields, trip_id: p.tripId, created_by: ctx.userId, photo_path: newPath });
    if (error) failure = fail("The place couldn't be saved", error.code);
  }

  if (failure) {
    if (newPath) await ctx.supabase.storage.from(BUCKET).remove([newPath]);
    return failure;
  }
  if (oldPath && oldPath.startsWith(`${ctx.userId}/`)) await ctx.supabase.storage.from(BUCKET).remove([oldPath]);
  return {};
}

/** Quick toggles that don't need the whole form. */
export async function setVisited(id: unknown, visited: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ id: z.uuid(), visited: z.boolean() }).safeParse({ id, visited });
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.from("saved_places").update({ visited: parsed.data.visited }).eq("id", parsed.data.id);
  return error ? fail("That couldn't be saved", error.code) : {};
}

/** Remembers which day (and itinerary activity) a place was added to. Pass nulls to clear it. */
export async function setPlanned(id: unknown, planDate: unknown, activityId: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ id: z.uuid(), planDate: z.iso.date().nullable(), activityId: z.uuid().nullable() }).safeParse({ id, planDate, activityId });
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.from("saved_places").update({ plan_date: parsed.data.planDate, activity_id: parsed.data.activityId }).eq("id", parsed.data.id);
  return error ? fail("That couldn't be saved", error.code) : {};
}

export async function deletePlace(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("saved_places").delete().eq("id", parsed.data).select("photo_path").maybeSingle();
  if (error) return fail("The place couldn't be deleted", error.code);
  if (data?.photo_path?.startsWith(`${ctx.userId}/`)) await ctx.supabase.storage.from(BUCKET).remove([data.photo_path]);
  return {};
}
