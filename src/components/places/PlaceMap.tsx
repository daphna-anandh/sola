"use client";

import type { DivIcon, Marker } from "leaflet";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { categoryIcons, type Place } from "@/lib/places";

type Props = { places: Place[]; selectedId: string | null; onSelect: (id: string) => void };

/** OpenStreetMap map with one pin per saved place that has coordinates. */
export default function PlaceMap({ places, selectedId, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedId);
  const markers = useRef(new Map<string, { marker: Marker; icon: (selected: boolean) => DivIcon }>());
  useEffect(() => { onSelectRef.current = onSelect; });
  // The parent builds a fresh array every render; only rebuild the map when what it shows actually changes.
  const signature = JSON.stringify(places.map((p) => [p.id, p.name, p.category, p.lat, p.lng, p.visited, p.planDate]));
  const latest = useRef(places);
  useEffect(() => { latest.current = places; });

  // Highlighting the chosen pin must not rebuild the map, or its open popup would close.
  useEffect(() => {
    selectedRef.current = selectedId;
    markers.current.forEach(({ marker, icon }, id) => marker.setIcon(icon(id === selectedId)));
  }, [selectedId]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const shownPlaces = latest.current;
    let cancelled = false;
    let cleanup = () => {};
    import("leaflet").then((L) => {
      if (cancelled) return;
      const pinned = shownPlaces.filter((p): p is Place & { lat: number; lng: number } => p.lat !== null && p.lng !== null);
      const map = L.map(el, { scrollWheelZoom: false }).setView(pinned[0] ? [pinned[0].lat, pinned[0].lng] : [20, 0], pinned[0] ? 13 : 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const points: [number, number][] = [];
      for (const p of pinned) {
        const icon = (selected: boolean) => L.divIcon({
          className: "",
          html: `<div style="width:36px;height:36px;border-radius:50%;background:${p.visited ? "#dfe9d8" : "#fff"};border:3px solid ${selected ? "#c92a5b" : "#23414a"};display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 2px 6px rgba(0,0,0,.3);opacity:${p.visited ? 0.75 : 1}">${categoryIcons[p.category]}</div>`,
          iconSize: [36, 36], iconAnchor: [18, 18],
        });
        const marker = L.marker([p.lat, p.lng], { icon: icon(p.id === selectedRef.current), title: p.name, alt: p.name, keyboard: true }).addTo(map);
        markers.current.set(p.id, { marker, icon });
        const popup = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = p.name;
        const meta = document.createElement("div");
        meta.textContent = [p.category, p.visited ? "visited" : "", p.planDate ? `planned ${p.planDate}` : ""].filter(Boolean).join(" · ");
        popup.append(title, meta);
        marker.bindPopup(popup);
        marker.on("click", () => onSelectRef.current(p.id));
        points.push([p.lat, p.lng]);
      }
      if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 15 });
      cleanup = () => { markers.current.clear(); map.remove(); };
    });
    return () => { cancelled = true; cleanup(); };
  }, [signature]);

  return <div ref={box} role="application" aria-label="Map of saved places" className="h-96 w-full overflow-hidden rounded-3xl border border-black/15" />;
}
