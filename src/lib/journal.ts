import { z } from "zod";

export const moods = ["Happy", "Excited", "Peaceful", "Grateful", "Tired", "Adventurous", "Nostalgic", "Romantic"] as const;
export const moodIcons: Record<(typeof moods)[number], string> = {
  Happy: "😊", Excited: "🤩", Peaceful: "😌", Grateful: "🙏", Tired: "😴", Adventurous: "🧗", Nostalgic: "🥹", Romantic: "💕",
};

/** Optional writing prompts. None is required. */
export const prompts = [
  { key: "bestPart", label: "What was the best part of today?" },
  { key: "surprise", label: "What surprised you?" },
  { key: "discovery", label: "What did you discover?" },
  { key: "doAgain", label: "What would you do again?" },
  { key: "remember", label: "What do you want to remember?" },
] as const;

export type Entry = {
  id: string;
  date: string;
  title: string;
  body: string;
  mood: "" | (typeof moods)[number];
  favouriteMoment: string;
  location: string;
  bestPart: string;
  surprise: string;
  discovery: string;
  doAgain: string;
  remember: string;
  status: "draft" | "published";
  mine: boolean; // written by the signed-in person
};

const long = z.string().trim().max(2000);
export const entrySchema = z.strictObject({
  id: z.uuid().optional(),
  tripId: z.uuid(),
  date: z.iso.date(),
  title: z.string().trim().max(120),
  body: z.string().max(20000),
  mood: z.enum(["", ...moods]),
  favouriteMoment: z.string().trim().max(1000),
  location: z.string().trim().max(200),
  bestPart: long, surprise: long, discovery: long, doAgain: long, remember: long,
  status: z.enum(["draft", "published"]),
}).refine((e) => e.status === "draft" || e.title !== "" || e.body.trim() !== "" || e.bestPart !== "" || e.favouriteMoment !== "",
  { message: "Write a title or something about the day before publishing. You can save it as a draft instead.", path: ["body"] });

export const memorySchema = z.strictObject({
  id: z.uuid().optional(),
  tripId: z.uuid(),
  date: z.union([z.iso.date(), z.literal("")]),
  title: z.string().trim().min(1, "Give the memory a title.").max(120),
  note: z.string().trim().max(2000),
});
export type Memory = { id: string; date: string; title: string; note: string };
