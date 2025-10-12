// Cassie - Pendo Extension Content Script
// Adds pulsing ghost indicators to feature rule edit buttons

(function() {
    'use strict';

    const PENDO_PINK = '#FF4876';
    const TARGET_SELECTOR = 'td > [data-cy="edit-feature-rule"]';
    const FEATURES_PAGE_PATTERN = /^https:\/\/app\.pendo\.io\/s\/[^\/]+\/features\/[^\/]+/;
    const SELECTOR_TEXT_PATH = '.pendo-editable-content__text span';

    // State for ghost visibility
    let ghostsVisible = true;

    // Note: calculateSelectorStability() and getStabilityGrade() are provided by selectorStability.js
    // which is loaded before this script in manifest.json

    // Cassie ghost SVG icon (no dots, just the ghost)
    const CASSIE_GHOST_SVG = `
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

    /**
     * Check if current URL matches the features page pattern
     */
    function isOnFeaturesPage() {
        return FEATURES_PAGE_PATTERN.test(window.location.href);
    }

    /**
     * Extract CSS selector from the element's cell
     */
    function extractSelectorFromCell(editButton) {
        try {
            const parentTd = editButton.closest('td');
            if (!parentTd) return null;

            // Try editable version first (with pendo-editable-content__text)
            let selectorSpan = parentTd.querySelector(SELECTOR_TEXT_PATH);

            // If not found, try non-editable version (direct span child of edit button)
            if (!selectorSpan) {
                // The span is a direct child of the edit button div
                selectorSpan = editButton.querySelector(':scope > span');
            }

            if (!selectorSpan) return null;

            return selectorSpan.textContent.trim();
        } catch (e) {
            console.error('Cassie: Error extracting selector:', e);
            return null;
        }
    }

    /**
     * Create tooltip element with selector evaluation
     */
    function createTooltip(selector) {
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

        const { score, details } = window.calculateSelectorStability(selector);
        const grade = window.getStabilityGrade(score);

        // Build the rules checklist - ALL rules, showing which apply
        const rules = [
            {
                label: 'Data test attribute',
                key: 'dataTestAttribute',
                points: 50,
                description: 'data-testid, data-cy, etc.',
                penalty: false
            },
            {
                label: 'Semantic data attribute',
                key: 'semanticDataAttribute',
                points: 30,
                description: 'data-role, data-component, etc.',
                penalty: false
            },
            {
                label: 'ARIA attribute',
                key: 'ariaAttribute',
                points: 25,
                description: 'aria-*, role',
                penalty: false
            },
            {
                label: 'Static ID',
                key: 'staticId',
                points: 25,
                description: 'Non-generated ID',
                penalty: false
            },
            {
                label: 'Semantic class',
                key: 'semanticClass',
                points: 20,
                description: 'Purpose-based classes',
                penalty: false
            },
            {
                label: 'Name attribute',
                key: 'nameAttribute',
                points: 15,
                description: 'Form element names',
                penalty: false
            },
            {
                label: 'Semantic href',
                key: 'semanticHref',
                points: 15,
                description: 'Meaningful href paths',
                penalty: false
            },
            {
                label: 'Deep selector',
                key: 'deepSelector',
                points: details.depthPenalty || 0,
                description: `Depth: ${details.depth} levels`,
                penalty: true
            },
            {
                label: 'Dynamic class',
                key: 'dynamicClass',
                points: details.dynamicClassCount ? details.dynamicClassCount * 35 : 35,
                description: 'CSS-in-JS or hash-based',
                penalty: true
            },
            {
                label: 'Positional selector',
                key: 'positionalSelector',
                points: details.positionalCount ? details.positionalCount * 30 : 30,
                description: ':nth-child, :first-child, etc.',
                penalty: true
            },
            {
                label: 'Implementation class',
                key: 'implementationClass',
                points: 25,
                description: 'Framework/utility classes',
                penalty: true
            },
            {
                label: 'Bare HTML element',
                key: 'bareHtmlElement',
                points: 25,
                description: 'Tag-only selectors',
                penalty: true
            },
            {
                label: 'Unqualified generic tag',
                key: 'unqualifiedGenericTag',
                points: 20,
                description: 'div, span without qualifiers',
                penalty: true
            },
            {
                label: 'Text content selector',
                key: 'textContentSelector',
                points: details.textContentCount ? details.textContentCount * 15 : 15,
                description: ':contains()',
                penalty: true
            },
            {
                label: 'Adjacent combinator',
                key: 'adjacentCombinator',
                points: 15,
                description: '+ or ~ combinators',
                penalty: true
            }
        ];

        // Sort rules: active rules first, then inactive
        const sortedRules = rules.sort((a, b) => {
            const aApplies = details[a.key] ? 1 : 0;
            const bApplies = details[b.key] ? 1 : 0;
            return bApplies - aApplies; // Active rules first
        });

        // Build HTML for ALL rules, showing which ones apply
        const rulesHtml = sortedRules
            .map(rule => {
                const applies = details[rule.key];
                const icon = applies ? (rule.penalty ? '❌' : '✅') : '○';
                const pointsClass = applies ? (rule.penalty ? 'penalty' : 'bonus') : 'neutral';
                const itemClass = applies ? 'cassie-rule-item' : 'cassie-rule-item cassie-rule-inactive';
                const pointsDisplay = rule.points > 0 ? `${rule.penalty ? '-' : '+'}${rule.points}` : '—';

                return `
                    <div class="${itemClass}">
                        <div class="cassie-rule-main">
                            <span class="cassie-rule-icon">${icon}</span>
                            <span class="cassie-rule-label">${rule.label}</span>
                            <span class="cassie-rule-points ${pointsClass}">${pointsDisplay}</span>
                        </div>
                        <div class="cassie-rule-description">${rule.description}</div>
                    </div>
                `;
            })
            .join('');

        tooltip.innerHTML = `
            <div class="cassie-tooltip-header">
                <div class="cassie-tooltip-score" style="background-color: ${grade.rgb};">
                    <span class="cassie-score-indicator">${grade.color}</span>
                    <span class="cassie-score-value">${score}</span>
                </div>
                <div class="cassie-tooltip-grade">${grade.label}</div>
            </div>
            <div class="cassie-tooltip-selector">
                <div class="cassie-selector-container">
                    <code>${selector}</code>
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

        // Add copy button functionality
        const copyButton = tooltip.querySelector('.cassie-copy-button');
        copyButton.addEventListener('click', (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(selector).then(() => {
                const copyText = copyButton.querySelector('.cassie-copy-text');
                const copyIcon = copyButton.querySelector('.cassie-copy-icon');
                const originalText = copyText.textContent;
                const originalIcon = copyIcon.textContent;

                // Update button to show success
                copyButton.classList.add('copied');
                copyText.textContent = 'Copied!';
                copyIcon.textContent = '✓';

                // Reset after 2 seconds
                setTimeout(() => {
                    copyButton.classList.remove('copied');
                    copyText.textContent = originalText;
                    copyIcon.textContent = originalIcon;
                }, 2000);
            }).catch(err => {
                console.error('Cassie: Failed to copy selector:', err);
            });
        });

        return tooltip;
    }

    /**
     * Position tooltip near the ghost indicator
     */
    function positionTooltip(tooltip, ghostElement) {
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
        let top = ghostRect.top + (ghostRect.height / 2) - (tooltipRect.height / 2);

        // Keep tooltip within viewport
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        // If tooltip goes off the right edge, position it to the left of the ghost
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
     * Create a pulsing ghost indicator element
     */
    function createGhostIndicator(editButton) {
        const container = document.createElement('div');
        container.className = 'cassie-ghost-indicator';
        container.innerHTML = CASSIE_GHOST_SVG;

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
        const selector = extractSelectorFromCell(editButton);
        const tooltip = createTooltip(selector);

        // IMPORTANT: Append tooltip to body so it floats freely
        document.body.appendChild(tooltip);

        // Handle tooltip positioning and hover state
        let isTooltipHovered = false;
        let isGhostHovered = false;
        let hideTimeout = null;

        const showTooltip = () => {
            if (hideTimeout) {
                clearTimeout(hideTimeout);
                hideTimeout = null;
            }
            positionTooltip(tooltip, container);
            tooltip.classList.add('cassie-tooltip-visible');
        };

        const hideTooltip = () => {
            hideTimeout = setTimeout(() => {
                if (!isTooltipHovered && !isGhostHovered) {
                    tooltip.classList.remove('cassie-tooltip-visible');
                }
            }, 100);
        };

        container.addEventListener('mouseenter', () => {
            isGhostHovered = true;
            showTooltip();
        });

        container.addEventListener('mouseleave', () => {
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

        // Cleanup: remove tooltip from body when ghost is removed
        container._tooltip = tooltip;

        return container;
    }

    /**
     * Add ghost indicators to all matching elements
     */
    function addGhostIndicators() {
        if (!isOnFeaturesPage()) {
            return;
        }

        const elements = document.querySelectorAll(TARGET_SELECTOR);

        elements.forEach(element => {
            // Check if indicator already exists
            const parentTd = element.closest('td');
            if (!parentTd || parentTd.querySelector('.cassie-ghost-indicator')) {
                return;
            }

            // Ensure parent td has relative positioning
            const computedStyle = window.getComputedStyle(parentTd);
            if (computedStyle.position === 'static') {
                parentTd.style.position = 'relative';
            }

            // Add the ghost indicator with selector evaluation
            const ghost = createGhostIndicator(element);
            parentTd.appendChild(ghost);
        });
    }

    /**
     * Remove all ghost indicators
     */
    function removeGhostIndicators() {
        const ghosts = document.querySelectorAll('.cassie-ghost-indicator');
        ghosts.forEach(ghost => {
            // Clean up tooltip from body
            if (ghost._tooltip && ghost._tooltip.parentNode) {
                ghost._tooltip.remove();
            }
            ghost.remove();
        });
    }

    /**
     * Toggle ghost visibility
     */
    function toggleGhostVisibility() {
        ghostsVisible = !ghostsVisible;
        const ghosts = document.querySelectorAll('.cassie-ghost-indicator');

        ghosts.forEach(ghost => {
            if (ghostsVisible) {
                ghost.classList.remove('cassie-hidden');
            } else {
                ghost.classList.add('cassie-hidden');
            }
        });
    }

    /**
     * Handle keyboard shortcuts
     */
    function handleKeyPress(event) {
        // Check for ALT + C (or OPTION + C on Mac)
        if (event.altKey && (event.key === 'c' || event.key === 'C')) {
            event.preventDefault();
            toggleGhostVisibility();
        }
    }

    /**
     * Handle URL changes (for SPA navigation)
     */
    function handleUrlChange() {
        if (isOnFeaturesPage()) {
            addGhostIndicators();
        } else {
            removeGhostIndicators();
        }
    }

    /**
     * Initialize the extension
     */
    function init() {
        // Initial check and setup
        handleUrlChange();

        // Add keyboard shortcut listener
        document.addEventListener('keydown', handleKeyPress);

        // Watch for DOM changes to catch dynamically loaded elements
        const observer = new MutationObserver((mutations) => {
            if (isOnFeaturesPage()) {
                // Debounce the addGhostIndicators call
                clearTimeout(observer.timeout);
                observer.timeout = setTimeout(addGhostIndicators, 100);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // Listen for URL changes (SPA navigation)
        let lastUrl = location.href;
        new MutationObserver(() => {
            const currentUrl = location.href;
            if (currentUrl !== lastUrl) {
                lastUrl = currentUrl;
                handleUrlChange();
            }
        }).observe(document, { subtree: true, childList: true });

        // Also listen for popstate events
        window.addEventListener('popstate', handleUrlChange);

        // Listen for pushState and replaceState
        const pushState = history.pushState;
        const replaceState = history.replaceState;

        history.pushState = function() {
            pushState.apply(history, arguments);
            handleUrlChange();
        };

        history.replaceState = function() {
            replaceState.apply(history, arguments);
            handleUrlChange();
        };
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
