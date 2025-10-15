/**
 * Feature Snapshot Plugin Manifest
 *
 * This plugin captures screenshots of the Pendo Designer viewport
 * with feature information overlaid.
 */

import { PluginManifest } from '../../core/plugin-loader';
import { FeatureSnapshotPlugin } from './plugin';

export const featureSnapshotManifest: PluginManifest = {
  // Plugin identity
  id: 'feature-snapshot',
  name: 'Feature Snapshot',
  version: '1.0.0',
  description: 'Captures screenshots of the Pendo Designer viewport with feature information',

  // Plugin class
  class: FeatureSnapshotPlugin,

  // urlPatterns is no longer needed; the plugin's internal logic will determine if it should run.
  urlPatterns: [],
  styles: ['/plugins/feature-snapshot/styles.css'],
  background: '/plugins/feature-snapshot/background.ts',

  // Plugin settings (can be customized by user)
  settings: {
    enabled: true,
  },
};