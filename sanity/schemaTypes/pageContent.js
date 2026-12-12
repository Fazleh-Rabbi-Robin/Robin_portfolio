import React from 'react';
import { DocumentTextIcon, ImageIcon, LinkIcon, SearchIcon } from '@sanity/icons';

const thumb = (src) => React.createElement('img', { src, style: { width: '100%', height: '100%', objectFit: 'cover' } });
const NO_ADD = { disableActions: ['add', 'addBefore', 'addAfter', 'duplicate', 'remove'], sortable: false };

export const pageContent = {
  name: 'pageContent',
  title: 'Page',
  type: 'document',
  icon: DocumentTextIcon,
  groups: [
    { name: 'texts', title: 'Texts', icon: DocumentTextIcon, default: true },
    { name: 'images', title: 'Images', icon: ImageIcon },
    { name: 'links', title: 'Links', icon: LinkIcon },
    { name: 'seo', title: 'SEO', icon: SearchIcon },
  ],
  fields: [
    { name: 'name', title: 'Page id', type: 'string', readOnly: true, hidden: true },
    { name: 'label', title: 'Page name', type: 'string', readOnly: true, hidden: true },
    { name: 'title', title: 'Browser tab title', description: 'Google e ar browser tab e ei title dekhay.', type: 'string', group: 'seo' },
    { name: 'description', title: 'Search description', description: 'Google result e choto description (150 akkhorer moddhe bhalo).', type: 'text', rows: 3, group: 'seo' },
    {
      name: 'texts', title: 'Texts', group: 'texts', type: 'array', options: NO_ADD,
      description: 'Je text bodlate chao tate click koro, "Text" box e notun lekha likho, tarpor Publish koro. Shob text section onujayi shajano.',
      of: [{
        type: 'object', name: 'textItem',
        fields: [
          { name: 'section', title: 'Section', type: 'string', readOnly: true },
          { name: 'original', title: 'Original (ager text)', type: 'text', rows: 2, readOnly: true },
          { name: 'value', title: 'Text', description: 'Ekhane notun text likho.', type: 'text', rows: 4 },
        ],
        preview: { select: { title: 'value', subtitle: 'section' } },
      }],
    },
    {
      name: 'images', title: 'Images', group: 'images', type: 'array', options: NO_ADD,
      description: 'Image bodlate item e click kore "Upload new image" e notun chhobi dao, Publish koro. Khali rakhle ager chhobi thakbe.',
      of: [{
        type: 'object', name: 'imageItem',
        fields: [
          { name: 'section', title: 'Section', type: 'string', readOnly: true },
          { name: 'originalUrl', title: 'Current image link', type: 'url', readOnly: true },
          { name: 'image', title: 'Upload new image', type: 'image', options: { hotspot: true } },
        ],
        preview: {
          select: { title: 'section', subtitle: 'originalUrl', media: 'image', url: 'originalUrl' },
          prepare: ({ title, subtitle, media, url }) => ({ title: title || 'Image', subtitle, media: media || (url ? thumb(url) : undefined) }),
        },
      }],
    },
    {
      name: 'links', title: 'Links and buttons', group: 'links', type: 'array', options: NO_ADD,
      description: 'Button ba link er destination bodlate "New link" e likho. Ekta link bodlale page er shob jaygay oi link bodle jabe.',
      of: [{
        type: 'object', name: 'linkItem',
        fields: [
          { name: 'label', title: 'Button / link text', type: 'string', readOnly: true },
          { name: 'original', title: 'Original link', type: 'string', readOnly: true },
          { name: 'url', title: 'New link', type: 'string' },
        ],
        preview: { select: { title: 'label', subtitle: 'url' }, prepare: ({ title, subtitle }) => ({ title: title || '(icon / image link)', subtitle }) },
      }],
    },
  ],
  preview: { select: { title: 'label', subtitle: 'title' } },
};
