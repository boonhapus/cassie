import { defineBackground } from 'wxt/sandbox';
import { storage } from 'wxt/storage';
import { gradeFeatureRuleManifest } from '../plugins/grade-feature-rule/manifest';
import { featureSnapshotManifest } from '../plugins/feature-snapshot/manifest';
import type { PluginManifest } from '../core/plugin-loader';
import { browser } from 'wxt/browser';

const ALL_PLUGINS: PluginManifest[] = [gradeFeatureRuleManifest, featureSnapshotManifest];
const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

async function isPluginEnabled(pluginId: string): Promise<boolean> {
  const key = STORAGE_KEY_PREFIX + pluginId;
  const result = await storage.getItem(`local:${key}`);
  return result === true;
}

function urlMatches(plugin: PluginManifest, url: string): boolean {
  if (!plugin.urlPatterns || plugin.urlPatterns.length === 0) {
    return true;
  }
  return plugin.urlPatterns.some(pattern => {
    if (typeof pattern === 'string') return url.includes(pattern);
    return pattern.test(url);
  });
}

export default defineBackground({
  main() {
    console.log('Cassie: Background service worker started.');

    const registerPluginMetadata = async () => {
      const pluginMetadata = ALL_PLUGINS.map(({ id, name, version, description }) => ({
        id, name, version, description,
      }));
      await storage.setItem('local:plugin-metadata', pluginMetadata);
    };
    registerPluginMetadata();

    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.action === 'captureVisibleTab') {
        browser.tabs.captureVisibleTab(sender.tab?.windowId, { format: 'png' })
          .then(sendResponse)
          .catch(err => sendResponse({ error: err.message }));
        return true;
      }
      
      // New handler for getting tab details
      if (message.action === 'getTabDetails') {
        if (sender.tab) {
          sendResponse({
            url: sender.tab.url,
            width: sender.tab.width,
            height: sender.tab.height,
          });
        }
        return false;
      }

      if (message.action === 'getPluginsForUrl' && message.url) {
        const url = message.url;
        const pluginsToActivate: string[] = [];
        
        Promise.all(
          ALL_PLUGINS.map(async (plugin) => {
            const enabled = await isPluginEnabled(plugin.id);
            if (enabled && urlMatches(plugin, url)) {
              pluginsToActivate.push(plugin.id);
            }
          })
        ).then(() => {
          sendResponse(pluginsToActivate);
        });
        
        return true;
      }
    });
  },
});