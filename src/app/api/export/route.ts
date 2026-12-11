import { NextResponse } from "next/server";
import { listTripsAction } from "@/app/actions/trips";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  const [profile, events, trips] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", data.user.id).maybeSingle(),
    supabase.from("ai_packing_events").select("trip_id,event,item_count,edited_count,created_at"),
    listTripsAction(),
  ]);
  // A partial file would look complete, so fail instead.
  if (profile.error || events.error || trips.error) {
    return NextResponse.json({ error: "Your data couldn't be gathered. Please retry." }, { status: 500 });
  }

  const body = {
    exportedAt: new Date().toISOString(),
    email: data.user.email,
    profile: profile.data,
    trips: trips.trips,
    aiPackingEvents: events.data,
  };
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": 'attachment; filename="sola-data.json"',
      "cache-control": "no-store",
    },
  });
}
