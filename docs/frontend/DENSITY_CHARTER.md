# InSyncHire Frontend Density Charter & Layout Rules

> **Status**: Authoritative Architectural Standard (Task F1.2)  
> **Applies To**: All UI Primitives, Shared Components, and Feature Screens (F1 through F12)  
> **Enforcement**: Automated Playwright Audit Gates across 5 viewports (375px, 768px, 1024px, 1440px, 2560px)

---

## 1. Core Principles

The InSyncHire interface follows an **Executive Terminal and Editorial Digest** aesthetic. Interfaces must feel dense, intentional, and high-information-density without sacrificing readability or accessibility. Meaningless blank space, oversized decorative margins, and under-utilized viewports undermine user trust in mission-critical recruitment and evaluation workflows.

---

## 2. The Six Density Rules

### Rule 1: No Meaningless Empty Space
- **Content-Driven Sizing**: Cards and containers must size to their intrinsic content (`height: auto`).
- **No Arbitrary Min-Heights**: Do not specify hardcoded large `min-height` values (e.g., `min-h-[400px]`) on content containers.
- **Skeletons Match Reality**: Skeleton loading states must mirror the exact dimensions, row heights, and bounding boxes of the loaded content to prevent layout shifts.
- **Vertical Fill Ratio**: Card vertical fill ratio (content bounding box height / card outer height) must be $\ge 0.60$ under standard states.
- **Horizontal Fill Ratio**: Content bounding box width / card inner width must be $\ge 0.60$ for components designed to span container width (e.g., round progress trackers, data tables, multi-step steppers, charts). Trackers must utilize `flex: 1` (min-width `7.5rem`) so steps span the full card width and connectors fill inter-node gaps.
- **Sibling Card Gap Minimum**: Adjacent sibling cards and widgets must maintain $\ge 8\text{px}$ gap (derived from the 4px token scale: `gap-2` (8px), `gap-3` (12px), `gap-4` (16px), or `gap-6` (24px)). Sibling cards with gaps $< 8\text{px}$ are flagged as layout density errors.

### Rule 2: Spacing Strictly on the 4px Grid
All paddings, margins, gaps, and component sizes derive exclusively from the 4px mathematical scale:
- `4px` (0.25rem), `8px` (0.5rem), `12px` (0.75rem), `16px` (1rem), `20px` (1.25rem), `24px` (1.5rem), `32px` (2rem), `48px` (3rem), `64px` (4rem).
- **Section Padding Tokens**:
  - Marketing sections: `clamp(32px, 5vw, 72px)` vertical padding.
  - Application views: `16px` to `24px` padding.
  - Card padding: `12px` (compact), `16px` (comfortable), `20px` (spacious).
- **Header Dimensions**:
  - Mobile: `56px` height.
  - Desktop: `64px` height.

### Rule 3: Responsive Auto-Fit Grids & Bento Layouts
- **Auto-Fit Grids**: Container grids utilize `repeat(auto-fit, minmax(min(100%, 18rem), 1fr))` to naturally utilize available horizontal width.
- **Mobile Stat Tiles**: Key performance stat tiles render 2-up on mobile (`grid-cols-2`), never stacking into single tall narrow towers.
- **Small Trackers 2-Up**: Compact pipelines (1 to 3 rounds) render 2-up at $\ge 1024\text{px}$ (`grid-cols-1 lg:grid-cols-2 gap-6`) to prevent horizontal sparse stretching.
- **Bento Dense Packing**: Dashboard cards utilize CSS Grid with `grid-auto-flow: dense` to prevent gaps when cards have mixed spans.
- **No Floating Narrow Columns**: No single narrow column is permitted to float awkwardly in a wide viewport.

### Rule 4: Fluid App Width & Multi-Pane Ultrawide Utilization
- **Fluid Maximum Width**: Application view containers extend fluidly up to `1680px`.
- **Ultrawide / $\ge 1536\text{px}$ Multi-Pane Rule**:
  - At $\ge 1536\text{px}$, layouts must switch to multi-pane arrangements (e.g., list + detail split view, main canvas + contextual side rail) rather than expanding dead outer margins.
  - At $2560\text{px}$ ultrawide displays, active inner content width (bounding box width of content items / grid cards, not just outer wrapper shell) must utilize $\ge 70\%$ of the viewport width ($1792\text{px}$) or render an active multi-pane layout.
- **Marketing Readability**: Marketing editorial long-form text is constrained to `60ch` to `72ch` with maximum container width of `1200px`.

### Rule 5: Compact Empty & Error States
- **Panel Empty States**: Empty states inside panels, drawers, and card widgets must remain compact ($\le 240\text{px}$ total height).
- **Single Actionable Remedy**: Empty states must always present exactly one clear next action button (e.g., "Create Job", "Invite Member", "Retry Request").
- **No Giant Dead Graphics**: Avoid decorative illustrations that consume more than 48px vertical space in operational panels.

### Rule 6: Mobile Ergonomics & Bottom Sheets
- **Mobile Edge Padding**: Standard mobile viewport padding is strictly `16px` (`px-4`), avoiding decorative outer gutters.
- **No Sideways Grids**: Data tables on screens $< 640\text{px}$ switch to stacked card feeds rather than requiring sideways scrolling, except where columnar alignment is explicitly required.
- **Bottom Sheets**: Secondary inspectors, evidence details, and complex filters render as sliding bottom sheets rather than cramped dialogs on mobile.

---

## 3. Automated Playwright Compliance Gates

The automated CI and Playwright test suite (`e2e/styleguide.spec.ts`) verifies compliance across all viewports (`375px`, `768px`, `1024px`, `1440px`, `2560px`):

1. **Card Fill Ratio Test**: Scans all card components (`app-card`, `.rounded-xl`, `.border`) and asserts content bbox height / container height $\ge 0.60$.
2. **Horizontal Fill Ratio Test**: Scans stretch components (`app-round-progress`, `app-data-table`, `app-stepper`, `app-chart`) and asserts content bbox width / card inner width $\ge 0.60$.
3. **Sibling Card Gap Audit**: Asserts all adjacent sibling cards maintain $\ge 8\text{px}$ gap (`gap < 8px` flagged).
4. **Vertical Gap Audit**: Scans adjacent sibling section blocks and flags any gap $> 96\text{px}$ outside of marketing heroes.
5. **Ultrawide Content-Width Audit**: At $2560\text{px}$, asserts inner content width (measured from outermost card edges) occupies $\ge 70\%$ of viewport width ($1792\text{px}$).
6. **Zero Horizontal Page Scroll**: Asserts `document.documentElement.scrollWidth <= document.documentElement.clientWidth` across all themes and viewports.
