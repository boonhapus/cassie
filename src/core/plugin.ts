import { type WxtStorageItem } from 'wxt/storage';
import { storage } from 'wxt/storage';
import { createLogger } from './logger';

const logger = createLogger('pluginBase');

/**
 * Defines the structure for a plugin's manifest.json file.
 */
export interface PluginManifest {
  /** Unique identifier for the plugin */
  id: string;

  /** Display name of the plugin */
  name: string;

  /** Brief description of the plugin's functionality */
  description: string;

  /** Semantic version of the plugin (e.g., "1.0.0") */
  version: string;

  /** One of: public, beta, example */
  releaseChannel: 'public' | 'beta' | 'example';

  /** Array of URL patterns (glob or regex) to match against for content script injection */
  matches?: string[];
  
  /** Relative path to the background.ts file containing background script logic */
  background?: string;

  /** Relative path to the styles.css file for plugin-specific styling */
  styles?: string;
}


/**
 * Defines the storage structure for tracking which plugins are enabled or disabled.
 */
export type PluginStates = Record<string, boolean>;
export const pluginStatesStorage: WxtStorageItem<PluginStates, any> =
  storage.defineItem('local:pluginStates', {
    defaultValue: {},
  });

  
/**
 * The abstract base class that all plugins must extend.
 * It enforces a contract for how plugins are initialized, torn down,
 * and evaluated for a given context.
 */
export abstract class PluginBase {
  public manifest: PluginManifest;
  private _enabled: boolean = false;

  /** Keep around a reference to the element so it's simpler to remove on teardown. */
  private styleElement?: HTMLStyleElement;

  constructor(manifest: PluginManifest) {
    this.manifest = manifest;
  }

  /**
   * Gets the current enabled state of the plugin.
   */
  get enabled(): boolean {
    return this._enabled;
  }

  /**
   * Sets the enabled state of the plugin and persists it to storage.
   */
  async setEnabled(enabled: boolean): Promise<void> {
    this._enabled = enabled;
    const currentStates = await pluginStatesStorage.getValue();
    await pluginStatesStorage.setValue({ ...currentStates, [this.manifest.id]: enabled });
  }

  /**
   * Loads the enabled state from storage.
   * Should be called after construction to initialize the enabled state.
   */
  async loadEnabledState(): Promise<void> {
    const states = await pluginStatesStorage.getValue();

    // Default to false (disabled) if not found in storage
    this._enabled = states[this.manifest.id] ?? false;
  }

/**
   * Helper function to test if a URL matches any of the given patterns.
   * Supports wildcard matching using asterisks (*) as wildcards.
   * All patterns are matched against the *entire* URL.
   *
   * @param url The URL to test.
   * @param patterns Array of patterns to match against the URL. Use asterisk as wildcard.
   */
  protected urlMatches(url: string, patterns?: string[]): boolean {
    if (!patterns?.length) {
      return false;
    }

    // This regex matches all special regex characters *except* the asterisk
    const escapeRegex = /[.+?^${}()|[\]\\]/g;

    return patterns.some(pattern => {
      // 1. Escape all special regex chars (except *)
      // 2. Convert all * into the regex wildcard '.*'
      const regexPattern = pattern
        .replace(escapeRegex, '\\$&')
        .replace(/\*/g, '.*');

      // 2. Create a single regex, anchored to the start (^) and end ($).
      // This ensures the *entire* URL must match the pattern.
      const regex = new RegExp(`^${regexPattern}$`);
      
      return regex.test(url);
    });
  }

  /**
   * Injects CSS styles into the page if the manifest specifies a styles file.
   * This is called automatically by the content script before initialize().
   */
  async injectStyles(): Promise<void> {
    if (!this.manifest.styles) return;

    try {
      const mod = await import(`../plugins/${this.manifest.id}/styles.css?raw`);
      const css = mod.default;

      this.styleElement = document.createElement('style');
      this.styleElement.textContent = css;
      this.styleElement.setAttribute('data-plugin', this.manifest.id);
      document.head.appendChild(this.styleElement);
    } catch (err) {
      logger.error(`Failed to inject styles for plugin "${this.manifest.name}":`, err);
    }
  }

  /**
   * Removes injected CSS styles from the page.
   * This is called automatically during teardown.
   */
  protected removeStyles(): void {
    if (this.styleElement && this.styleElement.parentNode) {
      this.styleElement.parentNode.removeChild(this.styleElement);
      this.styleElement = undefined;
    }
  }

  /**
   * Removes elements matching a given CSS selector.
   * Useful for plugin-specific cleanup during teardown.
   */
  protected removeElements(selector: string): void {
    document.querySelectorAll(selector).forEach(el => el.parentElement?.remove());
  }

  /**
   * Determines if the plugin should be activated for the given URL.
   * @param url The current page URL.
   */
  abstract shouldRunInContext(url: string): boolean;

  /**
   * Contains the logic to run when the plugin is activated.
   * This is called for every page and iFrame that's qualified by .shouldRunInContext().
   */
  abstract initialize(): Promise<void>;

  /**
   * Contains cleanup logic to run when the plugin is deactivated.
   */
  abstract teardown(): Promise<void>;
}