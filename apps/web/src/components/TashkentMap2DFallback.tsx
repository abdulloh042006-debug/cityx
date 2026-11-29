import { useEffect, useRef, useState } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { MapLandmarkSelection } from "../three/TashkentMapLayer";

const BUILDING_COLORS = ["#b89b7b", "#aab8bb", "#c8ad83", "#c3c7bd", "#828b8c", "#c5bfae", "#9ab2bc", "#8f9995"];
const ROAD_COLORS = ["#303a3c", "#414a4c", "#596265"];

type OSMCell = {
  b?: Array<[number, number, string | number, string | number, number[]]>;
  r?: Array<[number, number, number, number, string, number[]]>;
  o?: Array<[string, string, number, number, string?]>;
  p?: Array<[string, string, number, number, string?]>;
};
type OSMIndex = {
  cell: number;
  cells: string[];
  spawn?: [number, number, number, number];
  landmarks: Array<{ id: string; name: string; x: number; z: number }>;
};

type TashkentMap2DFallbackProps = {
  onSelectLandmark?: (landmark: MapLandmarkSelection) => void;
  onStatus?: (status: string) => void;
  focusLocation?: { x: number; z: number } | null;
};

export function TashkentMap2DFallback({ onSelectLandmark, onStatus, focusLocation }: TashkentMap2DFallbackProps) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const indexReadyRef = useRef(false);
  const focusLocationRef = useRef(focusLocation);
  const onSelectRef = useRef(onSelectLandmark);
  const onStatusRef = useRef(onStatus);
  const [status, setStatus] = useState("Toshkent xaritasi yuklanmoqda");

  useEffect(() => {
    onSelectRef.current = onSelectLandmark;
  }, [onSelectLandmark]);

  useEffect(() => {
    onStatusRef.current = onStatus;
  }, [onStatus]);

  useEffect(() => {
    onStatusRef.current?.(status);
  }, [status]);

  useEffect(() => {
    focusLocationRef.current = focusLocation;
    if (!focusLocation || !indexReadyRef.current || !mapRef.current) return;
    mapRef.current.flyTo([-focusLocation.z, focusLocation.x], Math.max(mapRef.current.getZoom(), 0), { duration: 0.75 });
  }, [focusLocation]);

  useEffect(() => {
    if (!mapElementRef.current) return;
    let cancelled = false;
    let index: OSMIndex | null = null;
    let activeCell = "";
    const cellLayers = new Map<string, L.LayerGroup>();
    const pending = new Map<string, AbortController>();
    const availableCells = new Set<string>();
    const cellSize = 500;
    const map = L.map(mapElementRef.current, {
      crs: L.CRS.Simple,
      minZoom: -4,
      maxZoom: 2,
      zoom: -2,
      zoomControl: false,
      attributionControl: false,
      zoomSnap: 0.25,
      maxBoundsViscosity: 0.75,
      preferCanvas: true,
    });
    mapRef.current = map;
    const boundsLayer = L.layerGroup().addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);

    const loadCell = async (key: string) => {
      const controller = new AbortController();
      pending.set(key, controller);
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}map/cells/${key}.json`, {
          signal: controller.signal,
          cache: "force-cache",
        });
        if (!response.ok) throw new Error(`Map cell ${key} unavailable`);
        const cell = (await response.json()) as OSMCell;
        if (cancelled || controller.signal.aborted) return;
        const layer = L.layerGroup();

        for (const building of cell.b ?? []) {
          const [height, kind, , , flat] = building;
          if (flat.length < 6) continue;
          const points: L.LatLngExpression[] = [];
          for (let i = 0; i + 1 < flat.length; i += 2) points.push([-flat[i + 1], flat[i]]);
          const fill = BUILDING_COLORS[Math.max(0, Math.min(BUILDING_COLORS.length - 1, kind))];
          L.polygon(points, {
            color: "#d7e3d8",
            weight: 0.45,
            opacity: 0.42,
            fillColor: fill,
            fillOpacity: height > 30 ? 0.82 : 0.62,
          }).addTo(layer);
        }

        for (const road of cell.r ?? []) {
          const [kind, width, , , , flat] = road;
          if (flat.length < 4) continue;
          const points: L.LatLngExpression[] = [];
          for (let i = 0; i + 1 < flat.length; i += 2) points.push([-flat[i + 1], flat[i]]);
          const color = ROAD_COLORS[Math.max(0, Math.min(ROAD_COLORS.length - 1, kind))];
          L.polyline(points, { color, weight: Math.max(1, Math.min(5, width * 0.12)), opacity: 0.92 }).addTo(layer);
        }

        for (const object of cell.o ?? []) {
          const [kind, name, x, z] = object;
          const color = kind === "metro" || kind === "entrance" ? "#e9bd4a" : kind === "signal" ? "#70d9ae" : "#8dc7e7";
          const marker = L.circleMarker([-z, x], { radius: kind === "metro" ? 4 : 2.5, color, fillColor: color, fillOpacity: 0.82, weight: 1 });
          if (name) marker.bindTooltip(name, { direction: "top", opacity: 0.95 });
          marker.addTo(layer);
        }

        for (const poi of cell.p ?? []) {
          const [kind, name, x, z] = poi;
          const marker = L.circleMarker([-z, x], { radius: 2.4, color: "#58d7c6", fillColor: "#58d7c6", fillOpacity: 0.72, weight: 0.7 });
          if (name) marker.bindTooltip(`${name} · ${kind}`, { direction: "top", opacity: 0.95 });
          marker.addTo(layer);
        }
        layer.addTo(map);
        cellLayers.set(key, layer);
      } catch {
        if (!controller.signal.aborted && !cancelled) setStatus("Ayrim OSM kataklari hozircha yuklanmadi");
      } finally {
        if (pending.get(key) === controller) pending.delete(key);
      }
    };

    const loadVisibleCells = () => {
      if (!index || cancelled) return;
      const center = map.getCenter();
      const centerX = Math.floor(center.lng / cellSize);
      const centerZ = Math.floor(-center.lat / cellSize);
      const radius = map.getZoom() < 0 ? 2 : 1;
      const centerKey = `${centerX}_${centerZ}_${radius}`;
      if (activeCell === centerKey) return;
      activeCell = centerKey;
      const wanted = new Set<string>();
      for (let dx = -radius; dx <= radius; dx += 1) {
        for (let dz = -radius; dz <= radius; dz += 1) {
          const key = `${centerX + dx}_${centerZ + dz}`;
          if (!availableCells.has(key)) continue;
          wanted.add(key);
          if (!cellLayers.has(key) && !pending.has(key)) void loadCell(key);
        }
      }
      for (const [key, controller] of pending) if (!wanted.has(key)) controller.abort();
      for (const [key, layer] of cellLayers) {
        const [x, z] = key.split("_").map(Number);
        if (Math.abs(x - centerX) > radius + 1 || Math.abs(z - centerZ) > radius + 1) {
          map.removeLayer(layer);
          cellLayers.delete(key);
        }
      }
    };

    const onMoveEnd = () => loadVisibleCells();
    map.on("moveend", onMoveEnd);

    void fetch(`${import.meta.env.BASE_URL}map/index.json`, { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`OSM index unavailable (${response.status})`);
        return (await response.json()) as OSMIndex;
      })
      .then((mapIndex) => {
        if (cancelled) return;
        index = mapIndex;
        for (const key of mapIndex.cells) availableCells.add(key);
        const xs = mapIndex.cells.map((key) => Number(key.split("_")[0]));
        const zs = mapIndex.cells.map((key) => Number(key.split("_")[1]));
        const minX = Math.min(...xs) * cellSize;
        const maxX = (Math.max(...xs) + 1) * cellSize;
        const minZ = Math.min(...zs) * cellSize;
        const maxZ = (Math.max(...zs) + 1) * cellSize;
        map.setMaxBounds(L.latLngBounds([[-maxZ, minX], [-minZ, maxX]]).pad(0.06));
        const initialFocus = focusLocationRef.current;
        const spawnX = initialFocus?.x ?? mapIndex.spawn?.[0] ?? 0;
        const spawnZ = initialFocus?.z ?? mapIndex.spawn?.[1] ?? 0;
        map.setView([-spawnZ, spawnX], initialFocus ? 0 : -1, { animate: false });
        indexReadyRef.current = true;

        for (const landmark of mapIndex.landmarks) {
          const pin = L.circleMarker([-landmark.z, landmark.x], {
            radius: 7,
            color: "#e9bd4a",
            weight: 2,
            fillColor: "#58d7c6",
            fillOpacity: 1,
          }).addTo(boundsLayer);
          pin.bindTooltip(landmark.name, { direction: "top", opacity: 0.96 });
          pin.on("click", () => onSelectRef.current?.({ id: landmark.id, name: landmark.name }));
        }
        setStatus(`OSM · ${mapIndex.cells.length.toLocaleString()} xarita katagi · 13 tuman`);
        loadVisibleCells();
      })
      .catch((error: unknown) => {
        if (!cancelled) setStatus(error instanceof Error ? error.message : "OSM xaritasi yuklanmadi");
      });

    return () => {
      cancelled = true;
      map.off("moveend", onMoveEnd);
      for (const controller of pending.values()) controller.abort();
      pending.clear();
      indexReadyRef.current = false;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  return (
    <section className="cityx-world-fallback" aria-label="Toshkent OSM 2D xaritasi">
      <div ref={mapElementRef} className="cityx-leaflet-map" />
      <div className="cityx-map-status" role="status">{status}</div>
      <div className="cityx-map-attribution">© OpenStreetMap contributors · ODbL 1.0</div>
    </section>
  );
}
