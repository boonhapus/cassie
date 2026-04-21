<div align="center">
  <img src="docs/cassie-logo.png" alt="Cassie Logo" width="200"/>

  # Cassie 👻 - Pendo Extension

  **boo-st your Pendo journey**
</div>

Cassie is a browser extension that helps Pendo admins build better guides with confidence. A friendly ghost analyzes your feature rules and shows you which selectors are stable—or might break later.

## Features

- 🧩 **Grade Feature Rules** — See at a glance which CSS selectors are stable or fragile
- 👻 **Friendly Indicators** — Ghost icons show quality at a glance
- 🔬 **Detailed Analysis** — Hover over a ghost to see exactly why a selector is stable or risky
- 📋 **One-Click Copy** — Copy selectors instantly for use in guides and testing
- ⌨️ **Keyboard Shortcut** — Press **Alt+C** (or **Option+C** on Mac) to toggle ghosts on/off

## Installation

*(Note: Cassie is not yet on the Firefox Add-ons store. Here's how to install it manually.)*

1. Go to the [latest release on GitHub](https://github.com/your-repo/releases/latest) and download the `.zip` file (e.g., `cassie-1.0.0-firefox.zip`).
2. Open Firefox and navigate to `about:debugging`.
3. Click **This Firefox** in the sidebar.
4. Click **Load Temporary Add-on...** and select the `.zip` file you downloaded.

The Cassie icon 👻 will appear in your browser's toolbar.

## How to Use

1. Click the Cassie icon in your toolbar to open the popup menu.
2. Turn on **Grade Feature Rule** by toggling it to the ON position.
3. Go to a Pendo Features page (e.g., `app.pendo.io/s/.../features/...`).
4. Reload the page. Ghost icons will appear next to your feature rule edit buttons.
5. Hover over a ghost to see its stability score and detailed breakdown.
6. Press **Alt+C** (or **Option+C** on Mac) to hide or show the ghosts.

## Understanding the Ghosts

| Ghost | Meaning | What to Do |
|-------|---------|------------|
| 👻 White/Green | Stable | Ready to use in production |
| 😐 Gray | Okay | Works, but could be better |
| 💀 Red/Black | Fragile | Likely to break—choose another selector |

Click any ghost to copy its selector for use in your guides.

## Troubleshooting

**I've enabled the plugin, but I don't see any ghosts.**

- Make sure you reloaded the Pendo page after enabling the plugin.
- Confirm you're on a Pendo "Features" page (ghosts won't appear elsewhere).
- Try turning the plugin off and on again, then reload the page.

**The ghosts disappeared.**

- Press **Alt+C** (or **Option+C** on Mac) to toggle them back on.

## Need Help?

- Check the [Contributing Guide](docs/CONTRIBUTING.md) if you're a developer who wants to contribute
- Open an issue on GitHub if you find a bug or have a feature request

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.