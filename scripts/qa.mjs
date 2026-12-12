// QA: Framer (published) vs amader static copy. Pixel diff + broken link/image check.
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const FR = 'https://snow-ice-531919.framer.app';
const ROOT = 'dist';
const pages = fs.readFileSync('mirror/_pages.txt', 'utf8').split('\n').filter(Boolean);
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const OUT = 'qa'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });

const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end('nf'); }
  r.setHeader('content-type', mime[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f));
}).listen(8123);
const LOCAL = 'http://localhost:8123';

const browser = await chromium.launch();
async function shot(base, p, w, h, tag) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'no-preference' });
  const pg = await ctx.newPage();
  const bad = [];
  pg.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) bad.push(r.status() + ' ' + r.url()); });
  pg.on('pageerror', (e) => bad.push('JS error: ' + e.message));
  await pg.goto(base + (p === '/' ? '/' : p), { waitUntil: 'networkidle', timeout: 60000 });
  const H = await pg.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H + 800; y += 500) { await pg.evaluate((y) => window.scrollTo(0, y), y); await pg.waitForTimeout(120); }
  await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(1500);
  // live clock + ticker ko freeze/mask: animation pause
  await pg.addStyleTag({ content: '*{animation-play-state:paused !important;caret-color:transparent !important}' });
  if (base === LOCAL) {
    const hrefs = await pg.$$eval('a[href]', (as) => [...new Set(as.map((a) => a.href))]);
    for (const h of hrefs) {
      if (!h.startsWith(LOCAL)) continue;
      const rr = await pg.request.get(h.split('#')[0]).catch(() => null);
      if (!rr || rr.status() >= 400) bad.push('BROKEN LINK ' + h);
    }
  }
  const buf = await pg.screenshot({ fullPage: true });
  await ctx.close();
  return { png: PNG.sync.read(buf), bad };
}

const report = [];
for (const p of pages) {
  if (only && !only.includes(p)) continue;
  for (const [vw, vh, label] of [[1440, 900, 'desktop'], [390, 800, 'mobile']]) {
    const name = (p === '/' ? 'index' : p.slice(1).replace(/\//g, '--')) + '-' + label;
    try {
      const a = await shot(FR, p, vw, vh); const b = await shot(LOCAL, p, vw, vh);
      const w = Math.min(a.png.width, b.png.width), h = Math.min(a.png.height, b.png.height);
      const crop = (img) => { const o = new PNG({ width: w, height: h }); PNG.bitblt(img, o, 0, 0, w, h, 0, 0); return o; };
      const A = crop(a.png), B = crop(b.png), D = new PNG({ width: w, height: h });
      const n = pixelmatch(A.data, B.data, D.data, w, h, { threshold: 0.1 });
      const pct = +(100 * n / (w * h)).toFixed(2);
      const heightDiff = b.png.height - a.png.height;
      const row = { page: p, view: label, diffPct: pct, framerH: a.png.height, copyH: b.png.height, heightDiff, copyBad: [...new Set(b.bad)].slice(0, 8) };
      report.push(row); console.log(JSON.stringify(row));
      if (pct > 0.5 || Math.abs(heightDiff) > 4) {
        fs.writeFileSync(`${OUT}/${name}-diff.png`, PNG.sync.write(D));
        fs.writeFileSync(`${OUT}/${name}-framer.png`, PNG.sync.write(A));
        fs.writeFileSync(`${OUT}/${name}-copy.png`, PNG.sync.write(B));
      }
    } catch (e) { report.push({ page: p, view: label, error: String(e).slice(0, 200) }); console.log('ERR', p, label, e.message); }
  }
}
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
srv.close(); await browser.close();
