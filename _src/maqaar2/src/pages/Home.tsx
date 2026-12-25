import React from 'react';
import { LuSearch, LuGitCompare, LuCalendar, LuArrowRight } from 'react-icons/lu';
import { t, tx, getLang } from '../lib/i18n';
import { href } from '../lib/router';
import { COUNTRIES, SPECIALTIES, cityById } from '../data/geo';
import { allDoctors, countDoctors } from '../lib/data';
import { SearchBar } from '../components/Search';
import { DoctorMini } from '../components/Cards';
import { A, ICONS, Section } from '../components/ui';
import AdSlot from '../components/AdSlot';
import { HomePackages } from './Packages';

const SEO_CITIES = ['mogadishu', 'nairobi', 'addis-ababa', 'dar-es-salaam', 'kampala', 'hargeisa', 'kigali', 'djibouti-city'];

export default function Home() {
  const lang = getLang();
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-warm">
        <svg aria-hidden className="pointer-events-none absolute -end-24 -top-24 size-[520px] text-brand-100" viewBox="0 0 200 200">
          {Array.from({ length: 7 }).map((_, i) => <circle key={i} cx="100" cy="100" r={20 + i * 12} fill="none" stroke="currentColor" strokeWidth="1.2" />)}
        </svg>
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 md:pb-20 md:pt-20">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-navy-900 sm:text-5xl md:text-6xl">{t('hero.title')}</h1>
          <p className="mt-5 max-w-2xl text-lg text-navy-600">{t('hero.sub')}</p>
          <div className="mt-8"><SearchBar /></div>
          <div className="mt-6 flex flex-wrap gap-2">
            {COUNTRIES.map(c => (
              <A key={c.id} to={href(lang, 'doctors', undefined, { country: c.id })} className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-white px-3 py-1.5 text-sm text-navy-800 hover:border-brand-300 hover:text-brand-700">
                {tx(c.name)}
              </A>
            ))}
          </div>
        </div>
      </section>

      {/* Specialties */}
      <Section title={t('home.specialties')} action={<A to={href(lang, 'specialties')} className="text-sm font-semibold text-brand-700 hover:underline">{t('all')}</A>}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {SPECIALTIES.map(s => { const I = ICONS[s.icon]; const n = countDoctors({ spec: s.id }); return (
            <A key={s.id} to={href(lang, 'specialty', s.id)} className="group flex items-center gap-3 rounded-2xl border border-brand-100 bg-white p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/50">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 group-hover:bg-white">{I && <I className="size-5" aria-hidden />}</span>
              <span className="min-w-0"><span className="block text-sm font-semibold leading-tight text-navy-900">{tx(s.name)}</span><span className="text-xs text-navy-600">{n} {t('doctorsIn')}</span></span>
            </A>
          ); })}
        </div>
      </Section>

      <HomePackages />

      {/* Doctors */}
      {allDoctors().some(d => d.verified === 'verified') && <Section title={t('home.featured')} className="pt-2" action={<A to={href(lang, 'doctors')} className="text-sm font-semibold text-brand-700 hover:underline">{t('all')}</A>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {allDoctors().filter(d => d.verified === 'verified').slice(0, 8).map(d => <DoctorMini key={d.id} d={d} />)}
        </div>
      </Section>}

      <div className="mx-auto max-w-6xl px-4 sm:px-6"><AdSlot placement="home" /></div>

      {/* How it works — a real 3-step sequence */}
      <section className="bg-navy-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold">{t('home.how')}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {[[LuSearch, 'how.1t', 'how.1d'], [LuGitCompare, 'how.2t', 'how.2d'], [LuCalendar, 'how.3t', 'how.3d']].map(([I, a, b], i) => { const Ic = I as typeof LuSearch; return (
              <li key={i} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-500 font-bold">{i + 1}</span>
                <div><h3 className="flex items-center gap-2 text-lg font-semibold"><Ic className="size-5 text-brand-200" aria-hidden />{t(a as string)}</h3><p className="mt-1 text-sm text-white/75">{t(b as string)}</p></div>
              </li>
            ); })}
          </ol>
        </div>
      </section>

      {/* Cities */}
      <Section title={t('home.cities')}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {SEO_CITIES.map(id => { const r = cityById(id)!; const n = countDoctors({ city: id }); return (
            <A key={id} to={href(lang, 'city', id)} className="flex items-center justify-between rounded-2xl border border-brand-100 px-4 py-3 hover:border-brand-300">
              <span><span className="block font-semibold">{tx(r.city.name)}</span><span className="text-xs text-navy-600">{tx(r.country.name)}</span></span>
              <span className="text-sm font-semibold text-brand-700">{n}</span>
            </A>
          ); })}
        </div>
      </Section>

      {/* For providers */}
      <Section>
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-brand-600 p-8 text-white md:flex-row md:items-center">
          <div><h2 className="text-2xl font-bold">{t('home.pros')}</h2><p className="mt-2 max-w-xl text-white/85">{t('home.prosDesc')}</p></div>
          <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand-700 hover:bg-brand-50">{t('home.prosCta')}<LuArrowRight className="size-4 rtl:rotate-180" aria-hidden /></A>
        </div>
      </Section>
    </>
  );
}
