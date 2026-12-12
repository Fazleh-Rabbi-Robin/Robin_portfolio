// Admin (Sanity) theke aasha Case Study / Template gulo Framer-er page e boshanor logic.
import fs from 'node:fs';
import { parse } from 'node-html-parser';
import { extract } from './pages.mjs';

export const loadDynamic = () => {
  try { return JSON.parse(fs.readFileSync('data/dynamic.json', 'utf8')); } catch { return { caseStudies: [], templates: null }; }
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PARSE = { blockTextElements: { script: true, style: true, noscript: true, pre: true } };
const img = (u, w = 2000) => (u ? `${u}?w=${w}&auto=format` : '');

// ---------- Case study page = prototype page + overrides ----------
export const CASE_PROTO = 'mirror/projects/organic-zen-logo.html';

export function caseStudyOverrides(doc) {
  const c = extract(CASE_PROTO);
  const T = c.texts, I = c.images;
  const sec = (s, f) => T.filter((t) => t.section === s && (!f || f(t)));
  const texts = {};
  const put = (t, v) => { if (t && v != null && v !== '') texts[t.id] = v; };
  const hero = sec('Hero', (t) => !/^←/.test(t.original));
  put(hero[0], doc.title); put(hero[1], doc.intro);
  put(sec('Hero › Category chip')[0], doc.category);
  put(sec('Bento › Challenge', (t) => t.original !== 'Challenge')[0], doc.challenge);
  put(sec('Bento › Solution', (t) => t.original !== 'Solution')[0], doc.solution);
  put(sec('Bento › Impact', (t) => t.original !== 'Impact')[0], doc.impact);
  const cf = sec('ChallengeFix', (t) => t.original.includes(' — '));
  (doc.problems || []).slice(0, 3).forEach((p, i) => {
    put(cf[i * 2], `${p.pTitle} — ${p.pText}`);
    put(cf[i * 2 + 1], `${p.fTitle} — ${p.fText}`);
  });
  const images = {};
  const im = (s) => I.filter((x) => x.section.startsWith(s));
  const setImg = (x, u) => { if (x && u) images[x.id] = img(u); };
  setImg(im('Cover')[0], doc.cover);
  const pi = im('ChallengeFix');
  (doc.problems || []).slice(0, 3).forEach((p, i) => setImg(pi[i], p.image));
  (doc.gallery || []).slice(0, 2).forEach((u, i) => setImg(im('Item ' + (i + 1))[0], u));
  return { title: doc.title, description: doc.intro || '', texts, images, links: {} };
}

// ---------- /projects grid e notun card ----------
export function addProjectCards(root, docs) {
  const grid = root.querySelector('section[data-framer-name="Projects section"] [data-framer-name="container"] > div:last-child');
  if (!grid || !docs.length) return;
  const kids = grid.childNodes.filter((k) => k.rawTagName);
  if (!kids.length) return;
  const proto = kids[0].toString();
  const frag = docs.map((d) => {
    const n = parse(proto, PARSE);
    n.querySelectorAll('a[data-framer-name="Primary"]').forEach((a) => { a.setAttribute('href', `/projects/${d.slug}`); a.setAttribute('data-cat', d.category || ''); });
    n.querySelectorAll('img').forEach((im) => {
      const u = img(d.cover, 1600);
      im.setAttribute('src', u); im.setAttribute('srcset', u); im.removeAttribute('sizes'); im.setAttribute('alt', d.title);
    });
    return n.toString();
  }).join('');
  kids[0].insertAdjacentHTML('beforebegin', frag);
}

// ---------- /templates: card list docs theke banano ----------
export function buildTemplateCards(root, docs) {
  if (!Array.isArray(docs)) return;
  const sec = root.querySelector('section[data-framer-name="Projects section"] [data-framer-name="container"]');
  if (!sec) return;
  const list = sec.childNodes.filter((k) => k.rawTagName).pop();
  const kids = list.childNodes.filter((k) => k.rawTagName);
  if (!kids.length) return;
  const proto = kids[0].toString();
  const html = docs.map((d) => {
    const n = parse(proto, PARSE);
    const set = (sel, v) => n.querySelectorAll(sel).forEach((e) => { const sp = e.querySelector('span') || e; sp.set_content(esc(v)); });
    set('.framer-rds72x', d.platform || 'Framer');
    set('h3', d.name);
    set('.framer-wsqwlr', d.description || '');
    const thumb = n.querySelector('.framer-wblwj8');
    if (thumb && d.image) {
      thumb.setAttribute('style', (thumb.getAttribute('style') || '') + ';position:relative;overflow:hidden');
      const first = thumb.childNodes.filter((k) => k.rawTagName)[0];
      first.set_content(`<img alt="${esc(d.name)}" src="${img(d.image, 1600)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block">`);
    }
    const root0 = n.childNodes.filter((k) => k.rawTagName)[0];
    root0.setAttribute('data-cat', d.platform || '');
    if (d.link) { root0.setAttribute('data-href', d.link); root0.setAttribute('style', (root0.getAttribute('style') || '') + ';cursor:pointer'); }
    return n.toString();
  }).join('');
  list.set_content(html);
}
