import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/sandbox';
import { createLogger } from '../core/logger';
import { PluginRegistry } from '../core/plugin-registry';

const logger = createLogger('background');

export default defineBackground({

  main() {
    const registry = new PluginRegistry();

    // Initialize plugin registry on startup.
    void registry.initialize();

    /**
     * Message listener for communication with other extension contexts.
     */
    browser.runtime.onMessage.addListener(async (message: any) => {
      switch (message.type) {
        case 'GET_ACTIVE_PLUGINS_FOR_CONTEXT':
          return registry.getActivePluginsForContext(message.payload.url);

        case 'GET_ALL_PLUGINS':
          return registry.getAll();

        case 'TOGGLE_PLUGIN':
          await registry.togglePlugin(message.payload.pluginId, message.payload.enabled);
          return;

        case 'RELOAD_PLUGINS':
          browser.runtime.reload();
          return;

        default:
          logger.log('onMessage', `Unknown message type: ${message.type}`);
      }
    });
  },
});
