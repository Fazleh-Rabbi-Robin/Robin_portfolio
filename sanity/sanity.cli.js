module.exports = {
  api: { projectId: 'hd9cc0x4', dataset: 'production' },
  project: { basePath: '/admin' },
  vite: (config) => ({ ...config, base: '/admin/' }),
};
