import React, { useEffect, useRef, useState } from 'react';
import { onLinkClick } from '../lib/router';

// Leaflet + OpenStreetMap, loaded from cdnjs only when a map is opened.
const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
declare global { interface Window { L?: any } }
let loading: Promise<any> | null = null;
function loadLeaflet(): Promise<any> {
  if (window.L) return Promise.resolve(window.L);
  if (loading) return loading;
  loading = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.min.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = LEAFLET + 'leaflet.min.js'; js.onload = () => res(window.L); js.onerror = rej; document.head.appendChild(js);
  });
  return loading;
}

export interface Pin { lat: number; lng: number; title: string; sub?: string; href: string }
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export default function MapView({ pins, className = 'h-[560px]' }: { pins: Pin[]; className?: string }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<any>(null); const layer = useRef<any>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let off = false;
    loadLeaflet().then(L => {
      if (off || !el.current) return;
      if (!map.current) {
        map.current = L.map(el.current, { scrollWheelZoom: false }).setView([2, 38], 4);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap' }).addTo(map.current);
        // internal links inside popups use the app router
        el.current.addEventListener('click', (e: MouseEvent) => { const a = (e.target as HTMLElement).closest('a'); if (a) onLinkClick({ ...e, currentTarget: a, preventDefault: () => e.preventDefault(), defaultPrevented: false } as any); });
      }
      layer.current?.remove();
      const icon = L.divIcon({ className: '', html: '<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;background:#1F63E0;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3);transform:rotate(-45deg)"></div>', iconSize: [22, 22], iconAnchor: [11, 22], popupAnchor: [0, -20] });
      layer.current = L.featureGroup(pins.map(p => L.marker([p.lat, p.lng], { icon }).bindPopup(`<a href="${p.href}" style="font-weight:700;color:#0B2545">${esc(p.title)}</a>${p.sub ? `<br><span style="color:#3B5578">${esc(p.sub)}</span>` : ''}`))).addTo(map.current);
      if (pins.length) map.current.fitBounds(layer.current.getBounds().pad(0.2), { maxZoom: 13 });
    }).catch(() => setErr(true));
    return () => { off = true; };
  }, [JSON.stringify(pins)]);
  useEffect(() => () => { map.current?.remove(); map.current = null; }, []);
  if (err) return <p className="rounded-2xl bg-brand-50 p-6 text-sm text-navy-600">Map unavailable.</p>;
  return <div ref={el} className={`z-0 w-full overflow-hidden rounded-3xl border border-brand-100 ${className}`} role="region" aria-label="Map" />;
}
