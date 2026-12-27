"use client";

import { useState } from "react";
import { getRoute, pinActivity, searchPlaces, type Found, type RouteResult } from "@/app/actions/places";
import { formatKm, formatMinutes, modeLabels, orderDay, travelModes, type TravelMode } from "@/lib/route";
import type { Place } from "@/lib/places";
import type { Activity } from "@/types/activity";
import type { MapRoute } from "./PlaceMap";

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

type Props = {
  tripId: string;
  days: string[];
  activities: Activity[];
  places: Place[];
  onRoute: (route: MapRoute | null) => void;
  onPinned: () => void;
};

/** Plots one itinerary day on the map: stops in time order, real routing between them, and a way to pin stops that have no location yet. */
export function DayRoute({ tripId, days, activities, places, onRoute, onPinned }: Props) {
  const [day, setDay] = useState("");
  const [mode, setMode] = useState<TravelMode>("foot");
  const [result, setResult] = useState<RouteResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [finding, setFinding] = useState<string | null>(null);
  const [found, setFound] = useState<Found[]>([]);
  const [note, setNote] = useState("");

  const stops = orderDay(activities.filter((a) => a.date === day)).map((a) => ({ activity: a, place: places.find((p) => p.activityId === a.id && p.lat !== null && p.lng !== null) }));
  const pinnedStops = stops.filter((s) => s.place);

  function clear() { setResult(null); setError(""); onRoute(null); }

  async function show() {
    setBusy(true);
    setError("");
    try {
      const res = await getRoute(pinnedStops.map((s) => [s.place!.lat!, s.place!.lng!]), mode);
      if (res.route) { setResult(res.route); onRoute({ line: res.route.line, order: pinnedStops.map((s) => s.place!.id) }); }
      else { setResult(null); onRoute(null); setError(res.error ?? "No route."); }
    } catch {
      setResult(null); onRoute(null);
      setError("Routing isn't available right now. Please retry in a moment.");
    }
    setBusy(false);
  }

  async function search(a: Activity) {
    setNote("Searching…");
    setFound([]);
    try {
      const r = await searchPlaces([a.location || a.title, a.address].filter(Boolean).join(" "));
      setFound(r.results);
      setNote(r.error ?? "Pick the right one:");
    } catch {
      setNote("Place search isn't available right now.");
    }
  }

  async function pin(a: Activity, f: Found) {
    setBusy(true);
    try {
      const r = await pinActivity({ tripId, activityId: a.id, date: a.date, title: a.title, activityCategory: a.category, address: f.address, lat: f.lat, lng: f.lng });
      if (r.error) setNote(r.error); else { setFinding(null); setFound([]); setNote(""); clear(); onPinned(); }
    } catch {
      setNote("That couldn't be pinned. Check your connection and retry.");
    }
    setBusy(false);
  }

  return (
    <section aria-label="Day route" className="rounded-3xl bg-white/80 p-4">
      <h2 className="font-serif text-2xl">Plan a day on the map</h2>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select aria-label="Day to map" className={select} value={day} onChange={(e) => { setDay(e.target.value); setFinding(null); clear(); }}>
          <option value="">Choose a day</option>
          {days.map((d) => <option key={d} value={d}>{dayLabel(d)} ({activities.filter((a) => a.date === d).length})</option>)}
        </select>
        <select aria-label="How you'll travel" className={select} value={mode} onChange={(e) => { setMode(e.target.value as TravelMode); clear(); }}>
          {travelModes.map((m) => <option key={m} value={m}>{modeLabels[m]}</option>)}
        </select>
      </div>

      {day && stops.length === 0 && <p className="mt-3 text-sm">Nothing is planned on this day yet. Add activities in the itinerary, or add places to this day from your wishlist.</p>}
      {stops.length > 0 && (
        <ol className="mt-3 flex flex-col gap-2">
          {stops.map(({ activity: a, place }, i) => (
            <li key={a.id} className="rounded-xl bg-white p-3 text-sm">
              <p className="font-semibold break-words">{i + 1}. {a.title}{a.start && ` · ${a.start}`}</p>
              {place ? <p>📍 On the map{place.address ? `: ${place.address}` : ""}</p> : (
                <>
                  <p>Not on the map yet.</p>
                  {finding === a.id ? (
                    <div>
                      <p role="status">{note}</p>
                      <ul className="mt-1 flex flex-col gap-1">
                        {found.map((f, k) => (
                          <li key={k}><button type="button" disabled={busy} className="w-full rounded-xl bg-black/5 px-3 py-2 text-left" onClick={() => void pin(a, f)}>
                            <span className="font-semibold">{f.name}</span><br />{f.address}</button></li>
                        ))}
                      </ul>
                    </div>
                  ) : <button className="font-semibold underline" onClick={() => { setFinding(a.id); void search(a); }}>Find on map</button>}
                </>
              )}
            </li>
          ))}
        </ol>
      )}

      {day && (
        <div className="mt-3">
          {pinnedStops.length < 2
            ? <p className="text-sm">{stops.length > 0 ? "Pin at least two stops on this day to draw a route." : ""}</p>
            : <button disabled={busy} className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary) disabled:opacity-50" onClick={() => void show()}>{busy ? "Working…" : result ? "Refresh route" : "Show route"}</button>}
          {error && <p role="alert" className="mt-2 text-red-800">{error}</p>}
        </div>
      )}

      {result && (
        <div className="mt-3 text-sm">
          <p className="font-semibold">{modeLabels[mode]} total: {formatKm(result.totalKm)}, about {formatMinutes(result.totalMinutes)}</p>
          <ul className="mt-1">
            {result.legs.map((leg, i) => (
              <li key={i}>{i + 1} → {i + 2}: {formatKm(leg.km)}, {formatMinutes(leg.minutes)}</li>
            ))}
          </ul>
          <p className="mt-1">Route and times from OpenStreetMap routing. Real traffic, waiting and opening hours aren&apos;t included.</p>
        </div>
      )}
    </section>
  );
}
