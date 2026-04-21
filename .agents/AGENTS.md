# Agent Contribution Guide

This file helps LLM agents understand how to work with the Cassie project.

## Project Overview

Cassie is a Pendo browser extension with a plugin-based architecture built on WXT + TypeScript.

## Key Files

| File | Purpose |
|------|---------|
| [README.md](../README.md) | End-user documentation (non-technical Pendo admins) |
| [docs/CONTRIBUTING.md](../docs/CONTRIBUTING.md) | Developer quick start |
| [.agents/skills/plugin-dev/SKILL.md](./skills/plugin-dev/SKILL.md) | Detailed plugin creation guide |
| [package.json](../package.json) | Scripts: `dev`, `dev:firefox`, `build`, `build:firefox`, `lint`, `format` |

## For Plugin Development

When asked to create or modify plugins:

1. **Read the plugin-dev skill**: See [.agents/skills/plugin-dev/SKILL.md](./skills/plugin-dev/SKILL.md)
2. **Plugin structure**: Each plugin needs `manifest.json` + `plugin.ts` in `src/plugins/<name>/`
3. **Base class**: Import `PluginBase` from `../../core/plugin`
4. **Logging**: Use `createLogger` from `../../core/logger`

## Running Commands

```bash
pnpm dev          # Chrome dev server with hot reload
pnpm dev:firefox # Firefox dev server
pnpm build        # Build for Chrome
pnpm build:firefox # Build for Firefox
pnpm lint         # Run ESLint
pnpm format       # Format code
```

## Important Notes

- Always run lint/format before submitting changes
- Test in both Chrome and Firefox when possible
- Follow TypeScript strict typing conventions
- Reference existing plugins in `src/plugins/` for patterns