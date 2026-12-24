// Resolves build tools: the project's own node_modules (CI: npm ci) or the preinstalled ones (local sandbox).
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const local = path.resolve('node_modules');
const hasLocal = fs.existsSync(path.join(local, 'esbuild')) && fs.existsSync(path.join(local, 'react'));
const OPT = '/opt/npm-tools/node_modules';
const GLOBAL = hasLocal ? '' : execSync('npm root -g').toString().trim();
export const NM = hasLocal ? local : OPT;
export const nodePaths = hasLocal ? [local] : [OPT, GLOBAL];
export const alias = { react: path.join(NM, 'react'), 'react-dom': path.join(NM, 'react-dom') };
export const esbuild = await import(path.join(NM, 'esbuild/lib/main.js')).then(x => x.default || x);
export const TW = path.join(NM, 'tailwindcss');
export const twCompile = (await import(path.join(TW, 'dist/lib.mjs'))).compile;
