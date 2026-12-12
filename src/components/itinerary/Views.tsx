"use client";

import { useState } from "react";
import { byTime, calendarWeeks } from "@/lib/itinerary";
import type { Activity } from "@/types/activity";

type Props = {
  activities: Activity[];
  days: string[];
  dayLabel: (d: string) => string;
  openDay: (date: string) => void;
};

const on = (all: Activity[], date: string) => byTime(all.filter((a) => a.date === date));

export function Timeline({ activities, days, dayLabel, openDay }: Props) {
  return (
    <div className="flex flex-col gap-6">
      {days.map((date, i) => (
        <section key={date}>
          <h2 className="font-serif text-2xl">
            <button type="button" onClick={() => openDay(date)}>Day {i + 1} <span className="text-base text-(--accent)">{dayLabel(date)}</span></button>
          </h2>
          {on(activities, date).length === 0 && <p className="mt-1 text-sm">Nothing planned yet.</p>}
          <ol className="mt-3 border-l-2 border-(--accent)">
            {on(activities, date).map((a) => (
              <li key={a.id} className="flex gap-3 py-2 pl-4">
                <span className="w-14 shrink-0 text-sm font-semibold tabular-nums">{a.start || "Any"}</span>
                <span className="min-w-0 break-words">
                  <span className={a.done ? "line-through opacity-60" : "font-semibold"}>{a.title}</span>
                  <span className="block text-sm">{[a.end && `until ${a.end}`, a.category, a.location].filter(Boolean).join(" · ")}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

export function Week({ activities, days, dayLabel, openDay }: Props) {
  const weeks = calendarWeeks(days[0], days[days.length - 1]);
  const [chosen, setChosen] = useState(0);
  const index = Math.min(chosen, weeks.length - 1);
  return (
    <div>
      <div className="flex items-center justify-between gap-3 font-semibold">
        <button type="button" disabled={index === 0} onClick={() => setChosen(index - 1)} className="disabled:opacity-30">← Previous</button>
        <p>Week {index + 1} of {weeks.length}</p>
        <button type="button" disabled={index === weeks.length - 1} onClick={() => setChosen(index + 1)} className="disabled:opacity-30">Next →</button>
      </div>
      <ol className="mt-4 grid gap-2 md:grid-cols-7">
        {weeks[index].map((date) => {
          const inTrip = days.includes(date);
          return (
            <li key={date} className={`min-w-0 rounded-2xl p-3 ${inTrip ? "bg-white/70" : "opacity-40"}`}>
              {inTrip
                ? <button type="button" onClick={() => openDay(date)} className="text-sm font-semibold underline">{dayLabel(date)}</button>
                : <p className="text-sm">{dayLabel(date)}</p>}
              <ul className="mt-1 flex flex-col gap-1 text-sm break-words">
                {inTrip && on(activities, date).map((a) => (
                  <li key={a.id} className={a.done ? "line-through opacity-60" : ""}>{a.start && <b>{a.start} </b>}{a.title}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Calendar({ activities, days, dayLabel, openDay }: Props) {
  return (
    <div>
      <div aria-hidden className="grid grid-cols-7 gap-1 text-center text-xs font-semibold">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {calendarWeeks(days[0], days[days.length - 1]).flat().map((date) => {
          const inTrip = days.includes(date);
          const count = inTrip ? on(activities, date).length : 0;
          const day = Number(date.slice(8));
          return (
            <button key={date} type="button" disabled={!inTrip} onClick={() => openDay(date)}
              aria-label={`${dayLabel(date)}, ${count} ${count === 1 ? "activity" : "activities"}`}
              className="flex aspect-square flex-col items-center justify-center rounded-xl bg-white/70 text-sm disabled:bg-transparent disabled:opacity-30">
              <span className="font-semibold">{day}</span>
              {day === 1 && <span className="text-[0.65rem]">{new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })}</span>}
              {count > 0 && <span className="mt-0.5 rounded-full bg-(--primary) px-1.5 text-xs text-(--on-primary)">{count}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm">Tap a day to plan it.</p>
    </div>
  );
}
