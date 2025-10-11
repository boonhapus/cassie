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

// ====================================================
// CORE IMPLEMENTATION
// ====================================================

/**
 * Get stability grade based on score
 * @param {number} score - Stability score (0-100)
 * @returns {object} Grade object with color, label, level, and rgb properties
 */
window.getStabilityGrade = function getStabilityGrade(score) {
  if (score >= 85) return { color: '🟢', label: 'Very Stable', level: 'green', rgb: '#10b981' };
  if (score >= 50) return { color: '🔵', label: 'Stable', level: 'blue', rgb: '#3b82f6' };
  if (score >= 35) return { color: '🟡', label: 'Weak', level: 'yellow', rgb: '#f59e0b' };
  if (score >= 15) return { color: '🟠', label: 'Fragile', level: 'orange', rgb: '#f97316' };
  return { color: '🔴', label: 'Very Fragile', level: 'red', rgb: '#ef4444' };
}


/**
 * Calculate stability score for a CSS selector
 * @param {string} selector - CSS selector to evaluate
 * @returns {object} Object with score (0-100) and details object indicating which rules applied
 */
window.calculateSelectorStability = function calculateSelectorStability(selector) {
  if (!selector || typeof selector !== 'string') {
    return { score: 0, details: {} };
  }

  // BASELINE: Start at 50
  let score = 50;
  const details = {};

  // =================================================
  // HIGH STABILITY INDICATORS (grant points)
  // =================================================

  if (hasDataTestAttribute(selector)) {
    score += 50;
    details.dataTestAttribute = true;
  }

  if (hasSemanticDataAttribute(selector)) {
    score += 30;
    details.semanticDataAttribute = true;
  }

  if (hasStaticId(selector)) {
    score += 25;
    details.staticId = true;
  }

  if (hasSemanticClass(selector)) {
    score += 20;
    details.semanticClass = true;
  }

  if (hasAriaAttribute(selector)) {
    score += 25;
    details.ariaAttribute = true;
  }

  if (hasNameAttribute(selector)) {
    score += 15;
    details.nameAttribute = true;
  }

  if (hasSemanticHref(selector)) {
    score += 15;
    details.semanticHref = true;
  }

  // =================================================
  // LOW STABILITY INDICATORS (penalties)
  // =================================================

  // Depth penalty - only penalize beyond depth of 2
  const depth = getSelectorDepth(selector);
  details.depth = depth;
  if (depth > 2) {
    const depthPenalty = (depth - 2) * 8;
    score -= depthPenalty;
    details.deepSelector = true;
    details.depthPenalty = depthPenalty;
  }

  // Count positional selectors (MULTI-COUNT: each instance is fragile)
  const positionalCount = countPositionalSelectors(selector);
  if (positionalCount > 0) {
    score -= positionalCount * 30;
    details.positionalSelector = true;
    details.positionalCount = positionalCount;
  }

  // Count dynamic classes (MULTI-COUNT: each instance is fragile)
  const dynamicClassCount = countDynamicClasses(selector);
  if (dynamicClassCount > 0) {
    score -= dynamicClassCount * 35;
    details.dynamicClass = true;
    details.dynamicClassCount = dynamicClassCount;
  }

  // Count text content selectors (MULTI-COUNT: each instance is fragile)
  const textContentCount = countTextContentSelectors(selector);
  if (textContentCount > 0) {
    score -= textContentCount * 15;
    details.textContentSelector = true;
    details.textContentCount = textContentCount;
  }

  // Single-count penalties (these are not multi-counted)
  if (hasUnqualifiedGenericTag(selector)) {
    score -= 20;
    details.unqualifiedGenericTag = true;
  }

  if (hasImplementationClass(selector)) {
    score -= 25;
    details.implementationClass = true;
  }

  if (hasAdjacentCombinator(selector)) {
    score -= 15;
    details.adjacentCombinator = true;
  }

  if (isBareHtmlElement(selector)) {
    score -= 25;
    details.bareHtmlElement = true;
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
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has data-testid, data-cy, etc.
 */
function hasDataTestAttribute(selector) {
  return /\[data-(test|cy|testid|qa|automation)/i.test(selector);
}

/**
 * Check if selector contains semantic data attributes or custom attributes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has data-* (non-test) or custom attributes
 */
function hasSemanticDataAttribute(selector) {
  // Match any data-* attribute that is NOT a test attribute
  const hasNonTestDataAttr = /\[data-(?!test|cy|testid|qa|automation)[a-z]/i.test(selector);

  // Match custom attributes (non-standard HTML attributes)
  // Standard attributes to exclude: id, class, style, href, src, alt, title, type, name, value, placeholder, disabled, readonly, required, checked, selected, for, action, method, target, rel, etc.
  const standardAttrs = /\[(id|class|style|href|src|alt|title|type|name|value|placeholder|disabled|readonly|required|checked|selected|for|action|method|target|rel|width|height|size|maxlength|minlength|min|max|step|pattern|accept|multiple|autocomplete|autofocus|enctype|novalidate|formaction|formenctype|formmethod|formnovalidate|formtarget|download|hreflang|media|ping|referrerpolicy|charset|content|http-equiv|lang|dir|tabindex|accesskey|contenteditable|draggable|dropzone|hidden|spellcheck|translate|role|aria-[a-z])/i;

  // Find all attribute selectors
  const attrMatches = selector.match(/\[([a-z][a-z0-9-]*)/gi);
  if (attrMatches) {
    for (const attr of attrMatches) {
      // Extract just the attribute name
      const attrName = attr.substring(1); // Remove leading [

      // If it's not a standard attribute and not data-*, it's a custom attribute
      if (!standardAttrs.test(`[${attrName}`) && !/^data-/i.test(attrName)) {
        return true;
      }
    }
  }

  return hasNonTestDataAttr;
}

/**
 * Check if selector contains a static (non-generated) ID
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has a non-numeric, stable ID
 */
function hasStaticId(selector) {
  // Check for #id format
  const hashIdMatch = selector.match(/#([a-zA-Z][\w-]*)/);
  if (hashIdMatch) {
    const idValue = hashIdMatch[1];
    return !/^\d+$/.test(idValue) && !/-\d{6,}$/.test(idValue);
  }

  // Check for [id="..."] or [id^="..."] or [id*="..."] format
  const attrIdMatch = selector.match(/\[id[\^*$]?=["']([^"']+)["']\]/);
  if (attrIdMatch) {
    const idValue = attrIdMatch[1];
    // Consider it stable if it starts with a letter and doesn't look generated
    return /^[a-zA-Z]/.test(idValue) && !/^\d+$/.test(idValue) && !/-\d{6,}$/.test(idValue);
  }

  return false;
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
 * Check if selector contains a semantic href attribute
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has a meaningful, non-dynamic href
 */
function hasSemanticHref(selector) {
  // Match href attribute selectors
  const hrefMatch = selector.match(/\[href[\^*$]?=["']([^"']+)["']\]/);
  if (!hrefMatch) return false;

  const hrefValue = hrefMatch[1];

  // Exclude hash-only anchors (e.g., #section1)
  if (/^#/.test(hrefValue)) return false;

  // Exclude external URLs (http://, https://, //)
  if (/^(https?:)?\/\//.test(hrefValue)) return false;

  // Exclude dynamic paths with UUIDs or long numeric IDs
  if (/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/.test(hrefValue)) return false;
  if (/\/\d{6,}/.test(hrefValue)) return false;

  // Include absolute paths starting with / that contain meaningful segments
  if (/^\/[a-z]/i.test(hrefValue)) return true;

  // Include relative paths with meaningful names
  if (/^[a-z][a-z0-9_-]*\//i.test(hrefValue)) return true;

  return false;
}

/**
 * Calculate depth of selector by counting combinators
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of selector levels (depth)
 */
function getSelectorDepth(selector) {
  // Remove attribute selectors to avoid counting spaces inside them
  let cleaned = selector.replace(/\[[^\]]+\]/g, '');

  // Remove pseudo-selectors with arguments to avoid counting spaces inside them
  cleaned = cleaned.replace(/:[a-z-]+\([^)]*\)/gi, ':pseudo');

  // Now count combinators: >, +, ~, or descendant (space)
  const combinators = cleaned.match(/\s*[>+~]\s*|\s+/g) || [];
  return combinators.length + 1;
}

/**
 * Count positional pseudo-selectors in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of positional selectors found
 */
function countPositionalSelectors(selector) {
  const matches = selector.match(/:nth-[^(\s]*(\([^)]*\))?|:first-[^\s>+~]*|:last-[^\s>+~]*|:only-[^\s>+~]*/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector contains positional pseudo-selectors
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has :nth-child, :first-child, etc.
 */
function hasPositionalSelector(selector) {
  return countPositionalSelectors(selector) > 0;
}

/**
 * Count unqualified generic tags in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of unqualified generic tags found
 */
function countUnqualifiedGenericTags(selector) {
  const components = selector.split(/\s*[>+~]\s*|\s+/);
  const genericTags = ['div', 'span', 'section', 'article'];
  let count = 0;

  for (const component of components) {
    const trimmed = component.trim().toLowerCase();
    // Check if it's a bare generic tag without qualifiers
    if (genericTags.includes(trimmed) && !/[#.\[:]/g.test(component)) {
      count++;
    }
  }

  return count;
}

/**
 * Check if selector starts with unqualified generic tag
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector starts with bare div, span, etc.
 */
function hasUnqualifiedGenericTag(selector) {
  return countUnqualifiedGenericTags(selector) > 0;
}

/**
 * Count dynamically generated class names in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of dynamic classes found
 */
function countDynamicClasses(selector) {
  const matches = selector.match(/\.[a-z]+-[a-f0-9]{6,}|\.css-[a-z0-9]+/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector contains dynamically generated class names
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has CSS-in-JS or hash-based classes
 */
function hasDynamicClass(selector) {
  return countDynamicClasses(selector) > 0;
}

/**
 * Count framework/utility classes in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of implementation classes found
 */
function countImplementationClasses(selector) {
  const frameworkPatterns = [
    /\.(col|row|container|grid)-[^\s>+~]*/gi,
    /\.(flex|block|inline|hidden|visible)-[^\s>+~]*/gi,
    /\.(m|p|mt|mb|ml|mr|pt|pb)-\d[^\s>+~]*/gi,
    /\.(text|bg|border|rounded)-[^\s>+~]*/gi,
    /\.(w|h)-\d[^\s>+~]*|\.w-full|\.h-full/gi
  ];

  let count = 0;
  for (const pattern of frameworkPatterns) {
    const matches = selector.match(pattern);
    if (matches) count += matches.length;
  }

  return count;
}

/**
 * Check if selector contains framework/utility classes
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has Bootstrap, Tailwind, etc. classes
 */
function hasImplementationClass(selector) {
  return countImplementationClasses(selector) > 0;
}

/**
 * Count text content pseudo-selectors in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of text content selectors found
 */
function countTextContentSelectors(selector) {
  const matches = selector.match(/:contains\([^)]*\)/gi);
  return matches ? matches.length : 0;
}

/**
 * Check if selector contains text content pseudo-selector
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has :contains()
 */
function hasTextContentSelector(selector) {
  return countTextContentSelectors(selector) > 0;
}

/**
 * Count adjacent sibling combinators in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of adjacent combinators found
 */
function countAdjacentCombinators(selector) {
  const matches = selector.match(/[+~]/g);
  return matches ? matches.length : 0;
}

/**
 * Check if selector uses adjacent sibling combinators
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector has + or ~ combinators
 */
function hasAdjacentCombinator(selector) {
  return countAdjacentCombinators(selector) > 0;
}

/**
 * Count bare HTML elements in the selector
 * @param {string} selector - CSS selector to check
 * @returns {number} Number of bare HTML elements found
 */
function countBareHtmlElements(selector) {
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

  let count = 0;
  for (const component of components) {
    const trimmed = component.trim();
    // Check if component is ONLY a tag name with no qualifiers (no #, ., [, :)
    if (htmlElements.includes(trimmed.toLowerCase()) && !/[#.\[:]/g.test(trimmed)) {
      count++;
    }
  }

  return count;
}

/**
 * Check if selector contains bare HTML elements (tag-only selectors)
 * @param {string} selector - CSS selector to check
 * @returns {boolean} True if selector contains components that are only tag names
 */
function isBareHtmlElement(selector) {
  return countBareHtmlElements(selector) > 0;
}
