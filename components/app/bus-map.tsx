"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { busStatus, type BusView } from "@/lib/bus-shared";
import type { LatLon, RouteStop } from "@/lib/bus-route-shared";

// Автобусны байршлыг газрын зураг дээр (OpenStreetMap, Leaflet). Leaflet нь window-оос хамаардаг тул хөтөч дээр л
// ачаална. Чиглэлгүй автобус: сонгосон автобусыг дагаж төвлөрнө. Чиглэл: эхлээд бүх замыг харуулж, «Автобус руу»
// дарвал автобусыг дагана. Хэрэглэгч зургийг чирвэл дагахаа болино.

const UB: [number, number] = [47.918, 106.917];
const GREEN = "#22c55e";
const GREY = "#9ca3af";
// Холбоос дарахад апп-аас гарахгүй (шинэ цонхонд)
const ATTRIBUTION =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · <a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>';

// lucide «bus» дүрс
const BUS_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/></svg>';

function busIcon(L: typeof Leaflet, bus: BusView, selected: boolean) {
  const status = busStatus(bus.last);
  const color = status === "moving" || status === "stopped" ? GREEN : GREY;
  const course = bus.last?.course;
  // Явж буй чигийг заах сум — зөвхөн хөдөлж байхад
  const arrow =
    status === "moving" && course != null
      ? `<div style="position:absolute;inset:0;transform:rotate(${course}deg)"><div style="position:absolute;left:50%;top:-7px;margin-left:-6px;border-left:6px solid transparent;border-right:6px solid transparent;border-bottom:9px solid ${color}"></div></div>`
      : "";
  const size = selected ? 40 : 34;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="position:relative;width:${size}px;height:${size}px">${arrow}<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;border-radius:9999px;background:${color};color:#06170a;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)">${BUS_SVG}</div></div>`,
  });
}

function label(name: string) {
  const el = document.createElement("span");
  el.textContent = name;
  return el;
}

/** Чиглэлийн шугам, буудлууд. next — дараагийн буудал (томоор). focus — жагсаалтаас дарсан буудал руу төвлөрөх */
export type RouteOverlay = {
  color: string;
  line: LatLon[];
  stops: RouteStop[];
  next: number | null;
  focus: { index: number; seq: number } | null;
};

type MapState = {
  L: typeof Leaflet;
  map: Leaflet.Map;
  markers: Map<string, Leaflet.Marker>;
  trails: Map<string, Leaflet.Polyline>;
  route: Leaflet.LayerGroup;
  stops: Leaflet.CircleMarker[];
};

export function BusMap({
  buses,
  selected,
  route = null,
  className = "",
}: {
  buses: BusView[];
  selected: string | null;
  route?: RouteOverlay | null;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<MapState | null>(null);
  const [ready, setReady] = useState(false);
  // Чиглэлтэй үед эхлээд бүх зам харагдана (автобусыг дагахгүй)
  const routeMode = route !== null;
  // Сонгосон автобусыг дагах эсэх — хэрэглэгч зургийг чирэхэд унтарна
  const follow = useRef(!routeMode);
  const [following, setFollowing] = useState(!routeMode);
  const centered = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    import("leaflet").then(({ default: L }) => {
      if (cancelled || !box.current) return;
      map = L.map(box.current, { zoomControl: true }).setView(UB, 12);
      map.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
      map.on("dragstart", () => {
        follow.current = false;
        setFollowing(false);
      });
      state.current = { L, map, markers: new Map(), trails: new Map(), route: L.layerGroup().addTo(map), stops: [] };
      setReady(true);
    });
    return () => {
      cancelled = true;
      map?.remove();
      state.current = null;
    };
  }, []);

  // Чиглэлийн шугам, буудлууд — өөрчлөгдөх үед л дахин зурна
  const lineKey = route ? JSON.stringify([route.color, route.line, route.stops, route.next]) : "";
  useEffect(() => {
    const s = state.current;
    if (!ready || !s) return;
    const { L, map } = s;
    s.route.clearLayers();
    s.stops = [];
    if (!route || route.line.length < 2) return;
    L.polyline(route.line, { color: route.color, weight: 6, opacity: 0.85 }).addTo(s.route);
    const last = route.stops.length - 1;
    route.stops.forEach((stop, i) => {
      const next = i === route.next;
      const terminal = i === 0 || i === last;
      const marker = L.circleMarker([stop.lat, stop.lon], {
        radius: next ? 9 : terminal ? 7 : 6,
        color: route.color,
        weight: 3,
        fillColor: next ? route.color : "#ffffff",
        fillOpacity: 1,
      }).addTo(s.route);
      // Эхний, эцсийн буудлын нэр байнга; бусад нь дарахад
      marker.bindTooltip(label(stop.name), { permanent: terminal, direction: "top", offset: [0, -8], className: "bus-stop-label" });
      s.stops.push(marker);
    });
    if (!centered.current) {
      map.fitBounds(L.latLngBounds(route.line), { padding: [28, 28], maxZoom: 16 });
      centered.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- lineKey covers the route contents
  }, [ready, lineKey]);

  // Жагсаалтаас буудал дарахад тэр буудал руу
  const focusSeq = route?.focus?.seq ?? 0;
  useEffect(() => {
    const s = state.current;
    const focus = route?.focus;
    if (!ready || !s || !focus) return;
    const stop = route.stops[focus.index];
    if (!stop) return;
    follow.current = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to a stop tapped in the list
    setFollowing(false);
    s.map.setView([stop.lat, stop.lon], Math.max(s.map.getZoom(), 16));
    s.stops[focus.index]?.openTooltip();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when a stop is tapped
  }, [ready, focusSeq]);

  useEffect(() => {
    const s = state.current;
    if (!ready || !s) return;
    const { L, map, markers, trails } = s;
    const shown = new Set<string>();
    for (const bus of buses) {
      if (!bus.last) continue;
      shown.add(bus.id);
      const at: [number, number] = [bus.last.lat, bus.last.lon];
      const icon = busIcon(L, bus, bus.id === selected);
      let marker = markers.get(bus.id);
      if (!marker) {
        marker = L.marker(at, { icon, keyboard: false, title: bus.name }).addTo(map);
        marker.bindTooltip(label(bus.name), { permanent: true, direction: "bottom", offset: [0, 18] });
        markers.set(bus.id, marker);
      } else {
        marker.setLatLng(at);
        marker.setIcon(icon);
      }
      marker.setZIndexOffset(bus.id === selected ? 1000 : 0);
      // Чиглэлийн шугам дээр явсан замыг давхар зурахгүй
      if (routeMode) continue;
      const path = [...bus.trail, at];
      const line = trails.get(bus.id);
      if (line) line.setLatLngs(path);
      else trails.set(bus.id, L.polyline(path, { color: GREEN, weight: 4, opacity: 0.7 }).addTo(map));
    }
    for (const [id, marker] of markers) {
      if (shown.has(id)) continue;
      marker.remove();
      markers.delete(id);
      trails.get(id)?.remove();
      trails.delete(id);
    }
    const target = buses.find((b) => b.id === selected && b.last) ?? buses.find((b) => b.last);
    if (target?.last && follow.current) {
      const at: [number, number] = [target.last.lat, target.last.lon];
      if (centered.current) map.panTo(at);
      else {
        map.setView(at, 15);
        centered.current = true;
      }
    }
  }, [buses, selected, ready, routeMode]);

  const target = buses.find((b) => b.id === selected && b.last) ?? buses.find((b) => b.last);
  function recenter() {
    follow.current = true;
    setFollowing(true);
    const s = state.current;
    if (s && target?.last) s.map.setView([target.last.lat, target.last.lon], Math.max(s.map.getZoom(), 15));
  }

  return (
    // isolate — Leaflet-ийн давхаргууд (z-index 400–1000) цонхны толгой дээр гарахгүй
    <div className={`relative isolate ${className}`}>
      <div ref={box} className="size-full" aria-label="Автобусны байршлын газрын зураг" />
      {!following && target && (
        <button
          onClick={recenter}
          className="absolute bottom-6 left-1/2 z-[1000] -translate-x-1/2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg"
        >
          Автобус руу
        </button>
      )}
    </div>
  );
}
