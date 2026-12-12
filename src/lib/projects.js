import raw from '../../data/projects.json';
import site from '../../data/site.json';

// Data source: ekhon local JSON. Sanity connect hole ekhane fetch boshbe.
export const projects = raw.map((p, i) => ({ ...p, order: i }));
export const siteInfo = site;

export const img = (hash) => (hash ? `/images/projects/${hash}` : '');
export const bySlug = (slug) => projects.find((p) => p.slug === slug);
export const nextOf = (slug) => {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
};
export const hasCaseStudy = (p) => !!(p.challenge || p.problems);
export const categoryOf = (p) => {
  const s = (p.service || '').toLowerCase();
  if (/logo|brand/.test(s)) return 'Branding';
  if (/app/.test(s) && !/website|web/.test(s)) return 'App';
  if (/dashboard|crm|admin|panel/.test(s)) return 'Dashboard';
  if (/social|carousel/.test(s)) return 'Social';
  return 'Web';
};
