'use client'

import { useState } from 'react'

const landmarks = [
  { name: 'Toshkent teleminorasi', x: 50, y: 27, style: 'tower' },
  { name: 'Tashkent City', x: 64, y: 37, style: 'mall' },
  { name: 'Yapon bog‘i', x: 24, y: 52, style: 'park' },
  { name: 'Humo Arena', x: 76, y: 59, style: 'stadium' },
  { name: 'Minor masjidi', x: 37, y: 35, style: 'tower small' },
  { name: 'Chorsu bozori', x: 57, y: 62, style: 'metro' },
  { name: 'Amir Temur maydoni', x: 44, y: 68, style: 'home' },
  { name: 'Magic City', x: 30, y: 42, style: 'mall small' },
]

type CitySceneProps = { selectedPlace: string; onSelect: (place: string) => void }

// Marker positions are illustrative UI coordinates, not geographic coordinates.
export function CityScene({ selectedPlace, onSelect }: CitySceneProps) {
  const [zoom, setZoom] = useState(1)
  return (
    <div className="scene-wrap" id="city">
      <div className="scene-art" style={{ transform: `scale(${zoom})` }} />
      <div className="scene-vignette" />
      <div className="scene-grid" />
      {landmarks.map((place) => (
        <button key={place.name} className={`map-pin ${place.style} ${selectedPlace === place.name ? 'selected' : ''}`} style={{ left: `${place.x}%`, top: `${place.y}%` }} onClick={() => onSelect(place.name)} aria-label={`${place.name} joyini tanlash`}>
          <span className="pin-building"><i /><i /><i /></span><span className="pin-label">{place.name}</span>
        </button>
      ))}
      <div className="zoom-control"><button aria-label="Yaqinlashtirish" onClick={() => setZoom((value) => Math.min(1.2, value + 0.05))}>+</button><span>{Math.round(zoom * 100)}%</span><button aria-label="Uzoqlashtirish" onClick={() => setZoom((value) => Math.max(0.9, value - 0.05))}>−</button></div>
    </div>
  )
}
