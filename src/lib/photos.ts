import { z } from "zod";

export type Photo = {
  id: string;
  url: string; // short-lived signed links from private storage
  downloadUrl: string;
  takenOn: string; // YYYY-MM-DD, "" when unknown
  addedOn: string; // YYYY-MM-DD the file was uploaded
  caption: string;
  tags: string[];
  favourite: boolean;
  placeId: string;
  entryId: string;
  activityId: string;
  albumId: string;
};
export type Album = { id: string; name: string };

/** "sun, Sea ,sun" → ["sun", "sea"]: lower-case, trimmed, no repeats, at most 10. */
export function parseTags(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[,#\n]/)) {
    const tag = raw.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 30);
    if (tag && !out.includes(tag)) out.push(tag);
  }
  return out.slice(0, 10);
}

export const photoUpdateSchema = z.strictObject({
  id: z.uuid(),
  takenOn: z.union([z.iso.date(), z.literal("")]),
  caption: z.string().trim().max(500),
  tags: z.array(z.string().trim().min(1).max(30)).max(10),
  favourite: z.boolean(),
  placeId: z.union([z.uuid(), z.literal("")]),
  entryId: z.union([z.uuid(), z.literal("")]),
  activityId: z.union([z.uuid(), z.literal("")]),
  albumId: z.union([z.uuid(), z.literal("")]),
});

export type PhotoView = "grid" | "timeline" | "albums" | "favourites";

/** The date a photo belongs to on the timeline: when it was taken, else when it was added. */
export const photoDate = (p: Pick<Photo, "takenOn" | "addedOn">) => p.takenOn || p.addedOn;

export function groupByDate<T extends Pick<Photo, "takenOn" | "addedOn">>(photos: T[]): { date: string; photos: T[] }[] {
  const map = new Map<string, T[]>();
  for (const p of photos) map.set(photoDate(p), [...(map.get(photoDate(p)) ?? []), p]);
  return [...map.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, list]) => ({ date, photos: list }));
}
