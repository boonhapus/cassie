import { defineContentScript } from 'wxt/sandbox';
import { browser } from 'wxt/browser';
import { type PluginManifest, PluginBase } from '../core/plugin';
import { createLogger } from '../core/logger';

const logger = createLogger('content');


export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  allFrames: true,

  async main(ctx) {
    logger.log('main', `Running in frame: ${window.location.href}`);

    // INJECT THEME CSS VARIABLES INTO THE PAGE
    try {
      const themeCss = await import('../core/theme.css?raw');
      const styleElement = document.createElement('style');
      styleElement.textContent = themeCss.default;
      styleElement.setAttribute('data-cassie', 'theme');
      document.head.appendChild(styleElement);
    } catch (err) {
      logger.error('main', 'Failed to inject theme CSS:', err);
    }

    // ASK THE BACKGROUND SCRIPT FOR MANIFESTS OF ACTIVE PLUGINS FOR THIS URL.
    const activePluginManifests: PluginManifest[] = await browser.runtime.sendMessage({
      type: 'GET_ACTIVE_PLUGINS_FOR_CONTEXT',
      payload: { url: window.location.href },
    });

    if (!activePluginManifests || activePluginManifests.length === 0) {
      return;
    }

    logger.log('main', `Initializing plugins:`, activePluginManifests.map((m) => m.name));

    // INITIALIZE EACH PLUGIN
    for (const manifest of activePluginManifests) {
      try {
        const module = await import(`../plugins/${manifest.id}/plugin.ts`);
        const plugin: PluginBase = new module.default(manifest);

        // Inject styles and initialize plugin
        await plugin.injectStyles();
        await plugin.initialize();
      } catch (err) {
        logger.error('main', `Failed to load plugin "${manifest.name}":`, err);
      }
    }
  },
});