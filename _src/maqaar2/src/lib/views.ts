// Counts a profile view once per visitor per day (server de-duplicates). Skips automated browsers and crawlers.
import { useEffect } from 'react';
import { rpc } from './supa';
function visitor() { try { let v = localStorage.getItem('mq2_v'); if (!v) { v = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem('mq2_v', v); } return v; } catch { return ''; } }
export function useViewLog(doctor?: string, clinic?: string) {
  useEffect(() => {
    if (!doctor && !clinic) return;
    if ((navigator as any).webdriver || /bot|crawl|spider|slurp|preview|headless/i.test(navigator.userAgent)) return;
    const v = visitor(); if (!v) return;
    const t = setTimeout(() => rpc('log_view', { p_doctor: doctor || null, p_clinic: clinic || null, p_visitor: v }).catch(() => {}), 1500);   // a real visit, not a bounce
    return () => clearTimeout(t);
  }, [doctor, clinic]);
}
