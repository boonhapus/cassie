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
import type { browser } from 'wxt/browser';

export type BackgroundAction = (
  message: any,
  sender: browser.runtime.MessageSender
) => Promise<any>;

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  urlPatterns?: (string | RegExp)[];
  settings?: {
    enabled?: boolean;
  };
  class: new (context: PluginContext) => BasePlugin;
  styles?: string[];
  background?: string; // The path to the background script
}

export interface PluginContext {
  eventBus: EventTarget;
  sharedState: Record<string, any>;
  logger: Logger;
}

export interface Logger {
  log(...args: any[]): void;
  warn(...args: any[]): void;
  error(...args: any[]): void;
}

interface PluginEntry {
  manifest: PluginManifest;
  state: 'registered' | 'initialized' | 'active' | 'error';
  instance: BasePlugin | null;
}

// ====================================================
// PLUGIN REGISTRY
// ====================================================

export class PluginRegistry {
  private plugins: Map<string, PluginEntry>;
  public eventBus: EventTarget;
  public sharedState: Record<string, any>;

  constructor() {
    this.plugins = new Map();
    this.eventBus = new EventTarget();
    this.sharedState = {};
  }

  /**
   * Register a plugin with the system
   * @param pluginManifest - Plugin configuration
   * @returns Success status
   */
  register(pluginManifest: PluginManifest): boolean {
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
      instance: null,
    });

    console.log(`Cassie: Registered plugin ${pluginManifest.id}`);
    return true;
  }

  /**
   * Initialize a plugin
   * @param pluginId - Plugin identifier
   * @returns Success status
   */
  async initialize(pluginId: string): Promise<boolean> {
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
        logger: this.createLogger(pluginId),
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
   * @param pluginId - Plugin identifier
   * @returns Success status
   */
  async activate(pluginId: string): Promise<boolean> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || plugin.state !== 'initialized') {
      console.error(`Cassie: Cannot activate plugin ${pluginId}`);
      return false;
    }

    try {
      // Inject styles before activating
      if (plugin.manifest.styles) {
        plugin.manifest.styles.forEach(stylePath => {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.type = 'text/css';
          link.href = chrome.runtime.getURL(stylePath);
          // Add a data attribute to easily find and remove it later
          link.dataset.cassiePluginId = pluginId;
          document.head.appendChild(link);
        });
      }

      if (plugin.instance?.activate) {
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
   * @param pluginId - Plugin identifier
   * @returns Success status
   */
  async deactivate(pluginId: string): Promise<boolean> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin || plugin.state !== 'active') {
      return false;
    }

    try {
      if (plugin.instance?.deactivate) {
        await plugin.instance.deactivate();
      }

      // Remove injected stylesheets
      document.querySelectorAll(`link[data-cassie-plugin-id="${pluginId}"]`)
        .forEach(link => link.remove());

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
   * @param manifest - Plugin manifest
   * @returns Validity status
   */
  private validateManifest(manifest: PluginManifest): boolean {
    return (
      manifest &&
      typeof manifest.id === 'string' &&
      typeof manifest.name === 'string' &&
      typeof manifest.version === 'string' &&
      typeof manifest.class === 'function'
    );
  }

  /**
   * Create a logger for a plugin
   * @param pluginId - Plugin identifier
   * @returns Logger instance
   */
  private createLogger(pluginId: string): Logger {
    return {
      log: (...args: any[]) => console.log(`[Cassie:${pluginId}]`, ...args),
      warn: (...args: any[]) => console.warn(`[Cassie:${pluginId}]`, ...args),
      error: (...args: any[]) => console.error(`[Cassie:${pluginId}]`, ...args),
    };
  }

  /**
   * Emit an event to all plugins
   * @param eventName - Event name
   * @param data - Event data
   */
  emit(eventName: string, data: any): void {
    this.eventBus.dispatchEvent(new CustomEvent(eventName, { detail: data }));
  }

  /**
   * Get plugin by ID
   * @param pluginId - Plugin identifier
   * @returns Plugin object or null
   */
  getPlugin(pluginId: string): PluginEntry | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Get all plugins
   * @returns Array of plugin objects
   */
  getAllPlugins(): PluginEntry[] {
    return Array.from(this.plugins.values());
  }
}

// ====================================================
// BASE PLUGIN CLASS
// ====================================================

export abstract class BasePlugin {
  protected context: PluginContext;
  protected eventBus: EventTarget;
  protected sharedState: Record<string, any>;
  protected logger: Logger;

  constructor(context: PluginContext) {
    this.context = context;
    this.eventBus = context.eventBus;
    this.sharedState = context.sharedState;
    this.logger = context.logger;
  }

  /**
   * Initialize plugin (called once)
   * Override in subclass
   */
  async initialize(): Promise<void> {
    // Override in subclass
  }

  /**
   * Activate plugin (can be called multiple times)
   * Override in subclass
   */
  async activate(): Promise<void> {
    // Override in subclass
  }

  /**
   * Deactivate plugin
   * Override in subclass
   */
  async deactivate(): Promise<void> {
    // Override in subclass
  }

  /**
   * Cleanup plugin resources
   * Override in subclass
   */
  async cleanup(): Promise<void> {
    // Override in subclass
  }

  /**
   * Check if plugin should run on current page
   * @returns Should run status
   */
  shouldRun(): boolean {
    return true;
  }

  /**
   * Listen to an event
   * @param eventName - Event name
   * @param handler - Event handler
   */
  on(eventName: string, handler: EventListener): void {
    this.eventBus.addEventListener(eventName, handler);
  }

  /**
   * Emit an event
   * @param eventName - Event name
   * @param data - Event data
   */
  emit(eventName: string, data: any): void {
    this.eventBus.dispatchEvent(new CustomEvent(eventName, { detail: data }));
  }
}

// Create global registry instance
let globalRegistry: PluginRegistry;

export function getRegistry(): PluginRegistry {
  if (!globalRegistry) {
    globalRegistry = new PluginRegistry();
  }
  return globalRegistry;
}
