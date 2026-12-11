import { z } from "zod";
import { themeIds } from "../config/themes/index.ts";
import { categories as activityCategories } from "../types/activity.ts";
import { packingCategories } from "../types/packing.ts";

const activitySchema = z.strictObject({
  id: z.uuid(),
  date: z.iso.date(),
  title: z.string().trim().min(1).max(120),
  category: z.enum(activityCategories),
  start: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  end: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  description: z.string().max(4000),
  location: z.string().max(300),
  address: z.string().max(500),
  cost: z.number().finite().min(0).nullable(),
  bookingRef: z.string().max(200),
  notes: z.string().max(4000),
  done: z.boolean(),
}).refine((activity) =>
  !activity.start || !activity.end || activity.end >= activity.start,
{
  path: ["end"],
  error: "End time can't be before start time.",
});

const packingItemSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  category: z.enum(packingCategories),
  quantity: z.number().int().min(1).max(1_000_000),
  notes: z.string().max(4000),
  important: z.boolean(),
  packed: z.boolean(),
});

export const tripInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  destinations: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  travellers: z.enum(["solo", "group"]),
  theme: z.enum(themeIds),
  cover: z.string().max(800_000).refine(
    (cover) => cover === "" || /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(cover),
    "Choose a supported cover image.",
  ),
  budget: z.number().finite().min(0).nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  description: z.string().max(4000),
}).refine((trip) => trip.endDate >= trip.startDate, {
  path: ["endDate"],
  error: "The end date can't be before the start date.",
});

export const tripSchema = tripInputSchema.extend({
  id: z.uuid(),
  archived: z.boolean(),
  version: z.number().int().positive().optional(),
  activities: z.array(activitySchema).max(1000).optional(),
  packing: z.array(packingItemSchema).max(1000).optional(),
});

export type ValidatedTrip = z.infer<typeof tripSchema>;
