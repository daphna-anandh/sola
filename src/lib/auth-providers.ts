export const oauthProviders = ["google", "apple"] as const;
export type OAuthProvider = (typeof oauthProviders)[number];

/** Only providers we've deliberately enabled may reach Supabase; anything else is rejected. */
export function parseOAuthProvider(value: unknown): OAuthProvider | null {
  return typeof value === "string" && (oauthProviders as readonly string[]).includes(value)
    ? (value as OAuthProvider)
    : null;
}
