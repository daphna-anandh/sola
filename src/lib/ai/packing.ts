import { z } from "zod";
import { categories as activityCategories } from "../../types/activity.ts";
import { packingCategories } from "../../types/packing.ts";

const preferenceValues = [
  "pack_light",
  "comfort",
  "warm_layers",
  "rain_ready",
  "modest_options",
  "dressier_outfits",
] as const;

export const packingPreferenceOptions = [
  { value: "pack_light", label: "Pack light" },
  { value: "comfort", label: "Prioritize comfort" },
  { value: "warm_layers", label: "Include warm layers" },
  { value: "rain_ready", label: "Prepare for rain" },
  { value: "modest_options", label: "Include modest clothing options" },
  { value: "dressier_outfits", label: "Include dressier outfit options" },
] as const;

export const packingAIRequestSchema = z.strictObject({
  tripId: z.string().uuid(),
  durationDays: z.number().int().min(1).max(365),
  activityCategories: z.array(z.enum(activityCategories)).max(activityCategories.length),
  preferences: z.array(z.enum(preferenceValues)).max(packingPreferenceOptions.length),
});

export const packingSuggestionSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  category: z.enum(packingCategories),
  quantity: z.number().int().min(1).max(20),
  notes: z.string().max(180),
  important: z.boolean(),
  reason: z.string().trim().min(1).max(140),
});

export const packingAIResponseSchema = z.strictObject({
  suggestions: z.array(packingSuggestionSchema).min(1).max(12),
});

export const packingAIFormatSchema = z.strictObject({
  suggestions: z.array(
    z.strictObject({
      name: z.string(),
      category: z.enum(packingCategories),
      quantity: z.number().int(),
      notes: z.string(),
      important: z.boolean(),
      reason: z.string(),
    }),
  ),
});

export type PackingAISuggestion = z.infer<typeof packingSuggestionSchema>;
