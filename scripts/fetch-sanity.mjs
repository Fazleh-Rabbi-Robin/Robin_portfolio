// Sanity (public dataset) theke admin e kora change gulo ante data/overrides.json banay.
import fs from 'node:fs';
const PID = 'hd9cc0x4', DS = 'production';
const q = `*[_type=="pageContent"]{name,title,description,
 "texts":texts[defined(value) && value!=original]{_key,value},
 "images":images[defined(image.asset)]{_key,"url":image.asset->url},
 "links":links[defined(url) && url!=original]{_key,url}}`;
const out = { pages: {} };
try {
  const r = await fetch(`https://${PID}.apicdn.sanity.io/v2024-01-01/data/query/${DS}?query=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const { result } = await r.json();
  for (const d of result || []) {
    out.pages[d.name] = {
      title: d.title || '', description: d.description || '',
      texts: Object.fromEntries((d.texts || []).map((x) => [x._key, x.value])),
      images: Object.fromEntries((d.images || []).map((x) => [x._key, x.url])),
      links: Object.fromEntries((d.links || []).map((x) => [x._key, x.url])),
    };
  }
  console.log('sanity ok, pages:', Object.keys(out.pages).join(',') || '(none yet)');
} catch (e) { console.log('sanity skipped:', e.message); }
fs.writeFileSync('data/overrides.json', JSON.stringify(out));

// Notun case study + template (admin theke)
const dq = `{
 "caseStudies": *[_type=="caseStudy" && published!=false && defined(slug.current)]|order(_createdAt desc){
   title,"slug":slug.current,category,intro,challenge,solution,impact,
   "cover":cover.asset->url,"gallery":gallery[].asset->url,
   "problems":problems[]{pTitle,pText,fTitle,fText,"image":image.asset->url}},
 "templates": *[_type=="template"]|order(order asc,_createdAt desc){name,platform,description,link,"image":image.asset->url}}`;
let dyn = { caseStudies: [], templates: null };
try {
  const r = await fetch(`https://${PID}.apicdn.sanity.io/v2024-01-01/data/query/${DS}?query=${encodeURIComponent(dq)}`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const { result } = await r.json();
  dyn = { caseStudies: result.caseStudies || [], templates: (result.templates || []).length ? result.templates : null };
  console.log('dynamic ok: case studies', dyn.caseStudies.length, 'templates', (result.templates || []).length);
} catch (e) { console.log('dynamic skipped:', e.message); }
fs.writeFileSync('data/dynamic.json', JSON.stringify(dyn));
