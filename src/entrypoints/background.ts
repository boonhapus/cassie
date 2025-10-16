import { defineBackground } from 'wxt/sandbox';
import { storage } from 'wxt/storage';
import { browser } from 'wxt/browser';
import type { PluginManifest, BackgroundAction } from '../core/plugin-loader';

export default defineBackground({
  main() {
    console.log('Cassie: Background service worker started.');

    const messageHandlers: { [action: string]: BackgroundAction } = {};

    const initialize = async () => {
      // 1. Discover all plugin manifests
      const manifestModules = import.meta.glob<Record<string, PluginManifest>>(
        '../plugins/*/manifest.ts',
        { eager: true }
      ) as Record<string, Record<string, PluginManifest>>;

      const allPluginManifests = Object.values(manifestModules).map(
        (module: Record<string, PluginManifest>) => Object.values(module)[0]
      );

      // 2. Register metadata
      const pluginMetadata = allPluginManifests.map((manifest: PluginManifest) => ({
        id: manifest.id,
        name: manifest.name,
        version: manifest.version,
        description: manifest.description
      }));
      await storage.setItem('local:plugin-metadata', pluginMetadata);
      console.log('Cassie: Plugin metadata registered for', pluginMetadata.length, 'plugins.');

      // 3. Dynamically import actions from paths defined in manifests
      for (const manifest of allPluginManifests) {
        if (manifest.background) {
          try {
            const actionModule = await import(manifest.background /* @vite-ignore */) as { actions: { [name: string]: BackgroundAction } };

            if (actionModule.actions) {
              for (const actionName in actionModule.actions) {
                if (messageHandlers[actionName]) {
                  console.warn(`Cassie: Duplicate background action "${actionName}" from plugin "${manifest.id}". Overwriting.`);
                }
                messageHandlers[actionName] = actionModule.actions[actionName];
              }
            }
          } catch (error) {
            console.error(`Cassie: Failed to load background script for plugin "${manifest.id}" from path "${manifest.background}"`, error);
          }
        }
      }
      console.log('Cassie: Registered background actions:', Object.keys(messageHandlers));
    };

    // 4. Set up the generalized listener
    browser.runtime.onMessage.addListener((message, sender) => {
      const handler = messageHandlers[message.action];
      if (handler) {
        return handler(message, sender).catch(error => {
          console.error(`Cassie: Error in background action "${message.action}":`, error);
          return { error: error.message };
        });
      }
      console.warn(`Cassie: No handler found for action "${message.action}"`);
    });

    initialize();
  },
});