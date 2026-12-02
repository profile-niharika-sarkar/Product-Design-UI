# Green route: "Count to 90" (FlytBase Eucalyptus palette)

An alternate Track A campaign, fully redesigned in FlytBase's **Eucalyptus / Success** scale. English only.

## Idea
The 90 seconds become **90 ticks, one per second**, arranged in a ring around a huge "90".
- Tick 0 is the alarm, in the brand's red status colour.
- The ticks then step through three eucalyptus tones, one per 30 seconds, from deep e400 to bright e50.
- The ring closes at 90: the drone is airborne.

It is a stopwatch, not a map. Green carries its brand meaning of success, and the count brightens toward the good outcome.

| Asset | File | Copy |
|---|---|---|
| Hero 16:9 | `hero_count90_1920x1080.png` | "From alarm to drone flight in 90 *seconds*", with labels 00:00 Alarm and 01:30 Airborne at the top of the ring, and one CTA |
| LinkedIn 16:9 | `linkedin_count90_1920x1080.png` | "Alarm at 0. Airborne by *90*", next to the dial (all text 48px or larger) |
| Merch mockup | `tote_count90_mockup_1920x1080.png` | An e800 canvas tote with the dial and "Alarm at 0. Airborne by 90" |
| Print files | `merch/tote_print.svg` (4 inks), `merch/tote_print_1color.svg`, `merch/dial_ticks.svg` | Text outlined. 12 x 14 in print area |

## Palette (FlytBase Eucalyptus / Success scale only)
| Role | Token | Hex |
|---|---|---|
| Base | e900 | `#0F2219` |
| Tote fabric / halo | e800 | `#1B3A30` |
| Ticks 1-29 | e400 | `#3A7A65` |
| Ticks 30-59, accent, CTA | e200 | `#72A899` |
| Ticks 60-89, headlines | e50 | `#EAF0EE` |
| Secondary text | e100 | `#BACDD0` |
| Tick 0 (alarm) | error | `#F43F5E` |

Type: Lora (display, one italic word), Geist (body), Geist Mono (labels).

## Brand flags
- The kit says green "is no longer a brand accent - it now signals success". This route uses the success scale on purpose, so treat it as an exploration for sign-off.
- The CTA uses e200 instead of Signal Orange, so the route keeps a single accent.

## Rebuild
Run from this folder:

```bash
NODE_PATH=<node_modules with opentype.js>:$(npm root -g) node source/make_dial.js <@fontsource dir> merch
NODE_PATH=$(npm root -g) node ../01_Final_Visuals/source/export.js source/hero.html hero_count90_1920x1080.png
```
