// Packages & Experiences — public side: home section, browse + compare, package page with booking and gift purchase, voucher page, "my packages".
import React, { useEffect, useMemo, useState } from 'react';
import { LuClock, LuMapPin, LuStar, LuGift, LuCalendarCheck, LuCheck, LuSearch, LuX, LuShieldCheck, LuLayers, LuChevronLeft, LuChevronRight, LuMessageCircle, LuCopy, LuSparkles } from 'react-icons/lu';
import { tx, getLang } from '../lib/i18n';
import { rest, rpc } from '../lib/supa';
import { href, navigate } from '../lib/router';
import { useAuth } from '../lib/auth';
import { snap } from '../lib/data';
import { COUNTRIES, cityById } from '../data/geo';
import { A, Section, VerifyBadge, SampleBadge, cx } from '../components/ui';
import { useMounted } from '../components/Cards';
import { type PkgCard, type PkgCat, type Avail, cats, catLabel, nowPrice, discountPct, money, duration, promoLabel, daySlots, isoAt, nboDate, addDays, STATUS_LABEL } from '../lib/packages';

const T = (en: string, so: string) => tx({ en, so });
const place = (id: string | null) => { const r = id ? cityById(id) : null; return r ? `${tx(r.city.name)}, ${tx(r.country.name)}` : ''; };
const inp = 'w-full rounded-xl border border-brand-200 bg-white px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';
export const Pill = ({ s }: { s: string }) => { const x = STATUS_LABEL[s]; return <span className={cx('inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold', x?.[2] || 'bg-slate-100')}>{x ? T(x[0], x[1]) : s}</span>; };

function useLive<T>(path: string | null, initial: T) {
  const [d, setD] = useState<T>(initial);
  useEffect(() => { if (!path) return; let ok = true; rest<T>(path).then(r => ok && setD(r)).catch(() => {}); return () => { ok = false; }; }, [path]);
  return d;
}
const useCats = () => useLive<PkgCat[]>('package_categories?select=*&order=sort.asc', cats());

/* ───────── card ───────── */
export function PackageCard({ p, list, compare, onCompare }: { p: PkgCard; list: PkgCat[]; compare?: boolean; onCompare?: () => void }) {
  const lang = getLang(); const off = discountPct(p); const promo = promoLabel(p);
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-brand-100 bg-white transition-shadow hover:shadow-lg">
      <A to={href(lang, 'package', p.slug)} className="relative block aspect-[4/3] overflow-hidden bg-brand-50">
        {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <div className="grid size-full place-items-center text-brand-300"><LuSparkles className="size-12" /></div>}
        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          {off > 0 && <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">−{off}%</span>}
          {promo && <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-navy-900">{promo}</span>}
          {p.is_sample && <SampleBadge />}
        </div>
      </A>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs font-semibold text-brand-700">{catLabel(list, p.category_id)}</span>
        <A to={href(lang, 'package', p.slug)} className="font-bold leading-snug text-navy-900 hover:text-brand-700">{p.name}</A>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-navy-600"><span className="truncate">{p.business_name}</span><VerifyBadge s={p.verification as any} compact /></div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-navy-600">
          <span className="inline-flex items-center gap-1"><LuClock className="size-3.5" />{duration(p.duration_min)}{p.sessions > 1 && ` × ${p.sessions}`}</span>
          {p.city_id && <span className="inline-flex items-center gap-1"><LuMapPin className="size-3.5" />{tx(cityById(p.city_id)?.city.name as any)}</span>}
          {p.rating ? <span className="inline-flex items-center gap-1"><LuStar className="size-3.5 fill-amber-400 text-amber-400" />{p.rating} ({p.review_count})</span> : null}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>{p.promo_price && <span className="me-1.5 text-sm text-navy-600 line-through">{money(+p.price, p.currency)}</span>}<span className="text-xl font-extrabold text-navy-900">{money(nowPrice(p), p.currency)}</span></div>
          {onCompare && <label className="flex items-center gap-1 text-xs text-navy-600"><input type="checkbox" checked={!!compare} onChange={onCompare} className="accent-brand-600" />{T('Compare', 'Isbarbardhig')}</label>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <A to={href(lang, 'package', p.slug)} className="rounded-full border border-brand-200 py-2 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50">{T('View details', 'Faahfaahin')}</A>
          <A to={href(lang, 'package', p.slug, { book: '1' })} className="rounded-full bg-brand-600 py-2 text-center text-sm font-semibold text-white hover:bg-brand-700">{T('Book now', 'Qabso hadda')}</A>
        </div>
      </div>
    </article>
  );
}

/* ───────── home section ───────── */
const HOME_ROWS: [string, string, string][] = [['bridal', 'Bridal & Wedding Packages', 'Xirmooyinka Arooska'], ['couples', 'Romantic Gift Packages', 'Hadiyadaha Jacaylka'], ['facial', 'Skincare & Facial Packages', 'Daryeelka Maqaarka & Wejiga'], ['spa', 'Spa & Massage Packages', 'Spa & Duugis'], ['dermatology', 'Dermatology Packages', 'Xirmooyinka Daaweynta Maqaarka'], ['nutrition', 'Nutrition & Wellness Packages', 'Nafaqo & Caafimaad']];
function Row({ title, items, list, to }: { title: string; items: PkgCard[]; list: PkgCat[]; to: string }) {
  if (!items.length) return null;
  return <div className="mt-8">
    <div className="mb-3 flex items-end justify-between"><h3 className="text-lg font-bold">{title}</h3><A to={to} className="text-sm font-semibold text-brand-700 hover:underline">{T('See all', 'Dhammaan')}</A></div>
    <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">{items.slice(0, 8).map(p => <div key={p.id} className="w-[280px] shrink-0 snap-start"><PackageCard p={p} list={list} /></div>)}</div>
  </div>;
}
export function HomePackages() {
  const lang = getLang(); const list = useCats();
  const all = useLive<PkgCard[]>('package_cards?select=*&order=published_at.desc&limit=200', ((snap() as any).pk as PkgCard[]) || []);
  const real = all.filter(p => !p.is_sample); const shown = real.length ? all.filter(p => !p.is_sample || real.length < 4) : all;
  const featured = shown.filter(p => p.promos?.some(x => x === 'featured' || x === 'homepage'));
  const popular = [...shown].sort((a, b) => b.bookings - a.bookings || (b.rating || 0) - (a.rating || 0));
  return (
    <section className="bg-gradient-to-b from-brand-50/70 to-transparent py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="text-3xl font-extrabold tracking-tight text-navy-900">{T('Packages & Experiences', 'Xirmooyin & Khibrado')}</h2>
            <p className="mt-2 max-w-2xl text-navy-600">{T('Discover exclusive care packages, beauty experiences and wellness services from trusted providers near you.', 'Hel xirmooyin daryeel oo gaar ah, khibrado qurxin iyo adeegyo caafimaad oo ka yimid bixiyeyaal la isku halleyn karo oo kuu dhow.')}</p></div>
          <A to={href(lang, 'packages')} className="rounded-full bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white">{T('Browse all packages', 'Eeg dhammaan xirmooyinka')}</A>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">{list.map(c => <A key={c.id} to={href(lang, 'packages', undefined, { cat: c.id })} className="rounded-full border border-brand-200 bg-white px-3 py-1.5 text-sm hover:border-brand-400">{tx(c.name as any)}</A>)}</div>
        {shown.length === 0 ? <div className="mt-8 rounded-3xl border border-dashed border-brand-200 bg-white p-8 text-center">
          <LuGift className="mx-auto size-10 text-brand-500" /><p className="mt-3 font-semibold">{T('Packages are coming soon.', 'Xirmooyinku dhowaan ayay imanayaan.')}</p>
          <p className="mt-1 text-sm text-navy-600">{T('Run a clinic, beauty centre, spa or wellness business? List your packages for free.', 'Ma leedahay xarun, goob qurxin, spa ama ganacsi caafimaad? Xirmooyinkaaga bilaash ku soo bandhig.')}</p>
          <A to={href(lang, 'signup')} className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">{T('List my packages', 'Soo bandhig xirmooyinkayga')}</A></div> : <>
          <Row title={T('Featured Packages', 'Xirmooyinka la soo bandhigay')} items={featured} list={list} to={href(lang, 'packages')} />
          {HOME_ROWS.map(([id, en, so]) => <Row key={id} title={T(en, so)} items={shown.filter(p => p.category_id === id)} list={list} to={href(lang, 'packages', undefined, { cat: id })} />)}
          <Row title={T('Popular Packages', 'Xirmooyinka ugu caansan')} items={popular} list={list} to={href(lang, 'packages', undefined, { sort: 'popular' })} />
        </>}
      </div>
    </section>
  );
}

/* ───────── browse ───────── */
export function PackagesPage({ q }: { q: URLSearchParams }) {
  const lang = getLang(); const m = useMounted(); const list = useCats();
  const all = useLive<PkgCard[]>('package_cards?select=*&order=published_at.desc&limit=1000', ((snap() as any).pk as PkgCard[]) || []);
  const [f, setF] = useState({ q: '', cat: '', country: '', city: '', max: '', rating: '', sort: 'new' });
  useEffect(() => { if (m) setF(x => ({ ...x, cat: q.get('cat') || '', sort: q.get('sort') || 'new' })); }, [m]);
  const [cmp, setCmp] = useState<string[]>([]);
  const cities = COUNTRIES.find(c => c.id === f.country)?.cities || [];
  const rows = useMemo(() => {
    let r = all.filter(p => (!f.cat || p.category_id === f.cat) && (!f.country || p.country_id === f.country) && (!f.city || p.city_id === f.city)
      && (!f.max || nowPrice(p) <= +f.max) && (!f.rating || (p.rating || 0) >= +f.rating)
      && (!f.q || `${p.name} ${p.business_name} ${p.short_desc || ''}`.toLowerCase().includes(f.q.toLowerCase())));
    if (f.sort === 'price') r = [...r].sort((a, b) => nowPrice(a) - nowPrice(b));
    else if (f.sort === 'rating') r = [...r].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    else if (f.sort === 'popular') r = [...r].sort((a, b) => b.bookings - a.bookings);
    else if (f.sort === 'discount') r = [...r].sort((a, b) => discountPct(b) - discountPct(a));
    // sponsored / category-top first (labelled), samples last
    return [...r].sort((a, b) => (+!!(b.promos?.length) - +!!(a.promos?.length)) || (+a.is_sample - +b.is_sample));
  }, [JSON.stringify(all.map(p => p.id)), JSON.stringify(f)]);
  const sel = 'rounded-full border border-brand-200 bg-white px-3 py-2 text-sm';
  const picked = all.filter(p => cmp.includes(p.id));
  return (
    <div>
      <div className="bg-rose-50/70"><div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="text-sm font-semibold text-rose-700">{tx({ en: 'Beauty & Care', so: 'Qurxin & Daryeel' })} · <A to={href(lang, 'products')} className="underline">{tx({ en: 'Products', so: 'Alaabta' })}</A></p>
        <h1 className="text-3xl font-extrabold tracking-tight">{T('Packages & Experiences', 'Xirmooyin & Khibrado')}</h1>
        <p className="mt-2 max-w-3xl text-navy-600">{T('Care packages, beauty experiences and wellness services. Compare prices and book online.', 'Xirmooyin daryeel, khibrado qurxin iyo adeegyo caafimaad. Isbarbardhig qiimaha oo online ku qabso.')}</p>
      </div></div>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-wrap gap-2">
          <label className="relative min-w-[220px] flex-1"><LuSearch className="absolute start-3 top-2.5 size-4 text-navy-600" /><input aria-label={T('Search packages', 'Raadi xirmo')} placeholder={T('Search packages', 'Raadi xirmo')} className="w-full rounded-full border border-brand-200 bg-white py-2 ps-9 pe-3 text-sm" value={f.q} onChange={e => setF({ ...f, q: e.target.value })} /></label>
          <select aria-label="Category" className={sel} value={f.cat} onChange={e => setF({ ...f, cat: e.target.value })}><option value="">{T('All categories', 'Noocyada oo dhan')}</option>{list.map(c => <option key={c.id} value={c.id}>{tx(c.name as any)}</option>)}</select>
          <select aria-label="Country" className={sel} value={f.country} onChange={e => setF({ ...f, country: e.target.value, city: '' })}><option value="">{T('All countries', 'Waddammada oo dhan')}</option>{COUNTRIES.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select>
          {f.country && <select aria-label="City" className={sel} value={f.city} onChange={e => setF({ ...f, city: e.target.value })}><option value="">{T('All cities', 'Magaalooyinka oo dhan')}</option>{cities.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}</select>}
          <select aria-label="Price" className={sel} value={f.max} onChange={e => setF({ ...f, max: e.target.value })}><option value="">{T('Any price', 'Qiime kasta')}</option>{[25, 50, 100, 200, 500].map(n => <option key={n} value={n}>≤ ${n}</option>)}</select>
          <select aria-label="Rating" className={sel} value={f.rating} onChange={e => setF({ ...f, rating: e.target.value })}><option value="">{T('Any rating', 'Qiimeyn kasta')}</option><option value="4">4★+</option><option value="4.5">4.5★+</option></select>
          <select aria-label="Sort" className={sel} value={f.sort} onChange={e => setF({ ...f, sort: e.target.value })}><option value="new">{T('Newest', 'Kuwa cusub')}</option><option value="popular">{T('Most booked', 'Ugu badan')}</option><option value="price">{T('Lowest price', 'Qiimaha ugu yar')}</option><option value="discount">{T('Biggest discount', 'Qiimo-dhimis ugu weyn')}</option><option value="rating">{T('Top rated', 'Qiimeynta ugu sarreysa')}</option></select>
        </div>
        <p className="mt-4 text-sm text-navy-600">{rows.length} {T('packages', 'xirmo')}</p>
        {rows.length ? <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rows.map(p => <PackageCard key={p.id} p={p} list={list} compare={cmp.includes(p.id)} onCompare={() => setCmp(c => c.includes(p.id) ? c.filter(x => x !== p.id) : [...c, p.id].slice(-3))} />)}</div>
          : <p className="mt-3 rounded-3xl border border-dashed border-brand-200 p-10 text-center text-navy-600">{T('No packages match these filters yet.', 'Weli xirmo ku habboon shaandhadan ma jirto.')}</p>}
      </div>
      {picked.length > 0 && <div className="sticky bottom-0 z-30 border-t border-brand-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6"><LuLayers className="size-5 text-brand-600" /><span className="text-sm font-semibold">{T('Compare', 'Isbarbardhig')} ({picked.length}/3)</span>
          {picked.map(p => <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs">{p.name}<button aria-label="Remove" onClick={() => setCmp(cmp.filter(x => x !== p.id))}><LuX className="size-3.5" /></button></span>)}
        </div>
        {picked.length >= 2 && <div className="mx-auto max-w-6xl overflow-x-auto px-4 pb-4 sm:px-6"><table className="w-full min-w-[560px] text-sm"><tbody className="divide-y divide-brand-50">
          {([[T('Business', 'Ganacsiga'), (p: PkgCard) => p.business_name], [T('Category', 'Nooca'), (p: PkgCard) => catLabel(list, p.category_id)], [T('Price', 'Qiimaha'), (p: PkgCard) => money(nowPrice(p), p.currency)], [T('Discount', 'Qiimo-dhimis'), (p: PkgCard) => discountPct(p) ? `${discountPct(p)}%` : '—'], [T('Duration', 'Muddada'), (p: PkgCard) => `${duration(p.duration_min)}${p.sessions > 1 ? ` × ${p.sessions}` : ''}`], [T('Location', 'Goobta'), (p: PkgCard) => place(p.city_id) || '—'], [T('Rating', 'Qiimeyn'), (p: PkgCard) => p.rating ? `${p.rating}★ (${p.review_count})` : '—']] as [string, (p: PkgCard) => string][]).map(([l, fn]) =>
            <tr key={l}><th className="w-32 py-2 text-start font-semibold text-navy-600">{l}</th>{picked.map(p => <td key={p.id} className="py-2">{fn(p)}</td>)}</tr>)}
          <tr><th /><td colSpan={picked.length} className="py-2">{picked.map(p => <A key={p.id} to={href(lang, 'package', p.slug, { book: '1' })} className="me-3 font-semibold text-brand-700 underline">{T('Book', 'Qabso')} {p.name}</A>)}</td></tr>
        </tbody></table></div>}
      </div>}
    </div>
  );
}

/* ───────── package page ───────── */
interface PkgFull { id: string; slug: string; name: string; category_id: string; short_desc: string | null; description: string | null; terms: string | null; cancellation_policy: string | null; price: number; promo_price: number | null; currency: string; duration_min: number; sessions: number; country_id: string | null; city_id: string | null; address: string | null; max_bookings: number | null; available_from: string | null; available_to: string | null; cover_url: string | null; status: string; is_sample: boolean; package_images: { url: string; sort: number }[]; package_services: { name: string; sort: number }[]; package_availability: Avail[] }
export const FULL_COLS = 'id,slug,name,category_id,short_desc,description,terms,cancellation_policy,price,promo_price,currency,duration_min,sessions,country_id,city_id,address,max_bookings,available_from,available_to,cover_url,status,is_sample,package_images(url,sort),package_services(name,sort),package_availability(weekday,start_time,end_time,capacity)';

export function PackagePage({ id, q }: { id?: string; q: URLSearchParams }) {
  const lang = getLang(); const list = useCats(); const m = useMounted();
  const sp = (snap() as any).pkd as PkgFull[] | undefined; const sc = (snap() as any).pk as PkgCard[] | undefined;
  const fulls = useLive<PkgFull[] | null>(id ? `packages?slug=eq.${encodeURIComponent(id)}&select=${FULL_COLS}` : null, sp?.filter(x => x.slug === id) || null);
  const cards = useLive<PkgCard[]>(id ? `package_cards?slug=eq.${encodeURIComponent(id)}&select=*` : null, sc?.filter(x => x.slug === id) || []);
  const reviews = useLive<any[]>(fulls?.[0] ? `package_reviews?package_id=eq.${fulls[0].id}&status=eq.published&select=rating,body,reply,created_at&order=created_at.desc&limit=30` : null, []);
  const [img, setImg] = useState(0); const [mode, setMode] = useState<'book' | 'gift'>('book');
  useEffect(() => { if (m && q.get('gift')) setMode('book'); if (m && q.get('book')) document.getElementById('book')?.scrollIntoView({ behavior: 'smooth' }); }, [m, fulls?.[0]?.id]);
  if (!fulls) return <Section><p className="text-navy-600">…</p></Section>;
  const p = fulls[0]; const c = cards[0];
  if (!p) return <Section><p>{T('This package is not available.', 'Xirmadan lama heli karo.')}</p><A to={href(lang, 'packages')} className="mt-3 inline-block font-semibold text-brand-700">{T('Browse packages', 'Eeg xirmooyinka')}</A></Section>;
  const imgs = [p.cover_url, ...[...p.package_images].sort((a, b) => a.sort - b.sort).map(x => x.url)].filter(Boolean) as string[];
  const off = discountPct(p);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-sm text-navy-600" aria-label="Breadcrumb"><A to={href(lang, 'packages')} className="hover:underline">{T('Packages', 'Xirmooyin')}</A> / <A to={href(lang, 'packages', undefined, { cat: p.category_id })} className="hover:underline">{catLabel(list, p.category_id)}</A></nav>
      {p.is_sample && <p role="note" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><b>{T('Sample', 'Tusaale')}: </b>{T('This sample package shows how a package page looks on Maqaar.com. It cannot be booked or bought.', 'Xirmadan tusaalaha ah waxay muujinaysaa sida bogga xirmadu uga muuqdo Maqaar.com. Lama qabsan karo lamana iibsan karo.')}</p>}
      {p.status !== 'published' && <p className="mb-5 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">{T('Preview: this package is not public yet.', 'Horudhac: xirmadan weli dadweyne ma aha.')} <Pill s={p.status} /></p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-3xl bg-brand-50">
            {imgs.length ? <img src={imgs[img]} alt="" className="aspect-[16/10] w-full object-cover" /> : <div className="grid aspect-[16/10] place-items-center text-brand-300"><LuSparkles className="size-16" /></div>}
            {imgs.length > 1 && <><button aria-label="Previous" onClick={() => setImg((img - 1 + imgs.length) % imgs.length)} className="absolute start-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><LuChevronLeft className="size-5 rtl:rotate-180" /></button><button aria-label="Next" onClick={() => setImg((img + 1) % imgs.length)} className="absolute end-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90"><LuChevronRight className="size-5 rtl:rotate-180" /></button></>}
          </div>
          {imgs.length > 1 && <div className="mt-2 flex gap-2 overflow-x-auto">{imgs.map((u, i) => <button key={u + i} onClick={() => setImg(i)} className={cx('size-16 shrink-0 overflow-hidden rounded-xl border-2', i === img ? 'border-brand-600' : 'border-transparent')}><img src={u} alt="" className="size-full object-cover" /></button>)}</div>}
          <span className="mt-6 inline-block text-sm font-semibold text-brand-700">{catLabel(list, p.category_id)}</span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{p.name}</h1>
          {c && <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">{c.clinic_slug ? <A to={href(lang, 'clinic', c.clinic_slug)} className="font-semibold text-brand-700 hover:underline">{c.business_name}</A> : <b>{c.business_name}</b>}<VerifyBadge s={c.verification as any} />{c.rating ? <span className="inline-flex items-center gap-1"><LuStar className="size-4 fill-amber-400 text-amber-400" />{c.rating} ({c.review_count})</span> : null}{promoLabel(c) && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{promoLabel(c)}</span>}</div>}
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-navy-800">
            <span className="inline-flex items-center gap-1.5"><LuClock className="size-4 text-brand-600" />{duration(p.duration_min)}{p.sessions > 1 && ` · ${p.sessions} ${T('sessions', 'fadhi')}`}</span>
            {(p.city_id || p.address) && <span className="inline-flex items-center gap-1.5"><LuMapPin className="size-4 text-brand-600" />{[p.address, place(p.city_id)].filter(Boolean).join(' · ')}</span>}
            {(p.available_from || p.available_to) && <span className="inline-flex items-center gap-1.5"><LuCalendarCheck className="size-4 text-brand-600" />{p.available_from || '…'} → {p.available_to || '…'}</span>}
          </div>
          {p.short_desc && <p className="mt-5 text-lg text-navy-800">{p.short_desc}</p>}
          {p.package_services.length > 0 && <section className="mt-6 rounded-2xl border border-brand-100 bg-white p-5"><h2 className="font-bold">{T('What’s included', 'Waxa ku jira')}</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">{[...p.package_services].sort((a, b) => a.sort - b.sort).map(s => <li key={s.name} className="flex gap-2 text-sm"><LuCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />{s.name}</li>)}</ul></section>}
          {p.description && <section className="mt-6"><h2 className="font-bold">{T('About this package', 'Ku saabsan xirmadan')}</h2><p className="mt-2 whitespace-pre-line text-navy-800">{p.description}</p></section>}
          {p.terms && <details className="mt-6 rounded-2xl border border-brand-100 p-4 text-sm"><summary className="cursor-pointer font-semibold">{T('Terms & conditions', 'Shuruudaha')}</summary><p className="mt-2 whitespace-pre-line text-navy-800">{p.terms}</p></details>}
          {p.cancellation_policy && <details className="mt-3 rounded-2xl border border-brand-100 p-4 text-sm"><summary className="cursor-pointer font-semibold">{T('Cancellation policy', 'Xeerka joojinta')}</summary><p className="mt-2 whitespace-pre-line text-navy-800">{p.cancellation_policy}</p></details>}
          <section className="mt-8"><h2 className="font-bold">{T('Reviews', 'Faallooyin')}</h2>
            {reviews.length === 0 ? <p className="mt-2 text-sm text-navy-600">{T('No reviews yet. Only customers who completed this package can review it.', 'Weli faallo ma jirto. Kaliya macaamiisha dhammaystay xirmadan ayaa faallo qori kara.')}</p> :
              <ul className="mt-3 grid gap-3">{reviews.map((r, i) => <li key={i} className="rounded-2xl border border-brand-100 bg-white p-4 text-sm"><span className="text-amber-500">{'★'.repeat(r.rating)}</span><span className="ms-2 text-xs text-navy-600">{new Date(r.created_at).toLocaleDateString('en-GB')}</span>{r.body && <p className="mt-1">{r.body}</p>}{r.reply && <p className="mt-2 rounded-lg bg-brand-50 p-2 text-navy-800"><b>{c?.business_name}: </b>{r.reply}</p>}</li>)}</ul>}
          </section>
        </div>
        <aside id="book" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-brand-100 bg-white p-5 shadow-sm">
            <div className="flex items-end gap-2">{p.promo_price && <span className="text-navy-600 line-through">{money(+p.price, p.currency)}</span>}<span className="text-3xl font-extrabold">{money(nowPrice(p), p.currency)}</span>{off > 0 && <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">−{off}%</span>}</div>
            {m && !p.is_sample && p.status === 'published' && <>
              <div className="mt-4 grid grid-cols-2 rounded-full bg-brand-50 p-1 text-sm font-semibold" role="tablist">
                <button role="tab" aria-selected={mode === 'book'} onClick={() => setMode('book')} className={cx('rounded-full py-2', mode === 'book' && 'bg-white shadow-sm')}><LuCalendarCheck className="me-1 inline size-4" />{T('Book', 'Qabso')}</button>
                <button role="tab" aria-selected={mode === 'gift'} onClick={() => setMode('gift')} className={cx('rounded-full py-2', mode === 'gift' && 'bg-white shadow-sm')}><LuGift className="me-1 inline size-4" />{T('Give as a gift', 'Hadiyad ahaan')}</button>
              </div>
              {mode === 'book' ? <BookBox p={p} giftCode={m ? q.get('gift') || '' : ''} /> : <GiftBox p={p} />}
            </>}
            <p className="mt-4 flex gap-2 text-xs text-navy-600"><LuShieldCheck className="size-4 shrink-0 text-brand-600" />{T('You pay the business directly (cash, EVC Plus, ZAAD, bank…). Your booking is confirmed when they accept it or record your payment.', 'Lacagta waxaad si toos ah u siinaysaa ganacsiga (kaash, EVC Plus, ZAAD, bangi…). Ballantaadu waxay xaqiijantaa marka ay aqbalaan ama ay diiwaangeliyaan lacagtaada.')}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SignInFirst() { const lang = getLang(); return <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-center text-sm"><p>{T('Sign in or create a free account to continue.', 'Gal ama samee akoon bilaash ah si aad u sii wadato.')}</p><A to={href(lang, 'login', undefined, { next: location.pathname + location.search })} className="mt-3 inline-block rounded-full bg-brand-600 px-5 py-2 font-semibold text-white">{T('Sign in', 'Gal')}</A></div>; }

function BookBox({ p, giftCode }: { p: PkgFull; giftCode: string }) {
  const lang = getLang(); const a = useAuth();
  const today = nboDate(); const start = p.available_from && p.available_from > today ? p.available_from : today;
  const days = useMemo(() => { const out: string[] = []; for (let i = 0; out.length < 14 && i < 120; i++) { const d = addDays(start, i); if (p.available_to && d > p.available_to) break; if (daySlots(d, p.package_availability, p.duration_min).length) out.push(d); } return out; }, [p.id]);
  const [day, setDay] = useState(days[0] || ''); const [slot, setSlot] = useState(''); const [busy, setBusy] = useState<Set<string>>(new Set());
  const [f, setF] = useState({ name: '', phone: '', email: '', note: '', code: giftCode }); const [st, setSt] = useState<'' | 'sending' | 'done'>(''); const [err, setErr] = useState('');
  useEffect(() => { setF(x => ({ ...x, code: giftCode, name: x.name || a.profile?.full_name || '', email: x.email || a.session?.user.email || '' })); }, [giftCode, a.session?.user.id]);
  useEffect(() => { if (!days.length) return; rpc<any[]>('package_busy', { p_package: p.id, p_from: days[0], p_to: days[days.length - 1] }).then(r => setBusy(new Set(r.map(x => new Date(x.starts_at).toISOString())))).catch(() => {}); }, [p.id, st]);
  const slots = day ? daySlots(day, p.package_availability, p.duration_min).filter(s => new Date(isoAt(day, s)).getTime() > Date.now() + 30 * 60000) : [];
  if (!days.length) return <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-navy-600">{T('No open dates right now. Contact the business or check back soon.', 'Hadda taariikh furan ma jirto. La xiriir ganacsiga ama dib u soo eeg.')}</p>;
  if (st === 'done') return <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-sm"><p className="flex items-center gap-2 font-bold text-brand-700"><LuCheck className="size-5" />{T('Booking request sent', 'Codsiga ballanta waa la diray')}</p><p className="mt-1">{day} · {slot}. {T('The business will confirm it. You can follow it in your account.', 'Ganacsigu wuu xaqiijin doonaa. Akoonkaaga ayaad kala socon kartaa.')}</p><A to={href(lang, 'account')} className="mt-3 inline-block font-semibold text-brand-700 underline">{T('My bookings', 'Ballamahayga')}</A></div>;
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); if (!slot) return setErr(T('Choose a time', 'Dooro waqti'));
    setSt('sending'); try { await rpc('book_package', { p_package: p.id, p_starts: isoAt(day, slot), p_name: f.name, p_phone: f.phone, p_email: f.email || null, p_note: f.note || null, p_voucher: f.code || null }); setSt('done'); } catch (x) { setErr((x as Error).message); setSt(''); } };
  return <div className="mt-4">
    <p className="text-sm font-semibold">{T('Choose a date', 'Dooro taariikh')}</p>
    <div className="mt-2 flex gap-2 overflow-x-auto pb-1">{days.map(d => { const dt = new Date(`${d}T12:00:00+03:00`); return <button key={d} onClick={() => { setDay(d); setSlot(''); }} className={cx('w-14 shrink-0 rounded-xl border py-2 text-center text-xs', d === day ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-200 hover:border-brand-400')}><span className="block">{dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'Africa/Nairobi' })}</span><b className="block text-base">{dt.getUTCDate()}</b></button>; })}</div>
    <p className="mt-3 text-sm font-semibold">{T('Choose a time', 'Dooro waqti')}</p>
    <div className="mt-2 grid grid-cols-4 gap-2">{slots.map(s => { const taken = busy.has(isoAt(day, s)); return <button key={s} disabled={taken} onClick={() => setSlot(s)} className={cx('rounded-lg border py-1.5 text-sm tabular-nums', taken ? 'cursor-not-allowed border-slate-100 text-slate-300 line-through' : s === slot ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-200 hover:border-brand-400')}>{s}</button>; })}
      {slots.length === 0 && <p className="col-span-4 text-sm text-navy-600">{T('No times left on this day.', 'Maalintan waqti kuma harin.')}</p>}</div>
    {!a.session ? <SignInFirst /> : <form className="mt-4 grid gap-2" onSubmit={submit}>
      <input required minLength={2} placeholder={T('Full name', 'Magaca oo buuxa')} className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      <input required type="tel" dir="ltr" minLength={6} placeholder={T('Phone number', 'Lambarka telefoonka')} className={inp} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} />
      <input type="email" placeholder={T('Email (optional)', 'Email (ikhtiyaari)')} className={inp} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
      <textarea rows={2} maxLength={1000} placeholder={T('Note for the business (optional)', 'Fariin ganacsiga (ikhtiyaari)')} className={inp} value={f.note} onChange={e => setF({ ...f, note: e.target.value })} />
      <input placeholder={T('Gift code (if you have one)', 'Koodka hadiyadda (haddii aad haysato)')} className={cx(inp, 'uppercase')} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} />
      {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
      <button disabled={st === 'sending'} className="rounded-full bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{st === 'sending' ? '…' : `${T('Confirm booking', 'Xaqiiji ballanta')}${slot ? ` · ${day} ${slot}` : ''}`}</button>
    </form>}
  </div>;
}

function GiftBox({ p }: { p: PkgFull }) {
  const lang = getLang(); const a = useAuth();
  const [f, setF] = useState({ name: '', contact: '', msg: '', date: nboDate() }); const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!a.session) return <SignInFirst />;
  if (code) { const url = `https://maqaar.com${href(lang, 'voucher', undefined, { code })}`;
    return <div className="mt-4 rounded-2xl bg-brand-50 p-4 text-sm"><p className="flex items-center gap-2 font-bold text-brand-700"><LuGift className="size-5" />{T('Gift voucher created', 'Kaarka hadiyadda waa la sameeyay')}</p>
      <p className="mt-2 text-center text-2xl font-extrabold tracking-widest" dir="ltr">{code}</p>
      <p className="mt-2">{T('Next: pay the business for this gift. The voucher becomes active as soon as they record your payment, and you’ll get a notification. Then send it to', 'Xiga: lacagta hadiyadda sii ganacsiga. Kaarku wuxuu firfircoonaadaa marka ay diiwaangeliyaan lacagtaada, ogeysiisna waad heli doontaa. Kadib u dir')} {f.name}.</p>
      <A to={href(lang, 'account')} className="mt-3 inline-block font-semibold text-brand-700 underline">{T('My gifts', 'Hadiyadahayga')}</A>
      <p className="mt-2 break-all text-xs text-navy-600" dir="ltr">{url}</p></div>; }
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setErr(''); setBusy(true);
    try { setCode(await rpc<string>('buy_gift', { p_package: p.id, p_recipient: f.name, p_contact: f.contact, p_message: f.msg || null, p_deliver: f.date })); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  return <form className="mt-4 grid gap-2" onSubmit={submit}>
    <p className="text-sm text-navy-600">{T('Buy this package for someone. They get a gift code to book their own time.', 'U iibi xirmadan qof kale. Wuxuu helayaa kood hadiyad ah oo uu ku qabsado waqtigiisa.')}</p>
    <input required minLength={2} placeholder={T('Recipient’s name', 'Magaca qofka hadiyadda loo dirayo')} className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    <input required minLength={5} placeholder={T('Recipient’s phone or email', 'Telefoonka ama emailka qofka')} className={inp} value={f.contact} onChange={e => setF({ ...f, contact: e.target.value })} />
    <textarea rows={3} maxLength={500} placeholder={T('Personal message', 'Fariin gaar ah')} className={inp} value={f.msg} onChange={e => setF({ ...f, msg: e.target.value })} />
    <label className="text-sm">{T('Delivery date', 'Taariikhda la gaarsiinayo')}<input type="date" min={nboDate()} className={cx(inp, 'mt-1')} value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
    {err && <p role="alert" className="rounded-xl bg-rose-50 p-2 text-sm text-rose-700">{err}</p>}
    <button disabled={busy} className="rounded-full bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? '…' : `${T('Create gift voucher', 'Samee kaarka hadiyadda')} · ${money(nowPrice(p), p.currency)}`}</button>
  </form>;
}

/* ───────── voucher page (for the recipient) ───────── */
export function VoucherPage({ q }: { q: URLSearchParams }) {
  const lang = getLang(); const m = useMounted(); const [code, setCode] = useState(''); const [v, setV] = useState<any>(undefined);
  useEffect(() => { if (m && q.get('code')) { setCode(q.get('code')!); } }, [m]);
  useEffect(() => { if (!code) return; rpc<any>('voucher_lookup', { p_code: code }).then(r => setV(r || null)).catch(() => setV(null)); }, [code]);
  const [input, setInput] = useState('');
  return <Section>
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-extrabold tracking-tight">{T('Gift voucher', 'Kaarka hadiyadda')}</h1>
      {!code && <form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); setCode(input.trim().toUpperCase()); }}><input aria-label="Code" placeholder="MQ-XXXXXXXX" className={cx(inp, 'uppercase')} value={input} onChange={e => setInput(e.target.value)} /><button className="rounded-full bg-brand-600 px-5 font-semibold text-white">{T('Open', 'Fur')}</button></form>}
      {code && v === undefined && <p className="mt-4 text-navy-600">…</p>}
      {code && v === null && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{T('We could not find this gift code.', 'Koodkan hadiyadda lama helin.')}</p>}
      {v && <div className="mt-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 p-6 text-white shadow-lg">
        <LuGift className="size-8" /><p className="mt-3 text-sm text-white/80">{T('A gift for', 'Hadiyad loogu talagalay')}</p><p className="text-2xl font-bold">{v.recipient}</p>
        {v.message && <p className="mt-3 rounded-xl bg-white/15 p-3 text-sm italic">“{v.message}”</p>}
        <p className="mt-4 text-lg font-semibold">{v.package}</p><p className="text-sm text-white/80">{v.business}</p>
        <p className="mt-4 text-center text-2xl font-extrabold tracking-widest" dir="ltr">{v.code}</p>
        <p className="mt-2 text-center"><Pill s={v.status} /> <span className="text-xs text-white/80">{T('Valid until', 'Wuxuu shaqaynayaa ilaa')} {v.expires_on}</span></p>
      </div>}
      {v?.status === 'active' && <A to={href(lang, 'package', v.slug, { gift: v.code, book: '1' })} className="mt-4 block rounded-full bg-navy-900 py-3 text-center font-semibold text-white">{T('Book my time with this gift', 'Waqtigayga ku qabso hadiyaddan')}</A>}
      {v?.status === 'awaiting_payment' && <p className="mt-4 text-sm text-navy-600">{T('This gift becomes usable once the giver’s payment is recorded by the business.', 'Hadiyaddan waa la isticmaali karaa marka ganacsigu diiwaangeliyo lacagta qofka bixiyay.')}</p>}
    </div>
  </Section>;
}

/* ───────── customer: my packages & gifts (in Account) ───────── */
export function MyPackages() {
  const lang = getLang();
  const [b, setB] = useState<any[] | null>(null); const [g, setG] = useState<any[] | null>(null); const [rv, setRv] = useState<any[]>([]); const [rev, setRev] = useState<any>(null);
  const load = () => {
    rest<any[]>('package_bookings?select=id,starts_at,status,price,currency,package_id,voucher_id,packages:package_id(name,slug)&order=starts_at.desc&limit=50').then(setB).catch(() => setB([]));
    rest<any[]>('gift_vouchers?select=id,code,status,recipient_name,amount,currency,expires_on,packages:package_id(name,slug)&order=created_at.desc&limit=50').then(setG).catch(() => setG([]));
    rest<any[]>('package_reviews?select=booking_id').then(setRv).catch(() => {});
  };
  useEffect(load, []);
  if (!b?.length && !g?.length) return null;
  const cancel = async (id: string) => { if (!window.confirm(T('Cancel this booking?', 'Ma joojinaysaa ballantan?'))) return; try { await rpc('cancel_my_package_booking', { p_booking: id }); load(); } catch (x) { alert((x as Error).message); } };
  return <section className="mt-8 rounded-2xl border border-brand-100 bg-white p-5">
    <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><LuGift className="size-5 text-brand-600" />{T('My packages & gifts', 'Xirmooyinkayga & hadiyadahayga')}</h2>
    {!!b?.length && <ul className="divide-y divide-brand-50 text-sm">{b.map(x => <li key={x.id} className="flex flex-wrap items-center gap-3 py-2.5">
      <span className="w-36 tabular-nums text-navy-600">{new Date(x.starts_at).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi', dateStyle: 'medium', timeStyle: 'short' })}</span>
      <A to={href(lang, 'package', x.packages?.slug)} className="min-w-0 flex-1 font-semibold hover:text-brand-700">{x.packages?.name}</A>
      <span className="tabular-nums">{x.voucher_id ? T('Gift', 'Hadiyad') : money(+x.price, x.currency)}</span><Pill s={x.status} />
      {['pending', 'confirmed'].includes(x.status) && new Date(x.starts_at).getTime() > Date.now() && <button onClick={() => cancel(x.id)} className="text-xs font-semibold text-rose-700">{T('Cancel', 'Jooji')}</button>}
      {x.status === 'completed' && !rv.some(r => r.booking_id === x.id) && <button onClick={() => setRev(x)} className="text-xs font-semibold text-brand-700">{T('Write a review', 'Qor faallo')}</button>}
    </li>)}</ul>}
    {!!g?.length && <><h3 className="mt-5 font-semibold">{T('Gifts I bought', 'Hadiyadaha aan iibsaday')}</h3>
      <ul className="divide-y divide-brand-50 text-sm">{g.map(x => { const url = `https://maqaar.com${href(lang, 'voucher', undefined, { code: x.code })}`; const msg = T(`🎁 A gift for you on Maqaar.com: ${x.packages?.name}. Your code: ${x.code} — ${url}`, `🎁 Hadiyad laguu soo diray Maqaar.com: ${x.packages?.name}. Koodkaaga: ${x.code} — ${url}`);
        return <li key={x.id} className="flex flex-wrap items-center gap-3 py-2.5"><b className="tracking-wider" dir="ltr">{x.code}</b><span className="min-w-0 flex-1">{x.packages?.name} → {x.recipient_name}</span><Pill s={x.status} />
          {x.status === 'active' && <><a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700"><LuMessageCircle className="size-3.5" />WhatsApp</a><button onClick={() => navigator.clipboard?.writeText(url)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700"><LuCopy className="size-3.5" />{T('Copy link', 'Koobiyee')}</button></>}
          {x.status === 'awaiting_payment' && <span className="text-xs text-navy-600">{T('Pay the business to activate', 'Sii ganacsiga lacagta si uu u firfircoonaado')}</span>}</li>; })}</ul></>}
    {rev && <PkgReview b={rev} onDone={() => { setRev(null); load(); }} />}
  </section>;
}
function PkgReview({ b, onDone }: { b: any; onDone: () => void }) {
  const [r, setR] = useState(5); const [body, setBody] = useState(''); const [err, setErr] = useState('');
  const save = async () => { try { await rest('package_reviews', { method: 'POST', body: JSON.stringify({ booking_id: b.id, package_id: b.package_id, rating: r, body: body || null }) }); onDone(); } catch (x) { setErr((x as Error).message); } };
  return <div className="mt-4 rounded-2xl border border-brand-100 p-4"><p className="font-semibold">{b.packages?.name}</p>
    <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map(n => <button key={n} role="radio" aria-checked={r === n} onClick={() => setR(n)} className={cx('text-2xl', n <= r ? 'text-amber-400' : 'text-slate-300')}>★</button>)}</div>
    <textarea rows={3} maxLength={1500} className={cx(inp, 'mt-2')} value={body} onChange={e => setBody(e.target.value)} placeholder={T('How was it?', 'Sidee ahayd?')} />
    {err && <p className="text-sm text-rose-700">{err}</p>}
    <div className="mt-2 flex gap-2"><button onClick={save} className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white">{T('Send review', 'Dir faallada')}</button><button onClick={onDone} className="rounded-full px-4 py-2 text-sm">{T('Cancel', 'Jooji')}</button></div>
    <p className="mt-2 text-xs text-navy-600">{T('Reviews are checked by Maqaar before they appear.', 'Faallooyinka Maqaar ayaa hubiya ka hor inta aysan soo bixin.')}</p></div>;
}
