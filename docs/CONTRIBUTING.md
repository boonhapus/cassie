# Contributing to Cassie

First off, thank you for considering contributing to Cassie! We welcome any help, from bug fixes to new features. This guide provides all the information you need to get started with development.

## Getting Started: Development Setup

### Prerequisites

-   [Node.js](https://nodejs.org/) (version 18 or higher)
-   [pnpm](https://pnpm.io/installation) (recommended package manager)

### Installation and Running in Development

1.  **Fork and Clone the Repository**
    ```bash
    git clone [https://github.com/your-username/cassie.git](https://github.com/your-username/cassie.git)
    cd cassie
    ```

2.  **Install Dependencies**
    ```bash
    pnpm install
    ```

3.  **Start the Development Server**
    This command starts a development server with hot-reloading and opens a new browser instance with the extension installed.
    ```bash
    pnpm run dev:firefox
    ```

### Available Scripts

| Script             | Description                                              |
| ------------------ | -------------------------------------------------------- |
| `pnpm run dev`     | Start the development server for Chrome.                 |
| `pnpm run dev:firefox` | Start the development server for Firefox.                |
| `pnpm run build`   | Build the extension for Chrome production.               |
| `pnpm run build:firefox`| Build the extension for Firefox production. |
| `pnpm run zip`     | Build and package the extension into a `.zip` file.      |
| `pnpm run lint`    | Run the linter to check for code quality issues.         |
| `pnpm run format`  | Format all files using Prettier.                         |


## Architecture Overview

Cassie is built using the [WXT](https://wxt.dev/) framework and features a modular plugin architecture. This allows for a clean separation of concerns and makes it easy to add new functionality.

### Core Concepts

-   **`src/core`**: Contains the central `PluginRegistry` and `BasePlugin` class that form the foundation of the plugin system.
-   **`src/entrypoints`**: These are the main entry points for the extension, managed by WXT. This includes the background script, content scripts, and the popup UI.
-   **`src/plugins`**: Each subdirectory here is a self-contained plugin.

### Plugin Lifecycle

The `PluginRegistry` manages each plugin through a simple lifecycle: `register` → `initialize` → `activate` → `deactivate`.

-   **`activate()`**: This is where your plugin should add its DOM elements, attach event listeners, and start its main logic.
-   **`deactivate()`**: This is critical for cleanup. Your plugin must remove any elements it added and detach all listeners to prevent memory leaks.

### Inter-Plugin Communication

Plugins are isolated but can communicate through a shared **Event Bus** provided in the `PluginContext`.

## Creating a New Plugin

1.  **Create the Plugin Directory**:
    Create a new folder in `src/plugins/`.
    ```bash
    mkdir src/plugins/my-new-plugin
    ```

2.  **Create the Plugin Class (`plugin.ts`)**:
    This file contains the core logic of your plugin. It must extend the `BasePlugin`.
    ```typescript
    // src/plugins/my-new-plugin/plugin.ts
    import { BasePlugin } from '../../core/plugin-loader';

    export class MyNewPlugin extends BasePlugin {
      async activate() {
        this.logger.log('My new plugin is now active!');
        // Add your plugin's logic here
      }

      async deactivate() {
        // Clean up everything your plugin created
      }
    }
    ```

3.  **Create the Manifest (`manifest.ts`)**:
    This file provides metadata about your plugin.
    ```typescript
    // src/plugins/my-new-plugin/manifest.ts
    import { PluginManifest } from '../../core/plugin-loader';
    import { MyNewPlugin } from './plugin';

    export const myNewPluginManifest: PluginManifest = {
      id: 'my-new-plugin',
      name: 'My New Plugin',
      version: '1.0.0',
      description: 'A brief description of what this plugin does.',
      class: MyNewPlugin,
      urlPatterns: [/^https:\/\/app\.pendo\.io\/some-page/], // Regex for where it should run
    };
    ```

4.  **Register the Plugin**:
    To make the extension aware of your new plugin, you must import its manifest in two places:
    -   In `src/entrypoints/background.ts`: Add it to the `allPluginManifests` array.
    -   In `src/entrypoints/content.ts`: Import the manifest and call `registry.register()` with it.

5.  **Add Styles (Optional)**:
    If your plugin has CSS, create a `styles.css` file and import it at the top of `src/entrypoints/content.ts`.
    ```css
    /* src/plugins/my-new-plugin/styles.css */
    .cassie-my-new-plugin-element {
      /* ... */
    }
    ```

## Submitting a Pull Request

1.  Fork the repository.
2.  Create a new branch for your feature or bugfix.
3.  Make your changes.
4.  Run the linter and formatter: `pnpm run lint` and `pnpm run format`.
5.  Commit your changes and push them to your fork.
6.  Open a pull request with a clear description of the changes you've made.