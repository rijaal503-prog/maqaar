import React, { useEffect, useState } from 'react';
import { LuGlobe, LuMenu, LuX, LuGitCompare, LuChevronDown, LuMail, LuCalendarDays } from 'react-icons/lu';
import { LANGS, t, tx, getLang, rememberLang, type Lang } from '../lib/i18n';
import { href, navigate, BASE } from '../lib/router';
import { useStore, clearCompare } from '../lib/store';
import { useAuth } from '../lib/auth';
import { LuUser } from 'react-icons/lu';
import Bell from './Bell';
import { Newsletter } from './Callback';
import { A, cx } from './ui';
import { specById, cityById, SPECIALTIES } from '../data/geo';

// Three doors only: doctors (care), learning, beauty & care. Everything else is one level down (menu / footer).
const NAV: [string, string][] = [['doctors', 'nav.doctors'], ['conditions', 'nav.learn'], ['packages', 'nav.beauty']];
const MORE: [string, string][] = [['clinics', 'nav.clinics'], ['specialties', 'nav.specialties'], ['products', 'nav.products'], ['prices', 'nav.prices'], ['about', 'nav.about']];

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" fill="#1F6B45" />
        <path d="M8 22V11l8 7 8-7v11" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-navy-900">Maqaar<span className="text-brand-600">.com</span></span>
    </span>
  );
}

export function LangSelect({ page, id, className }: { page: string; id?: string; className?: string }) {
  const lang = getLang();
  const change = (l: Lang) => { rememberLang(l); navigate(href(l, page, id) + location.search, true); };
  return (
    <label className={cx('relative inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white ps-3 pe-2 py-1.5 text-sm', className)}>
      <LuGlobe className="size-4 text-brand-600" aria-hidden />
      <span className="sr-only">{t('nav.language')}</span>
      <select value={lang} onChange={e => change(e.target.value as Lang)} className="appearance-none bg-transparent pe-1 font-medium text-navy-900 focus:outline-none">
        {LANGS.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
      </select>
    </label>
  );
}

type Mega = { title: [string, string]; links: [string, string, Record<string, string> | undefined, string?][] }[];
function megaFor(p: string, lang: string): Mega | null {
  const L = (en: string, so: string) => tx({ en, so });
  if (p === 'doctors') return [
    { title: ['By concern', 'Dhibaatada'], links: SPECIALTIES.map(s => ['doctors', tx(s.name), { spec: s.id }] as [string, string, Record<string, string>]) },
    { title: ['By city', 'Magaalada'], links: ['mogadishu', 'hargeisa', 'garowe', 'kismayo', 'baidoa', 'nairobi', 'addis-ababa', 'djibouti-city', 'kampala', 'dar-es-salaam'].map(id => ['city', tx(cityById(id)?.city.name), undefined, id] as [string, string, undefined, string]).filter(x => x[1]) },
    { title: ['More', 'Kale'], links: [['clinics', t('nav.clinics'), undefined], ['online', L('Online consultations', 'La-tashi online ah'), undefined], ['specialties', t('nav.specialties'), undefined], ['results', L('Before & after results', 'Natiijooyinka kahor & kadib'), undefined], ['prices', t('nav.prices'), undefined]] },
  ];
  if (p === 'conditions') return [
    { title: ['Skin conditions', 'Cudurrada maqaarka'], links: [['conditions', L('All articles', 'Dhammaan maqaallada'), undefined], ...['acne', 'eczema', 'psoriasis', 'pigmentation', 'skin-allergy', 'hair-scalp'].map(id => ['specialty', tx(specById(id)?.name), undefined, id] as [string, string, undefined, string])] },
    { title: ['Guides', 'Hagayaal'], links: [['reviews', L('How reviews work', 'Sida faallooyinku u shaqeeyaan'), undefined], ['about', t('nav.about'), undefined]] },
  ];
  if (p === 'packages') return [
    { title: ['Packages', 'Xirmooyin'], links: [['packages', L('All packages', 'Dhammaan xirmooyinka'), undefined], ...[['bridal', 'Bridal & Wedding', 'Aroos & Meher'], ['facial', 'Facial & Skincare', 'Wejiga & Daryeelka'], ['spa', 'Spa & Massage', 'Spa & Duugis'], ['dermatology', 'Dermatology Treatments', 'Daaweynta maqaarka'], ['nutrition', 'Nutrition & Wellness', 'Nafaqo & Caafimaad']].map(([id, en, so]) => ['packages', L(en, so), { cat: id }] as [string, string, Record<string, string>])] },
    { title: ['Shop', 'Dukaanka'], links: [['products', t('nav.products'), undefined], ['voucher', L('Gift vouchers', 'Kaararka hadiyadda'), undefined]] },
  ];
  return null;
}

export function Header({ page, id }: { page: string; id?: string }) {
  const lang = getLang();
  const [open, setOpen] = useState(false); const [mega, setMega] = useState<string | null>(null);
  const auth = useAuth(); const signed = !!auth.session;
  useEffect(() => { setOpen(false); setMega(null); }, [page, id]);
  const active = (p: string) => page === p || (p === 'doctors' && ['doctor', 'clinics', 'clinic', 'specialties', 'specialty', 'city', 'online', 'results'].includes(page)) || (p === 'packages' && ['package', 'products', 'product', 'company', 'voucher'].includes(page)) || (p === 'conditions' && page === 'condition');
  const M = mega ? megaFor(mega, lang) : null;
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_#D3EFDF]" onMouseLeave={() => setMega(null)}>
      {/* utility bar */}
      <div className="hidden bg-brand-50 text-[13px] text-navy-800 md:block"><div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-6">
        <LangSelect page={page} id={id} className="border-0! bg-transparent! py-0!" />
        <div className="flex items-center gap-5">
          <A to={href(lang, 'about')} className="hover:text-brand-700">{t('nav.about')}</A>
          <A to={href(lang, 'conditions')} className="hover:text-brand-700">{t('nav.learn')}</A>
          {!signed && <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="font-semibold text-brand-700 hover:underline">{t('nav.forDoctors')}</A>}
          <a href="mailto:info@maqaar.com" className="inline-flex items-center gap-1.5 font-semibold hover:text-brand-700"><LuMail className="size-4" aria-hidden />info@maqaar.com</a>
        </div>
      </div></div>
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6">
        <A to={href(lang)} aria-label="Maqaar.com"><Logo /></A>
        <nav className="ms-auto hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map(([p, k]) => (
            <div key={p} onMouseEnter={() => setMega(p)} className="relative">
              <A to={href(lang, p)} aria-current={active(p) ? 'page' : undefined} aria-expanded={mega === p} onFocus={() => setMega(p)}
                className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-[15px] font-medium transition-colors', active(p) ? (p === 'packages' ? 'text-rose-700' : 'text-brand-700') : 'text-navy-800 hover:text-brand-700')}>{t(k)}<LuChevronDown className={cx('size-4 transition-transform', mega === p && 'rotate-180')} aria-hidden /></A>
            </div>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2 lg:ms-4">
          {signed && <Bell />}
          {signed ? <A to={href(lang, 'account')} className="hidden items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-navy-900 hover:text-brand-700 md:inline-flex"><LuUser className="size-4" aria-hidden />{auth.profile?.full_name?.split(' ')[0] || t('nav.account')}</A>
            : <A to={href(lang, 'login')} className="hidden whitespace-nowrap px-2 text-sm font-semibold text-navy-900 hover:text-brand-700 md:inline-block">{t('nav.login')}</A>}
          <A to={href(lang, 'doctors')} className="hidden items-stretch overflow-hidden rounded-lg text-sm font-semibold text-white sm:inline-flex">
            <span className="grid place-items-center bg-brand-600 px-2.5"><LuCalendarDays className="size-5" aria-hidden /></span><span className="grid place-items-center bg-navy-900 px-4 py-2.5">{tx({ en: 'Book appointment', so: 'Ballanso' })}</span></A>
          <button className="rounded-full p-2 text-navy-900 hover:bg-brand-50 lg:hidden" aria-expanded={open} aria-label={t('nav.menu')} onClick={() => setOpen(o => !o)}>
            {open ? <LuX className="size-6" /> : <LuMenu className="size-6" />}
          </button>
        </div>
      </div>
      {/* mega menu */}
      {M && <div className="absolute inset-x-0 top-full hidden border-t border-brand-100 bg-white shadow-xl lg:block" onMouseEnter={() => setMega(mega)}>
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-7" style={{ gridTemplateColumns: `repeat(${M.length}, minmax(0,1fr))` }}>
          {M.map(col => <div key={col.title[0]}><p className="mb-3 text-xs font-bold uppercase tracking-wide text-navy-600">{tx({ en: col.title[0], so: col.title[1] })}</p>
            <ul className={cx('grid gap-x-6 gap-y-2', col.links.length > 8 && 'grid-cols-2')}>{col.links.map(([pg, label, q, pid], i) => <li key={i}><A to={href(lang, pg, pid, q)} className="text-[15px] text-navy-800 hover:text-brand-700">{label}</A></li>)}</ul></div>)}
        </div></div>}
      {open && (
        <div className="max-h-[80vh] overflow-y-auto border-t border-brand-100 bg-white px-4 pb-5 pt-2 lg:hidden">
          <nav className="grid gap-1" aria-label="Mobile">
            {[...NAV, ...MORE, ['results', 'nav.results']].map(([p, k], i) => <A key={p} to={href(lang, p)} className={cx('rounded-xl px-3 py-2.5', i < NAV.length ? 'text-lg font-semibold' : 'text-sm font-medium', active(p) ? 'bg-brand-50 text-brand-700' : 'text-navy-900')}>{t(k)}</A>)}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <LangSelect page={page} id={id} />
            {!signed && <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold text-brand-700">{t('nav.forDoctors')}</A>}
            {signed ? <A to={href(lang, 'account')} className="rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">{auth.profile?.full_name || 'Account'}</A> : <>
            <A to={href(lang, 'login')} className="rounded-full border border-brand-200 px-4 py-2 text-sm font-semibold">{t('nav.login')}</A>
            <A to={href(lang, 'signup')} className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white">{t('nav.signup')}</A></>}
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  const lang = getLang();
  return (
    <footer className="mt-16 border-t border-brand-100 bg-brand-50/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-navy-600">{t('hero.title')}</p>
          <p className="mt-4 max-w-sm text-xs text-navy-600">{t('ft.emergency')}</p>
          <div className="mt-6"><Newsletter /></div>
        </div>
        <nav className="grid content-start gap-2 text-sm" aria-label="Footer">
          {[...NAV, ...MORE, ['reviews', 'nav.reviews']].map(([p, k]) => <A key={p} to={href(lang, p)} className="text-navy-800 hover:text-brand-700">{t(k)}</A>)}
        </nav>
        <div className="grid content-start gap-2 text-sm">
          <A to={href(lang, 'online')} className="text-navy-800 hover:text-brand-700">{t('p.online')}</A>
          <A to={href(lang, 'hair-transplant')} className="text-navy-800 hover:text-brand-700">{tx(specById('hair-transplant')?.name)}</A>
          <A to={href(lang, 'privacy')} className="text-navy-800 hover:text-brand-700">{t('ft.privacy')}</A>
          <A to={href(lang, 'terms')} className="text-navy-800 hover:text-brand-700">{t('ft.terms')}</A>
          <a href="/app/" className="font-semibold text-brand-700 hover:underline">{tx({ en: 'Maqaar app', so: 'App-ka Maqaar' })}</a>
          <a href="mailto:info@maqaar.com" className="text-navy-800 hover:text-brand-700">{t('ft.contact')}: info@maqaar.com</a>
        </div>
      </div>
      <div suppressHydrationWarning className="border-t border-brand-100 py-4 text-center text-xs text-navy-600">© {new Date().getFullYear()} Maqaar.com · {t('ft.rights')}</div>
    </footer>
  );
}

export function CompareBar() {
  const { compare } = useStore();
  const lang = getLang();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || compare.length === 0 || location.pathname.includes('/compare')) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="flex items-center gap-3 rounded-full bg-navy-900 py-2 ps-5 pe-2 text-sm text-white shadow-xl">
        <LuGitCompare className="size-4" aria-hidden />
        <span><b>{compare.length}</b>/3 {t('cmp.bar')}</span>
        <button onClick={clearCompare} className="rounded-full px-2 py-1 text-white/70 hover:text-white">{t('cmp.remove')}</button>
        <A to={href(lang, 'compare')} className="rounded-full bg-brand-500 px-4 py-2 font-semibold hover:bg-brand-600">{t('cmp.go')}</A>
      </div>
    </div>
  );
}

export const BASE_PATH = BASE;
