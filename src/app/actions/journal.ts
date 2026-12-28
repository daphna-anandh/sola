"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { entrySchema, hasWriting, moods, type Entry } from "@/lib/journal";

const row = z.object({
  id: z.uuid(), created_by: z.uuid(), entry_date: z.string(), title: z.string(), body: z.string(), mood: z.enum(["", ...moods]),
  favourite_moment: z.string(), location: z.string(), best_part: z.string(), surprise: z.string(), discovery: z.string(),
  do_again: z.string(), remember: z.string(), draft: z.boolean(),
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

export async function listEntries(tripId: unknown): Promise<{ entries: Entry[]; error?: string }> {
  const ctx = await context();
  const trip = z.uuid().safeParse(tripId);
  if (!ctx || !trip.success) return { entries: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("journal_entries")
    .select("id,created_by,entry_date,title,body,mood,favourite_moment,location,best_part,surprise,discovery,do_again,remember,draft")
    .eq("trip_id", trip.data).order("entry_date").order("created_at");
  const parsed = z.array(row).safeParse(data);
  if (error || !parsed.success) return { entries: [], error: fail("Your journal couldn't be loaded", error?.code).error };
  return {
    entries: parsed.data.map((r) => ({
      id: r.id, mine: r.created_by === ctx.userId, date: r.entry_date, title: r.title, body: r.body, mood: r.mood,
      favouriteMoment: r.favourite_moment, location: r.location, bestPart: r.best_part, surprise: r.surprise,
      discovery: r.discovery, doAgain: r.do_again, remember: r.remember, draft: r.draft,
    })),
  };
}

export async function saveEntry(input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const e = parsed.data;
  if (!hasWriting(e)) return { error: "Write something first." };

  const fields = {
    entry_date: e.date, title: e.title, body: e.body, mood: e.mood, favourite_moment: e.favouriteMoment, location: e.location,
    best_part: e.bestPart, surprise: e.surprise, discovery: e.discovery, do_again: e.doAgain, remember: e.remember, draft: e.draft,
  };
  if (e.id) {
    // Row security turns a forbidden update into "no rows", so check one came back.
    const { data, error } = await ctx.supabase.from("journal_entries").update(fields).eq("id", e.id).eq("trip_id", e.tripId).select("id");
    if (error) return fail("The entry couldn't be saved", error.code);
    return data?.length ? {} : { error: "That entry no longer exists or isn't yours to change." };
  }
  const { error } = await ctx.supabase.from("journal_entries").insert({ ...fields, trip_id: e.tripId, created_by: ctx.userId });
  return error ? fail("The entry couldn't be saved", error.code) : {};
}

export async function deleteEntry(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("journal_entries").delete().eq("id", parsed.data).select("id");
  if (error) return fail("The entry couldn't be deleted", error.code);
  return data?.length ? {} : { error: "That entry no longer exists or isn't yours to delete." };
}
