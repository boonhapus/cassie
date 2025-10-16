import { defineBackground } from 'wxt/sandbox';
import { storage } from 'wxt/storage';
import { browser } from 'wxt/browser';
import type { PluginManifest, BackgroundAction } from '../core/plugin-loader';
import { createLogger } from '../core/logger';

export default defineBackground({
  main() {
    const logger = createLogger('Background');
    logger.log('Service worker started.');

    const messageHandlers: { [action: string]: BackgroundAction } = {};
    let allPluginManifests: PluginManifest[] = [];

    const initialize = async () => {
      // 1. Discover all plugin manifests
      const manifestModules = import.meta.glob<Record<string, PluginManifest>>(
        '../plugins/*/manifest.ts',
        { eager: true }
      ) as Record<string, Record<string, PluginManifest>>;

      allPluginManifests = Object.values(manifestModules).map(
        (module: Record<string, PluginManifest>) => Object.values(module)[0]
      );

      // 2. Register metadata for the popup UI
      const pluginMetadata = allPluginManifests.map((manifest: PluginManifest) => ({
        id: manifest.id,
        name: manifest.name,
        version: manifest.version,
        description: manifest.description
      }));
      await storage.setItem('local:plugin-metadata', pluginMetadata);
      logger.log('Plugin metadata registered for', pluginMetadata.length, 'plugins.');

      // 3. Dynamically import background actions from paths defined in manifests
      for (const manifest of allPluginManifests) {
        if (manifest.background) {
          try {
            const actionModule = await import(manifest.background /* @vite-ignore */) as { actions: { [name: string]: BackgroundAction } };

            if (actionModule.actions) {
              for (const actionName in actionModule.actions) {
                if (messageHandlers[actionName]) {
                  logger.warn(`Duplicate background action "${actionName}" from plugin "${manifest.id}". Overwriting.`);
                }
                messageHandlers[actionName] = actionModule.actions[actionName];
              }
            }
          } catch (error) {
            logger.error(`Failed to load background script for plugin "${manifest.id}" from path "${manifest.background}"`, error);
          }
        }
      }
      logger.log('Registered background actions:', Object.keys(messageHandlers));
    };

    /**
     * Determines which plugins should be activated for a given URL.
     */
    messageHandlers['getPluginsForUrl'] = async (message: { url: string }): Promise<string[]> => {
      const { url } = message;
      if (!url) return [];

      const activePlugins: string[] = [];
      for (const manifest of allPluginManifests) {
        // Check if the plugin is enabled in storage. Defaults to disabled.
        const isEnabled = await storage.getItem<boolean>(`local:cassie_plugin_enabled_${manifest.id}`);
        if (isEnabled !== true) {
          continue;
        }

        // Check if the current URL matches any of the plugin's URL patterns.
        const urlMatches = manifest.urlPatterns?.some(pattern => new RegExp(pattern).test(url));

        if (urlMatches) {
          activePlugins.push(manifest.id);
        }
      }
      logger.log(`Found active plugins for ${url}:`, activePlugins);
      return activePlugins;
    };

    // Set up the generalized message listener
    browser.runtime.onMessage.addListener((message, sender) => {
      const handler = messageHandlers[message.action];
      if (handler) {
        return handler(message, sender).catch(error => {
          logger.error(`Error in background action "${message.action}":`, error);
          return { error: error.message };
        });
      }
      logger.warn(`No handler found for action "${message.action}"`);
    });

    initialize();
  },
});