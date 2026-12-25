// Packages & Experiences: shared types and helpers (public pages, business dashboard, admin).
import { tx } from './i18n';
import { snap } from './data';

export interface PkgCard {
  id: string; slug: string; name: string; category_id: string; short_desc: string | null; price: number; promo_price: number | null; currency: string;
  duration_min: number; sessions: number; country_id: string | null; city_id: string | null; address: string | null; cover_url: string | null;
  published_at: string | null; is_sample: boolean; org_id: string; business_name: string; clinic_slug: string | null; verification: string;
  business_logo: string | null; rating: number | null; review_count: number; bookings: number; promos: string[] | null;
}
export interface PkgCat { id: string; name: Record<string, string>; sort: number; active: boolean }
export const CARD_COLS = '*';

export const cats = (): PkgCat[] => ((snap() as any).pkc as PkgCat[] | undefined) || [];
export const catLabel = (list: PkgCat[], id: string) => { const c = list.find(x => x.id === id); return c ? tx(c.name as any) : id; };
export const nowPrice = (p: { price: number; promo_price: number | null }) => +(p.promo_price ?? p.price);
export const discountPct = (p: { price: number; promo_price: number | null }) => p.promo_price ? Math.round((1 - +p.promo_price / +p.price) * 100) : 0;
export const money = (n: number, cur: string) => { try { return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch { return `${cur} ${n}`; } };
export const duration = (m: number) => m < 60 ? `${m} ${tx({ en: 'min', so: 'daqiiqo' })}` : m % 60 ? `${Math.floor(m / 60)} ${tx({ en: 'h', so: 'saac' })} ${m % 60} ${tx({ en: 'min', so: 'daq' })}` : `${m / 60} ${tx({ en: m === 60 ? 'hour' : 'hours', so: 'saac' })}`;
export const promoLabel = (p: PkgCard) => p.promos?.includes('sponsored') || p.promos?.includes('category_top') ? tx({ en: 'Sponsored', so: 'Xayeysiis' }) : p.promos?.length ? tx({ en: 'Featured', so: 'La soo bandhigay' }) : null;

/** Nairobi-time slots for one day from weekly availability (matches the server's alignment rule) */
export interface Avail { weekday: number; start_time: string; end_time: string; capacity: number }
export function daySlots(date: string, av: Avail[], durMin: number): string[] {
  const dow = new Date(`${date}T12:00:00+03:00`).getUTCDay();
  const out: string[] = [];
  av.filter(a => a.weekday === dow).forEach(a => {
    const s = toMin(a.start_time), e = toMin(a.end_time);
    for (let m = s; m + durMin <= e; m += durMin) out.push(`${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  });
  return [...new Set(out)].sort();
}
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const isoAt = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+03:00`).toISOString();
export const nboDate = (d = new Date()) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 10);
export const addDays = (date: string, n: number) => new Date(new Date(`${date}T12:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);
export const WEEKDAYS = () => [tx({ en: 'Sun', so: 'Axd' }), tx({ en: 'Mon', so: 'Isn' }), tx({ en: 'Tue', so: 'Tal' }), tx({ en: 'Wed', so: 'Arb' }), tx({ en: 'Thu', so: 'Kha' }), tx({ en: 'Fri', so: 'Jim' }), tx({ en: 'Sat', so: 'Sab' })];
export const STATUS_LABEL: Record<string, [string, string, string]> = {
  pending: ['Pending', 'Sugitaan', 'bg-amber-100 text-amber-800'], confirmed: ['Confirmed', 'La xaqiijiyay', 'bg-brand-100 text-brand-700'],
  completed: ['Completed', 'La dhammeeyay', 'bg-slate-200 text-slate-700'], cancelled: ['Cancelled', 'La joojiyay', 'bg-rose-100 text-rose-700'], refunded: ['Refunded', 'Lacag-celin', 'bg-rose-100 text-rose-700'],
  draft: ['Draft', 'Qabyo', 'bg-slate-100 text-slate-700'], published: ['Live', 'Waa muuqdaa', 'bg-brand-100 text-brand-700'], rejected: ['Not approved', 'Lama ansixin', 'bg-rose-100 text-rose-700'], suspended: ['Suspended', 'La hakiyay', 'bg-rose-100 text-rose-700'],
  awaiting_payment: ['Awaiting payment', 'Lacag ayaa la sugayaa', 'bg-amber-100 text-amber-800'], active: ['Active', 'Firfircoon', 'bg-brand-100 text-brand-700'], redeemed: ['Redeemed', 'La isticmaalay', 'bg-slate-200 text-slate-700'], expired: ['Expired', 'Dhacay', 'bg-slate-100 text-slate-600'],
};
