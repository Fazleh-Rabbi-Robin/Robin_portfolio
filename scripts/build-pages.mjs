// astro build er por: Framer-copy page gulo e admin er change boshiye dist/ e likhe.
import fs from 'node:fs';
import path from 'node:path';
import { render, FEATURED } from './lib/pages.mjs';
import { loadDynamic, caseStudyOverrides, CASE_PROTO } from './lib/dynamic.mjs';
const dyn = loadDynamic();
if (!fs.existsSync('mirror')) { console.log('no mirror/, skip'); process.exit(0); }
const ov = fs.existsSync('data/overrides.json') ? JSON.parse(fs.readFileSync('data/overrides.json', 'utf8')) : { pages: {} };
const pages = fs.readFileSync('mirror/_pages.txt', 'utf8').split('\n').filter(Boolean);
const cp = (s, d) => { for (const e of fs.readdirSync(s, { withFileTypes: true })) { const a = path.join(s, e.name), b = path.join(d, e.name);
  if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); cp(a, b); } else fs.copyFileSync(a, b); } };
cp('mirror/_fr', 'dist/_fr');
fs.copyFileSync('scripts/site.js', 'dist/site.js');
for (const p of pages) {
  if (FEATURED && p.startsWith('/projects/') && !FEATURED.has(p.slice(10))) continue;
  const name = p === '/' ? 'index' : p.slice(1);
  const key = name.replace(/\//g, '--');
  fs.mkdirSync(path.dirname(`dist/${name}.html`), { recursive: true });
  fs.writeFileSync(`dist/${name}.html`, render(`mirror/${name}.html`, ov.pages[key] || {}, '/site.js', dyn));
}
console.log('pages built:', pages.join(' '));

// Admin theke aasha notun case study page
fs.mkdirSync('dist/projects', { recursive: true });
for (const d of dyn.caseStudies || []) {
  if (!d.slug) continue;
  fs.writeFileSync(`dist/projects/${d.slug}.html`, render(CASE_PROTO, caseStudyOverrides(d), '/site.js', dyn));
  console.log('case study built:', d.slug);
}
console.log('templates from admin:', Array.isArray(dyn.templates) ? dyn.templates.length : 'not loaded (mirror as is)');
