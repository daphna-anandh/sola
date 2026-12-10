export const categories = [
  "Sightseeing", "Restaurants", "Shopping", "Adventure", "Beach activities", "Museums",
  "Nightlife", "Relaxation", "Transportation", "Accommodation", "Other",
] as const;

export type Activity = {
  id: string;
  date: string; // YYYY-MM-DD, local to the destination
  title: string;
  category: (typeof categories)[number];
  start: string; // HH:MM or ""
  end: string;
  description: string;
  location: string;
  address: string;
  cost: number | null; // in the trip's currency
  bookingRef: string;
  notes: string;
  done: boolean;
};
