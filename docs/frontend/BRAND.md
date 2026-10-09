# InSyncHire Brand Identity Guidelines (Approved Standard — Verdict Check)

> **The Core Concept**: InSyncHire pairs human discerning authority with AI technical evaluation. The approved mark represents this unified partnership as a continuous, two-stroke vertex gesture where the AI stroke elevates into the decisive human stroke.

---

## 1. Vector Geometry & Construction Coordinates

The mark is constructed strictly from geometric vector primitives on a **64 × 64 coordinate grid**:

```
(0,0)                                              (64,0)
  ┌──────────────────────────────────────────────────┐
  │                                                  │
  │                                    (52, 16) ●    │
  │                                            /     │
  │                                           /      │
  │                                          /       │
  │                      ● (26, 48)         /        │
  │                     / \                /         │
  │                    /   \              /          │
  │        (12, 34) ●       \            /           │
  │                          \          /            │
  │                           \        /             │
  │                            ● (26, 48)            │
  │                                                  │
  └──────────────────────────────────────────────────┘
(0,64)                                            (64,64)
```

### Exact Coordinate Path Specifications:
- **Left Stroke (AI Component)**:
  - Vector Path: `M12 34 L26 48`
  - Stroke Weight: `9px`
  - Stroke Cap: `round`
  - Color Token: `var(--color-ai, var(--ai, #7c3aed))`
- **Right Stroke (Human Component)**:
  - Vector Path: `M26 48 L52 16`
  - Stroke Weight: `9px`
  - Stroke Cap: `round`
  - Color Token: `var(--color-primary, var(--primary, #1e3a5f))`
- **Shared Vertex**:
  - The strokes meet seamlessly at `(26, 48)`. Because the stroke caps are rounded with width 9, the vertex overlaps perfectly without optical notches or sliver artifacts.
- **Bounding Box Coverage**:
  - Optical bounding box fills ~75–80% of the 64×64 canvas with optical weight centered around (32, 32).

---

## 2. Clear Space & Minimum Sizing

### Clear Space Rule
Maintain clear space around the mark equal to **half the mark's width ($W/2$)** on all four sides:
- For a **64px** mark: Clear space = **32px** minimum boundary on all sides.
- For a **32px** mark: Clear space = **16px** minimum boundary on all sides.
- For a **16px** mark: Clear space = **8px** minimum boundary on all sides.
- No typography, interface borders, or extraneous icons may penetrate this exclusion zone.

### Minimum Digital Size
- **Minimum Display Size**: **16 × 16 px**.
- Verified down to 16px native resolution across all 6 themes with color delta E $\ge 20$ and contrast $\ge 3:1$.
- Bounding box covers $\ge 70\%$ of the canvas area at 16px.

---

## 3. Wordmark Typography

- **"InSync"**: Newsreader 600 SemiBold, `var(--text-primary)` (or theme text).
- **"Hire"**: Newsreader 400 Italic (`<em>Hire</em>`), `margin-left: 0.04em`.
- **Proportions**:
  - Horizontal lockup: mark height is 1.3em relative to wordmark font size.
  - Stacked lockup: mark height is 1.9em relative to wordmark font size.
- **Responsive Collapse**:
  - Below 480px (`max-width: 479.98px`), horizontal lockup collapses to the Mark alone.

---

## 4. Color System & Theme Adaptability

The mark adapts dynamically across all 6 production themes:

| Theme | Background | Human Stroke (`--color-primary`) | AI Stroke (`--color-ai`) | Contrast vs BG |
|---|---|---|---|---|
| **Executive Dark** | `#0f1115` | `#4f9cf9` (Cobalt) | `#c084fc` (Violet) | > 6.5:1 |
| **Editorial Light** | `#fcfcfb` | `#1e3a5f` (Navy) | `#5b21b6` (Deep Purple) | > 12:1 |
| **Midnight OLED** | `#000000` | `#00e5ff` (Cyan) | `#c084fc` (Violet) | > 14:1 |
| **Warm Paper** | `#f5ede3` | `#8a4623` (Terracotta) | `#6d28d9` (Violet) | > 4.8:1 |
| **High Contrast** | `#000000` | `#ffff00` (Yellow) | `#ff66ff` (Magenta) | > 15:1 |
| **Cosmic Aurora** | `#0a0b16` | `#38bdf8` (Sky) | `#c084fc` (Violet) | > 8:1 |

---

## 5. Usage Guidelines: Do's & Don'ts

### DO:
1. **Always use the official component**: Render via `<app-logo>` or approved SVG assets in `public/brand/`.
2. **Respect the clear space**: Keep at least $W/2$ padding around the mark.
3. **Use the responsive collapse**: Allow the wordmark to collapse to the mark alone below 480px.
4. **Use theme CSS variables**: Color strokes via `--color-primary` and `--color-ai` or theme tokens.
5. **Use Monochrome / Reversed where appropriate**: On single-color backgrounds or print, use `tone="mono"` or `tone="reversed"`.

### DON'T:
1. **Never alter the stroke coordinates or weights**: Do not adjust `M12 34 L26 48` or `M26 48 L52 16`.
2. **Never insert stars or symbols inside the mark**: No ✦ sparkles, dots, or icons inside the mark boundary.
3. **Never apply drop shadows, outlines, or gradients**: The mark relies on flat geometric clarity.
4. **Never rotate or distort**: The angle of the checkmark is optically balanced and must remain locked.
5. **Never change font family or casing**: "InSync*Hire*" must always be capitalized InSync + italicized Hire.
