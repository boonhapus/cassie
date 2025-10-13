import { BasePlugin, PluginContext } from '../../core/plugin-loader';
import { browser } from 'wxt/browser';

const RESELECT_BUTTON_SELECTOR = 'button[data-cy="element-chooser-retag-button"]';

// Selectors for gathering details for the screenshot overlay
const FEATURE_NAME_SELECTOR = 'input[data-cy="feature-name"]';
const PAGE_LOCATION_SELECTOR = '[data-cy="page-selection"] .is-checked .pendo-radio__label';
const FEATURE_SELECTOR_RULE_SELECTOR = '.pendo-radio__selected-details-content';

interface FeatureInfo {
  featureName: string;
  pendoPage: string;
  selectorRule: string;
  currentUrl: string;
  viewportSize: string;
  timestamp: string;
}

export class FeatureSnapshotPlugin extends BasePlugin {
  private cameraButton: HTMLElement | null = null;
  private observer: MutationObserver | null = null;
  private handleCameraClickBound?: () => void;
  private isCapturing: boolean = false;

  constructor(context: PluginContext) {
    super(context);
  }

  async initialize(): Promise<void> {
    this.logger.log('Initializing...');
    this.handleCameraClickBound = this.handleCameraClick.bind(this);
  }

  async activate(): Promise<void> {
    // Rely on the observer to correctly identify the presence of the reselect button
    // within the designer iframe, rather than checking window.location here directly.
    // This allows the script to run in the correct context where the button exists.
    this.logger.log('Activating and starting observer in this frame...');
    this.startObserver();
  }

  async deactivate(): Promise<void> {
    this.logger.log('Deactivating.');
    this.stopObserver();
    this.removeCameraButton();
  }

  private startObserver(): void {
    if (this.observer) return;

    this.observer = new MutationObserver(() => {
      // Don't do anything if a screenshot is in progress.
      if (this.isCapturing) {
        return;
      }

      const reselectButton = document.querySelector(RESELECT_BUTTON_SELECTOR);

      // If the target button exists and our button doesn't, add it.
      if (reselectButton && !this.cameraButton) {
        this.addCameraButton(reselectButton);
      } 
      // If the target button is gone from this frame, our button should be too.
      else if (!reselectButton && this.cameraButton) {
        this.removeCameraButton();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
    
    // Check once on activation in case the button is already on the page.
    const initialButton = document.querySelector(RESELECT_BUTTON_SELECTOR);
    if (initialButton) {
      this.addCameraButton(initialButton);
    }
  }

  private stopObserver(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  private removeCameraButton(): void {
    if (this.cameraButton) {
      this.cameraButton.remove();
      this.cameraButton = null;
      this.logger.log('Camera button removed.');
    }
  }

  private addCameraButton(reselectButton: Element): void {
    if (this.cameraButton) return;

    this.logger.log('Reselect button found. Adding camera button.');
    const button = document.createElement('button');
    button.className = 'pendo-button pendo-button--secondary pendo-button--medium app has-prefix-icon cassie-camera-button';
    button.setAttribute('data-cassie-snapshot', 'true');
    button.setAttribute('title', 'Capture Feature Snapshot');
    button.innerHTML = `
      <i class="pendo-icon pendo-icon__camera icon-prefix cassie-camera-icon">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
          <circle cx="12" cy="13" r="4"></circle>
        </svg>
      </i>
      <span>Snapshot</span>
    `;
    if (this.handleCameraClickBound) {
      button.addEventListener('click', this.handleCameraClickBound);
    }
    reselectButton.parentElement?.insertBefore(button, reselectButton.nextSibling);
    this.cameraButton = button;
  }
  
  private async handleCameraClick(): Promise<void> {
    if (this.isCapturing) return;
    this.isCapturing = true;

    try {
      const featureInfo = await this.collectFeatureInfo();
      await this.hideDesignerOverlay();
      await this.delay(300); // Give the DOM a moment to settle after hiding elements
      await this.captureAndDownload(featureInfo);
    } catch (error) {
      this.logger.error('Failed to capture snapshot:', error);
      alert('Failed to capture snapshot.');
    } finally {
      await this.showDesignerOverlay();
      this.isCapturing = false;
    }
  }

  private async collectFeatureInfo(): Promise<FeatureInfo> {
    const getElementText = (selector: string) => document.querySelector(selector)?.textContent?.trim() || 'N/A';
    
    // Get details from the background script to avoid cross-origin errors
    const tabDetails = await browser.runtime.sendMessage({ action: 'getTabDetails' });
    
    return {
        featureName: (document.querySelector(FEATURE_NAME_SELECTOR) as HTMLInputElement)?.value || 'N/A',
        pendoPage: getElementText(PAGE_LOCATION_SELECTOR),
        selectorRule: getElementText(FEATURE_SELECTOR_RULE_SELECTOR),
        currentUrl: tabDetails.url || 'N/A',
        viewportSize: `${tabDetails.width} x ${tabDetails.height}`,
        timestamp: new Date().toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' }),
    };
  }

  private async hideDesignerOverlay(): Promise<void> {
    // Select all known Pendo UI elements that form the designer's "frame" or overlay
    // and hide them. Using !important to override Pendo's own styles.
    document.querySelectorAll(
      '[data-v-app], ' + // Main Vue app elements
      '[data-cy="designer-header"], ' + // Pendo designer header
      '[data-cy="designer-footer"], ' + // Pendo designer footer
      '[data-cy="designer-right-panel"], ' + // Pendo designer right panel (e.g., Notifications)
      '.pendo-designer-overlay-sidebar, ' + // Left sidebar
      'div[class*="pendo-overlay-container"], ' + // General overlay containers
      '.pendo-badge-container, ' + // Floating badges
      '.pendo-alert, ' + // Any alert messages (like "Unsaved changes")
      '.cassie-camera-button' // Our own button
    ).forEach(el => {
        (el as HTMLElement).style.setProperty('display', 'none', 'important');
    });

    // Also remove any highlighting or outlines Pendo might add to elements being tagged
    document.querySelectorAll('[data-pendo-highlight], [data-pendo-guide-highlight], [data-pendo-tag-highlight]').forEach(el => {
        (el as HTMLElement).style.setProperty('outline', 'none', 'important');
        (el as HTMLElement).style.setProperty('box-shadow', 'none', 'important');
    });

    // Hide any general borders that might be around the iframe body or root elements
    document.body.style.setProperty('border', 'none', 'important');
    document.body.style.setProperty('box-shadow', 'none', 'important');
    document.documentElement.style.setProperty('border', 'none', 'important');
    document.documentElement.style.setProperty('box-shadow', 'none', 'important');
  }

  private async showDesignerOverlay(): Promise<void> {
    // Restore visibility of hidden Pendo UI elements
    document.querySelectorAll(
      '[data-v-app], ' +
      '[data-cy="designer-header"], ' +
      '[data-cy="designer-footer"], ' +
      '[data-cy="designer-right-panel"], ' +
      '.pendo-designer-overlay-sidebar, ' +
      'div[class*="pendo-overlay-container"], ' +
      '.pendo-badge-container, ' +
      '.pendo-alert, ' +
      '.cassie-camera-button'
    ).forEach(el => {
        (el as HTMLElement).style.setProperty('display', '', 'important'); // Restore to default display
    });

    // Restore any outlines/shadows (though generally Pendo re-applies these)
    document.querySelectorAll('[data-pendo-highlight], [data-pendo-guide-highlight], [data-pendo-tag-highlight]').forEach(el => {
        (el as HTMLElement).style.removeProperty('outline', 'important');
        (el as HTMLElement).style.removeProperty('box-shadow', 'important');
    });

    document.body.style.removeProperty('border', 'important');
    document.body.style.removeProperty('box-shadow', 'important');
    document.documentElement.style.removeProperty('border', 'important');
    document.documentElement.style.removeProperty('box-shadow', 'important');
  }
  
  private async captureAndDownload(featureInfo: FeatureInfo): Promise<void> {
    try {
      const dataUrl = await browser.runtime.sendMessage({ action: 'captureVisibleTab' });
      if (dataUrl?.error) throw new Error(dataUrl.error);
      if (!dataUrl) throw new Error('No data URL received from background script.');
      
      const image = new Image();
      image.onload = () => {
          const infoHeight = 150;
          const finalCanvas = document.createElement('canvas');
          finalCanvas.width = image.width;
          finalCanvas.height = image.height + infoHeight;
          const ctx = finalCanvas.getContext('2d');
          if (!ctx) throw new Error('Failed to get canvas context');

          ctx.drawImage(image, 0, infoHeight);
          this.drawInfoOverlay(ctx, featureInfo, finalCanvas.width, infoHeight);

          finalCanvas.toBlob((blob) => {
              if (!blob) throw new Error('Failed to create image blob');
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `pendo-snapshot-${Date.now()}.png`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 100);
          }, 'image/png');
      };
      image.src = dataUrl;
    } catch (error) {
      this.logger.error('Screenshot capture failed:', error);
      throw error;
    }
  }

  private drawInfoOverlay(ctx: CanvasRenderingContext2D, info: FeatureInfo, width: number, height: number): void {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#2D3142');
    gradient.addColorStop(1, '#4F5D75');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'top';
    let y = 15;

    const drawLine = (label: string, value: string, font: string = '13px -apple-system, sans-serif') => {
        ctx.font = `bold ${font}`;
        ctx.fillText(label, 20, y);
        ctx.font = font;
        ctx.fillText(value, 130, y);
        y += 22;
    };
    
    drawLine('Feature:', info.featureName, '14px -apple-system, sans-serif');
    drawLine('Page:', info.pendoPage);
    drawLine('Selector:', info.selectorRule, '12px "SF Mono", monospace');
    drawLine('URL:', info.currentUrl);
    drawLine('Viewport:', info.viewportSize);
    drawLine('Captured:', info.timestamp);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}