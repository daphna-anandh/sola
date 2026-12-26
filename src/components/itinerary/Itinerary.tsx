"use client";

import { closestCorners, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { themes } from "@/config/themes";
import { drop, move, outOfRange, tripDays } from "@/lib/itinerary";
import { updateTrip, useTrips } from "@/lib/store";
import type { Activity } from "@/types/activity";
import { themeVars } from "../ThemePreview";
import { ActivityForm, blankActivity } from "./ActivityForm";
import { DayDropZone, SortableItem } from "./Dnd";
import { Calendar, Timeline, Week } from "./Views";

const views = ["Plan", "Timeline", "Week", "Calendar"] as const;

const dayLabel = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function Itinerary() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  // The activity being added (id "") or edited
  const [draft, setDraft] = useState<Activity | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [view, setView] = useState<(typeof views)[number]>("Plan");
  // Shown while a save is in flight, so a dragged card doesn't jump back.
  const [unsaved, setUnsaved] = useState<Activity[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!state) return <p role="status" className="p-10 text-center">Loading your itinerary…</p>;
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip isn't saved in this browser."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const all = unsaved ?? trip.activities ?? [];
  const days = tripDays(trip.startDate, trip.endDate);
  const stray = outOfRange(all, trip.startDate, trip.endDate);

  async function commit(activities: Activity[], done: string) {
    if (savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setUnsaved(activities);
    try {
      await updateTrip(tripId, { activities });
      setMessage(done);
      return true;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn't save.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
      setUnsaved(null);
    }
  }

  async function save(a: Activity) {
    const old = all.find((x) => x.id === a.id);
    // A new or moved activity goes to the end of its day.
    const next = old && old.date === a.date
      ? all.map((x) => (x.id === a.id ? { ...a, done: x.done } : x))
      : [...all.filter((x) => x.id !== a.id), { ...a, id: a.id || crypto.randomUUID() }];
    const saved = await commit(next, "Activity saved ✨");
    if (saved) setDraft(null);
    return saved;
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over) return;
    const next = drop(all, String(active.id), String(over.id));
    if (next !== all) void commit(next, "");
  }

  function openDay(date: string) {
    setView("Plan");
    // Wait for the plan to be on screen before scrolling to it.
    requestAnimationFrame(() => document.getElementById(`day-${date}`)?.scrollIntoView({ behavior: "smooth" }));
  }

  const form = draft && (
    <ActivityForm key={draft.id || draft.date} initial={draft} days={days} dayLabel={dayLabel}
      currency={trip.currency} onSave={save} onCancel={() => setDraft(null)} />
  );

  const row = (a: Activity, index: number, count: number, handle?: ReactNode) => (
    <>
      {draft?.id === a.id ? form : (
        <div className="rounded-2xl bg-white/70 p-4">
          <div className="flex items-start gap-2">
          <label className="flex min-w-0 flex-1 items-start gap-3">
            <input type="checkbox" className="mt-1.5 size-4" checked={a.done}
              disabled={saving}
              onChange={() => void commit(all.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)), "")} />
            <span className="min-w-0 break-words">
              <span className={`font-semibold ${a.done ? "line-through opacity-60" : ""}`}>{a.title}</span>
              <span className="block text-sm">
                {[a.start && (a.end ? `${a.start} to ${a.end}` : a.start), a.category, a.location, a.cost !== null && `${trip.currency} ${a.cost}`]
                  .filter(Boolean).join(" · ")}
              </span>
              {a.address && <span className="block text-sm">📍 {a.address}</span>}
              {a.bookingRef && <span className="block text-sm">🎫 {a.bookingRef}</span>}
              {a.description && <span className="block text-sm whitespace-pre-wrap">{a.description}</span>}
              {a.notes && <span className="block text-sm whitespace-pre-wrap italic">{a.notes}</span>}
            </span>
          </label>
          {handle}
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-sm font-semibold">
            {count > 1 && (
              <>
                <button disabled={saving || index === 0} aria-label={`Move ${a.title} up`} className="disabled:opacity-30" onClick={() => void commit(move(all, a.id, -1), "")}>↑ Up</button>
                <button disabled={saving || index === count - 1} aria-label={`Move ${a.title} down`} className="disabled:opacity-30" onClick={() => void commit(move(all, a.id, 1), "")}>↓ Down</button>
              </>
            )}
            <button disabled={saving} className="underline disabled:opacity-50" onClick={() => setDraft(a)}>Edit</button>
            <button disabled={saving} className="underline disabled:opacity-50" onClick={() => {
              if (window.confirm(`Delete "${a.title}"?`)) commit(all.filter((x) => x.id !== a.id), "Deleted.");
            }}>Delete</button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Itinerary {theme.motifs[0]}</h1>
        <p role="status" className="sticky top-2 z-10 empty:hidden rounded-xl bg-white p-3 text-[#23414a] shadow">{message}</p>

        <div role="group" aria-label="Itinerary view" className="flex flex-wrap gap-2">
          {views.map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
              className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">
              {v}
            </button>
          ))}
        </div>

        {view === "Timeline" && <Timeline activities={all} days={days} dayLabel={dayLabel} openDay={openDay} />}
        {view === "Week" && <Week activities={all} days={days} dayLabel={dayLabel} openDay={openDay} />}
        {view === "Calendar" && <Calendar activities={all} days={days} dayLabel={dayLabel} openDay={openDay} />}

        {stray.length > 0 && (
          <section className="rounded-2xl border-2 border-dashed border-(--accent) p-4">
            <h2 className="font-semibold">⚠️ Outside your trip dates</h2>
            <p className="mb-3 text-sm">Edit these to move them to a day, or delete them.</p>
            <ul className="flex flex-col gap-3">
              {stray.map((a) => <li key={a.id}>{row(a, 0, 1)}</li>)}
            </ul>
          </section>
        )}

        {view === "Plan" && (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
        {days.map((date, i) => {
          const list = all.filter((a) => a.date === date);
          return (
            <section key={date} id={`day-${date}`} aria-label={`Day ${i + 1}`}>
              <DayDropZone date={date}>
              <h2 className="font-serif text-2xl">Day {i + 1} <span className="text-base text-(--accent)">{dayLabel(date)}</span></h2>
              {list.length === 0 && <p className="mt-1 text-sm">Nothing planned yet.</p>}
              <SortableContext items={list.map((a) => a.id)} strategy={verticalListSortingStrategy}>
                <ol className="mt-3 flex flex-col gap-3">
                  {list.map((a, n) => (
                    <SortableItem key={a.id} id={a.id} title={a.title} disabled={saving || draft !== null}>
                      {(handle) => row(a, n, list.length, handle)}
                    </SortableItem>
                  ))}
                </ol>
              </SortableContext>
              <div className="mt-3">
                {draft && !draft.id && draft.date === date ? form : (
                  <button disabled={saving} className="font-semibold underline disabled:opacity-50" onClick={() => setDraft(blankActivity(date))}>+ Add activity</button>
                )}
              </div>
              </DayDropZone>
            </section>
          );
        })}
        </DndContext>
        )}
      </main>
    </div>
  );
}
