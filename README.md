# Robin Portfolio

Static site (Astro) → Cloudflare Pages. Content: `data/projects.json` (later Sanity).

- Build command: `npm run build` · Output directory: `dist` · Node 22
- Text/projects edit: `data/projects.json`, site info: `data/site.json`
- Images: GitHub → Actions → **Download images** → Run workflow (Framer theke ante)
- Contact form: Cloudflare Pages env vars `PUBLIC_WEB3FORMS_KEY` (+ optional `PUBLIC_TURNSTILE_SITEKEY`)
- Sanity schema: `sanity/schemas/project.js`
