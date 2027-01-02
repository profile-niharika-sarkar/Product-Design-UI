# Design system

The live reference is the `/design-system` page: real components, with token values and contrast read from the stylesheet. This file covers the rules the page can't show.

## Where things are

| Part | Location |
| --- | --- |
| Tokens: colour, type, spacing, radius, shadow, motion, breakpoints | `src/styles/tokens.css` |
| Base styles, page grid, touch targets | `src/styles/index.css` |
| General components | `src/components/ui` |
| Terminal and code block | `src/components/terminal` |
| KodeKloud's logo | `src/components/layout/kodekloudLogo.ts` |
| Sidebar, top bar, mobile navigation, page header | `src/components/layout` |

## Rules

1. **Values come from tokens.** Tailwind's default colours, text sizes, radii, shadows and breakpoints are switched off, so `bg-gray-800` or `text-lg` has no effect. If something is missing, add a token rather than a one-off value.
2. **Fill, text and ink are different colours.** `accent` fills a shape, `accent-text` colours words, and `accent-ink` is for words on top of the fill. `npm test` fails if any pair drops below WCAG AA.
3. **`line` decorates, `control` is usable.** Anything that can be clicked or typed in has a `control` edge or a filled background.
4. **Monospace means it exists in the environment.** Commands, files, resources and states use it. Numbers, labels and headings don't.
5. **One primary button per view.** Use `ButtonLink` when the result is a new page, and `Button` when something happens here.
6. **Colour never works alone.** Every state also has an icon or a word. Use `StatusBadge` rather than colouring text by hand.
7. **Spacing goes in steps of 8px** between elements. 4px and 12px are for the inside of controls.
8. **Cards don't go inside cards.** Use a `Disclosure`, a divider or a heading.
9. **Charts come in a `ChartFigure`**, which adds a written takeaway, a legend and a table of the same data. Series use the `chart-*` tokens, in order, and a series keeps its colour everywhere.

10. **Each bright colour has one job.** Cyan is the learner's action, violet (`ai`) is the assistant, mint is proven, and amber is a gap or a fault.
11. **The logo never appears without the word "Concept".** Use `Brand`, which includes it. The logo and the sky-to-cyan gradient are KodeKloud's; this isn't.
12. **Poppins is for titles only.** It comes from KodeKloud's site, and one weight is loaded.

13. **Every page has its picture.** Pass `art` to `PageHeader` or `Card`, or use `SceneThumb` in a list. Pictures come from `src/art/scenes.ts` and are always decoration: the words beside them say the same.
14. **Draw new pictures with the kit in `src/art/iso.ts`.** The learner is a playing piece, the assistant a robot, a pod a hexagon. A challenge's picture shows its trouble, never its cause.

## Movement

| Movement | Meaning | Where |
| --- | --- | --- |
| Hovers | Not running yet, or not in place | `hover`, `bob` |
| Shakes | Failing | `jolt`, `shake` |
| Light along a line | Traffic, or a download | `beam`, `packet` |
| Hops | You | `pawn` |
| Arrives | New on the screen. Cards come in order as they scroll into view | `reveal`, `rise` |

Small pictures in lists move only when their row is pointed at, and large ones in cards keep their sky still, because many can share a screen. Use `backwards`, not `both`, so that a picture's resting state is the finished one. That is what reduced motion, the PDF and Figma show.

## Screen sizes

Layouts are built for 375, 768, 1280 and 1440, and hold from 320 up.

| Variant | Applies when | Use it for |
| --- | --- | --- |
| `md` `lg` `xl` `2xl` | 768, 1024, 1280, 1440 and wider | Columns and spacing |
| `short` | Less than 480 tall | Letting go of sticky bars, which would cover the content |
| `cramped` | 20rem wide or less: the narrowest phones, and others with large text | Wrapping what normally sits side by side |
| `stacked` | The playground's tablet layout | The playground only |
| `squeezed` | A keyboard leaves less than 272px | The playground only |

- Breakpoints are in rem, so large text moves to a simpler layout instead of overflowing.
- A grid of text needs `grid-cols-1`. Without it, one long line can push the column wider than the screen.
- Fields are 16px on touch screens. Below that, Safari on iPhone zooms the page when one is tapped.
- Anything fixed to an edge adds `env(safe-area-inset-*)`, to clear notches and the home bar.

## Choosing a component

| Need | Use |
| --- | --- |
| Confirm something just worked | Toast |
| Say something that stays true until it is fixed | `Alert` |
| Ask before losing work | `ConfirmDialog`, naming the action on the button |
| A setting that applies immediately | `Switch` |
| A choice applied later with a button | `Checkbox` |
| 2 to 4 short options | `RadioGroup` |
| More options | `SelectField` |
| Switch between views of the same subject | `Tabs`; add `keepMounted` if a view holds unsaved state |
| Extra detail that most people skip | `Disclosure` |
| An icon-only button | `IconButton`, whose `label` is required |

## Built-in accessibility

- Dialogs trap focus, close with Escape and return focus to where it came from. Destructive ones start on the safe choice.
- Menus and tabs work with arrow keys, Home and End.
- Changing page moves focus to the new content. A skip link comes first on every page.
- On touch screens, controls grow to at least 44px.
- Tab always leaves the terminal. New output is announced, and wide output can be scrolled from the keyboard.
- Movement on the maps carries meaning: light on a line is traffic or a download, a pulse is alive or “you are here”, a shake is a failure. Colour and an icon always say the same.
- The live map shows a cause only once the terminal has. Until then a broken pod is “not ready”.
- Motion stops when the system or the learner asks for less.
