import { defineConfig } from 'wxt';

// https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  outDir: '.output',

  modules: ['@wxt-dev/auto-icons'],

  manifest: {
    name: 'Cassie',
    version: '1.0.0',
    description: 'A browser extension to boo-st your Pendo!',
    permissions: ['storage', 'activeTab'],

    // REQUIRED TO RUN ON ALL CLIENT URLS WHEN DESIGNER IS ACTIVE.
    // REALISTICALLY:
    // ["*://*.pendo.io", "*://*.designer.html"]
    host_permissions: ['<all_urls>'],
  },
});