import { defineBackground } from 'wxt/sandbox';
import { storage } from 'wxt/storage';
import { gradeFeatureRuleManifest } from '../plugins/grade-feature-rule/manifest';
import { featureSnapshotManifest } from '../plugins/feature-snapshot/manifest';
import type { PluginManifest } from '../core/plugin-loader';

export default defineBackground({
  // The main function must be synchronous
  main() {
    console.log('Cassie: Background service worker started.');

    // This function can be async
    const registerPluginMetadata = async () => {
      const allPluginManifests: PluginManifest[] = [gradeFeatureRuleManifest, featureSnapshotManifest];

      const pluginMetadata = allPluginManifests.map(({ id, name, version, description }) => ({
        id,
        name,
        version,
        description,
      }));

      await storage.setItem('local:plugin-metadata', pluginMetadata);
      console.log('Cassie: Plugin metadata registered in storage.');
    };

    // Execute the async function without awaiting it in main()
    registerPluginMetadata();
  },
});