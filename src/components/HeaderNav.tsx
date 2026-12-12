import Link from "next/link";
import { connection } from "next/server";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function signedIn() {
  // Reads the session, so this has to wait for a real request.
  await connection();
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getClaims();
    return typeof data?.claims?.sub === "string";
  } catch {
    return false;
  }
}

export async function HeaderNav() {
  return (await signedIn()) ? (
    <>
      <Link href="/dashboard" className="hover:underline">My trips</Link>
      <LogoutButton />
    </>
  ) : (
    <Link href="/login" className="hover:underline">Log in</Link>
  );
}
