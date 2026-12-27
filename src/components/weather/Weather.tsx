"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getWeather } from "@/app/actions/weather";
import { themes } from "@/config/themes";
import { useTrips } from "@/lib/store";
import { coverage, describeCode, type DestinationWeather } from "@/lib/weather";
import { themeVars } from "../ThemePreview";

const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const deg = (n: number) => `${Math.round(n)}°`;

export function Weather() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [data, setData] = useState<DestinationWeather[] | null>(null);
  const [error, setError] = useState("");
  // Bumping this reloads the forecast.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    getWeather(tripId).then(
      (result) => { if (!live) return; setData(result.weather); setError(result.error ?? ""); },
      () => { if (!live) return; setData((d) => d ?? []); setError("The weather couldn't be loaded. Check your connection and retry."); },
    );
    return () => { live = false; };
  }, [tripId, version]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !data) return <p role="status" className="p-10 text-center">Loading the weather…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }
  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Weather {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={() => setVersion((v) => v + 1)}>Retry</button>
          </div>
        )}
        {data.map((w) => {
          const c = coverage(trip.startDate, trip.endDate, w.days);
          const now = w.current ? describeCode(w.current.code) : null;
          return (
            <section key={w.destination} aria-label={`Weather in ${w.destination}`} className="rounded-3xl bg-white/80 p-5">
              <h2 className="font-serif text-2xl">{w.destination}</h2>
              <p className="text-sm">Forecast for {w.place}, in its local time.</p>
              {w.current && now && (
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
                  <p className="text-5xl" aria-hidden>{now.icon}</p>
                  <div>
                    <p className="text-3xl font-semibold">{deg(w.current.temp)}C <span className="text-base font-normal">{now.label}</span></p>
                    <p className="text-sm">Right now{w.current.humidity !== null && ` · humidity ${Math.round(w.current.humidity)}%`}{w.current.wind !== null && ` · wind ${Math.round(w.current.wind)} km/h`}</p>
                  </div>
                </div>
              )}
              <h3 className="mt-4 font-semibold">Your trip days</h3>
              {c.covered.length > 0 ? (
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {c.covered.map((d) => {
                    const info = describeCode(d.code);
                    return (
                      <li key={d.date} className="rounded-2xl bg-white p-3 text-center">
                        <p className="text-sm font-semibold">{dayLabel(d.date)}</p>
                        <p aria-hidden className="text-3xl">{info.icon}</p>
                        <p className="text-sm">{info.label}</p>
                        <p className="font-semibold">{deg(d.max)} / {deg(d.min)}</p>
                        {d.rain !== null && <p className="text-sm">🌧 {Math.round(d.rain)}% chance</p>}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-sm">No forecast covers your trip dates yet.</p>
              )}
              {c.later > 0 && (
                <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  {c.later} {c.later === 1 ? "day" : "days"} of your trip {c.later === 1 ? "is" : "are"} beyond the forecast, which reaches {c.lastDate ? dayLabel(c.lastDate) : "today"}. Check back closer to the trip. Nothing is guessed.
                </p>
              )}
              {c.passed > 0 && <p className="mt-2 text-sm">{c.passed} {c.passed === 1 ? "day" : "days"} of your trip {c.passed === 1 ? "has" : "have"} already passed, so {c.passed === 1 ? "it isn't" : "they aren't"} shown.</p>}
              {c.covered.length > 0 && <p className="mt-2 text-sm">Forecast for {dayLabel(c.covered[0].date)} to {dayLabel(c.covered[c.covered.length - 1].date)}. Forecasts change, so check again before you pack.</p>}
            </section>
          );
        })}
        <p className="text-sm">Weather data by <a className="underline" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>.</p>
      </main>
    </div>
  );
}
