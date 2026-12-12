import { defineConfig } from 'astro/config';
// site URL: domain kinle ekhane bosao (e.g. https://robinrabbi.com)
export default defineConfig({
  site: 'https://robin-portfolio.pages.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
});
