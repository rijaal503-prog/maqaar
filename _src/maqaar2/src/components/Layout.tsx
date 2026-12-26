import React, { useEffect, useState } from 'react';
import { LuGlobe, LuMenu, LuX, LuGitCompare } from 'react-icons/lu';
import { LANGS, t, tx, getLang, rememberLang, type Lang } from '../lib/i18n';
import { href, navigate, BASE } from '../lib/router';
import { useStore, clearCompare } from '../lib/store';
import { useAuth } from '../lib/auth';
import { LuUser } from 'react-icons/lu';
import Bell from './Bell';
import { A, cx } from './ui';
import { specById } from '../data/geo';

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

export function Header({ page, id }: { page: string; id?: string }) {
  const lang = getLang();
  const [open, setOpen] = useState(false);
  const auth = useAuth(); const signed = !!auth.session;
  useEffect(() => setOpen(false), [page, id]);
  const active = (p: string) => page === p || (p === 'doctors' && ['doctor', 'clinics', 'clinic', 'specialties', 'specialty', 'city', 'online'].includes(page)) || (p === 'packages' && ['package', 'products', 'product', 'company'].includes(page)) || (p === 'clinics' && page === 'clinic') || (p === 'specialties' && page === 'specialty') || (p === 'products' && (page === 'product' || page === 'company')) || (p === 'conditions' && page === 'condition');
  return (
    <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <A to={href(lang)} aria-label="Maqaar.com"><Logo /></A>
        <nav className="ms-4 hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map(([p, k]) => (
            <A key={p} to={href(lang, p)} aria-current={active(p) ? 'page' : undefined}
              className={cx('whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] font-semibold transition-colors', active(p) ? (p === 'packages' ? 'bg-rose-50 text-rose-700' : 'bg-brand-50 text-brand-700') : 'text-navy-800 hover:text-brand-700')}>{t(k)}</A>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          {!signed && <A to={href(lang, 'signup', undefined, { as: 'doctor' })} className="hidden whitespace-nowrap text-sm font-semibold text-brand-700 hover:underline lg:inline">{t('nav.forDoctors')}</A>}
          <LangSelect page={page} id={id} className="hidden sm:inline-flex" />
          {signed && <Bell />}
          {signed ? <A to={href(lang, 'account')} className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100 md:inline-flex"><LuUser className="size-4" aria-hidden />{auth.profile?.full_name?.split(' ')[0] || 'Account'}</A> : <>
          <A to={href(lang, 'login')} className="hidden whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold text-navy-900 hover:text-brand-700 md:inline-block">{t('nav.login')}</A>
          <A to={href(lang, 'signup')} className="hidden whitespace-nowrap rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 md:inline-block">{t('nav.signup')}</A></>}
          <button className="rounded-full p-2 text-navy-900 hover:bg-brand-50 lg:hidden" aria-expanded={open} aria-label={t('nav.menu')} onClick={() => setOpen(o => !o)}>
            {open ? <LuX className="size-6" /> : <LuMenu className="size-6" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-brand-100 bg-white px-4 pb-5 pt-2 lg:hidden">
          <nav className="grid gap-1" aria-label="Mobile">
            {[...NAV, ...MORE].map(([p, k], i) => <A key={p} to={href(lang, p)} className={cx('rounded-xl px-3 py-2.5', i < NAV.length ? 'text-lg font-semibold' : 'text-sm font-medium', active(p) ? 'bg-brand-50 text-brand-700' : 'text-navy-900')}>{t(k)}</A>)}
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
        </div>
        <nav className="grid content-start gap-2 text-sm" aria-label="Footer">
          {[...NAV, ...MORE, ['reviews', 'nav.reviews']].map(([p, k]) => <A key={p} to={href(lang, p)} className="text-navy-800 hover:text-brand-700">{t(k)}</A>)}
        </nav>
        <div className="grid content-start gap-2 text-sm">
          <A to={href(lang, 'online')} className="text-navy-800 hover:text-brand-700">{t('p.online')}</A>
          <A to={href(lang, 'hair-transplant')} className="text-navy-800 hover:text-brand-700">{tx(specById('hair-transplant')?.name)}</A>
          <A to={href(lang, 'privacy')} className="text-navy-800 hover:text-brand-700">{t('ft.privacy')}</A>
          <A to={href(lang, 'terms')} className="text-navy-800 hover:text-brand-700">{t('ft.terms')}</A>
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
