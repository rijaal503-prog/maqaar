import React, { useEffect } from 'react';
import { t, tx, setLang, isRtl, LANG_CODES, type Lang } from './lib/i18n';
import { parse, href, BASE, type Route } from './lib/router';
import { specById, cityById } from './data/geo';
import { doctorById, clinicById } from './lib/data';
import { Header, Footer, CompareBar } from './components/Layout';
import Home from './pages/Home';
import Directory from './pages/Directory';
import { DoctorProfile, ClinicProfile } from './pages/Profiles';
import { Specialties, Compare, Prices, Reviews, About } from './pages/Misc';
import Account, { AuthPage } from './pages/Account';
import Admin from './pages/Admin';
import Legal from './pages/Legal';
import { ProductsPage, ProductPage, CompanyPage, ConditionsPage, ConditionPage } from './pages/Catalog';
import NotFound from './pages/NotFound';

export const SITE = 'https://maqaar.com';

export interface Seo { title: string; desc: string; noindex?: boolean; jsonld?: object; status?: 404 }

export function seoFor(r: Route): Seo {
  const brand = 'Maqaar.com';
  const s = (title: string, desc = t('hero.sub'), extra: Partial<Seo> = {}): Seo => ({ title: `${title} | ${brand}`, desc, ...extra });
  switch (r.page) {
    case 'home': return { title: `${brand} – ${t('hero.title')}`, desc: t('hero.sub'), jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: brand, url: SITE + '/', potentialAction: { '@type': 'SearchAction', target: SITE + href(r.lang, 'doctors') + '?q={q}', 'query-input': 'required name=q' } } };
    case 'doctors': return s(t('nav.doctors'));
    case 'clinics': return s(t('nav.clinics'));
    case 'specialties': return s(t('nav.specialties'));
    case 'specialty': { const sp = specById(r.id || ''); return sp ? s(tx(sp.name), tx(sp.desc), { jsonld: { '@context': 'https://schema.org', '@type': 'MedicalSpecialty', name: tx(sp.name) } }) : { title: t('nf.title'), desc: '', noindex: true, status: 404 }; }
    case 'city': { const c = cityById(r.id || ''); return c ? s(`${t('city.title')} ${tx(c.city.name)}`, `${t('city.title')} ${tx(c.city.name)}, ${tx(c.country.name)}. ${t('hero.sub')}`) : { title: t('nf.title'), desc: '', noindex: true, status: 404 }; }
    case 'online': return s(t('online.title'));
    case 'hair-transplant': return s(t('hair.title'), t('hair.sub'));
    case 'doctor': { const d = doctorById(r.id || ''); if (!d) return { title: t('nf.title'), desc: '', noindex: true, status: 404 };
      // Samples are noindex so no fake doctor ever reaches search engines.
      return s(`${d.name} – ${d.title}`, d.about, { noindex: d.sample, jsonld: d.sample ? undefined : { '@context': 'https://schema.org', '@type': 'Physician', name: d.name, medicalSpecialty: 'Dermatology' } }); }
    case 'clinic': { const c = clinicById(r.id || ''); if (!c) return { title: t('nf.title'), desc: '', noindex: true, status: 404 };
      return s(c.name, c.about, { noindex: c.sample }); }
    case 'prices': return s(t('prices.title'), t('prices.sub'));
    case 'reviews': return s(t('rev.title'), t('rev.sub'));
    case 'about': return s(t('about.title'), t('about.p1'));
    case 'compare': return s(t('cmp.title'), t('cmp.empty'), { noindex: true });
    case 'login': return s(t('nav.login'), t('auth.login'), { noindex: true });
    case 'account': return s(t('nav.login'), '', { noindex: true });
    case 'signup': return s(t('nav.signup'), t('home.prosDesc'), { noindex: true });
    case 'admin': return s(t('adm.title'), '', { noindex: true });
    case 'products': return s(t('nav.products'), 'Skin-care products, brands and pharmacies across East Africa.');
    case 'conditions': return s(t('nav.conditions'));
    case 'product': case 'company': case 'condition': return s(t('nav.products'), '', { noindex: true });
    case 'privacy': return s(t('ft.privacy'));
    case 'terms': return s(t('ft.terms'));
    default: return { title: `${t('nf.title')} | ${brand}`, desc: '', noindex: true, status: 404 };
  }
}

function Page({ r }: { r: Route }) {
  switch (r.page) {
    case 'home': return <Home />;
    case 'doctors': return <Directory route={r} kind="doctors" />;
    case 'clinics': return <Directory route={r} kind="clinics" />;
    case 'specialties': return <Specialties />;
    case 'specialty': { const sp = specById(r.id || ''); return sp ? <Directory key={sp.id} route={r} kind="doctors" fixed={{ spec: sp.id }} title={tx(sp.name)} intro={tx(sp.desc)} emptyCta /> : <NotFound />; }
    case 'city': { const c = cityById(r.id || ''); return c ? <Directory key={c.city.id} route={r} kind="doctors" fixed={{ city: c.city.id }} title={`${t('city.title')} ${tx(c.city.name)}`} intro={tx(c.country.name)} emptyCta /> : <NotFound />; }
    case 'online': return <Directory route={r} kind="doctors" fixed={{ online: true }} title={t('online.title')} />;
    case 'hair-transplant': return <Directory route={r} kind="clinics" fixed={{ hair: true }} title={t('hair.title')} intro={t('hair.sub')} />;
    case 'doctor': return <DoctorProfile id={r.id} />;
    case 'clinic': return <ClinicProfile id={r.id} />;
    case 'prices': return <Prices />;
    case 'reviews': return <Reviews />;
    case 'about': return <About />;
    case 'compare': return <Compare />;
    case 'login': return <AuthPage mode="login" />;
    case 'signup': return <AuthPage mode="signup" as={r.q.get('as') || undefined} />;
    case 'account': return <Account />;
    case 'admin': return <Admin />;
    case 'products': return <ProductsPage q={r.q} />;
    case 'product': return <ProductPage q={r.q} />;
    case 'company': return <CompanyPage q={r.q} />;
    case 'conditions': return <ConditionsPage />;
    case 'condition': return <ConditionPage q={r.q} />;
    case 'privacy': return <Legal kind="privacy" />;
    case 'terms': return <Legal kind="terms" />;
    default: return <NotFound />;
  }
}

/** Keep <head> in sync on client-side navigation. */
function useHead(r: Route, seo: Seo) {
  useEffect(() => {
    document.title = seo.title;
    document.documentElement.lang = r.lang;
    document.documentElement.dir = isRtl(r.lang) ? 'rtl' : 'ltr';
    const meta = (sel: string, attr: string, val: string) => { let m = document.head.querySelector(sel); if (!m) { m = document.createElement('meta'); const [k, v] = sel.slice(5, -1).split('='); m.setAttribute(k, v.replace(/"/g, '')); document.head.appendChild(m); } m.setAttribute(attr, val); };
    meta('meta[name="description"]', 'content', seo.desc);
    meta('meta[name="robots"]', 'content', seo.noindex ? 'noindex' : 'index,follow');
    document.head.querySelectorAll('link[rel="alternate"][hreflang],link[rel="canonical"]').forEach(n => n.remove());
    const path = location.pathname.slice((BASE + r.lang).length);
    const add = (rel: string, h: string, hl?: string) => { const l = document.createElement('link'); l.rel = rel; l.href = h; if (hl) l.hreflang = hl; document.head.appendChild(l); };
    add('canonical', SITE + location.pathname);
    LANG_CODES.forEach(l => add('alternate', SITE + BASE + l + path, l));
    add('alternate', SITE + BASE + 'en' + path, 'x-default');
  }, [r.path, r.lang, seo.title]);
}

export default function App({ url }: { url: string }) {
  const [p, qs] = url.split('?');
  const r = parse(p, qs ? '?' + qs : '');
  setLang(r.lang as Lang);
  const seo = seoFor(r);
  useHead(r, seo);
  return (
    <div dir={isRtl(r.lang) ? 'rtl' : 'ltr'} lang={r.lang} className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Header page={r.page} id={r.id} />
      <main id="main" className="flex-1"><Page r={r} /></main>
      <Footer />
      <CompareBar />
    </div>
  );
}
