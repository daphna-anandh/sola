import { z } from "zod";

export const moods = ["Amazing", "Happy", "Calm", "Tired", "Low"] as const;
export const moodIcons: Record<(typeof moods)[number], string> = {
  Amazing: "🤩", Happy: "😊", Calm: "😌", Tired: "🥱", Low: "😔",
};

export const prompts = [
  ["bestPart", "best_part", "What was the best part of today?"],
  ["surprise", "surprise", "What surprised you?"],
  ["discovery", "discovery", "What did you discover?"],
  ["doAgain", "do_again", "What would you do again?"],
  ["remember", "remember", "What do you want to remember?"],
] as const;

const long = z.string().trim().max(2000);

export const entrySchema = z.strictObject({
  id: z.uuid().optional(),
  tripId: z.uuid(),
  date: z.iso.date("Choose the day first."),
  title: z.string().trim().max(120),
  body: z.string().trim().max(20000),
  mood: z.enum(["", ...moods]),
  favouriteMoment: long,
  location: z.string().trim().max(200),
  bestPart: long, surprise: long, discovery: long, doAgain: long, remember: long,
  draft: z.boolean(),
});
export type EntryInput = z.infer<typeof entrySchema>;
export type Entry = Omit<EntryInput, "id" | "tripId"> & { id: string; mine: boolean };

/** A mood or a date alone isn't an entry yet. */
export const hasWriting = (e: Pick<EntryInput, "title" | "body" | "favouriteMoment" | "bestPart" | "surprise" | "discovery" | "doAgain" | "remember">) =>
  [e.title, e.body, e.favouriteMoment, e.bestPart, e.surprise, e.discovery, e.doAgain, e.remember].some((t) => t.trim() !== "");

/** Entries arrive oldest first; group them by day, keeping that order. */
export function byDay(entries: Entry[]): [string, Entry[]][] {
  const days = new Map<string, Entry[]>();
  for (const e of entries) days.set(e.date, [...(days.get(e.date) ?? []), e]);
  return [...days].sort(([a], [b]) => a.localeCompare(b));
}
