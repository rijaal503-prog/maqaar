import React, { useEffect } from 'react';
import { t, tx, setLang, isRtl, LANG_CODES, type Lang } from './lib/i18n';
import { parse, href, BASE, type Route } from './lib/router';
import { specById, cityById } from './data/geo';
import { doctorById, clinicById, searchDoctors, snap } from './lib/data';
import { Header, Footer, CompareBar } from './components/Layout';
import Home from './pages/Home';
import Directory from './pages/Directory';
import { DoctorProfile, ClinicProfile } from './pages/Profiles';
import { Specialties, Compare, Prices, Reviews, About } from './pages/Misc';
import Account, { AuthPage } from './pages/Account';
const Admin = React.lazy(() => import('./pages/Admin'));
import Legal from './pages/Legal';
const Dashboard = React.lazy(() => import('./dash/Dashboard'));
import { ProductsPage, ProductPage, CompanyPage, ConditionsPage, ConditionPage } from './pages/Catalog';
import NotFound from './pages/NotFound';
import { PackagesPage, PackagePage, VoucherPage } from './pages/Packages';
import InstallApp from './components/InstallApp';
import Callback from './components/Callback';
import { ResultsPage } from './pages/Results';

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
    case 'specialty': { const sp = specById(r.id || ''); return sp ? s(tx(sp.name), tx(sp.desc), { noindex: searchDoctors({ spec: sp.id }).length === 0, jsonld: { '@context': 'https://schema.org', '@type': 'MedicalSpecialty', name: tx(sp.name) } }) : { title: t('nf.title'), desc: '', noindex: true, status: 404 }; }
    case 'city': { const c = cityById(r.id || ''); return c ? s(`${t('city.title')} ${tx(c.city.name)}`, `${t('city.title')} ${tx(c.city.name)}, ${tx(c.country.name)}. ${t('hero.sub')}`) : { title: t('nf.title'), desc: '', noindex: true, status: 404 }; }
    case 'online': return s(t('online.title'));
    case 'hair-transplant': return s(t('hair.title'), t('hair.sub'));
    case 'doctor': { const d = doctorById(r.id || ''); if (!d) return { title: t('nf.title'), desc: '', noindex: true, status: 404 }; if (d.sample) return s(`${d.name} | ${t('sample.badge')}`, t('sample.doctor'), { noindex: true });
      // Samples are noindex so no fake doctor ever reaches search engines.
      return s(`${d.name} – ${d.title}`, d.about || t('hero.sub'), { jsonld: { '@context': 'https://schema.org', '@type': 'Physician', name: d.name, medicalSpecialty: 'Dermatology', image: d.photo, address: { '@type': 'PostalAddress', addressLocality: cityById(d.city)?.city.name.en, addressCountry: d.country.toUpperCase() } } }); }
    case 'clinic': { const c = clinicById(r.id || ''); if (!c) return { title: t('nf.title'), desc: '', noindex: true, status: 404 }; if (c.sample) return s(`${c.name} | ${t('sample.badge')}`, t('sample.clinic'), { noindex: true });
      return s(c.name, c.about || t('hero.sub'), { jsonld: { '@context': 'https://schema.org', '@type': 'MedicalClinic', name: c.name, logo: c.logo, telephone: c.phone || undefined, address: { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: cityById(c.city)?.city.name.en, addressCountry: c.country.toUpperCase() }, geo: c.lat ? { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng } : undefined } }); }
    case 'prices': return s(t('prices.title'), t('prices.sub'));
    case 'reviews': return s(t('rev.title'), t('rev.sub'));
    case 'about': return s(t('about.title'), t('about.p1'));
    case 'compare': return s(t('cmp.title'), t('cmp.empty'), { noindex: true });
    case 'login': return s(t('nav.login'), t('auth.login'), { noindex: true });
    case 'account': return s(t('nav.login'), '', { noindex: true });
    case 'dashboard': return s('Dashboard', '', { noindex: true });
    case 'signup': return s(t('nav.signup'), t('home.prosDesc'), { noindex: true });
    case 'admin': return s(t('adm.title'), '', { noindex: true });
    case 'products': return s(t('nav.products'), 'Skin-care products, brands and pharmacies across East Africa.');
    case 'packages': return s(tx({ en: 'Packages & Experiences', so: 'Xirmooyin & Khibrado' }), tx({ en: 'Discover exclusive care packages, beauty experiences and wellness services from trusted providers near you.', so: 'Hel xirmooyin daryeel, khibrado qurxin iyo adeegyo caafimaad oo ka yimid bixiyeyaal la isku halleyn karo.' }));
    case 'voucher': return s(tx({ en: 'Gift voucher', so: 'Kaarka hadiyadda' }), '', { noindex: true });
    case 'results': return s(tx({ en: 'Before & after results', so: 'Natiijooyinka kahor & kadib' }), tx({ en: 'Real treatment results shared by doctors on Maqaar.com, with patient consent.', so: 'Natiijooyin daaweyn oo dhab ah oo dhakhaatiirtu la wadaageen, bukaanka ogolaanshihiisa.' }));
    case 'package': { const p = ((snap() as any).pk || []).find((x: any) => x.slug === r.id); return p ? s(`${p.name} – ${p.business_name}`, p.short_desc || tx({ en: 'Package on Maqaar.com', so: 'Xirmo Maqaar.com' }), { noindex: !!p.is_sample, jsonld: { '@context': 'https://schema.org', '@type': 'Service', name: p.name, provider: { '@type': 'Organization', name: p.business_name }, image: p.cover_url || undefined, offers: { '@type': 'Offer', price: p.promo_price ?? p.price, priceCurrency: p.currency } } }) : s(tx({ en: 'Packages & Experiences', so: 'Xirmooyin & Khibrado' }), '', { noindex: true }); }
    case 'conditions': return s(t('nav.conditions'));
    case 'product': { const p = (snap().p || []).find((x: any) => x.slug === r.id); if (p?.is_sample) return s(`${p.name} | ${t('sample.badge')}`, t('sample.product'), { noindex: true }); return p ? s(`${p.name}${p.brand ? ' – ' + p.brand : ''}`, (p.description && (p.description[r.lang] || p.description.en || Object.values(p.description)[0])) || t('nav.products'), { jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined, image: p.image_url || undefined } }) : s(t('nav.products'), '', { noindex: true }); }
    case 'company': { const co = (snap().co || []).find((x: any) => x.slug === r.id); if (co?.is_sample) return s(`${co.name} | ${t('sample.badge')}`, t('sample.company'), { noindex: true }); return co ? s(co.name, (co.about && (co.about[r.lang] || co.about.en || Object.values(co.about)[0])) || t('nav.products'), { jsonld: { '@context': 'https://schema.org', '@type': 'Organization', name: co.name, logo: co.logo_url || undefined, url: co.website || undefined } }) : s(t('nav.products'), '', { noindex: true }); }
    case 'condition': { const k = (snap().k || []).find((x: any) => x.slug === r.id); const pk = (m: any) => m && (m[r.lang] || m.en || Object.values(m)[0]); return k ? s(pk(k.name), pk(k.summary) || '', { jsonld: { '@context': 'https://schema.org', '@type': 'MedicalWebPage', name: pk(k.name), lastReviewed: k.reviewed_at, reviewedBy: { '@type': 'Person', name: k.reviewed_by } } }) : s(t('nav.conditions'), '', { noindex: true }); }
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
    case 'dashboard': return <React.Suspense fallback={<p className="p-8 text-navy-600">…</p>}><Dashboard section={r.id} q={r.q} /></React.Suspense>;
    case 'admin': return <React.Suspense fallback={<p className="p-8 text-navy-600">…</p>}><Admin /></React.Suspense>;
    case 'products': return <ProductsPage q={r.q} />;
    case 'packages': return <PackagesPage q={r.q} />;
    case 'package': return <PackagePage id={r.id} q={r.q} />;
    case 'voucher': return <VoucherPage q={r.q} />;
    case 'results': return <ResultsPage />;
    case 'product': return <ProductPage q={r.q} id={r.id} />;
    case 'company': return <CompanyPage q={r.q} id={r.id} />;
    case 'conditions': return <ConditionsPage />;
    case 'condition': return <ConditionPage q={r.q} id={r.id} />;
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
      <InstallApp />
      <Callback />
    </div>
  );
}
