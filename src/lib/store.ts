"use client";

// Trips live in this browser for now. M5 swaps this file for Supabase.
import { useSyncExternalStore } from "react";
import type { Trip, TripInput } from "@/types/trip";

const KEY = "sola.trips.v1";
export type State = { trips: Trip[]; error: string };

let cache: State | null = null;
const listeners = new Set<() => void>();

function read(): State {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(data)) throw new Error("bad data");
    return { trips: data, error: "" };
  } catch {
    return { trips: [], error: "Your saved trips couldn't be read in this browser. Nothing has been overwritten." };
  }
}

const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => { cache = null; listener(); };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** null while loading */
export function useTrips(): State | null {
  return useSyncExternalStore(subscribe, () => (cache ??= read()), () => null);
}

function write(change: (trips: Trip[]) => Trip[]) {
  const current = read();
  if (current.error) throw new Error(current.error);
  const trips = change(current.trips);
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
  } catch {
    throw new Error("Couldn't save. Browser storage may be full or blocked, so try a smaller cover photo.");
  }
  cache = { trips, error: "" };
  emit();
}

export function createTrip(input: TripInput) {
  const id = crypto.randomUUID();
  write((all) => [...all, { ...input, id, archived: false }]);
  return id;
}

export const updateTrip = (id: string, patch: Partial<Trip>) =>
  write((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));

export const deleteTrip = (id: string) => write((all) => all.filter((t) => t.id !== id));

export const duplicateTrip = (id: string) =>
  write((all) => {
    const t = all.find((x) => x.id === id);
    if (!t) return all;
    return [...all, {
      ...t, id: crypto.randomUUID(), name: `${t.name} (copy)`, archived: false,
      activities: t.activities?.map((a) => ({ ...a, done: false })),
      packing: t.packing?.map((i) => ({ ...i, packed: false })),
    }];
  });
