# Cassie 👻 - Pendo Extension

**boo-st your Pendo journey**

A modern Firefox extension with a modular plugin architecture designed to enhance your Pendo experience. Built with WXT (Vite-based extension framework), TypeScript, and modern ES modules.

## Features

- 🧩 **Modular Plugin Architecture**: Easy to extend and maintain
- 🎯 **Grade Feature Rule Plugin**: Analyzes CSS selector stability in Pendo feature rules
- 🎨 **Modern Build System**: Built with WXT and Vite for fast development
- 📦 **TypeScript**: Fully typed for better developer experience
- 🔥 **Hot Reload**: Changes reflect immediately during development
- **Visual Indicators**: Friendly ghost icons show selector quality at a glance
- **Detailed Analysis**: Comprehensive breakdowns of what makes selectors stable or fragile
- **One-Click Copy**: Easily copy selectors for use in your guides
- **Keyboard Shortcuts**: Quick toggle with Alt+C (Option+C on Mac)

## Installation

### Option 1: Sideload in Your Existing Firefox (Recommended)

1. **Build the extension:**
   ```bash
   pnpm install
   pnpm run build:firefox
   ```

2. **Load in Firefox:**
   - Open Firefox
   - Navigate to `about:debugging#/runtime/this-firefox`
   - Click "Load Temporary Add-on"
   - Navigate to `.output/firefox-mv2/` directory
   - Select `manifest.json`

3. **Enable the plugin:**
   - Click the Cassie extension icon in your toolbar
   - Toggle the "Grade Feature Rule" plugin to ON
   - Reload any Pendo pages

**Note:** Temporary add-ons are removed when Firefox closes. You'll need to reload it each time you restart Firefox.

### Option 2: Install from ZIP

1. **Use the pre-built ZIP:**
   ```bash
   pnpm run zip:firefox
   ```

2. The ZIP file will be in `.output/cassie-1.0.0-firefox.zip`

3. Load in Firefox following the same steps as Option 1, but select the ZIP file instead

### Option 3: Development Mode with Auto-Reload

For development with hot reload:

```bash
pnpm run dev:firefox
```

This will:
- Start a development server
- Open Firefox with the extension loaded
- Auto-reload on file changes

### Usage

1. Navigate to a Pendo features page
2. Look for ghost indicators (👻) next to feature rule edit buttons
3. Hover over a ghost to see detailed selector analysis
4. Click the copy button to copy the selector
5. Use Alt+C (Option+C on Mac) to toggle ghost visibility

## Project Structure

```
cassie/
├── src/
│   ├── core/
│   │   ├── brand.css              # Cassie branding styles
│   │   └── plugin-loader.ts       # Plugin registry and base class
│   ├── entrypoints/
│   │   ├── content.ts             # Content script entrypoint
│   │   └── popup/
│   │       ├── index.html         # Popup UI
│   │       ├── main.ts            # Popup logic
│   │       └── style.css          # Popup styles
│   └── plugins/
│       ├── README.md              # Plugin development guide
│       └── grade-feature-rule/
│           ├── manifest.ts        # Plugin manifest
│           ├── plugin.ts          # Plugin implementation
│           ├── selector-stability.ts  # Scoring algorithm
│           └── styles.css         # Plugin styles
├── .output/                       # Build output
│   ├── firefox-mv2/              # Built extension (for sideloading)
│   └── cassie-1.0.0-firefox.zip  # Packaged extension
├── wxt.config.ts                 # WXT configuration
├── tsconfig.json                 # TypeScript configuration
└── package.json                  # Dependencies and scripts
```

## Development

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)

### Setup

```bash
# Install dependencies
pnpm install

# Start development server
pnpm run dev:firefox

# Build for production
pnpm run build:firefox

# Create distributable ZIP
pnpm run zip:firefox
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm run dev` | Start development server (Chrome) |
| `pnpm run dev:firefox` | Start development server (Firefox) |
| `pnpm run build` | Build for production (Chrome) |
| `pnpm run build:firefox` | Build for production (Firefox) |
| `pnpm run zip` | Create ZIP file (Chrome) |
| `pnpm run zip:firefox` | Create ZIP file (Firefox) |

## Creating a New Plugin

1. **Create plugin directory:**
   ```bash
   mkdir src/plugins/my-plugin
   ```

2. **Create plugin files:**
   - `manifest.ts` - Plugin configuration
   - `plugin.ts` - Plugin implementation (extends `BasePlugin`)
   - `styles.css` - Plugin-specific styles (optional)

3. **Register plugin:**
   - Import manifest in `src/entrypoints/content.ts`
   - Call `registry.register(myPluginManifest)`

4. **Import styles (if any):**
   - Add CSS import in `src/entrypoints/content.ts`

See [src/plugins/README.md](src/plugins/README.md) for detailed plugin development guide.

## Plugin API

### Base Plugin Class

```typescript
abstract class BasePlugin {
  // Lifecycle methods (override these)
  async initialize(): Promise<void>
  async activate(): Promise<void>
  async deactivate(): Promise<void>
  async cleanup(): Promise<void>
  shouldRun(): boolean

  // Event methods
  on(eventName: string, handler: EventListener): void
  emit(eventName: string, data: any): void

  // Available properties
  protected context: PluginContext
  protected eventBus: EventTarget
  protected sharedState: Record<string, any>
  protected logger: Logger
}
```

### Plugin Manifest

```typescript
interface PluginManifest {
  id: string
  name: string
  version: string
  description?: string
  urlPatterns?: (string | RegExp)[]
  settings?: { enabled?: boolean }
  class: new (context: PluginContext) => BasePlugin
}
```

## Available Plugins

### Grade Feature Rule
Analyzes CSS selector stability in Pendo feature rules and provides:
- Stability scores (0-100)
- Color-coded grades (Very Stable → Very Fragile)
- Detailed rule breakdown
- Research-backed methodology

[Read more →](src/plugins/grade-feature-rule/README.md)

## Architecture

### Plugin Lifecycle

```
register → initialize → activate → [running] → deactivate → cleanup
```

1. **Register**: Plugin is registered with the system
2. **Initialize**: Plugin sets up internal state
3. **Activate**: Plugin starts its functionality
4. **Running**: Plugin is active
5. **Deactivate**: Plugin stops but maintains state
6. **Cleanup**: Plugin releases resources

### Communication

- **Event Bus**: Plugins communicate via events
- **Shared State**: Common data store for all plugins
- **Chrome Storage**: Persistent storage for user preferences

## Technology Stack

- **Framework**: [WXT](https://wxt.dev/) - Next-gen web extension framework
- **Build Tool**: [Vite](https://vitejs.dev/) - Lightning-fast build tool
- **Language**: TypeScript - Type-safe development
- **Browser API**: Chrome/Firefox Extension API
- **CSS**: Modern CSS with custom properties

## Migration from Old Architecture

This project was migrated from a plain JavaScript architecture to WXT + TypeScript. Key improvements:

- ✅ Modern ES modules instead of IIFE globals
- ✅ TypeScript for type safety
- ✅ Vite for fast builds and HMR
- ✅ Removed vendor dependencies (browser-polyfill, sizzle)
- ✅ Cleaner project structure with entrypoints
- ✅ Production-ready builds
- ✅ Easy sideloading in existing browser

## Troubleshooting

### Extension Not Loading

1. Check Firefox version (requires Firefox 109+)
2. Verify manifest.json exists in build output
3. Check browser console for errors
4. Try reloading the extension

### Plugin Not Showing

1. Open extension popup
2. Enable the plugin by toggling it ON
3. Reload the Pendo page
4. Check that you're on a supported URL pattern

### Styles Not Applied

1. Check that CSS files are imported in content.ts
2. Verify build output includes CSS files
3. Check browser console for CSS errors
4. Try a hard refresh (Ctrl+Shift+R)

### Build Errors

1. Clear node_modules and reinstall: `rm -rf node_modules && pnpm install`
2. Clear build output: `rm -rf .output`
3. Check Node.js version: `node --version` (needs 18+)
4. Check for TypeScript errors: `pnpm run build`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

ISC

## Credits

Built with ❤️ using [WXT](https://wxt.dev/)

Selector stability methodology based on:
- [Cypress Best Practices](https://docs.cypress.io/app/core-concepts/best-practices)
- [Testing Best Practices](https://ultimateqa.com/data-attributes/)
- [CSS Selector Complexity](https://github.com/projectwallace/css-selector-complexity)
