// Data access layer. Today: sample data in memory. Later: swap these functions for Supabase queries
// (same signatures) – pages never touch the data source directly.
import { DOCTORS, CLINICS, type Doctor, type Clinic } from '../data/sample';
import { SPECIALTIES, cityById } from '../data/geo';

export const IS_SAMPLE = true;

export interface DoctorFilter {
  q?: string; country?: string; city?: string; spec?: string; lang?: string;
  online?: boolean; verified?: boolean; kids?: boolean; maxPrice?: number; sort?: 'rel' | 'price' | 'rating';
}
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function matchesQ(q: string, hay: string[]) {
  const n = norm(q).trim(); if (!n) return true;
  // a specialty keyword (any language) counts as a match too
  const specHits = SPECIALTIES.filter(s => [...Object.values(s.name), ...s.kw].some(w => norm(w || '').includes(n))).map(s => s.id);
  return hay.some(h => norm(h).includes(n)) || specHits.some(id => hay.includes(id));
}

export function searchDoctors(f: DoctorFilter): Doctor[] {
  let r = DOCTORS.filter(d =>
    (!f.country || d.country === f.country) && (!f.city || d.city === f.city) &&
    (!f.spec || d.specialties.includes(f.spec)) && (!f.lang || (d.languages as string[]).includes(f.lang)) &&
    (!f.online || d.online) && (!f.verified || d.verified === 'verified') && (!f.kids || d.kids) &&
    (!f.maxPrice || d.price.initial <= f.maxPrice) &&
    (!f.q || matchesQ(f.q, [d.name, d.title, cityById(d.city)?.city.name.en || '', clinicById(d.clinicId || '')?.name || '', ...d.specialties])));
  if (f.sort === 'price') r = [...r].sort((a, b) => a.price.initial - b.price.initial);
  else if (f.sort === 'rating') r = [...r].sort((a, b) => (b.rating || 0) - (a.rating || 0));
  // relevance: verified first. Premium never changes verification and is shown separately as "Sponsored" (Phase 2).
  else r = [...r].sort((a, b) => (a.verified === 'verified' ? 0 : 1) - (b.verified === 'verified' ? 0 : 1));
  return r;
}
export function searchClinics(f: DoctorFilter & { hair?: boolean }): Clinic[] {
  return CLINICS.filter(c =>
    (!f.country || c.country === f.country) && (!f.city || c.city === f.city) && (!f.spec || c.specialties.includes(f.spec)) &&
    (!f.verified || c.verified === 'verified') && (!f.hair || c.hairTransplant) &&
    (!f.q || matchesQ(f.q, [c.name, c.address, ...c.specialties])));
}
export const doctorById = (id: string) => DOCTORS.find(d => d.id === id);
export const clinicById = (id: string) => CLINICS.find(c => c.id === id);
export const doctorsAtClinic = (id: string) => DOCTORS.filter(d => d.clinicId === id);
export const allDoctors = () => DOCTORS;
export const allClinics = () => CLINICS;
export const countDoctors = (f: DoctorFilter) => searchDoctors(f).length;

/** Next 6 days of availability from a doctor's weekly schedule (preview only; real slots come from the availability table). */
export function weekSlots(d: Doctor, from = new Date()) {
  const out: { date: Date; slots: string[] }[] = [];
  for (let i = 0; i < 6; i++) {
    const dt = new Date(from); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() + i);
    const open = d.days.includes(dt.getDay());
    const [h0, h1] = d.hours.split('–').map(x => parseInt(x));
    out.push({ date: dt, slots: open ? d.slots.filter(s => { const h = parseInt(s); return h >= h0 && h < h1; }) : [] });
  }
  return out;
}
