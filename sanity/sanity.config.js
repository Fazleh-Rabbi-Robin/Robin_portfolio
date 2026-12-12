import React from 'react';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { buildLegacyTheme } from 'sanity';
import { ComposeIcon, PackageIcon, HomeIcon, UserIcon, ComponentIcon, CogIcon, EnvelopeIcon, FolderIcon, DocumentTextIcon } from '@sanity/icons';
import { schemaTypes } from './schemaTypes/index.js';

const theme = buildLegacyTheme({
  '--black': '#181422',
  '--white': '#ffffff',
  '--gray': '#706a82',
  '--gray-base': '#706a82',
  '--component-bg': '#ffffff',
  '--component-text-color': '#181422',
  '--brand-primary': '#6d28d9',
  '--default-button-color': '#706a82',
  '--default-button-primary-color': '#6d28d9',
  '--default-button-success-color': '#16a34a',
  '--default-button-warning-color': '#d97706',
  '--default-button-danger-color': '#dc2626',
  '--state-info-color': '#6d28d9',
  '--state-success-color': '#16a34a',
  '--state-warning-color': '#d97706',
  '--state-danger-color': '#dc2626',
  '--main-navigation-color': '#181422',
  '--main-navigation-color--inverted': '#ffffff',
  '--focus-color': '#6d28d9',
  '--font-family-base': 'Inter, system-ui, -apple-system, Segoe UI, sans-serif',
  '--font-family-monospace': 'ui-monospace, SFMono-Regular, Menlo, monospace',
});

const Logo = () =>
  React.createElement('span', { style: { fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' } }, 'ROBIN', React.createElement('span', { style: { color: '#a78bfa' } }, '® admin'));

const PAGES = [
  ['page-index', 'Home', HomeIcon],
  ['page-about', 'About me', UserIcon],
  ['page-services', 'My services', ComponentIcon],
  ['page-templates', 'Template', CogIcon],
  ['page-contact', 'Contact me', EnvelopeIcon],
  ['page-projects', 'My work (list page)', FolderIcon],
];

export default defineConfig({
  name: 'default',
  title: 'Robin Portfolio Admin',
  projectId: 'hd9cc0x4',
  dataset: 'production',
  theme,
  studio: { components: { logo: Logo } },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Website')
          .items([
            S.listItem().title('Pages').icon(DocumentTextIcon).child(
              S.list().title('Pages').items(
                PAGES.map(([id, title, icon]) =>
                  S.listItem().title(title).icon(icon).child(S.document().schemaType('pageContent').documentId(id).title(title))
                )
              )
            ),
            S.listItem().title('New case studies (add / edit)').icon(ComposeIcon).child(S.documentTypeList('caseStudy').title('New case studies')),
            S.listItem().title('Templates (add / edit)').icon(PackageIcon).child(S.documentTypeList('template').title('Templates')),
            S.divider(),
            S.listItem().title('Old case studies (edit text/images)').icon(FolderIcon).child(
              S.documentList()
                .title('Old case studies')
                .filter('_type == "pageContent" && _id match "page-projects--*"')
                .defaultOrdering([{ field: 'label', direction: 'asc' }])
            ),
          ]),
    }),
  ],
  schema: { types: schemaTypes },
  document: { newDocumentOptions: (prev) => prev.filter((i) => i.templateId !== 'pageContent') },
});
