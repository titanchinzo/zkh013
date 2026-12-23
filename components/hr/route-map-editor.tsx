"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLon, RouteStop } from "@/lib/bus-route-shared";

// Чиглэл засах газрын зураг (хүний нөөц): «Буудал» горимд зураг дээр дарвал буудал нэмэгдэнэ, «Зам» горимд замын
// шугамд цэг нэмэгдэнэ. Буудал, замын цэгийг чирж зөөнө. Зам зураагүй бол буудлуудыг шулуунаар холбоно.

const UB: LatLon = [47.918, 106.917];
const ATTRIBUTION =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>';

export type EditorMode = "stops" | "path";

type Handlers = {
  onAdd: (at: LatLon) => void;
  onMoveStop: (index: number, at: LatLon) => void;
  onMovePath: (index: number, at: LatLon) => void;
};

function stopIcon(L: typeof Leaflet, n: number, color: string) {
  return L.divIcon({
    className: "",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:#fff;border:3px solid ${color};color:#111;font:700 11px/20px system-ui,sans-serif;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.4)">${n}</div>`,
  });
}

function vertexIcon(L: typeof Leaflet, color: string) {
  return L.divIcon({
    className: "",
    iconSize: [12, 12],
    iconAnchor: [6, 6],
    html: `<div style="width:12px;height:12px;background:${color};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.5)"></div>`,
  });
}

function label(name: string) {
  const el = document.createElement("span");
  el.textContent = name;
  return el;
}

export function RouteMapEditor({
  stops,
  path,
  color,
  mode,
  start,
  onAdd,
  onMoveStop,
  onMovePath,
}: {
  stops: RouteStop[];
  path: LatLon[];
  color: string;
  mode: EditorMode;
  // Шинэ чиглэлд: автобусны сүүлийн байршил (эсвэл Улаанбаатар)
  start: LatLon | null;
} & Handlers) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<{ L: typeof Leaflet; map: Leaflet.Map; layer: Leaflet.LayerGroup } | null>(null);
  const [ready, setReady] = useState(false);
  // Leaflet-ийн үйлдлүүд хамгийн сүүлийн callback-ийг дуудна
  const handlers = useRef<Handlers>({ onAdd, onMoveStop, onMovePath });
  useEffect(() => {
    handlers.current = { onAdd, onMoveStop, onMovePath };
  });
  const fitted = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let m: Leaflet.Map | null = null;
    import("leaflet").then(({ default: L }) => {
      if (cancelled || !box.current) return;
      m = L.map(box.current, { doubleClickZoom: false }).setView(UB, 12);
      m.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: ATTRIBUTION }).addTo(m);
      m.on("click", (e: Leaflet.LeafletMouseEvent) => handlers.current.onAdd([e.latlng.lat, e.latlng.lng]));
      map.current = { L, map: m, layer: L.layerGroup().addTo(m) };
      setReady(true);
    });
    return () => {
      cancelled = true;
      m?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const s = map.current;
    if (!ready || !s) return;
    const { L, layer } = s;
    layer.clearLayers();
    const line: LatLon[] = path.length >= 2 ? path : stops.map((st) => [st.lat, st.lon]);
    if (line.length >= 2) {
      // Зам зураагүй (буудлуудыг шулуунаар холбосон) бол тасархай
      L.polyline(line, { color, weight: 5, opacity: 0.8, dashArray: path.length >= 2 ? undefined : "8 8", interactive: false }).addTo(layer);
    }
    if (mode === "path") {
      path.forEach((p, i) => {
        const v = L.marker(p, { icon: vertexIcon(L, color), draggable: true, keyboard: false }).addTo(layer);
        v.on("dragend", () => {
          const at = v.getLatLng();
          handlers.current.onMovePath(i, [at.lat, at.lng]);
        });
      });
    }
    stops.forEach((st, i) => {
      const marker = L.marker([st.lat, st.lon], { icon: stopIcon(L, i + 1, color), draggable: true, keyboard: false, zIndexOffset: 500 }).addTo(layer);
      marker.bindTooltip(label(st.name || `Буудал ${i + 1}`), { direction: "top", offset: [0, -12] });
      marker.on("dragend", () => {
        const at = marker.getLatLng();
        handlers.current.onMoveStop(i, [at.lat, at.lng]);
      });
    });
    if (!fitted.current) {
      fitted.current = true;
      const all: LatLon[] = [...path, ...stops.map((st) => [st.lat, st.lon] as LatLon)];
      if (all.length >= 2) s.map.fitBounds(L.latLngBounds(all), { padding: [30, 30], maxZoom: 16 });
      else if (all.length === 1) s.map.setView(all[0], 15);
      else if (start) s.map.setView(start, 14);
    }
  }, [ready, stops, path, color, mode, start]);

  return (
    <div className="relative isolate h-[420px] overflow-hidden rounded-xl border border-border">
      <div
        ref={box}
        className={`size-full ${mode === "path" ? "cursor-crosshair" : ""}`}
        aria-label="Чиглэл засах газрын зураг"
        data-mode={mode}
      />
    </div>
  );
}
