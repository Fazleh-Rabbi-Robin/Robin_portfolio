import fs from 'node:fs';
import crypto from 'node:crypto';
import { parse, NodeType } from 'node-html-parser';
import { addProjectCards, buildTemplateCards } from './dynamic.mjs';

const PROJECTS = new Set(fs.existsSync('mirror/projects') ? fs.readdirSync('mirror/projects').map((f) => f.replace(/\.html$/, '')) : []);
export const FEATURED = fs.existsSync('data/featured.json') ? new Set(JSON.parse(fs.readFileSync('data/featured.json', 'utf8'))) : null;
export const sid = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const imgKey = (src) => (src.match(/images\/([A-Za-z0-9]+)\.[a-z]+/) || [])[1];

// Framer er letter-by-letter animated text ke ekta text e merge kore (jate admin e ekta field hoy).
function collapseSplit(root) {
  const letters = root.querySelectorAll('span[style*="display:inline-block"][style*="opacity:0.001"]');
  const groups = new Set();
  for (const l of letters) {
    if (l.text.length !== 1 && l.text.trim().length !== 1) continue;
    const word = l.parentNode; const grp = word?.parentNode;
    if (word?.getAttribute?.('style')?.includes('white-space:nowrap') && grp) groups.add(grp);
  }
  for (const g of groups) {
    if (g.querySelector('br')) continue;
    const text = g.text.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    g.set_content(esc(text));
    // fade-in on nearest block ancestor
    let p = g.parentNode; while (p && p.rawTagName === 'span') p = p.parentNode;
    if (p && p.getAttribute) { const st = p.getAttribute('style') || ''; if (!/opacity/.test(st)) p.setAttribute('style', st + ';opacity:0.001'); }
  }
}

export function loadPage(file) {
  const root = parse(fs.readFileSync(file, 'utf8'), { comment: false, blockTextElements: { script: true, style: true, noscript: true, pre: true } });
  root.querySelectorAll('script').forEach((n) => n.remove());
  root.querySelectorAll('link[rel="modulepreload"]').forEach((n) => n.remove());
  collapseSplit(root);
  return root;
}

const sectionOf = (node) => {
  const names = [];
  for (let p = node.parentNode; p && names.length < 2; p = p.parentNode) {
    const n = p.getAttribute?.('data-framer-name');
    if (n && !/^(Column|Frame|Row|Container|Wrapper|Text|Heading|Content|Inner)/i.test(n)) names.push(n);
  }
  return names.reverse().join(' › ');
};

function eachText(root, fn) {
  const walk = (n) => {
    for (const c of n.childNodes) {
      if (c.nodeType === NodeType.TEXT_NODE) {
        const tag = n.rawTagName;
        if (tag === 'style' || tag === 'script' || tag === 'noscript' || tag === 'title') continue;
        const t = c.text.replace(/\s+/g, ' ').trim();
        if (t) fn(c, t, n);
      } else if (c.nodeType === NodeType.ELEMENT_NODE) walk(c);
    }
  };
  walk(root.querySelector('body') || root);
}

export function extract(file) {
  const root = loadPage(file);
  const texts = new Map(), images = new Map(), links = new Map();
  eachText(root, (node, t, parent) => {
    if (!texts.has(t)) texts.set(t, { id: sid(t), original: t, section: sectionOf(parent) });
  });
  root.querySelectorAll('img').forEach((im) => {
    const src = im.getAttribute('src') || ''; const k = imgKey(src);
    if (k && !images.has(k)) images.set(k, { id: k, original: src.split('?')[0], alt: im.getAttribute('alt') || '', section: sectionOf(im) });
  });
  root.querySelectorAll('a[href]').forEach((a) => {
    const h = a.getAttribute('href');
    if (!h || h.startsWith('#') || h.startsWith('/_fr')) return;
    if (!links.has(h)) links.set(h, { id: sid('href:' + h), original: h, label: a.text.replace(/\s+/g, ' ').trim().slice(0, 40), section: sectionOf(a) });
  });
  const title = root.querySelector('title')?.text || '';
  const desc = root.querySelector('meta[name="description"]')?.getAttribute('content') || '';
  return { title, description: desc, texts: [...texts.values()], images: [...images.values()], links: [...links.values()] };
}

// ov = { texts:{id:value}, images:{key:url}, links:{id:url}, title, description }
const SITE_URL = 'https://robin-portfolio.fazlehrabbirobin.workers.dev';
const WEBP = fs.existsSync('mirror/_fr/framerusercontent.com/images') ? new Set(fs.readdirSync('mirror/_fr/framerusercontent.com/images').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5))) : new Set();
const SW_SLUGS = ['praxix-academy-mobile-app-design', 'ezipizy-digital-product-selling-website-ui-ux-design', 'tottho-samoyeki-mobile-app'];
function selectedWorksHtml() {
  if (!fs.existsSync('data/projects.json')) return '';
  const raw = JSON.parse(fs.readFileSync('data/projects.json', 'utf8')); const list = Array.isArray(raw) ? raw : raw.projects;
  const by = Object.fromEntries(list.map((x) => [x.slug, x]));
  const cards = SW_SLUGS.map((sl, i) => by[sl]).filter(Boolean).map((x, i) => `<a class="sw-card" href="/projects/${x.slug}" style="opacity:0;transform:translateY(40px)"><span class="sw-num">(00${i + 1})</span><span class="sw-img"><img src="/_fr/framerusercontent.com/images/${x.img.cover}" alt="${esc(x.title)}" loading="lazy" decoding="async"></span><span class="sw-title">${esc(x.title)}</span><span class="sw-tag">${esc((x.service || '').split(',')[0])}</span></a>`).join('');
  return `<style>
.sw{width:100%;max-width:1296px;margin:0 auto;box-sizing:border-box;border-left:1px solid rgba(24,20,34,.13);border-right:1px solid rgba(24,20,34,.13);padding:96px 24px 72px;font-family:"Inter Display","Inter",sans-serif;color:rgb(24,20,34)}
.sw-top{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-bottom:48px}
.sw-label{display:block;font-size:14px;color:rgb(109,40,217);margin-bottom:12px}
.sw h2{margin:0;font-weight:700;font-size:clamp(48px,8vw,104px);line-height:1;letter-spacing:-.06em}
.sw h2 em{font-style:normal;color:rgb(109,40,217)}
.sw-all{font-size:15px;color:rgb(24,20,34);text-decoration:none;border-bottom:1px solid rgb(24,20,34);padding-bottom:2px}
.sw-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}
.sw-card{display:flex;flex-direction:column;gap:12px;text-decoration:none;color:inherit}
.sw-num{font-size:14px;color:rgb(109,40,217)}
.sw-img{display:block;aspect-ratio:4/3;overflow:hidden;background:rgb(24,20,34)}
.sw-img img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s ease}
.sw-card:hover .sw-img img{transform:scale(1.04)}
.sw-title{font-size:22px;line-height:1.25;letter-spacing:-.02em}
.sw-tag{font-size:14px;color:rgb(24,20,34);opacity:.6}
@media(max-width:809px){.sw{padding:64px 20px 48px}.sw-grid{grid-template-columns:1fr}}
@media(min-width:810px) and (max-width:1199px){.sw-grid{grid-template-columns:repeat(2,1fr)}.sw-grid .sw-card:nth-child(3){grid-column:span 2}}
</style><section class="sw" data-sw="1"><div class="sw-top"><div><span class="sw-label">+ (Featured projects)</span><h2>Selected <em>/Works</em></h2></div><a class="sw-all" href="/projects">View all work</a></div><div class="sw-grid">${cards}</div></section>`;
}

export function render(file, ov = {}, siteJs = '/site.js', dyn = null) {
  const root = loadPage(file);
  // About page: 2nd section hishebe "Selected Works"
  if (/mirror\/about\.html$/.test(file)) {
    const story = root.querySelectorAll('[data-framer-name="Column"]').find((c) => /My story/.test(c.text));
    if (story) story.insertAdjacentHTML('beforebegin', selectedWorksHtml());
  }
  const T = ov.texts || {}, I = ov.images || {}, L = ov.links || {};
  eachText(root, (node, t) => {
    const v = T[sid(t)];
    if (v != null && v !== t) {
      const lead = node.rawText.match(/^\s*/)[0], trail = node.rawText.match(/\s*$/)[0];
      node.rawText = lead + esc(v) + trail;
    }
  });
  root.querySelectorAll('img,source').forEach((im) => {
    for (const attr of ['src', 'srcset']) {
      const val = im.getAttribute(attr); if (!val) continue;
      const k = imgKey(val); const nu = k && I[k];
      if (nu) im.setAttribute(attr, attr === 'src' ? nu : nu);
    }
  });
  root.querySelectorAll('a[href]').forEach((a) => {
    const h = a.getAttribute('href'); const rep = L[sid('href:' + h)];
    if (rep && rep !== h) a.setAttribute('href', rep);
  });
  // relative links (./x) project page e (/projects/slug) bhul jaygay jay -> root-relative kore dei
  root.querySelectorAll('a[href]').forEach((a) => {
    let h = a.getAttribute('href');
    if (/^https:\/\/snow-ice-531919\.framer\.app/.test(h)) h = h.replace(/^https:\/\/snow-ice-531919\.framer\.app/, '') || '/';
    if (h.startsWith('./')) h = '/' + h.slice(2);
    { const m = h.match(/^\/([a-z0-9-]+)$/); if (m && PROJECTS.has(m[1])) h = '/projects/' + m[1]; }
    if (/^\/(projects\/)?:/.test(h)) h = '#';
    if (/^\/404(#.*)?$/.test(h)) h = '#top';
    a.setAttribute('href', h);
  });
  // Framer er client-side icon (card arrow) SSR e khali thake -> arrow boshai
  const ARROW = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="100%" height="100%" fill="#fff" style="display:block;padding:0"><path d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z"/></svg>';
  root.querySelectorAll('a[data-framer-name="Primary"] [data-framer-name="Icon"]').forEach((ic) => {
    const first = ic.querySelector('div[class$="-container"] > div');
    if (first && !first.innerHTML.trim()) first.set_content(ARROW);
  });
  // admin theke aasha notun case study / template
  const dynSlugs = new Set((dyn?.caseStudies || []).map((d) => d.slug));
  if (dyn && /mirror\/projects\.html$/.test(file)) addProjectCards(root, dyn.caseStudies || []);
  if (dyn && /mirror\/templates\.html$/.test(file)) buildTemplateCards(root, dyn.templates);
  // filter tab er jonno: prottek card e category (admin/projects.json er service theke)
  if (/mirror\/projects\.html$/.test(file) && fs.existsSync('data/projects.json')) {
    const raw = JSON.parse(fs.readFileSync('data/projects.json', 'utf8')); const list = Array.isArray(raw) ? raw : raw.projects;
    const cat = Object.fromEntries(list.map((x) => ['/projects/' + x.slug, (x.service || '')]));
    root.querySelectorAll('a[data-framer-name="Primary"]').forEach((a) => {
      const h = (a.getAttribute('href') || '').replace(/^\./, ''); const c = cat[h] ?? cat['/' + h.replace(/^\//, '')];
      if (c && !a.getAttribute('data-cat')) a.setAttribute('data-cat', c);
    });
  }
  // featured chhara project er card gulo shoriye dei
  if (FEATURED) {
    const hrefs = (n) => new Set(n.querySelectorAll('a[href]').map((a) => a.getAttribute('href')).filter((h) => /^\/projects\/[^/]+$/.test(h)));
    for (const a of root.querySelectorAll('a[href]')) {
      const m = (a.getAttribute('href') || '').match(/^\/projects\/([^/#?]+)$/);
      if (!m || FEATURED.has(m[1]) || dynSlugs.has(m[1]) || !a.parentNode) continue;
      let node = a;
      while (node.parentNode && node.parentNode.rawTagName !== 'body' && hrefs(node.parentNode).size === 1) node = node.parentNode;
      node.remove();
    }
  }
  // footer er boro ROBIN® -> shudhu ROBIN (® nai)
  root.querySelectorAll('span').forEach((sp) => {
    if (sp.text.trim() === 'ROBIN®' && /--framer-font-size:(330|200|92)px/.test(sp.getAttribute('style') || '')) { sp.setAttribute('data-wordmark', '1'); sp.set_content('ROBIN'); }
  });
  // Home: "Industries Worked" ke Process theke alada design (list row) -- 3-card grid er bodole
  if (/mirror\/index\.html$/.test(file)) {
    const col = root.querySelectorAll('[data-framer-name="Column"]').find((c) => /Industries I work in/.test(c.text));
    if (col) {
      const steps = col.childNodes.filter((k) => k.nodeType === 1 && k.getAttribute('data-framer-name') === 'Steps');
      const items = [];
      steps.forEach((st) => st.childNodes.filter((k) => k.nodeType === 1).forEach((it) => {
        const lab = it.querySelector('[data-framer-name="Label"]'); const body = it.querySelector('[data-framer-name="Body"]');
        if (!lab || !body) return;
        const ld = lab.childNodes.filter((k) => k.nodeType === 1).map((k) => k.text.replace(/\s+/g, ' ').trim());
        const bd = body.childNodes.filter((k) => k.nodeType === 1 && !/ssr-variant/.test(k.getAttribute('class') || '')).map((k) => k.text.replace(/\s+/g, ' ').trim());
        const img = body.querySelector('img');
        items.push({ num: ld[0] || '', name: ld[1] || '', title: bd[0] || '', desc: bd[1] || '', meta: bd[2] || '', src: img ? img.getAttribute('src') : '' });
      }));
      if (items.length >= 3) {
        const ARR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
        const rows = items.map((x) => `<div class="ind-row" style="opacity:0;transform:translateY(30px)"><span class="ind-imgw">${x.src ? `<img src="${x.src.replace(/&amp;/g, '&')}" alt="${esc(x.name)}" loading="lazy" decoding="async">` : ''}</span><span class="ind-arrow">${ARR}</span><span class="ind-main"><b class="ind-name">${esc(x.name)}</b><span class="ind-ttl">${esc(x.title)}</span><i class="ind-desc">${esc(x.desc)}</i><em class="ind-meta">${esc(x.meta)}</em></span><span class="ind-num">${esc(x.num)}</span></div>`).join('');
        const html = `<style>
.ind-list{width:100%;box-sizing:border-box;font-family:"Inter",sans-serif;color:rgb(24,20,34)}
.ind-row{position:relative;display:grid;grid-template-columns:31% 1fr 90px;align-items:center;min-height:230px;padding:40px 30px;border-top:1px solid rgba(24,20,34,.13);box-sizing:border-box;transition:background .8s ease,color .8s ease!important;cursor:default;background-size:100% 100%}
.ind-row:hover{background:linear-gradient(180deg,#120d22 0%,#1d1040 55%,#6d28d9 150%);color:#fff;z-index:2}
.ind-imgw{position:absolute;left:30px;top:50%;width:250px;height:250px;margin-top:-125px;overflow:hidden;opacity:0;transform:translateY(20px) scale(.96);transition:opacity .8s ease,transform .8s ease;pointer-events:none;background:rgba(24,20,34,.1)}
.ind-imgw img{width:100%;height:100%;object-fit:cover;display:block}
.ind-row:hover .ind-imgw{opacity:1;transform:none}
.ind-arrow{position:absolute;left:calc(31% + 0px);top:50%;margin-top:-30px;width:60px;height:60px;background:#6d28d9;display:flex;align-items:center;justify-content:center;opacity:0;transform:translateX(-20px);transition:opacity .8s ease,transform .8s ease}
.ind-row:hover .ind-arrow{opacity:1;transform:none}
.ind-main{grid-column:2;display:flex;flex-direction:column;gap:12px;max-width:620px;transition:transform .8s ease}
.ind-row:hover .ind-main{transform:translateX(84px)}
.ind-name{font-family:"Inter Display","Inter",sans-serif;font-weight:400;font-size:clamp(28px,3.2vw,46px);letter-spacing:-.03em;line-height:1.1;color:rgba(24,20,34,.45);transition:color .5s}
.ind-row:hover .ind-name{color:#fff}
.ind-ttl{font-size:15px;font-weight:500}
.ind-desc{font-style:normal;font-size:15px;line-height:1.55;opacity:.8}
.ind-meta{font-style:normal;font-size:13px;font-weight:500;color:rgb(109,40,217);transition:color .5s}
.ind-row:hover .ind-meta{color:rgb(167,139,250)}
.ind-num{grid-column:3;justify-self:end;font-size:15px;color:rgba(24,20,34,.5);align-self:start;margin-top:6px;transition:color .5s}
.ind-row:hover .ind-num{color:#fff}
@media(max-width:1199px){.ind-row{grid-template-columns:1fr 70px;min-height:0;padding:28px 20px}.ind-imgw{position:relative;left:auto;top:auto;margin:0 0 14px;width:100%;max-width:340px;height:200px;opacity:1;transform:none;grid-column:1/-1}.ind-arrow{display:none}.ind-main{grid-column:1}.ind-num{grid-column:2}.ind-row:hover .ind-main{transform:none}.ind-name{color:rgb(24,20,34)}}
</style><div class="ind-list">${rows}</div>`;
        steps.slice(1).forEach((st) => st.remove());
        steps[0].insertAdjacentHTML('beforebegin', html); steps[0].remove();
      }
    }
  }
  // My Services list: reference (Rozen) er moto hover -- gradient row, left e image, arrow box, title shift
  {
    const rows = root.querySelectorAll('[data-framer-name^="Service "]').filter((r) => /^Service \d$/.test(r.getAttribute('data-framer-name')));
    if (rows.length) {
      const IMGS = ['rQBdDsxpvqs5vMLnHJN1wA79Hb0.png', 'VxvL52XQoNkzSyPOYk1Y9e3xj08.png', 'uK7yGeT1oxAPSLeF36GePbeQKHk.jpg', 'PorZt79pwTQ4fZG5oTi6FzCw.png'];
      const ARR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
      rows.forEach((r, i) => {
        r.setAttribute('class', (r.getAttribute('class') || '') + ' svc-row');
        r.insertAdjacentHTML('afterbegin', `<span class="svc-img"><img src="/_fr/framerusercontent.com/images/${IMGS[i % IMGS.length]}" alt="" loading="lazy" decoding="async"></span><span class="svc-arrow">${ARR}</span>`);
      });
      root.querySelector('head').insertAdjacentHTML('beforeend', `<style>
.svc-row{position:relative;transition:background .5s ease!important}
.svc-row:hover{background:linear-gradient(180deg,#120d22 0%,#1d1040 55%,#6d28d9 150%)!important;z-index:2}
.svc-img{position:absolute;left:30px;top:50%;width:240px;height:240px;margin-top:-120px;overflow:hidden;opacity:0;transform:translateY(20px) scale(.96);transition:opacity .5s ease,transform .5s ease;pointer-events:none;background:rgba(255,255,255,.06);z-index:3}
.svc-img img{width:100%;height:100%;object-fit:cover;display:block}
.svc-row:hover .svc-img{opacity:1;transform:none}
.svc-arrow{position:absolute;left:32%;top:50%;margin-top:-30px;width:60px;height:60px;background:#6d28d9;display:flex;align-items:center;justify-content:center;opacity:0;transform:translateX(-20px);transition:opacity .5s ease,transform .5s ease;pointer-events:none;z-index:3}
.svc-row:hover .svc-arrow{opacity:1;transform:none}
.svc-row [data-framer-name="Text"]{transition:transform .5s ease!important}
.svc-row:hover [data-framer-name="Text"]{transform:translateX(84px)}
.svc-row [data-framer-name="Text"] .framer-text,.svc-row [data-framer-name="Text"] p{transition:color .5s ease,opacity .5s ease!important}
.svc-row:hover [data-framer-name="Text"] .framer-text,.svc-row:hover [data-framer-name="Text"] p{color:#fff!important;opacity:1!important}
@media(max-width:1199px){.svc-img,.svc-arrow{display:none}.svc-row:hover [data-framer-name="Text"]{transform:none}}
</style>`);
    }
  }
  // Footer: Rozen reference er moto (3 column, newsletter, social icon, nav, bottom bar, boro ROBIN wordmark)
  {
    const ft = root.querySelector('[data-framer-name="Footer"]');
    if (ft) {
      const A = (h, t, ext) => `<a href="${h}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
      const arr = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
      const soc = (href, ic, name) => `<a class="rf-s" href="${href}" target="_blank" rel="noopener"><i>${ic}</i><u>${name}</u>${arr}</a>`;
      const html = `<footer class="rf" data-framer-name="Footer"><div class="rf-in"><div class="rf-grid">
<div class="rf-col rf-news"><h3>Let’s build something clean.</h3><p>Product design, brand identity and Framer websites for startups, edtech teams and agencies. Replies within 24 hours.</p><span class="rf-lbl">Email or WhatsApp</span>
<form data-framer-form data-framer-name="Footer form" method="post" class="rf-form"><input type="text" required name="Email or WhatsApp" placeholder="you@example.com or +880…"><button type="submit" data-nolabel aria-label="Send"><span>→</span></button></form>
<div class="rf-soc">${soc('https://www.behance.net/robinrabbi1', '<b>Bē</b>', 'Behance')}${soc('https://dribbble.com/robinrabbi1', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M5.5 7.5c4 1 9 .5 13-1.5M3.5 11c6 .5 11-1 16 3M8.5 20.5c1-5 4-9 8-12.5"/></svg>', 'Dribbble')}${soc('https://www.linkedin.com/in/robinrabbi1', '<b>in</b>', 'LinkedIn')}</div></div>
<div class="rf-col"><span class="rf-plus">+</span><h4>NAVIGATION</h4>${A('/', 'Home')}${A('/about', 'About')}${A('/projects', 'Work')}${A('/templates', 'Templates')}${A('/services', 'Services')}${A('/contact', 'Contact')}</div>
<div class="rf-col"><span class="rf-plus">+</span><h4>CONTACT</h4>${A('mailto:fazlehrabbirobin@gmail.com', 'Email me')}${A('https://wa.me/8801705553642', 'WhatsApp', 1)}<span class="rf-txt">Dhaka, Bangladesh</span></div>
</div>
<div class="rf-bar"><span>© Fazleh Rabbi Robin 2026. All rights reserved.</span><span class="rf-mid">Product &amp; Brand Identity Designer</span><a class="rf-top" href="#top"><i>↑</i>Back to Top</a></div></div>
<div class="rf-mark" aria-hidden="true"><span>ROBIN</span></div></footer>
<style>
.rf{position:relative;width:100%;background:#0f0b1c;color:#fff;font-family:"Inter",sans-serif;overflow:hidden}
.rf-in{max-width:1296px;margin:0 auto;border-left:1px solid rgba(255,255,255,.12);border-right:1px solid rgba(255,255,255,.12)}
.rf-grid{display:grid;grid-template-columns:1.7fr 1fr 1fr}
.rf-col{position:relative;padding:110px 30px 70px;border-left:1px solid rgba(255,255,255,.12)}
.rf-col:first-child{border-left:0}
.rf-news h3{margin:0 0 20px;font:600 40px/1.1 "Inter Display","Inter",sans-serif;letter-spacing:-.03em}
.rf-news p{margin:0 0 36px;font-size:16px;line-height:1.55;color:rgba(255,255,255,.8);max-width:520px}
.rf-lbl{display:block;font-size:14px;margin-bottom:6px}
.rf-form{display:flex;align-items:flex-end;max-width:560px;margin:0 0 40px;border-bottom:1px solid rgba(255,255,255,.4)}
.rf-form input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#fff;font:400 16px "Inter",sans-serif;padding:16px 0}
.rf-form input::placeholder{color:rgba(255,255,255,.45)}
.rf-form button{width:60px;height:60px;border:0;background:#6d28d9;color:#fff;font-size:22px;cursor:pointer;transition:background .35s ease,color .35s ease}
.rf-form button:hover{background:#fff;color:#6d28d9}
.rf-soc{display:flex;flex-wrap:wrap;gap:16px 24px}
.rf-s{display:inline-flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-size:16px}
.rf-s i{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border:1px solid rgba(255,255,255,.25);font-style:normal;transition:background .35s,border-color .35s}
.rf-s i b{font:700 18px "Inter Display","Inter",sans-serif;letter-spacing:-.03em}
.rf-s u{text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(255,255,255,.7)}
.rf-s:hover i{background:#6d28d9;border-color:#6d28d9}
.rf-plus{position:absolute;left:-13px;top:134px;font:300 34px/1 "Inter",sans-serif;color:#a78bfa;background:#0f0b1c;width:26px;text-align:center}
.rf-col h4{margin:0 0 22px;font:400 14px "Inter",sans-serif;color:rgba(255,255,255,.55);letter-spacing:.01em}
.rf-col>a,.rf-txt{display:block;color:#fff;text-decoration:none;font:300 28px/1.5 "Inter Display","Inter",sans-serif;letter-spacing:-.02em;opacity:.82;transition:opacity .3s ease,transform .3s ease}
.rf-col>a:hover{opacity:1;transform:translateX(6px)}
.rf-txt{opacity:.82}
.rf-bar{display:grid;grid-template-columns:1.7fr 1fr 1fr;align-items:center;border-top:1px solid rgba(255,255,255,.12);border-bottom:1px solid rgba(255,255,255,.12);font-size:14px}
.rf-bar>*{padding:30px}
.rf-mid{color:rgba(255,255,255,.7)}
.rf-top{display:inline-flex;align-items:center;gap:14px;color:#fff;text-decoration:none;font-size:18px}
.rf-top i{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1px solid rgba(255,255,255,.3);font-style:normal;transition:background .3s}
.rf-top:hover i{background:#6d28d9}
.rf-mark{position:relative;max-width:1296px;margin:0 auto;overflow:hidden;padding:0 0 0;background:linear-gradient(180deg,rgba(109,40,217,0) 0%,rgba(109,40,217,.35) 55%,rgba(124,58,237,.9) 100%)}
.rf-mark span{display:block;white-space:nowrap;font:700 300px/.8 "Inter Display","Inter",sans-serif;letter-spacing:-.06em;color:rgba(196,181,253,.62);-webkit-mask-image:linear-gradient(180deg,#000 30%,rgba(0,0,0,.35) 100%);mask-image:linear-gradient(180deg,#000 30%,rgba(0,0,0,.35) 100%)}
@media(max-width:809px){.rf-grid{grid-template-columns:1fr}.rf-col{padding:48px 20px 24px;border-left:0;border-top:1px solid rgba(255,255,255,.12)}.rf-col:first-child{border-top:0}.rf-plus{display:none}.rf-news h3{font-size:30px}.rf-col>a,.rf-txt{font-size:22px}.rf-bar{grid-template-columns:1fr}.rf-bar>*{padding:14px 20px}.rf-mid{display:none}}
@media(min-width:810px) and (max-width:1199px){.rf-grid{grid-template-columns:1fr 1fr}.rf-news{grid-column:1/-1;border-bottom:1px solid rgba(255,255,255,.12)}}
</style>`;
      ft.insertAdjacentHTML('beforebegin', html); ft.remove();
    }
  }
  // Contact form: Rozen er moto gradient frame + corner bracket + underline field
  root.querySelector('head').insertAdjacentHTML('beforeend', `<style>
[data-framer-name="Form wrap"]{background:linear-gradient(160deg,#c4b5fd 0%,#7c3aed 45%,#3b0f8c 100%)!important;padding:28px!important;border:0!important;box-sizing:border-box}
[data-framer-name="Form wrap"] form[data-framer-name="Contact form"]{position:relative;background:rgba(255,255,255,.78)!important;backdrop-filter:blur(10px);padding:36px 32px 32px!important;border:1px solid rgba(255,255,255,.6)}
[data-framer-name="Form wrap"] form[data-framer-name="Contact form"]::before,[data-framer-name="Form wrap"] form[data-framer-name="Contact form"]::after{content:"";position:absolute;top:10px;width:14px;height:14px;border-top:2px solid #6d28d9;pointer-events:none}
[data-framer-name="Form wrap"] form[data-framer-name="Contact form"]::before{left:10px;border-left:2px solid #6d28d9}
[data-framer-name="Form wrap"] form[data-framer-name="Contact form"]::after{right:10px;border-right:2px solid #6d28d9}
[data-framer-name="Form wrap"] .framer-form-input-wrapper{background:transparent!important;border:0!important;border-bottom:1px solid rgba(24,20,34,.28)!important;border-radius:0!important;box-shadow:none!important;transition:border-color .3s ease}
[data-framer-name="Form wrap"] .framer-form-input-wrapper::after{border:0!important;border-bottom:1px solid rgba(24,20,34,.3)!important;border-radius:0!important;transition:border-color .3s ease}
[data-framer-name="Form wrap"] .framer-form-input-wrapper:focus-within::after{border-bottom-color:#6d28d9!important}
[data-framer-name="Form wrap"] .sel-field{padding-left:0}
[data-framer-name="Form wrap"] .framer-form-input-wrapper,[data-framer-name="Form wrap"] .framer-form-input-wrapper *,[data-framer-name="Form wrap"] input.framer-form-input{background:transparent!important;box-shadow:none!important;outline:0!important}
[data-framer-name="Form wrap"] .framer-form-input-wrapper *,[data-framer-name="Form wrap"] input.framer-form-input,[data-framer-name="Form wrap"] select.sel-field{border:0!important;border-radius:0!important}
</style>`);
  // Services page: Selected works (Process section er age)
  if (/mirror\/services\.html$/.test(file)) {
    const how = root.querySelectorAll('[data-framer-name="Column"]').find((c) => /How I work/.test(c.text));
    if (how) how.insertAdjacentHTML('beforebegin', selectedWorksHtml());
  }
  // Footer: CONNECT -> SOCIAL, Instagram remove, link gulo shada (dekha jabe)
  root.querySelectorAll('span').forEach((sp) => { if (sp.text.trim() === 'CONNECT') sp.set_content('SOCIAL'); });
  root.querySelectorAll('a[href*="instagram.com"]').forEach((a) => {
    let n = a; while (n.parentNode && !(n.getAttribute && n.getAttribute('data-framer-component-type') === 'RichTextContainer')) n = n.parentNode;
    if (n.parentNode) n.remove(); else a.remove();
  });
  // Contact: WhatsApp number + Subject / Budget field
  const info = root.querySelector('[data-framer-name="Contact info"]');
  const emailBlk = info && info.querySelector('[data-framer-name="Email"]');
  if (emailBlk) {
    const wa = emailBlk.outerHTML.replace('data-framer-name="Email"', 'data-framer-name="WhatsApp"').replace(/>Email</, '>WhatsApp<')
      .replace(/<a class="framer-text" href="mailto:[^"]*"[^>]*>/, '<a class="framer-text" href="https://wa.me/8801705553642" target="_blank" rel="noopener">').replace(/>fazlehrabbirobin@gmail\.com</, '>+880 17055-53642<');
    emailBlk.insertAdjacentHTML('afterend', wa);
  }
  const nameRow = root.querySelector('[data-framer-name="Name row"]');
  if (nameRow) {
    const sel = (name, ph, opts) => `<select name="${name}" class="framer-form-input sel-field" required><option value="" disabled selected>${ph}</option>${opts.map((o) => `<option>${o}</option>`).join('')}</select>`;
    const row = nameRow.outerHTML.replace('data-framer-name="Name row"', 'data-framer-name="Subject row"')
      .replace(/<input type="text" name="Name"[^>]*>/, sel('Project Type', 'Select project type', ['Website', 'Mobile App', 'Dashboard', 'Landing Page', 'Logo / Branding', 'Other']))
      .replace(/<input type="email" name="Email"[^>]*>/, sel('Budget', 'Select budget', ['$100', '$500', '$1000', '$1500+']))
      .replace('>Name*<', '>Project Type*<').replace('>Email Address*<', '>Budget*<');
    nameRow.insertAdjacentHTML('afterend', row);
    const selOpt = (name, ph, opts) => `<select name="${name}" class="framer-form-input sel-field"><option value="" selected>${ph}</option>${opts.map((o) => `<option>${o}</option>`).join('')}</select>`;
    const row2 = nameRow.outerHTML.replace('data-framer-name="Name row"', 'data-framer-name="Timeline row"')
      .replace(/<input type="text" name="Name"[^>]*>/, selOpt('Timeline', 'Select timeline', ['Less than 2 weeks', '2–4 weeks', '1–2 months', 'Flexible']))
      .replace(/<input type="email" name="Email"[^>]*>/, '<input type="text" name="WhatsApp" placeholder="Optional" class="framer-form-input framer-form-input-empty" value>')
      .replace('>Name*<', '>Project Timeline<').replace('>Email Address*<', '>WhatsApp (optional)<');
    root.querySelector('[data-framer-name="Subject row"]').insertAdjacentHTML('afterend', row2);
    root.querySelectorAll('[data-framer-name="Submit"] span, [data-framer-name="Submit"] p').forEach((n) => { if (n.text.trim() === 'Get in touch') n.set_content("Let’s Start a Project"); });
  }
  root.querySelector('head').insertAdjacentHTML('beforeend', '<style>.sel-field{appearance:none;-webkit-appearance:none;width:100%;height:100%;border:0;background:transparent;font:400 16px/1.4 "Inter",sans-serif;color:rgb(24,20,34);padding:0;outline:none;cursor:pointer}.sel-field:invalid{color:rgba(24,20,34,.5)}.sel-field option{color:rgb(24,20,34)}[data-framer-name="Footer"] a,[data-framer-name="Footer"] a span{color:rgb(255,255,255)!important}[data-framer-name="Preview 1"]{height:auto!important;aspect-ratio:1/1!important}[data-framer-name="Preview 1"] img{object-fit:cover!important;object-position:center top!important}</style>');
  // (©23-26) -> (©22-26)
  root.querySelectorAll('span').forEach((sp) => { if (sp.text.includes('©23-26')) sp.set_content(sp.text.replace('©23-26', '©22-26')); });
  // hover preview te 4 ta image chhilo (slow) -> shudhu 1st ta rakhi
  root.querySelectorAll('[data-framer-name="Preview 2"],[data-framer-name="Preview 3"],[data-framer-name="Preview 4"]').forEach((n) => n.remove());
  root.querySelectorAll('link[href*="framer.com/edit"]').forEach((n) => n.remove());
  const tt = root.querySelector('title'); if (tt && ov.title) tt.set_content(esc(ov.title));
  if (ov.description) root.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]').forEach((m) => m.setAttribute('content', ov.description));
  // nav label chhoto
  const NAVMAP = { 'About me': 'About', 'My work': 'Work', 'Template': 'Templates', 'My services': 'Services', 'Contact me': 'Contact' };
  root.querySelectorAll('[data-framer-name="Navigation"] span, [data-framer-name="Navigation"] p, [data-framer-name="Links"] span').forEach((n) => { const t = n.text.trim(); if (n.childNodes.length === 1 && NAVMAP[t]) n.set_content(NAVMAP[t]); });
  // services copy
  const COPY = {
    'App, web and SaaS interfaces designed around real user journeys and clear, conversion-focused flows.': 'Web apps, mobile apps and SaaS platforms designed around real user needs, intuitive workflows and scalable design systems.',
    'Logos, color systems and visual language that make a young brand look established from day one.': 'Distinctive visual identities, logo systems and brand guidelines that help businesses build a recognizable presence.',
    'Pixel-accurate Framer builds with motion and responsive layouts, ready to publish.': 'Responsive, modern websites built in Framer with CMS integration, smooth interactions and clean layouts.',
    'Premium Framer templates and custom websites for agencies, startups and personal brands.': 'Custom websites and premium Framer templates designed for startups, agencies and personal brands.',
    'Front-end UI Development': 'Framer Development',
  };
  root.querySelectorAll('span,p').forEach((n) => { const t = n.text.trim(); if (COPY[t] && n.childNodes.length === 1 && n.childNodes[0].nodeType === 3) n.set_content(esc(COPY[t])); });
  // hero CTA
  if (/mirror\/index\.html$/.test(file)) {
    const seen = new Set();
    root.querySelectorAll('span,p').forEach((n) => {
      if (n.text.trim().startsWith('30+ clients and 50+ projects') && n.childNodes.length === 1) {
        let c = n; while (c.parentNode && !(c.getAttribute && c.getAttribute('data-framer-component-type') === 'RichTextContainer')) c = c.parentNode;
        if (seen.has(c)) return; seen.add(c);
        c.insertAdjacentHTML('afterend', '<div class="hero-cta"><a class="hc-p" href="/projects">View My Work</a><a class="hc-w" href="/contact">Let’s Talk</a></div>');
      }
    });
    root.querySelector('head').insertAdjacentHTML('beforeend', '<style>.hero-cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}.hero-cta a{display:inline-flex;align-items:center;height:50px;padding:0 24px;font:500 15px "Inter",sans-serif;text-decoration:none;letter-spacing:.01em}.hc-p{background:#6d28d9;color:#fff}.hc-w{background:#fff;color:#181422;box-shadow:inset 0 0 0 1px rgba(24,20,34,.3)}</style>');
  }
  // SEO: canonical, og, twitter
  {
    const rel = file.replace(/^mirror\//, '').replace(/\.html$/, ''); const path = rel === 'index' ? '/' : '/' + rel;
    const url = SITE_URL + path; const head = root.querySelector('head');
    root.querySelectorAll('link[rel="canonical"],meta[property="og:url"],meta[property="og:image"],meta[name="twitter:image"],meta[name="twitter:card"]').forEach((m) => m.remove());
    head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE_URL}/_fr/framerusercontent.com/assets/uFnva9A184swQAnwDE5gPPB9Lg.jpg"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE_URL}/_fr/framerusercontent.com/assets/uFnva9A184swQAnwDE5gPPB9Lg.jpg">`);
  }
  // a11y + performance: lazy images, alt, focus, reduced motion
  root.querySelectorAll('img').forEach((im, i) => {
    if (i >= 4 && !im.getAttribute('loading')) im.setAttribute('loading', 'lazy');
    im.setAttribute('decoding', 'async');
    if (!im.getAttribute('alt')) { const a = im.closest && im.closest('a[href^="/projects/"]'); im.setAttribute('alt', a ? a.text.replace(/\s+/g, ' ').trim().slice(0, 90) : ''); }
  });
  root.querySelector('head').insertAdjacentHTML('beforeend', '<style>a:focus-visible,button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #6d28d9!important;outline-offset:3px}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}</style>');
  root.querySelector('head').insertAdjacentHTML('beforeend', '<style>[data-framer-name="Hero image"],img[src*="zCw"]{filter:grayscale(1)!important}</style>');
  const body = root.querySelector('body');
  body.insertAdjacentHTML('beforeend', `<noscript><style>[style*="opacity:0"]{opacity:1!important;transform:none!important;filter:none!important}</style></noscript><script src="${siteJs}" defer></script>`);
  let out = '<!DOCTYPE html>' + root.toString();
  out = out.replace(/rgba?\(236, ?233, ?241/gi, (m) => (m.startsWith('rgba') ? 'rgba(255, 255, 255' : 'rgb(255, 255, 255')).replace(/#ece9f1/gi, '#ffffff');
  out = out.replace(/(\/_fr\/framerusercontent\.com\/images\/)([A-Za-z0-9]+)\.(png|jpe?g)/g, (m, d, n) => (WEBP.has(n) ? d + n + '.webp' : m));
  return out;
}
