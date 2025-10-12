# Cassie - a Pendo Extension

<p>
    <img src="docs/cassie-logo.png" alt="cassie logo" width="450" />
</p>

*Boo-st your Pendo journey.* 👻

A modular browser extension that helps you build better, more stable Pendo features through CSS selector analysis and intelligent recommendations.

## Features

- **CSS Selector Grading**: Real-time stability scoring for Pendo feature selectors
- **Visual Indicators**: Friendly ghost icons show selector quality at a glance
- **Detailed Analysis**: Comprehensive breakdowns of what makes selectors stable or fragile
- **One-Click Copy**: Easily copy selectors for use in your guides
- **Keyboard Shortcuts**: Quick toggle with Alt+C (Option+C on Mac)
- **Modular Architecture**: Easy to extend with new plugins

## Quick Start

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/cassie.git
   cd cassie
   ```

2. Build the extension:
   ```bash
   python scripts/build.py
   ```

3. Load in your browser:
   - **Firefox**: `about:debugging` → Load Temporary Add-on → Select `dist/manifest.json`
   - **Chrome**: `chrome://extensions` → Load unpacked → Select `dist/` directory

### Usage

1. Navigate to a Pendo features page
2. Look for ghost indicators (👻) next to feature rule edit buttons
3. Hover over a ghost to see detailed selector analysis
4. Click the copy button to copy the selector
5. Use Alt+C (Option+C on Mac) to toggle ghost visibility

## Architecture

Cassie is built on a **modular plugin architecture** that makes it easy to add new features:

```
cassie/
├── src/
│   ├── core/              # Plugin system core
│   └── plugins/           # All plugins
│       └── grade-feature-rule/  # Selector grading plugin
├── docs/                  # Documentation
└── scripts/               # Build tools
```

Each plugin is self-contained and follows a consistent pattern. See the [Architecture Documentation](docs/ARCHITECTURE.md) for details.

## Documentation

### For Users
- [Installation Guide](#installation)
- [Usage Guide](#usage)

### For Developers
- **[Quick Start Guide](QUICK_START.md)** - Create your first plugin in 10 minutes
- **[Architecture Documentation](docs/ARCHITECTURE.md)** - Complete system overview
- **[Plugin Development Guide](src/plugins/README.md)** - Step-by-step plugin creation
- **[Plugin Conventions](docs/PLUGIN_CONVENTIONS.md)** - Development standards
- **[Migration Guide](docs/MIGRATION_GUIDE.md)** - Monolithic → Plugin transition
- **[Architecture Summary](PLUGIN_ARCHITECTURE_SUMMARY.md)** - High-level overview

## Creating Plugins

Adding new functionality is easy! Here's a minimal plugin:

```javascript
class MyPlugin extends window.CassieBasePlugin {
    async initialize() {
        this.logger.log('Setting up...');
    }

    async activate() {
        this.logger.log('Starting...');
        // Your plugin logic here
    }

    shouldRun() {
        return /pattern/.test(window.location.href);
    }
}
```

See the [Quick Start Guide](QUICK_START.md) for a complete walkthrough.

## Available Plugins

### Grade Feature Rule
Analyzes CSS selector stability in Pendo feature rules and provides:
- Stability scores (0-100)
- Color-coded grades (Very Stable → Very Fragile)
- Detailed rule breakdown
- Research-backed methodology

[Read more →](src/plugins/grade-feature-rule/README.md)

## Development

### Build
```bash
python scripts/build.py
```

### Project Structure
```
cassie/
├── src/
│   ├── core/                     # Plugin system
│   │   ├── plugin-loader.js      # Registry & lifecycle
│   │   └── content-loader.js     # Initialization
│   ├── plugins/                  # All plugins
│   │   ├── README.md             # Plugin guide
│   │   └── grade-feature-rule/   # Example plugin
│   └── vendor/                   # Third-party libs
├── dist/                         # Built extension
├── docs/                         # Documentation
└── scripts/                      # Build tools
```

### Contributing

We welcome contributions! To contribute:

1. Read the [Architecture Documentation](docs/ARCHITECTURE.md)
2. Follow [Plugin Conventions](docs/PLUGIN_CONVENTIONS.md)
3. Create your plugin or enhancement
4. Test thoroughly
5. Submit a PR with clear description

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## Resources

### Documentation
- [Complete Architecture](docs/ARCHITECTURE.md)
- [Plugin Development](src/plugins/README.md)
- [Conventions & Standards](docs/PLUGIN_CONVENTIONS.md)
- [Migration Guide](docs/MIGRATION_GUIDE.md)

### External Links
- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/)
- [Firefox Extension Docs](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions)
- [Pendo Documentation](https://support.pendo.io/)

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Credits

Built with ❤️ for the Pendo community.

Special thanks to:
- The Pendo team for building an amazing platform
- The open source community for inspiration and tools
- All contributors who help make Cassie better

---

**Have questions or ideas?** Open an issue or start a discussion!
