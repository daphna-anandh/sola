"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import {
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/config";

export type AuthActionState = {
  error?: string;
  notice?: string;
};

const signInSchema = z.object({
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(1).max(128),
});

const signUpSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase().max(254),
  password: z.string().min(8).max(128),
});

function getSiteUrl() {
  const value =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");

  if (!value) {
    return {
      error: "Set NEXT_PUBLIC_SITE_URL to the deployed app URL before enabling sign-up.",
    };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: "NEXT_PUBLIC_SITE_URL must be a valid URL." };
  }

  if (url.protocol !== "https:" && url.hostname !== "localhost") {
    return { error: "NEXT_PUBLIC_SITE_URL must use HTTPS, except for localhost." };
  }

  return { url };
}

function getCredentials(formData: FormData) {
  return {
    email: formData.get("email"),
    password: formData.get("password"),
  };
}

export async function signIn(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse(getCredentials(formData));
  if (!parsed.success) {
    return { error: "Enter a valid email address and password." };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { error: "That email and password combination wasn't recognized." };
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) return { error: error.message };
    throw error;
  }

  redirect("/dashboard");
}

export async function signUp(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    ...getCredentials(formData),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) {
    return {
      error: "Enter a name, a valid email address, and a password with at least 8 characters.",
    };
  }

  const site = getSiteUrl();
  if ("error" in site) return { error: site.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: new URL("/auth/callback", site.url).toString(),
        data: { display_name: parsed.data.displayName },
      },
    });

    if (error) return { error: "We couldn't create your account. Check the details and try again." };
    if (data.session) redirect("/dashboard");
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) return { error: error.message };
    throw error;
  }

  return {
    notice: "Check your email for a confirmation link to finish creating your account.",
  };
}
