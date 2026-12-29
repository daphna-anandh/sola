"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { photoUpdateSchema, type Album, type Photo } from "@/lib/photos";

const BUCKET = "photos";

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

const row = z.object({
  id: z.uuid(), path: z.string(), taken_on: z.string().nullable(), caption: z.string(), tags: z.array(z.string()), favourite: z.boolean(),
  place_id: z.string().nullable(), entry_id: z.string().nullable(), activity_id: z.string().nullable(), album_id: z.string().nullable(), created_at: z.string(),
});

export async function listPhotos(tripId: unknown): Promise<{ photos: Photo[]; albums: Album[]; error?: string }> {
  const ctx = await context();
  const id = z.uuid().safeParse(tripId);
  if (!ctx || !id.success) return { photos: [], albums: [], error: signIn.error };
  const [photos, albums] = await Promise.all([
    ctx.supabase.from("photos").select("id,path,taken_on,caption,tags,favourite,place_id,entry_id,activity_id,album_id,created_at")
      .eq("trip_id", id.data).order("taken_on", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true }),
    ctx.supabase.from("photo_albums").select("id,name").eq("trip_id", id.data).order("created_at", { ascending: true }),
  ]);
  const parsed = z.array(row).safeParse(photos.data);
  const parsedAlbums = z.array(z.object({ id: z.uuid(), name: z.string() })).safeParse(albums.data);
  if (photos.error || albums.error || !parsed.success || !parsedAlbums.success) {
    return { photos: [], albums: [], error: fail("Your photos couldn't be loaded", photos.error?.code ?? albums.error?.code).error };
  }
  const paths = parsed.data.map((r) => r.path);
  const view = new Map<string, string>();
  const download = new Map<string, string>();
  if (paths.length) {
    const [shown, saved] = await Promise.all([
      ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600),
      ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600, { download: true }),
    ]);
    shown.data?.forEach((s) => s.path && s.signedUrl && view.set(s.path, s.signedUrl));
    saved.data?.forEach((s) => s.path && s.signedUrl && download.set(s.path, s.signedUrl));
  }
  return {
    albums: parsedAlbums.data,
    photos: parsed.data.map((r) => ({
      id: r.id, url: view.get(r.path) ?? "", downloadUrl: download.get(r.path) ?? view.get(r.path) ?? "",
      takenOn: r.taken_on ?? "", addedOn: r.created_at.slice(0, 10), caption: r.caption, tags: r.tags, favourite: r.favourite,
      placeId: r.place_id ?? "", entryId: r.entry_id ?? "", activityId: r.activity_id ?? "", albumId: r.album_id ?? "",
    })),
  };
}

/** One photo per call, so one failed upload never stops the others. FormData: tripId, takenOn, albumId, "photo" (JPEG, 2 MB max). */
export async function uploadPhoto(form: FormData): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = z.object({
    tripId: z.uuid(), takenOn: z.union([z.iso.date(), z.literal("")]), albumId: z.union([z.uuid(), z.literal("")]),
  }).safeParse({ tripId: form.get("tripId"), takenOn: form.get("takenOn") ?? "", albumId: form.get("albumId") ?? "" });
  const file = form.get("photo");
  if (!parsed.success || !(file instanceof File) || file.size === 0) return { error: "That photo couldn't be read." };
  if (file.type !== "image/jpeg" || file.size > 2 * 1024 * 1024) return { error: "Photos must be JPEG and under 2 MB." };
  const path = `${parsed.data.tripId}/${ctx.userId}/${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await ctx.supabase.storage.from(BUCKET).upload(path, file, { contentType: "image/jpeg" });
  if (uploadError) return fail("The photo couldn't be uploaded");
  const { error } = await ctx.supabase.from("photos").insert({
    trip_id: parsed.data.tripId, created_by: ctx.userId, path, taken_on: parsed.data.takenOn || null, album_id: parsed.data.albumId || null,
  });
  if (error) {
    await ctx.supabase.storage.from(BUCKET).remove([path]);
    return fail("The photo couldn't be saved", error.code);
  }
  return {};
}

export async function updatePhoto(input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = photoUpdateSchema.safeParse(input);
  if (!parsed.success) return { error: "Those photo details are invalid." };
  const p = parsed.data;
  const { data, error } = await ctx.supabase.from("photos").update({
    taken_on: p.takenOn || null, caption: p.caption, tags: p.tags, favourite: p.favourite,
    place_id: p.placeId || null, entry_id: p.entryId || null, activity_id: p.activityId || null, album_id: p.albumId || null,
  }).eq("id", p.id).select("id");
  if (error) return fail("The photo couldn't be saved", error.code);
  return data?.length ? {} : { error: "That photo no longer exists." };
}

export async function deletePhoto(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("photos").delete().eq("id", parsed.data).select("path").maybeSingle();
  if (error) return fail("The photo couldn't be deleted", error.code);
  if (data?.path) await ctx.supabase.storage.from(BUCKET).remove([data.path]);
  return {};
}

export async function createAlbum(tripId: unknown, name: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ tripId: z.uuid(), name: z.string().trim().min(1, "Name the album.").max(80) }).safeParse({ tripId, name });
  if (!ctx) return signIn;
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await ctx.supabase.from("photo_albums").insert({ trip_id: parsed.data.tripId, created_by: ctx.userId, name: parsed.data.name });
  return error ? fail("The album couldn't be created", error.code) : {};
}

export async function renameAlbum(id: unknown, name: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ id: z.uuid(), name: z.string().trim().min(1, "Name the album.").max(80) }).safeParse({ id, name });
  if (!ctx) return signIn;
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await ctx.supabase.from("photo_albums").update({ name: parsed.data.name }).eq("id", parsed.data.id);
  return error ? fail("The album couldn't be renamed", error.code) : {};
}

/** Deleting an album keeps its photos; they just leave the album. */
export async function deleteAlbum(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.from("photo_albums").delete().eq("id", parsed.data);
  return error ? fail("The album couldn't be deleted", error.code) : {};
}
