import { z } from "zod";

export const currencies = ["INR", "USD", "EUR", "GBP", "JPY", "AED", "SGD", "THB", "IDR", "AUD"] as const;

const note = z.string().trim().max(500);

export const profileSchema = z.strictObject({
  displayName: z.string().trim().min(2, "Your name needs 2 to 80 characters.").max(80),
  username: z.string().trim().regex(/^([a-zA-Z0-9_]{3,30})?$/, "Usernames are 3 to 30 letters, numbers or underscores."),
  homeCurrency: z.enum(currencies),
  unitSystem: z.enum(["metric", "imperial"]),
  travel: note,
  dietary: note,
  accessibility: note,
});

export type Profile = z.infer<typeof profileSchema>;
