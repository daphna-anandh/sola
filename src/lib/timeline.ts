// Combines everything that happened on each trip day. Pure, so it can be tested without the app.
export type TimelineInput = {
  tripStart: string;
  tripEnd: string;
  activities: { id: string; date: string; title: string; start: string; done: boolean; location: string }[];
  places: { id: string; name: string; planDate: string; visited: boolean; category: string }[];
  entries: { id: string; date: string; title: string; body: string; mood: string; favouriteMoment: string; status: string }[];
  photos: { id: string; takenOn: string; addedOn: string; caption: string; url: string; favourite: boolean }[];
  memories: { id: string; date: string; title: string; note: string }[];
  expenses: { id: string; spentOn: string | null; title: string; kind: string; convertedAmount: number }[];
};
export type TimelineOptions = { includePlanned: boolean; includeExpenses: boolean };

export type TimelineDay<I extends TimelineInput = TimelineInput> = {
  date: string;
  activities: I["activities"];
  places: I["places"];
  entries: I["entries"];
  photos: I["photos"];
  memories: I["memories"];
  expenses: I["expenses"];
};

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * One entry per day, in date order. Every trip day appears even when empty, and days outside the trip appear
 * if something (a photo, say) belongs to them. Things with no date are returned separately, never guessed into a day.
 */
export function buildTimeline<I extends TimelineInput>(input: I, options: TimelineOptions) {
  const days = new Map<string, TimelineDay<I>>();
  const day = (date: string) => {
    let d = days.get(date);
    if (!d) { d = { date, activities: [], places: [], entries: [], photos: [], memories: [], expenses: [] } as TimelineDay<I>; days.set(date, d); }
    return d;
  };
  for (let d = input.tripStart, i = 0; d <= input.tripEnd && i < 400; d = addDays(d, 1), i++) day(d);

  const undated = { places: [] as I["places"], memories: [] as I["memories"] };
  for (const a of input.activities) if (a.date && (a.done || options.includePlanned)) day(a.date).activities.push(a);
  for (const p of input.places) {
    if (!p.visited) continue;
    if (p.planDate) day(p.planDate).places.push(p); else undated.places.push(p);
  }
  for (const e of input.entries) if (e.date) day(e.date).entries.push(e);
  for (const p of input.photos) day(p.takenOn || p.addedOn).photos.push(p);
  for (const m of input.memories) if (m.date) day(m.date).memories.push(m); else undated.memories.push(m);
  if (options.includeExpenses) for (const x of input.expenses) if (x.kind === "actual" && x.spentOn) day(x.spentOn).expenses.push(x);

  const sorted = [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const d of sorted) d.activities = [...d.activities].sort((a, b) => (!a.start !== !b.start ? (a.start ? -1 : 1) : a.start < b.start ? -1 : a.start > b.start ? 1 : 0)) as I["activities"];
  return { days: sorted, undated };
}

export const dayHasContent = (d: TimelineDay) =>
  d.activities.length + d.places.length + d.entries.length + d.photos.length + d.memories.length + d.expenses.length > 0;
