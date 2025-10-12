# Plugin Development Conventions

This document outlines the conventions and best practices for developing Cassie plugins. Following these conventions ensures consistency, maintainability, and ease of collaboration.

## Naming Conventions

### Plugin IDs
- Format: `kebab-case`
- Examples: `grade-feature-rule`, `element-inspector`, `data-validator`
- Must be unique across all plugins
- Should be descriptive and concise

### Plugin Class Names
- Format: `PascalCase`
- Suffix: `Plugin`
- Examples: `GradeFeatureRulePlugin`, `ElementInspectorPlugin`
- Match the plugin ID semantically

### File Names
- Format: `kebab-case.js` or `kebab-case.css`
- Standard files:
  - `plugin.js` - Main plugin implementation
  - `manifest.js` - Plugin registration
  - `styles.css` - Plugin-specific styles
  - `README.md` - Plugin documentation

### CSS Class Names
- Prefix: `cassie-`
- Format: `cassie-plugin-component-state`
- Examples:
  - `.cassie-ghost-indicator`
  - `.cassie-tooltip-visible`
  - `.cassie-rule-item-active`

### Event Names
- Format: `plugin-id:event-name`
- Examples:
  - `grade-feature-rule:score-calculated`
  - `element-inspector:element-selected`
- Use descriptive names
- Document all emitted events

## Directory Structure

### Standard Plugin Directory
```
src/plugins/plugin-name/
├── plugin.js           # Main implementation (required)
├── manifest.js         # Registration (required)
├── styles.css          # Styles (optional)
├── README.md           # Documentation (recommended)
├── background.js       # Background script (optional)
├── popup.html          # Popup UI (optional)
├── popup.js            # Popup logic (optional)
└── utils/              # Utility functions (optional)
    ├── helper.js
    └── calculator.js
```

### Plugin with Multiple Components
```
src/plugins/complex-plugin/
├── plugin.js
├── manifest.js
├── styles.css
├── README.md
├── components/         # Reusable components
│   ├── tooltip.js
│   ├── modal.js
│   └── indicator.js
├── services/           # Business logic
│   ├── api.js
│   └── calculator.js
└── utils/              # Helper functions
    └── formatter.js
```

## Code Structure

### Plugin Class Structure
```javascript
(function(window) {
    'use strict';

    // 1. Constants (private to this plugin)
    const CONSTANT_VALUE = 'value';

    // 2. Helper functions (private to this plugin)
    function helperFunction() {
        // Implementation
    }

    // 3. Plugin class
    class MyPlugin extends window.CassieBasePlugin {
        // 3a. Constructor
        constructor(context) {
            super(context);
            // Initialize plugin state
            this.state = {};
        }

        // 3b. Lifecycle methods (in order)
        async initialize() { }
        async activate() { }
        async deactivate() { }
        async cleanup() { }
        shouldRun() { }

        // 3c. Public methods (alphabetical)
        doSomething() { }
        getSomething() { }

        // 3d. Private methods (prefix with _)
        _internalHelper() { }
        _processData() { }

        // 3e. Event handlers (suffix with Handler)
        clickHandler(event) { }
        keyPressHandler(event) { }
    }

    // 4. Export to global namespace
    window.CassiePlugins = window.CassiePlugins || {};
    window.CassiePlugins.MyPlugin = MyPlugin;

})(window);
```

### Manifest Structure
```javascript
(function(window) {
    'use strict';

    // 1. Get plugin class reference
    const MyPlugin = window.CassiePlugins?.MyPlugin;

    // 2. Validation
    if (!MyPlugin) {
        console.error('Cassie: MyPlugin class not found');
        return;
    }

    // 3. Manifest definition
    const manifest = {
        // Identity
        id: 'my-plugin',
        name: 'My Plugin',
        version: '1.0.0',
        description: 'Brief description',
        author: 'Author Name',

        // Plugin class
        class: MyPlugin,

        // Capabilities
        capabilities: {
            contentScript: true,
            popup: false,
            background: false
        },

        // URL patterns
        urlPatterns: [
            /^https:\/\/example\.com\/.*/
        ],

        // Settings
        settings: {
            enabled: true,
            // Custom settings
        },

        // Dependencies
        dependencies: []
    };

    // 4. Registration
    if (window.CassiePluginRegistry) {
        window.CassiePluginRegistry.register(manifest);
    }

})(window);
```

## Documentation

### Plugin README Template
```markdown
# Plugin Name

Brief description of what the plugin does.

## Features

- Feature 1
- Feature 2
- Feature 3

## Configuration

### Settings
\`\`\`javascript
settings: {
    setting1: defaultValue,
    setting2: defaultValue
}
\`\`\`

## Usage

How to use the plugin...

## Technical Details

Implementation details...

## Events

List of emitted events...

## API

Public methods exposed by the plugin...

## License

See main project LICENSE file.
```

### Code Comments

#### JSDoc for Public Methods
```javascript
/**
 * Calculate the stability score for a CSS selector
 * @param {string} selector - CSS selector to evaluate
 * @returns {Object} Object with score and details
 * @throws {Error} If selector is invalid
 */
calculateScore(selector) {
    // Implementation
}
```

#### Inline Comments
```javascript
// Good: Explain WHY, not WHAT
// We use a debounce here to avoid excessive DOM queries
// when the user is rapidly scrolling through the page
clearTimeout(this.timeout);
this.timeout = setTimeout(() => {
    this.updateIndicators();
}, 100);

// Bad: Explain WHAT (code should be self-documenting)
// Clear the timeout
clearTimeout(this.timeout);
```

## Error Handling

### Standard Pattern
```javascript
async activate() {
    try {
        // Plugin logic
        this.setupObservers();
        this.injectUI();
    } catch (error) {
        this.logger.error('Failed to activate:', error);
        // Cleanup partial state
        this.cleanup();
        throw error; // Re-throw for plugin system to handle
    }
}
```

### Validation
```javascript
processData(data) {
    // Validate input
    if (!data || typeof data !== 'object') {
        this.logger.warn('Invalid data provided:', data);
        return null;
    }

    // Process with confidence
    return this.transform(data);
}
```

## Performance

### DOM Operations
```javascript
// ❌ Bad: Multiple DOM queries
elements.forEach(el => {
    document.querySelector('.container').appendChild(el);
});

// ✅ Good: Query once, reuse
const container = document.querySelector('.container');
elements.forEach(el => {
    container.appendChild(el);
});
```

### Event Listeners
```javascript
// ❌ Bad: No cleanup
activate() {
    document.addEventListener('click', this.handler);
}

// ✅ Good: Proper cleanup
activate() {
    this.handler = this.handler.bind(this);
    document.addEventListener('click', this.handler);
}

deactivate() {
    document.removeEventListener('click', this.handler);
}
```

### Debouncing
```javascript
// ✅ Always debounce frequent operations
setupObserver() {
    this.observer = new MutationObserver(() => {
        clearTimeout(this.debounceTimeout);
        this.debounceTimeout = setTimeout(() => {
            this.handleMutation();
        }, 100);
    });
}
```

## CSS Conventions

### Structure
```css
/* 1. CSS Variables */
:root {
    --cassie-plugin-color: #ff4876;
    --cassie-plugin-size: 20px;
}

/* 2. Base elements */
.cassie-plugin-container {
    /* Layout */
    position: relative;
    display: flex;

    /* Sizing */
    width: 100%;
    height: auto;

    /* Styling */
    background: white;
    border: 1px solid var(--cassie-plugin-color);

    /* Animation */
    transition: all 0.2s ease;
}

/* 3. States */
.cassie-plugin-container.cassie-active {
    background: var(--cassie-plugin-color);
}

/* 4. Modifiers */
.cassie-plugin-container--large {
    font-size: 1.2em;
}

/* 5. Children */
.cassie-plugin-container .cassie-plugin-item {
    padding: 8px;
}

/* 6. Animations */
@keyframes cassie-plugin-fade {
    from { opacity: 0; }
    to { opacity: 1; }
}
```

### Best Practices
```css
/* ✅ Use specific selectors */
.cassie-plugin-tooltip { }

/* ❌ Avoid overly generic selectors */
div.tooltip { }

/* ✅ Use CSS variables for theming */
color: var(--cassie-plugin-color);

/* ❌ Hard-code values */
color: #ff4876;

/* ✅ Namespace animations */
@keyframes cassie-plugin-spin { }

/* ❌ Generic animation names */
@keyframes spin { }
```

## Testing

### Manual Testing Checklist
- [ ] Plugin loads without errors
- [ ] Plugin activates on correct pages
- [ ] Plugin deactivates on incorrect pages
- [ ] UI elements appear correctly
- [ ] Events fire as expected
- [ ] Keyboard shortcuts work
- [ ] No console errors or warnings
- [ ] Performance is acceptable
- [ ] Works across page navigations
- [ ] Cleanup is complete on deactivation

### Console Testing
```javascript
// Test plugin registration
console.log(window.CassiePluginRegistry.getAllPlugins());

// Test plugin state
console.log(window.CassiePluginRegistry.getPlugin('my-plugin'));

// Test event bus
window.CassiePluginRegistry.eventBus.addEventListener('test',
    e => console.log('Event received:', e.detail)
);
```

## Version Control

### Commit Messages
- Format: `type(scope): description`
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
- Examples:
  - `feat(grade-feature-rule): add keyboard shortcut`
  - `fix(tooltip): correct positioning on small screens`
  - `docs(plugin): update README with new features`

### Branch Naming
- Feature: `feature/plugin-name/description`
- Bugfix: `fix/plugin-name/description`
- Examples:
  - `feature/grade-feature-rule/add-export-functionality`
  - `fix/tooltip/positioning-issue`

## Accessibility

### ARIA Labels
```javascript
// ✅ Add ARIA labels to interactive elements
const button = document.createElement('button');
button.setAttribute('aria-label', 'Copy selector');
button.setAttribute('role', 'button');
```

### Keyboard Navigation
```javascript
// ✅ Support keyboard shortcuts
keyPressHandler(event) {
    // Document shortcuts in README
    if (event.altKey && event.key === 'c') {
        event.preventDefault();
        this.toggle();
    }
}
```

### Focus Management
```javascript
// ✅ Manage focus for modal/overlay elements
showModal() {
    this.modal.style.display = 'block';
    this.modal.focus();
}
```

## Security

### Content Security Policy
```javascript
// ✅ Avoid inline scripts
const button = document.createElement('button');
button.addEventListener('click', this.handler);

// ❌ Never use inline event handlers
button.onclick = () => { };
```

### XSS Prevention
```javascript
// ✅ Escape user input
escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ❌ Never use innerHTML with user input
element.innerHTML = userInput;
```

## Review Checklist

Before submitting a plugin:

### Code Quality
- [ ] Follows naming conventions
- [ ] Proper error handling
- [ ] No console.log (use this.logger)
- [ ] Code is well-commented
- [ ] No linting errors

### Functionality
- [ ] All features work as expected
- [ ] No errors in console
- [ ] Proper cleanup on deactivate
- [ ] Events are properly handled

### Performance
- [ ] DOM queries are optimized
- [ ] Event listeners are cleaned up
- [ ] Observers are disconnected
- [ ] No memory leaks

### Documentation
- [ ] README is complete
- [ ] Code is commented
- [ ] Events are documented
- [ ] Settings are explained

### Testing
- [ ] Tested in target browsers
- [ ] Tested on target pages
- [ ] Tested edge cases
- [ ] Tested error conditions

## Resources

- [Architecture Documentation](./ARCHITECTURE.md)
- [Plugin Development Guide](../src/plugins/README.md)
- [Migration Guide](./MIGRATION_GUIDE.md)
- [JavaScript Style Guide](https://github.com/airbnb/javascript)
- [CSS Guidelines](https://cssguidelin.es/)

## Questions?

If you have questions about these conventions:

1. Check existing plugins for examples
2. Review the documentation
3. Open a discussion on GitHub
4. Ask in team chat/forum

## License

See main project LICENSE file.
