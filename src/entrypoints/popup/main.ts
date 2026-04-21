import {
  type PluginManifest,
} from '../../core/plugin';
import { browser } from 'wxt/browser';
import { createLogger } from '../../core/logger';

import '@awesome.me/webawesome/dist/styles/themes/default.css';
import '@awesome.me/webawesome/dist/components/card/card.js';
import '@awesome.me/webawesome/dist/components/switch/switch.js';

const logger = createLogger('popup');
const USER_VISIBLE_CHANNELS = new Set<PluginManifest['releaseChannel']>(['public', 'beta']);

const pluginListContainer = document.getElementById('plugin-list')!;
const versionInfo = document.getElementById('version-info')!;

/**
 * Helper function to create a plugin card component.
 */
function createPluginCard(manifest: PluginManifest, enabled: boolean): HTMLElement {
  const wrapper = document.createElement('div');

  wrapper.innerHTML = `
    <wa-card class="plugin-card">
      <strong slot="header">${manifest.name}</strong>
      <span slot="header" class="card-version">${manifest.releaseChannel} v${manifest.version}</span>
      <div slot="header" class="card-description">${manifest.description}</div>
      <wa-switch slot="header" id="toggle-${manifest.id}" ${enabled ? 'checked' : ''}></wa-switch>
    </wa-card>
  `;

  const card = wrapper.firstElementChild as HTMLElement;
  const switchEl = card.querySelector('wa-switch')!;

  // Event listener for toggle
  switchEl.addEventListener('change', async (event) => {
    const newState = (switchEl as any).checked;

    try {
      await browser.runtime.sendMessage({
        type: 'TOGGLE_PLUGIN',
        payload: { pluginId: manifest.id, enabled: newState },
      });

      logger.log(
        'togglePlugin',
        `Plugin "${manifest.name}" ${newState ? 'enabled' : 'disabled'}`
      );

      switchEl.toggleAttribute('checked');
    } catch (error) {
      logger.error('togglePlugin', `Failed to toggle plugin: ${error}`);
    }
  });

  return card;
}

async function renderPluginList() {
  logger.log('renderPluginList', 'Rendering plugin list...');

  // Ask the background script for all plugins and their states
  const allPlugins: Array<{ manifest: PluginManifest; enabled: boolean }> =
    await browser.runtime.sendMessage({ type: 'GET_ALL_PLUGINS' });
  const visiblePlugins = allPlugins.filter(({ manifest }) =>
    USER_VISIBLE_CHANNELS.has(manifest.releaseChannel),
  );

  pluginListContainer.innerHTML = '';

  for (const { manifest, enabled } of visiblePlugins) {
    const card = createPluginCard(manifest, enabled);
    pluginListContainer.appendChild(card);
  }

  logger.log('renderPluginList', `Rendered ${visiblePlugins.length} plugin(s)`);
}


// Render the list as soon as the popup is opened.
document.addEventListener('DOMContentLoaded', () => {
  const manifest = browser.runtime.getManifest();
  versionInfo.textContent = `Cassie v${manifest.version}`;

  renderPluginList();
});
