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
export { allDoctors, allClinics, countDoctors } from './lib/data';
export { LANGS } from './lib/i18n';
