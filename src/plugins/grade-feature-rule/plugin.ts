/**
 * Grade Feature Rule Plugin
 *
 * Adds pulsing ghost indicators to Pendo feature rule edit buttons,
 * displaying CSS selector stability scores and detailed analysis.
 */

import { BasePlugin, PluginContext } from '../../core/plugin-loader';
import { calculateSelectorStability, getStabilityGrade, StabilityDetails, StabilityGrade } from './selector-stability';

const PENDO_PINK = '#FF4876';
const TARGET_SELECTOR = 'td > [data-cy="edit-feature-rule"]';
const FEATURES_PAGE_PATTERN = /^https:\/\/app\.pendo\.io\/s\/[^\/]+\/features\/[^\/]+/;
const SELECTOR_TEXT_PATH = '.pendo-editable-content__text span';

interface RuleItem {
  label: string;
  key: keyof StabilityDetails;
  points: number | ((details: StabilityDetails) => number);
  description: string | ((details: StabilityDetails) => string);
  penalty: boolean;
}

/**
 * Grade Feature Rule Plugin Class
 */
export class GradeFeatureRulePlugin extends BasePlugin {
  private ghostsVisible: boolean = true;
  private observer: MutationObserver | null = null;
  private urlObserver: MutationObserver | null = null;
  private lastUrl: string = location.href;
  private originalPushState?: typeof history.pushState;
  private originalReplaceState?: typeof history.replaceState;
  private handleKeyPressBound?: (event: KeyboardEvent) => void;
  private handleUrlChangeBound?: () => void;
  private addGhostIndicatorsBound?: () => void;
  private observerTimeout?: number;

  constructor(context: PluginContext) {
    super(context);
  }

  /**
   * Initialize plugin
   */
  async initialize(): Promise<void> {
    this.logger.log('Initializing Grade Feature Rule plugin');

    // Bind event handlers
    this.handleKeyPressBound = this.handleKeyPress.bind(this);
    this.handleUrlChangeBound = this.handleUrlChange.bind(this);
    this.addGhostIndicatorsBound = this.addGhostIndicators.bind(this);
  }

  /**
   * Activate plugin
   */
  async activate(): Promise<void> {
    this.logger.log('Activating Grade Feature Rule plugin');

    // Initial check and setup
    this.handleUrlChange();

    // Add keyboard shortcut listener
    if (this.handleKeyPressBound) {
      document.addEventListener('keydown', this.handleKeyPressBound);
    }

    // Watch for DOM changes to catch dynamically loaded elements
    this.observer = new MutationObserver(() => {
      if (this.shouldRun()) {
        if (this.observerTimeout) {
          clearTimeout(this.observerTimeout);
        }
        this.observerTimeout = window.setTimeout(() => {
          if (this.addGhostIndicatorsBound) {
            this.addGhostIndicatorsBound();
          }
        }, 100);
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Listen for URL changes (SPA navigation)
    this.urlObserver = new MutationObserver(() => {
      const currentUrl = location.href;
      if (currentUrl !== this.lastUrl) {
        this.lastUrl = currentUrl;
        if (this.handleUrlChangeBound) {
          this.handleUrlChangeBound();
        }
      }
    });

    this.urlObserver.observe(document, {
      subtree: true,
      childList: true,
    });

    // Also listen for popstate events
    if (this.handleUrlChangeBound) {
      window.addEventListener('popstate', this.handleUrlChangeBound);
    }

    // Listen for pushState and replaceState
    this.originalPushState = history.pushState;
    this.originalReplaceState = history.replaceState;

    const self = this;
    history.pushState = function (...args: any[]) {
      self.originalPushState?.apply(history, args);
      self.handleUrlChangeBound?.();
    };

    history.replaceState = function (...args: any[]) {
      self.originalReplaceState?.apply(history, args);
      self.handleUrlChangeBound?.();
    };

    this.emit('grade-feature-rule:activated', {});
  }

  /**
   * Deactivate plugin
   */
  async deactivate(): Promise<void> {
    this.logger.log('Deactivating Grade Feature Rule plugin');

    // Remove event listeners
    if (this.handleKeyPressBound) {
      document.removeEventListener('keydown', this.handleKeyPressBound);
    }
    if (this.handleUrlChangeBound) {
      window.removeEventListener('popstate', this.handleUrlChangeBound);
    }

    // Restore history methods
    if (this.originalPushState) {
      history.pushState = this.originalPushState;
    }
    if (this.originalReplaceState) {
      history.replaceState = this.originalReplaceState;
    }

    // Disconnect observers
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.urlObserver) {
      this.urlObserver.disconnect();
      this.urlObserver = null;
    }

    // Remove all ghost indicators
    this.removeGhostIndicators();

    this.emit('grade-feature-rule:deactivated', {});
  }

  /**
   * Check if plugin should run on current page
   */
  shouldRun(): boolean {
    return FEATURES_PAGE_PATTERN.test(window.location.href);
  }

  /**
   * Handle keyboard shortcuts
   */
  private handleKeyPress(event: KeyboardEvent): void {
    // Check for ALT + C (or OPTION + C on Mac)
    if (event.altKey && (event.key === 'c' || event.key === 'C')) {
      event.preventDefault();
      this.toggleGhostVisibility();
    }
  }

  /**
   * Handle URL changes (for SPA navigation)
   */
  private handleUrlChange(): void {
    if (this.shouldRun()) {
      this.addGhostIndicators();
    } else {
      this.removeGhostIndicators();
    }
  }

  /**
   * Add ghost indicators to all matching elements
   */
  private addGhostIndicators(): void {
    if (!this.shouldRun()) {
      return;
    }

    const elements = document.querySelectorAll(TARGET_SELECTOR);

    elements.forEach((element) => {
      // Check if indicator already exists
      const parentTd = element.closest('td');
      if (!parentTd || parentTd.querySelector('.cassie-ghost-indicator')) {
        return;
      }

      // Ensure parent td has relative positioning
      const computedStyle = window.getComputedStyle(parentTd);
      if (computedStyle.position === 'static') {
        (parentTd as HTMLElement).style.position = 'relative';
      }

      // Add the ghost indicator with selector evaluation
      const ghost = this.createGhostIndicator(element);
      parentTd.appendChild(ghost);
    });
  }

  /**
   * Remove all ghost indicators
   */
  private removeGhostIndicators(): void {
    const ghosts = document.querySelectorAll('.cassie-ghost-indicator');
    ghosts.forEach((ghost) => {
      // Clean up tooltip from body
      const ghostEl = ghost as any;
      if (ghostEl._tooltip && ghostEl._tooltip.parentNode) {
        ghostEl._tooltip.remove();
      }
      ghost.remove();
    });
  }

  /**
   * Toggle ghost visibility
   */
  private toggleGhostVisibility(): void {
    this.ghostsVisible = !this.ghostsVisible;
    const ghosts = document.querySelectorAll('.cassie-ghost-indicator');

    ghosts.forEach((ghost) => {
      if (this.ghostsVisible) {
        ghost.classList.remove('cassie-hidden');
      } else {
        ghost.classList.add('cassie-hidden');
      }
    });

    this.logger.log(`Ghosts ${this.ghostsVisible ? 'shown' : 'hidden'}`);
  }

  /**
   * Create a pulsing ghost indicator element
   */
  private createGhostIndicator(editButton: Element): HTMLDivElement {
    const container = document.createElement('div');
    container.className = 'cassie-ghost-indicator';
    container.innerHTML = this.getGhostSvg();

    container.style.cssText = `
      position: absolute;
      width: 20px;
      height: 24px;
      left: -30px;
      top: 50%;
      transform: translateY(-50%);
      z-index: 10000;
      cursor: help;
      pointer-events: auto;
    `;

    // Extract selector and create tooltip
    const selector = this.extractSelectorFromCell(editButton);
    const tooltip = this.createTooltip(selector);

    // Append tooltip to body so it floats freely
    document.body.appendChild(tooltip);

    // Handle tooltip positioning and hover state
    this.setupTooltipInteraction(container, tooltip);

    // Store reference for cleanup
    (container as any)._tooltip = tooltip;

    return container;
  }

  /**
   * Get ghost SVG markup
   */
  private getGhostSvg(): string {
    return `
      <svg width="20" height="24" viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg">
        <!-- Ghost body -->
        <path d="M 50 10
                 C 25 10, 10 25, 10 50
                 L 10 100
                 L 20 90
                 L 30 100
                 L 40 95
                 L 50 100
                 L 60 95
                 L 70 100
                 L 80 90
                 L 90 100
                 L 90 50
                 C 90 25, 75 10, 50 10 Z"
              fill="rgba(255, 72, 118, 0.15)"
              stroke="${PENDO_PINK}"
              stroke-width="4"
              stroke-linecap="round"
              stroke-linejoin="round"/>

        <!-- Eyes -->
        <circle cx="35" cy="45" r="5" fill="${PENDO_PINK}"/>
        <circle cx="65" cy="45" r="5" fill="${PENDO_PINK}"/>

        <!-- Mouth -->
        <path d="M 40 65 Q 50 72, 60 65"
              fill="none"
              stroke="${PENDO_PINK}"
              stroke-width="3"
              stroke-linecap="round"/>

        <!-- Highlight -->
        <path d="M 30 20 C 35 18, 45 17, 50 18"
              fill="none"
              stroke="${PENDO_PINK}"
              stroke-width="3"
              stroke-linecap="round"
              opacity="0.6"/>
      </svg>
    `;
  }

  /**
   * Extract CSS selector from the element's cell
   */
  private extractSelectorFromCell(editButton: Element): string | null {
    try {
      const parentTd = editButton.closest('td');
      if (!parentTd) return null;

      // Try editable version first
      let selectorSpan = parentTd.querySelector(SELECTOR_TEXT_PATH);

      // If not found, try non-editable version
      if (!selectorSpan) {
        selectorSpan = editButton.querySelector(':scope > span');
      }

      if (!selectorSpan) return null;

      return selectorSpan.textContent?.trim() || null;
    } catch (e) {
      this.logger.error('Error extracting selector:', e);
      return null;
    }
  }

  /**
   * Create tooltip element with selector evaluation
   */
  private createTooltip(selector: string | null): HTMLDivElement {
    const tooltip = document.createElement('div');
    tooltip.className = 'cassie-tooltip';

    if (!selector) {
      tooltip.innerHTML = `
        <div class="cassie-tooltip-header">
          <strong>No selector found</strong>
        </div>
        <div class="cassie-tooltip-body">
          Unable to extract CSS selector from this row.
        </div>
      `;
      return tooltip;
    }

    const { score, details } = calculateSelectorStability(selector);
    const grade = getStabilityGrade(score);

    tooltip.innerHTML = this.buildTooltipHtml(selector, score, grade, details);

    // Add copy button functionality
    this.setupCopyButton(tooltip, selector);

    return tooltip;
  }

  /**
   * Build tooltip HTML
   */
  private buildTooltipHtml(
    selector: string,
    score: number,
    grade: StabilityGrade,
    details: StabilityDetails
  ): string {
    const rules = this.getRulesList(details);
    const sortedRules = this.sortRules(rules, details);
    const rulesHtml = this.buildRulesHtml(sortedRules, details);

    return `
      <div class="cassie-tooltip-header">
        <div class="cassie-tooltip-score" style="background-color: ${grade.rgb};">
          <span class="cassie-score-indicator">${grade.color}</span>
          <span class="cassie-score-value">${score}</span>
        </div>
        <div class="cassie-tooltip-grade">${grade.label}</div>
      </div>
      <div class="cassie-tooltip-selector">
        <div class="cassie-selector-container">
          <code>${this.escapeHtml(selector)}</code>
          <button class="cassie-copy-button" title="Copy selector">
            <span class="cassie-copy-icon">📋</span>
            <span class="cassie-copy-text">Copy</span>
          </button>
        </div>
      </div>
      <div class="cassie-tooltip-baseline">
        Base score: <strong>50</strong>
      </div>
      <div class="cassie-tooltip-rules">
        ${rulesHtml}
      </div>
    `;
  }

  /**
   * Get list of rules for display
   */
  private getRulesList(details: StabilityDetails): RuleItem[] {
    return [
      {
        label: 'Data test attribute',
        key: 'dataTestAttribute',
        points: 50,
        description: 'data-testid, data-cy, etc.',
        penalty: false,
      },
      {
        label: 'Semantic data attribute',
        key: 'semanticDataAttribute',
        points: 30,
        description: 'data-role, data-component, etc.',
        penalty: false,
      },
      {
        label: 'ARIA attribute',
        key: 'ariaAttribute',
        points: 25,
        description: 'aria-*, role',
        penalty: false,
      },
      {
        label: 'Static ID',
        key: 'staticId',
        points: 25,
        description: 'Non-generated ID',
        penalty: false,
      },
      {
        label: 'Semantic class',
        key: 'semanticClass',
        points: 20,
        description: 'Purpose-based classes',
        penalty: false,
      },
      {
        label: 'Name attribute',
        key: 'nameAttribute',
        points: 15,
        description: 'Form element names',
        penalty: false,
      },
      {
        label: 'Semantic href',
        key: 'semanticHref',
        points: 15,
        description: 'Meaningful href paths',
        penalty: false,
      },
      {
        label: 'Deep selector',
        key: 'deepSelector',
        points: (details) => details.depthPenalty || 0,
        description: (details) => `Depth: ${details.depth} levels`,
        penalty: true,
      },
      {
        label: 'Dynamic class',
        key: 'dynamicClass',
        points: (details) => (details.dynamicClassCount ? details.dynamicClassCount * 35 : 35),
        description: 'CSS-in-JS or hash-based',
        penalty: true,
      },
      {
        label: 'Positional selector',
        key: 'positionalSelector',
        points: (details) => (details.positionalCount ? details.positionalCount * 30 : 30),
        description: ':nth-child, :first-child, etc.',
        penalty: true,
      },
      {
        label: 'Implementation class',
        key: 'implementationClass',
        points: 25,
        description: 'Framework/utility classes',
        penalty: true,
      },
      {
        label: 'Bare HTML element',
        key: 'bareHtmlElement',
        points: 25,
        description: 'Tag-only selectors',
        penalty: true,
      },
      {
        label: 'Unqualified generic tag',
        key: 'unqualifiedGenericTag',
        points: 20,
        description: 'div, span without qualifiers',
        penalty: true,
      },
      {
        label: 'Text content selector',
        key: 'textContentSelector',
        points: (details) => (details.textContentCount ? details.textContentCount * 15 : 15),
        description: ':contains()',
        penalty: true,
      },
      {
        label: 'Adjacent combinator',
        key: 'adjacentCombinator',
        points: 15,
        description: '+ or ~ combinators',
        penalty: true,
      },
    ];
  }

  /**
   * Sort rules: active rules first, then inactive
   */
  private sortRules(rules: RuleItem[], details: StabilityDetails): RuleItem[] {
    return rules.sort((a, b) => {
      const aApplies = details[a.key] ? 1 : 0;
      const bApplies = details[b.key] ? 1 : 0;
      return bApplies - aApplies;
    });
  }

  /**
   * Build HTML for rules list
   */
  private buildRulesHtml(rules: RuleItem[], details: StabilityDetails): string {
    return rules
      .map((rule) => {
        const applies = details[rule.key];
        const icon = applies ? (rule.penalty ? '❌' : '✅') : '○';
        const pointsClass = applies ? (rule.penalty ? 'penalty' : 'bonus') : 'neutral';
        const itemClass = applies ? 'cassie-rule-item' : 'cassie-rule-item cassie-rule-inactive';

        const points = typeof rule.points === 'function' ? rule.points(details) : rule.points;
        const description = typeof rule.description === 'function' ? rule.description(details) : rule.description;
        const pointsDisplay = points > 0 ? `${rule.penalty ? '-' : '+'}${points}` : '—';

        return `
          <div class="${itemClass}">
            <div class="cassie-rule-main">
              <span class="cassie-rule-icon">${icon}</span>
              <span class="cassie-rule-label">${rule.label}</span>
              <span class="cassie-rule-points ${pointsClass}">${pointsDisplay}</span>
            </div>
            <div class="cassie-rule-description">${description}</div>
          </div>
        `;
      })
      .join('');
  }

  /**
   * Setup copy button functionality
   */
  private setupCopyButton(tooltip: HTMLElement, selector: string): void {
    const copyButton = tooltip.querySelector('.cassie-copy-button');
    if (!copyButton) return;

    copyButton.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard.writeText(selector).then(() => {
        const copyText = copyButton.querySelector('.cassie-copy-text');
        const copyIcon = copyButton.querySelector('.cassie-copy-icon');
        if (!copyText || !copyIcon) return;

        const originalText = copyText.textContent;
        const originalIcon = copyIcon.textContent;

        copyButton.classList.add('copied');
        copyText.textContent = 'Copied!';
        copyIcon.textContent = '✓';

        setTimeout(() => {
          copyButton.classList.remove('copied');
          copyText.textContent = originalText;
          copyIcon.textContent = originalIcon;
        }, 2000);
      }).catch((err) => {
        this.logger.error('Failed to copy selector:', err);
      });
    });
  }

  /**
   * Setup tooltip interaction (hover, positioning)
   */
  private setupTooltipInteraction(ghostElement: HTMLElement, tooltip: HTMLElement): void {
    let isTooltipHovered = false;
    let isGhostHovered = false;
    let hideTimeout: number | null = null;

    const showTooltip = () => {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      this.positionTooltip(tooltip, ghostElement);
      tooltip.classList.add('cassie-tooltip-visible');
    };

    const hideTooltip = () => {
      hideTimeout = window.setTimeout(() => {
        if (!isTooltipHovered && !isGhostHovered) {
          tooltip.classList.remove('cassie-tooltip-visible');
        }
      }, 100);
    };

    ghostElement.addEventListener('mouseenter', () => {
      isGhostHovered = true;
      showTooltip();
    });

    ghostElement.addEventListener('mouseleave', () => {
      isGhostHovered = false;
      hideTooltip();
    });

    tooltip.addEventListener('mouseenter', () => {
      isTooltipHovered = true;
    });

    tooltip.addEventListener('mouseleave', () => {
      isTooltipHovered = false;
      hideTooltip();
    });
  }

  /**
   * Position tooltip near the ghost indicator
   */
  private positionTooltip(tooltip: HTMLElement, ghostElement: HTMLElement): void {
    const ghostRect = ghostElement.getBoundingClientRect();

    // Temporarily show tooltip to measure it
    const wasVisible = tooltip.classList.contains('cassie-tooltip-visible');
    if (!wasVisible) {
      tooltip.style.opacity = '0';
      tooltip.style.visibility = 'visible';
    }

    const tooltipRect = tooltip.getBoundingClientRect();

    // Position to the right of the ghost
    let left = ghostRect.right + 15;
    let top = ghostRect.top + ghostRect.height / 2 - tooltipRect.height / 2;

    // Keep tooltip within viewport
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // If tooltip goes off the right edge, position it to the left
    if (left + tooltipRect.width > viewportWidth - 20) {
      left = ghostRect.left - tooltipRect.width - 15;
    }

    // Keep tooltip vertically in viewport
    if (top < 20) {
      top = 20;
    } else if (top + tooltipRect.height > viewportHeight - 20) {
      top = viewportHeight - tooltipRect.height - 20;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;

    // Reset temporary visibility
    if (!wasVisible) {
      tooltip.style.opacity = '';
      tooltip.style.visibility = '';
    }
  }

  /**
   * Escape HTML for safe display
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
