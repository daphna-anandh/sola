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

/** Where a dragged activity lands: on another activity (takes its place) or on a day (goes last). */
export function drop(all: Activity[], id: string, over: string): Activity[] {
  const from = all.findIndex((a) => a.id === id);
  if (from < 0 || over === id) return all;
  const moved = all[from];
  const rest = all.filter((a) => a.id !== id);
  if (over.startsWith("day:")) {
    const date = over.slice(4);
    return date === moved.date ? all : [...rest, { ...moved, date }];
  }
  const to = all.findIndex((a) => a.id === over);
  if (to < 0) return all;
  const target = all[to];
  // Dragging down within a day lands after the target; otherwise before it.
  const at = target.date === moved.date ? to : rest.findIndex((a) => a.id === over);
  rest.splice(at, 0, { ...moved, date: target.date });
  return rest;
}

/** Earliest first; activities without a start time go last, in their planned order. */
export const byTime = (list: Activity[]) =>
  [...list].sort((a, b) => (a.start || "99:99").localeCompare(b.start || "99:99"));

/** Whole Monday-to-Sunday weeks that cover the trip. */
export function calendarWeeks(start: string, end: string): string[][] {
  const weekday = (d: string) => (new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7;
  const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const days = tripDays(shift(start, -weekday(start)), shift(end, 6 - weekday(end)));
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}
