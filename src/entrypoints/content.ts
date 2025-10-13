import { defineContentScript } from 'wxt/sandbox';
import { getRegistry } from '../core/plugin-loader';
import { gradeFeatureRuleManifest } from '../plugins/grade-feature-rule/manifest';
import { featureSnapshotManifest } from '../plugins/feature-snapshot/manifest';
import '../core/brand.css';
import '../plugins/grade-feature-rule/styles.css';
import '../plugins/feature-snapshot/styles.css';

export default defineContentScript({
  matches: ['*://*.pendo.io/*', '*://pendo.io/*'],
  allFrames: true, // Run in all frames (including iframes) to support embedded designer
  runAt: 'document_idle',

  async main(ctx) {
    // Detect if we're in an iframe or top-level page
    const isInIframe = window.self !== window.top;
    const frameContext = isInIframe ? 'iframe' : 'top-level';

    console.log(`Cassie: Content script loader starting in ${frameContext} context...`);

    const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';
    const registry = getRegistry();
    let pluginsRegistered = false;

    async function isPluginEnabled(pluginId: string): Promise<boolean> {
      const key = STORAGE_KEY_PREFIX + pluginId;
      try {
        const result = await chrome.storage.local.get(key);
        return result[key] === true;
      } catch (error) {
        console.warn(`Cassie: Could not read storage for ${pluginId}, defaulting to disabled:`, error);
        return false;
      }
    }

    function urlMatchesPattern(url: string, pattern: string | RegExp): boolean {
      if (pattern instanceof RegExp) {
        return pattern.test(url);
      }
      return url.includes(pattern);
    }

    function shouldPluginBeActive(manifest: any, url: string): boolean {
      if (!manifest.urlPatterns || manifest.urlPatterns.length === 0) {
        return true;
      }
      return manifest.urlPatterns.some((pattern: string | RegExp) =>
        urlMatchesPattern(url, pattern)
      );
    }

    async function evaluateAndUpdatePlugins() {
      const currentUrl = window.location.href;
      console.log(`Cassie: Evaluating plugins for URL: ${currentUrl}`);

      // Register plugins once
      if (!pluginsRegistered) {
        registry.register(gradeFeatureRuleManifest);
        registry.register(featureSnapshotManifest);
        pluginsRegistered = true;
      }

      const plugins = registry.getAllPlugins();

      for (const plugin of plugins) {
        const { manifest, state } = plugin;
        const enabled = await isPluginEnabled(manifest.id);
        const urlMatches = shouldPluginBeActive(manifest, currentUrl);
        const shouldBeActive = enabled && urlMatches;

        try {
          if (shouldBeActive && state === 'registered') {
            // Plugin should be active but hasn't been initialized yet
            console.log(`Cassie: Initializing plugin ${manifest.id}...`);
            await registry.initialize(manifest.id);
            console.log(`Cassie: Activating plugin ${manifest.id}...`);
            await registry.activate(manifest.id);
          } else if (shouldBeActive && state === 'initialized') {
            // Plugin is initialized but not active
            console.log(`Cassie: Activating plugin ${manifest.id}...`);
            await registry.activate(manifest.id);
          } else if (!shouldBeActive && state === 'active') {
            // Plugin is active but shouldn't be
            console.log(`Cassie: Deactivating plugin ${manifest.id}...`);
            await registry.deactivate(manifest.id);
          } else if (!shouldBeActive && (state === 'registered' || state === 'initialized')) {
            // Plugin is not active and shouldn't be
            console.log(`Cassie: Skipping plugin ${manifest.id} (disabled by user or URL mismatch)`);
          }
        } catch (error) {
          console.error(`Cassie: Failed to update plugin ${manifest.id}:`, error);
        }
      }

      console.log('Cassie: Plugin evaluation complete');
    }

    // Evaluate plugins on initial page load
    await evaluateAndUpdatePlugins();

    // Re-evaluate plugins when URL changes (for SPA navigation)
    ctx.addEventListener(window, 'wxt:locationchange', async ({ newUrl }) => {
      console.log(`Cassie: URL changed to ${newUrl}`);
      await evaluateAndUpdatePlugins();
    });
  },
});