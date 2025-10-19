import { defineConfig } from 'wxt';
import { copyFileSync, mkdirSync } from 'fs';
import { resolve } from 'path';

// https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  outDir: '.output',

  manifest: {
    name: 'Cassie',
    version: '1.0.0',
    description: 'A browser extension to boo-st your Pendo!',
    permissions: ['storage', 'activeTab'],

    // REQUIRED TO RUN ON ALL PENDO URLS.
    host_permissions: ['<all_urls>'],
    // host_permissions: ['*://*.pendo.io/*', '*://pendo.io/*'],
    // OPTIONAL TO RUN ON ALL CLIENT URLS WHEN DESIGNER IS ACTIVE.
    // optional_host_permissions: ["*://*/*"],
  },
});