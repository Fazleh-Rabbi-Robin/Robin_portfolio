// mirror/ page gulo theke editable content ber kore data/content/<page>.json e rakhe.
import fs from 'node:fs';
import { extract } from './lib/pages.mjs';
const pages = fs.readFileSync('mirror/_pages.txt', 'utf8').split('\n').filter(Boolean);
for (const p of pages) {
  const name = p === '/' ? 'index' : p.slice(1);
  const c = extract(`mirror/${name}.html`);
  fs.writeFileSync(`data/content/${name.replace(/\//g, '--')}.json`, JSON.stringify(c, null, 1));
  console.log(name, 'texts', c.texts.length, 'images', c.images.length, 'links', c.links.length);
}
