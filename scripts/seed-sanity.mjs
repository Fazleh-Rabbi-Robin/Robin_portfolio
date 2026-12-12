// Sanity te prothom bar content boshay (page text/image/link + projects). Token: env SANITY_TOKEN (GitHub secret).
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@sanity/client';

const client = createClient({ projectId: 'hd9cc0x4', dataset: 'production', apiVersion: '2024-01-01', token: process.env.SANITY_TOKEN, useCdn: false });
const LABELS = { index: 'Home', about: 'About me', services: 'My services', templates: 'Template', contact: 'Contact me' };
const pages = fs.readFileSync('mirror/_pages.txt', 'utf8').split('\n').filter(Boolean);
const ext = (p) => (p.match(/\.[a-z]+$/) || ['.png'])[0];

for (const p of pages) {
  const name = (p === '/' ? 'index' : p.slice(1)).replace(/\//g, '--');
  const c = JSON.parse(fs.readFileSync(`data/content/${name}.json`, 'utf8'));
  const id = `page-${name}`;
  const texts = c.texts.map((t) => ({ _key: t.id, _type: 'textItem', section: t.section, original: t.original, value: t.original }));
  const images = c.images.map((i) => ({ _key: i.id, _type: 'imageItem', section: i.section || i.alt, originalUrl: `https://framerusercontent.com/images/${i.id}${ext(i.original)}` }));
  const links = c.links.map((l) => ({ _key: l.id, _type: 'linkItem', label: l.label, original: l.original, url: l.original }));
  await client.createIfNotExists({ _id: id, _type: 'pageContent', name, label: LABELS[name] || name.replace('projects--', 'Project: '), title: c.title, description: c.description, texts, images, links });
  // notun item thakle (page abar mirror korle) shudhu segulo add kore
  const cur = await client.getDocument(id);
  const add = (field, items) => {
    const have = new Set((cur[field] || []).map((x) => x._key));
    return items.filter((x) => !have.has(x._key));
  };
  let patch = client.patch(id);
  let n = 0;
  for (const [f, items] of [['texts', texts], ['images', images], ['links', links]]) {
    const m = add(f, items); if (m.length) { patch = patch.setIfMissing({ [f]: [] }).append(f, m); n += m.length; }
  }
  if (n) await patch.commit();
  console.log(name, 'ok', n ? `(+${n} new)` : '');
}

// Projects
const projects = JSON.parse(fs.readFileSync('data/projects.json', 'utf8'));
const up = async (hash) => {
  if (!hash) return undefined;
  const f = path.join('public/images/projects', hash);
  if (!fs.existsSync(f)) return undefined;
  const a = await client.assets.upload('image', fs.createReadStream(f), { filename: hash });
  return { _type: 'image', asset: { _type: 'reference', _ref: a._id } };
};
let order = 0;
for (const p of projects) {
  const id = `project-${p.slug}`;
  order += 1;
  if (await client.getDocument(id)) { console.log('skip', p.slug); continue; }
  const a = p.img?.a || [];
  const doc = {
    _id: id, _type: 'project', title: p.title, slug: { _type: 'slug', current: p.slug }, order,
    hook: p.hook, service: p.service, tools: p.tools, client: p.client, timeline: p.timeline, platform: p.platform, link: p.link,
    about: p.about, challenge: p.challenge, solution: p.solution, impact: p.impact, styleNote: p.styleNote,
    problems: (p.problems || []).map((pr, i) => ({ _key: 'p' + i, problemTitle: pr[0], problemText: pr[1], fixTitle: p.fixes?.[i]?.[0], fixText: p.fixes?.[i]?.[1] })),
  };
  const cover = await up(p.img?.cover); if (cover) doc.cover = cover;
  const gal = []; for (const h of [a[0], a[4], a[5]]) { const g = await up(h); if (g) gal.push({ _key: h, ...g }); }
  if (gal.length) doc.gallery = gal;
  for (let i = 0; i < 3; i++) { const im = await up(a[i + 1]); if (im && doc.problems[i]) doc.problems[i].image = im; }
  await client.create(doc);
  console.log('project', p.slug);
}
