# Green route: "Count to 90" (FlytBase Eucalyptus palette)

An alternate Track A campaign, fully redesigned in FlytBase's **Eucalyptus / Success** scale. English only.

## Idea
**The product, timed.** Inside a ring of 90 ticks (one per second) sits what FlytBase actually runs: a **drone dock** (drone-in-a-box) with its lids open, a landing pad and an antenna mast, and the **drone lifting off** from it. Tick 0 is the alarm, in status red. The ring closes at 90, when the drone is airborne.

Revised after owner review ("doesn't give clarity to drone business"). The first version showed only a "90" numeral, which said nothing about drones. It is kept as `02_Explorations/eucalyptus_v2_count90_dial_only_discarded.png`. Now:
- The visual shows the hardware: dock, helipad "H", side-opening lids, mast and drone.
- The copy names the service: "Autonomous drone security", and "Docked drones that launch themselves when your site alarm trips".
- The hero explains the workflow in three steps: sensor alarm trips → drone lifts off from its dock → live video in your control room.

| Asset | File | Copy |
|---|---|---|
| Hero 16:9 | `hero_count90_1920x1080.png` | Eyebrow "Autonomous drone security" · "From alarm to drone flight in 90 *seconds*" · one line explaining the docks · the 3-step strip · Book a demo |
| LinkedIn 16:9 | `linkedin_count90_1920x1080.png` | "Alarm at 0. Airborne by *90*" · "Docked drones that launch themselves when your site alarm trips" (48px) |
| Merch mockup | `tote_count90_mockup_1920x1080.png` | Tote: dock and drone in the dial · "Alarm at 0. Airborne by 90" · "Autonomous drone security" · logo |
| Print files | `merch/tote_print.svg` (4 inks), `merch/tote_print_1color.svg`, `merch/dial_product.svg` | Text outlined. 12 x 14 in |

The dock is a generic illustration, not a specific vendor's hardware. The copy says "docked drones", not "FlytBase docks", because FlytBase is the autonomy software running on partner docks (DJI Dock 2/3/4 per the site).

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
