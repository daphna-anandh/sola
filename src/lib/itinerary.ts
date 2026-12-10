import type { Activity } from "../types/activity";

export function tripDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let t = Date.parse(`${start}T00:00:00Z`); t <= Date.parse(`${end}T00:00:00Z`); t += 86_400_000) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
}

export const outOfRange = (all: Activity[], start: string, end: string) =>
  all.filter((a) => a.date < start || a.date > end);

/** Swaps an activity with its neighbour on the same day. */
export function move(all: Activity[], id: string, step: -1 | 1): Activity[] {
  const from = all.findIndex((a) => a.id === id);
  if (from < 0) return all;
  const sameDay = all.map((a, i) => (a.date === all[from].date ? i : -1)).filter((i) => i >= 0);
  const to = sameDay[sameDay.indexOf(from) + step];
  if (to === undefined) return all;
  const next = [...all];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function validateActivity(a: Pick<Activity, "title" | "start" | "end" | "cost">): string[] {
  const errors: string[] = [];
  if (!a.title.trim()) errors.push("Give the activity a name.");
  if (a.start && a.end && a.end < a.start) errors.push("End time can't be before start time.");
  if (a.cost !== null && !(a.cost >= 0)) errors.push("Cost can't be negative.");
  return errors;
}
