import { defineContentScript } from 'wxt/sandbox';
import { getRegistry } from '../core/plugin-loader';
import { gradeFeatureRuleManifest } from '../plugins/grade-feature-rule/manifest';
import '../core/brand.css';
import '../plugins/grade-feature-rule/styles.css';

export default defineContentScript({
  matches: ['*://*.pendo.io/*', '*://pendo.io/*'],
  runAt: 'document_idle',

  async main() {
    console.log('Cassie: Content script loader starting...');

    const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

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

    async function initializePlugins() {
      const registry = getRegistry();
      registry.register(gradeFeatureRuleManifest);

      const plugins = registry.getAllPlugins();
      console.log(`Cassie: Found ${plugins.length} registered plugins`);

      for (const plugin of plugins) {
        const { manifest } = plugin;
        const enabled = await isPluginEnabled(manifest.id);

        // **FIXED LOGIC HERE**
        const urlMatch =
          !manifest.urlPatterns ||
          manifest.urlPatterns.some((pattern) => {
            if (pattern instanceof RegExp) {
              return pattern.test(window.location.href); // Use RegExp directly
            }
            return window.location.href.includes(pattern); // Handle string patterns
          });

        if (!enabled || !urlMatch) {
          console.log(`Cassie: Skipping plugin ${manifest.id} (disabled by user or URL mismatch)`);
          continue;
        }

        try {
          console.log(`Cassie: Initializing plugin ${manifest.id}...`);
          await registry.initialize(manifest.id);

          console.log(`Cassie: Activating plugin ${manifest.id}...`);
          await registry.activate(manifest.id);
        } catch (error) {
          console.error(`Cassie: Failed to start plugin ${manifest.id}:`, error);
        }
      }

      console.log('Cassie: All plugins initialized');
    }

    initializePlugins().catch((error) => {
      console.error('Cassie: Failed to initialize plugins:', error);
    });
  },
});