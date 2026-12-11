"use client";

import { useSyncExternalStore } from "react";
import {
  deleteTripAction,
  listTripsAction,
  saveTripAction,
} from "@/app/actions/trips";
import { tripSchema } from "@/lib/trip-schema";
import type { Trip, TripInput } from "@/types/trip";

const LEGACY_KEY = "sola.trips.v1";
export type State = { trips: Trip[]; error: string };
export type LegacyTrips = { trips: Trip[]; error: string };

let cache: State | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
let legacyCache: LegacyTrips | null = null;
const legacyListeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export async function refreshTrips(): Promise<string> {
  if (loading) {
    await loading;
    return cache?.error ?? "";
  }

  loading = (async () => {
    try {
      const result = await listTripsAction();
      cache = { trips: result.trips, error: result.error ?? "" };
    } catch {
      cache = {
        trips: cache?.trips ?? [],
        error: "Your trips couldn't be loaded. Check your connection and retry.",
      };
    }
    emit();
  })().finally(() => {
    loading = null;
  });

  await loading;
  return cache?.error ?? "";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!cache) void refreshTrips();
  const onStorage = () => {
    cache = null;
    void refreshTrips();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** null while loading */
export function useTrips(): State | null {
  return useSyncExternalStore(subscribe, () => cache, () => null);
}

function getLegacySnapshot() {
  return legacyCache ??= readLegacyTrips();
}

function subscribeLegacy(listener: () => void) {
  legacyListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === LEGACY_KEY || event.key === null) {
      legacyCache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    legacyListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLegacyTrips(): LegacyTrips | null {
  return useSyncExternalStore(subscribeLegacy, getLegacySnapshot, () => null);
}

function replaceTrip(trip: Trip) {
  if (!cache) return;
  const exists = cache.trips.some((item) => item.id === trip.id);
  cache = {
    trips: exists
      ? cache.trips.map((item) => item.id === trip.id ? trip : item)
      : [...cache.trips, trip],
    error: "",
  };
  emit();
}

async function save(trip: Trip): Promise<Trip> {
  const result = await saveTripAction(trip);
  if (result.stale) await refreshTrips();
  if (result.error) throw new Error(result.error);
  return { ...trip, version: result.version };
}

// Saves to one trip run one at a time, so each sends the version left by the last.
const queues = new Map<string, Promise<unknown>>();

function queued<T>(id: string, task: () => Promise<T>): Promise<T> {
  const next = (queues.get(id) ?? Promise.resolve()).then(task, task);
  queues.set(id, next.catch(() => {}));
  return next;
}

export async function createTrip(input: TripInput) {
  const trip: Trip = {
    ...input,
    id: crypto.randomUUID(),
    archived: false,
    activities: [],
    packing: [],
  };
  replaceTrip(await save(trip));
  return trip.id;
}

export async function updateTrip(id: string, patch: Partial<Trip>) {
  await queued(id, async () => {
    const current = cache?.trips.find((trip) => trip.id === id);
    if (!current) throw new Error("That trip is no longer available. Refresh and try again.");
    replaceTrip(await save({ ...current, ...patch }));
  });
}

export async function deleteTrip(id: string) {
  const result = await deleteTripAction(id);
  if (result.error) throw new Error(result.error);
  if (!cache) return;
  cache = { trips: cache.trips.filter((trip) => trip.id !== id), error: "" };
  emit();
}

export async function duplicateTrip(id: string) {
  const trip = cache?.trips.find((item) => item.id === id);
  if (!trip) throw new Error("That trip is no longer available. Refresh and try again.");
  const copy: Trip = {
    ...trip,
    id: crypto.randomUUID(),
    name: `${trip.name} (copy)`,
    archived: false,
    version: undefined,
    activities: trip.activities?.map((activity) => ({
      ...activity,
      id: crypto.randomUUID(),
      done: false,
    })),
    packing: trip.packing?.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
      packed: false,
    })),
  };
  replaceTrip(await save(copy));
  return copy.id;
}

export function readLegacyTrips(): LegacyTrips {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (raw === null) return { trips: [], error: "" };
    const parsed = tripSchema.array().safeParse(JSON.parse(raw));
    if (!parsed.success) {
      return {
        trips: [],
        error: "Some browser-saved trips need attention before they can be imported. They remain on this device.",
      };
    }
    return { trips: parsed.data, error: "" };
  } catch {
    return {
      trips: [],
      error: "Your browser-saved trips couldn't be read. They remain on this device.",
    };
  }
}

export async function importLegacyTrips(trips: Trip[]): Promise<string> {
  for (const trip of trips) {
    const result = await saveTripAction({ ...trip, version: undefined });
    // "stale" means the account already has this trip; keep the account's copy.
    if (result.error && !result.stale) return result.error;
  }
  return "";
}

export function clearLegacyTrips() {
  localStorage.removeItem(LEGACY_KEY);
  legacyCache = { trips: [], error: "" };
  legacyListeners.forEach((listener) => listener());
}
