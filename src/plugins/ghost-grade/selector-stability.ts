/**
 * CSS Selector Stability Calculator
 * Scores selectors based on their resistance to DOM changes
 * Returns a score from 0-100 (higher = more stable)
 *
 * METHODOLOGY
 * ===========
 * This implementation is based on automated testing best practices and CSS selector
 * fragility research from the following sources:
 *
 * 1. Cypress Best Practices - Selecting Elements
 *    https://docs.cypress.io/app/core-concepts/best-practices
 *
 * 2. Why Your Development Team Should Use data-testid Attributes
 *    https://medium.com/@automationTest/why-your-development-team-should-use-data-testid-attributes
 *
 * 3. Bulletproof Your Automated Testing: Why Data-* Attributes Trump CSS Selectors
 *    https://ultimateqa.com/data-attributes/
 *
 * 4. Detecting complicated CSS selectors - Software QA Stack Exchange
 *    https://sqa.stackexchange.com/questions/28027/detecting-complicated-css-selectors
 *
 * 5. CSS Selector Cheat Sheet for Automated Browser Testing
 *    https://ghostinspector.com/blog/css-selector-strategies-automated-browser-testing/
 *
 * 6. Understanding Selectors in Frontend Development and Cypress Testing
 *    https://www.cypress.io/blog/understanding-selectors-in-testing
 *
 * 7. CSS Complexity Research - Project Wallace
 *    https://www.projectwallace.com/blog/css-complexity
 *    https://github.com/projectwallace/css-selector-complexity
 *
 *
 * SCORING LOGIC
 * =============
 * The scoring system prioritizes selectors that:
 * - Are explicitly added for testing/identification (data-test-*, aria-*)
 * - Use semantic, meaningful names that describe function, not presentation
 * - Have shallow depth (fewer dependencies on DOM structure)
 * - Avoid positional relationships that break when content changes
 * - Don't rely on framework/utility classes that change with refactoring
 *
 * STABILITY HIERARCHY (most to least stable):
 * 1. Data test attributes (data-testid, data-cy) - Purpose-built, isolated
 * 2. Semantic data/ARIA attributes - Meaningful, accessibility-focused
 * 3. Stable IDs - Unique but can change with backend systems
 * 4. Semantic classes - Describe purpose but can be refactored
 * 5. Form/link identifiers (name, semantic href) - Tied to functionality
 * 6. Generic selectors - Highly coupled to DOM structure
 * 7. Positional/framework selectors - Break easily with UI changes
 */

const GRADE_THRESHOLDS = {
  VERY_STABLE: 85,
  STABLE: 50,
  WEAK: 35,
  FRAGILE: 15,
};

const SCORING = {
  BASELINE: 50,
  MAX_DEPTH_THRESHOLD: 2,
  DEPTH_PENALTY_PER_LEVEL: 8,
  DYNAMIC_CLASS_PENALTY: 35,
  POSITIONAL_SELECTOR_PENALTY: 30,
  TEXT_CONTENT_PENALTY: 15,
};

export type StabilityLevel = 'green' | 'blue' | 'yellow' | 'orange' | 'red';

export interface StabilityGrade {
  color: string;
  label: string;
  level: StabilityLevel;
  rgb: string;
}

export interface StabilityDetails {
  dataTestAttribute?: boolean;
  semanticDataAttribute?: boolean;
  staticId?: boolean;
  semanticClass?: boolean;
  ariaAttribute?: boolean;
  nameAttribute?: boolean;
  semanticHref?: boolean;
  depth?: number;
  deepSelector?: boolean;
  depthPenalty?: number;
  positionalSelector?: boolean;
  positionalCount?: number;
  dynamicClass?: boolean;
  dynamicClassCount?: number;
  textContentSelector?: boolean;
  textContentCount?: number;
  unqualifiedGenericTag?: boolean;
  implementationClass?: boolean;
  adjacentCombinator?: boolean;
  bareHtmlElement?: boolean;
}

export interface StabilityResult {
  score: number;
  details: StabilityDetails;
}

export interface RuleItem {
  label: string;
  key: keyof StabilityDetails;
  points: number | ((details: StabilityDetails) => number);
  description: string | ((details: StabilityDetails) => string);
  penalty: boolean;
  /**
   * Detection function that checks if this rule applies to the selector.
   * Returns true/false for simple rules, or a number for counted rules.
   * The return value is stored in the details object.
   */
  detect: (selector: string, details: StabilityDetails) => boolean | number;
}

/**
 * Scoring Rules Data
 * This defines all the rules that are evaluated when calculating selector stability.
 * Each rule includes its detection logic, point value, and display information.
 * Adding a new rule is as simple as adding a new entry to this array.
 */
export const RULES_DATA: readonly RuleItem[] = [
  // GOOD STABILITY INDICATORS :)
  {
    label: 'Data test attribute',
    key: 'dataTestAttribute',
    points: 50,
    description: 'data-testid, data-cy, etc.',
    penalty: false,
    detect: (selector) => hasDataTestAttribute(selector)
  },
  {
    label: 'Semantic data attribute',
    key: 'semanticDataAttribute',
    points: 35,
    description: 'data-role, data-component, etc.',
    penalty: false,
    detect: (selector) => hasSemanticDataAttribute(selector)
  },
  {
    label: 'ARIA attribute',
    key: 'ariaAttribute',
    points: 25,
    description: 'aria-*, role',
    penalty: false,
    detect: (selector) => hasAriaAttribute(selector)
  },
  {
    label: 'Static ID',
    key: 'staticId',
    points: 25,
    description: 'Non-generated ID',
    penalty: false,
    detect: (selector) => hasStaticId(selector)
  },
  {
    label: 'Semantic class',
    key: 'semanticClass',
    points: 20,
    description: 'Purpose-based classes',
    penalty: false,
    detect: (selector) => hasSemanticClass(selector)
  },
  {
    label: 'Name attribute',
    key: 'nameAttribute',
    points: 15,
    description: 'Form element names',
    penalty: false,
    detect: (selector) => hasNameAttribute(selector)
  },
  {
    label: 'Semantic href',
    key: 'semanticHref',
    points: 15,
    description: 'Meaningful href paths',
    penalty: false,
    detect: (selector) => hasSemanticHref(selector)
  },

  // BAD STABILITY INDICATORS :(
  {
    label: 'Deep selector',
    key: 'deepSelector',
    points: (d) => d.depthPenalty || 0,
    description: (d) => `Depth: ${d.depth} levels`,
    penalty: true,
    detect: (selector, details) => {
      const depth = getSelectorDepth(selector);
      details.depth = depth;
      if (depth > 2) {
        details.depthPenalty = (depth - SCORING.MAX_DEPTH_THRESHOLD) * SCORING.DEPTH_PENALTY_PER_LEVEL;
        return true;
      }
      return false;
    }
  },
  {
    label: 'Dynamic class',
    key: 'dynamicClass',
    points: (d) => (d.dynamicClassCount ? d.dynamicClassCount * 35 : 35),
    description: 'CSS-in-JS or hash-based',
    penalty: true,
    detect: (selector, details) => {
      const count = countDynamicClasses(selector);
      if (count > 0) {
        details.dynamicClassCount = count;
        return true;
      }
      return false;
    }
  },
  {
    label: 'Positional selector',
    key: 'positionalSelector',
    points: (d) => (d.positionalCount ? d.positionalCount * 30 : 30),
    description: ':nth-child, :first-child, etc.',
    penalty: true,
    detect: (selector, details) => {
      const count = countPositionalSelectors(selector);
      if (count > 0) {
        details.positionalCount = count;
        return true;
      }
      return false;
    }
  },
  {
    label: 'Implementation class',
    key: 'implementationClass',
    points: 25,
    description: 'Framework/utility classes',
    penalty: true,
    detect: (selector) => hasImplementationClass(selector)
  },
  {
    label: 'Bare HTML element',
    key: 'bareHtmlElement',
    points: 25,
    description: 'Tag-only selectors',
    penalty: true,
    detect: (selector) => isBareHtmlElement(selector)
  },
  {
    label: 'Unqualified generic tag',
    key: 'unqualifiedGenericTag',
    points: 20,
    description: 'div, span without qualifiers',
    penalty: true,
    detect: (selector) => hasUnqualifiedGenericTag(selector)
  },
  {
    label: 'Text content selector',
    key: 'textContentSelector',
    points: (d) => (d.textContentCount ? d.textContentCount * 15 : 15),
    description: ':contains()',
    penalty: true,
    detect: (selector, details) => {
      const count = countTextContentSelectors(selector);
      if (count > 0) {
        details.textContentCount = count;
        return true;
      }
      return false;
    }
  },
  {
    label: 'Adjacent combinator',
    key: 'adjacentCombinator',
    points: 15,
    description: '+ or ~ combinators',
    penalty: true,
    detect: (selector) => hasAdjacentCombinator(selector)
  },
];

/**
 * Get stability grade based on score
 * @param score - Stability score (0-100)
 * @returns Grade object with color, label, level, and rgb properties
 */
export function getStabilityGrade(score: number): StabilityGrade {
  if (score >= GRADE_THRESHOLDS.VERY_STABLE) return { color: '🟢', label: 'Very Stable', level: 'green', rgb: '#10b981' };
  if (score >= GRADE_THRESHOLDS.STABLE) return { color: '🔵', label: 'Stable', level: 'blue', rgb: '#3b82f6' };
  if (score >= GRADE_THRESHOLDS.WEAK) return { color: '🟡', label: 'Weak', level: 'yellow', rgb: '#f59e0b' };
  if (score >= GRADE_THRESHOLDS.FRAGILE) return { color: '🟠', label: 'Fragile', level: 'orange', rgb: '#f97316' };
  return { color: '🔴', label: 'Very Fragile', level: 'red', rgb: '#ef4444' };
}

/**
 * Calculate stability score for a CSS selector
 * @param selector - CSS selector to evaluate
 * @returns Object with score (0-100) and details object indicating which rules applied
 *
 * This function iterates through all rules defined in RULES_DATA and applies them.
 * The score calculation is entirely driven by the rule definitions, making it easy
 * to add, remove, or modify rules without changing this function.
 */
export function calculateSelectorStability(selector: string): StabilityResult {
  if (!selector || typeof selector !== 'string') {
    return { score: 0, details: {} };
  }

  // BASELINE: Start at SCORING.BASELINE
  let score = SCORING.BASELINE;
  const details: StabilityDetails = {};

  // Iterate through all rules and apply them
  for (const rule of RULES_DATA) {
    const detected = rule.detect(selector, details);

    if (detected) {
      // Mark this rule as applied in the details
      (details as any)[rule.key] = true;

      // Calculate points to add/subtract
      const points = typeof rule.points === 'function' ? rule.points(details) : rule.points;

      // Apply points (penalties subtract, bonuses add)
      if (rule.penalty) {
        score -= points;
      } else {
        score += points;
      }
    }
  }

  // Clamp to 0-100 range
  score = Math.max(0, Math.min(100, score));

  return { score, details };
}

// ====================================================
// HELPER FUNCTIONS
// ====================================================

/**
 * Check if selector contains data test attributes
 */
function hasDataTestAttribute(selector: string): boolean {
  return /\[data-(test|cy|testid|qa|automation)/i.test(selector);
}

/**
 * Check if selector contains semantic data attributes or custom attributes
 */
function hasSemanticDataAttribute(selector: string): boolean {
  const hasNonTestDataAttr = /\[data-(?!test|cy|testid|qa|automation)[a-z]/i.test(selector);
  const standardAttrs =
    /\[(id|class|style|href|src|alt|title|type|name|value|placeholder|disabled|readonly|required|checked|selected|for|action|method|target|rel|width|height|size|maxlength|minlength|min|max|step|pattern|accept|multiple|autocomplete|autofocus|enctype|novalidate|formaction|formenctype|formmethod|formnovalidate|formtarget|download|hreflang|media|ping|referrerpolicy|charset|content|http-equiv|lang|dir|tabindex|accesskey|contenteditable|draggable|dropzone|hidden|spellcheck|translate|role|aria-[a-z])/i;

  const attrMatches = selector.match(/\[([a-z][a-z0-9-]*)/gi);
  if (attrMatches) {
    for (const attr of attrMatches) {
      const attrName = attr.substring(1);
      if (!standardAttrs.test(`[${attrName}`) && !/^data-/i.test(attrName)) {
        return true;
      }
    }
  }

  return hasNonTestDataAttr;
}

/**
 * Check if selector contains a static (non-generated) ID
 */
function hasStaticId(selector: string): boolean {
  const hashIdMatch = selector.match(/#([a-zA-Z][\w-]*)/);
  if (hashIdMatch) {
    const idValue = hashIdMatch[1];
    return !/^\d+$/.test(idValue) && !/-\d{6,}$/.test(idValue);
  }

  const attrIdMatch = selector.match(/\[id[\^*$]?=["']([^"']+)["']\]/);
  if (attrIdMatch) {
    const idValue = attrIdMatch[1];
    return /^[a-zA-Z]/.test(idValue) && !/^\d+$/.test(idValue) && !/-\d{6,}$/.test(idValue);
  }

  return false;
}

/**
 * Check if selector contains semantic class names
 */
function hasSemanticClass(selector: string): boolean {
  const semanticPatterns = [
    /\.(button|btn|submit|cancel|close|open)/i,
    /\.(modal|dialog|dropdown|menu|nav)/i,
    /\.(header|footer|sidebar|content|main)/i,
    /\.(user|profile|card|item|list)/i,
    /\.(form|input|select|checkbox|radio)/i,
    /\.(primary|secondary|success|error|warning)/i,
  ];

  return semanticPatterns.some((pattern) => pattern.test(selector));
}

/**
 * Check if selector contains ARIA attributes
 */
function hasAriaAttribute(selector: string): boolean {
  return /\[aria-|role=/i.test(selector);
}

/**
 * Check if selector contains name attribute
 */
function hasNameAttribute(selector: string): boolean {
  return /\[name=/i.test(selector);
}

/**
 * Check if selector contains a semantic href attribute
 */
function hasSemanticHref(selector: string): boolean {
  const hrefMatch = selector.match(/\[href[\^*$]?=["']([^"']+)["']\]/);
  if (!hrefMatch) return false;

  const hrefValue = hrefMatch[1];

  if (/^#/.test(hrefValue)) return false;
  if (/^(https?:)?\/\//.test(hrefValue)) return false;
  if (/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/.test(hrefValue)) return false;
  if (/\/\d{6,}/.test(hrefValue)) return false;
  if (/^\/[a-z]/i.test(hrefValue)) return true;
  if (/^[a-z][a-z0-9_-]*\//i.test(hrefValue)) return true;

  return false;
}

/**
 * Calculate depth of selector by counting combinators
 */
function getSelectorDepth(selector: string): number {
  let cleaned = selector.replace(/\[[^\]]+\]/g, '');
  cleaned = cleaned.replace(/:[a-z-]+\([^)]*\)/gi, ':pseudo');
  const combinators = cleaned.match(/\s*[>+~]\s*|\s+/g) || [];
  return combinators.length + 1;
}

/**
 * Count positional pseudo-selectors in the selector
 */
function countPositionalSelectors(selector: string): number {
  const matches = selector.match(/:nth-[^(\s]*(\([^)]*\))?|:first-[^\s>+~]*|:last-[^\s>+~]*|:only-[^\s>+~]*/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector contains unqualified generic tag
 */
function hasUnqualifiedGenericTag(selector: string): boolean {
  const components = selector.split(/\s*[>+~]\s*|\s+/);
  const genericTags = ['div', 'span', 'section', 'article'];

  for (const component of components) {
    const trimmed = component.trim().toLowerCase();
    if (genericTags.includes(trimmed) && !/[#.\[:]/.test(component)) {
      return true;
    }
  }
  return false;
}

/**
 * Count dynamically generated class names in the selector
 */
function countDynamicClasses(selector: string): number {
  const matches = selector.match(/\.[a-z]+-[a-f0-9]{6,}|\.css-[a-z0-9]+/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector contains framework/utility classes
 */
function hasImplementationClass(selector: string): boolean {
  const frameworkPatterns = [
    /\.(col|row|container|grid)-[^\s>+~]*/gi,
    /\.(flex|block|inline|hidden|visible)-[^\s>+~]*/gi,
    /\.(m|p|mt|mb|ml|mr|pt|pb)-\d[^\s>+~]*/gi,
    /\.(text|bg|border|rounded)-[^\s>+~]*/gi,
    /\.(w|h)-\d[^\s>+~]*|\.w-full|\.h-full/gi,
  ];

  return frameworkPatterns.some((pattern) => pattern.test(selector));
}

/**
 * Count text content pseudo-selectors in the selector
 */
function countTextContentSelectors(selector: string): number {
  const matches = selector.match(/:contains\([^)]*\)/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector uses adjacent sibling combinators
 */
function hasAdjacentCombinator(selector: string): boolean {
  return /[+~]/.test(selector);
}

/**
 * Check if selector contains bare HTML elements (tag-only selectors)
 */
function isBareHtmlElement(selector: string): boolean {
  const components = selector.split(/\s*[>+~]\s*|\s+/);
  const htmlElements = [
    'div',
    'section',
    'header',
    'footer',
    'nav',
    'main',
    'article',
    'aside',
    'p',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'span',
    'a',
    'img',
    'svg',
    'video',
    'audio',
    'picture',
    'canvas',
    'form',
    'input',
    'button',
    'label',
    'select',
    'textarea',
    'ul',
    'ol',
    'li',
    'figure',
    'figcaption',
    'table',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
    'dialog',
    'iframe',
  ];

  for (const component of components) {
    const trimmed = component.trim();
    if (htmlElements.includes(trimmed.toLowerCase()) && !/[#.\[:]/.test(trimmed)) {
      return true;
    }
  }
  return false;
}
