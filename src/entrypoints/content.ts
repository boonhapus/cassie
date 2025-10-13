import { defineContentScript } from 'wxt/sandbox';
import { browser } from 'wxt/browser';
import { getRegistry } from '../core/plugin-loader';
import { gradeFeatureRuleManifest } from '../plugins/grade-feature-rule/manifest';
import { featureSnapshotManifest } from '../plugins/feature-snapshot/manifest';
import '../core/brand.css';
import '../plugins/grade-feature-rule/styles.css';
import '../plugins/feature-snapshot/styles.css';

export default defineContentScript({
  matches: ['*://*.pendo.io/*', '*://pendo.io/*'],
  allFrames: true,
  runAt: 'document_idle',

  async main() {
    const isInIframe = window.self !== window.top;
    const frameContext = isInIframe ? 'iframe' : 'top-level';
    console.log(`Cassie CS: Loader starting in ${frameContext} context at ${window.location.href}`);

    // 1. Register all possible plugins with a local registry.
    const registry = getRegistry();
    if (registry.getAllPlugins().length === 0) {
      registry.register(gradeFeatureRuleManifest);
      registry.register(featureSnapshotManifest);
    }
    
    try {
      // 2. Ask the background script which plugins should be activated for this specific frame's URL.
      const pluginsToActivate = await browser.runtime.sendMessage({
        action: 'getPluginsForUrl',
        url: window.location.href,
      });

      if (pluginsToActivate && pluginsToActivate.length > 0) {
        console.log(`Cassie CS: Received command to activate:`, pluginsToActivate);
        // 3. Activate only the plugins the background script approved.
        for (const pluginId of pluginsToActivate) {
          const plugin = registry.getPlugin(pluginId);
          if (plugin && plugin.state !== 'active') {
            await registry.initialize(pluginId);
            await registry.activate(pluginId);
          }
        }
      } else {
        console.log(`Cassie CS: No plugins to activate for this frame.`);
      }
    } catch (error) {
      console.error(`Cassie CS: Error communicating with background script. This may happen if the extension was just reloaded.`, error);
    }
  },
});