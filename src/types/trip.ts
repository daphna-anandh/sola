import type { ThemeId } from "@/config/themes";
import type { Activity } from "./activity";
import type { PackingItem } from "./packing";

export type TripInput = {
  name: string;
  destinations: string[];
  startDate: string; // YYYY-MM-DD
  endDate: string;
  travellers: "solo" | "group";
  theme: ThemeId;
  cover: string; // image data URL, "" for the theme's default cover
  budget: number | null;
  currency: string;
  description: string;
};

export type Trip = TripInput & {
  id: string;
  archived: boolean;
  version?: number; // set by the database; undefined until first saved
  activities?: Activity[];
  packing?: PackingItem[];
};
