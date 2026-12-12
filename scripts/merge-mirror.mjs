// astro build er por: mirror/ er page + asset dist/ e copy kore (Astro page ar projects kono overwrite hobe na).
import fs from 'node:fs';
import path from 'node:path';
if (!fs.existsSync('mirror')) { console.log('no mirror/, skip'); process.exit(0); }
const copy = (src, dst) => {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(d, { recursive: true }); copy(s, d); }
    else if (e.name !== '_pages.txt') fs.copyFileSync(s, d); // mirror overwrites same-name Astro pages (home, about...)
  }
};
copy('mirror', 'dist');
console.log('mirror merged');
