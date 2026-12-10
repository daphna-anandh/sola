"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/config";

const reviewSchema = z.strictObject({
  tripId: z.string().uuid(),
  action: z.enum(["accepted", "dismissed"]),
  itemCount: z.number().int().min(0).max(12),
  editedCount: z.number().int().min(0).max(12),
});

export async function logPackingReview(input: unknown): Promise<{ error?: string }> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success || parsed.data.editedCount > parsed.data.itemCount) {
    return { error: "The review details are invalid. Nothing was changed." };
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return { error: "Account authentication isn't configured yet." };
    }
    throw error;
  }

  const { data: authData, error: authError } = await supabase.auth.getClaims();
  if (authError || !authData?.claims?.sub) {
    return { error: "Your session could not be verified. Please sign in again." };
  }

  const { error } = await supabase.rpc("log_ai_packing_review", {
    p_trip_id: parsed.data.tripId,
    p_action: parsed.data.action,
    p_item_count: parsed.data.itemCount,
    p_edited_count: parsed.data.editedCount,
  });
  if (error) {
    console.error("AI packing review log failed", error.code);
    return { error: "AI review history couldn't be saved. Nothing was changed." };
  }

  return {};
}
