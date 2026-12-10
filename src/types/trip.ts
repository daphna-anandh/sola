import type { ThemeId } from "@/config/themes";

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

export type Trip = TripInput & { id: string; archived: boolean };
