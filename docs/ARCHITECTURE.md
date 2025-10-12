# Cassie Extension Architecture

## Overview

Cassie is built on a modular plugin architecture that allows for easy addition of new features without modifying core functionality. Each plugin is self-contained and communicates through a central event bus and shared state.

## Directory Structure

```
cassie/
├── src/
│   ├── core/                      # Core system files
│   │   ├── plugin-loader.js       # Plugin registry and lifecycle management
│   │   └── content-loader.js      # Main entry point for content scripts
│   │
│   ├── plugins/                   # All plugins live here
│   │   ├── README.md              # Plugin development guide
│   │   │
│   │   └── grade-feature-rule/    # Example plugin
│   │       ├── manifest.js        # Plugin registration
│   │       ├── plugin.js          # Plugin implementation
│   │       ├── selector-stability.js  # Plugin dependency
│   │       ├── styles.css         # Plugin styles
│   │       └── README.md          # Plugin documentation
│   │
│   ├── vendor/                    # Third-party libraries
│   │   ├── browser-polyfill.min.js
│   │   └── sizzle.min.js
│   │
│   ├── firefox.manifest.json      # Firefox manifest
│   ├── chrome.manifest.json       # Chrome manifest (future)
│   └── popup.html                 # Extension popup (if needed)
│
├── dist/                          # Built extension (generated)
├── scripts/
│   └── build.py                   # Build script
├── docs/
│   └── ARCHITECTURE.md            # This file
└── README.md                      # Project overview
```

## Core Architecture

### 1. Plugin Loader (`core/plugin-loader.js`)

The plugin loader provides the foundation for the plugin system:

```javascript
// Global registry instance
window.CassiePluginRegistry

// Base plugin class
window.CassieBasePlugin
```

**Key Features:**
- Plugin registration and validation
- Lifecycle management (initialize → activate → deactivate → cleanup)
- Event bus for inter-plugin communication
- Shared state for cross-plugin data
- Plugin-specific logging

### 2. Content Loader (`core/content-loader.js`)

The content loader is the entry point that:
- Initializes the plugin system
- Checks URL patterns for each plugin
- Activates plugins that should run on the current page
- Handles errors gracefully

### 3. Plugin System Flow

```
Page Load
    ↓
[Load vendor libraries]
    ↓
[Load plugin-loader.js] → Create global registry
    ↓
[Load plugin implementations] → Export to window.CassiePlugins
    ↓
[Load plugin manifests] → Register with registry
    ↓
[Load content-loader.js]
    ↓
Initialize plugins
    ↓
Activate plugins (if URL matches)
    ↓
[Plugins running]
```

## Plugin Architecture

### Plugin Lifecycle

```
REGISTERED → INITIALIZED → ACTIVE → [INACTIVE] → CLEANED UP
```

1. **Registered**: Plugin manifest is registered with the system
2. **Initialized**: Plugin instance created, dependencies loaded
3. **Active**: Plugin is running and performing its functionality
4. **Inactive**: Plugin is deactivated but can be reactivated
5. **Cleaned Up**: Plugin resources are released

### Plugin Structure

Each plugin follows this structure:

```javascript
// 1. Plugin Class (plugin.js)
class MyPlugin extends window.CassieBasePlugin {
    async initialize() { /* Setup */ }
    async activate() { /* Start */ }
    async deactivate() { /* Stop */ }
    async cleanup() { /* Release */ }
    shouldRun() { /* Check if should run */ }
}

// Export to global namespace
window.CassiePlugins = window.CassiePlugins || {};
window.CassiePlugins.MyPlugin = MyPlugin;

// 2. Plugin Manifest (manifest.js)
const manifest = {
    id: 'my-plugin',
    name: 'My Plugin',
    version: '1.0.0',
    class: window.CassiePlugins.MyPlugin,
    capabilities: { contentScript: true },
    urlPatterns: [/pattern/],
    settings: { enabled: true }
};

window.CassiePluginRegistry.register(manifest);
```

### Plugin Communication

#### Event Bus
```javascript
// Emit event
this.emit('my-plugin:event-name', { data: value });

// Listen to event
this.on('other-plugin:event-name', (event) => {
    console.log(event.detail.data);
});
```

#### Shared State
```javascript
// Write to shared state
this.sharedState.someKey = 'value';

// Read from shared state
const value = this.sharedState.someKey;
```

### Plugin Context

Each plugin receives a context object:

```javascript
{
    eventBus: EventTarget,      // Global event bus
    sharedState: Object,        // Shared data store
    logger: {                   // Plugin-specific logger
        log: Function,
        warn: Function,
        error: Function
    }
}
```

## Manifest Configuration

The extension manifest (`firefox.manifest.json`) defines which files are loaded:

```json
{
    "content_scripts": [{
        "js": [
            "vendor/browser-polyfill.min.js",
            "vendor/sizzle.min.js",
            "core/plugin-loader.js",
            "plugins/plugin-name/dependencies.js",
            "plugins/plugin-name/plugin.js",
            "plugins/plugin-name/manifest.js",
            "core/content-loader.js"
        ],
        "css": [
            "plugins/plugin-name/styles.css"
        ]
    }]
}
```

**Important**: Files must be loaded in this order:
1. Vendor dependencies
2. Core plugin loader
3. Plugin dependencies
4. Plugin implementations
5. Plugin manifests
6. Content loader (triggers initialization)

## Build Process

The build script (`scripts/build.py`) copies files from `src/` to `dist/`:

```python
# Directories copied recursively
DIRS_TO_COPY = [
    "vendor",
    "core",
    "plugins",
    "icons",
]

# Manifest is renamed
"firefox.manifest.json" → "manifest.json"
```

Run the build:
```bash
python scripts/build.py
```

## Adding a New Plugin

### Step-by-Step Guide

1. **Create plugin directory:**
   ```
   src/plugins/my-new-plugin/
   ```

2. **Implement plugin class:**
   ```javascript
   // src/plugins/my-new-plugin/plugin.js
   class MyNewPlugin extends window.CassieBasePlugin {
       // Implementation
   }
   window.CassiePlugins.MyNewPlugin = MyNewPlugin;
   ```

3. **Create manifest:**
   ```javascript
   // src/plugins/my-new-plugin/manifest.js
   const manifest = {
       id: 'my-new-plugin',
       // ... configuration
   };
   window.CassiePluginRegistry.register(manifest);
   ```

4. **Add styles (optional):**
   ```css
   /* src/plugins/my-new-plugin/styles.css */
   .cassie-my-plugin { }
   ```

5. **Update extension manifest:**
   ```json
   // src/firefox.manifest.json
   "js": [
       // ... existing files
       "plugins/my-new-plugin/plugin.js",
       "plugins/my-new-plugin/manifest.js",
       // ... content-loader.js (must be last)
   ],
   "css": [
       "plugins/my-new-plugin/styles.css"
   ]
   ```

6. **Build and test:**
   ```bash
   python scripts/build.py
   ```

## Design Principles

### 1. Modularity
- Each plugin is self-contained
- Core system is minimal and stable
- Plugins don't depend on each other directly

### 2. Isolation
- Plugins use namespaced CSS classes (`cassie-`)
- Plugins communicate through events, not direct calls
- Plugin failures don't crash the system

### 3. Extensibility
- Easy to add new plugins
- Core system doesn't need modification
- Plugin capabilities can expand over time

### 4. Maintainability
- Clear separation of concerns
- Consistent patterns across plugins
- Comprehensive documentation

### 5. Performance
- Plugins only load when needed (URL matching)
- Lazy initialization where possible
- Efficient event handling

## Best Practices

### Plugin Development

1. **Always extend BasePlugin:**
   ```javascript
   class MyPlugin extends window.CassieBasePlugin { }
   ```

2. **Use plugin context:**
   ```javascript
   this.logger.log('Message');
   this.emit('event');
   this.on('event', handler);
   ```

3. **Clean up resources:**
   ```javascript
   async deactivate() {
       // Remove event listeners
       // Clear timeouts/intervals
       // Remove DOM elements
   }
   ```

4. **Check if should run:**
   ```javascript
   shouldRun() {
       return /pattern/.test(window.location.href);
   }
   ```

5. **Namespace CSS:**
   ```css
   .cassie-my-plugin-element { }
   ```

### Error Handling

1. **Catch errors in lifecycle methods:**
   ```javascript
   async activate() {
       try {
           // Plugin logic
       } catch (error) {
           this.logger.error('Activation failed:', error);
       }
   }
   ```

2. **Validate dependencies:**
   ```javascript
   async initialize() {
       if (!window.requiredDependency) {
           throw new Error('Missing dependency');
       }
   }
   ```

### Performance

1. **Debounce expensive operations:**
   ```javascript
   clearTimeout(this.timeout);
   this.timeout = setTimeout(() => {
       // Expensive operation
   }, 100);
   ```

2. **Disconnect observers when not needed:**
   ```javascript
   async deactivate() {
       this.observer?.disconnect();
   }
   ```

3. **Use efficient selectors:**
   ```javascript
   // Good: specific selector
   document.querySelectorAll('.cassie-plugin-element');

   // Bad: inefficient selector
   document.querySelectorAll('*[data-something]');
   ```

## Testing

### Manual Testing

1. Build the extension:
   ```bash
   python scripts/build.py
   ```

2. Load in browser:
   - Firefox: about:debugging → Load Temporary Add-on → Select manifest.json
   - Chrome: chrome://extensions → Load unpacked → Select dist/

3. Navigate to target pages

4. Check browser console for:
   - "Cassie: Content script loader starting..."
   - "Cassie: Registered plugin {id}"
   - "Cassie: Initializing plugin {id}..."
   - "Cassie: Activating plugin {id}..."

### Debugging

1. **Check plugin is registered:**
   ```javascript
   console.log(window.CassiePluginRegistry.getAllPlugins());
   ```

2. **Check plugin state:**
   ```javascript
   const plugin = window.CassiePluginRegistry.getPlugin('plugin-id');
   console.log(plugin.state);
   ```

3. **Monitor events:**
   ```javascript
   window.CassiePluginRegistry.eventBus.addEventListener('*', (e) => {
       console.log('Event:', e.type, e.detail);
   });
   ```

## Future Enhancements

### Planned Features

1. **Background Scripts**: Support for plugins with background functionality
2. **Popup Integration**: Allow plugins to add UI to extension popup
3. **Plugin Settings UI**: User interface for configuring plugin settings
4. **Plugin Marketplace**: System for discovering and installing plugins
5. **Hot Reload**: Reload plugins without reloading extension
6. **Plugin Dependencies**: Better dependency management between plugins
7. **Plugin Permissions**: Fine-grained control over plugin capabilities

### Architecture Improvements

1. **Module System**: Migrate from IIFE to ES modules
2. **TypeScript**: Add type safety to core and plugins
3. **Build System**: More sophisticated build with bundling and minification
4. **Testing Framework**: Automated testing for plugins
5. **Documentation Generator**: Auto-generate docs from code

## Troubleshooting

### Common Issues

**Plugin not loading:**
- Check browser console for errors
- Verify plugin is in manifest.json
- Ensure files are in correct load order
- Check URL pattern matches current page

**Plugin not activating:**
- Verify `shouldRun()` returns true
- Check `settings.enabled` is true
- Look for initialization errors in console

**Events not firing:**
- Verify event names match exactly
- Check listener is added before emission
- Ensure using `this.on()` and `this.emit()`

**Styles not applied:**
- Verify CSS file is in manifest.json
- Check CSS classes have `cassie-` prefix
- Look for CSS specificity issues

## Resources

- [Plugin Development Guide](../src/plugins/README.md)
- [Grade Feature Rule Plugin](../src/plugins/grade-feature-rule/README.md)
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Firefox Extension Docs](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)

## Contributing

See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines on contributing to Cassie.

## License

See [LICENSE](../LICENSE) for license information.
