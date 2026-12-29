import { z } from "zod";

import { currencies } from "./budget";
import { cuisines, diets, features } from "./food";

export { currencies };

const note = z.string().trim().max(500);

export const profileSchema = z.strictObject({
  displayName: z.string().trim().min(2, "Your name needs 2 to 80 characters.").max(80),
  username: z.string().trim().regex(/^([a-zA-Z0-9_]{3,30})?$/, "Usernames are 3 to 30 letters, numbers or underscores."),
  homeCurrency: z.enum(currencies),
  unitSystem: z.enum(["metric", "imperial"]),
  diets: z.array(z.enum(diets)).max(diets.length),
  cuisines: z.array(z.enum(cuisines)).max(cuisines.length),
  features: z.array(z.enum(features)).max(features.length),
  dietary: note, // allergies and anything else about food, in the person's own words
  accessibility: note,
});

export type Profile = z.infer<typeof profileSchema>;
