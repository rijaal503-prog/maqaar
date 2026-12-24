// Data access layer. Today: sample data in memory. Later: swap these functions for Supabase queries
// (same signatures) – pages never touch the data source directly.
import { DOCTORS as SAMPLE_DOCTORS, CLINICS as SAMPLE_CLINICS, type Doctor, type Clinic } from '../data/sample';
import { rest } from './supa';
import { SPECIALTIES, cityById } from '../data/geo';

// Starts with clearly labeled samples; switches to the real Supabase listings as soon as at least one is published.
let DOCTORS: Doctor[] = SAMPLE_DOCTORS;
let CLINICS: Clinic[] = SAMPLE_CLINICS;
export let IS_SAMPLE = true;
export let SOURCE: 'sample' | 'supabase' | 'offline' = 'sample';
const subs = new Set<() => void>();
export const onData = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

type Row = Record<string, any>;
const DOC_COLS = 'id,slug,full_name,title,gender,photo_url,about,country_id,city_id,years_experience,qualifications,experience,online,in_clinic,sees_children,verification,premium,' +
  'doctor_specialties(specialty_id),doctor_languages(lang),services(kind,price,price_status),availability(weekday,start_time,end_time),clinic_doctors(clinic_id)';
const CL_COLS = 'id,slug,name,logo_url,photos,about,country_id,city_id,address,lat,lng,phone,hours,hair_transplant,verification,premium,clinic_specialties(specialty_id),services(name,kind,price,price_status)';
const txt = (j: any) => (typeof j === 'string' ? j : j?.en || Object.values(j || {})[0] || '') as string;
const vs = (v: string) => (v === 'verified' || v === 'pending' ? v : 'unverified') as Doctor['verified'];

function mapDoctor(r: Row, clinicSlug: Record<string, string>): Doctor {
  const sv = (k: string) => (r.services || []).find((s: Row) => s.kind === k);
  const av: Row[] = r.availability || [];
  const h0 = av.length ? av.map(a => a.start_time).sort()[0].slice(0, 5) : '09:00';
  const h1 = av.length ? av.map(a => a.end_time).sort().slice(-1)[0].slice(0, 5) : '17:00';
  const slots: string[] = []; for (let m = +h0.slice(0, 2) * 60 + +h0.slice(3); m < +h1.slice(0, 2) * 60 + +h1.slice(3); m += 30) slots.push(`${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return {
    id: r.slug, sample: false, name: r.full_name, title: r.title || '', gender: r.gender === 'm' ? 'm' : 'f',
    country: r.country_id, city: r.city_id, clinicId: clinicSlug[(r.clinic_doctors || [])[0]?.clinic_id],
    specialties: (r.doctor_specialties || []).map((x: Row) => x.specialty_id), languages: (r.doctor_languages || []).map((x: Row) => x.lang),
    years: r.years_experience || 0, qualifications: r.qualifications || [], experience: r.experience || [], about: txt(r.about),
    price: { initial: +(sv('initial')?.price || 0), followup: sv('followup') ? +sv('followup').price : undefined, online: sv('online') ? +sv('online').price : undefined, status: sv('initial')?.price_status === 'confirmed' ? 'confirmed' : 'estimated' },
    online: !!r.online, inClinic: r.in_clinic !== false, kids: !!r.sees_children, verified: vs(r.verification), premium: !!r.premium,
    reviewCount: 0, hours: `${h0}–${h1}`, days: [...new Set(av.map(a => +a.weekday))], slots, photo: r.photo_url || undefined,
  };
}
function mapClinic(r: Row): Clinic {
  return {
    id: r.slug, sample: false, name: r.name, country: r.country_id, city: r.city_id, address: r.address || '', lat: r.lat || 0, lng: r.lng || 0,
    phone: r.phone || '', hours: typeof r.hours === 'string' ? r.hours : '', specialties: (r.clinic_specialties || []).map((x: Row) => x.specialty_id),
    verified: vs(r.verification), premium: !!r.premium, hairTransplant: !!r.hair_transplant, reviewCount: 0, about: txt(r.about), logo: r.logo_url || undefined, photos: r.photos || [],
    services: (r.services || []).map((s: Row) => ({ name: s.name, usd: +s.price, status: s.price_status === 'confirmed' ? 'confirmed' : 'estimated' })),
  };
}

/** Load published listings from Supabase. Samples stay only while nothing real is published. */
export async function loadLive() {
  try {
    const [d, c] = await Promise.all([
      rest<Row[]>(`doctors?select=${DOC_COLS}&status=eq.published`),
      rest<Row[]>(`clinics?select=${CL_COLS}&status=eq.published`),
    ]);
    SOURCE = 'supabase';
    if (d.length || c.length) {
      const slug: Record<string, string> = {}; c.forEach(x => { slug[x.id] = x.slug; });
      DOCTORS = d.map(x => mapDoctor(x, slug)); CLINICS = c.map(mapClinic); IS_SAMPLE = false;
    }
  } catch { SOURCE = 'offline'; }
  subs.forEach(f => f());
}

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
