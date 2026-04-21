# Contributing to Cassie

Thank you for your interest in contributing! This guide covers essential setup for developers.

## Quick Start

### Prerequisites

- Node.js (v18+)
- pnpm (recommended) or npm

### Setup

```bash
# Clone and install
git clone https://github.com/your-org/cassie.git
cd cassie
pnpm install

# Start development
pnpm dev          # Chrome/Chromium
pnpm dev:firefox  # Firefox

# Build
pnpm build        # Chrome
pnpm build:firefox # Firefox
```

## Project Structure

```
src/
├── core/           # Plugin base class, logger, theme
├── entrypoints/    # Background, content script, popup UI
└── plugins/       # Individual plugins (each in own folder)
```

## Creating a Plugin

See [.agents/skills/plugin-dev/SKILL.md](../.agents/skills/plugin-dev/SKILL.md) for detailed plugin creation guide.

Each plugin needs:
- `src/plugins/<name>/manifest.json` — Plugin metadata
- `src/plugins/<name>/plugin.ts` — Plugin class extending `PluginBase`

Optional: `styles.css` for injected styles.

## Testing

```bash
pnpm dev              # Chrome - live reload enabled
pnpm dev:firefox       # Firefox - live reload enabled
pnpm build            # Build for Chrome
pnpm build:firefox     # Build for Firefox
pnpm zip              # Package Chrome as .zip
pnpm zip:firefox       # Package Firefox as .zip
```

### Load Extension

- **Chrome**: `chrome://extensions/` → Developer mode → "Load unpacked" → select `.output/chrome-mv3`
- **Firefox**: `about:debugging` → "This Firefox" → "Load Temporary Add-on" → `manifest.json` from `.output/firefox-mv3`

## Code Quality

```bash
pnpm lint   # ESLint
pnpm format # Prettier
```

## Submitting Changes

1. Fork and create a feature branch
2. Follow code style conventions
3. Test in both Chrome and Firefox
4. Submit a pull request with description and screenshots

## Need Help?

- Check the [plugin-dev skill](../.agents/skills/plugin-dev/SKILL.md) for plugin development details
- Review existing plugins in `src/plugins/`
- Open an issue on GitHub