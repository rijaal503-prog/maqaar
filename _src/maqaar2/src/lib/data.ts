// Data access layer. Real listings only (Supabase). Each page starts from the snapshot the build put in
// window.__MQ__ (so the HTML is complete for search engines), then refreshes from Supabase in the browser.
import type { Doctor, Clinic } from '../data/types';
import { rest } from './supa';
import { SPECIALTIES, cityById } from '../data/geo';

export interface Snapshot { d?: Doctor[]; c?: Clinic[]; p?: any[]; co?: any[]; k?: any[] }
export const snap = (): Snapshot => ((globalThis as { __MQ__?: Snapshot }).__MQ__ || {});
let live: { d?: Doctor[]; c?: Clinic[] } = {};
const DOCS = () => live.d ?? snap().d ?? [];
const CLS = () => live.c ?? snap().c ?? [];
export let SOURCE: 'snapshot' | 'supabase' | 'offline' = 'snapshot';
const subs = new Set<() => void>();
export const onData = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

type Row = Record<string, any>;
export const DOC_COLS = 'id,slug,full_name,title,gender,photo_url,about,country_id,city_id,years_experience,qualifications,experience,online,in_clinic,sees_children,verification,premium,phone,whatsapp,is_sample,' +
  'doctor_specialties(specialty_id),doctor_languages(lang),services(kind,price,price_status),availability(weekday,start_time,end_time),clinic_doctors(clinic_id)';
export const CL_COLS = 'id,slug,name,logo_url,photos,about,country_id,city_id,address,lat,lng,phone,whatsapp,is_sample,hours,hair_transplant,verification,premium,clinic_specialties(specialty_id),services(name,kind,price,price_status)';
const txt = (j: any) => (typeof j === 'string' ? j : j?.en || Object.values(j || {})[0] || '') as string;
const vs = (v: string) => (v === 'verified' || v === 'pending' ? v : 'unverified') as Doctor['verified'];

export function mapDoctor(r: Row, clinicSlug: Record<string, string>): Doctor {
  const sv = (k: string) => (r.services || []).find((s: Row) => s.kind === k);
  const av: Row[] = r.availability || [];
  const h0 = av.length ? av.map(a => a.start_time).sort()[0].slice(0, 5) : '09:00';
  const h1 = av.length ? av.map(a => a.end_time).sort().slice(-1)[0].slice(0, 5) : '17:00';
  const slots: string[] = []; for (let m = +h0.slice(0, 2) * 60 + +h0.slice(3); m < +h1.slice(0, 2) * 60 + +h1.slice(3); m += 30) slots.push(`${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return {
    id: r.slug, sample: !!r.is_sample, name: r.full_name, title: r.title || '', gender: r.gender === 'm' ? 'm' : 'f',
    country: r.country_id, city: r.city_id, clinicId: clinicSlug[(r.clinic_doctors || [])[0]?.clinic_id],
    specialties: (r.doctor_specialties || []).map((x: Row) => x.specialty_id), languages: (r.doctor_languages || []).map((x: Row) => x.lang),
    years: r.years_experience || 0, qualifications: r.qualifications || [], experience: r.experience || [], about: txt(r.about),
    price: { initial: +(sv('initial')?.price || 0), followup: sv('followup') ? +sv('followup').price : undefined, online: sv('online') ? +sv('online').price : undefined, status: sv('initial')?.price_status === 'confirmed' ? 'confirmed' : 'estimated' },
    online: !!r.online, inClinic: r.in_clinic !== false, kids: !!r.sees_children, verified: vs(r.verification), premium: !!r.premium,
    reviewCount: 0, hours: `${h0}–${h1}`, days: [...new Set(av.map(a => +a.weekday))], slots, photo: r.photo_url || undefined, phone: r.phone || undefined, whatsapp: r.whatsapp || undefined, uid: r.id, avail: av.map(a => ({ weekday: +a.weekday, start_time: String(a.start_time).slice(0, 5), end_time: String(a.end_time).slice(0, 5) })),
  };
}
export function mapClinic(r: Row): Clinic {
  return {
    id: r.slug, sample: !!r.is_sample, name: r.name, country: r.country_id, city: r.city_id, address: r.address || '', lat: r.lat || 0, lng: r.lng || 0,
    phone: r.phone || '', hours: typeof r.hours === 'string' ? r.hours : '', specialties: (r.clinic_specialties || []).map((x: Row) => x.specialty_id),
    verified: vs(r.verification), premium: !!r.premium, hairTransplant: !!r.hair_transplant, reviewCount: 0, about: txt(r.about), logo: r.logo_url || undefined, photos: r.photos || [], whatsapp: r.whatsapp || undefined, uid: r.id,
    services: (r.services || []).map((s: Row) => ({ name: s.name, usd: +s.price, status: s.price_status === 'confirmed' ? 'confirmed' : 'estimated' })),
  };
}

/** Map raw rows + rating views into listing objects (used by the browser and the build). */
export function withRatings(d: Row[], c: Row[], dr: Row[], cr: Row[]) {
  const slug: Record<string, string> = {}; c.forEach(x => { slug[x.id] = x.slug; });
  const docs = d.map(x => { const m = mapDoctor(x, slug); const r = dr.find(y => y.doctor_id === x.id); if (r) { m.rating = +r.rating; m.reviewCount = +r.reviews; } return m; });
  const cls = c.map(x => { const m = mapClinic(x); const r = cr.find(y => y.clinic_id === x.id); if (r) { m.rating = +r.rating; m.reviewCount = +r.reviews; } return m; });
  return { d: docs, c: cls };
}
/** Refresh published listings from Supabase. */
export async function loadLive() {
  try {
    const [d, c, dr, cr] = await Promise.all([
      rest<Row[]>(`doctors?select=${DOC_COLS}&status=eq.published`),
      rest<Row[]>(`clinics?select=${CL_COLS}&status=eq.published`),
      rest<Row[]>('doctor_ratings?select=*').catch(() => []),
      rest<Row[]>('clinic_ratings?select=*').catch(() => []),
    ]);
    SOURCE = 'supabase';
    live = withRatings(d, c, dr, cr);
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
  let r = DOCS().filter(d =>
    (!f.country || d.country === f.country) && (!f.city || d.city === f.city) &&
    (!f.spec || d.specialties.includes(f.spec)) && (!f.lang || (d.languages as string[]).includes(f.lang)) &&
    (!f.online || d.online) && (!f.verified || d.verified === 'verified') && (!f.kids || d.kids) &&
    (!f.maxPrice || d.price.initial <= f.maxPrice) &&
    (!f.q || matchesQ(f.q, [d.name, d.title, cityById(d.city)?.city.name.en || '', clinicById(d.clinicId || '')?.name || '', ...d.specialties])));
  if (f.sort === 'price') r = [...r].sort((a, b) => a.price.initial - b.price.initial);
  else if (f.sort === 'rating') r = [...r].sort((a, b) => (b.rating || 0) - (a.rating || 0));
  // relevance: verified first. Premium never changes verification and is shown separately as "Sponsored" (Phase 2).
  else r = [...r].sort((a, b) => (a.verified === 'verified' ? 0 : 1) - (b.verified === 'verified' ? 0 : 1));
  // sample listings always come after real providers
  return [...r].sort((a, b) => +a.sample - +b.sample);
}
export function searchClinics(f: DoctorFilter & { hair?: boolean }): Clinic[] {
  return CLS().filter(c =>
    (!f.country || c.country === f.country) && (!f.city || c.city === f.city) && (!f.spec || c.specialties.includes(f.spec)) &&
    (!f.verified || c.verified === 'verified') && (!f.hair || c.hairTransplant) &&
    (!f.q || matchesQ(f.q, [c.name, c.address, ...c.specialties]))).sort((a, b) => +a.sample - +b.sample);
}
export const doctorById = (id: string) => DOCS().find(d => d.id === id);
export const clinicById = (id: string) => CLS().find(c => c.id === id);
export const doctorsAtClinic = (id: string) => DOCS().filter(d => d.clinicId === id);
export const allDoctors = () => DOCS();
export const allClinics = () => CLS();
export const countDoctors = (f: DoctorFilter) => searchDoctors(f).length;

/** Next 6 days of availability from a doctor's weekly schedule (preview only; real slots come from the availability table). */
export function weekSlots(d: Doctor, from = new Date()) {
  const out: { date: Date; slots: string[] }[] = [];
  const m = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  for (let i = 0; i < 6; i++) {
    const dt = new Date(from); dt.setHours(0, 0, 0, 0); dt.setDate(dt.getDate() + i);
    let slots: string[] = [];
    if (d.avail?.length) {
      for (const a of d.avail.filter(x => x.weekday === dt.getDay()))
        for (let t = m(a.start_time); t + 30 <= m(a.end_time); t += 30) slots.push(`${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
      slots = [...new Set(slots)].sort();
    } else if (d.days.includes(dt.getDay())) {
      const [h0, h1] = d.hours.split('–').map(x => parseInt(x));
      slots = d.slots.filter(s => { const h = parseInt(s); return h >= h0 && h < h1; });
    }
    out.push({ date: dt, slots });
  }
  return out;
}
