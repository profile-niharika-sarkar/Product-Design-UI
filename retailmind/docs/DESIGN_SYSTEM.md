# Design system

All tokens live in `src/index.css` as a Tailwind v4 `@theme` block, so every value is available both as a utility (`bg-brand`, `text-muted`) and as a CSS variable (`var(--color-brand)`).

## Colour: "Dark Intelligence"

| Token | Hex | Role |
|---|---|---|
| `ink` | #111827 | Midnight: text, sidebar, landing hero, dark surfaces |
| `ink-800` | #1F2937 | Raised panels on midnight, dark-button hover |
| `brand` | #123D3A | Deep teal: primary actions, active nav, the main data series |
| `accent` | #C5F36A | Electric lime: highlights, focus rings on dark, CTAs on dark, forecast bands |
| `accent-600` | #B4E255 | Lime hover |
| `lime-soft` | #EEF9D9 | Lime wash for selection and soft highlights on light surfaces |
| `soft` | #E6EFEE | Teal wash: selected rows, icon tiles, brand badges |
| `canvas` | #F8FAFC | Off-white app background |
| `surface` | #FFFFFF | Cards, drawers, modals |
| `muted` | #64748B | Slate: secondary text, axis labels |
| `line` / `line-strong` | #E2E8F0 / #CBD5E1 | Borders, grid lines |
| `warning` / `error` / `info` | #B7791F / #C24141 / #3478C7 | Status only, each with `-soft` and `-ink` (text) variants |
| `viz-healthy` | #2A9D8F | "Healthy" stock in charts |

**The lime rule.** Lime on white is 1.28:1, so lime is never text or a thin line on a light surface. It is used as a fill with midnight text on it (13.9:1), as text or strokes on midnight or teal (13.9:1 and 9.4:1), or as a translucent chart band. Contrast of the other pairs: white on teal 12.0:1, teal on off-white 11.4:1, slate on off-white 4.55:1.

Chart colours come from `src/theme/colors.ts` (`viz.series` teal, `viz.history` slate, `viz.band` lime, `viz.previous` #94A3B8), so no component hard-codes a hex value. The stock status set (#2A9D8F, #B7791F, #3478C7, #C24141) passes the palette validator, with a worst colour-blind ΔE of 13.4 (deuteranopia).

Status colours always come with an icon and a text label (`StockBadge`, `PoStatusBadge`, notification severity), so meaning never depends on colour alone.

## Typography

| Family | Weights | Use |
|---|---|---|
| Manrope | 700, 600 | Headings and display (`font-display`) |
| Inter | 400, 500, 600 | Body and interface (`font-sans`) |
| IBM Plex Mono | 400, 500 | Numbers, SKUs and references (`.num`, tabular figures), e.g. `₹12,84,500.00`, `SKU-RTM-2048` |

The scale is a set of component classes in `index.css`, so sizes don't fight Tailwind colour utilities:

| Class | Element | Size | Weight |
|---|---|---|---|
| `type-hero` | Hero heading | 48–60px (fluid) | 700 |
| `type-page` | Dashboard and page headings | 28–32px | 700 |
| `type-section` | Section headings, dialogs | 20–22px | 600 |
| `type-card` | Card headings | 15–17px | 600 |
| `type-body` / `type-body-lg` | Body | 14 / 15px | 400 |
| `type-label` | Labels | 13px | 500 |
| `type-meta` | Metadata | 12px | 500 |

Only Plex Mono 400 and 500 are loaded, so numbers use `font-medium` at most. Fonts are self-hosted through Fontsource, so there are no third-party font requests. The loading screen waits for `document.fonts.ready`, which prevents a flash of fallback type on the first view.

## Shape and depth

- Radii are `sm` 6, `md` 10 (controls), `lg` 14 (cards) and `xl` 20 (hero preview).
- Shadows are kept low: `card` (hairline), `raised` (hover, popovers) and `overlay` (modals, drawers).
- Glass effects are limited to a light 4px backdrop blur on sticky headers. Overlays use a flat tinted scrim.

## Components (`src/components/ui`)

| Component | Notes |
|---|---|
| `Button` | Variants: `primary`, `dark`, `accent` (lime, for dark surfaces), `ghost-dark`, `secondary`, `ghost`, `subtle`, `danger`, `link`. Sizes: `sm`, `md`, `lg`, `icon`, `icon-sm`. `loading` swaps in a spinner and keeps the width; `success` briefly shows a check. `asChild` renders a link. |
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
