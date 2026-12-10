import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/config";
import {
  packingAIFormatSchema,
  packingAIRequestSchema,
  packingAIResponseSchema,
  packingPreferenceOptions,
} from "@/lib/ai/packing";

const systemPrompt = `Create practical packing-list suggestions. Use only the trip duration, activity categories, and selected preferences provided. Do not infer or request a destination, identity, medical details, or document/payment information. Do not provide legal or medical advice. Return a concise reason for each suggestion.`;

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  if (rawBody.length > 8_000) {
    return NextResponse.json({ error: "The request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Send valid JSON to request suggestions." }, { status: 400 });
  }

  const parsedInput = packingAIRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json({ error: "Trip details are invalid. Review them and try again." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return NextResponse.json({ error: "Account authentication isn't configured yet." }, { status: 503 });
    }
    throw error;
  }

  const { data: authData, error: authError } = await supabase.auth.getClaims();
  if (authError || !authData?.claims?.sub) {
    return NextResponse.json({ error: "Your session could not be verified. Please sign in again." }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "AI suggestions are not configured yet. You can use the starter list instead." },
      { status: 503 },
    );
  }

  const { data: allowed, error: rateLimitError } = await supabase.rpc(
    "reserve_ai_packing_request",
    { p_trip_id: parsedInput.data.tripId },
  );
  if (rateLimitError) {
    console.error("AI packing rate-limit check failed", rateLimitError.code);
    return NextResponse.json(
      { error: "AI packing setup is incomplete. Apply the included Supabase migration, then try again." },
      { status: 503 },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { error: "You've reached the AI suggestion limit. Try again in about an hour, or use starter suggestions." },
      { status: 429 },
    );
  }

  const input = parsedInput.data;
  const preferenceLabels = input.preferences.map(
    (value) => packingPreferenceOptions.find((option) => option.value === value)?.label ?? value,
  );
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, maxRetries: 1, timeout: 20_000 });

  try {
    const response = await client.responses.parse({
      model: "gpt-5-nano",
      store: false,
      max_output_tokens: 1_500,
      input: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: JSON.stringify({
            tripDurationDays: input.durationDays,
            activityCategories: input.activityCategories,
            packingPreferences: preferenceLabels,
          }),
        },
      ],
      text: {
        format: zodTextFormat(packingAIFormatSchema, "packing_suggestions"),
      },
    });

    const parsedResponse = packingAIResponseSchema.safeParse(response.output_parsed);
    if (!parsedResponse.success) {
      return NextResponse.json(
        { error: "The AI response didn't match the packing-list format. Please retry or use starter suggestions." },
        { status: 502 },
      );
    }

    return NextResponse.json({ suggestions: parsedResponse.data.suggestions });
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      console.error("OpenAI packing generation failed", error.status);
      return NextResponse.json(
        { error: "The AI service couldn't respond. Retry, or use the starter suggestions instead." },
        { status: 503 },
      );
    }
    throw error;
  }
}
