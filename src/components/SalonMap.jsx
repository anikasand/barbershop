import { useEffect, useRef, useState } from 'react'
import { Minus, Plus, LocateFixed } from 'lucide-react'
import { SALON } from '@/data/mock'

// Neutrale Graustufen für die Vektorkarte (OpenFreeMap „Positron“, frei nutzbar)
const PALETTE = {
  background: '#efefef',
  park: '#e6e6e6',
  water: '#d8dadc',
  landuse_residential: '#ececec',
  building: '#e0e0e0',
}

/**
 * Vektorkarte mit Anflug beim Hereinscrollen, 3D-Gebäuden und eigenem Marker.
 * MapLibre wird erst geladen, wenn der Bereich in die Nähe kommt.
 */
export default function SalonMap({ className }) {
  const el = useRef(null)
  const mapRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let map
    let cancelled = false
    const center = [SALON.lng, SALON.lat]

    const init = async () => {
      const [{ default: maplibregl }] = await Promise.all([import('maplibre-gl'), import('maplibre-gl/dist/maplibre-gl.css')])
      if (cancelled) return
      try {
        map = new maplibregl.Map({
          container: el.current,
          style: 'https://tiles.openfreemap.org/styles/positron',
          center,
          zoom: 12.2,
          pitch: 0,
          bearing: 0,
          attributionControl: { compact: true },
          scrollZoom: false,
          dragRotate: true,
          fadeDuration: 0,
        })
      } catch {
        setFailed(true)
        return
      }
      mapRef.current = map

      map.on('style.load', () => {
        for (const [id, color] of Object.entries(PALETTE)) {
          if (!map.getLayer(id)) continue
          map.setPaintProperty(id, id === 'background' ? 'background-color' : 'fill-color', color)
        }
        if (map.getLayer('building')) {
          map.addLayer(
            {
              id: 'building-3d',
              type: 'fill-extrusion',
              source: 'openmaptiles',
              'source-layer': 'building',
              minzoom: 14,
              paint: {
                'fill-extrusion-color': '#e4e4e4',
                'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
                'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
                'fill-extrusion-opacity': 0.9,
              },
            },
            'tunnel_motorway_casing',
          )
        }
      })

      // eigener Marker
      const pin = document.createElement('div')
      pin.className = 'salon-pin'
      pin.innerHTML = `<span class="salon-pin__pulse"></span><span class="salon-pin__dot">B</span><span class="salon-pin__label">${SALON.name}</span>`
      new maplibregl.Marker({ element: pin, anchor: 'center' }).setLngLat(center).addTo(map)

      // Anflug, sobald die Karte sichtbar ist
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return
          io.disconnect()
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
          const target = { center, zoom: 16.2, pitch: 55, bearing: -28 }
          map.once('idle', () => (reduce ? map.jumpTo(target) : map.flyTo({ ...target, duration: 4200, curve: 1.3, essential: true })))
        },
        { threshold: 0.4 },
      )
      io.observe(el.current)
      map.on('remove', () => io.disconnect())
    }
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        init().catch(() => setFailed(true))
      },
      { rootMargin: '600px' },
    )
    near.observe(el.current)

    return () => {
      cancelled = true
      near.disconnect()
      map?.remove()
    }
  }, [])

  const zoom = (d) => mapRef.current?.easeTo({ zoom: mapRef.current.getZoom() + d, duration: 400 })
  const recenter = () => mapRef.current?.flyTo({ center: [SALON.lng, SALON.lat], zoom: 16.2, pitch: 55, bearing: -28, duration: 1600 })

  return (
    <div className={`relative overflow-hidden bg-[#efefef] ${className ?? ''}`}>
      <div ref={el} className="!absolute inset-0 size-full" />
      {failed && (
        <iframe
          title="Karte"
          className="absolute inset-0 size-full grayscale"
          loading="lazy"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${SALON.lng - 0.006}%2C${SALON.lat - 0.003}%2C${SALON.lng + 0.006}%2C${SALON.lat + 0.003}&layer=mapnik&marker=${SALON.lat}%2C${SALON.lng}`}
        />
      )}
      {!failed && (
        <div className="absolute top-4 right-4 flex flex-col overflow-hidden rounded-full border border-black/10 bg-white/90 shadow-sm backdrop-blur">
          <button onClick={() => zoom(1)} className="grid size-9 place-items-center hover:bg-black/5" aria-label="Hineinzoomen">
            <Plus className="size-4" />
          </button>
          <button onClick={() => zoom(-1)} className="grid size-9 place-items-center border-t border-black/10 hover:bg-black/5" aria-label="Herauszoomen">
            <Minus className="size-4" />
          </button>
          <button onClick={recenter} className="grid size-9 place-items-center border-t border-black/10 hover:bg-black/5" aria-label="Zum Salon">
            <LocateFixed className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
