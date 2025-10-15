# Contributing to Cassie

First off, thank you for considering contributing to Cassie! We welcome any help, from bug fixes to new features. This guide provides all the information you need to get started with development.

## Getting Started: Development Setup

### Prerequisites

* [Node.js](https://nodejs.org/) (version 18 or higher)
* [pnpm](https://pnpm.io/installation) (recommended package manager)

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
    This command starts a development server with hot-reloading.
    ```bash
    pnpm run dev:firefox
    ```

## Architecture Overview

Cassie features a modular plugin architecture where each plugin is a self-contained unit. The extension's core system automatically discovers plugins by reading a `manifest.ts` file from each plugin's directory. This file declaratively points to all other assets the plugin needs, such as stylesheets and background scripts.

## Creating a New Plugin

The system is designed so you only need to work within your new plugin's directory.

1.  **Create the Plugin Directory**:
    Create a new folder inside `src/plugins/`.
    ```bash
    mkdir src/plugins/my-new-plugin
    ```

2.  **Define the Manifest (`manifest.ts`)**:
    This is the central definition file for your plugin. It tells Cassie everything it needs to know.

    ```typescript
    // src/plugins/my-new-plugin/manifest.ts
    import { PluginManifest } from '../../core/plugin-loader';
    import { MyNewPlugin } from './plugin';

    export const myNewPluginManifest: PluginManifest = {
      // Required properties
      id: 'my-new-plugin',
      name: 'My New Plugin',
      version: '1.0.0',
      class: MyNewPlugin,

      // Optional properties
      description: 'A brief description of what this plugin does.',
      styles: ['/plugins/my-new-plugin/styles.css'],
      background: '/plugins/my-new-plugin/background.ts',
      urlPatterns: [/^https:\/\/app\.pendo\.io\/some-page/],
    };
    ```

3.  **Implement the Plugin Logic (`plugin.ts`)**:
    Create a `plugin.ts` file to contain the main logic that will run on the page.

    ```typescript
    // src/plugins/my-new-plugin/plugin.ts
    import { BasePlugin } from '../../core/plugin-loader';

    export class MyNewPlugin extends BasePlugin {
      async activate() {
        this.logger.log('My new plugin is now active!');
      }
      async deactivate() { /* Cleanup logic here */ }
    }
    ```

### Adding Background Actions (Optional)

If your manifest includes a `background` property, you must create that file.

1.  **Create the Background Script File**:
    Create the file you specified in your manifest (e.g., `background.ts`).

2.  **Export Your Actions**:
    This file must export a constant named `actions`, which is a map of your action names to their handler functions.

    ```typescript
    // src/plugins/my-new-plugin/background.ts
    import type { BackgroundAction } from '../../core/plugin-loader';
    import { browser } from 'wxt/browser';

    export const actions: { [name: string]: BackgroundAction } = {
      myCoolAction: async (message, sender) => {
        console.log('Payload from plugin:', message.payload);
        // This code runs securely in the background service worker
        const tabs = await browser.tabs.query({ active: true });
        return { status: 'complete', tabCount: tabs.length };
      },
    };
    ```

3.  **Call the Action from Your Plugin**:
    From your `plugin.ts`, use `browser.runtime.sendMessage` to trigger the action.

    ```typescript
    // In your plugin.ts...
    const response = await browser.runtime.sendMessage({
      action: 'myCoolAction',
      payload: { some: 'data' }
    });
    console.log('Response from background:', response);
    ```

## Submitting a Pull Request

1.  Fork the repository and create a new branch.
2.  Make your changes within your feature branch.
3.  Ensure code quality: `pnpm run lint` and `pnpm run format`.
4.  Commit your changes and open a pull request with a clear description.