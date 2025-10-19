import {
  type PluginManifest,
  PluginBase,
} from './plugin';
import { createLogger } from './logger';

const logger = createLogger('PluginRegistry');

/**
 * Manages the lifecycle and state of all plugins in the extension.
 * Handles plugin discovery, instantiation, and enabled/disabled state.
 */
export class PluginRegistry {
  // Map of all discovered plugin instances (regardless of enabled state)
  private plugins = new Map<string, PluginBase>();

  /**
   * Discovers all plugin manifests in the src/plugins directory using Vite's glob import.
   */
  private async discoverPlugins(): Promise<PluginManifest[]> {
    const manifestModules = import.meta.glob<{ default: PluginManifest }>(
      '../plugins/*/manifest.json',
      { eager: true },
    );
    return Object.values(manifestModules).map(m => m.default);
  }

  /**
   * Instantiates a plugin and loads its enabled state.
   */
  private async createPlugin(manifest: PluginManifest): Promise<PluginBase | null> {
    try {
      if (manifest.id === 'example-pank-border') {
        return null;
      }

      const module = await import(`../plugins/${manifest.id}/plugin.ts`);
      const PluginClass = module.default;
      const plugin: PluginBase = new PluginClass(manifest);

      // Load the enabled state from storage (defaults to false)
      await plugin.loadEnabledState();

      // Initialize background plugins if they're enabled
      if (manifest.background && plugin.enabled) {
        await plugin.initialize();
      }

      return plugin;
    } catch (err) {
      logger.error('createPlugin', `Failed to create plugin "${manifest.name}":`, err);
      return null;
    }
  }

  /**
   * Initializes the plugin registry on extension startup.
   * Discovers and instantiates all plugins, regardless of enabled state.
   */
  async initialize(): Promise<void> {
    const manifests = await this.discoverPlugins();

    // Clear any existing plugins
    this.plugins.clear();

    for (const manifest of manifests) {
      const plugin = await this.createPlugin(manifest);

      if (plugin) {
        this.plugins.set(manifest.id, plugin);
      }
    }

    logger.log('initialize', `Initialized registry with ${this.plugins.size} plugins`);
  }

  /**
   * Returns a list of plugin manifests that should run in the given URL context.
   */
  getActivePluginsForContext(url: string): PluginManifest[] {
    const results: PluginManifest[] = [];

    for (const plugin of this.plugins.values()) {
      if (plugin.enabled && plugin.shouldRunInContext(url)) {
        results.push(plugin.manifest);
      }
    }

    return results;
  }

  /**
   * Returns all plugin manifests with their enabled states.
   */
  getAll(): Array<{ manifest: PluginManifest; enabled: boolean }> {
    const results: Array<{ manifest: PluginManifest; enabled: boolean }> = [];

    for (const plugin of this.plugins.values()) {
      results.push({
        manifest: plugin.manifest,
        enabled: plugin.enabled,
      });
    }

    return results;
  }

  /**
   * Updates the enabled/disabled state for a plugin.
   */
  async togglePlugin(pluginId: string, enabled: boolean): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (plugin) {
      await plugin.setEnabled(enabled);
    }
  }
}
