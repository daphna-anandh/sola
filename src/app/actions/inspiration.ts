"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cleanUrl, inspirationCategories, itemKinds, itemSchema, type Board } from "@/lib/inspiration";

const BUCKET = "inspiration";
const itemRow = z.object({
  id: z.uuid(), board_id: z.uuid(), position: z.number(), kind: z.enum(itemKinds), category: z.enum(inspirationCategories),
  caption: z.string(), note: z.string(), tags: z.array(z.string()), url: z.string(), photo_path: z.string(), favourite: z.boolean(),
});
const boardRow = z.object({ id: z.uuid(), name: z.string() });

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

export async function listBoards(tripId: unknown): Promise<{ boards: Board[]; error?: string }> {
  const ctx = await context();
  const trip = z.uuid().safeParse(tripId);
  if (!ctx || !trip.success) return { boards: [], error: signIn.error };

  const boards = await ctx.supabase.from("moodboards").select("id,name").eq("trip_id", trip.data).order("created_at");
  const parsedBoards = z.array(boardRow).safeParse(boards.data);
  if (boards.error || !parsedBoards.success) return { boards: [], error: fail("Your boards couldn't be loaded", boards.error?.code).error };

  const ids = parsedBoards.data.map((b) => b.id);
  const rows = ids.length
    ? await ctx.supabase.from("moodboard_items").select("id,board_id,position,kind,category,caption,note,tags,url,photo_path,favourite").in("board_id", ids).order("position")
    : { data: [], error: null };
  const parsedItems = z.array(itemRow).safeParse(rows.data);
  if (rows.error || !parsedItems.success) return { boards: [], error: fail("Your boards couldn't be loaded", rows.error?.code).error };

  const paths = parsedItems.data.map((r) => r.photo_path).filter(Boolean);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await ctx.supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    signed?.forEach((s) => s.path && s.signedUrl && urls.set(s.path, s.signedUrl));
  }
  return {
    boards: parsedBoards.data.map((b) => ({
      id: b.id,
      name: b.name,
      items: parsedItems.data.filter((r) => r.board_id === b.id).map((r) => ({
        id: r.id, kind: r.kind, category: r.category, caption: r.caption, note: r.note, tags: r.tags, url: r.url,
        photoUrl: urls.get(r.photo_path) ?? "", favourite: r.favourite,
      })),
    })),
  };
}

export async function saveBoard(tripId: unknown, name: unknown, id?: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ t: z.uuid(), n: z.string().trim().min(1, "Name the board first.").max(80), i: z.uuid().optional() }).safeParse({ t: tripId, n: name, i: id ?? undefined });
  if (!ctx) return signIn;
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { t, n, i } = parsed.data;
  const { error } = i
    ? await ctx.supabase.from("moodboards").update({ name: n }).eq("id", i).eq("trip_id", t)
    : await ctx.supabase.from("moodboards").insert({ trip_id: t, name: n });
  return error ? fail("The board couldn't be saved", error.code) : {};
}

async function removePhotos(ctx: NonNullable<Awaited<ReturnType<typeof context>>>, paths: string[]) {
  const own = paths.filter((p) => p.startsWith(`${ctx.userId}/`));
  if (own.length) await ctx.supabase.storage.from(BUCKET).remove(own);
}

export async function deleteBoard(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data: items } = await ctx.supabase.from("moodboard_items").select("photo_path").eq("board_id", parsed.data);
  const { error } = await ctx.supabase.from("moodboards").delete().eq("id", parsed.data);
  if (error) return fail("The board couldn't be deleted", error.code);
  await removePhotos(ctx, (items ?? []).map((r) => r.photo_path).filter(Boolean));
  return {};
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
  const hasPhoto = photo instanceof File && photo.size > 0;
  const url = item.kind === "link" ? cleanUrl(item.url) : "";
  if (item.kind === "link" && !url) return { error: "Enter a web link that starts with http or https." };
  if (item.kind === "note" && !item.note) return { error: "Write the note first." };
  if (hasPhoto && (photo.type !== "image/jpeg" || photo.size > 2 * 1024 * 1024)) return { error: "Photos must be JPEG and under 2 MB." };

  let newPath = "";
  if (hasPhoto) {
    newPath = `${ctx.userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await ctx.supabase.storage.from(BUCKET).upload(newPath, photo, { contentType: "image/jpeg" });
    if (error) return fail("The photo couldn't be uploaded");
  }

  const fields = {
    kind: item.kind, category: item.category, caption: item.caption, note: item.note,
    tags: item.tags, url: url ?? "", favourite: item.favourite,
  };
  let oldPath = "";
  let failure: { error: string } | null = null;
  if (item.id) {
    const { data: existing } = await ctx.supabase.from("moodboard_items").select("photo_path,kind").eq("id", item.id).maybeSingle();
    if (!existing) failure = { error: "That item no longer exists." };
    else if (existing.kind === "image" && item.kind !== "image") failure = { error: "A photo can't change into another kind of item." };
    else if (item.kind === "image" && !newPath && !existing.photo_path) failure = { error: "Choose a photo first." };
    else {
      oldPath = newPath ? existing.photo_path : "";
      const { error } = await ctx.supabase.from("moodboard_items")
        .update({ ...fields, ...(newPath ? { photo_path: newPath } : {}) }).eq("id", item.id);
      if (error) failure = fail("The item couldn't be saved", error.code);
    }
  } else {
    if (item.kind === "image" && !newPath) return { error: "Choose a photo first." };
    const { data: last } = await ctx.supabase.from("moodboard_items").select("position").eq("board_id", item.boardId).order("position", { ascending: false }).limit(1).maybeSingle();
    const { error } = await ctx.supabase.from("moodboard_items")
      .insert({ ...fields, board_id: item.boardId, position: (last?.position ?? -1) + 1, photo_path: newPath });
    if (error) failure = fail("The item couldn't be saved", error.code);
  }

  if (failure) {
    if (newPath) await ctx.supabase.storage.from(BUCKET).remove([newPath]);
    return failure;
  }
  if (oldPath) await removePhotos(ctx, [oldPath]);
  return {};
}

export async function setFavourite(id: unknown, favourite: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ i: z.uuid(), f: z.boolean() }).safeParse({ i: id, f: favourite });
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.from("moodboard_items").update({ favourite: parsed.data.f }).eq("id", parsed.data.i);
  return error ? fail("The item couldn't be updated", error.code) : {};
}

export async function deleteItem(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("moodboard_items").delete().eq("id", parsed.data).select("photo_path").maybeSingle();
  if (error) return fail("The item couldn't be deleted", error.code);
  if (data?.photo_path) await removePhotos(ctx, [data.photo_path]);
  return {};
}

export async function reorderItems(boardId: unknown, ids: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.object({ b: z.uuid(), i: z.array(z.uuid()).max(500) }).safeParse({ b: boardId, i: ids });
  if (!ctx || !parsed.success) return signIn;
  const { error } = await ctx.supabase.rpc("reorder_moodboard_items", { p_board_id: parsed.data.b, p_ids: parsed.data.i });
  return error ? fail("The new order couldn't be saved", error.code) : {};
}
