import { PackageIcon } from '@sanity/icons';

export const template = {
  name: 'template',
  title: 'Template',
  type: 'document',
  icon: PackageIcon,
  fields: [
    { name: 'name', title: 'Template name', type: 'string', validation: (r) => r.required() },
    { name: 'platform', title: 'Platform', type: 'string', options: { list: ['Framer', 'Figma', 'Webflow', 'Other'] }, initialValue: 'Framer', validation: (r) => r.required() },
    { name: 'description', title: 'Short description', type: 'text', rows: 3, validation: (r) => r.required() },
    { name: 'link', title: 'Template link', description: 'Marketplace ba preview link. "View template" e click korle ekhane jabe.', type: 'url', validation: (r) => r.uri({ scheme: ['http', 'https'] }) },
    { name: 'image', title: 'Thumbnail image', description: 'Khali rakhle Framer er default striped box dekhabe.', type: 'image', options: { hotspot: true } },
    { name: 'order', title: 'Order (choto number age)', type: 'number', initialValue: 10 },
  ],
  preview: { select: { title: 'name', subtitle: 'platform', media: 'image' } },
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
};
