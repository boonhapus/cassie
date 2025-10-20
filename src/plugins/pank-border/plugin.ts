import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';

export default class PankBorder extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private borderElement: HTMLElement | null = null;

  shouldRunInContext(url: string): boolean {
    return true;
  }

  async initialize(): Promise<void> {
    this.logger.log('initialize', 'Creating top-most pank border element.');

    // Create the new div
    this.borderElement = document.createElement('div');

    // Give it a unique ID to apply styles and to find it later
    this.borderElement.id = '_cassie-plugin--border-overlay';
    
    // Give it the cassie signature glow
    this.borderElement.classList.add('_cassie-spooky-glow');

    // Add it to the page
    document.body.appendChild(this.borderElement);
  }

  async teardown(): Promise<void> {
    this.logger.log('teardown', 'Removing pank border element.');

    // If the element exists on the page, remove it
    if (this.borderElement) {
      this.borderElement.remove();
      this.borderElement = null;
    }
  }
}