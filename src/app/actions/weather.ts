"use server";

import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DestinationWeather } from "@/lib/weather";

const geo = z.object({ results: z.array(z.object({ name: z.string(), country: z.string().optional(), admin1: z.string().optional(), latitude: z.number(), longitude: z.number() })).optional() });
const nums = z.array(z.number().nullable());
const forecast = z.object({
  current: z.object({ time: z.string(), temperature_2m: z.number(), relative_humidity_2m: z.number().nullable().optional(), weather_code: z.number(), wind_speed_10m: z.number().nullable().optional() }),
  daily: z.object({ time: z.array(z.string()), weather_code: nums, temperature_2m_max: nums, temperature_2m_min: nums, precipitation_probability_max: nums.optional() }),
});

/** Weather for each of a trip's destinations from Open-Meteo (free, no key). Never invents days the service doesn't forecast. */
export async function getWeather(tripId: unknown): Promise<{ weather: DestinationWeather[]; error?: string }> {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const id = z.uuid().safeParse(tripId);
  if (typeof claims?.claims?.sub !== "string" || !id.success) return { weather: [], error: "Please log in again." };
  const { data: trip } = await supabase.from("trips").select("id").eq("id", id.data).maybeSingle();
  if (!trip) return { weather: [], error: "That trip couldn't be found." };
  const { data: dests } = await supabase.from("destinations").select("name,position").eq("trip_id", id.data).order("position");
  const names = (dests ?? []).map((d) => d.name).filter(Boolean).slice(0, 5);
  if (!names.length) return { weather: [], error: "This trip has no destinations yet." };

  const geoBase = process.env.OPEN_METEO_GEOCODING_BASE ?? "https://geocoding-api.open-meteo.com";
  const apiBase = process.env.OPEN_METEO_BASE ?? "https://api.open-meteo.com";
  const opts = { signal: AbortSignal.timeout(8000), next: { revalidate: 1800 } } as const;

  const weather: DestinationWeather[] = [];
  const missing: string[] = [];
  await Promise.all(names.map(async (name, i) => {
    try {
      const g = geo.safeParse(await (await fetch(`${geoBase}/v1/search?count=1&language=en&name=${encodeURIComponent(name)}`, opts)).json());
      const hit = g.success ? g.data.results?.[0] : undefined;
      if (!hit) { missing.push(name); return; }
      const url = `${apiBase}/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&timezone=auto&forecast_days=16`
        + "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m"
        + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max";
      const res = await fetch(url, opts);
      const f = forecast.safeParse(await res.json());
      if (!res.ok || !f.success) { missing.push(name); return; }
      const d = f.data.daily;
      weather[i] = {
        destination: name,
        place: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
        current: { temp: f.data.current.temperature_2m, humidity: f.data.current.relative_humidity_2m ?? null, code: f.data.current.weather_code, wind: f.data.current.wind_speed_10m ?? null, time: f.data.current.time },
        days: d.time.flatMap((date, k) => d.temperature_2m_max[k] === null || d.temperature_2m_min[k] === null ? [] : [{
          date, code: d.weather_code[k] ?? 0, max: d.temperature_2m_max[k]!, min: d.temperature_2m_min[k]!, rain: d.precipitation_probability_max?.[k] ?? null,
        }]),
      };
    } catch {
      missing.push(name);
    }
  }));
  const ok = weather.filter(Boolean);
  if (!ok.length) return { weather: [], error: "The weather service isn't reachable right now. Please retry in a moment." };
  return { weather: ok, ...(missing.length ? { error: `Couldn't find weather for: ${missing.join(", ")}.` } : {}) };
}
