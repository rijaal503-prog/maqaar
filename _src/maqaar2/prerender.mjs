// Static generation: every page × 7 languages → real HTML (SEO, no empty pages), then hydrated by mq2.js.
import * as esbuild from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const out = process.argv[2] || 'dist'; const BASE = process.argv[3] || '/v2/';
const V = Date.now().toString(36);
const GLOBAL = execSync('npm root -g').toString().trim();
await esbuild.build({ entryPoints: ['src/ssr.tsx'], bundle: true, platform: 'node', format: 'esm', outfile: '/tmp/mq2-ssr.mjs', jsx: 'automatic', nodePaths: ['/opt/npm-tools/node_modules', GLOBAL], alias: { react: '/opt/npm-tools/node_modules/react', 'react-dom': '/opt/npm-tools/node_modules/react-dom' }, banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" }, logLevel: 'warning', define: { 'process.env.NODE_ENV': '"production"' } });
globalThis.MQ_BASE = BASE;
const m = await import('/tmp/mq2-ssr.mjs?' + V);
const SITE = 'https://maqaar.com';
const tpl = fs.readFileSync('index.html', 'utf8').replaceAll('__BASE__', BASE).replaceAll('__V__', V);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const pages = [['home'], ['doctors'], ['clinics'], ['specialties'], ['online'], ['hair-transplant'], ['prices'], ['reviews'], ['about'], ['compare'], ['login'], ['signup'], ['admin'], ['privacy'], ['terms'], ['account'], ['products'], ['product'], ['company'], ['conditions'], ['condition']];
m.SPECIALTIES.forEach(s => pages.push(['specialty', s.id]));
m.COUNTRIES.forEach(c => c.cities.forEach(ci => pages.push(['city', ci.id])));
m.allDoctors().forEach(d => pages.push(['doctor', d.id]));
m.allClinics().forEach(c => pages.push(['clinic', c.id]));
const sitemap = [];
let n = 0;
for (const L of m.LANGS) for (const [p, id] of pages) {
  const rel = (p === 'home' ? '' : p + '/') + (id ? id + '/' : '');
  const url = BASE + L.code + '/' + rel;
  const { html, seo } = m.render(url);
  // City pages with no listed doctors are kept for users but not indexed (no empty pages in search).
  const empty = p === 'city' && m.countDoctors({ city: id }) === 0;
  const PREVIEW = process.argv.includes('--preview');
  const noindex = PREVIEW || seo.noindex || empty;
  const alt = m.LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${BASE}${l.code}/${rel}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}${BASE}en/${rel}">`;
  const head = `<title>${esc(seo.title)}</title><meta name="description" content="${esc(seo.desc)}"><meta name="robots" content="${noindex ? 'noindex' : 'index,follow'}"><link rel="canonical" href="${SITE}${url}">${alt}<meta property="og:title" content="${esc(seo.title)}"><meta property="og:description" content="${esc(seo.desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="${L.code}">` + (seo.jsonld ? `<script type="application/ld+json">${JSON.stringify(seo.jsonld).replace(/</g, '\\u003c')}</script>` : '');
  const doc = tpl.replace('<html lang="en" dir="ltr">', `<html lang="${L.code}" dir="${L.dir}">`).replace('<!--HEAD-->', head).replace('<!--APP-->', html);
  const f = path.join(out, L.code, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, doc); n++;
  if (!noindex) sitemap.push(SITE + url);
}
// Bare base: empty shell, the client picks the language.
fs.writeFileSync(path.join(out, 'index.html'), tpl.replace('<!--HEAD-->', `<title>Maqaar.com</title><meta name="robots" content="noindex">` + m.LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${SITE}${BASE}${l.code}/">`).join('')).replace('<!--APP-->', ''));
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('pages', n, 'indexed', sitemap.length);
