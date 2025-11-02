import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';
import { calculateSelectorStability, getStabilityGrade, StabilityDetails, StabilityGrade } from './selector-stability';

interface RuleItem {
  label: string;
  key: keyof StabilityDetails;
  points: number | ((details: StabilityDetails) => number);
  description: string | ((details: StabilityDetails) => string);
  penalty: boolean;
}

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

export default class GradeFeatureRule extends PluginBase {
  // Pendo DOM anchor selector
  private static readonly SELECTOR_FEATURE_RULE_CONTAINER = '[data-cy="edit-feature-rule"]';

  // Core Plugin CSS Classes
  private static readonly CLASS_GHOST_INDICATOR = '_cassie-plugin--cassie-indicator';
  private static readonly CLASS_TOOLTIP = '_cassie-plugin--tooltip';
  private static readonly CLASS_TOOLTIP_VISIBLE = '_cassie-plugin--tooltip-visible';
  private static readonly CLASS_TOOLTIP_WRAPPER = '_cassie-plugin--tooltip-wrapper';

  // Tooltip Structure CSS Classes
  private static readonly CLASS_TOOLTIP_HEADER = '_cassie-plugin--tooltip-header';
  private static readonly CLASS_TOOLTIP_SCORE = '_cassie-plugin--tooltip-score';
  private static readonly CLASS_TOOLTIP_GRADE = '_cassie-plugin--tooltip-grade';
  private static readonly CLASS_TOOLTIP_SELECTOR = '_cassie-plugin--tooltip-selector';
  private static readonly CLASS_COPY_ICON = '_cassie-plugin--copy-icon';
  private static readonly CLASS_TOOLTIP_BASELINE = '_cassie-plugin--tooltip-baseline';
  private static readonly CLASS_TOOLTIP_RULES = '_cassie-plugin--tooltip-rules';
  private static readonly CLASS_SCORE_INDICATOR = '_cassie-plugin--score-indicator';
  private static readonly CLASS_SCORE_VALUE = '_cassie-plugin--score-value';

  // Tooltip Rule Item CSS Classes
  private static readonly CLASS_RULE_ITEM = '_cassie-plugin--rule-item';
  private static readonly CLASS_RULE_INACTIVE = '_cassie-plugin--rule-inactive';
  private static readonly CLASS_RULE_MAIN = '_cassie-plugin--rule-main';
  private static readonly CLASS_RULE_ICON = '_cassie-plugin--rule-icon';
  private static readonly CLASS_RULE_LABEL = '_cassie-plugin--rule-label';
  private static readonly CLASS_RULE_POINTS = '_cassie-plugin--rule-points';
  private static readonly CLASS_RULE_DESCRIPTION = '_cassie-plugin--rule-description';

  // State CSS Classes
  private static readonly CLASS_PENALTY = 'penalty';
  private static readonly CLASS_BONUS = 'bonus';
  private static readonly CLASS_NEUTRAL = 'neutral';

  // Scoring Rules Data
  private static readonly RULES_DATA: readonly RuleItem[] = [
    // GOOD STABILITY INDICATORS :)
    { label: 'Data test attribute', key: 'dataTestAttribute', points: 50, description: 'data-testid, data-cy, etc.', penalty: false },
    { label: 'Semantic data attribute', key: 'semanticDataAttribute', points: 30, description: 'data-role, data-component, etc.', penalty: false },
    { label: 'ARIA attribute', key: 'ariaAttribute', points: 25, description: 'aria-*, role', penalty: false },
    { label: 'Static ID', key: 'staticId', points: 25, description: 'Non-generated ID', penalty: false },
    { label: 'Semantic class', key: 'semanticClass', points: 20, description: 'Purpose-based classes', penalty: false },
    { label: 'Name attribute', key: 'nameAttribute', points: 15, description: 'Form element names', penalty: false },
    { label: 'Semantic href', key: 'semanticHref', points: 15, description: 'Meaningful href paths', penalty: false },

    // BAD STABILITY INDICATORS :(
    { label: 'Deep selector', key: 'deepSelector', points: (d) => d.depthPenalty || 0, description: (d) => `Depth: ${d.depth} levels`, penalty: true },
    { label: 'Dynamic class', key: 'dynamicClass', points: (d) => (d.dynamicClassCount ? d.dynamicClassCount * 35 : 35), description: 'CSS-in-JS or hash-based', penalty: true },
    { label: 'Positional selector', key: 'positionalSelector', points: (d) => (d.positionalCount ? d.positionalCount * 30 : 30), description: ':nth-child, :first-child, etc.', penalty: true },
    { label: 'Implementation class', key: 'implementationClass', points: 25, description: 'Framework/utility classes', penalty: true },
    { label: 'Bare HTML element', key: 'bareHtmlElement', points: 25, description: 'Tag-only selectors', penalty: true },
    { label: 'Unqualified generic tag', key: 'unqualifiedGenericTag', points: 20, description: 'div, span without qualifiers', penalty: true },
    { label: 'Text content selector', key: 'textContentSelector', points: (d) => (d.textContentCount ? d.textContentCount * 15 : 15), description: ':contains()', penalty: true },
    { label: 'Adjacent combinator', key: 'adjacentCombinator', points: 15, description: '+ or ~ combinators', penalty: true },
  ];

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

    document.querySelectorAll(`.${GradeFeatureRule.CLASS_GHOST_INDICATOR}`).forEach(el => el.parentElement?.remove());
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

      if (!parentTd || parentTd.querySelector(`.${GradeFeatureRule.CLASS_GHOST_INDICATOR}`)) {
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
    const wrapper = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP_WRAPPER });
    const ghostIndicator = createElement('div', {
      className: GradeFeatureRule.CLASS_GHOST_INDICATOR,
      textContent: '👻'
    });
    const tooltip = this.createTooltipElement(selector);

    this.setupTooltipInteraction(ghostIndicator, tooltip);
    wrapper.appendChild(ghostIndicator);

    return { indicator: wrapper, tooltip };
  }

  private createTooltipElement(selector: string): HTMLDivElement {
    const tooltip = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP });

    if (!selector) {
      tooltip.innerHTML = '<strong>No selector found</strong>';
      return tooltip;
    }

    const { score, details } = calculateSelectorStability(selector);
    const grade = getStabilityGrade(score);

    const header = this.createTooltipHeader(grade, score);

    const selectorDisplay = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP_SELECTOR });
    selectorDisplay.appendChild(createElement('code', { textContent: selector }));

    const copyButton = this.createCopyButton(selector);
    selectorDisplay.appendChild(copyButton);

    const baseline = createElement('div', {
      className: GradeFeatureRule.CLASS_TOOLTIP_BASELINE,
      innerHTML: 'Base score: <strong>50</strong>'
    });
    const rulesContainer = this.createRulesContainer(details);

    tooltip.append(header, selectorDisplay, baseline, rulesContainer);
    return tooltip;
  }

  private createTooltipHeader(grade: StabilityGrade, score: number): HTMLDivElement {
    const header = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP_HEADER });
    const scoreBox = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP_SCORE });
    scoreBox.style.backgroundColor = grade.rgb;

    const colorIndicator = createElement('span', {
      className: GradeFeatureRule.CLASS_SCORE_INDICATOR,
      textContent: grade.color
    });
    const scoreValue = createElement('span', {
      className: GradeFeatureRule.CLASS_SCORE_VALUE,
      textContent: score.toString()
    });
    scoreBox.append(colorIndicator, scoreValue);

    const gradeLabel = createElement('div', {
      className: GradeFeatureRule.CLASS_TOOLTIP_GRADE,
      textContent: grade.label
    });

    header.append(scoreBox, gradeLabel);
    return header;
  }

  private createRulesContainer(details: StabilityDetails): HTMLDivElement {
    const container = createElement('div', { className: GradeFeatureRule.CLASS_TOOLTIP_RULES });

    const sortedRules = [...GradeFeatureRule.RULES_DATA].sort((a, b) => {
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
      ? GradeFeatureRule.CLASS_RULE_ITEM
      : `${GradeFeatureRule.CLASS_RULE_ITEM} ${GradeFeatureRule.CLASS_RULE_INACTIVE}`;

    const item = createElement('div', { className: itemClass });
    const main = createElement('div', { className: GradeFeatureRule.CLASS_RULE_MAIN });
    const descriptionEl = createElement('div', { className: GradeFeatureRule.CLASS_RULE_DESCRIPTION });

    const icon = applies ? (rule.penalty ? '❌' : '✅') : '○';
    const points = typeof rule.points === 'function' ? rule.points(details) : rule.points;
    const description = typeof rule.description === 'function' ? rule.description(details) : rule.description;
    const pointsDisplay = points > 0 ? `${rule.penalty ? '-' : '+'}${points}` : '—';

    const pointsClass = applies
      ? (rule.penalty ? GradeFeatureRule.CLASS_PENALTY : GradeFeatureRule.CLASS_BONUS)
      : GradeFeatureRule.CLASS_NEUTRAL;

    const iconEl = createElement('span', { className: GradeFeatureRule.CLASS_RULE_ICON, textContent: icon });
    const labelEl = createElement('span', { className: GradeFeatureRule.CLASS_RULE_LABEL, textContent: rule.label });
    const pointsEl = createElement('span', {
      className: `${GradeFeatureRule.CLASS_RULE_POINTS} ${pointsClass}`,
      textContent: pointsDisplay
    });

    descriptionEl.textContent = description;
    main.append(iconEl, labelEl, pointsEl);
    item.append(main, descriptionEl);

    return item;
  }

  private createCopyButton(selector: string): HTMLElement {
    const copyIcon = createElement('span', {
      className: GradeFeatureRule.CLASS_COPY_ICON,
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
      tooltip.classList.add(GradeFeatureRule.CLASS_TOOLTIP_VISIBLE);
    };

    const hideTooltip = () => {
      hideTimeout = window.setTimeout(() => {
        if (!isTooltipHovered && !isTriggerHovered) {
          tooltip.classList.remove(GradeFeatureRule.CLASS_TOOLTIP_VISIBLE);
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
    const margin = 15;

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