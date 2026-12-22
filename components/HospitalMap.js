'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Leaflet + OpenStreetMap. Uses circle markers so no marker image assets are needed.
export default function HospitalMap({ hospitals }) {
  const el = useRef(null);
  useEffect(() => {
    let map;
    (async () => {
      const L = (await import('leaflet')).default;
      map = L.map(el.current).setView([22.9, 87.5], 5);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 18 }).addTo(map);
      const pts = hospitals.filter((h) => h.location?.lat != null);
      pts.forEach((h) => L.circleMarker([h.location.lat, h.location.lng], { radius: 8, color: '#e5391f', fillColor: '#e5391f', fillOpacity: 0.8 })
        .bindPopup(`<b>${h.name.replace(/[<>]/g, '')}</b><br>${h.city}<br>${h.organs.join(', ')}`).addTo(map));
      if (pts.length) map.fitBounds(pts.map((h) => [h.location.lat, h.location.lng]), { padding: [40, 40], maxZoom: 9 });
    })();
    return () => map?.remove();
  }, [hospitals]);
  return <div ref={el} className="map" role="img" aria-label="Map of transplant hospitals" />;
}
