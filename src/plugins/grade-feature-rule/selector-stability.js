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

(function(window) {
    'use strict';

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
            score += 35;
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
     */
    function hasDataTestAttribute(selector) {
        return /\[data-(test|cy|testid|qa|automation)/i.test(selector);
    }

    /**
     * Check if selector contains semantic data attributes or custom attributes
     */
    function hasSemanticDataAttribute(selector) {
        const hasNonTestDataAttr = /\[data-(?!test|cy|testid|qa|automation)[a-z]/i.test(selector);
        const standardAttrs = /\[(id|class|style|href|src|alt|title|type|name|value|placeholder|disabled|readonly|required|checked|selected|for|action|method|target|rel|width|height|size|maxlength|minlength|min|max|step|pattern|accept|multiple|autocomplete|autofocus|enctype|novalidate|formaction|formenctype|formmethod|formnovalidate|formtarget|download|hreflang|media|ping|referrerpolicy|charset|content|http-equiv|lang|dir|tabindex|accesskey|contenteditable|draggable|dropzone|hidden|spellcheck|translate|role|aria-[a-z])/i;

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
    function hasStaticId(selector) {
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
     */
    function hasAriaAttribute(selector) {
        return /\[aria-|role=/i.test(selector);
    }

    /**
     * Check if selector contains name attribute
     */
    function hasNameAttribute(selector) {
        return /\[name=/i.test(selector);
    }

    /**
     * Check if selector contains a semantic href attribute
     */
    function hasSemanticHref(selector) {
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
    function getSelectorDepth(selector) {
        let cleaned = selector.replace(/\[[^\]]+\]/g, '');
        cleaned = cleaned.replace(/:[a-z-]+\([^)]*\)/gi, ':pseudo');
        const combinators = cleaned.match(/\s*[>+~]\s*|\s+/g) || [];
        return combinators.length + 1;
    }

    /**
     * Count positional pseudo-selectors in the selector
     */
    function countPositionalSelectors(selector) {
        const matches = selector.match(/:nth-[^(\s]*(\([^)]*\))?|:first-[^\s>+~]*|:last-[^\s>+~]*|:only-[^\s>+~]*/gi);
        return matches ? matches.length : 0;
    }

    /**
     * Check if selector contains unqualified generic tag
     */
    function hasUnqualifiedGenericTag(selector) {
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
    function countDynamicClasses(selector) {
        const matches = selector.match(/\.[a-z]+-[a-f0-9]{6,}|\.css-[a-z0-9]+/gi);
        return matches ? matches.length : 0;
    }

    /**
     * Check if selector contains framework/utility classes
     */
    function hasImplementationClass(selector) {
        const frameworkPatterns = [
            /\.(col|row|container|grid)-[^\s>+~]*/gi,
            /\.(flex|block|inline|hidden|visible)-[^\s>+~]*/gi,
            /\.(m|p|mt|mb|ml|mr|pt|pb)-\d[^\s>+~]*/gi,
            /\.(text|bg|border|rounded)-[^\s>+~]*/gi,
            /\.(w|h)-\d[^\s>+~]*|\.w-full|\.h-full/gi
        ];

        return frameworkPatterns.some(pattern => pattern.test(selector));
    }

    /**
     * Count text content pseudo-selectors in the selector
     */
    function countTextContentSelectors(selector) {
        const matches = selector.match(/:contains\([^)]*\)/gi);
        return matches ? matches.length : 0;
    }

    /**
     * Check if selector uses adjacent sibling combinators
     */
    function hasAdjacentCombinator(selector) {
        return /[+~]/.test(selector);
    }

    /**
     * Check if selector contains bare HTML elements (tag-only selectors)
     */
    function isBareHtmlElement(selector) {
        const components = selector.split(/\s*[>+~]\s*|\s+/);
        const htmlElements = [
            'div', 'section', 'header', 'footer', 'nav', 'main', 'article', 'aside',
            'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'a',
            'img', 'svg', 'video', 'audio', 'picture', 'canvas',
            'form', 'input', 'button', 'label', 'select', 'textarea',
            'ul', 'ol', 'li',
            'figure', 'figcaption',
            'table', 'thead', 'tbody', 'tr', 'th', 'td',
            'dialog', 'iframe'
        ];

        for (const component of components) {
            const trimmed = component.trim();
            if (htmlElements.includes(trimmed.toLowerCase()) && !/[#.\[:]/.test(trimmed)) {
                return true;
            }
        }
        return false;
    }

})(window);
