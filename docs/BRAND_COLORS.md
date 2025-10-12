# Cassie Brand Colors Guide

This document defines the official Pendo brand colors used throughout the Cassie extension and all its plugins.

## 📋 Table of Contents
- [Brand Colors](#brand-colors)
- [Usage in Plugins](#usage-in-plugins)
- [CSS Variables](#css-variables)
- [Utility Classes](#utility-classes)
- [Examples](#examples)

---

## 🎨 Brand Colors

### Primary Pendo Colors

| Color Name | Hex Code | CSS Variable | Usage |
|------------|----------|--------------|-------|
| **Pendo Pink** | `#FF4876` | `--pendo-pink` | Primary brand color, accents, highlights |
| **Pendo Blurple** | `#8B4BEF` | `--pendo-blurple` | Secondary brand color, buttons, links |
| **Pendo White** | `#FFFFFF` | `--pendo-white` | Text on dark backgrounds, cards |

### Extended Palette

| Color Name | Hex Code | CSS Variable | Usage |
|------------|----------|--------------|-------|
| **Pendo Navy** | `#2D3142` | `--pendo-navy` | Dark backgrounds, text |
| **Pendo Slate** | `#4F5D75` | `--pendo-slate` | Secondary text, borders |
| **Pendo Gray** | `#BFC0C0` | `--pendo-gray` | Disabled states, dividers |
| **Pendo Light Gray** | `#EFF0F3` | `--pendo-light-gray` | Backgrounds, surfaces |

---

## 🔧 Usage in Plugins

### 1. Include the Brand CSS

All plugins should include the shared brand CSS file:

**In HTML:**
```html
<link rel="stylesheet" href="core/brand.css">
```

**In Content Scripts (via manifest):**
```javascript
"css": [
    "core/brand.css",
    "plugins/your-plugin/styles.css"
]
```

### 2. Use CSS Variables

Always use CSS variables instead of hardcoded hex values:

```css
/* ✅ GOOD - Uses brand variables */
.my-element {
    color: var(--pendo-pink);
    background: var(--pendo-blurple);
}

/* ❌ BAD - Hardcoded colors */
.my-element {
    color: #FF4876;
    background: #8B4BEF;
}
```

---

## 📦 CSS Variables

### Available Variables

```css
/* Primary Colors */
--pendo-pink: #FF4876;
--pendo-white: #FFFFFF;
--pendo-blurple: #8B4BEF;

/* Extended Palette */
--pendo-navy: #2D3142;
--pendo-slate: #4F5D75;
--pendo-gray: #BFC0C0;
--pendo-light-gray: #EFF0F3;

/* Cassie-specific aliases */
--cassie-primary: var(--pendo-pink);
--cassie-secondary: var(--pendo-blurple);
--cassie-text-light: var(--pendo-white);

/* Ghost theme effects */
--cassie-ghost-glow: rgba(255, 72, 118, 0.6);
--cassie-ghost-shadow: rgba(139, 75, 239, 0.4);
--cassie-gradient-start: var(--pendo-blurple);
--cassie-gradient-end: var(--pendo-pink);
```

---

## 🎯 Utility Classes

The brand CSS provides ready-to-use utility classes:

### Text Colors

```html
<span class="pendo-pink">Pink text</span>
<span class="pendo-blurple">Blurple text</span>
<span class="pendo-white">White text</span>
```

### Background Colors

```html
<div class="bg-pendo-pink">Pink background</div>
<div class="bg-pendo-blurple">Blurple background</div>
<div class="bg-pendo-white">White background</div>
```

### Gradients

```html
<div class="pendo-gradient">Horizontal gradient</div>
<div class="pendo-gradient-vertical">Vertical gradient</div>
<div class="pendo-gradient-radial">Radial gradient</div>
```

### Ghost Effects

```html
<h1 class="cassie-ghost-glow">Glowing text</h1>
<div class="cassie-box-glow">Glowing box</div>
<div class="cassie-float">Floating animation</div>
<div class="cassie-pulse">Pulsing glow animation</div>
```

### Buttons

```html
<button class="pendo-btn-primary">Primary Button</button>
<button class="pendo-btn-secondary">Secondary Button</button>
```

### Badges

```html
<span class="pendo-badge pendo-badge-pink">Enabled</span>
<span class="pendo-badge pendo-badge-blurple">Beta</span>
```

---

## 💡 Examples

### Example 1: Ghost Indicator with Brand Colors

```css
.ghost-indicator {
    background: var(--pendo-pink);
    box-shadow: 0 0 15px var(--cassie-ghost-glow);
    animation: cassie-pulse-glow 2s infinite;
}

.ghost-indicator:hover {
    background: linear-gradient(135deg, var(--pendo-pink) 0%, var(--pendo-blurple) 100%);
}
```

### Example 2: Tooltip with Brand Styling

```css
.tooltip {
    background: var(--pendo-white);
    border: 2px solid var(--pendo-pink);
    box-shadow: 0 4px 20px var(--cassie-ghost-glow);
}

.tooltip-header {
    background: linear-gradient(135deg, var(--pendo-blurple) 0%, var(--pendo-pink) 100%);
    color: var(--pendo-white);
}
```

### Example 3: Status Badges

```css
.status-badge.active {
    background: var(--pendo-pink);
    color: var(--pendo-white);
    text-shadow: 0 0 8px var(--cassie-ghost-glow);
}

.status-badge.inactive {
    background: var(--pendo-gray);
    color: var(--pendo-navy);
}
```

---

## ♿ Accessibility Guidelines

### WCAG Contrast Requirements

Always ensure sufficient contrast ratios for accessibility:

| Foreground | Background | Contrast Ratio | WCAG Level |
|------------|-----------|----------------|------------|
| `#FF4876` (Pink) | `#FFFFFF` (White) | 3.3:1 | AA Large Text ✅ |
| `#8B4BEF` (Blurple) | `#FFFFFF` (White) | 3.8:1 | AA Large Text ✅ |
| `#FFFFFF` (White) | `#8B4BEF` (Blurple) | 5.5:1 | AA ✅ |
| `#FFFFFF` (White) | `#2D3142` (Navy) | 13.4:1 | AAA ✅ |

### Best Practices

1. **For text on colored backgrounds:**
   - Use white text on pink/blurple backgrounds
   - Avoid pink text on blurple (insufficient contrast)

2. **For emphasis:**
   - Use glow effects instead of color alone
   - Combine color with font weight or icons

3. **For interactive elements:**
   - Ensure 3:1 contrast for UI components
   - Use focus indicators with sufficient contrast

---

## 🚀 Animation Classes

### Available Animations

```css
/* Floating ghost animation (3s loop) */
.cassie-float

/* Pulsing glow animation (2s loop) */
.cassie-pulse
```

### Custom Animations

Use the provided keyframes in your own animations:

```css
@keyframes my-custom-animation {
    from { /* start state */ }
    to { /* end state */ }
}

.my-element {
    animation: my-custom-animation 1s ease-in-out;
}
```

---

## 📝 Notes

- All color values are defined in `src/core/brand.css`
- This file is automatically included in the build process
- Plugins can reference these colors without duplicating definitions
- Always test color combinations for accessibility compliance
- Use browser dev tools to verify contrast ratios

---

## 🔗 Resources

- [Pendo Brand Guidelines](https://www.pendo.io/brand/)
- [WCAG Color Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [CSS Custom Properties (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/--*)

---

**Last Updated:** 2025-10-12
**Maintainer:** Cassie Team
