import React, { useEffect, useMemo, useState } from 'react';
import { rest } from '../lib/supa';
import { LuSlidersHorizontal, LuList, LuMap } from 'react-icons/lu';
import MapView, { type Pin } from '../components/MapView';
import { clinicById, allDoctors, allClinics } from '../lib/data';
import { placeName, useMounted, openToday } from '../components/Cards';
import { t, tx, getLang, LANGS } from '../lib/i18n';
import { href, navigate, type Route } from '../lib/router';
import { cityById, specById, countryById } from '../data/geo';
import { searchDoctors, searchClinics, type DoctorFilter } from '../lib/data';
import { SearchBar } from '../components/Search';
import { DoctorCard, ClinicCard } from '../components/Cards';
import { A, Section, cx } from '../components/ui';

export interface DirProps {
  route: Route; kind: 'doctors' | 'clinics';
  fixed?: DoctorFilter & { hair?: boolean }; title?: string; intro?: string; emptyCta?: boolean;
}

const chk = 'size-4 rounded border-brand-200 accent-brand-600';

export default function Directory({ route, kind, fixed = {}, title, intro, emptyCta }: DirProps) {
  const lang = getLang(); const q = route.q;
  const qCity = q.get('city') || undefined;
  const base = { q: q.get('q') || undefined, country: q.get('country') || (qCity ? cityById(qCity)?.country.id : undefined), city: qCity, spec: q.get('spec') || undefined, ...fixed };
  const [f, setF] = useState<DoctorFilter>({ sort: 'rel' });
  const [showF, setShowF] = useState(false);
  const [today, setToday] = useState(false); const mounted = useMounted();
  const [view, setView] = useState<'list' | 'map'>('list');
  const [spons, setSpons] = useState<string[]>([]);
  useEffect(() => { rest<any[]>('sponsored_listings?active=eq.true&select=doctor_id,clinic_id,ends_at').then(r => setSpons(r.filter(x => !x.ends_at || x.ends_at >= new Date().toISOString().slice(0, 10)).map(x => x.doctor_id || x.clinic_id))).catch(() => {}); }, []);
  const all = { ...base, ...f };
  const docs = useMemo(() => { const r = kind === 'doctors' ? searchDoctors(all) : []; return spons.length ? [...r.filter(d => d.uid && spons.includes(d.uid)), ...r.filter(d => !d.uid || !spons.includes(d.uid))] : r; }, [JSON.stringify(all), kind, spons.join()]);
  const docsShown = useMemo(() => !(today && mounted) ? docs : docs.filter(d => !d.sample && openToday(d)), [docs, today, mounted]);
  const clinics = useMemo(() => kind === 'clinics' ? searchClinics(all) : [], [JSON.stringify(all), kind]);
  const n = kind === 'doctors' ? docsShown.length : clinics.length;
  const jit = (id: string) => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((h % 100) / 100) * 0.02; };
  const pins: Pin[] = view !== 'map' ? [] : kind === 'doctors'
    ? docsShown.map(d => { const cl = d.clinicId ? clinicById(d.clinicId) : undefined; const ci = cityById(d.city)?.city; const lat = cl?.lat || (ci ? ci.lat + jit(d.id) : 0), lng = cl?.lng || (ci ? ci.lng + jit(d.id + 'x') : 0); return { lat, lng, title: d.name, sub: cl?.name || placeName(d.city), href: href(lang, 'doctor', d.id) }; }).filter(p => p.lat)
    : clinics.map(c => ({ lat: c.lat, lng: c.lng, title: c.name, sub: c.address, href: href(lang, 'clinic', c.id) })).filter(p => p.lat);
  const pageTitle = title || (() => {
    const parts = [kind === 'doctors' ? t('nav.doctors') : t('nav.clinics')];
    if (base.spec) parts[0] = tx(specById(base.spec)?.name);
    if (base.city) parts.push(tx(cityById(base.city)?.city.name)); else if (base.country) parts.push(tx(countryById(base.country)?.name));
    return parts.join(' · ');
  })();
  const set = (p: Partial<DoctorFilter>) => setF({ ...f, ...p });
  const clear = () => { setF({ sort: 'rel' }); if (!title) navigate(href(lang, kind), true); };

  const filters = (
    <div className="grid gap-5 text-sm">
      {kind === 'doctors' && <>
        <label className="flex items-center gap-2"><input type="checkbox" className={chk} checked={!!f.online} onChange={e => set({ online: e.target.checked || undefined })} />{t('f.online')}</label>
        <label className="flex items-center gap-2"><input type="checkbox" className={chk} checked={!!f.kids} onChange={e => set({ kids: e.target.checked || undefined })} />{tx({ en: 'Sees children', so: 'Carruurta wuu arkaa', ar: 'يعالج الأطفال', sw: 'Huona watoto', fr: 'Reçoit les enfants', tr: 'Çocuk hasta kabul eder', am: 'ልጆችን ያክማል' })}</label>
      </>}
      <label className="flex items-center gap-2"><input type="checkbox" className={chk} checked={!!f.verified} onChange={e => set({ verified: e.target.checked || undefined })} />{t('f.verified')}</label>
      {kind === 'doctors' && <>
        <label className="grid gap-1"><span className="font-medium">{t('f.language')}</span>
          <select value={f.lang || ''} onChange={e => set({ lang: e.target.value || undefined })} className="rounded-xl border border-brand-200 px-3 py-2">
            <option value="">{t('f.any')}</option>{LANGS.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select></label>
        <label className="grid gap-1"><span className="font-medium">{t('f.maxPrice')}: {f.maxPrice ? '$' + f.maxPrice : t('f.any')}</span>
          <input type="range" min={5} max={50} step={5} value={f.maxPrice || 50} onChange={e => set({ maxPrice: +e.target.value >= 50 ? undefined : +e.target.value })} className="accent-brand-600" /></label>
      </>}
      <button onClick={clear} className="justify-self-start text-sm font-semibold text-brand-700 hover:underline">{t('f.clear')}</button>
    </div>
  );

  return (
    <>
      <div className="border-b border-brand-100 bg-brand-50/60">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          {!title && <SearchBar compact initial={base} target={kind} key={route.path + route.q.toString()} />}
          <h1 className={cx('text-2xl font-extrabold tracking-tight md:text-3xl', !title && 'mt-6')}>{pageTitle}</h1>
          {intro && <p className="mt-2 max-w-3xl text-navy-600">{intro}</p>}
        </div>
      </div>
      <Section className="pt-6">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <button className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold lg:hidden" aria-expanded={showF} onClick={() => setShowF(s => !s)}><LuSlidersHorizontal className="size-4" />{t('f.filters')}</button>
            <div className="hidden rounded-2xl border border-brand-100 p-4 lg:block"><h2 className="mb-4 text-sm font-bold">{t('f.filters')}</h2>{filters}</div>
            {showF && <div className="fixed inset-0 z-50 flex items-end bg-navy-950/40 lg:hidden" onMouseDown={e => e.target === e.currentTarget && setShowF(false)}>
              <div role="dialog" aria-modal="true" aria-label={t('f.filters')} className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
                <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-brand-100" aria-hidden />
                <h2 className="mb-4 text-lg font-bold">{t('f.filters')}</h2>{filters}
                <button onClick={() => setShowF(false)} className="mt-6 w-full rounded-full bg-brand-600 py-3.5 font-bold text-white">{tx({ en: `Show ${n} results`, so: `Muuji ${n} natiijo` })}</button>
              </div></div>}
          </aside>
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3"><p className="text-sm text-navy-600" aria-live="polite"><b className="text-navy-900">{n}</b> {t('f.results')}</p>
                {kind === 'doctors' && <button onClick={() => setToday(x => !x)} aria-pressed={today} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold', today ? 'bg-brand-600 text-white' : 'border border-brand-200 text-navy-800')}>{tx({ en: 'Available today', so: 'Maanta la heli karo' })}</button>}
                <div className="inline-flex rounded-full border border-brand-200 p-0.5 text-xs font-semibold" role="tablist">
                  <button role="tab" aria-selected={view === 'list'} onClick={() => setView('list')} className={cx('inline-flex items-center gap-1 rounded-full px-3 py-1.5', view === 'list' ? 'bg-brand-600 text-white' : 'text-navy-800')}><LuList className="size-3.5" />{tx({ en: 'List', so: 'Liis', ar: 'قائمة', sw: 'Orodha', am: 'ዝርዝር', fr: 'Liste', tr: 'Liste' })}</button>
                  <button role="tab" aria-selected={view === 'map'} onClick={() => setView('map')} className={cx('inline-flex items-center gap-1 rounded-full px-3 py-1.5', view === 'map' ? 'bg-brand-600 text-white' : 'text-navy-800')}><LuMap className="size-3.5" />{tx({ en: 'Map', so: 'Khariidad', ar: 'خريطة', sw: 'Ramani', am: 'ካርታ', fr: 'Carte', tr: 'Harita' })}</button>
                </div></div>
              {kind === 'doctors' && <label className="flex items-center gap-2 text-sm"><span className="text-navy-600">{t('f.sort')}</span>
                <select value={f.sort} onChange={e => set({ sort: e.target.value as DoctorFilter['sort'] })} className="rounded-full border border-brand-200 px-3 py-1.5">
                  <option value="rel">{t('f.sortRel')}</option><option value="price">{t('f.sortPrice')}</option><option value="rating">{t('f.sortRating')}</option>
                </select></label>}
            </div>
            {view === 'map' && n > 0 && <div className="mb-6"><MapView pins={pins} /></div>}
            <div className={cx('grid gap-4', view === 'map' && 'hidden')}>
              {docsShown.map(d => d.uid && spons.includes(d.uid) ? <div key={d.id}><span className="mb-1 inline-block rounded bg-warn-50 px-2 py-0.5 text-[11px] font-semibold text-warn-700">{tx({ en: 'Sponsored', so: 'Xayeysiis', ar: 'إعلان', fr: 'Sponsorisé', sw: 'Imefadhiliwa', tr: 'Sponsorlu', am: 'ስፖንሰር' })}</span><DoctorCard d={d} /></div> : <DoctorCard key={d.id} d={d} />)}
              {clinics.map(c => <ClinicCard key={c.id} c={c} />)}
              {n === 0 && (() => { const none = kind === 'doctors' ? allDoctors().length === 0 : allClinics().length === 0; const cta = emptyCta || none; return (
                <div className="rounded-3xl border border-dashed border-brand-200 p-10 text-center">
                  <p className="text-navy-800">{cta ? (kind === 'clinics' ? tx({ en: 'No clinics are listed here yet. Run a skin clinic? List it for free.', so: 'Weli xarun caafimaad halkan kuma qorna. Ma leedahay xarun maqaar? Bilaash ku diiwaangeli.', ar: 'لا توجد عيادات مدرجة بعد. سجّل عيادتك مجانًا.', sw: 'Bado hakuna kliniki. Sajili yako bure.', am: 'እስካሁን ክሊኒክ የለም። በነፃ ያስመዝግቡ።', fr: 'Aucune clinique pour le moment. Inscrivez la vôtre gratuitement.', tr: 'Henüz klinik yok. Ücretsiz kaydolun.' }) : t('city.empty')) : t('f.none')}</p>
                  <A to={href(lang, cta ? 'signup' : kind, undefined, cta ? { as: kind === 'clinics' ? 'clinic' : 'doctor' } : undefined)} className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">{cta ? t('home.prosCta') : t('f.clear')}</A>
                </div>
              ); })()}
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
