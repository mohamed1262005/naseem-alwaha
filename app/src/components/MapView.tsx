import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type MapPoint = { id: string; lat: number; lng: number; label?: string; sub?: string };

export default function MapView({ points = [], height = 300, center, zoom = 12, onPick }: {
  points?: MapPoint[]; height?: number; center?: [number, number]; zoom?: number;
  onPick?: (lat: number, lng: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false }).setView(center || [24.2075, 55.7447], zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => { if (pick.current) pick.current(e.latlng.lat, e.latlng.lng); });
    map.current = m;
    setTimeout(() => m.invalidateSize(), 120);
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const icon = L.divIcon({
      className: '',
      html: '<div style="width:16px;height:16px;border-radius:9999px;background:#C6A664;border:2px solid #101C28;box-shadow:0 0 0 5px rgba(198,166,100,.22)"></div>',
      iconSize: [16, 16], iconAnchor: [8, 8],
    });
    const pts = points.filter((p) => p.lat && p.lng);
    pts.forEach((p) => {
      const box = document.createElement('div');
      box.style.cssText = 'font:12px/1.4 Cairo,system-ui;direction:rtl;text-align:right';
      const b = document.createElement('strong'); b.textContent = p.label || ''; box.appendChild(b);
      if (p.sub) { const s = document.createElement('div'); s.textContent = p.sub; box.appendChild(s); }
      L.marker([p.lat, p.lng], { icon }).addTo(g).bindPopup(box);
    });
    if (pts.length === 1) m.setView([pts[0].lat, pts[0].lng], 15);
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng] as [number, number])).pad(0.25), { maxZoom: 15 });
  }, [points]);

  return <div ref={el} style={{ height }} className="rounded-2xl overflow-hidden border border-gray-200 z-0" />;
}
