/**
 * Popup Script - Plugin Manager UI
 *
 * Manages plugin enable/disable toggles with localStorage persistence
 */

import { storage } from 'wxt/storage';
import './style.css';
import { browser } from 'wxt/browser';
import { escapeHtml } from '../../core/utils';
import { createLogger } from '../../core/logger';

const logger = createLogger('Popup');
const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description?: string;
}

/**
 * Get plugin enabled state from chrome.storage
 * @param pluginId - Plugin identifier
 * @returns Enabled state
 */
async function getPluginEnabled(pluginId: string): Promise<boolean> {
  const key = STORAGE_KEY_PREFIX + pluginId;
  const result = await browser.storage.local.get(key);

  // Default to disabled if not set (opt-in model)
  if (result[key] === undefined) {
    return false;
  }

  return result[key] === true;
}

/**
 * Set plugin enabled state in chrome.storage
 * @param pluginId - Plugin identifier
 * @param enabled - Enabled state
 */
async function setPluginEnabled(pluginId: string, enabled: boolean): Promise<void> {
  const key = STORAGE_KEY_PREFIX + pluginId;
  await browser.storage.local.set({ [key]: enabled });

  logger.log(`Plugin ${pluginId} ${enabled ? 'enabled' : 'disabled'}`);
}

/**
 * Create a plugin card element
 * @param plugin - Plugin manifest
 * @returns Plugin card element
 */
async function createPluginCard(plugin: PluginMetadata): Promise<HTMLDivElement> {
  const enabled = await getPluginEnabled(plugin.id);

  const card = document.createElement('div');
  card.className = 'plugin-card';
  card.dataset.pluginId = plugin.id;

  card.innerHTML = `
    <div class="plugin-header">
      <div class="plugin-info">
        <div class="plugin-name">${escapeHtml(plugin.name)}</div>
        <div class="plugin-version">v${escapeHtml(plugin.version)}</div>
      </div>
      <label class="toggle-switch">
        <input type="checkbox" ${enabled ? 'checked' : ''} data-plugin-id="${plugin.id}">
        <span class="toggle-slider"></span>
      </label>
    </div>
    <div class="plugin-description">
      ${escapeHtml(plugin.description || '')}
    </div>
    <div class="plugin-status ${enabled ? 'enabled' : 'disabled'}">
      ${enabled ? 'Enabled' : 'Disabled'}
    </div>
  `;

  // Add toggle event listener
  const toggle = card.querySelector('input[type="checkbox"]');
  toggle?.addEventListener('change', (e) => {
    handleToggleChange(plugin.id, (e.target as HTMLInputElement).checked);
  });

  return card;
}

/**
 * Handle toggle change event
 * @param pluginId - Plugin identifier
 * @param enabled - New enabled state
 */
async function handleToggleChange(pluginId: string, enabled: boolean): Promise<void> {
  // Update chrome.storage
  await setPluginEnabled(pluginId, enabled);

  // Update status badge
  const card = document.querySelector(`[data-plugin-id="${pluginId}"]`);
  if (card) {
    const statusBadge = card.querySelector('.plugin-status');
    if (statusBadge) {
      statusBadge.textContent = enabled ? 'Enabled' : 'Disabled';
      statusBadge.className = `plugin-status ${enabled ? 'enabled' : 'disabled'}`;
    }
  }

  // Notify user that they need to reload the page
  showReloadNotification();
}

/**
 * Show notification that page reload is needed
 */
function showReloadNotification(): void {
  // Check if notification already exists
  if (document.querySelector('.reload-notification')) {
    return;
  }

  const notification = document.createElement('div');
  notification.className = 'reload-notification';
  notification.innerHTML = `
    <div class="reload-notification-text">
      Reload the Pendo page to apply changes
    </div>
    <button class="reload-button">Reload Active Tab</button>
  `;

  document.body.appendChild(notification);

  // Add reload button handler
  const reloadButton = notification.querySelector('.reload-button');
  reloadButton?.addEventListener('click', async () => {
    // Reload the active tab
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (tabs[0] && tabs[0].id) {
      await browser.tabs.reload(tabs[0].id);
      window.close(); // Close popup after reload
    }
  });

  // Auto-remove notification after 10 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.remove();
    }
  }, 10000);
}

/**
 * Render all plugins
 */
async function renderPlugins(): Promise<void> {
  const loadingEl = document.getElementById('loading');
  const listEl = document.getElementById('plugin-list');

  const plugins = await storage.getItem<PluginMetadata[]>('local:plugin-metadata');

  // Hide loading
  if (loadingEl) {
    loadingEl.style.display = 'none';
  }

  if (!plugins || plugins.length === 0) {
    logger.log('No plugins found');
    return;
  }

  // Show plugin list
  if (listEl) {
    listEl.style.display = 'flex';

    // Create plugin cards (wait for all async calls)
    for (const plugin of plugins) {
      logger.log('Creating card for plugin:', plugin.id);
      const card = await createPluginCard(plugin);
      listEl.appendChild(card);
    }
  }
}

/**
 * Initialize popup
 */
function init(): void {
  logger.log('Popup initializing...');

  // Small delay to ensure smooth rendering
  setTimeout(() => {
    renderPlugins();
  }, 300);
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}