"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { entrySchema, memorySchema, moods, type Entry, type Memory } from "@/lib/journal";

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

const entryRow = z.object({
  id: z.uuid(), created_by: z.string(), entry_date: z.string(), title: z.string(), body: z.string(), mood: z.enum(["", ...moods]),
  favourite_moment: z.string(), location: z.string(), best_part: z.string(), surprise: z.string(), discovery: z.string(),
  do_again: z.string(), remember: z.string(), status: z.enum(["draft", "published"]),
});

/** Published entries for the trip's members, plus the signed-in person's own drafts. Oldest day first. */
export async function listEntries(tripId: unknown): Promise<{ entries: Entry[]; error?: string }> {
  const ctx = await context();
  const id = z.uuid().safeParse(tripId);
  if (!ctx || !id.success) return { entries: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("journal_entries")
    .select("id,created_by,entry_date,title,body,mood,favourite_moment,location,best_part,surprise,discovery,do_again,remember,status")
    .eq("trip_id", id.data).order("entry_date", { ascending: true }).order("created_at", { ascending: true });
  const parsed = z.array(entryRow).safeParse(data);
  if (error || !parsed.success) return { entries: [], error: fail("Your journal couldn't be loaded", error?.code).error };
  return {
    entries: parsed.data.map((r) => ({
      id: r.id, date: r.entry_date, title: r.title, body: r.body, mood: r.mood, favouriteMoment: r.favourite_moment, location: r.location,
      bestPart: r.best_part, surprise: r.surprise, discovery: r.discovery, doAgain: r.do_again, remember: r.remember, status: r.status,
      mine: r.created_by === ctx.userId,
    })),
  };
}

export async function saveEntry(input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = entrySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const e = parsed.data;
  const fields = {
    entry_date: e.date, title: e.title, body: e.body, mood: e.mood, favourite_moment: e.favouriteMoment, location: e.location,
    best_part: e.bestPart, surprise: e.surprise, discovery: e.discovery, do_again: e.doAgain, remember: e.remember, status: e.status,
  };
  if (e.id) {
    const { data, error } = await ctx.supabase.from("journal_entries").update(fields).eq("id", e.id).eq("trip_id", e.tripId).select("id");
    if (error) return fail("The entry couldn't be saved", error.code);
    if (!data?.length) return { error: "That entry can't be changed. Only its author can edit it." };
    return {};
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
  return data?.length ? {} : { error: "That entry can't be deleted. Only its author can delete it." };
}

const memoryRow = z.object({ id: z.uuid(), memory_date: z.string().nullable(), title: z.string(), note: z.string() });

export async function listMemories(tripId: unknown): Promise<{ memories: Memory[]; error?: string }> {
  const ctx = await context();
  const id = z.uuid().safeParse(tripId);
  if (!ctx || !id.success) return { memories: [], error: signIn.error };
  const { data, error } = await ctx.supabase.from("memories").select("id,memory_date,title,note").eq("trip_id", id.data).order("created_at", { ascending: true });
  const parsed = z.array(memoryRow).safeParse(data);
  if (error || !parsed.success) return { memories: [], error: fail("Your memories couldn't be loaded", error?.code).error };
  return { memories: parsed.data.map((r) => ({ id: r.id, date: r.memory_date ?? "", title: r.title, note: r.note })) };
}

export async function saveMemory(input: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  if (!ctx) return signIn;
  const parsed = memorySchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const m = parsed.data;
  const fields = { memory_date: m.date || null, title: m.title, note: m.note };
  if (m.id) {
    const { data, error } = await ctx.supabase.from("memories").update(fields).eq("id", m.id).eq("trip_id", m.tripId).select("id");
    if (error) return fail("The memory couldn't be saved", error.code);
    return data?.length ? {} : { error: "That memory can't be changed. Only its author can edit it." };
  }
  const { error } = await ctx.supabase.from("memories").insert({ ...fields, trip_id: m.tripId, created_by: ctx.userId });
  return error ? fail("The memory couldn't be saved", error.code) : {};
}

export async function deleteMemory(id: unknown): Promise<{ error?: string }> {
  const ctx = await context();
  const parsed = z.uuid().safeParse(id);
  if (!ctx || !parsed.success) return signIn;
  const { data, error } = await ctx.supabase.from("memories").delete().eq("id", parsed.data).select("id");
  if (error) return fail("The memory couldn't be deleted", error.code);
  return data?.length ? {} : { error: "That memory can't be deleted. Only its author can delete it." };
}
