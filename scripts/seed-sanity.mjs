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


// Templates (real 3 ta; placeholder gulo bad)
const TPL = [
  ['template-fluxen', 'Fluxen', 'Framer', 'Creative agency website template for Framer, live on the Framer Marketplace.', 1],
  ['template-novara', 'Novara', 'Framer', 'CMS-powered Framer template with blog and case-study collections.', 2],
  ['template-blue-agency', 'Blue Agency Template', 'Framer', 'Clean blue-themed agency website template for Framer.', 3],
];
for (const [id, name, platform, description, order] of TPL) {
  await client.createIfNotExists({ _id: id, _type: 'template', name, platform, description, order });
  console.log('template', name);
}
