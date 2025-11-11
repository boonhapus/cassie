# Contributing to Cassie

Thank you for your interest in contributing to Cassie! This guide will help you understand the project structure, our plugin system, and how to create your own plugins.

## Table of Contents

- [About Cassie](#about-cassie)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Plugin Architecture](#plugin-architecture)
- [Creating a New Plugin](#creating-a-new-plugin)
- [Testing Your Plugin](#testing-your-plugin)
- [Building for Production](#building-for-production)
- [Code Style](#code-style)

## About Cassie

Cassie is a browser extension designed to enhance your Pendo experience with helpful tools and analysis. It's built with a modular plugin architecture that makes it easy to add new features without modifying the core extension code.

The name "Cassie" comes from the friendly ghost mascot that helps users boost their Pendo journey.

## Tech Stack

Cassie is built with modern web technologies:

- **[WXT](https://wxt.dev/)** - A next-generation framework for developing web extensions. WXT handles the build process, manifest generation, and provides utilities for working with extension APIs across different browsers.
- **[TypeScript](https://www.typescriptlang.org/)** - Provides type safety and better developer experience.
- **[Web Awesome](https://webawesome.com/)** - A component library for web components. We use Web Awesome for UI components in the popup interface (cards, switches, etc.).

### Key Dependencies

```json
{
  "dependencies": {
    "@awesome.me/webawesome": "3.0.0-beta.6"
  },
  "devDependencies": {
    "wxt": "0.19.11",
    "typescript": "^5.9.3"
  }
}
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- pnpm (recommended) or npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-org/cassie.git
   cd cassie
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Start development mode:
   ```bash
   pnpm dev          # For Chrome/Chromium
   pnpm dev:firefox  # For Firefox
   ```

4. Load the extension in your browser:
   - **Chrome**: Navigate to `chrome://extensions/`, enable "Developer mode", and click "Load unpacked". Select the `.output/chrome-mv3` directory.
   - **Firefox**: Navigate to `about:debugging`, click "This Firefox", then "Load Temporary Add-on". Select the `manifest.json` file from the `.output/firefox-mv3` directory.

## Project Structure

```
cassie/
├── src/
│   ├── core/                    # Core extension functionality
│   │   ├── plugin.ts            # Plugin base class and interfaces
│   │   ├── logger.ts            # Logging utilities
│   │   └── theme.css            # Global theme styles
│   ├── entrypoints/             # Extension entry points
│   │   ├── background.ts        # Background service worker
│   │   ├── content.ts           # Content script
│   │   └── popup/               # Extension popup UI
│   │       ├── index.html
│   │       ├── main.ts
│   │       └── main.css
│   └── plugins/                 # Plugin modules
│       ├── red-border/          # Example plugin
│       │   ├── manifest.json    # Plugin metadata
│       │   ├── plugin.ts        # Plugin implementation
│       │   └── styles.css       # Plugin styles (optional)
│       └── green-border/        # Another example plugin
│           ├── manifest.json
│           ├── plugin.ts
│           └── styles.css
├── wxt.config.ts                # WXT configuration
├── package.json
└── tsconfig.json
```

## Plugin Architecture

Cassie uses a modular plugin architecture that allows features to be enabled/disabled independently. Each plugin is self-contained and follows a consistent structure.

### How Plugins Work

1. **Discovery**: On extension startup, the background script discovers all plugins by scanning the `src/plugins/*/manifest.json` files using Vite's glob import.

2. **State Management**: Plugin enabled/disabled states are stored in browser local storage. Plugins are enabled by default.

3. **Activation**: When a content script runs on a page:
   - It asks the background script which plugins should run for the current URL
   - The background script instantiates each plugin and calls `shouldRunInContext(url)` to determine if it should run
   - Active plugins are initialized in the content script context

4. **Lifecycle**:
   - `shouldRunInContext(url)` - Determines if the plugin should run on a given URL
   - `initialize()` - Plugin setup and activation logic
   - `teardown()` - Cleanup when the plugin is disabled

### Plugin Components

Each plugin can have:

- **manifest.json** (required) - Plugin metadata and configuration
- **plugin.ts** (required) - Plugin implementation extending `PluginBase`
- **styles.css** (optional) - CSS styles injected when the plugin is active
- **background.ts** (optional) - Background script logic (for plugins that need to run in the service worker context)

## Creating a New Plugin

### Step 1: Create the Plugin Directory

Create a new directory under `src/plugins/` with a kebab-case name:

```bash
mkdir src/plugins/my-awesome-feature
```

### Step 2: Create the Manifest

Create `src/plugins/my-awesome-feature/manifest.json`:

```json
{
  "id": "my-awesome-feature",
  "name": "My Awesome Feature",
  "description": "A brief description of what this plugin does",
  "version": "1.0.0",
  "styles": "./styles.css"
}
```

**Manifest fields:**
- `id` (required) - Unique identifier, must match the directory name
- `name` (required) - Display name shown in the popup
- `description` (required) - Brief description of functionality
- `version` (required) - Semantic version (e.g., "1.0.0")
- `styles` (optional) - Path to CSS file relative to the plugin directory
- `background` (optional) - Path to background script file
- `matches` (optional) - Array of URL patterns (currently informational, context matching is done in `shouldRunInContext()`)

### Step 3: Implement the Plugin Class

Create `src/plugins/my-awesome-feature/plugin.ts`:

```typescript
import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';

export default class MyAwesomeFeature extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);

  /**
   * Determines if this plugin should run on the given URL.
   * Return true to activate the plugin, false to skip it.
   */
  shouldRunInContext(url: string): boolean {
    // Example: Only run on Pendo feature pages
    return url.includes('app.pendo.io') && url.includes('/features/');

    // You can also use the helper method for simple substring matching:
    // return this.urlMatches(url, ['pendo.io/features']);
  }

  /**
   * Plugin initialization logic.
   * This runs when the plugin is activated on a matching page.
   */
  async initialize(): Promise<void> {
    this.logger.log('initialize', 'Starting my awesome feature');

    // Add your plugin logic here
    // Examples:
    // - Add event listeners
    // - Modify the DOM
    // - Observe for changes
    // - Communicate with background script

    console.log('My awesome feature is now active!');
  }

  /**
   * Cleanup logic when the plugin is disabled.
   * Remove event listeners, observers, and any DOM modifications.
   */
  async teardown(): Promise<void> {
    this.logger.log('teardown', 'Cleaning up');

    // Clean up any resources
    // - Remove event listeners
    // - Disconnect observers
    // - Remove injected DOM elements
  }
}
```

### Step 4: Add Styles (Optional)

If your plugin needs CSS, create `src/plugins/my-awesome-feature/styles.css`:

```css
/* Styles are automatically injected when the plugin is active */
.my-feature-element {
  border: 2px solid blue;
  padding: 10px;
}
```

**Note**: The styles are automatically injected and removed by the plugin base class. Just specify `"styles": "./styles.css"` in your manifest.

### Step 5: Add Background Script (Optional)

For plugins that need to run background logic (e.g., listening for browser events, managing state), create `src/plugins/my-awesome-feature/background.ts`:

```typescript
import { browser } from 'wxt/browser';
import { createLogger } from '../../core/logger';

const logger = createLogger('plugin.my-awesome-feature.background');

export function initialize() {
  logger.log('initialize', 'Background script started');

  // Add background logic here
  // Examples:
  // - Listen for tab updates
  // - Handle browser action clicks
  // - Manage extension storage
}
```

Then update your manifest to include the background script:

```json
{
  "id": "my-awesome-feature",
  "name": "My Awesome Feature",
  "description": "A brief description",
  "version": "1.0.0",
  "background": "./background.ts",
  "styles": "./styles.css"
}
```

### Complete Example: Red Border Plugin

Here's a simple example that adds a red border to all pages except Google:

**manifest.json:**
```json
{
  "id": "red-border",
  "name": "Red Border",
  "description": "Adds a 5px red border to every webpage except Google.",
  "version": "1.0.0",
  "styles": "./styles.css"
}
```

**plugin.ts:**
```typescript
import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';

export default class RedBorder extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);

  shouldRunInContext(url: string): boolean {
    const googleDomains = ['google.com', 'google.co.uk', 'google.ca'];

    // Don't run on Google sites
    if (this.urlMatches(url, googleDomains)) {
      return false;
    }

    // Run on all other sites
    return true;
  }

  async initialize(): Promise<void> {
    this.logger.log('initialize', 'Adding red border');
  }

  async teardown(): Promise<void> {
    this.logger.log('teardown', 'Removing red border');
  }
}
```

**styles.css:**
```css
body {
  box-shadow: inset 0 0 0 5px red !important;
}
```

## Testing Your Plugin

### During Development

1. Start the dev server:
   ```bash
   pnpm dev
   ```

2. The extension will automatically reload when you make changes to your plugin code.

3. Open the extension popup and verify your plugin appears in the list.

4. Toggle your plugin on/off to test the enable/disable functionality.

5. Navigate to a URL where your plugin should run and verify it activates correctly.

### Debugging

- **Check the console**: Look for logs from your plugin using the logger.
- **Background script**: Open the extension's service worker console from `chrome://extensions/` or `about:debugging`.
- **Content script**: Open the browser's DevTools on the page where your plugin should run.
- **Popup**: Right-click the extension popup and select "Inspect" to open DevTools for the popup.

### Common Issues

- **Plugin not appearing**: Make sure your `manifest.json` is valid JSON and in the correct location.
- **Plugin not activating**: Check your `shouldRunInContext()` logic and verify the URL matches your expectations.
- **Styles not applying**: Ensure the `styles` path in your manifest is correct and points to a valid CSS file.
- **Changes not showing**: The extension reloads automatically in dev mode, but you may need to reload the page you're testing on.

## Building for Production

### Build Commands

```bash
# Build for Chrome
pnpm build

# Build for Firefox
pnpm build:firefox

# Create distributable ZIP files
pnpm zip
pnpm zip:firefox
```

### Output

Built extensions are located in the `.output/` directory:
- Chrome: `.output/chrome-mv3/`
- Firefox: `.output/firefox-mv3/`

ZIP files for distribution are created in the `.output/` directory.

## Code Style

### General Guidelines

- Use TypeScript for all code
- Follow the existing code style and conventions
- Use the provided logger for console output instead of `console.log()`
- Use descriptive variable and function names
- Add comments for complex logic
- Keep plugins focused and single-purpose

### Naming Conventions

- **Plugin IDs**: kebab-case (e.g., `my-feature`)
- **Class names**: PascalCase (e.g., `MyFeaturePlugin`)
- **File names**: kebab-case (e.g., `my-feature.ts`)
- **Functions/variables**: camelCase (e.g., `shouldRunInContext`)

### TypeScript

- Always specify types for function parameters and return values
- Use interfaces for complex object structures
- Avoid using `any` - use `unknown` if the type is truly unknown
- Leverage the existing types from `core/plugin.ts`

### Linting and Formatting

```bash
# Run ESLint
pnpm lint

# Format code with Prettier
pnpm format
```

## Contributing Guidelines

1. **Fork the repository** and create a new branch for your feature or bug fix.

2. **Make your changes** following the code style guidelines above.

3. **Test thoroughly** in both Chrome and Firefox if possible.

4. **Commit your changes** with clear, descriptive commit messages.

5. **Submit a pull request** with:
   - A clear description of what your plugin does
   - Any relevant screenshots or demos
   - Notes about browser compatibility
   - Any known limitations or future improvements

## Need Help?

- Check the [WXT documentation](https://wxt.dev/) for extension development patterns
- Review existing plugins in `src/plugins/` for examples
- Open an issue on GitHub if you have questions or run into problems

Thank you for contributing to Cassie!
