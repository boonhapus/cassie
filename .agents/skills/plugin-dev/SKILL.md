---
name: plugin-dev
description: >
  Guides agents through the minimal code needed to create a new cassie plugin.
  Use when user says "create plugin", "add a plugin", "new plugin", or needs to develop a plugin extension.
user-invocable: true
---

# Plugin Development Guide

This skill helps you develop new cassie plugins with the minimal required code.

## When to Use This Skill

Use this skill when the user:
- Asks to create a new plugin
- Wants to add functionality via a plugin
- Needs to extend cassie's behavior
- Asks how plugins work

## Minimal Plugin Structure

A cassie plugin requires **exactly 2 files**:

```
src/plugins/<plugin-name>/
├── manifest.json    # Plugin metadata
└── plugin.ts       # Plugin logic
```

**Optional:**
- `styles.css` — If the plugin injects styles

## Step 1: manifest.json

```json
{
  "id": "<plugin-id>",
  "name": "<Plugin Name>",
  "description": "One-line description of what the plugin does.",
  "version": "1.0.0",
  "releaseChannel": "example",
  "styles": "./styles.css"
}
```

**Required fields:**
- `id` — Unique kebab-case identifier
- `name` — Display name
- `description` — What it does
- `version` — Semantic version

**Optional fields:**
- `styles` — Path to CSS file if needed

## Step 2: plugin.ts

```ts
import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';

export default class MyPlugin extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private myElement: HTMLElement | null = null;

  shouldRunInContext(url: string): boolean {
    // Return true to run on all URLs, or check url for specific sites
    return true;
  }

  async initialize(): Promise<void> {
    this.logger.log('initialize', 'Creating my element.');

    this.myElement = document.createElement('div');
    this.myElement.id = '_cassie-plugin--my-plugin';
    document.body.appendChild(this.myElement);
  }

  async teardown(): Promise<void> {
    this.logger.log('teardown', 'Removing my element.');

    if (this.myElement) {
      this.myElement.remove();
      this.myElement = null;
    }
  }
}
```

## Core Classes Reference

### PluginBase

Available from `../../core/plugin`:

**Constructor:** The manifest is passed to the constructor.

```ts
constructor(manifest: PluginManifest) {
  this.manifest = manifest;
}
```

| Method | Required | Description |
|--------|----------|-------------|
| `manifest` | Passed in constructor | Access manifest.json properties |
| `shouldRunInContext(url)` | Yes | Return `true` to enable plugin |
| `initialize()` | Yes | Run when plugin starts |
| `teardown()` | Yes | Run when plugin stops |
| `urlMatches(url, patterns)` | Optional | Check if URL matches patterns |
| `removeStyles()` | Optional | Remove injected CSS (protected) |
| `removeElements(selector)` | Optional | Remove elements by selector |

### createLogger

Available from `../../core/logger`:

```ts
private logger = createLogger(`plugin.${this.manifest.id}`);
this.logger.log('method', 'message');
```

## Examples

### Minimal Style-Only Plugin

**manifest.json:**
```json
{
  "id": "my-style-plugin",
  "name": "My Style Plugin",
  "description": "Adds styles to all pages.",
  "version": "1.0.0",
  "releaseChannel": "example",
  "styles": "./styles.css"
}
```

**plugin.ts (no logic needed):**
```ts
import { PluginBase } from '../../core/plugin';

export default class MyStylePlugin extends PluginBase {
  shouldRunInContext(url: string): boolean {
    return true;
  }

  async initialize(): Promise<void> {
    // Styles loaded automatically from manifest
  }

  async teardown(): Promise<void> {
    // CSS automatically removed
  }
}
```

### Element Injection Plugin

```ts
import { PluginBase } from '../../core/plugin';
import { createLogger } from '../../core/logger';

export default class MyElementPlugin extends PluginBase {
  private logger = createLogger(`plugin.${this.manifest.id}`);
  private container: HTMLElement | null = null;

  shouldRunInContext(url: string): boolean {
    return true;
  }

  async initialize(): Promise<void> {
    this.container = document.createElement('div');
    this.container.id = '_cassie-plugin--my-container';
    this.container.innerHTML = '<p>Hello from plugin!</p>';
    document.body.appendChild(this.container);
  }

  async teardown(): Promise<void> {
    this.container?.remove();
  }
}
```

### URL-Specific Plugin

```ts
shouldRunInContext(url: string): boolean {
  // Only run on example.com
  return url.includes('example.com');
}
```

## Styles CSS

```css
#_cassie-plugin--my-plugin {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 999999;
  pointer-events: none;
}
```

## Checklist for New Plugin

1. [ ] Create `src/plugins/<plugin-id>/manifest.json`
2. [ ] Create `src/plugins/<plugin-id>/plugin.ts`
3. [ ] Implement `shouldRunInContext()`
4. [ ] Implement `initialize()`
5. [ ] Implement `teardown()`
6. [ ] Add `styles.css` if needed
7. [ ] Test the plugin loads

## Testing

Run the development server and verify:
1. Plugin appears in the extension
2. `initialize()` creates expected elements
3. `teardown()` removes elements
4. Styles apply correctly