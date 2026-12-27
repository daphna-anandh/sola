"use client";

import type { DivIcon, Marker } from "leaflet";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { categoryIcons, type Place } from "@/lib/places";

export type Pin = { name: string; lat: number; lng: number };
export type MapRoute = { line: [number, number][]; order: string[] };
type Props = { places: Place[]; selectedId: string | null; onSelect: (id: string) => void; destinations: Pin[]; route: MapRoute | null };

/** OpenStreetMap map: saved places, trip destinations, and an optional route with numbered stops. */
export default function PlaceMap({ places, selectedId, onSelect, destinations, route }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  const selectedRef = useRef(selectedId);
  const markers = useRef(new Map<string, { marker: Marker; icon: (selected: boolean) => DivIcon }>());
  useEffect(() => { onSelectRef.current = onSelect; });
  // The parent builds fresh arrays every render; only rebuild the map when what it shows actually changes.
  const signature = JSON.stringify([
    places.map((p) => [p.id, p.name, p.category, p.address, p.price, p.rating, p.website, p.lat, p.lng, p.visited, p.planDate]),
    destinations, route,
  ]);
  const latest = useRef({ places, destinations, route });
  useEffect(() => { latest.current = { places, destinations, route }; });

  // Highlighting the chosen pin must not rebuild the map, or its open popup would close.
  useEffect(() => {
    selectedRef.current = selectedId;
    markers.current.forEach(({ marker, icon }, id) => marker.setIcon(icon(id === selectedId)));
  }, [selectedId]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const { places: shownPlaces, destinations: dests, route: shownRoute } = latest.current;
    let cancelled = false;
    let cleanup = () => {};
    import("leaflet").then((L) => {
      if (cancelled) return;
      const pinned = shownPlaces.filter((p): p is Place & { lat: number; lng: number } => p.lat !== null && p.lng !== null);
      const first = pinned[0] ?? dests[0];
      const map = L.map(el, { scrollWheelZoom: false }).setView(first ? [first.lat, first.lng] : [20, 0], first ? 13 : 2);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      const points: [number, number][] = [];

      for (const d of dests) {
        L.marker([d.lat, d.lng], {
          icon: L.divIcon({ className: "", html: '<div style="font-size:30px;line-height:1;filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))">📍</div>', iconSize: [30, 30], iconAnchor: [15, 28] }),
          title: `Destination: ${d.name}`, alt: `Destination: ${d.name}`,
        }).addTo(map).bindTooltip(d.name, { permanent: false });
        points.push([d.lat, d.lng]);
      }

      if (shownRoute && shownRoute.line.length > 1) {
        L.polyline(shownRoute.line, { color: "#c92a5b", weight: 5, opacity: 0.85 }).addTo(map);
        shownRoute.line.forEach((pt) => points.push(pt));
      }

      for (const p of pinned) {
        const stop = shownRoute ? shownRoute.order.indexOf(p.id) : -1;
        const icon = (selected: boolean) => L.divIcon({
          className: "",
          html: stop >= 0
            ? `<div style="width:34px;height:34px;border-radius:50%;background:#c92a5b;color:#fff;border:3px solid ${selected ? "#23414a" : "#fff"};display:flex;align-items:center;justify-content:center;font:700 16px sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.4)">${stop + 1}</div>`
            : `<div style="width:36px;height:36px;border-radius:50%;background:${p.visited ? "#dfe9d8" : "#fff"};border:3px solid ${selected ? "#c92a5b" : "#23414a"};display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 2px 6px rgba(0,0,0,.3);opacity:${p.visited ? 0.75 : 1}">${categoryIcons[p.category]}</div>`,
          iconSize: [36, 36], iconAnchor: [18, 18],
        });
        const marker = L.marker([p.lat, p.lng], { icon: icon(p.id === selectedRef.current), title: p.name, alt: p.name, keyboard: true, zIndexOffset: stop >= 0 ? 500 : 0 }).addTo(map);
        markers.current.set(p.id, { marker, icon });
        // Built with textContent so a place name can never inject markup.
        const popup = document.createElement("div");
        const add = (text: string, strong = false) => {
          const line = document.createElement(strong ? "strong" : "div");
          line.textContent = text;
          popup.append(line);
        };
        add(`${stop >= 0 ? `${stop + 1}. ` : ""}${p.name}`, true);
        add([p.category, p.visited ? "visited" : "", p.planDate ? `planned ${p.planDate}` : ""].filter(Boolean).join(" · "));
        if (p.address) add(p.address);
        if (p.price) add(p.price);
        if (p.rating) add("★".repeat(p.rating));
        if (p.website) {
          const a = document.createElement("a");
          a.href = p.website; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Website";
          popup.append(a);
        }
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
