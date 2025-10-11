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
 * 5. Generic selectors - Highly coupled to DOM structure
 * 6. Positional/framework selectors - Break easily with UI changes
 */

// ====================================================
// CORE IMPLEMENTATION
// ====================================================

/**
 * Get stability grade based on score
 * @param {number} score - Stability score (0-100)
 * @returns {object} Grade object with color, label, and level properties
 */
function getStabilityGrade(score) {
  if (score >= 70) return { color: '🟢', label: 'Stable', level: 'green' };
  if (score >= 40) return { color: '🟡', label: 'Moderate', level: 'yellow' };
  return { color: '🔴', label: 'Fragile', level: 'red' };
}


/**
 * Calculate stability score for a CSS selector
 * @param {string} selector - CSS selector to evaluate
 * @returns {number} Stability score from 0-100 (higher = more stable)
 */
function calculateSelectorStability(selector) {
  if (!selector || typeof selector !== 'string') {
    return 0;
  }

  // BASELINE
  let score = 50;

  // =================================================
  // HIGH STABILITY INDICATORS (grant points)
  // =================================================

  if (hasDataTestAttribute(selector)) {
    score += 50;
  }
  
  if (hasSemanticDataAttribute(selector)) {
    score += 30;
  }
  
  if (hasStaticId(selector)) {
    score += 25;
  }
  
  if (hasSemanticClass(selector)) {
    score += 20;
  }
  
  if (hasAriaAttribute(selector)) {
    score += 25;
  }
  
  if (hasNameAttribute(selector)) {
    score += 15;
  }
  
  // =================================================
  // LOW STABILITY INDICATORS (penalities)
  // =================================================
  
  const depth = getSelectorDepth(selector);

  if (depth > 3) {
    score -= (depth - 3) * 8;
  }
  
  if (hasPositionalSelector(selector)) {
    score -= 30;
  }
  
  if (hasUnqualifiedGenericTag(selector)) {
    score -= 20;
  }
  
  if (hasDynamicClass(selector)) {
    score -= 35;
  }
  
  if (hasImplementationClass(selector)) {
    score -= 25;
  }
  
  if (hasTextContentSelector(selector)) {
    score -= 20;
  }
  
  if (hasAdjacentCombinator(selector)) {
    score -= 15;
  }

  if (isBareHtmlElement(selector)) {
    score -= 25;
  }

  // Clamp to 0-100 range
  return Math.max(0, Math.min(100, score));
}

// ====================================================
// HELPER FUNCTIONS
// ====================================================

/**
 * Check if selector contains data test attributes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has data-testid, data-cy, etc.
 */
function hasDataTestAttribute(selector) {
  return /\[data-(test|cy|testid|qa|automation)/i.test(selector);
}

/**
 * Check if selector contains semantic data attributes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has data-role, data-component, etc.
 */
function hasSemanticDataAttribute(selector) {
  return /\[data-(role|component|action|state|id)/i.test(selector);
}

/**
 * Check if selector contains a static (non-generated) ID
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has a non-numeric, stable ID
 */
function hasStaticId(selector) {
  const idMatch = selector.match(/#([a-zA-Z][\w-]*)/);
  if (!idMatch) return false;

  const idValue = idMatch[1];
  return !/^\d+$/.test(idValue) && !/-\d{6,}$/.test(idValue);
}

/**
 * Check if selector contains semantic class names
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has BEM-style or purpose-based class names
 */
function hasSemanticClass(selector) {
  const semanticPatterns = [
    /\.(button|btn|submit|cancel|close|open)/i,
    /\.(modal|dialog|dropdown|menu|nav)/i,
    /\.(header|footer|sidebar|content|main)/i,
    /\.(user|profile|card|item|list)/i,
    /\.(form|input|select|checkbox|radio)/i,
    /\.(primary|secondary|success|error|warning)/i
  ];

  return semanticPatterns.some(pattern => pattern.test(selector));
}

/**
 * Check if selector contains ARIA attributes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has aria-* or role attributes
 */
function hasAriaAttribute(selector) {
  return /\[aria-|role=/i.test(selector);
}

/**
 * Check if selector contains name attribute
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has name attribute
 */
function hasNameAttribute(selector) {
  return /\[name=/i.test(selector);
}

/**
 * Calculate depth of selector by counting combinators
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of selector levels (depth)
 */
function getSelectorDepth(selector) {
  const cleaned = selector.replace(/\[[^\]]+\]/g, '');
  const combinators = cleaned.match(/\s*[>+~]\s*|\s+/g) || [];
  return combinators.length + 1;
}

/**
 * Check if selector contains positional pseudo-selectors
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has :nth-child, :first-child, etc.
 */
function hasPositionalSelector(selector) {
  return /:nth-|:first-|:last-|:only-/i.test(selector);
}

/**
 * Check if selector starts with unqualified generic tag
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector starts with bare div, span, etc.
 */
function hasUnqualifiedGenericTag(selector) {
  const genericTags = /^(div|span|section|article)(?:\s|$|[>+~])/i;
  return genericTags.test(selector.trim());
}

/**
 * Check if selector contains dynamically generated class names
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has CSS-in-JS or hash-based classes
 */
function hasDynamicClass(selector) {
  return /\.[a-z]+-[a-f0-9]{6,}|\.css-[a-z0-9]+/i.test(selector);
}

/**
 * Check if selector contains framework/utility classes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has Bootstrap, Tailwind, etc. classes
 */
function hasImplementationClass(selector) {
  const frameworkPatterns = [
    /\.(col|row|container|grid)-/i,
    /\.(flex|block|inline|hidden|visible)-/i,
    /\.(m|p|mt|mb|ml|mr|pt|pb)-\d/i,
    /\.(text|bg|border|rounded)-/i,
    /\.(w|h)-\d|\.w-full|\.h-full/i
  ];

  return frameworkPatterns.some(pattern => pattern.test(selector));
}

/**
 * Check if selector contains text content pseudo-selector
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has :contains()
 */
function hasTextContentSelector(selector) {
  return /:contains\(/i.test(selector);
}

/**
 * Check if selector uses adjacent sibling combinators
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has + or ~ combinators
 */
function hasAdjacentCombinator(selector) {
  return /[+~]/.test(selector);
}

/**
 * Check if selector contains bare HTML elements (tag-only selectors)
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector contains components that are only tag names
 */
function isBareHtmlElement(selector) {
  const components = selector.split(/\s*[>+~]\s*|\s+/);

  // COMMON HTML ELEMENTS (not exhaustive, but covers most common cases)
  const htmlElements = [
    // Layout & Structure
    'div', 'section', 'header', 'footer', 'nav', 'main', 'article', 'aside',
    
    // Text & Content
    'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'a',
    
    // Media
    'img', 'svg', 'video', 'audio', 'picture', 'canvas',
    
    // Forms
    'form', 'input', 'button', 'label', 'select', 'textarea',
    
    // Lists
    'ul', 'ol', 'li',
    
    // Grouping
    'figure', 'figcaption',
    
    // Tables
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    
    // Interactive
    'dialog', 'iframe'
  ];

  return components.some(component => {
    const trimmed = component.trim();
    // Check if component is ONLY a tag name with no qualifiers (no #, ., [, :)
    return htmlElements.includes(trimmed.toLowerCase()) && !/[#.\[:]/g.test(trimmed);
  });
}
