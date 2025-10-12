# Migration Guide: Monolithic to Plugin Architecture

This guide explains the transition from the original monolithic structure to the new plugin-based architecture.

## Overview of Changes

### Before (Monolithic)
```
src/
├── content.js              # All functionality in one file
├── content.css             # All styles in one file
├── selectorStability.js    # Selector scoring logic
└── firefox.manifest.json   # Extension manifest
```

### After (Plugin Architecture)
```
src/
├── core/
│   ├── plugin-loader.js    # Plugin system
│   └── content-loader.js   # Entry point
├── plugins/
│   └── grade-feature-rule/
│       ├── plugin.js        # Feature grading logic
│       ├── manifest.js      # Plugin registration
│       ├── selector-stability.js  # Selector scoring
│       └── styles.css       # Plugin styles
└── firefox.manifest.json    # Extension manifest
```

## Key Changes

### 1. Code Organization

**Old Structure:**
- Single `content.js` file with all functionality
- Tightly coupled code
- Hard to add new features
- Global namespace pollution

**New Structure:**
- Modular plugin system
- Each plugin is self-contained
- Easy to add/remove features
- Isolated namespaces

### 2. Initialization

**Old (`content.js`):**
```javascript
(function() {
    'use strict';

    function init() {
        handleUrlChange();
        // Setup event listeners
        // Start observers
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
```

**New (`core/content-loader.js`):**
```javascript
async function initializePlugins() {
    const registry = window.CassiePluginRegistry;
    const plugins = registry.getAllPlugins();

    for (const plugin of plugins) {
        await registry.initialize(plugin.manifest.id);
        await registry.activate(plugin.manifest.id);
    }
}

onReady(() => initializePlugins());
```

### 3. Plugin Implementation

**Old (Direct Implementation):**
```javascript
// content.js
function addGhostIndicators() {
    const elements = document.querySelectorAll(TARGET_SELECTOR);
    elements.forEach(element => {
        // Add ghost indicator
    });
}
```

**New (Plugin Class):**
```javascript
// plugins/grade-feature-rule/plugin.js
class GradeFeatureRulePlugin extends window.CassieBasePlugin {
    async activate() {
        this.addGhostIndicators();
    }

    addGhostIndicators() {
        const elements = document.querySelectorAll(TARGET_SELECTOR);
        elements.forEach(element => {
            // Add ghost indicator
        });
    }
}
```

### 4. Lifecycle Management

**Old:**
- No formal lifecycle
- Manual cleanup in various places
- Hard to enable/disable features

**New:**
```javascript
class Plugin extends CassieBasePlugin {
    async initialize() { /* Setup */ }
    async activate() { /* Start */ }
    async deactivate() { /* Stop */ }
    async cleanup() { /* Release */ }
}
```

### 5. Event Handling

**Old:**
```javascript
// Direct event listeners
document.addEventListener('keydown', handleKeyPress);
window.addEventListener('popstate', handleUrlChange);
```

**New:**
```javascript
// Managed by lifecycle
async activate() {
    document.addEventListener('keydown', this.handleKeyPress);
}

async deactivate() {
    document.removeEventListener('keydown', this.handleKeyPress);
}
```

### 6. Configuration

**Old:**
```javascript
// Hard-coded constants
const PENDO_PINK = '#FF4876';
const TARGET_SELECTOR = 'td > [data-cy="edit-feature-rule"]';
```

**New:**
```javascript
// Manifest configuration
manifest: {
    settings: {
        ghostColor: '#FF4876',
        targetSelector: 'td > [data-cy="edit-feature-rule"]'
    }
}
```

## File Mapping

| Old File | New Location | Notes |
|----------|--------------|-------|
| `content.js` | `plugins/grade-feature-rule/plugin.js` | Refactored into plugin class |
| `content.css` | `plugins/grade-feature-rule/styles.css` | Moved to plugin directory |
| `selectorStability.js` | `plugins/grade-feature-rule/selector-stability.js` | Moved to plugin directory |
| N/A | `core/plugin-loader.js` | New: Plugin system core |
| N/A | `core/content-loader.js` | New: Initialization logic |
| N/A | `plugins/grade-feature-rule/manifest.js` | New: Plugin registration |

## Code Migration Examples

### Example 1: Simple Function

**Old:**
```javascript
function isOnFeaturesPage() {
    return FEATURES_PAGE_PATTERN.test(window.location.href);
}
```

**New:**
```javascript
shouldRun() {
    return FEATURES_PAGE_PATTERN.test(window.location.href);
}
```

### Example 2: State Management

**Old:**
```javascript
let ghostsVisible = true;

function toggleGhostVisibility() {
    ghostsVisible = !ghostsVisible;
    // Update UI
}
```

**New:**
```javascript
constructor(context) {
    super(context);
    this.ghostsVisible = true;
}

toggleGhostVisibility() {
    this.ghostsVisible = !this.ghostsVisible;
    // Update UI
}
```

### Example 3: Event Listeners

**Old:**
```javascript
function init() {
    document.addEventListener('keydown', handleKeyPress);
}

function handleKeyPress(event) {
    if (event.altKey && event.key === 'c') {
        toggleGhostVisibility();
    }
}
```

**New:**
```javascript
async activate() {
    this.handleKeyPress = this.handleKeyPress.bind(this);
    document.addEventListener('keydown', this.handleKeyPress);
}

async deactivate() {
    document.removeEventListener('keydown', this.handleKeyPress);
}

handleKeyPress(event) {
    if (event.altKey && event.key === 'c') {
        this.toggleGhostVisibility();
    }
}
```

### Example 4: Logging

**Old:**
```javascript
console.log('Cassie: Initialized plugin');
console.error('Cassie: Error extracting selector:', e);
```

**New:**
```javascript
this.logger.log('Initialized plugin');
this.logger.error('Error extracting selector:', e);
```

## Manifest Changes

**Old (`firefox.manifest.json`):**
```json
{
    "content_scripts": [{
        "js": [
            "vendor/browser-polyfill.min.js",
            "vendor/sizzle.min.js",
            "selectorStability.js",
            "content.js"
        ],
        "css": ["content.css"]
    }]
}
```

**New (`firefox.manifest.json`):**
```json
{
    "content_scripts": [{
        "js": [
            "vendor/browser-polyfill.min.js",
            "vendor/sizzle.min.js",
            "core/plugin-loader.js",
            "plugins/grade-feature-rule/selector-stability.js",
            "plugins/grade-feature-rule/plugin.js",
            "plugins/grade-feature-rule/manifest.js",
            "core/content-loader.js"
        ],
        "css": ["plugins/grade-feature-rule/styles.css"]
    }]
}
```

## Benefits of New Architecture

### 1. Modularity
- Each plugin is independent
- Easy to enable/disable features
- Clear separation of concerns

### 2. Maintainability
- Smaller, focused files
- Consistent patterns
- Better code organization

### 3. Extensibility
- Add new plugins without touching core
- Plugins can be developed independently
- Easy to share plugins between projects

### 4. Testability
- Plugins can be tested in isolation
- Mock dependencies easily
- Clear interfaces

### 5. Scalability
- Add unlimited plugins
- No risk of namespace collisions
- Better performance (selective loading)

## Migration Checklist

When migrating or creating new features:

- [ ] Create plugin directory in `src/plugins/`
- [ ] Implement plugin class extending `CassieBasePlugin`
- [ ] Create manifest.js for plugin registration
- [ ] Move/create plugin-specific CSS
- [ ] Update `firefox.manifest.json` with new files
- [ ] Implement lifecycle methods (initialize, activate, deactivate, cleanup)
- [ ] Use `this.logger` for logging
- [ ] Use `this.emit()` and `this.on()` for events
- [ ] Test plugin loads and activates correctly
- [ ] Document plugin in README.md
- [ ] Run build script and verify output

## Backwards Compatibility

The new architecture is **not** backwards compatible with the old structure. However, the functionality remains identical from a user perspective.

### What Changed (User Perspective):
- Nothing! Same features, same behavior, same UI

### What Changed (Developer Perspective):
- Everything! New architecture, new patterns, new organization

## Common Migration Pitfalls

### 1. Forgetting to Bind Methods
```javascript
// ❌ Wrong - 'this' will be undefined
document.addEventListener('click', this.handleClick);

// ✅ Correct
this.handleClick = this.handleClick.bind(this);
document.addEventListener('click', this.handleClick);
```

### 2. Not Cleaning Up Listeners
```javascript
// ❌ Wrong - listeners persist
async activate() {
    document.addEventListener('click', this.handleClick);
}

// ✅ Correct
async deactivate() {
    document.removeEventListener('click', this.handleClick);
}
```

### 3. Forgetting to Export Plugin Class
```javascript
// ❌ Wrong - plugin won't be found
class MyPlugin extends CassieBasePlugin { }

// ✅ Correct
window.CassiePlugins = window.CassiePlugins || {};
window.CassiePlugins.MyPlugin = MyPlugin;
```

### 4. Wrong File Order in Manifest
```javascript
// ❌ Wrong - plugin class loaded after manifest
"js": [
    "core/plugin-loader.js",
    "plugins/my-plugin/manifest.js",  // ❌ Too early
    "plugins/my-plugin/plugin.js",
    "core/content-loader.js"
]

// ✅ Correct
"js": [
    "core/plugin-loader.js",
    "plugins/my-plugin/plugin.js",
    "plugins/my-plugin/manifest.js",  // ✅ After plugin class
    "core/content-loader.js"
]
```

### 5. Using console.log Instead of this.logger
```javascript
// ❌ Not plugin-scoped
console.log('Message');

// ✅ Plugin-scoped logging
this.logger.log('Message');
```

## Getting Help

If you encounter issues during migration:

1. Check the [Architecture Documentation](./ARCHITECTURE.md)
2. Review the [Plugin Development Guide](../src/plugins/README.md)
3. Study the [Grade Feature Rule Plugin](../src/plugins/grade-feature-rule/)
4. Search for similar patterns in existing plugins
5. Open an issue on GitHub with details

## Next Steps

After understanding the migration:

1. Read the [Architecture Documentation](./ARCHITECTURE.md)
2. Review the [Plugin Development Guide](../src/plugins/README.md)
3. Study the example plugin implementation
4. Try creating a simple plugin
5. Experiment with the event bus and shared state

## Conclusion

The new plugin architecture provides a solid foundation for building maintainable, scalable browser extensions. While the initial migration requires some effort, the long-term benefits in code organization, maintainability, and extensibility are substantial.

Welcome to the plugin-based future of Cassie! 🎉
