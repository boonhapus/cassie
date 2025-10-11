// Cassie - Pendo Extension Content Script
// Adds pulsing ghost indicators to feature rule edit buttons

(function() {
    'use strict';

    const PENDO_PINK = '#FF4876';
    const TARGET_SELECTOR = 'td > [data-cy="edit-feature-rule"]';
    const FEATURES_PAGE_PATTERN = /^https:\/\/app\.pendo\.io\/s\/[^\/]+\/features\/[^\/]+/;
    const TOOLTIP_TEXT = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.';

    // State for ghost visibility
    let ghostsVisible = true;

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
     * Create tooltip element
     */
    function createTooltip() {
        const tooltip = document.createElement('div');
        tooltip.className = 'cassie-tooltip';
        tooltip.textContent = TOOLTIP_TEXT;
        return tooltip;
    }

    /**
     * Create a pulsing ghost indicator element
     */
    function createGhostIndicator() {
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

        // Add tooltip
        const tooltip = createTooltip();
        container.appendChild(tooltip);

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

            // Add the ghost indicator
            const ghost = createGhostIndicator();
            parentTd.appendChild(ghost);
        });
    }

    /**
     * Remove all ghost indicators
     */
    function removeGhostIndicators() {
        const ghosts = document.querySelectorAll('.cassie-ghost-indicator');
        ghosts.forEach(ghost => ghost.remove());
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
