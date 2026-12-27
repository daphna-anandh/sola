"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { deletePlace, destinationPins, listPlaces, savePlace, setPlanned, setVisited } from "@/app/actions/places";
import { themes } from "@/config/themes";
import { activityCategoryFor, categoryIcons, distanceKm, placeCategories, type Place } from "@/lib/places";
import { updateTrip, useTrips } from "@/lib/store";
import type { Activity } from "@/types/activity";
import { themeVars } from "../ThemePreview";
import { DayRoute } from "./DayRoute";
import type { MapRoute, Pin } from "./PlaceMap";
import { PlaceForm } from "./PlaceForm";

const PlaceMap = dynamic(() => import("./PlaceMap"), {
  ssr: false,
  loading: () => <p role="status" className="grid h-96 place-items-center rounded-3xl bg-black/5">Loading the map…</p>,
});

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";

function tripDays(start: string, end: string) {
  const days: string[] = [];
  const d = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (d <= last && days.length < 120) { days.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
  return days;
}
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function Places() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Bumping this reloads the places (retry, or after a change).
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);
  const [view, setView] = useState<"list" | "map">("list");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Place | null>(null);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [dayFor, setDayFor] = useState<Record<string, string>>({});
  const [showDestinations, setShowDestinations] = useState(true);
  const [destinations, setDestinations] = useState<Pin[]>([]);
  const [destNote, setDestNote] = useState("");
  const [route, setRoute] = useState<MapRoute | null>(null);

  useEffect(() => {
    let live = true;
    listPlaces(tripId).then(
      (result) => { if (!live) return; setPlaces(result.places); setError(result.error ?? ""); },
      () => { if (!live) return; setPlaces((c) => c ?? []); setError("Your places couldn't be loaded. Check your connection and retry."); },
    );
    return () => { live = false; };
  }, [tripId, version]);

  useEffect(() => {
    if (view !== "map" || destinations.length > 0) return;
    let live = true;
    destinationPins(tripId).then(
      (r) => { if (!live) return; setDestinations(r.pins); setDestNote(r.error ?? ""); },
      () => { if (live) setDestNote("Your destinations couldn't be placed on the map."); },
    );
    return () => { live = false; };
  }, [view, tripId, destinations.length]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !places) return <p role="status" className="p-10 text-center">Loading your places…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }

  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];
  const days = tripDays(trip.startDate, trip.endDate);
  const shown = places.filter((p) => (!category || p.category === category) && (!status || (status === "visited") === p.visited));
  const pinned = shown.filter((p) => p.lat !== null);
  const unpinned = shown.filter((p) => p.lat === null);
  const near = (p: Place) => p.lat === null || p.lng === null ? 0 :
    places.filter((q) => q.id !== p.id && q.lat !== null && q.lng !== null && distanceKm({ lat: p.lat!, lng: p.lng! }, { lat: q.lat, lng: q.lng }) <= 1).length;

  async function guard(task: () => Promise<{ error?: string } | void>, failure: string) {
    setBusy(true);
    try {
      const result = await task();
      if (result?.error) setError(result.error); else { setError(""); reload(); }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : failure);
    }
    setBusy(false);
  }

  async function save(form: FormData) {
    const raw = JSON.parse(String(form.get("place")));
    form.set("place", JSON.stringify({ ...raw, tripId }));
    const { error: message } = await savePlace(form);
    if (message) return message;
    setAdding(false);
    setEditing(null);
    reload();
  }

  const addToDay = (p: Place, date: string) => guard(async () => {
    const activity: Activity = {
      id: crypto.randomUUID(), date, title: p.name, category: activityCategoryFor[p.category] as Activity["category"],
      start: "", end: "", description: p.notes, location: p.name, address: p.address, cost: null, bookingRef: "", notes: "", done: false,
    };
    await updateTrip(trip.id, { activities: [...(trip.activities ?? []), activity] });
    return setPlanned(p.id, date, activity.id);
  }, "It couldn't be added to that day.");

  const removeFromDay = (p: Place) => guard(async () => {
    await updateTrip(trip.id, { activities: (trip.activities ?? []).filter((a) => a.id !== p.activityId) });
    return setPlanned(p.id, null, null);
  }, "It couldn't be removed from that day.");

  const remove = (p: Place) => {
    if (!window.confirm(`Delete "${p.name}"?${p.activityId ? " Its itinerary entry stays; remove it from the day first if you want it gone." : ""}`)) return;
    return guard(() => deletePlace(p.id), "The place couldn't be deleted.");
  };

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Wishlist {theme.motifs[0]}</h1>
        {error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl bg-red-50 p-4 text-red-800">
            <p>{error}</p><button className="font-semibold underline" onClick={reload}>Retry</button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="View" className="flex gap-2">
            {(["list", "map"] as const).map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => setView(v)}
                className="rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold capitalize aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)">{v}</button>
            ))}
          </div>
          {!adding && !editing && <button className="rounded-full bg-(--primary) px-5 py-2 font-semibold text-(--on-primary)" onClick={() => setAdding(true)}>+ Add place</button>}
        </div>
        {adding && <PlaceForm onSave={save} onCancel={() => setAdding(false)} />}
        {editing && <PlaceForm key={editing.id} initial={editing} onSave={save} onCancel={() => setEditing(null)} />}

        {places.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <select aria-label="Filter by type" className={select} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All types</option>{placeCategories.map((c) => <option key={c} value={c}>{categoryIcons[c]} {c}</option>)}
            </select>
            <select aria-label="Filter by status" className={select} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">To visit and visited</option><option value="todo">To visit</option><option value="visited">Visited</option>
            </select>
          </div>
        )}

        {!error && places.length === 0 && !adding && (
          <div className="rounded-3xl bg-white p-8 text-center">
            <p aria-hidden className="text-4xl">📍</p>
            <p className="mt-2 font-serif text-2xl">No places saved yet</p>
            <p className="text-sm">Save the cafés, beaches and sights you want to visit, then see them on a map.</p>
          </div>
        )}

        {view === "map" && (
          <section aria-label="Map" className="flex flex-col gap-3">
            {pinned.length === 0 && destinations.length === 0
              ? <p className="rounded-2xl bg-white/80 p-4">Nothing is pinned yet. Edit a place and use search to pin it, or plan a day below.</p>
              : <PlaceMap places={pinned} selectedId={selected} onSelect={setSelected} destinations={showDestinations ? destinations : []} route={route} />}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showDestinations} onChange={(e) => setShowDestinations(e.target.checked)} /> Show my trip destinations</label>
            {destNote && <p className="text-sm">{destNote}</p>}
            {unpinned.length > 0 && <p className="text-sm">Not on the map yet: {unpinned.map((p) => p.name).join(", ")}.</p>}
            <DayRoute tripId={trip.id} days={days} activities={trip.activities ?? []} places={places} onRoute={setRoute} onPinned={reload} />
          </section>
        )}

        {places.length > 0 && shown.length === 0 && <p>Nothing matches those filters.</p>}
        <ul className="flex flex-col gap-3">
          {(view === "map" ? pinned : shown).map((p) => {
            const n = near(p);
            return (
              <li key={p.id} className={`rounded-2xl bg-white/80 p-4 ${p.id === selected ? "ring-2 ring-(--primary)" : ""}`}>
                <div className="flex gap-3">
                  {p.photoUrl && (
                    // Short-lived signed URL from private storage, so next/image can't optimise it.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.photoUrl} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold break-words">{categoryIcons[p.category]} {p.name}{p.visited && " ✓"}</p>
                    <p className="text-sm break-words">{[p.category, p.price, p.openingHours].filter(Boolean).join(" · ")}</p>
                    {p.address && <p className="text-sm break-words">{p.address}</p>}
                    {p.rating && <p className="text-sm" aria-label={`${p.rating} out of 5`}>{"★".repeat(p.rating)}{"☆".repeat(5 - p.rating)}</p>}
                    {p.review && <p className="text-sm italic break-words">{p.review}</p>}
                    {p.notes && <p className="text-sm break-words">{p.notes}</p>}
                    {n > 0 && <p className="text-sm">{n} other saved {n === 1 ? "place" : "places"} within 1 km</p>}
                    {p.lat === null && <p className="text-sm">Not pinned on the map</p>}
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
                  <label className="flex items-center gap-1"><input type="checkbox" checked={p.visited} disabled={busy}
                    onChange={(e) => void guard(() => setVisited(p.id, e.target.checked), "That couldn't be saved.")} /> Visited</label>
                  {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="underline">Website</a>}
                  <button disabled={busy} className="underline" onClick={() => { setAdding(false); setEditing(p); }}>Edit</button>
                  <button disabled={busy} className="underline" onClick={() => void remove(p)}>Delete</button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  {p.activityId ? (
                    <>
                      <span className="font-semibold">In your itinerary on {dayLabel(p.planDate)}</span>
                      <button disabled={busy} className="underline" onClick={() => void removeFromDay(p)}>Remove from day</button>
                    </>
                  ) : (
                    <>
                      <select aria-label={`Day for ${p.name}`} className={select} value={dayFor[p.id] ?? ""} onChange={(e) => setDayFor((d) => ({ ...d, [p.id]: e.target.value }))}>
                        <option value="">Choose a day</option>{days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
                      </select>
                      <button disabled={busy || !dayFor[p.id]} className="rounded-full border-2 border-(--primary) px-3 py-1 font-semibold disabled:opacity-40" onClick={() => void addToDay(p, dayFor[p.id])}>Add to day</button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
