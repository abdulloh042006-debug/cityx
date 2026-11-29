import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, ArrowLeft, ArrowRight, Compass, Layers3, LocateFixed, MapPinned, Moon, RotateCcw, RotateCw, Search, Sun, UserRound, X } from "lucide-react";
import { DistrictItem } from "../api/client";
import { CityXMark } from "./CityXMark";
import { TashkentMap2DFallback } from "./TashkentMap2DFallback";
import { CitySearchPanel } from "./CitySearchPanel";
import type { OSMSearchSelection } from "./CitySearchPanel";
import { CitySceneEngine, LightingMode, QualityMode } from "../three/CitySceneEngine";
import type { MapLandmarkSelection } from "../three/TashkentMapLayer";

interface Props {
  districts: DistrictItem[];
  onSelectLandmark?: (selection: MapLandmarkSelection) => void;
  serviceStatus?: string | null;
}

type SelectedPlace = MapLandmarkSelection & { kind?: string; district?: string };

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch {
    return false;
  }
}

export const City3DViewport: React.FC<Props> = ({ districts, onSelectLandmark, serviceStatus }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CitySceneEngine | null>(null);
  const searchTriggerRef = useRef<HTMLButtonElement | null>(null);
  const focusLocationRef = useRef<{ x: number; z: number } | null>(null);
  const onSelectRef = useRef(onSelectLandmark);
  const [quality, setQuality] = useState<QualityMode>("hd");
  const [lighting, setLighting] = useState<LightingMode>("night");
  const [fallback2D, setFallback2D] = useState<boolean>(() => !detectWebGLSupport());
  const [fps, setFps] = useState<number | null>(null);
  const [mapStatus, setMapStatus] = useState("Toshkent OSM ma’lumotlari tayyorlanmoqda");
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [zonesOpen, setZonesOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [focusLocation, setFocusLocation] = useState<{ x: number; z: number } | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<SelectedPlace | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectLandmark;
  }, [onSelectLandmark]);

  useEffect(() => {
    if (fallback2D || !containerRef.current) return;
    try {
      const engine = new CitySceneEngine(containerRef.current, [], [], quality, lighting, {
        onSelectLandmark: (id, name) => {
          if (!name) return;
          const selection = { id, name };
          setSelectedPlace(selection);
          onSelectRef.current?.(selection);
        },
        onMapStatus: setMapStatus,
        onFpsUpdate: setFps,
        onContextLost: () => {
          setContextLost(true);
          setWebglError("WebGL pauza qilindi. OSM 2D xaritasiga o‘tishingiz mumkin.");
        },
        onContextRestored: () => {
          setContextLost(false);
          setWebglError(null);
        },
      });
      engineRef.current = engine;
      if (focusLocationRef.current) engine.focusCoordinates(focusLocationRef.current.x, focusLocationRef.current.z);
      setWebglError(null);
      setContextLost(false);
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch (error) {
      setWebglError("WebGL konteksti yaratilmadi; hozir OSM 2D fallback ishlayapti.");
      setFallback2D(true);
    }
  }, [fallback2D, quality]);

  useEffect(() => {
    engineRef.current?.setLighting(lighting);
  }, [lighting]);

  const chooseLighting = () => setLighting((value) => (value === "night" ? "day" : "night"));
  const show3D = !fallback2D;

  return (
    <section className="cityx-world-view" aria-label="CITYX Toshkent virtual shahri">
      {fallback2D ? (
        <TashkentMap2DFallback focusLocation={focusLocation} onStatus={setMapStatus} onSelectLandmark={(selection) => {
          setSelectedPlace(selection);
          onSelectRef.current?.(selection);
        }} />
      ) : (
        <div ref={containerRef} className="cityx-world-canvas" aria-label="Toshkentning interaktiv 3D OSM xaritasi" />
      )}
      <div className="cityx-world-vignette" aria-hidden="true" />

      <header className="cityx-world-topbar">
        <Link className="cityx-world-brand" to="/intro" aria-label="CITYX haqida">
          <CityXMark size="large" />
          <span><strong>CITYX</strong><small>TOSHKENT · DIGITAL CITY</small></span>
        </Link>
        <div className="cityx-map-state">
          <span className="cityx-live-dot" />
          <span><strong>REAL CITY LAYER</strong><small>{mapStatus}{fps !== null && show3D ? ` · ${fps} FPS` : ""}</small></span>
        </div>
        <div className="cityx-top-actions">
          <button
            ref={searchTriggerRef}
            type="button"
            className="cityx-search-trigger"
            onClick={() => setSearchOpen((value) => !value)}
            aria-expanded={searchOpen}
            aria-controls="cityx-search-panel"
            aria-label="Toshkentdan joy qidirish"
          ><Search size={16} /></button>
          <Link to="/auth" className="cityx-signin"><UserRound size={15} /><span>Kirish</span></Link>
          <Link to="/intro" className="cityx-about" aria-label="Mahsulot haqida"><Compass size={17} /></Link>
        </div>
      </header>

      <CitySearchPanel
        open={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          searchTriggerRef.current?.focus();
        }}
        onSelect={(place: OSMSearchSelection) => {
          const location = { x: place.x, z: place.z };
          focusLocationRef.current = location;
          setFocusLocation(location);
          engineRef.current?.focusCoordinates(place.x, place.z);
          setSelectedPlace({ id: place.id, name: place.name, kind: place.kind, district: place.district });
        }}
      />

      <div className="cityx-world-left">
        <div className="cityx-world-card cityx-map-identity">
          <div className="cityx-eyebrow"><MapPinned size={13} /> TOSHKENT, O‘ZBEKISTON</div>
          <h1>Shahar ichidasiz.</h1>
          <p>Haqiqiy ko‘chalar va bino konturlari · 500 m OSM kataklari.</p>
          <div className="cityx-source-chip"><span className="cityx-source-dot" /> OPENSTREETMAP · 27 NOV 2026</div>
        </div>

        <div className="cityx-world-card cityx-zone-card">
          <button className="cityx-zone-toggle" onClick={() => setZonesOpen((value) => !value)} aria-expanded={zonesOpen}>
            <span><Layers3 size={14} /> CITYX GAMEPLAY ZONELARI</span>
            <span className="cityx-prototype-tag">ALOHIY QATLAM</span>
          </button>
          {zonesOpen && <div className="cityx-zone-content">
            <p>Virtual hudud koordinatalari real geografik xaritadan alohida saqlanadi.</p>
            {districts.length ? <div className="cityx-zone-list">
              {districts.map((district) => <button key={district.id} className={selectedZone === district.id ? "selected" : ""} onClick={() => setSelectedZone(district.id)}>{district.name}</button>)}
            </div> : <div className="cityx-zone-offline">Gameplay hududlari uchun CityX API kerak.</div>}
            {selectedZone && <span className="cityx-zone-note">Tanlangan virtual hudud: {districts.find((item) => item.id === selectedZone)?.name}. Geografik nuqta bilan mapping hali ulanmagan.</span>}
          </div>}
        </div>
      </div>

      <div className="cityx-world-controls" aria-label={show3D ? "3D xarita boshqaruvi" : "Xarita ko‘rinishi boshqaruvi"}>
        {show3D ? <>
          <div className="cityx-control-group">
            <button onClick={() => engineRef.current?.zoom(-10)} aria-label="Yaqinlashtirish"><span>+</span></button>
            <button onClick={() => engineRef.current?.zoom(10)} aria-label="Uzoqlashtirish"><span>−</span></button>
          </div>
          <div className="cityx-control-group">
            <button onClick={() => engineRef.current?.rotate(-Math.PI / 4)} aria-label="Chapga aylantirish"><RotateCcw size={16} /></button>
            <button onClick={() => engineRef.current?.rotate(Math.PI / 4)} aria-label="O‘ngga aylantirish"><RotateCw size={16} /></button>
          </div>
          <div className="cityx-control-group">
            <button onClick={chooseLighting} aria-label={lighting === "night" ? "Kunduzgi yoritish" : "Tungi yoritish"}>{lighting === "night" ? <Sun size={16} /> : <Moon size={16} />}</button>
            <button onClick={() => setQuality((value) => (value === "hd" ? "lite" : "hd"))} aria-label="Grafika sifatini almashtirish"><span className="cityx-hd-label">{quality.toUpperCase()}</span></button>
          </div>
          <div className="cityx-control-group">
            <button onClick={() => {
              engineRef.current?.resetCamera();
              focusLocationRef.current = null;
              setFocusLocation(null);
              setSelectedPlace(null);
            }} aria-label="Boshlang‘ich ko‘rinishga qaytish"><LocateFixed size={16} /></button>
            <button onClick={() => setFallback2D(true)} aria-label="2D xaritaga o‘tish"><span className="cityx-hd-label">2D</span></button>
          </div>
        </> : <div className="cityx-control-group">
          <button onClick={() => setFallback2D(false)} aria-label="3D WebGL ko‘rinishini qayta sinash"><span className="cityx-hd-label">3D</span></button>
        </div>}
      </div>

      {selectedPlace && <aside className="cityx-selected-place" aria-live="polite">
        <button className="cityx-selected-close" aria-label="Joy ma’lumotini yopish" onClick={() => setSelectedPlace(null)}><X size={15} /></button>
        <span className="cityx-eyebrow"><MapPinned size={12} /> {selectedPlace.kind ? `${selectedPlace.kind.toUpperCase()} · OSM` : "OSM LANDMARK · MANBA JOYI"}</span>
        <strong>{selectedPlace.name}</strong>
        <small>{selectedPlace.district ? `${selectedPlace.district} · OSM koordinatasi` : "OSM ma’lumotidagi haqiqiy joy koordinatasi"}</small>
      </aside>}

      {serviceStatus && <div className="cityx-service-status" role="status">{serviceStatus}</div>}
      {webglError && <div className={fallback2D ? "cityx-render-status cityx-fallback-status" : "cityx-render-status"} role="status">{webglError}</div>}
      {contextLost && !webglError && <div className="cityx-render-status" role="status">WebGL tiklanmoqda</div>}

      <footer className="cityx-world-footer">
        <div className="cityx-attribution">© OpenStreetMap contributors · ODbL 1.0 <span>·</span> Geofabrik Uzbekistan · 27.11.2026</div>
        <div className="cityx-gesture-hint">{show3D ? <><ArrowLeft size={13} /><ArrowRight size={13} /> Aylantirish <span>·</span> g‘ildirak: yaqinlashtirish <span>·</span> Shift + sudrash: pan</> : <>Sudrash: pan <span>·</span> + / −: yaqinlashtirish</>}</div>
        <div className="cityx-zoom-hint"><span className="cityx-mini-crosshair"><ArrowDownToLine size={12} /></span> {show3D ? "Map projection · 3D orbit" : "OSM vector · 2D Lite"}
          <button className="sr-only" onClick={() => setZonesOpen(true)}>Hudud qatlamini ochish</button>
        </div>
      </footer>
    </section>
  );
};
