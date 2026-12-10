import type { Trip, TripInput } from "../types/trip";

const DAY = 86_400_000;
const toDay = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;

export function localToday(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Number of days in the trip, counting both ends. */
export const duration = (start: string, end: string) => toDay(end) - toDay(start) + 1;

export const daysUntil = (date: string, today: string) => toDay(date) - toDay(today);

export type Status = "Planning" | "Upcoming" | "Ongoing" | "Completed" | "Archived";

/** "Upcoming" means the trip starts within 30 days. */
export function status(trip: Trip, today: string): Status {
  if (trip.archived) return "Archived";
  if (trip.endDate < today) return "Completed";
  if (trip.startDate <= today) return "Ongoing";
  return daysUntil(trip.startDate, today) <= 30 ? "Upcoming" : "Planning";
}

export function countdown(trip: Trip, today: string) {
  const until = daysUntil(trip.startDate, today);
  if (until > 0) return `${until} ${until === 1 ? "day" : "days"} to go`;
  if (trip.endDate < today) return "Trip finished";
  return `Day ${1 - until} of ${duration(trip.startDate, trip.endDate)}`;
}

export function overlapping(trip: Trip, all: Trip[]) {
  return all.filter(
    (o) => o.id !== trip.id && !o.archived && o.startDate <= trip.endDate && o.endDate >= trip.startDate,
  );
}

export function validate(t: TripInput): string[] {
  const errors: string[] = [];
  if (!t.name.trim()) errors.push("Give your trip a name.");
  if (!t.destinations.some((d) => d.trim())) errors.push("Add at least one destination.");
  if (!t.startDate || !t.endDate) errors.push("Pick a start and end date.");
  else if (t.endDate < t.startDate) errors.push("The end date can't be before the start date.");
  if (t.budget !== null && !(t.budget >= 0)) errors.push("Budget can't be negative.");
  return errors;
}
