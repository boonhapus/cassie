/**
 * Grade Feature Rule Plugin Manifest
 *
 * This plugin analyzes CSS selectors in Pendo feature rules and provides
 * a stability score with detailed feedback.
 */

import { PluginManifest } from '../../core/plugin-loader';
import { GradeFeatureRulePlugin } from './plugin';

export const gradeFeatureRuleManifest: PluginManifest = {
  // Plugin identity
  id: 'grade-feature-rule',
  name: 'Grade Feature Rule',
  version: '1.0.0',
  description: 'Analyzes CSS selector stability in Pendo feature rules',

  // Plugin class
  class: GradeFeatureRulePlugin,
  
  // URL patterns where this plugin should run
  urlPatterns: [/^https:\/\/app\.pendo\.io\/s\/[^\/]+\/features\/[^\/]+/],
  styles: ['/plugins/grade-feature-rule/styles.css'],

  // Plugin settings (can be customized by user)
  settings: {
    enabled: true,
  },
};
