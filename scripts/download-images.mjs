// Framer theke project image gulo download kore public/images/projects e rakhe.
import fs from 'node:fs';
import path from 'node:path';
const projects = JSON.parse(fs.readFileSync('data/projects.json', 'utf8'));
const hashes = new Set();
for (const p of projects) {
  if (p.img?.cover) hashes.add(p.img.cover);
  for (const h of p.img?.a || []) if (h) hashes.add(h);
}
const out = 'public/images/projects';
fs.mkdirSync(out, { recursive: true });
let ok = 0, skip = 0; const fail = [];
for (const h of hashes) {
  const f = path.join(out, h);
  if (fs.existsSync(f)) { skip++; continue; }
  try {
    const r = await fetch(`https://framerusercontent.com/images/${h}`);
    if (!r.ok) throw new Error(r.status);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    ok++;
  } catch (e) { fail.push(`${h} (${e.message})`); }
}
console.log(`downloaded ${ok}, already had ${skip}, failed ${fail.length}`);
if (fail.length) { console.log('FAILED:\n' + fail.join('\n')); fs.writeFileSync('image-report.txt', fail.join('\n')); }
