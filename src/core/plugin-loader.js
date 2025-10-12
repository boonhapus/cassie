/**
 * Plugin Loader - Core Plugin System
 *
 * This module provides the foundation for a modular plugin architecture.
 * Plugins can register content scripts, styles, background tasks, and popup components.
 *
 * ARCHITECTURE PRINCIPLES:
 * 1. Each plugin is self-contained in its own directory
 * 2. Plugins declare their capabilities via a manifest
 * 3. Plugin lifecycle: register -> initialize -> activate -> deactivate -> cleanup
 * 4. Plugins communicate through events and shared state
 * 5. Core remains lightweight - plugins add functionality
 */

(function(window) {
    'use strict';

    // ====================================================
    // PLUGIN REGISTRY
    // ====================================================

    class PluginRegistry {
        constructor() {
            this.plugins = new Map();
            this.eventBus = new EventTarget();
            this.sharedState = {};
        }

        /**
         * Register a plugin with the system
         * @param {Object} pluginManifest - Plugin configuration
         * @returns {boolean} Success status
         */
        register(pluginManifest) {
            if (!this.validateManifest(pluginManifest)) {
                console.error(`Cassie: Invalid plugin manifest for ${pluginManifest.id}`);
                return false;
            }

            if (this.plugins.has(pluginManifest.id)) {
                console.warn(`Cassie: Plugin ${pluginManifest.id} already registered`);
                return false;
            }

            this.plugins.set(pluginManifest.id, {
                manifest: pluginManifest,
                state: 'registered',
                instance: null
            });

            console.log(`Cassie: Registered plugin ${pluginManifest.id}`);
            return true;
        }

        /**
         * Initialize a plugin
         * @param {string} pluginId - Plugin identifier
         * @returns {Promise<boolean>} Success status
         */
        async initialize(pluginId) {
            const plugin = this.plugins.get(pluginId);
            if (!plugin) {
                console.error(`Cassie: Plugin ${pluginId} not found`);
                return false;
            }

            if (plugin.state !== 'registered') {
                console.warn(`Cassie: Plugin ${pluginId} already initialized`);
                return false;
            }

            try {
                // Create plugin instance
                const PluginClass = plugin.manifest.class;
                plugin.instance = new PluginClass({
                    eventBus: this.eventBus,
                    sharedState: this.sharedState,
                    logger: this.createLogger(pluginId)
                });

                // Initialize plugin
                if (plugin.instance.initialize) {
                    await plugin.instance.initialize();
                }

                plugin.state = 'initialized';
                this.emit('plugin:initialized', { pluginId });
                console.log(`Cassie: Initialized plugin ${pluginId}`);
                return true;
            } catch (error) {
                console.error(`Cassie: Failed to initialize plugin ${pluginId}:`, error);
                plugin.state = 'error';
                return false;
            }
        }

        /**
         * Activate a plugin
         * @param {string} pluginId - Plugin identifier
         * @returns {Promise<boolean>} Success status
         */
        async activate(pluginId) {
            const plugin = this.plugins.get(pluginId);
            if (!plugin || plugin.state !== 'initialized') {
                console.error(`Cassie: Cannot activate plugin ${pluginId}`);
                return false;
            }

            try {
                if (plugin.instance.activate) {
                    await plugin.instance.activate();
                }

                plugin.state = 'active';
                this.emit('plugin:activated', { pluginId });
                console.log(`Cassie: Activated plugin ${pluginId}`);
                return true;
            } catch (error) {
                console.error(`Cassie: Failed to activate plugin ${pluginId}:`, error);
                return false;
            }
        }

        /**
         * Deactivate a plugin
         * @param {string} pluginId - Plugin identifier
         * @returns {Promise<boolean>} Success status
         */
        async deactivate(pluginId) {
            const plugin = this.plugins.get(pluginId);
            if (!plugin || plugin.state !== 'active') {
                return false;
            }

            try {
                if (plugin.instance.deactivate) {
                    await plugin.instance.deactivate();
                }

                plugin.state = 'initialized';
                this.emit('plugin:deactivated', { pluginId });
                console.log(`Cassie: Deactivated plugin ${pluginId}`);
                return true;
            } catch (error) {
                console.error(`Cassie: Failed to deactivate plugin ${pluginId}:`, error);
                return false;
            }
        }

        /**
         * Validate plugin manifest structure
         * @param {Object} manifest - Plugin manifest
         * @returns {boolean} Validity status
         */
        validateManifest(manifest) {
            return manifest &&
                   typeof manifest.id === 'string' &&
                   typeof manifest.name === 'string' &&
                   typeof manifest.version === 'string' &&
                   typeof manifest.class === 'function';
        }

        /**
         * Create a logger for a plugin
         * @param {string} pluginId - Plugin identifier
         * @returns {Object} Logger instance
         */
        createLogger(pluginId) {
            return {
                log: (...args) => console.log(`[Cassie:${pluginId}]`, ...args),
                warn: (...args) => console.warn(`[Cassie:${pluginId}]`, ...args),
                error: (...args) => console.error(`[Cassie:${pluginId}]`, ...args)
            };
        }

        /**
         * Emit an event to all plugins
         * @param {string} eventName - Event name
         * @param {Object} data - Event data
         */
        emit(eventName, data) {
            this.eventBus.dispatchEvent(new CustomEvent(eventName, { detail: data }));
        }

        /**
         * Get plugin by ID
         * @param {string} pluginId - Plugin identifier
         * @returns {Object|null} Plugin object or null
         */
        getPlugin(pluginId) {
            return this.plugins.get(pluginId);
        }

        /**
         * Get all plugins
         * @returns {Array} Array of plugin objects
         */
        getAllPlugins() {
            return Array.from(this.plugins.values());
        }
    }

    // ====================================================
    // BASE PLUGIN CLASS
    // ====================================================

    class BasePlugin {
        constructor(context) {
            this.context = context;
            this.eventBus = context.eventBus;
            this.sharedState = context.sharedState;
            this.logger = context.logger;
        }

        /**
         * Initialize plugin (called once)
         * Override in subclass
         */
        async initialize() {
            // Override in subclass
        }

        /**
         * Activate plugin (can be called multiple times)
         * Override in subclass
         */
        async activate() {
            // Override in subclass
        }

        /**
         * Deactivate plugin
         * Override in subclass
         */
        async deactivate() {
            // Override in subclass
        }

        /**
         * Cleanup plugin resources
         * Override in subclass
         */
        async cleanup() {
            // Override in subclass
        }

        /**
         * Check if plugin should run on current page
         * @returns {boolean} Should run status
         */
        shouldRun() {
            return true;
        }

        /**
         * Listen to an event
         * @param {string} eventName - Event name
         * @param {Function} handler - Event handler
         */
        on(eventName, handler) {
            this.eventBus.addEventListener(eventName, handler);
        }

        /**
         * Emit an event
         * @param {string} eventName - Event name
         * @param {Object} data - Event data
         */
        emit(eventName, data) {
            this.eventBus.dispatchEvent(new CustomEvent(eventName, { detail: data }));
        }
    }

    // ====================================================
    // INITIALIZE GLOBAL PLUGIN SYSTEM
    // ====================================================

    // Create global registry
    window.CassiePluginRegistry = new PluginRegistry();
    window.CassieBasePlugin = BasePlugin;

    // Export for module usage
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            PluginRegistry,
            BasePlugin
        };
    }

})(window);
