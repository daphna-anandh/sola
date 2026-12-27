"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanWebsite, placeCategories, placeSchema, type Place } from "@/lib/places";
import { placeCategoryFor, thin, travelModes, type TravelMode } from "@/lib/route";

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

export type RouteResult = {
  line: [number, number][]; // [lat, lng] points to draw
  legs: { km: number; minutes: number }[]; // one per hop between stops
  totalKm: number;
  totalMinutes: number;
};

/**
 * Real road/path routing between stops, from the free FOSSGIS OSRM service built on OpenStreetMap data.
 * Distances and times are the service's own; nothing is estimated here.
 */
export async function getRoute(points: unknown, mode: unknown): Promise<{ route?: RouteResult; error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = z.object({
    points: z.array(z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)])).min(2).max(25),
    mode: z.enum(travelModes),
  }).safeParse({ points, mode });
  if (!parsed.success) return { error: "Choose at least two pinned stops." };
  const unavailable = "Routing isn't available right now. Please retry in a moment.";
  try {
    const base = process.env.ROUTING_API_BASE ?? "https://routing.openstreetmap.de";
    const coords = parsed.data.points.map(([lat, lng]) => `${lng},${lat}`).join(";");
    const res = await fetch(`${base}/routed-${parsed.data.mode satisfies TravelMode}/route/v1/driving/${coords}?overview=full&geometries=geojson`, {
      headers: { "User-Agent": "SOLA-trip-planner/1.0 (https://sola-olive-theta.vercel.app)" },
      signal: AbortSignal.timeout(10000), cache: "no-store",
    });
    const body = z.object({
      code: z.string(),
      routes: z.array(z.object({
        distance: z.number(), duration: z.number(),
        geometry: z.object({ coordinates: z.array(z.tuple([z.number(), z.number()]).rest(z.number())) }),
        legs: z.array(z.object({ distance: z.number(), duration: z.number() })),
      })).optional(),
    }).safeParse(await res.json());
    if (!body.success) return { error: unavailable };
    const r = body.data.routes?.[0];
    if (body.data.code === "NoRoute" || (!r && res.ok)) return { error: "No route was found between those stops for that way of travelling." };
    if (!res.ok || !r) return { error: unavailable };
    return {
      route: {
        line: thin(r.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]), 1500),
        legs: r.legs.map((l) => ({ km: l.distance / 1000, minutes: l.duration / 60 })),
        totalKm: r.distance / 1000, totalMinutes: r.duration / 60,
      },
    };
  } catch {
    return { error: unavailable };
  }
}

/** Where each of the trip's destinations is, so they can be shown on the map (Open-Meteo place lookup). */
export async function destinationPins(tripId: unknown): Promise<{ pins: { name: string; lat: number; lng: number }[]; error?: string }> {
  const ctx = await context();
  const id = z.uuid().safeParse(tripId);
  if (!ctx || !id.success) return { pins: [], error: signIn.error };
  const { data } = await ctx.supabase.from("destinations").select("name,position").eq("trip_id", id.data).order("position");
  const names = (data ?? []).map((d) => d.name).filter(Boolean).slice(0, 8);
  const base = process.env.OPEN_METEO_GEOCODING_BASE ?? "https://geocoding-api.open-meteo.com";
  const pins: { name: string; lat: number; lng: number }[] = [];
  const failed: string[] = [];
  await Promise.all(names.map(async (name, i) => {
    try {
      const res = await fetch(`${base}/v1/search?count=1&language=en&name=${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(8000), next: { revalidate: 86400 } });
      const body = z.object({ results: z.array(z.object({ latitude: z.number(), longitude: z.number() })).optional() }).safeParse(await res.json());
      const hit = body.success ? body.data.results?.[0] : undefined;
      if (hit) pins[i] = { name, lat: hit.latitude, lng: hit.longitude }; else failed.push(name);
    } catch {
      failed.push(name);
    }
  }));
  return { pins: pins.filter(Boolean), ...(failed.length ? { error: `Couldn't find on the map: ${failed.join(", ")}.` } : {}) };
}

/** Saves a pin for an itinerary activity that has no wishlist place yet, linked to that activity and day. */
export async function pinActivity(input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({
    tripId: z.uuid(), activityId: z.uuid(), date: z.iso.date(), title: z.string().trim().min(1).max(120), activityCategory: z.string().max(40),
    address: z.string().trim().max(500), lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180),
  }).safeParse(input);
  if (!ctx || !parsed.success) return signIn;
  const p = parsed.data;
  const { data: existing } = await ctx.supabase.from("saved_places").select("id").eq("trip_id", p.tripId).eq("activity_id", p.activityId).maybeSingle();
  const fields = { lat: p.lat, lng: p.lng, address: p.address, plan_date: p.date, activity_id: p.activityId };
  const { error } = existing
    ? await ctx.supabase.from("saved_places").update(fields).eq("id", existing.id)
    : await ctx.supabase.from("saved_places").insert({ ...fields, trip_id: p.tripId, created_by: ctx.userId, name: p.title, category: placeCategoryFor[p.activityCategory] ?? "Attractions" });
  return error ? fail("That couldn't be pinned", error.code) : {};
}
