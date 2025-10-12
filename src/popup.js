/**
 * Popup Script - Plugin Manager UI
 *
 * Manages plugin enable/disable toggles with localStorage persistence
 */

(function() {
    'use strict';

    const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

    /**
     * Get plugin manifests from content scripts
     * Since we can't directly access the registry from the popup,
     * we'll hardcode the plugin list here. In a more advanced setup,
     * this could be stored in extension storage.
     */
    const PLUGINS = [
        {
            id: 'grade-feature-rule',
            name: 'Grade Feature Rule',
            version: '1.0.0',
            description: 'Analyzes Pendo Feature rules for stability. Strong CSS selector guard Pendo data against application changes.',
            author: 'Cassie Team'
        }
        // Add more plugins here as they are created
    ];

    /**
     * Get plugin enabled state from chrome.storage
     * @param {string} pluginId - Plugin identifier
     * @returns {Promise<boolean>} Enabled state
     */
    async function getPluginEnabled(pluginId) {
        const key = STORAGE_KEY_PREFIX + pluginId;
        const result = await chrome.storage.local.get(key);

        // Default to disabled if not set (opt-in model)
        if (result[key] === undefined) {
            return false;
        }

        return result[key] === true;
    }

    /**
     * Set plugin enabled state in chrome.storage
     * @param {string} pluginId - Plugin identifier
     * @param {boolean} enabled - Enabled state
     */
    async function setPluginEnabled(pluginId, enabled) {
        const key = STORAGE_KEY_PREFIX + pluginId;
        await chrome.storage.local.set({ [key]: enabled });

        console.log(`Cassie: Plugin ${pluginId} ${enabled ? 'enabled' : 'disabled'}`);
    }

    /**
     * Create a plugin card element
     * @param {Object} plugin - Plugin manifest
     * @returns {Promise<HTMLElement>} Plugin card element
     */
    async function createPluginCard(plugin) {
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
        toggle.addEventListener('change', (e) => {
            handleToggleChange(plugin.id, e.target.checked);
        });

        return card;
    }

    /**
     * Handle toggle change event
     * @param {string} pluginId - Plugin identifier
     * @param {boolean} enabled - New enabled state
     */
    async function handleToggleChange(pluginId, enabled) {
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
    function showReloadNotification() {
        // Check if notification already exists
        if (document.querySelector('.reload-notification')) {
            return;
        }

        const notification = document.createElement('div');
        notification.className = 'reload-notification';
        notification.innerHTML = `
            <style>
                .reload-notification {
                    position: fixed;
                    bottom: 60px;
                    left: 16px;
                    right: 16px;
                    background: #667eea;
                    color: white;
                    padding: 12px 16px;
                    border-radius: 8px;
                    font-size: 13px;
                    text-align: center;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
                    animation: slideUp 0.3s ease;
                    z-index: 1000;
                }

                @keyframes slideUp {
                    from {
                        transform: translateY(20px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                .reload-notification-text {
                    margin-bottom: 8px;
                }

                .reload-button {
                    background: white;
                    color: #667eea;
                    border: none;
                    padding: 6px 16px;
                    border-radius: 4px;
                    font-size: 12px;
                    font-weight: 600;
                    cursor: pointer;
                    margin-top: 8px;
                }

                .reload-button:hover {
                    background: #f0f0f0;
                }
            </style>
            <div class="reload-notification-text">
                Reload the Pendo page to apply changes
            </div>
            <button class="reload-button">Reload Active Tab</button>
        `;

        document.body.appendChild(notification);

        // Add reload button handler
        const reloadButton = notification.querySelector('.reload-button');
        reloadButton.addEventListener('click', () => {
            // Reload the active tab
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                if (tabs[0]) {
                    chrome.tabs.reload(tabs[0].id);
                    window.close(); // Close popup after reload
                }
            });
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
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Render all plugins
     */
    async function renderPlugins() {
        const loadingEl = document.getElementById('loading');
        const listEl = document.getElementById('plugin-list');
        const emptyEl = document.getElementById('empty-state');

        // Hide loading
        loadingEl.style.display = 'none';

        if (PLUGINS.length === 0) {
            emptyEl.style.display = 'block';
            return;
        }

        // Show plugin list
        listEl.style.display = 'flex';

        // Create plugin cards (wait for all async calls)
        for (const plugin of PLUGINS) {
            const card = await createPluginCard(plugin);
            listEl.appendChild(card);
        }
    }

    /**
     * Initialize popup
     */
    function init() {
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

})();
