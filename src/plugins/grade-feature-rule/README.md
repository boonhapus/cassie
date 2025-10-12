# Grade Feature Rule Plugin

Analyzes CSS selector stability in Pendo feature rules and provides real-time feedback.

## Overview

This plugin adds floating ghost indicators next to feature rule edit buttons in the Pendo features page. When hovering over a ghost, a detailed tooltip displays:

- **Stability Score**: 0-100 rating of selector reliability
- **Grade**: Color-coded stability level (Very Stable, Stable, Weak, Fragile, Very Fragile)
- **Rule Breakdown**: Which stability rules apply to the selector
- **Selector Display**: The actual CSS selector with copy functionality

## Features

### Visual Indicators
- 👻 Animated ghost icons next to edit buttons
- 🎨 Color-coded score badges (green, blue, yellow, orange, red)
- ✨ Pulsing glow effect to draw attention
- 👁️ Blinking eyes for personality

### Detailed Analysis
- ✅ Positive indicators: data-test attributes, ARIA, semantic classes, etc.
- ❌ Negative indicators: dynamic classes, positional selectors, deep nesting, etc.
- 📊 Point-by-point breakdown of score calculation
- 📋 One-click selector copy to clipboard

### User Controls
- ⌨️ **Alt+C** (or **Option+C** on Mac): Toggle ghost visibility
- 🖱️ Hover ghosts to see detailed analysis
- 🔍 Tooltip stays open when hovering over it

## How It Works

### Scoring Methodology

The plugin uses a research-backed scoring system based on:
- Cypress testing best practices
- CSS selector fragility research
- Automated testing industry standards

**Base Score**: 50

**Bonuses** (High Stability):
- Data test attributes (+50): `data-testid`, `data-cy`, etc.
- Semantic data attributes (+35): `data-role`, custom attributes
- ARIA attributes (+25): `aria-label`, `role`, etc.
- Static IDs (+25): Non-generated ID values
- Semantic classes (+20): Purpose-based class names
- Name attributes (+15): Form element names
- Semantic hrefs (+15): Meaningful link paths

**Penalties** (Low Stability):
- Deep selectors (-8 per level beyond 2): Long selector chains
- Dynamic classes (-35 each): CSS-in-JS, hash-based classes
- Positional selectors (-30 each): `:nth-child`, `:first-child`, etc.
- Implementation classes (-25): Framework utility classes
- Bare HTML elements (-25): Tag-only selectors
- Unqualified generic tags (-20): `div`, `span` without qualifiers
- Text content selectors (-15 each): `:contains()`
- Adjacent combinators (-15): `+` or `~` combinators

### Stability Grades

| Score | Grade | Color | Meaning |
|-------|-------|-------|---------|
| 85-100 | Very Stable | 🟢 Green | Excellent selector, very unlikely to break |
| 50-84 | Stable | 🔵 Blue | Good selector, should be reliable |
| 35-49 | Weak | 🟡 Yellow | Mediocre selector, could break with changes |
| 15-34 | Fragile | 🟠 Orange | Poor selector, likely to break |
| 0-14 | Very Fragile | 🔴 Red | Very poor selector, will break easily |

## Technical Details

### URL Pattern
Only activates on Pendo features pages:
```
https://app.pendo.io/s/{subscription}/features/{featureId}
```

### Target Elements
Targets edit buttons with the selector:
```css
td > [data-cy="edit-feature-rule"]
```

### Dependencies
- `selector-stability.js`: Core scoring algorithm
- `styles.css`: Visual styling and animations

### Browser Compatibility
- Chrome 88+
- Firefox 85+
- Edge 88+

## Configuration

### Settings (in manifest.js)
```javascript
settings: {
    enabled: true,              // Enable/disable plugin
    keyboardShortcut: 'Alt+C',  // Toggle visibility shortcut
    ghostColor: '#FF4876',      // Pendo pink
    showInactiveRules: true     // Show rules that don't apply
}
```

## Architecture

### Files
- `plugin.js`: Main plugin implementation
- `manifest.js`: Plugin registration and configuration
- `selector-stability.js`: Scoring algorithm
- `styles.css`: CSS animations and tooltip styling
- `README.md`: This documentation

### Plugin Class
```javascript
class GradeFeatureRulePlugin extends CassieBasePlugin {
    initialize()         // Setup dependencies and handlers
    activate()           // Start observing page and injecting UI
    deactivate()         // Stop observing and remove UI
    shouldRun()          // Check if on features page
    // ... implementation methods
}
```

### Key Methods
- `addGhostIndicators()`: Inject ghost icons into page
- `createGhostIndicator()`: Build ghost element
- `createTooltip()`: Build tooltip with score analysis
- `extractSelectorFromCell()`: Parse selector from table
- `positionTooltip()`: Calculate tooltip position
- `toggleGhostVisibility()`: Show/hide all ghosts

## Development

### Adding New Scoring Rules

1. Add rule definition in `selector-stability.js`:
```javascript
if (hasNewRule(selector)) {
    score += 30;  // or -= for penalty
    details.newRule = true;
}
```

2. Add rule to display in `plugin.js`:
```javascript
{
    label: 'New Rule',
    key: 'newRule',
    points: 30,
    description: 'Description of rule',
    penalty: false  // or true
}
```

### Modifying Visuals

Edit `styles.css`:
- `.cassie-ghost-indicator`: Ghost styling and animations
- `.cassie-tooltip`: Tooltip layout and design
- Animation keyframes for custom effects

### Testing

1. Load extension in browser
2. Navigate to a Pendo features page
3. Verify ghosts appear next to edit buttons
4. Hover to check tooltip display
5. Test Alt+C to toggle visibility
6. Verify score calculations are correct

## Troubleshooting

### Ghosts Not Appearing
- Check you're on a features page (check URL pattern)
- Verify plugin is enabled in settings
- Look for errors in console
- Ensure DOM structure hasn't changed

### Tooltip Positioning Issues
- Check viewport size (tooltip adjusts for small screens)
- Verify tooltip isn't being clipped by overflow:hidden
- Review `positionTooltip()` logic

### Incorrect Scores
- Verify selector extraction is working
- Check scoring algorithm in `selector-stability.js`
- Log details object to see which rules triggered
- Compare with expected behavior

### Performance Issues
- Check MutationObserver is properly debounced (100ms)
- Verify observers are disconnected on deactivate
- Monitor tooltip creation (should reuse, not recreate)

## Future Enhancements

Potential improvements:
- User-customizable scoring weights
- Export/import selector analysis reports
- Historical tracking of selector changes
- Suggestions for improving weak selectors
- Integration with Pendo guide creation flow
- Batch analysis of all selectors on page

## Resources

- [Selector Stability Research](https://docs.cypress.io/app/core-concepts/best-practices)
- [CSS Selector Complexity](https://www.projectwallace.com/blog/css-complexity)
- [Pendo Feature Rules Documentation](https://support.pendo.io/)

## License

See main project LICENSE file.
