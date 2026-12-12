"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { itemSchema, outfitSchema, type Outfit, type WardrobeItem } from "@/lib/wardrobe";

const BUCKET = "wardrobe";
const row = z.object({
  id: z.uuid(), name: z.string(), category: itemSchema.shape.category, collection: z.string(), colour: z.string(),
  style: z.string(), season: itemSchema.shape.season, notes: z.string(), photo_path: z.string(),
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

export async function listWardrobe(): Promise<{ items: WardrobeItem[]; error?: string }> {
  const ctx = await context();
  if (!ctx) return { items: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("wardrobe_items")
    .select("id,name,category,collection,colour,style,season,notes,photo_path").order("created_at", { ascending: false });
  const parsed = z.array(row).safeParse(data);
  if (error || !parsed.success) return { items: [], error: fail("Your wardrobe couldn't be loaded", error?.code).error };

  const paths = parsed.data.map((r) => r.photo_path).filter(Boolean);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  return {
    items: parsed.data.map((r) => ({
      id: r.id, name: r.name, category: r.category, collection: r.collection, colour: r.colour, style: r.style,
      season: r.season, notes: r.notes, photoUrl: urls.get(r.photo_path) ?? "",
    })),
  };
}

/** FormData: "item" (JSON), optional "photo" (a compressed JPEG), optional "removePhoto". */
export async function saveItem(form: FormData): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  let raw: unknown;
  try { raw = JSON.parse(String(form.get("item"))); } catch { return { error: "That item is invalid." }; }
  const parsed = itemSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const item = parsed.data;

  const photo = form.get("photo");
  let newPath = "";
  if (photo instanceof File && photo.size > 0) {
    if (photo.type !== "image/jpeg" || photo.size > 2 * 1024 * 1024) return { error: "Photos must be JPEG and under 2 MB." };
    newPath = `${ctx.userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await ctx.supabase.storage.from(BUCKET).upload(newPath, photo, { contentType: "image/jpeg" });
    if (error) return fail("The photo couldn't be uploaded");
  }

  const fields = {
    name: item.name, category: item.category, collection: item.collection, colour: item.colour,
    style: item.style, season: item.season, notes: item.notes,
  };
  let oldPath = "";
  let failure: { error: string } | null = null;
  if (item.id) {
    const { data: existing } = await ctx.supabase.from("wardrobe_items").select("photo_path").eq("id", item.id).maybeSingle();
    if (!existing) failure = { error: "That item no longer exists." };
    else {
      oldPath = existing.photo_path;
      const drop = form.get("removePhoto") === "1";
      const { error } = await ctx.supabase.from("wardrobe_items")
        .update({ ...fields, ...(newPath ? { photo_path: newPath } : drop ? { photo_path: "" } : {}) }).eq("id", item.id);
      if (error) failure = fail("The item couldn't be saved", error.code);
      else if (!newPath && !drop) oldPath = "";
    }
  } else {
    const { error } = await ctx.supabase.from("wardrobe_items").insert({ ...fields, owner_id: ctx.userId, photo_path: newPath });
    if (error) failure = fail("The item couldn't be saved", error.code);
  }

  if (failure) {
    if (newPath) await ctx.supabase.storage.from(BUCKET).remove([newPath]);
    return failure;
  }
  if (oldPath) await ctx.supabase.storage.from(BUCKET).remove([oldPath]);
  return {};
}

export async function deleteItem(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return { error: "That item is invalid." };
  const { data, error } = await ctx.supabase.from("wardrobe_items").delete().eq("id", parsed.data).select("photo_path").maybeSingle();
  if (error) return fail("The item couldn't be deleted", error.code);
  if (data?.photo_path) await ctx.supabase.storage.from(BUCKET).remove([data.photo_path]);
  return {};
}

export async function getTripWardrobe(tripId: unknown): Promise<{ itemIds: string[]; outfits: Outfit[]; error?: string }> {
  const empty = { itemIds: [], outfits: [] };
  const ctx = await context();
  const id = z.uuid().safeParse(tripId);
  if (!ctx || !id.success) return { ...empty, error: signIn.error };
  const [list, outfits, links] = await Promise.all([
    ctx.supabase.from("trip_wardrobe").select("item_id").eq("trip_id", id.data),
    ctx.supabase.from("outfits").select("id,name,description,favourite").eq("trip_id", id.data).order("created_at"),
    ctx.supabase.from("outfit_items").select("outfit_id,item_id"),
  ]);
  if (list.error || outfits.error || links.error) return { ...empty, error: fail("The trip wardrobe couldn't be loaded", list.error?.code).error };
  const byOutfit = new Map<string, string[]>();
  for (const l of links.data) byOutfit.set(l.outfit_id, [...(byOutfit.get(l.outfit_id) ?? []), l.item_id]);
  return {
    itemIds: list.data.map((r) => r.item_id),
    outfits: outfits.data.map((o) => ({ ...o, itemIds: byOutfit.get(o.id) ?? [] })),
  };
}

export async function setTripItems(tripId: unknown, add: unknown, remove: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const ids = z.object({ t: z.uuid(), a: z.array(z.uuid()).max(200), r: z.array(z.uuid()).max(200) }).safeParse({ t: tripId, a: add, r: remove });
  if (!ctx || !ids.success) return signIn;
  const { t, a, r } = ids.data;
  if (a.length) {
    const { error } = await ctx.supabase.from("trip_wardrobe").upsert(a.map((item_id) => ({ trip_id: t, item_id })), { onConflict: "trip_id,item_id", ignoreDuplicates: true });
    if (error) return fail("The trip list couldn't be updated", error.code);
  }
  if (r.length) {
    const { error } = await ctx.supabase.from("trip_wardrobe").delete().eq("trip_id", t).in("item_id", r);
    if (error) return fail("The trip list couldn't be updated", error.code);
  }
  return {};
}

export async function saveOutfit(tripId: unknown, input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const t = z.uuid().safeParse(tripId);
  const parsed = outfitSchema.safeParse(input);
  if (!ctx || !t.success) return signIn;
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const o = parsed.data;
  let outfitId = o.id;
  if (outfitId) {
    const { error } = await ctx.supabase.from("outfits").update({ name: o.name, description: o.description, favourite: o.favourite }).eq("id", outfitId).eq("trip_id", t.data);
    if (error) return fail("The outfit couldn't be saved", error.code);
    const { error: clear } = await ctx.supabase.from("outfit_items").delete().eq("outfit_id", outfitId);
    if (clear) return fail("The outfit couldn't be saved", clear.code);
  } else {
    const { data, error } = await ctx.supabase.from("outfits").insert({ trip_id: t.data, name: o.name, description: o.description, favourite: o.favourite }).select("id").single();
    if (error) return fail("The outfit couldn't be saved", error.code);
    outfitId = data.id;
  }
  if (o.itemIds.length) {
    const { error } = await ctx.supabase.from("outfit_items").insert(o.itemIds.map((item_id) => ({ outfit_id: outfitId, item_id })));
    if (error) return { error: "Every item in an outfit must be on this trip's list." };
  }
  return {};
}

export async function deleteOutfit(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.from("outfits").delete().eq("id", parsed.data);
  return error ? fail("The outfit couldn't be deleted", error.code) : {};
}
