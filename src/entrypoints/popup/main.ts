/**
 * Popup Script - Plugin Manager UI
 *
 * Manages plugin enable/disable toggles with localStorage persistence
 */

import './style.css';
import { browser } from 'wxt/browser';

const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

interface PluginInfo {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
}

/**
 * Get plugin manifests from content scripts
 * Since we can't directly access the registry from the popup,
 * we'll hardcode the plugin list here. In a more advanced setup,
 * this could be stored in extension storage.
 */
const PLUGINS: PluginInfo[] = [
  {
    id: 'grade-feature-rule',
    name: 'Grade Feature Rules',
    version: '1.0.0',
    description:
      'Analyzes Pendo Feature rules for stability. Strong CSS selectors guard Pendo data against application changes.',
    author: 'Cassie Team',
  },
  // Add more plugins here as they are created
];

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

  console.log(`Cassie: Plugin ${pluginId} ${enabled ? 'enabled' : 'disabled'}`);
}

/**
 * Create a plugin card element
 * @param plugin - Plugin manifest
 * @returns Plugin card element
 */
async function createPluginCard(plugin: PluginInfo): Promise<HTMLDivElement> {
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
      ${escapeHtml(plugin.description)}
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
 * Escape HTML to prevent XSS
 * @param text - Text to escape
 * @returns Escaped text
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Render all plugins
 */
async function renderPlugins(): Promise<void> {
  console.log('Cassie: renderPlugins called');
  const loadingEl = document.getElementById('loading');
  const listEl = document.getElementById('plugin-list');

  console.log('Cassie: loadingEl:', loadingEl);
  console.log('Cassie: listEl:', listEl);
  console.log('Cassie: PLUGINS:', PLUGINS);

  // Hide loading
  if (loadingEl) {
    loadingEl.style.display = 'none';
  }

  if (PLUGINS.length === 0) {
    console.log('Cassie: No plugins found');
    return;
  }

  // Show plugin list
  if (listEl) {
    listEl.style.display = 'flex';
    console.log('Cassie: Plugin list displayed');

    // Create plugin cards (wait for all async calls)
    for (const plugin of PLUGINS) {
      console.log('Cassie: Creating card for plugin:', plugin.id);
      const card = await createPluginCard(plugin);
      listEl.appendChild(card);
      console.log('Cassie: Card appended for plugin:', plugin.id);
    }
  }
  console.log('Cassie: renderPlugins complete');
}

/**
 * Initialize popup
 */
function init(): void {
  console.log('Cassie: Popup initializing...');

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
