"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/config";
import { tripSchema } from "@/lib/trip-schema";
import type { Trip } from "@/types/trip";
import { categories as activityCategories } from "@/types/activity";
import { packingCategories } from "@/types/packing";
import { themeIds } from "@/config/themes";

const numericSchema = z.union([z.number(), z.string()])
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const tripRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  start_date: z.iso.date(),
  end_date: z.iso.date(),
  travellers: z.enum(["solo", "group"]),
  theme: z.enum(themeIds),
  cover: z.string(),
  budget: numericSchema.nullable(),
  currency: z.string(),
  description: z.string(),
  archived: z.boolean(),
  version: z.number().int(),
});

const destinationRowSchema = z.object({
  trip_id: z.uuid(),
  name: z.string(),
  position: z.number().int(),
});

const activityRowSchema = z.object({
  id: z.uuid(),
  trip_id: z.uuid(),
  date: z.iso.date(),
  title: z.string(),
  category: z.enum(activityCategories),
  start_time: z.string().nullable(),
  end_time: z.string().nullable(),
  description: z.string(),
  location: z.string(),
  address: z.string(),
  cost: numericSchema.nullable(),
  booking_ref: z.string(),
  notes: z.string(),
  done: z.boolean(),
  position: z.number().int(),
});

const packingRowSchema = z.object({
  id: z.uuid(),
  trip_id: z.uuid(),
  name: z.string(),
  category: z.enum(packingCategories),
  quantity: z.number().int(),
  notes: z.string(),
  important: z.boolean(),
  packed: z.boolean(),
  position: z.number().int(),
});

async function getSignedInClient() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (error || typeof userId !== "string") {
      return { error: "Please sign in again to access your trips." } as const;
    }
    return { supabase, userId } as const;
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return { error: "Account and trip storage aren't configured yet." } as const;
    }
    throw error;
  }
}

function dataError(message: string, code?: string) {
  if (code) console.error(message, code);
  if (code === "42P01" || code === "PGRST200" || code === "PGRST205") {
    return "Trip storage setup is incomplete. Apply the M5 database migration, then retry.";
  }
  return "Your trip data couldn't be loaded. Please retry.";
}

export async function listTripsAction(): Promise<{ trips: Trip[]; error?: string }> {
  const context = await getSignedInClient();
  if ("error" in context) return { trips: [], error: context.error };

  const { data: rawTrips, error: tripError } = await context.supabase
    .from("trips")
    .select("id,name,start_date,end_date,travellers,theme,cover,budget,currency,description,archived,version")
    .order("start_date", { ascending: true });

  if (tripError) {
    return { trips: [], error: dataError("Trip query failed", tripError.code) };
  }

  const tripsResult = z.array(tripRowSchema).safeParse(rawTrips);
  if (!tripsResult.success) {
    return { trips: [], error: dataError("Trip records were invalid") };
  }

  const ids = tripsResult.data.map((trip) => trip.id);
  if (!ids.length) return { trips: [] };

  const [destinationResult, activityResult, packingResult] = await Promise.all([
    context.supabase
      .from("destinations")
      .select("trip_id,name,position")
      .in("trip_id", ids)
      .order("position", { ascending: true }),
    context.supabase
      .from("activities")
      .select("id,trip_id,date,title,category,start_time,end_time,description,location,address,cost,booking_ref,notes,done,position")
      .in("trip_id", ids)
      .order("position", { ascending: true }),
    context.supabase
      .from("packing_items")
      .select("id,trip_id,name,category,quantity,notes,important,packed,position")
      .in("trip_id", ids)
      .order("position", { ascending: true }),
  ]);

  if (destinationResult.error || activityResult.error || packingResult.error) {
    return {
      trips: [],
      error: dataError(
        "Trip details query failed",
        destinationResult.error?.code ?? activityResult.error?.code ?? packingResult.error?.code,
      ),
    };
  }

  const destinations = z.array(destinationRowSchema).safeParse(destinationResult.data);
  const activities = z.array(activityRowSchema).safeParse(activityResult.data);
  const packing = z.array(packingRowSchema).safeParse(packingResult.data);
  if (!destinations.success || !activities.success || !packing.success) {
    return { trips: [], error: dataError("Trip details were invalid") };
  }

  const destinationsByTrip = new Map<string, string[]>();
  const activitiesByTrip = new Map<string, NonNullable<Trip["activities"]>>();
  const packingByTrip = new Map<string, NonNullable<Trip["packing"]>>();

  for (const destination of destinations.data) {
    const items = destinationsByTrip.get(destination.trip_id) ?? [];
    items[destination.position] = destination.name;
    destinationsByTrip.set(destination.trip_id, items);
  }
  for (const activity of activities.data) {
    const items = activitiesByTrip.get(activity.trip_id) ?? [];
    items[activity.position] = {
      id: activity.id,
      date: activity.date,
      title: activity.title,
      category: activity.category,
      start: activity.start_time?.slice(0, 5) ?? "",
      end: activity.end_time?.slice(0, 5) ?? "",
      description: activity.description,
      location: activity.location,
      address: activity.address,
      cost: activity.cost,
      bookingRef: activity.booking_ref,
      notes: activity.notes,
      done: activity.done,
    };
    activitiesByTrip.set(activity.trip_id, items);
  }
  for (const item of packing.data) {
    const items = packingByTrip.get(item.trip_id) ?? [];
    items[item.position] = {
      id: item.id,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      notes: item.notes,
      important: item.important,
      packed: item.packed,
    };
    packingByTrip.set(item.trip_id, items);
  }

  return {
    trips: tripsResult.data.map((row) => ({
      id: row.id,
      name: row.name,
      destinations: destinationsByTrip.get(row.id) ?? [],
      startDate: row.start_date,
      endDate: row.end_date,
      travellers: row.travellers,
      theme: row.theme,
      cover: row.cover,
      budget: row.budget,
      currency: row.currency,
      description: row.description,
      archived: row.archived,
      version: row.version,
      activities: activitiesByTrip.get(row.id) ?? [],
      packing: packingByTrip.get(row.id) ?? [],
    })),
  };
}

export async function saveTripAction(
  input: unknown,
): Promise<{ version?: number; error?: string; stale?: boolean }> {
  const parsed = tripSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Trip details are invalid. Review them and try again." };
  }

  const context = await getSignedInClient();
  if ("error" in context) return { error: context.error };

  const { version: expectedVersion, ...details } = parsed.data;
  const trip = {
    ...details,
    activities: parsed.data.activities ?? [],
    packing: parsed.data.packing ?? [],
  };
  const { data, error } = await context.supabase.rpc("save_trip_checked", {
    p_trip: trip,
    p_expected_version: expectedVersion ?? null,
  });
  if (error) {
    if (error.message === "stale_trip") {
      return {
        stale: true,
        error: "This trip was changed somewhere else, so your change wasn't saved. Check the latest version and try again.",
      };
    }
    console.error("Trip save failed", error.code);
    if (error.code === "42883" || error.code === "PGRST202") {
      return { error: "Trip storage setup is incomplete. Apply the latest database migrations, then retry." };
    }
    return { error: "Your trip couldn't be saved. Check your connection and try again." };
  }

  return { version: z.number().int().parse(data) };
}

export async function deleteTripAction(input: unknown): Promise<{ error?: string }> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "That trip ID is invalid." };

  const context = await getSignedInClient();
  if ("error" in context) return { error: context.error };

  // Photos are files, so deleting the trip's rows wouldn't remove them.
  const { data: photos } = await context.supabase
    .from("moodboard_items")
    .select("photo_path, moodboards!inner(trip_id)")
    .eq("moodboards.trip_id", parsed.data)
    .neq("photo_path", "");
  const { data: receipts } = await context.supabase.from("expenses").select("receipt_path").eq("trip_id", parsed.data).neq("receipt_path", "");
  const { data: placePhotos } = await context.supabase.from("saved_places").select("photo_path").eq("trip_id", parsed.data).neq("photo_path", "");
  const { data: tripPhotos } = await context.supabase.from("photos").select("path").eq("trip_id", parsed.data);

  const { data, error } = await context.supabase
    .from("trips")
    .delete()
    .eq("id", parsed.data)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Trip delete failed", error.code);
    if (error.code === "42P01" || error.code === "PGRST205") {
      return { error: "Trip storage setup is incomplete. Apply the M5 database migration, then retry." };
    }
    return { error: "Your trip couldn't be deleted. Please retry." };
  }
  if (!data) return { error: "Trip not found or you don't have permission to delete it." };
  const paths = (photos ?? []).map((p) => p.photo_path).filter((p) => p.startsWith(`${context.userId}/`));
  if (paths.length) await context.supabase.storage.from("inspiration").remove(paths);
  const receiptPaths = (receipts ?? []).map((r) => r.receipt_path).filter((p) => p.startsWith(`${context.userId}/`));
  if (receiptPaths.length) await context.supabase.storage.from("receipts").remove(receiptPaths);
  const placePaths = (placePhotos ?? []).map((r) => r.photo_path).filter((p) => p.startsWith(`${context.userId}/`));
  if (placePaths.length) await context.supabase.storage.from("places").remove(placePaths);
  const photoPaths = (tripPhotos ?? []).map((r) => r.path);
  if (photoPaths.length) await context.supabase.storage.from("photos").remove(photoPaths);
  return {};
}
