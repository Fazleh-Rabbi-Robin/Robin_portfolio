// Sanity schema: Studio te "Project" form eibhabe dekhabe.
export default {
  name: 'project', title: 'Project', type: 'document',
  fields: [
    { name: 'title', type: 'string', validation: r => r.required() },
    { name: 'slug', type: 'slug', options: { source: 'title' }, validation: r => r.required() },
    { name: 'cover', title: 'Cover image', type: 'image', options: { hotspot: true } },
    { name: 'hook', title: 'Short teaser (card)', type: 'text', rows: 2 },
    { name: 'service', type: 'string' },
    { name: 'tools', type: 'array', of: [{ type: 'string' }] },
    { name: 'client', type: 'string' },
    { name: 'timeline', type: 'string' },
    { name: 'platform', type: 'string' },
    { name: 'link', title: 'Live URL', type: 'url' },
    { name: 'about', title: 'About the project', type: 'text' },
    { name: 'challenge', type: 'text' },
    { name: 'solution', type: 'text' },
    { name: 'impact', type: 'text' },
    { name: 'problems', title: 'Problems + Fixes', type: 'array', of: [{ type: 'object', fields: [
      { name: 'problemTitle', type: 'string' }, { name: 'problemText', type: 'text' },
      { name: 'fixTitle', type: 'string' }, { name: 'fixText', type: 'text' },
      { name: 'image', type: 'image' } ] }] },
    { name: 'styleNote', title: 'Style guide note', type: 'text' },
    { name: 'gallery', type: 'array', of: [{ type: 'image' }] },
    { name: 'order', title: 'Order (small = first)', type: 'number' },
  ],
};
