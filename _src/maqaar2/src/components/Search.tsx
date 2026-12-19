import React, { useState } from 'react';
import { LuSearch, LuMapPin } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { COUNTRIES, SPECIALTIES, countryById } from '../data/geo';
import { href, navigate } from '../lib/router';
import { cx } from './ui';

export interface SearchVals { q?: string; country?: string; city?: string; spec?: string }

const sel = 'w-full appearance-none bg-transparent py-3 text-sm font-medium text-navy-900 focus:outline-none';

/** Big rounded search (hero) or compact (results header). Submits to /{lang}/doctors?… */
export function SearchBar({ initial = {}, compact, target = 'doctors' }: { initial?: SearchVals; compact?: boolean; target?: 'doctors' | 'clinics' }) {
  const lang = getLang();
  const [v, setV] = useState<SearchVals>(initial);
  const cities = v.country ? countryById(v.country)?.cities || [] : COUNTRIES.flatMap(c => c.cities);
  const submit = (e: React.FormEvent) => { e.preventDefault(); navigate(href(lang, target, undefined, { q: v.q?.trim(), country: v.country, city: v.city, spec: v.spec })); };
  const cell = 'flex min-w-0 items-center gap-2 px-4';
  return (
    <form role="search" onSubmit={submit}
      className={cx('grid w-full gap-px overflow-hidden border border-brand-200 bg-brand-100 shadow-[0_8px_30px_-12px_rgba(31,99,224,0.35)]',
        compact ? 'rounded-2xl md:grid-cols-[1.6fr_1fr_1fr_1fr_auto]' : 'rounded-3xl md:grid-cols-[1.6fr_1fr_1fr_1.1fr_auto] md:rounded-full')}>
      <label className={cx(cell, 'bg-white')}>
        <LuSearch className="size-5 shrink-0 text-brand-600" aria-hidden />
        <span className="sr-only">{t('search.q')}</span>
        <input value={v.q || ''} onChange={e => setV({ ...v, q: e.target.value })} placeholder={t('search.q')} className="w-full bg-transparent py-3.5 text-sm text-navy-900 placeholder:text-navy-600/70 focus:outline-none" />
      </label>
      <label className={cx(cell, 'bg-white')}>
        <LuMapPin className="size-4 shrink-0 text-brand-600" aria-hidden />
        <span className="sr-only">{t('search.country')}</span>
        <select value={v.country || ''} onChange={e => setV({ ...v, country: e.target.value || undefined, city: undefined })} className={sel}>
          <option value="">{t('search.allCountries')}</option>
          {COUNTRIES.map(c => <option key={c.id} value={c.id}>{c.flag} {tx(c.name)}</option>)}
        </select>
      </label>
      <label className={cx(cell, 'bg-white')}>
        <span className="sr-only">{t('search.city')}</span>
        <select value={v.city || ''} onChange={e => setV({ ...v, city: e.target.value || undefined })} className={sel}>
          <option value="">{t('search.allCities')}</option>
          {cities.map(c => <option key={c.id} value={c.id}>{tx(c.name)}</option>)}
        </select>
      </label>
      <label className={cx(cell, 'bg-white')}>
        <span className="sr-only">{t('search.specialty')}</span>
        <select value={v.spec || ''} onChange={e => setV({ ...v, spec: e.target.value || undefined })} className={sel}>
          <option value="">{t('search.allSpecialties')}</option>
          {SPECIALTIES.map(s => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}
        </select>
      </label>
      <div className="bg-white p-1.5">
        <button className={cx('flex h-full w-full items-center justify-center gap-2 bg-brand-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-700', compact ? 'rounded-xl' : 'rounded-2xl md:rounded-full')}>
          <LuSearch className="size-4" aria-hidden />{t('search.find')}
        </button>
      </div>
    </form>
  );
}
