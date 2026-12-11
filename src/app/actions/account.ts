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
    travel_preferences: { notes: profile.travel },
    dietary_preferences: { notes: profile.dietary },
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

  const { error } = await supabase.rpc("delete_own_account");
  if (error) {
    console.error("Account deletion failed", error.code);
    return { error: "Your account couldn't be deleted. Please retry." };
  }
  await supabase.auth.signOut({ scope: "local" });
  return {};
}
