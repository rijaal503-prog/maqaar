// Tiny path router. URLs: {BASE}{lang}/{page}/{id}?query   e.g. /v2/so/doctor/sample-dr-amina-warsame
import { useSyncExternalStore } from 'react';
import { LANG_CODES, type Lang } from './i18n';

declare global { interface Window { MQ_BASE?: string } }
export const BASE: string = (globalThis as { MQ_BASE?: string }).MQ_BASE || '/';

export interface Route { lang: Lang; page: string; id?: string; q: URLSearchParams; path: string }

export function parse(pathname: string, search = ''): Route {
  let p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\//, '');
  const parts = p.split('/').filter(Boolean);
  let lang: Lang = 'en';
  if (parts[0] && (LANG_CODES as string[]).includes(parts[0])) lang = parts.shift() as Lang;
  else if (parts.length === 0) lang = '' as Lang; // root: decide from memory/browser
  return { lang, page: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : undefined, q: new URLSearchParams(search), path: pathname };
}

/** Build an internal href. page 'home' → /{lang}/ */
export const href = (lang: Lang, page = 'home', id?: string, q?: Record<string, string | undefined>) => {
  let u = `${BASE}${lang}/` + (page === 'home' ? '' : page + '/') + (id ? encodeURIComponent(id) + '/' : '');
  if (q) { const s = new URLSearchParams(); Object.entries(q).forEach(([k, v]) => v && s.set(k, v)); const qs = s.toString(); if (qs) u += '?' + qs; }
  return u;
};

const subs = new Set<() => void>();
let snap = typeof window !== 'undefined' ? location.pathname + location.search : '/';
const emit = () => { snap = location.pathname + location.search; subs.forEach(f => f()); };
if (typeof window !== 'undefined') window.addEventListener('popstate', emit);

export function navigate(to: string, replace = false) {
  if (replace) history.replaceState(null, '', to); else history.pushState(null, '', to);
  emit();
  if (!replace) window.scrollTo(0, 0);
}
export function useLocation(): string {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => snap, () => snap);
}
/** Intercept plain left-clicks on internal <a> elements. */
export function onLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
  const a = e.currentTarget;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  e.preventDefault();
  navigate(url.pathname + url.search);
}
