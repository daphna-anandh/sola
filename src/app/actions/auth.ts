"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import {
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/config";
import { parseOAuthProvider } from "@/lib/auth-providers";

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
    (process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "")) ||
    // Vercel provides the production domain itself, so sign-up works without setting anything.
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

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

export async function signInWithProvider(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const provider = parseOAuthProvider(formData.get("provider"));
  if (!provider) return { error: "That sign-in option isn't available." };

  const site = getSiteUrl();
  if ("error" in site) return { error: site.error };

  let providerUrl: string;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: new URL("/auth/callback", site.url).toString() },
    });
    if (error || !data.url) {
      console.error("OAuth sign-in failed to start", provider, error?.code);
      return { error: "We couldn't start that sign-in. Try again, or use your email instead." };
    }
    providerUrl = data.url;
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) return { error: error.message };
    throw error;
  }

  // redirect() throws, so it stays outside the try block.
  redirect(providerUrl);
}

export async function signOut(): Promise<{ error?: string }> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return error ? { error: "We couldn't log you out. Please retry." } : {};
}

export async function requestPasswordReset(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signInSchema.shape.email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address." };

  const site = getSiteUrl();
  if ("error" in site) return { error: site.error };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
      redirectTo: new URL("/auth/callback?next=/reset-password", site.url).toString(),
    });
    if (error) {
      console.error("Password reset request failed", error.code);
      return { error: "We couldn't send the email right now. Wait a while and try again." };
    }
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) return { error: error.message };
    throw error;
  }

  // Same wording whether or not the account exists.
  return { notice: "If that email has an account, a reset link is on its way. Open it in this browser." };
}

export async function updatePassword(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.shape.password.safeParse(formData.get("password"));
  if (!parsed.success) return { error: "Use a password with at least 8 characters." };

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    if (error) {
      return { error: "We couldn't change your password. Try a different one, or request a new reset link." };
    }
    await supabase.auth.signOut({ scope: "others" });
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) return { error: error.message };
    throw error;
  }

  redirect("/dashboard");
}
