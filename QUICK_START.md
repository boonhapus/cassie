# Quick Start Guide - Creating Your First Plugin

This guide will walk you through creating a simple "Hello World" plugin in 10 minutes.

## Prerequisites

- Basic JavaScript knowledge
- Text editor or IDE
- Python 3 installed (for build script)
- Firefox or Chrome for testing

## Step 1: Create Plugin Directory

Create a new directory for your plugin:

```bash
mkdir -p src/plugins/hello-world
```

## Step 2: Create Plugin Implementation

Create `src/plugins/hello-world/plugin.js`:

```javascript
(function(window) {
    'use strict';

    /**
     * Hello World Plugin
     * Displays a greeting message on Pendo pages
     */
    class HelloWorldPlugin extends window.CassieBasePlugin {
        constructor(context) {
            super(context);
            this.greeting = null;
        }

        async initialize() {
            this.logger.log('Initializing Hello World plugin');
        }

        async activate() {
            this.logger.log('Activating Hello World plugin');
            this.showGreeting();
        }

        async deactivate() {
            this.logger.log('Deactivating Hello World plugin');
            this.removeGreeting();
        }

        shouldRun() {
            // Run on all Pendo pages
            return window.location.hostname.includes('pendo.io');
        }

        showGreeting() {
            // Create greeting element
            this.greeting = document.createElement('div');
            this.greeting.className = 'cassie-hello-world';
            this.greeting.textContent = '👋 Hello from Cassie!';

            // Apply styles
            this.greeting.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: #FF4876;
                color: white;
                padding: 12px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 10000;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                font-size: 14px;
                font-weight: 600;
                cursor: pointer;
                transition: transform 0.2s ease;
            `;

            // Add hover effect
            this.greeting.addEventListener('mouseenter', () => {
                this.greeting.style.transform = 'scale(1.05)';
            });

            this.greeting.addEventListener('mouseleave', () => {
                this.greeting.style.transform = 'scale(1)';
            });

            // Add click handler
            this.greeting.addEventListener('click', () => {
                this.logger.log('Greeting clicked!');
                this.emit('hello-world:clicked', { timestamp: Date.now() });
            });

            // Add to page
            document.body.appendChild(this.greeting);
            this.logger.log('Greeting displayed');
        }

        removeGreeting() {
            if (this.greeting && this.greeting.parentNode) {
                this.greeting.remove();
                this.greeting = null;
                this.logger.log('Greeting removed');
            }
        }
    }

    // Export to global namespace
    window.CassiePlugins = window.CassiePlugins || {};
    window.CassiePlugins.HelloWorld = HelloWorldPlugin;

})(window);
```

## Step 3: Create Plugin Manifest

Create `src/plugins/hello-world/manifest.js`:

```javascript
(function(window) {
    'use strict';

    // Get plugin class reference
    const HelloWorldPlugin = window.CassiePlugins?.HelloWorld;

    if (!HelloWorldPlugin) {
        console.error('Cassie: HelloWorldPlugin class not found');
        return;
    }

    // Define plugin manifest
    const manifest = {
        // Identity
        id: 'hello-world',
        name: 'Hello World',
        version: '1.0.0',
        description: 'Displays a greeting message on Pendo pages',
        author: 'Your Name',

        // Plugin class
        class: HelloWorldPlugin,

        // Capabilities
        capabilities: {
            contentScript: true,
            popup: false,
            background: false
        },

        // URL patterns where this plugin should run
        urlPatterns: [
            /pendo\.io/
        ],

        // Settings
        settings: {
            enabled: true
        },

        // Dependencies
        dependencies: []
    };

    // Register with global registry
    if (window.CassiePluginRegistry) {
        window.CassiePluginRegistry.register(manifest);
    }

})(window);
```

## Step 4: Update Extension Manifest

Edit `src/firefox.manifest.json` and add your plugin files to the `content_scripts` section:

```json
{
    "content_scripts": [
        {
            "js": [
                "vendor/browser-polyfill.min.js",
                "vendor/sizzle.min.js",
                "core/plugin-loader.js",
                "plugins/grade-feature-rule/selector-stability.js",
                "plugins/grade-feature-rule/plugin.js",
                "plugins/grade-feature-rule/manifest.js",
                "plugins/hello-world/plugin.js",
                "plugins/hello-world/manifest.js",
                "core/content-loader.js"
            ]
        }
    ]
}
```

**Important**: Your plugin files must come BEFORE `core/content-loader.js`!

## Step 5: Build the Extension

Run the build script:

```bash
python scripts/build.py
```

You should see:

```
==================================================
Building Cassie Firefox Add-on
==================================================
Cleaning dist...
Creating dist...
Copying files...
Copying directories...
  vendor/
  core/
  plugins/
Copying manifest...
  firefox.manifest.json -> manifest.json
==================================================
Build complete!
Output: dist
==================================================
```

## Step 6: Load Extension in Browser

### Firefox
1. Open `about:debugging` in Firefox
2. Click "This Firefox" (left sidebar)
3. Click "Load Temporary Add-on..."
4. Navigate to `cassie/dist/` and select `manifest.json`

### Chrome
1. Open `chrome://extensions` in Chrome
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the `cassie/dist/` directory

## Step 7: Test Your Plugin

1. Navigate to any Pendo page (e.g., `app.pendo.io`)
2. Open the browser console (F12)
3. Look for these messages:
   ```
   Cassie: Content script loader starting...
   Cassie: Found 2 registered plugins
   Cassie: Initializing plugin hello-world...
   [Cassie:hello-world] Initializing Hello World plugin
   Cassie: Activating plugin hello-world...
   [Cassie:hello-world] Activating Hello World plugin
   [Cassie:hello-world] Greeting displayed
   ```
4. You should see "👋 Hello from Cassie!" in the top-right corner
5. Click the greeting and check the console for:
   ```
   [Cassie:hello-world] Greeting clicked!
   ```

## Step 8: Add Styles (Optional)

Create `src/plugins/hello-world/styles.css`:

```css
/* Hello World Plugin Styles */

.cassie-hello-world {
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #FF4876, #FF6B99);
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    box-shadow:
        0 4px 12px rgba(255, 72, 118, 0.3),
        0 0 0 1px rgba(255, 255, 255, 0.1) inset;
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    animation: cassie-hello-slide-in 0.5s ease;
}

.cassie-hello-world:hover {
    transform: scale(1.05) translateY(-2px);
    box-shadow:
        0 8px 16px rgba(255, 72, 118, 0.4),
        0 0 0 1px rgba(255, 255, 255, 0.1) inset;
}

@keyframes cassie-hello-slide-in {
    from {
        transform: translateX(400px);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}
```

Then update `firefox.manifest.json` to include the CSS:

```json
{
    "content_scripts": [
        {
            "css": [
                "plugins/grade-feature-rule/styles.css",
                "plugins/hello-world/styles.css"
            ]
        }
    ]
}
```

Rebuild and reload the extension to see the styled version!

## Step 9: Add Documentation

Create `src/plugins/hello-world/README.md`:

```markdown
# Hello World Plugin

A simple plugin that displays a greeting message on Pendo pages.

## Features

- Displays greeting in top-right corner
- Click to log event to console
- Smooth animations
- Auto-cleanup on deactivation

## Configuration

### Settings
\`\`\`javascript
settings: {
    enabled: true
}
\`\`\`

## Events

### Emitted
- `hello-world:clicked`: Fired when greeting is clicked

## Usage

The greeting appears automatically on any Pendo page. Click it to trigger an event.

## Technical Details

- **URL Pattern**: `/pendo\.io/`
- **Target**: All Pendo domains
- **Dependencies**: None

## License

See main project LICENSE file.
```

## Step 10: Next Steps

Congratulations! You've created your first Cassie plugin. Here's what to explore next:

### Enhance Your Plugin

1. **Add more interactivity:**
   ```javascript
   // Dismiss button
   const closeBtn = document.createElement('button');
   closeBtn.textContent = '×';
   closeBtn.onclick = () => this.removeGreeting();
   this.greeting.appendChild(closeBtn);
   ```

2. **Listen to other plugins:**
   ```javascript
   async activate() {
       this.on('grade-feature-rule:score-calculated', (e) => {
           this.logger.log('Selector scored:', e.detail);
       });
   }
   ```

3. **Use shared state:**
   ```javascript
   async activate() {
       this.sharedState.greetingCount = (this.sharedState.greetingCount || 0) + 1;
       this.logger.log('Total greetings:', this.sharedState.greetingCount);
   }
   ```

4. **Add settings:**
   ```javascript
   showGreeting() {
       const message = this.context.settings?.message || 'Hello from Cassie!';
       this.greeting.textContent = message;
   }
   ```

### Learn More

- Read the [Architecture Documentation](docs/ARCHITECTURE.md)
- Study the [Grade Feature Rule Plugin](src/plugins/grade-feature-rule/)
- Review [Plugin Conventions](docs/PLUGIN_CONVENTIONS.md)
- Check out [Plugin Development Guide](src/plugins/README.md)

### Create Something Useful

Ideas for your next plugin:

1. **Element Inspector**: Highlight elements on hover with details
2. **Selector Builder**: Help build robust CSS selectors
3. **Guide Validator**: Check guide configuration for issues
4. **Performance Monitor**: Track page load and render times
5. **Screenshot Tool**: Capture and annotate page regions

## Troubleshooting

### Plugin Not Loading
- Check browser console for errors
- Verify plugin files are in `firefox.manifest.json`
- Ensure files are in correct order
- Rebuild extension: `python scripts/build.py`

### Greeting Not Appearing
- Check `shouldRun()` returns `true`
- Verify `settings.enabled` is `true`
- Look for JavaScript errors in console
- Check element is added to DOM: `document.querySelector('.cassie-hello-world')`

### Styles Not Applied
- Verify CSS file is in manifest
- Check CSS class names match
- Look for CSS syntax errors
- Inspect element in browser DevTools

### Console Shows Errors
- Read error messages carefully
- Check line numbers and files
- Verify all required files are loaded
- Ensure plugin class is exported correctly

## Getting Help

If you're stuck:

1. Check the [documentation](docs/)
2. Review [existing plugins](src/plugins/)
3. Search for similar patterns in code
4. Open an issue on GitHub
5. Ask the team

## Share Your Plugin

Created something cool? Share it!

1. Document your plugin thoroughly
2. Add screenshots/demos
3. Write clear installation instructions
4. Submit a PR to the main repository
5. Help others learn from your work

---

**Happy coding!** 🚀

For more information, see the [complete documentation](PLUGIN_ARCHITECTURE_SUMMARY.md).
