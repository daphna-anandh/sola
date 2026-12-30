"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { findRestaurants, getFoodPreferences } from "@/app/actions/food";
import { destinationPins, listPlaces, savePlace, searchPlaces, type Found } from "@/app/actions/places";
import { themes } from "@/config/themes";
import {
  cuisines, dietLabels, diets, directionsUrl, featureLabels, features, formatDistance, isBar, prettyCuisine,
  type Cuisine, type Diet, type Feature, type Kind, type Ranked,
} from "@/lib/food";
import { distanceKm, type Place } from "@/lib/places";
import { useTrips } from "@/lib/store";
import { themeVars } from "../ThemePreview";
import type { Pin } from "../places/PlaceMap";

const PlaceMap = dynamic(() => import("../places/PlaceMap"), {
  ssr: false,
  loading: () => <p role="status" className="grid h-96 place-items-center rounded-3xl bg-black/5">Loading the map…</p>,
});

const select = "rounded-xl border border-black/20 bg-white px-3 py-2";
const chip = "rounded-full border-2 border-(--primary) px-4 py-1.5 text-sm font-semibold aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)";
const radii = [1000, 2000, 5000] as const;

function toggle<T extends string>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

const categoryFor = (kind: Kind): Place["category"] => (isBar(kind) ? "Nightlife" : kind === "cafe" ? "Cafes" : "Restaurants");

/** Lets the shared map draw a restaurant like any saved place. */
const asPlace = (r: Ranked): Place => ({
  id: r.id, name: r.name, category: categoryFor(r.kind), address: r.address, lat: r.lat, lng: r.lng,
  website: r.website, notes: "", price: "", openingHours: r.openingHours, rating: null, review: "", visited: false,
  photoUrl: "", planDate: "", activityId: "",
});

export function Food() {
  const { tripId } = useParams<{ tripId: string }>();
  const state = useTrips();
  const [ready, setReady] = useState(false);
  const [loadNote, setLoadNote] = useState("");
  const [pins, setPins] = useState<Pin[]>([]);
  const [wishlist, setWishlist] = useState<Place[]>([]);
  const [savedNotes, setSavedNotes] = useState("");
  const [selectedDiets, setSelectedDiets] = useState<Diet[]>([]);
  const [selectedCuisines, setSelectedCuisines] = useState<Cuisine[]>([]);
  const [selectedFeatures, setSelectedFeatures] = useState<Feature[]>([]);
  const [hasSaved, setHasSaved] = useState(true);
  const [center, setCenter] = useState<Pin | null>(null);
  const [radiusM, setRadiusM] = useState<number>(2000);
  const [area, setArea] = useState("");
  const [areaResults, setAreaResults] = useState<Found[]>([]);
  const [areaError, setAreaError] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Ranked[] | null>(null);
  const [summary, setSummary] = useState({ hidden: 0, found: 0 });
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([destinationPins(tripId), getFoodPreferences(), listPlaces(tripId)]).then(
      ([dest, prefs, list]) => {
        if (!live) return;
        setPins(dest.pins);
        setCenter((c) => c ?? dest.pins[0] ?? null);
        setSelectedDiets(prefs.diets);
        setSelectedCuisines(prefs.cuisines);
        setSavedNotes(prefs.notes);
        setSelectedFeatures(prefs.features);
        setHasSaved(Boolean(prefs.error) || prefs.diets.length + prefs.cuisines.length + prefs.features.length > 0);
        setWishlist(list.places);
        setLoadNote([dest.error, prefs.error].filter(Boolean).join(" "));
        setReady(true);
      },
      () => {
        if (!live) return;
        setLoadNote("Some of your trip details couldn't be loaded. You can still search by typing an area.");
        setReady(true);
      },
    );
    return () => { live = false; };
  }, [tripId]);

  const mapPlaces = useMemo(() => (results ?? []).map(asPlace), [results]);
  const mapCentre = useMemo(() => (center ? [center] : []), [center]);

  const trip = state?.trips.find((t) => t.id === tripId);
  if (!state || !ready) return <p role="status" className="p-10 text-center">Loading places to eat…</p>;
  if (!trip) {
    return (
      <main className="p-10 text-center">
        <p role="alert">{state.error || "That trip couldn't be found."}</p>
        <Link href="/dashboard" className="underline">Back to my trips</Link>
      </main>
    );
  }
  const theme = themes.find((t) => t.id === trip.theme) ?? themes[0];

  const isSaved = (r: Ranked) =>
    savedIds.has(r.id) ||
    wishlist.some((p) => p.lat !== null && p.lng !== null && p.name.toLowerCase() === r.name.toLowerCase() &&
      distanceKm({ lat: p.lat, lng: p.lng }, { lat: r.lat, lng: r.lng }) < 0.2);

  async function searchArea() {
    setAreaError("");
    setAreaResults([]);
    const { results: found, error: message } = await searchPlaces(area);
    if (message) setAreaError(message); else setAreaResults(found);
  }

  async function search() {
    if (!center) return;
    setSearching(true);
    setError("");
    setSelected(null);
    try {
      const out = await findRestaurants({ lat: center.lat, lng: center.lng, radiusM, diets: selectedDiets, cuisines: selectedCuisines, features: selectedFeatures });
      if (out.error) { setError(out.error); setResults(null); }
      else { setResults(out.results); setSummary({ hidden: out.hidden, found: out.found }); }
    } catch {
      setError("The search couldn't be completed. Check your connection and try again.");
      setResults(null);
    }
    setSearching(false);
  }

  async function save(r: Ranked) {
    setSavingId(r.id);
    setError("");
    try {
      const form = new FormData();
      form.set("place", JSON.stringify({
        tripId, name: r.name, category: categoryFor(r.kind), address: r.address, lat: r.lat, lng: r.lng,
        website: r.website, notes: r.cuisine.map(prettyCuisine).join(", "), price: "", openingHours: r.openingHours,
        rating: null, review: "", visited: false,
      }));
      const { error: message } = await savePlace(form);
      if (message) setError(message); else setSavedIds((s) => new Set(s).add(r.id));
    } catch {
      setError("That place couldn't be saved. Please retry.");
    }
    setSavingId(null);
  }

  return (
    <div style={themeVars(theme)} className="theme-page-bg flex-1">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        <Link href={`/trips/${trip.id}`} className="underline">← {trip.name}</Link>
        <h1 className="text-4xl" style={{ fontFamily: theme.headingFont, fontStyle: theme.headingStyle }}>Eat 🍽️</h1>
        {loadNote && <p role="status" className="rounded-xl bg-white/80 p-3 text-sm">{loadNote}</p>}

        <section aria-labelledby="where" className="flex flex-col gap-4 rounded-3xl bg-white/70 p-5">
          <h2 id="where" className="font-serif text-2xl">Where?</h2>
          <div className="flex flex-wrap items-end gap-3">
            {pins.length > 0 && (
              <label className="font-semibold">Destination
                <select className={`${select} mt-1 block`} value={center && pins.some((p) => p.name === center.name) ? center.name : ""}
                  onChange={(e) => { const p = pins.find((x) => x.name === e.target.value); if (p) setCenter(p); }}>
                  {!center || !pins.some((p) => p.name === center.name) ? <option value="">Custom area</option> : null}
                  {pins.map((p) => <option key={p.name}>{p.name}</option>)}
                </select>
              </label>
            )}
            <label className="font-semibold">Within
              <select className={`${select} mt-1 block`} value={radiusM} onChange={(e) => setRadiusM(Number(e.target.value))}>
                {radii.map((m) => <option key={m} value={m}>{m / 1000} km</option>)}
              </select>
            </label>
          </div>
          <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); void searchArea(); }}>
            <label className="min-w-0 flex-1 font-semibold">Or near somewhere specific
              <input className={`${select} mt-1 block w-full`} placeholder="Your hotel, a neighbourhood, a landmark" maxLength={200}
                value={area} onChange={(e) => setArea(e.target.value)} />
            </label>
            <button type="submit" disabled={area.trim().length < 2} className="rounded-full border-2 border-(--primary) px-4 py-2 font-semibold disabled:opacity-50">Look up</button>
          </form>
          {areaError && <p role="alert" className="text-sm text-red-800">{areaError}</p>}
          {areaResults.length > 0 && (
            <ul className="flex flex-col gap-2">
              {areaResults.map((f) => (
                <li key={`${f.lat},${f.lng}`}>
                  <button className="w-full rounded-xl bg-white p-3 text-left text-sm underline-offset-2 hover:underline"
                    onClick={() => { setCenter({ name: f.name, lat: f.lat, lng: f.lng }); setAreaResults([]); setArea(""); }}>
                    {f.address}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {center && <p className="text-sm">Searching around <strong>{center.name}</strong>.</p>}
          {!center && <p className="text-sm">None of this trip&apos;s destinations could be placed on the map. Look up an area above to start.</p>}
        </section>

        <section aria-labelledby="prefs" className="flex flex-col gap-4 rounded-3xl bg-white/70 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="prefs" className="font-serif text-2xl">What are you after?</h2>
            <Link href="/settings" className="text-sm underline">Change saved preferences</Link>
          </div>
          <div role="group" aria-label="Diets" className="flex flex-wrap gap-2">
            {diets.map((d) => (
              <button key={d} aria-pressed={selectedDiets.includes(d)} onClick={() => setSelectedDiets((v) => toggle(v, d))} className={chip}>{dietLabels[d]}</button>
            ))}
          </div>
          <div role="group" aria-label="Cuisines" className="flex flex-wrap gap-2">
            {cuisines.map((c) => (
              <button key={c} aria-pressed={selectedCuisines.includes(c)} onClick={() => setSelectedCuisines((v) => toggle(v, c))} className={chip}>{c}</button>
            ))}
          </div>
          <div role="group" aria-label="Must haves" className="flex flex-wrap gap-2">
            {features.map((f) => (
              <button key={f} aria-pressed={selectedFeatures.includes(f)} onClick={() => setSelectedFeatures((v) => toggle(v, f))} className={chip}>{featureLabels[f]}</button>
            ))}
          </div>
          {!hasSaved && (
            <p className="rounded-xl bg-white p-3 text-sm">What do you like? Pick above, or <Link href="/settings" className="underline">save your food preferences</Link> once for every trip.</p>
          )}
          <p className="text-sm">Changes here apply to this search only. Save them for every trip in Settings.</p>
          {savedNotes && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              Your note: &ldquo;{savedNotes}&rdquo;. OpenStreetMap doesn&apos;t reliably list allergens, so always ask the restaurant about allergies.
            </p>
          )}
          <button disabled={!center || searching} onClick={() => void search()}
            className="self-start rounded-full bg-(--primary) px-6 py-3 font-semibold text-(--on-primary) disabled:opacity-60">
            {searching ? "Searching…" : "Find places to eat"}
          </button>
        </section>

        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}

        {results && (
          <section aria-labelledby="results" className="flex flex-col gap-4">
            <h2 id="results" className="font-serif text-2xl">{results.length} {results.length === 1 ? "place" : "places"}</h2>
            <p className="text-sm">
              {summary.found} named food {summary.found === 1 ? "place is" : "places are"} listed here on OpenStreetMap.
              {summary.hidden > 0 && ` ${summary.hidden} left out because they say they don't cater for your diet.`}
              {" "}Ordered by how well they fit what you picked, then by distance. Star ratings, where shown, come from Foursquare.
            </p>
            {results.length === 0 && <p>Nothing matched. Try a wider area or fewer filters.</p>}
            {results.length > 0 && <PlaceMap places={mapPlaces} selectedId={selected} onSelect={setSelected} destinations={mapCentre} route={null} />}
            <ul className="flex flex-col gap-3">
              {results.map((r) => (
                <li key={r.id} onClick={() => setSelected(r.id)}
                  className={`rounded-2xl bg-white p-4 ${selected === r.id ? "outline-2 outline-(--primary)" : ""}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-semibold break-words">{isBar(r.kind) ? "🍺" : r.kind === "cafe" ? "☕" : "🍽️"} {r.name}</h3>
                    <span className="text-sm">{formatDistance(r.distanceM)} away</span>
                  </div>
                  {(r.cuisine.length > 0 || r.cuisineMatch.length > 0) && (
                    <p className="text-sm">{r.cuisine.map(prettyCuisine).join(", ")}{r.cuisineMatch.length > 0 && ` · matches ${r.cuisineMatch.join(", ")}`}</p>
                  )}
                  {selectedDiets.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                      {r.confirmed.map((d) => <li key={d} className="rounded-full bg-green-100 px-3 py-0.5 text-green-900">✓ {dietLabels[d]} (listed)</li>)}
                      {r.unconfirmed.map((d) => <li key={d} className="rounded-full bg-black/5 px-3 py-0.5">? {dietLabels[d]} not listed, ask them</li>)}
                    </ul>
                  )}
                  {r.address && <p className="mt-2 text-sm">{r.address}</p>}
                  <p className="text-sm">{r.openingHours ? `Hours on OpenStreetMap: ${r.openingHours}` : "Hours not listed. Check Google Maps."}</p>
                  {r.phone && <p className="text-sm">Phone: {r.phone}</p>}
                  {(() => {
                    // Everything the place lists, then what was asked for but isn't listed.
                    const listed = [...features.filter((f) => f !== "bars" && r.features[f] === "yes").map((f) => featureLabels[f]), ...r.extras];
                    return (listed.length > 0 || r.missing.length > 0) && (
                      <ul className="mt-2 flex flex-wrap gap-2 text-sm">
                        {listed.map((x) => <li key={x} className="rounded-full bg-black/5 px-3 py-0.5">{x}</li>)}
                        {r.missing.map((f) => <li key={f} className="rounded-full border border-black/20 px-3 py-0.5">? {featureLabels[f]} {r.features[f] === "no" ? "not available" : "not listed"}</li>)}
                      </ul>
                    );
                  })()}
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                    {typeof r.stars === "number" && (
                      <span className="font-semibold" role="img" aria-label={`${r.stars.toFixed(1)} out of 5 stars`}>
                        <span aria-hidden>{"★".repeat(Math.round(r.stars))}{"☆".repeat(5 - Math.round(r.stars))}</span> {r.stars.toFixed(1)} / 5
                      </span>
                    )}
                    <a className="underline" href={directionsUrl(r.lat, r.lng)} target="_blank" rel="noopener noreferrer">Directions</a>
                    {r.website && <a className="underline" href={r.website} target="_blank" rel="noopener noreferrer">Website</a>}
                    {isSaved(r)
                      ? <span className="font-semibold">Saved to wishlist ✓</span>
                      : <button disabled={savingId === r.id} onClick={(e) => { e.stopPropagation(); void save(r); }}
                          className="rounded-full border-2 border-(--primary) px-3 py-1 font-semibold disabled:opacity-60">
                          {savingId === r.id ? "Saving…" : "Save to wishlist"}
                        </button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-sm">
          Place data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors,
          who add diet and cuisine details by hand, so a missing label doesn&apos;t mean a place can&apos;t cater for you. Opening hours may be out of date.
        </p>
      </main>
    </div>
  );
}
