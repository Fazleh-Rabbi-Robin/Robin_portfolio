import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes/index.js';

export default defineConfig({
  name: 'default',
  title: 'Robin Portfolio Admin',
  projectId: 'hd9cc0x4',
  dataset: 'production',
  basePath: '/admin',
  plugins: [
    structureTool({
      structure: (S) =>
        S.list().title('Content').items([
          S.listItem().title('Pages (text, images, links)').child(S.documentTypeList('pageContent').title('Pages')),
          S.listItem().title('Projects').child(S.documentTypeList('project').title('Projects')),
        ]),
    }),
  ],
  schema: { types: schemaTypes },
});
