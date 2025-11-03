<div align="center">
  <img src="docs/cassie-logo.png" alt="Cassie Logo" width="200"/>

  # Cassie 👻 - Pendo Extension

  **boo-st your Pendo journey**
</div>

Cassie is a browser extension designed to enhance your Pendo experience with helpful tools and analysis, delivered through a friendly ghost.

## Features

-   🧩 **Grade Feature Rules**: Analyzes CSS selector stability in your Pendo feature rules.
-   👻 **Visual Indicators**: Friendly ghost icons show you the quality of your selectors at a glance.
-   🔬 **Detailed Analysis**: Hover over a ghost to get a comprehensive breakdown of what makes a selector stable or fragile.
-   📋 **One-Click Copy**: Easily copy selectors for use in your guides and testing.
-   ⌨️ **Keyboard Shortcuts**: Quickly toggle the ghost indicators on and off with **Alt+C** (or **Option+C** on Mac).

## Installation

*(Note: Cassie is not yet available on the official Firefox Add-ons store. The instructions below are for manual installation.)*

1.  Go to the [latest release on GitHub](https://github.com/your-repo/releases/latest) and download the `.zip` file (e.g., `cassie-1.0.0-firefox.zip`).
2.  Open Firefox and navigate to `about:debugging`.
3.  Click on "This Firefox" in the sidebar.
4.  Click "Load Temporary Add-on..." and select the `.zip` file you downloaded.

The Cassie icon 👻 will appear in your browser's toolbar.

## How to Use

1.  Click the Cassie icon in your toolbar to open the popup menu.
2.  Toggle the **"Grade Feature Rule"** plugin to the ON position.
3.  Navigate to a Pendo features page (e.g., `app.pendo.io/s/.../features/...`).
4.  Reload the page. You should now see ghost indicators next to your feature rule edit buttons.
5.  **Hover** over a ghost to see its stability score and detailed analysis.
6.  Use the shortcut **Alt+C** (or **Option+C**) to hide or show the ghosts.

## Troubleshooting

**I've enabled the plugin, but I don't see any ghosts.**

-   Make sure you have reloaded the Pendo page after enabling the plugin.
-   Confirm you are on a Pendo "Features" page. The ghosts will not appear on other pages.
-   Try toggling the plugin off and on again in the popup, then reload the page.

## Contributing

We welcome contributions! If you're a developer interested in helping improve Cassie, please see our **[Contributing Guide](CONTRIBUTING.md)** for instructions on how to get started.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.