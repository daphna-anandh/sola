import type { PlaceCategory } from "./places.ts";

export const travelModes = ["foot", "bike", "car"] as const;
export type TravelMode = (typeof travelModes)[number];
export const modeLabels: Record<TravelMode, string> = { foot: "🚶 Walk", bike: "🚲 Bike", car: "🚗 Drive" };

/** The wishlist type a pinned itinerary activity is saved as. */
export const placeCategoryFor: Record<string, PlaceCategory> = {
  Sightseeing: "Attractions", Restaurants: "Restaurants", Shopping: "Shopping", Adventure: "Adventure",
  "Beach activities": "Beaches", Museums: "Museums", Nightlife: "Nightlife", Relaxation: "Nature",
  Transportation: "Attractions", Accommodation: "Hotels", Other: "Attractions",
};

type Stoppable = { start: string };

/** A day's stops in the order they happen: by start time, with untimed ones after, each group keeping its listed order. */
export function orderDay<T extends Stoppable>(activities: T[]): T[] {
  return activities
    .map((a, i) => ({ a, i }))
    .sort((x, y) => {
      if (!x.a.start !== !y.a.start) return x.a.start ? -1 : 1;
      return x.a.start === y.a.start ? x.i - y.i : x.a.start < y.a.start ? -1 : 1;
    })
    .map((x) => x.a);
}

export function formatKm(km: number) {
  return km < 1 ? `${Math.round(km * 1000 / 10) * 10} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function formatMinutes(min: number) {
  const m = Math.max(1, Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** Keeps at most `max` points of a long route line, always including the first and last. */
export function thin<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points;
  const out: T[] = [];
  const step = (points.length - 1) / (max - 1);
  for (let i = 0; i < max; i++) out.push(points[Math.round(i * step)]);
  return out;
}
