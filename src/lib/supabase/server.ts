import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig, SupabaseConfigurationError } from "./config";

export async function createSupabaseServerClient() {
  // Read cookies first, so Next.js never tries to prerender a page that needs a session.
  const cookieStore = await cookies();

  const config = getSupabaseConfig();
  if (!config) throw new SupabaseConfigurationError();

  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });
}
