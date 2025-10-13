import { defineConfig } from 'wxt';

// https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  outDir: '.output',

  manifest: {
    name: 'Cassie - Pendo Extension',
    version: '1.0.0',
    description: 'Firefox extension for Pendo with page overlay capabilities',
    permissions: ['activeTab', 'scripting', 'storage', 'tabs'],
    host_permissions: [
      '*://*.pendo.io/*', '*://pendo.io/*',
      '<all_urls>'
    ],
  },

  runner: {
    disabled: false,
    startUrls: ['https://app.pendo.io'],
  },

  background: {
    persistent: false,
  },
});