// Maqaar 2.0 build: esbuild (React + TypeScript) + Tailwind v4 (JS API, no CLI needed)
import * as esbuild from '/opt/npm-tools/node_modules/esbuild/lib/main.js';
import { compile } from '/opt/npm-tools/node_modules/tailwindcss/dist/lib.mjs';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const GLOBAL = execSync('npm root -g').toString().trim();
const TW = '/opt/npm-tools/node_modules/tailwindcss';
const out = process.argv[2] || 'dist';
const prod = process.argv.includes('--prod');
fs.mkdirSync(out, { recursive: true });

// 1) JS bundle
await esbuild.build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  minify: prod,
  sourcemap: false,
  outfile: path.join(out, 'mq2.js'),
  jsx: 'automatic',
  nodePaths: ['/opt/npm-tools/node_modules', GLOBAL], alias: { react: '/opt/npm-tools/node_modules/react', 'react-dom': '/opt/npm-tools/node_modules/react-dom' },
  define: { 'process.env.NODE_ENV': JSON.stringify(prod ? 'production' : 'development') },
  logLevel: 'warning',
});

// 2) Tailwind: collect class candidates from the sources
const files = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (/\.(tsx?|html)$/.test(e.name)) files.push(p);
});
walk('src'); files.push('index.html');
const cand = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/[A-Za-z0-9_:\-\[\]\/\.%#!@&>*()=,'+]+/g)) {
    const t = m[0].replace(/^['"`]+|['"`,]+$/g, '');
    if (t.length > 1 && t.length < 80) cand.add(t);
  }
  // second pass: plain class names that end right before ) } ; etc.
  for (const m of s.matchAll(/[^\s"'`{}();,<>]+/g)) if (m[0].length > 1 && m[0].length < 80) cand.add(m[0]);
}
const css = fs.readFileSync('src/styles.css', 'utf8');
const c = await compile(css, {
  base: process.cwd(),
  loadStylesheet: async (id, base) => {
    const f = id === 'tailwindcss' ? TW + '/index.css' : path.resolve(base, id);
    return { content: fs.readFileSync(f, 'utf8'), base: path.dirname(f), path: f };
  },
});
let built = c.build([...cand]);
if (prod) built = built.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n');
fs.writeFileSync(path.join(out, 'mq2.css'), built);
console.log('built', out, (fs.statSync(path.join(out, 'mq2.js')).size / 1024).toFixed(0) + 'KB js', (built.length / 1024).toFixed(0) + 'KB css');
