# Design system

All tokens live in `src/index.css` as a Tailwind v4 `@theme` block, so every value is available both as a utility (`bg-brand`, `text-muted`) and as a CSS variable (`var(--color-brand)`).

## Colour

| Token | Hex | Role |
|---|---|---|
| `ink` | #14231F | Primary dark: text, sidebar, dark buttons |
| `brand` | #176B52 | Primary green: primary actions, active states, the main data series |
| `accent` | #52B788 | Accent green: highlights on dark surfaces, the logo stroke |
| `soft` | #E9F3ED | Soft green: selected rows, icon tiles, brand badges |
| `canvas` | #F7F8F6 | App background |
| `surface` | #FFFFFF | Cards, drawers, modals |
| `muted` | #66736C | Secondary text, axis labels |
| `line` | #E5EAE6 | Borders, grid lines |
| `warning` | #B7791F | Low stock, late deliveries |
| `error` | #C24141 | Out of stock, overdue, destructive actions |
| `info` | #3478C7 | Overstock, informational notices |

Status colours always come with an icon and a text label (`StockBadge`, `PoStatusBadge`, notification severity), so meaning never depends on colour alone.

## Typography

| Use | Family | Notes |
|---|---|---|
| Headings, display | Manrope (variable) | `font-display`, tight tracking |
| Body, UI | Inter (variable) | `font-sans`, `cv11` and `ss01` features |
| Numbers | IBM Plex Mono 400/500 | `.num` class, tabular figures so columns and animated counters don't jitter |

Fonts are self-hosted through Fontsource, so there are no third-party font requests. The loading screen waits for `document.fonts.ready`, which prevents a flash of fallback type on the first view.

## Shape and depth

- Radii are `sm` 6, `md` 10 (controls), `lg` 14 (cards) and `xl` 20 (hero preview).
- Shadows are kept low: `card` (hairline), `raised` (hover, popovers) and `overlay` (modals, drawers).
- Glass effects are limited to a light 4px backdrop blur on sticky headers. Overlays use a flat tinted scrim.

## Components (`src/components/ui`)

| Component | Notes |
|---|---|
| `Button` | Variants: `primary`, `dark`, `secondary`, `ghost`, `subtle`, `danger`, `link`. Sizes: `sm`, `md`, `lg`, `icon`, `icon-sm`. `loading` swaps in a spinner and keeps the width; `success` briefly shows a check. `asChild` renders a link. |
| `Card`, `CardHeader`, `CardBody` | `interactive` adds hover lift. `min-w-0` lets cards shrink inside grids, so charts never force page overflow. |
| `Badge` | Tones: `neutral`, `brand`, `success`, `warning`, `error`, `info`, `dark` |
| `Input`, `Textarea`, `Select`, `Field` | `Field` wires the label, hint, error and `aria-describedby`/`aria-invalid`, and animates the error in. |
| `Modal`, `Drawer`, `ConfirmDialog` | Radix Dialog with focus trap and Escape handling, animated with `AnimatePresence`. |
| `Toast` (`useToast`) | `success`, `error`, `info`. Announced through an `aria-live` region. |
| `Tooltip`, `Dropdown` | Radix primitives with token styling. |
| `Segmented` | Radio group with a sliding indicator and arrow-key navigation. |
| `Skeleton`, `EmptyState`, `ErrorState`, `PermissionNote` | Loading, empty, error (with retry) and role-limited states. |

App-level components:
- **Layout:** `Sidebar` (collapsible, animated active indicator), `AppShell` (header, breadcrumbs, notification centre, user menu, mobile drawer) and `PageHeader`.
- **Charts:** `RevenueChart`, `CategoryBars`, `StockDonut`, `ForecastChart`, `Sparkline` and `MiniChart`, all wrapped in `ChartFrame`.
- **Features:** `KpiCard`, `StockBadge`, `PoWorkflow` and the forms.

## Charts

Each chart follows the same rules:

- **One y-axis.** Revenue and profit are a toggle, not a dual axis.
- **Previous period** is a muted dashed line (`viz-previous` #A3AEA8) behind the current period.
- **History versus forecast** is shown by line style (solid vs dashed), a shaded 80% band and a labelled "Today" reference line.
- **Accessibility:** every chart has a text summary for screen readers and a "Show table" toggle with the underlying values.
- **Recessive axes and grid:** muted ink, no chart borders, 2px lines.
- **Hover:** a crosshair tooltip on line charts and per-mark tooltips on bars and the donut. The donut legend doubles as a filter.

### Stock status palette (validated)

The inventory donut and status chips use four fixed colours. The order never changes, so a filter never repaints a status:

| Status | Hex |
|---|---|
| Healthy | #2E9E6E |
| Low stock | #B7791F |
| Overstock | #3478C7 |
| Out of stock | #C24141 |

Result of the palette validator (light mode, white surface):

```
[PASS] Lightness band        all 4 inside L 0.43–0.78
[PASS] Chroma floor          all 4 >= 0.1
[PASS] CVD separation        worst adjacent #B7791F↔#2E9E6E ΔE 8.9 (deutan) · tritan 22.5
[PASS] Normal-vision floor   worst adjacent #B7791F↔#2E9E6E ΔE 17.6
[PASS] Contrast vs surface   all 4 >= 3:1
```

The healthy green is a step brighter than `brand`. The brand green next to the warning amber falls below the colour-vision-deficiency separation target. Each status also carries an icon and label, and donut segments are separated by a 2px surface gap.

## Content and tone

- Plain, specific labels: "Create draft purchase order", not "Submit".
- Errors say what happened and what to do next ("Only 12 units are on hand, so you can remove at most 12.").
- Confirmations describe the effect ("Drafts are not sent to suppliers. You can review and edit them in Procurement before submitting.").
- The landing page illustration contains no figures, so it is never mistaken for results. Demo data is labelled as fictional.
