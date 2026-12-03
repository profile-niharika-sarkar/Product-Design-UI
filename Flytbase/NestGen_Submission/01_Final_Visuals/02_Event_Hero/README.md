# NestGen event hero (v6): photo-led landing, light and dark, desktop, tablet and mobile

`hero_nestgen_1920x1080.png` (light) and `hero_nestgen_dark_1920x1080.png` (dark), 16:9.
Device mockups are in `landing/`.

## The idea
nestgen.org sells NestGen with **people in rooms**: event photography, pixel mosaics in the mark's colours, a thermal-camera treatment of its photos, and "Together." set in a blue highlight block. v6 is built from that same visual language rather than text and cards:

- **Hero visual:** a real NestGen Social room. A pixel mosaic sweeps across it and reveals the site's own aligned thermal frame, with an RGB / Thermal switch. The community is shown the way its members' drones see the world.
- **Headline:** the site's own "Writing the playbooks for drone autonomy. **Together.**", with "Together." in the site's blue block.
- **Photo strip:** what NestGen actually is. Summits, Forums, Retreats, Socials and Xpress, each a real photo with a tag in one accent colour. Two solid tiles carry the numbers: **196** sessions in the library (violet) and **12** events since 2022 (blue).
- **Announcement bar:** the site's pixel-gradient strip, "The next NestGen is coming soon. Get notified". No date is invented.

## Themes
| Token | Light | Dark |
|---|---|---|
| Background | `#FAFAFA` | `#0A0A0B` |
| Text | `#141414` | `#F5F5F5` |
| Highlight block | `#1E45EC` | `#2F55FF` |
| Accents | orange `#F3950D`, violet `#A21CF0`, blue `#1E45EC` | same |

The photos, thermal mosaic and tiles stay the same in both themes, so the dark version reads as the same page at night.

## Files (`landing/`)
| File | What it is |
|---|---|
| `landing_board_light_1920x1080.png` | Light mode: browser, tablet and phone |
| `landing_board_dark_1920x1080.png` | Dark mode: browser, tablet and phone |
| `landing_board_pair_1920x1080.png` | Light and dark side by side, desktop and mobile |
| `landing_{desktop,tablet,mobile}_{light,dark}.png` | Each screen on its own (desktop 3840x2160, tablet 1668x2388, mobile 1170x2532) |

## Photography
All photos are NestGen's own, taken from nestgen.org (`_source/assets/photos/`). The RGB and thermal frames are the site's aligned pair. Confirm usage with the NestGen team before any public use.

## Review history
| Version | Kept as | Why it was replaced |
|---|---|---|
| v1 | `02_Explorations/03_Event_Hero_Iterations/event_hero_v1_flock_discarded.png` | A drone flock; too busy |
| v2 | `…/event_hero_v2_bigdrone_discarded.png` | One giant drone; too big and too loud |
| v3 | `…/event_hero_v3_fineline_drone_discarded.png` | Fine-line drone; didn't define the service |
| v4/v5 | `…/event_hero_v5_text_cards_discarded.png`, `…/event_hero_v5_modes/` | Editorial text and cards, with light and dark. Owner review: "not just texts", so v6 moved to the site's own photo-led language |
| v6 | (this) | Photo-led, thermal mosaic, light and dark, three devices |

## Build
Run from this folder:

```bash
NODE_PATH=$(npm root -g) node source/export_landing.js
```

`source/landing_nestgen.html?device=desktop|tablet|mobile&theme=light|dark` renders any single screen. `source/landing_board.html?board=light|dark|pair` renders the boards.
