import type { BackgroundAction } from '../../core/plugin-loader';
import { browser } from 'wxt/browser';

/**
 * A map of background actions that this plugin exposes.
 * The background script will automatically discover and register these.
 */
export const actions: { [name: string]: BackgroundAction } = {
  captureVisibleTab: async (message, sender) => {
    if (!sender.tab?.windowId) {
      throw new Error('Could not determine the window to capture.');
    }
    return browser.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' });
  },
};