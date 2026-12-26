// Static generation: every page × 7 languages → complete HTML (SEO), hydrated by mq2.js.
// Real listings are read from Supabase at build time (public, published rows only, via the publishable key).
// Usage: node prerender.mjs [outDir] [base] [--preview] [--offline]
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
import { esbuild, nodePaths, alias } from './toolchain.mjs';

const out = process.argv[2] || 'dist'; const BASE = process.argv[3] || '/';
const PREVIEW = process.argv.includes('--preview'); const OFFLINE = process.argv.includes('--offline');
// Asset version = content hash, so an unchanged site produces byte-identical files (no empty commits).
const V = crypto.createHash('sha1').update(fs.readFileSync(path.join(out, 'mq2.js'))).update(fs.readFileSync(path.join(out, 'mq2.css'))).digest('hex').slice(0, 10);
await esbuild.build({ entryPoints: ['src/ssr.tsx'], bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/mq2-ssr.mjs', jsx: 'automatic', nodePaths, alias, banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" }, logLevel: 'warning', define: { 'process.env.NODE_ENV': '"production"' } });
globalThis.MQ_BASE = BASE;
const m = await import('/tmp/mq2-ssr.mjs?' + Date.now());
const SITE = 'https://maqaar.com';

// ── 1. data ─────────────────────────────────────────────
async function get(q) {
  const r = await fetch(`${m.SUPABASE_URL}/rest/v1/${q}`, { headers: { apikey: m.SUPABASE_KEY } });
  if (!r.ok) throw new Error(`${r.status} ${q.split('?')[0]}: ${await r.text()}`);
  return r.json();
}
let D = { d: [], c: [], p: [], co: [], k: [], pk: [], pkc: [], pkd: [] };
if (process.env.MQ_FIXTURE) { D = JSON.parse(fs.readFileSync(process.env.MQ_FIXTURE, 'utf8')); console.log('fixture data (local test only)'); }
else if (!OFFLINE) {
  try {
    const [d, c, p, co, k] = await Promise.all([
      get(`doctors?select=${m.DOC_COLS}&status=eq.published`),
      get(`clinics?select=${m.CL_COLS}&status=eq.published`),
      get(`products?status=eq.published&select=${m.P_COLS}&order=created_at.desc&limit=2000`),
      get(`companies?status=eq.published&select=${m.C_COLS}&order=name.asc`),
      get('conditions?status=eq.published&select=*&order=slug.asc'),
    ]);
    const [dr, cr] = await Promise.all([get('doctor_ratings?select=*').catch(() => []), get('clinic_ratings?select=*').catch(() => [])]);
    const L2 = m.withRatings(d, c, dr, cr);
    const [pk, pkc, pkd] = await Promise.all([get('package_cards?select=*&order=published_at.desc&limit=1000'), get('package_categories?select=*&order=sort.asc'), get(`packages?status=eq.published&select=${m.PKG_FULL}`)]);
    D = { d: L2.d, c: L2.c, p: p.filter(x => x.companies), co, k, pk, pkc, pkd };
    console.log(`data: ${D.d.length} doctors, ${D.c.length} clinics, ${D.p.length} products, ${D.co.length} companies, ${D.k.length} conditions`);
  } catch (e) {
    // Never publish an empty site because Supabase was briefly unreachable.
    if (process.env.CI) { console.error('Supabase fetch failed – aborting build:', e.message); process.exit(1); }
    console.warn('Supabase unreachable – building without listings:', e.message);
  }
}
const kList = D.k.map(({ body, ...rest }) => rest); // list pages don't need article bodies

// What each page needs in its snapshot (must match on server and browser for hydration).
function snapFor(page, id) {
  const base = { d: D.d, c: D.c };
  if (page === 'home') return { ...base, pk: D.pk.slice(0, 120), pkc: D.pkc };
  if (page === 'packages') return { ...base, pk: D.pk, pkc: D.pkc };
  if (page === 'package') return { ...base, pk: D.pk.filter(x => x.slug === id), pkc: D.pkc, pkd: D.pkd.filter(x => x.slug === id) };
  if (page === 'products') return { ...base, p: D.p, co: D.co };
  if (page === 'product') return { ...base, p: D.p.filter(x => x.slug === id) };
  if (page === 'company') { const co = D.co.filter(x => x.slug === id); return { ...base, co, p: D.p.filter(x => co[0] && x.companies?.id === co[0].id) }; }
  if (page === 'conditions') return { ...base, k: kList };
  if (page === 'condition') return { ...base, k: D.k.filter(x => x.slug === id) };
  return base;
}

// ── 2. pages ────────────────────────────────────────────
const tpl = fs.readFileSync('index.html', 'utf8').replaceAll('__BASE__', BASE).replaceAll('__V__', V);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
const pages = [['home'], ['doctors'], ['clinics'], ['specialties'], ['online'], ['hair-transplant'], ['prices'], ['reviews'], ['about'], ['compare'], ['login'], ['signup'], ['admin'], ['privacy'], ['terms'], ['account'], ['dashboard'], ['products'], ['packages'], ['voucher'], ['results'], ['conditions'],
  ['product'], ['company'], ['condition']]; // the last three: shells for old ?s= links
m.SPECIALTIES.forEach(s => pages.push(['specialty', s.id]));
m.COUNTRIES.forEach(c => c.cities.forEach(ci => pages.push(['city', ci.id])));
D.d.forEach(x => pages.push(['doctor', x.id]));
D.c.forEach(x => pages.push(['clinic', x.id]));
D.p.forEach(x => pages.push(['product', x.slug]));
D.co.forEach(x => pages.push(['company', x.slug]));
D.pk.forEach(x => pages.push(['package', x.slug]));
D.k.forEach(x => pages.push(['condition', x.slug]));
const thin = new Set(['product', 'company', 'condition', 'package', 'voucher', 'compare', 'login', 'signup', 'admin', 'account', 'dashboard']);

const sitemap = []; let n = 0;
for (const L of m.LANGS) for (const [p, id] of pages) {
  const rel = (p === 'home' ? '' : p + '/') + (id ? id + '/' : '');
  const url = BASE + L.code + '/' + rel;
  const sn = snapFor(p, id);
  globalThis.__MQ__ = sn;
  // dashboard/admin are client-only (lazy-loaded, private): ship an empty root so the browser renders them
  const r0 = m.render(url); const seo = r0.seo; const html = (p === 'dashboard' || p === 'admin') ? '' : r0.html;
  const empty = (p === 'city' && m.countDoctors({ city: id }) === 0) || (thin.has(p) && !id);
  const noindex = PREVIEW || seo.noindex || empty;
  const alt = m.LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${BASE}${l.code}/${rel}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}${BASE}en/${rel}">`;
  const img = seo.jsonld && (seo.jsonld.image || seo.jsonld.logo);
  const head = `<title>${esc(seo.title)}</title><meta name="description" content="${esc(String(seo.desc).slice(0, 300))}"><meta name="robots" content="${noindex ? 'noindex' : 'index,follow'}"><link rel="canonical" href="${SITE}${url}">${alt}<meta property="og:title" content="${esc(seo.title)}"><meta property="og:description" content="${esc(String(seo.desc).slice(0, 300))}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}${url}"><meta property="og:locale" content="${L.code}">${img ? `<meta property="og:image" content="${esc(img)}">` : ''}` + (seo.jsonld ? `<script type="application/ld+json">${json(seo.jsonld)}</script>` : '');
  const doc = tpl.replace('<html lang="en" dir="ltr">', `<html lang="${L.code}" dir="${L.dir}">`).replace('<!--HEAD-->', head)
    .replace('<div id="root">', `<script>window.__MQ__=${json(sn)}</script><div id="root">`).replace('<!--APP-->', html);
  const f = path.join(out, L.code, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, doc); n++;
  if (!noindex) sitemap.push(SITE + url);
}
globalThis.__MQ__ = {};
// Bare base: empty shell, the client picks the language. 404: same shell, renders "not found" or redirects old links.
const shell = tpl.replace('<!--APP-->', '');
fs.writeFileSync(path.join(out, 'index.html'), shell.replace('<!--HEAD-->', `<title>Maqaar.com</title><meta name="robots" content="noindex">` + m.LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${BASE}${l.code}/">`).join('')));
fs.writeFileSync(path.join(out, '404.html'), shell.replace('<!--HEAD-->', `<title>Page not found | Maqaar.com</title><meta name="robots" content="noindex"><script>(function(){var p=location.pathname;if(p.indexOf("/v2/")===0){location.replace(p.slice(3)+location.search+location.hash);}else if(p==="/privacy.html"||p==="/terms.html"){location.replace("/en/"+p.slice(1,-5)+"/");}})();</script>`));
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /*/admin/\nDisallow: /*/account/\nSitemap: ${SITE}/sitemap.xml\n`);
console.log('pages', n, 'indexed', sitemap.length);
