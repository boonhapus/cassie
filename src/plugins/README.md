# Cassie Plugin Architecture

This directory contains the modular plugin system for the Cassie extension. Each plugin is self-contained and follows a consistent architecture.

## Architecture Overview

### Core Concepts

1. **Plugin Registry**: Central system that manages plugin lifecycle
2. **Base Plugin Class**: Foundation that all plugins extend
3. **Plugin Manifest**: Configuration that defines plugin capabilities
4. **Event Bus**: Shared communication channel between plugins
5. **Shared State**: Common data store accessible by all plugins

### Plugin Lifecycle

```
register → initialize → activate → [running] → deactivate → cleanup
```

1. **Register**: Plugin is registered with the system
2. **Initialize**: Plugin sets up internal state and dependencies
3. **Activate**: Plugin starts its functionality
4. **Running**: Plugin is active and performing its tasks
5. **Deactivate**: Plugin stops but maintains state
6. **Cleanup**: Plugin releases all resources

## Creating a New Plugin

### Directory Structure

```
src/plugins/your-plugin-name/
├── manifest.js           # Plugin configuration
├── plugin.js             # Plugin implementation
├── styles.css            # Plugin-specific styles (optional)
├── background.js         # Background script (optional)
├── popup.html            # Popup UI (optional)
├── popup.js              # Popup script (optional)
└── README.md             # Plugin documentation (optional)
```

### Step 1: Create Plugin Class

Create `plugin.js`:

```javascript
(function(window) {
    'use strict';

    class YourPluginName extends window.CassieBasePlugin {
        constructor(context) {
            super(context);
            // Initialize plugin-specific state
        }

        async initialize() {
            this.logger.log('Initializing...');
            // Setup: Load dependencies, bind handlers, etc.
        }

        async activate() {
            this.logger.log('Activating...');
            // Start: Add event listeners, inject UI, etc.
        }

        async deactivate() {
            this.logger.log('Deactivating...');
            // Stop: Remove event listeners, clean up UI, etc.
        }

        async cleanup() {
            this.logger.log('Cleaning up...');
            // Cleanup: Release resources, clear state, etc.
        }

        shouldRun() {
            // Return true if plugin should run on current page
            return true;
        }
    }

    // Export to global namespace
    window.CassiePlugins = window.CassiePlugins || {};
    window.CassiePlugins.YourPluginName = YourPluginName;

})(window);
```

### Step 2: Create Plugin Manifest

Create `manifest.js`:

```javascript
(function(window) {
    'use strict';

    const YourPluginName = window.CassiePlugins?.YourPluginName;

    if (!YourPluginName) {
        console.error('Cassie: YourPluginName class not found');
        return;
    }

    const manifest = {
        // Identity
        id: 'your-plugin-name',
        name: 'Your Plugin Name',
        version: '1.0.0',
        description: 'Brief description of what your plugin does',
        author: 'Your Name',

        // Plugin class
        class: YourPluginName,

        // Capabilities
        capabilities: {
            contentScript: true,  // Runs in page context
            popup: false,         // Has popup UI
            background: false     // Has background script
        },

        // URL patterns where this plugin should run
        urlPatterns: [
            /^https:\/\/example\.com\/.*/,
            'specific-path'
        ],

        // Settings (can be customized by user)
        settings: {
            enabled: true,
            // Add plugin-specific settings here
        },

        // Dependencies (other plugins this plugin needs)
        dependencies: []
    };

    // Register with global registry
    if (window.CassiePluginRegistry) {
        window.CassiePluginRegistry.register(manifest);
    }

})(window);
```

### Step 3: Update Manifest.json

Add your plugin files to the content scripts in `manifest.json`:

```json
{
    "content_scripts": [{
        "js": [
            "vendor/browser-polyfill.min.js",
            "vendor/sizzle.min.js",
            "core/plugin-loader.js",
            "plugins/your-plugin-name/plugin.js",
            "plugins/your-plugin-name/manifest.js",
            "core/content-loader.js"
        ],
        "css": [
            "plugins/your-plugin-name/styles.css"
        ]
    }]
}
```

**Important**: Files must be loaded in this order:
1. Vendor libraries
2. Core plugin loader
3. Plugin implementations
4. Plugin manifests
5. Content loader (initializes everything)

## Plugin API

### Base Plugin Class Methods

```javascript
class BasePlugin {
    // Lifecycle methods (override these)
    async initialize()  // Setup plugin
    async activate()    // Start plugin
    async deactivate()  // Stop plugin
    async cleanup()     // Release resources
    shouldRun()         // Check if plugin should run

    // Event methods
    on(eventName, handler)      // Listen to events
    emit(eventName, data)       // Emit events

    // Available properties
    this.context        // Plugin context
    this.eventBus       // Global event bus
    this.sharedState    // Shared state object
    this.logger         // Plugin logger
}
```

### Logger API

```javascript
this.logger.log('Message', data);     // Info logging
this.logger.warn('Warning', data);    // Warning logging
this.logger.error('Error', data);     // Error logging
```

### Event Bus API

```javascript
// Listen to events
this.on('event-name', (event) => {
    console.log(event.detail);
});

// Emit events
this.emit('event-name', { data: 'value' });

// Built-in events
'plugin:initialized'  // Plugin initialized
'plugin:activated'    // Plugin activated
'plugin:deactivated'  // Plugin deactivated
```

### Shared State API

```javascript
// Read shared state
const value = this.sharedState.someKey;

// Write shared state
this.sharedState.someKey = 'value';

// State is shared across ALL plugins
```

## Best Practices

### 1. Plugin Isolation
- Keep plugins independent and self-contained
- Don't rely on global variables (except Cassie APIs)
- Use the event bus for plugin communication

### 2. Resource Management
- Always clean up in `deactivate()` and `cleanup()`
- Remove event listeners when deactivating
- Clear timeouts and intervals
- Remove DOM elements you created

### 3. Error Handling
- Use try-catch blocks for async operations
- Log errors with `this.logger.error()`
- Don't let errors crash other plugins

### 4. Performance
- Use `shouldRun()` to avoid unnecessary work
- Debounce expensive operations
- Use MutationObserver carefully (disconnect when not needed)

### 5. URL Patterns
- Be specific with URL patterns
- Use RegExp for complex matching
- Test patterns on all target pages

### 6. Naming Conventions
- Plugin ID: `kebab-case`
- Plugin class: `PascalCase`
- Events: `plugin-id:event-name`
- CSS classes: `cassie-plugin-specific-class`

### 7. CSS Isolation
- Prefix all CSS classes with `cassie-`
- Use specific selectors to avoid conflicts
- Avoid `!important` unless necessary
- Use CSS custom properties for theming

## Example Plugins

### Grade Feature Rule Plugin
Located in `src/plugins/grade-feature-rule/`, this plugin:
- Analyzes CSS selectors in Pendo feature rules
- Displays stability scores with ghost indicators
- Provides detailed feedback via tooltips
- Demonstrates content script integration

Study this plugin as a reference for creating your own.

## Plugin Development Workflow

1. **Create**: Set up directory and files
2. **Implement**: Write plugin logic
3. **Register**: Add to manifest.json
4. **Test**: Load extension and verify functionality
5. **Debug**: Use browser console and `this.logger`
6. **Iterate**: Refine based on testing
7. **Document**: Write README for your plugin

## Troubleshooting

### Plugin Not Loading
- Check console for errors
- Verify manifest.json includes all files
- Ensure files are in correct order
- Check URL patterns match current page

### Plugin Not Activating
- Verify `shouldRun()` returns true
- Check `settings.enabled` is true
- Look for initialization errors in console
- Ensure dependencies are loaded

### Events Not Working
- Verify event names match exactly
- Check if event bus is available
- Ensure listener is added before emission
- Use `this.on()` not `addEventListener()`

### Styles Not Applied
- Check CSS file is included in manifest
- Verify CSS classes have `cassie-` prefix
- Check specificity of selectors
- Look for CSS syntax errors

## Advanced Topics

### Plugin Dependencies
If your plugin depends on another plugin:

```javascript
manifest: {
    dependencies: ['other-plugin-id']
}
```

The system will ensure dependencies load first.

### Inter-Plugin Communication

```javascript
// Plugin A emits event
this.emit('plugin-a:data-ready', { data: result });

// Plugin B listens for event
this.on('plugin-a:data-ready', (event) => {
    const data = event.detail.data;
    // Process data
});
```

### Shared State Example

```javascript
// Plugin A saves data
this.sharedState.userPreferences = { theme: 'dark' };

// Plugin B reads data
const theme = this.sharedState.userPreferences?.theme;
```

### Background Scripts
For plugins that need background functionality:

1. Create `background.js` in plugin directory
2. Add to manifest.json `background.scripts`
3. Use chrome.runtime messaging for communication

### Popup Integration
For plugins that need popup UI:

1. Create `popup.html` and `popup.js`
2. Set `capabilities.popup: true`
3. Use chrome.runtime messaging to communicate with content script

## Resources

- [Chrome Extension Documentation](https://developer.chrome.com/docs/extensions/)
- [Firefox Extension Documentation](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)
- [MutationObserver API](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver)
- [Content Scripts Guide](https://developer.chrome.com/docs/extensions/mv3/content_scripts/)

## Contributing

When contributing a new plugin:

1. Follow the architecture guidelines
2. Include thorough documentation
3. Add tests if applicable
4. Submit PR with clear description
5. Include screenshots/demos if UI-related

## License

See main project LICENSE file.
