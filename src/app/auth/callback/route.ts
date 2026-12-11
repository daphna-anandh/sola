import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");

  const isReset = url.searchParams.get("next") === "/reset-password";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(isReset ? "/reset-password" : "/dashboard", url.origin));
    }
  }

  return NextResponse.redirect(new URL(isReset ? "/forgot-password?error=link" : "/login?error=confirmation", url.origin));
}
