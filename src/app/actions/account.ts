"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/profile";

export async function saveProfile(input: unknown): Promise<{ error?: string }> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return { error: "Please log in again." };

  const profile = parsed.data;
  const { error } = await supabase.from("profiles").upsert({
    id: userId,
    display_name: profile.displayName,
    username: profile.username || null,
    home_currency: profile.homeCurrency,
    unit_system: profile.unitSystem,
    // travel_preferences is no longer asked for; the column is left as it is so nothing already saved is lost.
    dietary_preferences: { notes: profile.dietary, diets: profile.diets, cuisines: profile.cuisines, features: profile.features },
    accessibility_preferences: { notes: profile.accessibility },
    updated_at: new Date().toISOString(),
  });
  if (error?.code === "23505") return { error: "That username is taken." };
  if (error) {
    console.error("Profile save failed", error.code);
    return { error: "Your profile couldn't be saved. Please retry." };
  }
  return {};
}

export async function deleteAccount(password: unknown): Promise<{ error?: string }> {
  const parsed = z.string().min(1).max(128).safeParse(password);
  if (!parsed.success) return { error: "Enter your password." };

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email;
  if (!email) return { error: "Please log in again." };

  // Ask for the password again, so an unlocked screen isn't enough.
  const { error: passwordError } = await supabase.auth.signInWithPassword({ email, password: parsed.data });
  if (passwordError) return { error: "That password isn't right." };

  // Files aren't removed with the account's rows, so clear them first. Stop if that fails.
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (typeof userId !== "string") return { error: "Please log in again." };
  for (const bucket of ["wardrobe", "inspiration", "receipts", "places"]) {
    const { data: files, error: listError } = await supabase.storage.from(bucket).list(userId, { limit: 1000 });
    if (listError) return { error: "Your photos couldn't be cleared, so your account was kept. Please retry." };
    if (files.length) {
      const { error: removeError } = await supabase.storage.from(bucket).remove(files.map((f) => `${userId}/${f.name}`));
      if (removeError) return { error: "Your photos couldn't be cleared, so your account was kept. Please retry." };
    }
  }

  // Trip photos are stored under their trip, not under the user, so find this person's own uploads by record.
  const { data: ownPhotos, error: photosError } = await supabase.from("photos").select("path").eq("created_by", userId);
  if (photosError) return { error: "Your photos couldn't be cleared, so your account was kept. Please retry." };
  if (ownPhotos.length) {
    const { error: removeError } = await supabase.storage.from("photos").remove(ownPhotos.map((p) => p.path));
    if (removeError) return { error: "Your photos couldn't be cleared, so your account was kept. Please retry." };
  }

  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    console.error("Account deletion failed", error.code);
    return { error: "Your account couldn't be deleted. Please retry." };
  }
  await supabase.auth.signOut({ scope: "local" });
  return {};
}
