import { ComposeIcon } from '@sanity/icons';

const CATS = ['App Design', 'Website Design', 'Web Design', 'Dashboard Design', 'Branding Design', 'Logo Design', 'Social Media Design', 'CRM Design'];
const img = (name, title, extra = {}) => ({ name, title, type: 'image', options: { hotspot: true }, validation: (r) => r.required(), ...extra });

export const caseStudy = {
  name: 'caseStudy',
  title: 'New case study',
  type: 'document',
  icon: ComposeIcon,
  groups: [
    { name: 'basic', title: 'Basic', default: true },
    { name: 'story', title: 'Story' },
    { name: 'fixes', title: 'Problems and fixes' },
    { name: 'images', title: 'Images' },
  ],
  fields: [
    { name: 'published', title: 'Show on website', description: 'Off korle site theke lukano thakbe.', type: 'boolean', initialValue: true, group: 'basic' },
    { name: 'title', title: 'Project title', type: 'string', group: 'basic', validation: (r) => r.required() },
    { name: 'slug', title: 'Link name (slug)', description: 'Generate e click koro. Page link hobe /projects/<ei-nam>', type: 'slug', options: { source: 'title', maxLength: 90 }, group: 'basic', validation: (r) => r.required() },
    { name: 'category', title: 'Category', description: 'Dropdown theke nao, ba nijer likho. List er filter e eta kaj korbe.', type: 'string', options: { list: CATS }, group: 'basic', validation: (r) => r.required() },
    { name: 'intro', title: 'Short intro (top e dekhabe)', type: 'text', rows: 3, group: 'basic', validation: (r) => r.required() },
    { name: 'challenge', title: 'Challenge', type: 'text', rows: 4, group: 'story', validation: (r) => r.required() },
    { name: 'solution', title: 'Solution', type: 'text', rows: 4, group: 'story', validation: (r) => r.required() },
    { name: 'impact', title: 'Impact', type: 'text', rows: 4, group: 'story', validation: (r) => r.required() },
    {
      name: 'problems', title: '3 ti problem + fix', description: 'Thik 3 ta lagbe.', group: 'fixes', type: 'array',
      validation: (r) => r.required().length(3),
      options: { sortable: false },
      of: [{
        type: 'object', name: 'problemFix',
        fields: [
          { name: 'pTitle', title: 'Problem title', type: 'string', validation: (r) => r.required() },
          { name: 'pText', title: 'Problem description', type: 'text', rows: 3, validation: (r) => r.required() },
          { name: 'fTitle', title: 'Fix title', type: 'string', validation: (r) => r.required() },
          { name: 'fText', title: 'Fix description', type: 'text', rows: 3, validation: (r) => r.required() },
          img('image', 'Image for this fix'),
        ],
        preview: { select: { title: 'pTitle', subtitle: 'fTitle', media: 'image' } },
      }],
    },
    { ...img('cover', 'Cover image (top e + list e)'), group: 'images' },
    {
      name: 'gallery', title: 'Gallery (thik 2 ta image)', group: 'images', type: 'array',
      validation: (r) => r.required().length(2),
      of: [{ type: 'image', options: { hotspot: true } }],
    },
  ],
  preview: { select: { title: 'title', subtitle: 'category', media: 'cover' } },
  orderings: [{ title: 'Newest first', name: 'new', by: [{ field: '_createdAt', direction: 'desc' }] }],
};
