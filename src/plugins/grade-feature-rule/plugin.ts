import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';
import { calculateSelectorStability, getStabilityGrade, StabilityDetails, StabilityGrade, StabilityLevel, RuleItem, RULES_DATA } from './selector-stability';

const PREFIX = '_cassie-plugin--';

const CSS_CLASSES = {
  CONTAINER: `${PREFIX}container`,
  GHOST_INDICATOR: `${PREFIX}cassie-indicator`,
  GHOST_TAKE_ACTION: '_cassie-ghost-take-action',
  GHOST_LEARN_MORE: '_cassie-ghost-learn-more',
  GHOST_WARNING: '_cassie-ghost-warning',
  GHOST_CRITICAL: '_cassie-ghost-critical',
  TOOLTIP: `${PREFIX}tooltip`,
  TOOLTIP_VISIBLE: `${PREFIX}tooltip-visible`,
  TOOLTIP_WRAPPER: `${PREFIX}tooltip-wrapper`,
  TOOLTIP_HEADER: `${PREFIX}tooltip-header`,
  TOOLTIP_SCORE: `${PREFIX}tooltip-score`,
  TOOLTIP_GRADE: `${PREFIX}tooltip-grade`,
  TOOLTIP_SELECTOR: `${PREFIX}tooltip-selector`,
  COPY_ICON: `${PREFIX}copy-icon`,
  TOOLTIP_BASELINE: `${PREFIX}tooltip-baseline`,
  TOOLTIP_RULES: `${PREFIX}tooltip-rules`,
  SCORE_INDICATOR: `${PREFIX}score-indicator`,
  SCORE_VALUE: `${PREFIX}score-value`,
  RULE_ITEM: `${PREFIX}rule-item`,
  RULE_INACTIVE: `${PREFIX}rule-inactive`,
  RULE_MAIN: `${PREFIX}rule-main`,
  RULE_ICON: `${PREFIX}rule-icon`,
  RULE_LABEL: `${PREFIX}rule-label`,
  RULE_POINTS: `${PREFIX}rule-points`,
  RULE_DESCRIPTION: `${PREFIX}rule-description`,
  STATE_PENALTY: 'penalty',
  STATE_BONUS: 'bonus',
  STATE_NEUTRAL: 'neutral',
} as const;

const GHOST_CLASS_BY_LEVEL: Record<StabilityLevel, string> = {
  green: CSS_CLASSES.GHOST_TAKE_ACTION,
  blue: CSS_CLASSES.GHOST_LEARN_MORE,
  yellow: CSS_CLASSES.GHOST_WARNING,
  orange: CSS_CLASSES.GHOST_WARNING,
  red: CSS_CLASSES.GHOST_CRITICAL,
};

function createElement<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  options?: { className?: string; textContent?: string; innerHTML?: string }
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName);
  if (options?.className) element.className = options.className;
  if (options?.textContent) element.textContent = options.textContent;
  if (options?.innerHTML) element.innerHTML = options.innerHTML;
  return element;
}

// --- Main Plugin Impl ---

const TOOLTIP_MARGIN = 15;

export default class GradeFeatureRule extends PluginBase {
  private static readonly SELECTOR_FEATURE_RULE_CONTAINER = '[data-cy="edit-feature-rule"]';

  // --- Class Properties ---
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private observer: MutationObserver | null = null;
  private managedTooltips = new Set<HTMLElement>();

  // --- PluginBase overridden methods ---

  public shouldRunInContext(url: string): boolean {
    return this.urlMatches(url, this.manifest.matches);
  }

  public async initialize(): Promise<void> {
    this.addCassieIndicators(document.body);
    this.observer = new MutationObserver(this.handleDOMChanges);
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  public async teardown(): Promise<void> {
    this.observer?.disconnect();
    this.observer = null;

    this.managedTooltips.forEach(tooltip => tooltip.remove());
    this.managedTooltips.clear();

    this.removeElements(`.${CSS_CLASSES.GHOST_INDICATOR}`);
  }

  // --- GradeFeatureRule methods ---

  private handleDOMChanges = (mutations: MutationRecord[]): void => {
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        mutation.addedNodes.forEach(node => {
          if (node instanceof Element) {
            this.addCassieIndicators(node);
          }
        });
      }
    }
  };

  private addCassieIndicators(scope: Element): void {
    const elements = scope.querySelectorAll(GradeFeatureRule.SELECTOR_FEATURE_RULE_CONTAINER);
    elements.forEach(element => {
      const parentTd = element.closest('td');

      if (!parentTd || parentTd.querySelector(`.${CSS_CLASSES.GHOST_INDICATOR}`)) {
        return;
      }

      if (window.getComputedStyle(parentTd).position === 'static') {
        parentTd.style.position = 'relative';
      }

      const userDefinedSelector = element.textContent?.trim() ?? '';
      const { indicator, tooltip } = this.createIndicatorAndTooltip(userDefinedSelector);

      this.managedTooltips.add(tooltip);
      parentTd.appendChild(indicator);
      document.body.appendChild(tooltip);
    });
  }

  private createIndicatorAndTooltip(selector: string): { indicator: HTMLElement, tooltip: HTMLElement } {
    const wrapper = createElement('div', { className: CSS_CLASSES.TOOLTIP_WRAPPER });

    const { score } = calculateSelectorStability(selector);
    const grade = getStabilityGrade(score);
    const ghostClass = GHOST_CLASS_BY_LEVEL[grade.level] || CSS_CLASSES.GHOST_LEARN_MORE;

    const ghostIndicator = createElement('div', {
      className: `${CSS_CLASSES.GHOST_INDICATOR} ${ghostClass}`,
      textContent: '👻'
    });
    const tooltip = this.createTooltipElement(selector);

    this.setupTooltipInteraction(ghostIndicator, tooltip);
    wrapper.appendChild(ghostIndicator);

    return { indicator: wrapper, tooltip };
  }

  private createTooltipElement(selector: string): HTMLDivElement {
    const tooltip = createElement('div', { className: CSS_CLASSES.TOOLTIP });

    if (!selector) {
      tooltip.innerHTML = '<strong>No selector found</strong>';
      return tooltip;
    }

    const { score, details } = calculateSelectorStability(selector);
    const grade = getStabilityGrade(score);

    const header = this.createTooltipHeader(grade, score);

    const selectorDisplay = createElement('div', { className: CSS_CLASSES.TOOLTIP_SELECTOR });
    selectorDisplay.appendChild(createElement('code', { textContent: selector }));

    const copyButton = this.createCopyButton(selector);
    selectorDisplay.appendChild(copyButton);

    const baseline = createElement('div', {
      className: CSS_CLASSES.TOOLTIP_BASELINE,
      innerHTML: 'Base score: <strong>50</strong>'
    });
    const rulesContainer = this.createRulesContainer(details);

    tooltip.append(header, selectorDisplay, baseline, rulesContainer);
    return tooltip;
  }

  private createTooltipHeader(grade: StabilityGrade, score: number): HTMLDivElement {
    const header = createElement('div', { className: CSS_CLASSES.TOOLTIP_HEADER });
    const scoreBox = createElement('div', { className: CSS_CLASSES.TOOLTIP_SCORE });
    scoreBox.style.backgroundColor = grade.rgb;

    const colorIndicator = createElement('span', {
      className: CSS_CLASSES.SCORE_INDICATOR,
      textContent: grade.color
    });
    const scoreValue = createElement('span', {
      className: CSS_CLASSES.SCORE_VALUE,
      textContent: score.toString()
    });
    scoreBox.append(colorIndicator, scoreValue);

    const gradeLabel = createElement('div', {
      className: CSS_CLASSES.TOOLTIP_GRADE,
      textContent: grade.label
    });

    header.append(scoreBox, gradeLabel);
    return header;
  }

  private createRulesContainer(details: StabilityDetails): HTMLDivElement {
    const container = createElement('div', { className: CSS_CLASSES.TOOLTIP_RULES });

    const sortedRules = [...RULES_DATA].sort((a, b) => {
      const aApplies = details[a.key] ? 1 : 0;
      const bApplies = details[b.key] ? 1 : 0;
      return bApplies - aApplies;
    });

    sortedRules
      .map(rule => this.createRuleElement(rule, details))
      .forEach(element => container.appendChild(element));

    return container;
  }

  private createRuleElement(rule: RuleItem, details: StabilityDetails): HTMLDivElement {
    const applies = !!details[rule.key];
    const itemClass = applies
      ? CSS_CLASSES.RULE_ITEM
      : `${CSS_CLASSES.RULE_ITEM} ${CSS_CLASSES.RULE_INACTIVE}`;

    const item = createElement('div', { className: itemClass });
    const main = createElement('div', { className: CSS_CLASSES.RULE_MAIN });
    const descriptionEl = createElement('div', { className: CSS_CLASSES.RULE_DESCRIPTION });

    const icon = applies ? (rule.penalty ? '❌' : '✅') : '○';
    const points = typeof rule.points === 'function' ? rule.points(details) : rule.points;
    const description = typeof rule.description === 'function' ? rule.description(details) : rule.description;
    const pointsDisplay = points > 0 ? `${rule.penalty ? '-' : '+'}${points}` : '—';

    const pointsClass = applies
      ? (rule.penalty ? CSS_CLASSES.STATE_PENALTY : CSS_CLASSES.STATE_BONUS)
      : CSS_CLASSES.STATE_NEUTRAL;

    const iconEl = createElement('span', { className: CSS_CLASSES.RULE_ICON, textContent: icon });
    const labelEl = createElement('span', { className: CSS_CLASSES.RULE_LABEL, textContent: rule.label });
    const pointsEl = createElement('span', {
      className: `${CSS_CLASSES.RULE_POINTS} ${pointsClass}`,
      textContent: pointsDisplay
    });

    descriptionEl.textContent = description;
    main.append(iconEl, labelEl, pointsEl);
    item.append(main, descriptionEl);

    return item;
  }

  private createCopyButton(selector: string): HTMLElement {
    const copyIcon = createElement('span', {
      className: CSS_CLASSES.COPY_ICON,
      innerHTML: '📋',
    });

    copyIcon.title = 'Copy selector';

    copyIcon.addEventListener('click', (e) => {
      e.stopPropagation();

      navigator.clipboard.writeText(selector)
        .then(() => {
          // Visual feedback for success
          const originalText = copyIcon.innerHTML;
          copyIcon.innerHTML = '✅';
          copyIcon.title = 'Copied!';
          copyIcon.classList.add('copied');

          setTimeout(() => {
            copyIcon.innerHTML = originalText;
            copyIcon.title = 'Copy selector';
            copyIcon.classList.remove('copied');
          }, 1500); // Reset after 1.5 seconds
        })
        .catch(err => {
          this.logger.error('Failed to copy selector to clipboard:', err);
          // Visual feedback for error
          const originalText = copyIcon.innerHTML;
          copyIcon.innerHTML = '❌';
          copyIcon.title = 'Copy failed!';

          setTimeout(() => {
            copyIcon.innerHTML = originalText;
            copyIcon.title = 'Copy selector';
          }, 1500);
        });
    });

    return copyIcon;
  }

  private setupTooltipInteraction(triggerElement: HTMLElement, tooltip: HTMLElement): void {
    let isTooltipHovered = false;
    let isTriggerHovered = false;
    let hideTimeout: number | null = null;

    const showTooltip = () => {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      this.positionTooltip(tooltip, triggerElement);
      tooltip.classList.add(CSS_CLASSES.TOOLTIP_VISIBLE);
    };

    const hideTooltip = () => {
      hideTimeout = window.setTimeout(() => {
        if (!isTooltipHovered && !isTriggerHovered) {
          tooltip.classList.remove(CSS_CLASSES.TOOLTIP_VISIBLE);
        }
      }, 100);
    };

    triggerElement.addEventListener('mouseenter', () => {
      isTriggerHovered = true;
      showTooltip();
    });

    triggerElement.addEventListener('mouseleave', () => {
      isTriggerHovered = false;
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

  private positionTooltip(tooltip: HTMLElement, triggerElement: HTMLElement): void {
    const triggerRect = triggerElement.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = TOOLTIP_MARGIN;

    let left = triggerRect.right + margin;
    let top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;

    if (left + tooltipRect.width > viewportWidth - margin) {
      left = triggerRect.left - tooltipRect.width - margin;
    }

    top = Math.max(margin, top);
    top = Math.min(top, viewportHeight - tooltipRect.height - margin);

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }
}