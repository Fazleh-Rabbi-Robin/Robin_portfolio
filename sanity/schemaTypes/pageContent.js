import React from 'react';

const thumb = (src) => React.createElement('img', { src, style: { width: '100%', height: '100%', objectFit: 'cover' } });

export const pageContent = {
  name: 'pageContent',
  title: 'Page',
  type: 'document',
  fields: [
    { name: 'name', title: 'Page id (change korbe na)', type: 'string', readOnly: true },
    { name: 'label', title: 'Page name', type: 'string', readOnly: true },
    { name: 'title', title: 'Browser tab title (SEO)', type: 'string' },
    { name: 'description', title: 'Search description (SEO)', type: 'text', rows: 3 },
    {
      name: 'texts', title: 'Texts (ekhane lekha change koro)', type: 'array',
      of: [{
        type: 'object', name: 'textItem',
        fields: [
          { name: 'section', title: 'Section', type: 'string', readOnly: true },
          { name: 'original', title: 'Original text', type: 'text', rows: 2, readOnly: true },
          { name: 'value', title: 'Text (edit here)', type: 'text', rows: 3 },
        ],
        preview: { select: { title: 'value', subtitle: 'section' } },
      }],
    },
    {
      name: 'images', title: 'Images', type: 'array',
      of: [{
        type: 'object', name: 'imageItem',
        fields: [
          { name: 'section', title: 'Section', type: 'string', readOnly: true },
          { name: 'originalUrl', title: 'Current image', type: 'url', readOnly: true },
          { name: 'image', title: 'Upload new image (khali rakhle ager image thakbe)', type: 'image' },
        ],
        preview: {
          select: { title: 'section', subtitle: 'originalUrl', media: 'image', url: 'originalUrl' },
          prepare: ({ title, subtitle, media, url }) => ({ title: title || 'Image', subtitle, media: media || (url ? thumb(url) : undefined) }),
        },
      }],
    },
    {
      name: 'links', title: 'Links / buttons', type: 'array',
      of: [{
        type: 'object', name: 'linkItem',
        fields: [
          { name: 'label', title: 'Button / link text', type: 'string', readOnly: true },
          { name: 'original', title: 'Original link', type: 'string', readOnly: true },
          { name: 'url', title: 'New link (edit here)', type: 'string' },
        ],
        preview: { select: { title: 'label', subtitle: 'url' } },
      }],
    },
  ],
  preview: { select: { title: 'label', subtitle: 'name' } },
};
