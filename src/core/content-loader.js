/**
 * Content Script Loader
 *
 * Main entry point for content scripts. Initializes the plugin system
 * and loads all registered plugins.
 */

(function() {
    'use strict';

    console.log('Cassie: Content script loader starting...');

    /**
     * Storage key prefix for plugin enabled state
     */
    const STORAGE_KEY_PREFIX = 'cassie_plugin_enabled_';

    /**
     * Check if plugin is enabled via chrome.storage
     * @param {string} pluginId - Plugin identifier
     * @returns {Promise<boolean>} Enabled state
     */
    async function isPluginEnabled(pluginId) {
        const key = STORAGE_KEY_PREFIX + pluginId;

        try {
            const result = await chrome.storage.local.get(key);

            // Default to disabled if not set (opt-in model)
            if (result[key] === undefined) {
                return false;
            }

            return result[key] === true;
        } catch (error) {
            console.warn(`Cassie: Could not read storage for ${pluginId}, defaulting to disabled:`, error);
            return false;
        }
    }

    /**
     * Initialize all registered plugins
     */
    async function initializePlugins() {
        const registry = window.CassiePluginRegistry;

        if (!registry) {
            console.error('Cassie: Plugin registry not found');
            return;
        }

        const plugins = registry.getAllPlugins();
        console.log(`Cassie: Found ${plugins.length} registered plugins`);

        // Initialize all plugins
        for (const plugin of plugins) {
            const { manifest } = plugin;

            // Check if plugin is enabled via chrome.storage (user preference)
            const enabled = await isPluginEnabled(manifest.id);
            if (!enabled) {
                console.log(`Cassie: Skipping plugin ${manifest.id} (disabled by user)`);
                continue;
            }

            // Check if plugin should run on this page
            if (manifest.urlPatterns && manifest.urlPatterns.length > 0) {
                const currentUrl = window.location.href;
                const shouldRun = manifest.urlPatterns.some(pattern => {
                    if (pattern instanceof RegExp) {
                        return pattern.test(currentUrl);
                    }
                    return currentUrl.includes(pattern);
                });

                if (!shouldRun) {
                    console.log(`Cassie: Skipping plugin ${manifest.id} (URL pattern mismatch)`);
                    continue;
                }
            }

            // Check if plugin is enabled in settings
            if (manifest.settings && manifest.settings.enabled === false) {
                console.log(`Cassie: Skipping plugin ${manifest.id} (disabled in settings)`);
                continue;
            }

            // Initialize and activate plugin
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

    /**
     * Wait for page to be ready
     */
    function onReady(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback);
        } else {
            callback();
        }
    }

    // Start when DOM is ready
    onReady(() => {
        console.log('Cassie: DOM ready, initializing plugins...');
        initializePlugins().catch(error => {
            console.error('Cassie: Failed to initialize plugins:', error);
        });
    });

})();
