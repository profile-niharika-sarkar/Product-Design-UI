# Motion

The concept is **"Intelligent Retail. In Motion."** Motion exists to show change: something arrived, moved, or was saved. It never decorates and never stands between a person and an action.

## Rules

1. **Motion follows the data.** Animations play when the backend confirms something: a stock change, a PO step, a created draft. Nothing is shown as done before it is done.
2. **Never delay essential actions.** Page transitions are entrance-only (no exit animation to wait for). Buttons respond on press. Staggers finish within about 400ms.
3. **No bounce, particles or heavy glass.** Easing is critically damped, springs are tuned not to overshoot, and blur is limited to sticky headers.
4. **Reduced motion is a first-class mode.** It follows the OS setting.
5. **Loading is honest.** The boot screen lists real steps that tick when real promises settle. There is no simulated progress bar.

## Tokens (`src/motion/tokens.ts`)

| Token | Value | Used for |
|---|---|---|
| `duration.button` | 150ms | Press and hover feedback (CSS transitions) |
| `duration.card` | 200ms | Card hover, chip states, inline confirmations |
| `duration.dropdown` | 180ms | Menus, tooltips, mobile menu |
| `duration.modal` | 240ms | Modals, drawers, confirm dialogs |
| `duration.page` | 300ms | Route entrance, sidebar collapse |
| `duration.dashboard` | 500ms | Dashboard entrance, scroll reveals |
| `duration.chart` / `chartMs` | 800ms | Recharts reveal |
| `duration.data` / `dataMs` | 550ms | Value changes, re-sorting, number counters |
| `ease.out` | cubic-bezier(0.22, 1, 0.36, 1) | Entrances |
| `ease.inOut` | cubic-bezier(0.65, 0, 0.35, 1) | State changes |
| `ease.in` | cubic-bezier(0.4, 0, 1, 1) | Exits |
| `t.layout` | spring 520 / 44, no overshoot | Sliding indicators (nav, segmented controls) |

All values sit inside the ranges in the brief: button 120–180, card 180–220, dropdown 150–200, modal 200–280, page 250–350, dashboard 400–650, chart 600–900 and data 400–700 ms. CSS uses the same curves through `--ease-out` and `--ease-in-out`.

## Primitives (`src/motion/primitives.tsx`)

| Primitive | Behaviour |
|---|---|
| `PageTransition` | Fade and 8px rise on route entrance, keyed by pathname. No exit. |
| `Stagger` / `StaggerItem` | Staggered entrance for KPI grids, report cards and lists. |
| `Reveal` | Fades in once when scrolled into view. Used sparingly, on the landing page only. |
| `AnimatedNumber` | Counts from the old value to the new one over `dataMs`, writing text directly to the DOM to avoid React re-renders. Exposes the final value as `aria-label`, so screen readers never hear intermediate numbers. |
| `Flash` | A brief soft-green highlight when a value changes after the first render, such as on-hand stock after an adjustment. |

## Where things move

| Moment | Motion |
|---|---|
| First load | Logo path draws in; boot steps check off as work completes. |
| Dashboard | KPI cards stagger in (50ms steps); charts reveal over 800ms; numbers count up; switching range re-animates the values. |
| KPI cards | Hover lift; expand/collapse details; the change chip and sparkline turn red when the change is unfavourable. |
| Stock adjustment | After the save: the on-hand number counts to its new value and flashes, the status badge crossfades, metrics recompute, a toast confirms, and the movement slides into the history. |
| Procurement | The stepper advances and the history appends only after the transition is saved. The progress bar in the table animates its width. |
| Forecasting | Staged reveal: history line, then the interval band, then the dashed forecast, then the recommendation card (after 1.3s, or immediately with reduced motion). The page states that forecasts are recalculated from stored history, not streamed live. |
| Sales ranking | Rows re-order with a shared layout animation when the range or filters change. |
| Assistant | Three-dot typing indicator while the answer is computed or fetched; insight cards stagger in; the "Created PO-…" line appears only after the drafts exist. |
| Navigation | Sidebar collapse (72 ↔ 248px); the active indicator slides between items; the mobile drawer slides from the left; breadcrumbs crossfade. |
| Notifications | Unread badge pops in; reading an item fades its unread dot. |
| Overlays | Modals rise 8px and scale from 97% while fading in; drawers slide in from the right. |

## Reduced motion

`MotionProvider` wraps the app in Framer Motion's `MotionConfig`:

- With `reducedMotion="always"`, transforms are dropped and only opacity fades remain.
- Recharts animations are switched off through `useAnimationsEnabled()`.
- `AnimatedNumber` jumps straight to the final value.
- The forecast recommendation appears without its delay.
- CSS transitions and the skeleton shimmer are disabled by `@media (prefers-reduced-motion)` and by `[data-motion='reduced']` on `<html>`.

Motion follows the device's reduced-motion setting. There is no separate in-app control; an older stored override (`retailmind.motion`) is cleared on load.

## Performance notes

- Most animations use `transform` and `opacity`. Two deliberate exceptions animate layout: the sidebar width, and the height of expanding panels (KPI details, supplier rows). Both are short (≤300ms), happen on explicit clicks, and avoid the visual jumps a transform-based approach causes with text reflow.
- Charts animate once per data change. Hover never triggers re-layout.
- The landing page runs its own small SVG animations and doesn't load Recharts.
