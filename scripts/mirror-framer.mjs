// Framer er published site theke page gulo hubohu copy kore mirror/ e rakhe.
// Run: GitHub Actions -> "Mirror Framer pages". Source: env FRAMER_URL
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = (process.env.FRAMER_URL || 'https://snow-ice-531919.framer.app').replace(/\/$/, '');
const OUT = 'mirror';
const SKIP = [/^\/404$/];
const ALLOW = (p) => ['/', '/about', '/projects', '/templates', '/services', '/contact'].includes(p) || p.startsWith('/projects/');
const KEEP_HOSTS = ['framerusercontent.com', 'fonts.gstatic.com', 'fonts.googleapis.com'];
const bare = new Set();
const assets = new Map(); // url -> {local, type}

const localFor = (u) => {
  const x = new URL(u);
  const p = (x.pathname.endsWith('/') ? x.pathname + 'index' : x.pathname).replace(/^\//, '');
  return `_fr/${x.host}/${p}`;
};
const rewriteText = (s) => {
  for (const h of KEEP_HOSTS) s = s.split(`https://${h}`).join(`/_fr/${h}`);
  return s;
};

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const urlMap = new Map(); // pathname -> html

async function grab(pathname) {
  const page = await ctx.newPage();
  let docHtml = null;
  page.on('response', async (r) => {
    try {
      const u = r.url();
      const host = new URL(u).host;
      if (u === BASE + pathname || u === BASE + pathname + '/') {
        if ((r.headers()['content-type'] || '').includes('text/html')) docHtml = await r.text();
        return;
      }
      if (!KEEP_HOSTS.some((h) => host.endsWith(h)) || !r.ok()) return;
      if (assets.has(u)) return;
      if (new URL(u).search && /\/images\//.test(u)) { bare.add(u); }
      const body = await r.body();
      const local = localFor(u);
      assets.set(u, { local, ct: r.headers()['content-type'] || '' });
      fs.mkdirSync(path.dirname(path.join(OUT, local)), { recursive: true });
      fs.writeFileSync(path.join(OUT, local), body);
    } catch {}
  });
  await page.goto(BASE + pathname, { waitUntil: 'load', timeout: 90000 });
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  // scroll for lazy assets / appear effects
  for (let y = 0; y < 12000; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(150); }
  await page.waitForTimeout(1500);
  const links = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
  // phone viewport assets too
  await page.setViewportSize({ width: 390, height: 800 }); await page.waitForTimeout(1200);
  await page.setViewportSize({ width: 900, height: 800 }); await page.waitForTimeout(1200);
  await page.close();
  return { html: docHtml, links };
}

const seedSlugs = (() => { try { const d = JSON.parse(fs.readFileSync('data/projects.json', 'utf8')); return (Array.isArray(d) ? d : d.projects).map((x) => '/projects/' + x.slug); } catch { return []; } })();
const queue = ['/', ...seedSlugs]; const seen = new Set();
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p)) continue; seen.add(p);
  if (SKIP.some((re) => re.test(p)) || !ALLOW(p)) continue;
  console.log('page', p);
  let res = { html: null, links: [] };
  for (let t = 0; t < 3 && !res.html; t++) { try { res = await grab(p); } catch (e) { console.log('  retry', p, e.message.split('\n')[0]); } }
  const { html, links } = res;
  if (!html) { console.log('  no html for', p); continue; }
  urlMap.set(p, html);
  for (const l of links) {
    if (!l || l.startsWith('mailto:') || l.startsWith('tel:') || l.startsWith('#')) continue;
    let u; try { u = new URL(l, BASE + (p === '/' ? '/' : p + '/')); } catch { continue; }
    if (u.origin !== BASE) continue;
    let q = u.pathname;
    if (p !== '/' && l.startsWith('./')) q = new URL(l, BASE + '/').pathname; // framer links are root-relative
    if (/\.(png|jpe?g|svg|pdf|zip|webp|ico)$/i.test(q)) continue;
    q = q.replace(/\/$/, '') || '/';
    if (!seen.has(q)) queue.push(q);
  }
}
// query wale image er full-size (bare) version download
for (const u of bare) {
  try {
    const x = new URL(u); const b = x.origin + x.pathname;
    const r = await ctx.request.get(b);
    if (!r.ok()) continue;
    const local = localFor(b);
    fs.mkdirSync(path.dirname(path.join(OUT, local)), { recursive: true });
    fs.writeFileSync(path.join(OUT, local), await r.body());
    assets.set(b, { local, ct: r.headers()['content-type'] || '' });
  } catch {}
}
await browser.close();

// text assets rewrite (js/css/json)
for (const { local, ct } of assets.values()) {
  if (/javascript|css|json|text\//.test(ct) || /\.(m?js|css|json)$/.test(local)) {
    const f = path.join(OUT, local);
    fs.writeFileSync(f, rewriteText(fs.readFileSync(f, 'utf8')));
  }
}
for (const [p, html] of urlMap) {
  const file = p === '/' ? 'index.html' : p.replace(/^\//, '') + '.html';
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  fs.writeFileSync(path.join(OUT, file), rewriteText(html));
}
fs.writeFileSync(path.join(OUT, '_pages.txt'), [...urlMap.keys()].join('\n'));
console.log('pages:', [...urlMap.keys()].join(', '), '| assets:', assets.size);
