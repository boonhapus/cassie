/**
 * Feature Snapshot Plugin
 *
 * Captures screenshots of the Pendo Designer viewport with feature information.
 * Adds a camera button next to the "Reselect" button to trigger the snapshot.
 */

import { BasePlugin, PluginContext } from '../../core/plugin-loader';
import { escapeHtml } from '../../core/utils';

// Selectors for Pendo Designer elements
const RESELECT_BUTTON_SELECTOR = 'button[data-cy="element-chooser-retag-button"]';
const DESIGNER_CONTAINER_SELECTOR = '#pendo-designer-container, #index-page';
const SETTINGS_PANEL_SELECTOR = '#app.settings-panel, .settings-panel';

// Alternative detection: Check if we're in the designer app iframe
const DESIGNER_APP_URL_PATTERN = /\/in-app-designer\/.*\/app\//;

interface FeatureInfo {
  featureName: string;
  pageName: string;
  pageUrl: string;
  selectorRule: string;
  viewportSize: {
    width: number;
    height: number;
  };
}

/**
 * Feature Snapshot Plugin Class
 */
export class FeatureSnapshotPlugin extends BasePlugin {
  private cameraButton: HTMLElement | null = null;
  private observer: MutationObserver | null = null;
  private handleCameraClickBound?: () => void;
  private designerActive: boolean = false;

  constructor(context: PluginContext) {
    super(context);
  }

  /**
   * Initialize plugin
   */
  async initialize(): Promise<void> {
    this.logger.log('Initializing Feature Snapshot plugin');
    this.handleCameraClickBound = this.handleCameraClick.bind(this);
  }

  /**
   * Activate plugin
   */
  async activate(): Promise<void> {
    this.logger.log('Activating Feature Snapshot plugin');
    this.logger.log('Current URL:', window.location.href);
    this.logger.log('Document title:', document.title);

    // Debug: Check for designer elements
    const designerContainer = document.getElementById('pendo-designer-container');
    const reselectButton = document.querySelector(RESELECT_BUTTON_SELECTOR);
    this.logger.log('Designer container found:', !!designerContainer);
    this.logger.log('Reselect button found:', !!reselectButton);

    // Check if designer is already present
    if (this.isDesignerPresent()) {
      this.logger.log('Designer detected on activation');
      this.designerActive = true;
      this.addCameraButton();
    } else {
      this.logger.log('Designer not detected on activation, will watch for it');
    }

    // Watch for designer container to appear/disappear
    this.observer = new MutationObserver((mutations) => {
      const designerPresent = this.isDesignerPresent();

      if (designerPresent && !this.designerActive) {
        // Designer just appeared
        this.logger.log('Designer appeared');
        this.designerActive = true;
        this.addCameraButton();
      } else if (!designerPresent && this.designerActive) {
        // Designer disappeared
        this.logger.log('Designer disappeared');
        this.designerActive = false;
        this.removeCameraButton();
      } else if (designerPresent && this.designerActive && !this.cameraButton) {
        // Designer is present but button is missing - reattach
        this.addCameraButton();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    this.emit('feature-snapshot:activated', {});
  }

  /**
   * Deactivate plugin
   */
  async deactivate(): Promise<void> {
    this.logger.log('Deactivating Feature Snapshot plugin');

    // Remove camera button
    this.removeCameraButton();

    // Disconnect observer
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.emit('feature-snapshot:deactivated', {});
  }

  /**
   * Check if plugin should run on current page
   */
  shouldRun(): boolean {
    // Always return true - we use isDesignerPresent() for actual detection
    return true;
  }

  /**
   * Check if the Pendo Designer container is present in the DOM
   * Or if we're in the designer app iframe
   */
  private isDesignerPresent(): boolean {
    // Check for traditional designer container
    if (document.getElementById('pendo-designer-container')) {
      return true;
    }

    // Check if we're in the designer app iframe (embedded mode)
    if (DESIGNER_APP_URL_PATTERN.test(window.location.href)) {
      // Look for the app root element that indicates designer is loaded
      const appRoot = document.getElementById('app') || document.querySelector('[data-reactroot]') || document.querySelector('.designer-app');
      return appRoot !== null;
    }

    return false;
  }

  /**
   * Remove camera button
   */
  private removeCameraButton(): void {
    if (this.cameraButton) {
      this.cameraButton.remove();
      this.cameraButton = null;
      this.logger.log('Camera button removed');
    }
  }

  /**
   * Add camera button next to the Reselect button
   */
  private addCameraButton(): void {
    if (!this.isDesignerPresent()) {
      this.logger.warn('Cannot add camera button: designer not present');
      return;
    }

    // Find the Reselect button
    const reselectButton = document.querySelector(RESELECT_BUTTON_SELECTOR);
    if (!reselectButton) {
      this.logger.warn('Cannot add camera button: Reselect button not found');
      this.logger.log('Searching for alternative button locations...');
      // Debug: List all buttons with data-cy attributes
      const allButtons = document.querySelectorAll('button[data-cy]');
      this.logger.log(`Found ${allButtons.length} buttons with data-cy attributes`);
      allButtons.forEach((btn) => {
        this.logger.log(`  - ${btn.getAttribute('data-cy')}`);
      });
      return;
    }

    if (this.cameraButton) {
      this.logger.log('Camera button already exists, skipping');
      return;
    }

    // Create camera button
    const button = document.createElement('button');
    button.className = 'pendo-button pendo-button--secondary pendo-button--medium app has-prefix-icon cassie-camera-button';
    button.setAttribute('data-cassie-snapshot', 'true');
    button.setAttribute('title', 'Capture Feature Snapshot');
    button.innerHTML = `
      <i class="pendo-icon pendo-icon__camera icon-prefix cassie-camera-icon">
        ${this.getCameraSvg()}
      </i>
      <span>Snapshot</span>
    `;

    // Add click handler
    if (this.handleCameraClickBound) {
      button.addEventListener('click', this.handleCameraClickBound);
    }

    // Insert button after Reselect button
    reselectButton.parentElement?.insertBefore(button, reselectButton.nextSibling);
    this.cameraButton = button;

    this.logger.log('Camera button added');
  }

  /**
   * Get camera icon SVG
   */
  private getCameraSvg(): string {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="feather feather-camera pendo-icon__content" aria-label="camera" aria-hidden="true" display="block">
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
        <circle cx="12" cy="13" r="4"></circle>
      </svg>
    `;
  }

  /**
   * Handle camera button click
   */
  private async handleCameraClick(): Promise<void> {
    this.logger.log('Camera button clicked');

    try {
      // Collect feature information
      const featureInfo = await this.collectFeatureInfo();

      // Hide the designer overlay temporarily
      await this.hideDesignerOverlay();

      // Wait a brief moment for DOM to update
      await this.delay(100);

      // Capture the screenshot
      await this.captureScreenshot(featureInfo);

      // Restore the designer overlay
      await this.showDesignerOverlay();
    } catch (error) {
      this.logger.error('Failed to capture snapshot:', error);
      alert('Failed to capture snapshot. Please try again.');
    }
  }

  /**
   * Collect feature information from the Pendo Designer
   */
  private async collectFeatureInfo(): Promise<FeatureInfo> {
    const featureName = this.getFeatureName();
    const pageName = this.getPageName();
    const pageUrl = this.getPageUrl();
    const selectorRule = this.getSelectorRule();
    const viewportSize = this.getViewportSize();

    return {
      featureName,
      pageName,
      pageUrl,
      selectorRule,
      viewportSize,
    };
  }

  /**
   * Get feature name from the designer
   */
  private getFeatureName(): string {
    const input = document.querySelector('input[data-cy="feature-name"]') as HTMLInputElement;
    return input?.value || 'Unnamed Feature';
  }

  /**
   * Get page name from the designer
   */
  private getPageName(): string {
    // Try to find page name in the designer
    const titleElement = document.querySelector('.title-text, .pendo-modal__title');
    return titleElement?.textContent?.trim() || 'Unknown Page';
  }

  /**
   * Get current page URL
   */
  private getPageUrl(): string {
    // The designer is in an iframe context, try to get the target application URL
    try {
      const targetFrame = document.querySelector('iframe') as HTMLIFrameElement;
      if (targetFrame && targetFrame.contentWindow) {
        return targetFrame.contentWindow.location.href;
      }
    } catch (e) {
      // Cross-origin iframe, can't access
    }
    return window.location.href;
  }

  /**
   * Get CSS selector rule
   */
  private getSelectorRule(): string {
    // Look for the selector in the rule builder
    const selectorDisplay = document.querySelector(
      '.pendo-radio__selected-details-content, .cassie-selector-container code',
    );
    if (selectorDisplay) {
      return selectorDisplay.textContent?.trim() || 'No selector found';
    }

    // Fallback to the element chooser selector
    const elementChooser = document.querySelector('.element-chooser .preview__selector');
    return elementChooser?.textContent?.trim() || 'No selector found';
  }

  /**
   * Get viewport size
   */
  private getViewportSize(): { width: number; height: number } {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
    };
  }

  /**
   * Hide the Pendo Designer overlay
   */
  private async hideDesignerOverlay(): Promise<void> {
    const designerContainer = document.querySelector(DESIGNER_CONTAINER_SELECTOR) as HTMLElement;
    const settingsPanel = document.querySelector(SETTINGS_PANEL_SELECTOR) as HTMLElement;

    if (designerContainer) {
      designerContainer.style.setProperty('display', 'none', 'important');
    }

    if (settingsPanel) {
      settingsPanel.style.setProperty('display', 'none', 'important');
    }
  }

  /**
   * Show the Pendo Designer overlay
   */
  private async showDesignerOverlay(): Promise<void> {
    const designerContainer = document.querySelector(DESIGNER_CONTAINER_SELECTOR) as HTMLElement;
    const settingsPanel = document.querySelector(SETTINGS_PANEL_SELECTOR) as HTMLElement;

    if (designerContainer) {
      designerContainer.style.removeProperty('display');
    }

    if (settingsPanel) {
      settingsPanel.style.removeProperty('display');
    }
  }

  /**
   * Capture screenshot and generate download
   */
  private async captureScreenshot(featureInfo: FeatureInfo): Promise<void> {
    // Use html2canvas to capture the viewport
    try {
      // Dynamically import html2canvas
      const html2canvas = await this.loadHtml2Canvas();

      // Capture the entire document body (minus the hidden designer)
      const canvas = await html2canvas(document.body, {
        allowTaint: true,
        useCORS: true,
        logging: false,
        width: window.innerWidth,
        height: window.innerHeight,
        x: window.scrollX,
        y: window.scrollY,
      });

      // Create a new canvas with additional space for the info overlay
      const infoHeight = 120;
      const finalCanvas = document.createElement('canvas');
      finalCanvas.width = canvas.width;
      finalCanvas.height = canvas.height + infoHeight;

      const ctx = finalCanvas.getContext('2d');
      if (!ctx) {
        throw new Error('Failed to get canvas context');
      }

      // Fill background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

      // Draw the screenshot
      ctx.drawImage(canvas, 0, infoHeight);

      // Draw info overlay at the top
      this.drawInfoOverlay(ctx, featureInfo, finalCanvas.width, infoHeight);

      // Convert to blob and download
      finalCanvas.toBlob((blob) => {
        if (!blob) {
          throw new Error('Failed to create image blob');
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `pendo-feature-${this.sanitizeFilename(featureInfo.featureName)}-${Date.now()}.png`;
        link.click();

        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 100);
      }, 'image/png');
    } catch (error) {
      this.logger.error('Screenshot capture failed:', error);
      throw error;
    }
  }

  /**
   * Draw information overlay on the canvas
   */
  private drawInfoOverlay(
    ctx: CanvasRenderingContext2D,
    featureInfo: FeatureInfo,
    width: number,
    height: number,
  ): void {
    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#ff4876');
    gradient.addColorStop(1, '#e63d67');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Text styling
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'top';

    // Feature name (large)
    ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`Feature: ${featureInfo.featureName}`, 20, 15);

    // Page info
    ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`Page: ${featureInfo.pageName}`, 20, 42);

    // URL
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const urlText = `URL: ${featureInfo.pageUrl}`;
    const maxUrlWidth = width - 40;
    const truncatedUrl = this.truncateText(ctx, urlText, maxUrlWidth);
    ctx.fillText(truncatedUrl, 20, 62);

    // Selector
    ctx.font = '11px "SF Mono", Monaco, "Cascadia Code", monospace';
    const selectorText = `Selector: ${featureInfo.selectorRule}`;
    const truncatedSelector = this.truncateText(ctx, selectorText, maxUrlWidth);
    ctx.fillText(truncatedSelector, 20, 80);

    // Viewport size
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`Viewport: ${featureInfo.viewportSize.width}×${featureInfo.viewportSize.height}`, 20, 98);

    // Cassie branding (small, bottom right)
    ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.textAlign = 'right';
    ctx.fillText('Generated by Cassie', width - 20, height - 15);
  }

  /**
   * Truncate text to fit within width
   */
  private truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
    const metrics = ctx.measureText(text);
    if (metrics.width <= maxWidth) {
      return text;
    }

    let truncated = text;
    while (truncated.length > 0 && ctx.measureText(truncated + '...').width > maxWidth) {
      truncated = truncated.slice(0, -1);
    }
    return truncated + '...';
  }

  /**
   * Sanitize filename
   */
  private sanitizeFilename(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Load html2canvas library
   */
  private async loadHtml2Canvas(): Promise<any> {
    // Check if already loaded
    if ((window as any).html2canvas) {
      return (window as any).html2canvas;
    }

    // Load from CDN
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      script.onload = () => {
        resolve((window as any).html2canvas);
      };
      script.onerror = () => {
        reject(new Error('Failed to load html2canvas library'));
      };
      document.head.appendChild(script);
    });
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
