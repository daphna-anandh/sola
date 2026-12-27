import { z } from "zod";

export const placeCategories = [
  "Restaurants", "Cafes", "Beaches", "Hotels", "Shopping", "Attractions", "Museums", "Nightlife", "Nature", "Adventure",
] as const;
export type PlaceCategory = (typeof placeCategories)[number];

export const categoryIcons: Record<PlaceCategory, string> = {
  Restaurants: "🍽️", Cafes: "☕", Beaches: "🏖️", Hotels: "🛏️", Shopping: "🛍️",
  Attractions: "📸", Museums: "🏛️", Nightlife: "🌙", Nature: "🌿", Adventure: "🧗",
};

/** The itinerary category a saved place becomes when it is added to a day. */
export const activityCategoryFor: Record<PlaceCategory, string> = {
  Restaurants: "Restaurants", Cafes: "Restaurants", Beaches: "Beach activities", Hotels: "Accommodation",
  Shopping: "Shopping", Attractions: "Sightseeing", Museums: "Museums", Nightlife: "Nightlife",
  Nature: "Sightseeing", Adventure: "Adventure",
};

export type Place = {
  id: string;
  name: string;
  category: PlaceCategory;
  address: string;
  lat: number | null;
  lng: number | null;
  website: string;
  notes: string;
  price: string;
  openingHours: string;
  rating: number | null;
  review: string;
  visited: boolean;
  photoUrl: string; // short-lived signed link, "" when there is no photo
  planDate: string; // YYYY-MM-DD or ""
  activityId: string; // "" when not in the itinerary
};

/** Only http(s) links are kept, so a saved "website" can never be a javascript: link. */
export function cleanWebsite(text: string): string | null {
  const t = text.trim();
  if (!t) return "";
  if (/\s/.test(t)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(t) || /^javascript:/i.test(t) ? t : `https://${t}`);
    // A bare word like "cafe" is a name, not a website.
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export const placeSchema = z.strictObject({
  id: z.uuid().optional(),
  tripId: z.uuid(),
  name: z.string().trim().min(1, "Name the place first.").max(120),
  category: z.enum(placeCategories),
  address: z.string().trim().max(500),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
  website: z.string().trim().max(500),
  notes: z.string().trim().max(2000),
  price: z.string().trim().max(60),
  openingHours: z.string().trim().max(300),
  rating: z.number().int().min(1).max(5).nullable(),
  review: z.string().trim().max(2000),
  visited: z.boolean(),
}).refine((p) => (p.lat === null) === (p.lng === null), { message: "Latitude and longitude go together.", path: ["lat"] });

/**
 * Pulls a name (and coordinates, when the link has them) out of a Google Maps style link without fetching anything.
 * Other links just return the link itself as the website.
 */
export function parseLink(text: string): { name: string; lat: number | null; lng: number | null; website: string } | null {
  const website = cleanWebsite(text);
  if (!website) return null;
  const url = new URL(website);
  let name = "";
  let lat: number | null = null;
  let lng: number | null = null;
  const isMaps = /(^|\.)google\.[a-z.]+$/.test(url.hostname) && url.pathname.startsWith("/maps") || url.hostname === "maps.app.goo.gl";
  if (isMaps) {
    const place = url.pathname.match(/\/place\/([^/]+)/);
    if (place) {
      try { name = decodeURIComponent(place[1].replace(/\+/g, " ")); } catch { name = place[1].replace(/\+/g, " "); }
    }
    const at = url.pathname.match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/) ?? url.href.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    if (at) {
      const a = Number(at[1]);
      const b = Number(at[2]);
      if (Math.abs(a) <= 90 && Math.abs(b) <= 180) { lat = a; lng = b; }
    }
    const q = url.searchParams.get("q");
    if (!name && q && !/^-?\d/.test(q)) name = q;
  }
  return { name: name.trim().slice(0, 120), lat, lng, website };
}

const R = 6371;
/** Straight-line distance in km. Not a route: roads and travel time need a routing service. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
