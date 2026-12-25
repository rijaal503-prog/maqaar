import React from 'react';
import { renderToString } from 'react-dom/server';
import App, { seoFor } from './App';
import { parse } from './lib/router';
import { setLang, type Lang } from './lib/i18n';
export function render(url: string) {
  const r = parse(url); setLang(r.lang as Lang);
  const html = renderToString(<App url={url} />);
  return { html, seo: seoFor(r), lang: r.lang };
}
export { SPECIALTIES, COUNTRIES } from './data/geo';
export { allDoctors, allClinics, countDoctors, mapDoctor, mapClinic, withRatings, DOC_COLS, CL_COLS } from './lib/data';
export { SUPABASE_URL, SUPABASE_KEY } from './lib/supa';
export { P_COLS, C_COLS } from './pages/Catalog';
export { FULL_COLS as PKG_FULL } from './pages/Packages';
export { LANGS } from './lib/i18n';
