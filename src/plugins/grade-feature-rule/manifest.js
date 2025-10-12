/**
 * Grade Feature Rule Plugin Manifest
 *
 * This plugin analyzes CSS selectors in Pendo feature rules and provides
 * a stability score with detailed feedback.
 */

(function(window) {
    'use strict';

    // Import plugin class (will be loaded before this)
    const GradeFeatureRulePlugin = window.CassiePlugins?.GradeFeatureRule;

    if (!GradeFeatureRulePlugin) {
        console.error('Cassie: GradeFeatureRulePlugin class not found');
        return;
    }

    // Register plugin with the system
    const manifest = {
        // Plugin identity
        id: 'grade-feature-rule',
        name: 'Grade Feature Rule',
        version: '1.0.0',
        description: 'Analyzes CSS selector stability in Pendo feature rules',
        author: 'Cassie Team',

        // Plugin class
        class: GradeFeatureRulePlugin,

        // Plugin capabilities
        capabilities: {
            contentScript: true,
            popup: false,
            background: false
        },

        // URL patterns where this plugin should run
        urlPatterns: [
            /^https:\/\/app\.pendo\.io\/s\/[^\/]+\/features\/[^\/]+/
        ],

        // Plugin settings (can be customized by user)
        settings: {
            enabled: true,
            keyboardShortcut: 'Alt+C',
            ghostColor: '#FF4876',
            showInactiveRules: true
        },

        // Dependencies (other plugins this plugin depends on)
        dependencies: []
    };

    // Register with global registry
    if (window.CassiePluginRegistry) {
        window.CassiePluginRegistry.register(manifest);
    }

})(window);
