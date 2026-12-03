# NestGen event hero (v4): "Writing the playbooks for drone autonomy, together"

`hero_nestgen_1920x1080.png`, 16:9. A light editorial hero in NestGen's own paper and ink, with the logo's three accents used sparingly.

## How it defines the service
| Element | What it says | Source on nestgen.org |
|---|---|---|
| Eyebrow | The community for drone autonomy and physical AI | Site title |
| Headline | "Writing the playbooks for drone autonomy, *together*" | The site's own hero |
| Lede | NestGen brings together the pioneers… so no one has to figure it all out alone | Hero paragraph |
| **01 The Summit** (feature card, orange) | A global gathering to explore real deployments, emerging ideas and what comes next | "Summits" block |
| **02 Forums & retreats** (violet) | Meet fellow pioneers in person and work through ideas together | "Forums, Retreats & Socials" block |
| **03 The community** (blue) | An invite-only, high-signal circle of peers | "The community" block |
| **04 196 sessions** (ink) | Real-world lessons from the field | "196 sessions in the library" |
| CTAs | Get the next invitation · Watch the library | Newsletter CTA, video library |
| Strip | Since 2022 / 12 events / online and in person · Jaipur, Detroit, Houston, Las Vegas, Sint-Truiden | "Through the years" timeline |

## Style
- Paper `#FAFAFA` and ink `#141414`, the site's neutrals.
- Instrument Serif (an OFL stand-in for the site's Reckless) for display type, with one italic word in violet.
- Geist for body text and Geist Mono for labels.
- Rounded cards and pill buttons, as on nestgen.org.
- Each offering owns one accent from the logo, shown as a thin bar.
- No next-event date, because the site says "coming soon".

## Review history
| Version | Kept as | Why it was replaced |
|---|---|---|
| v1 | `02_Explorations/03_Event_Hero_Iterations/event_hero_v1_flock_discarded.png` | A drone flock; too busy |
| v2 | `02_Explorations/03_Event_Hero_Iterations/event_hero_v2_bigdrone_discarded.png` | One giant drone; too big and too loud |
| v3 | `02_Explorations/03_Event_Hero_Iterations/event_hero_v3_fineline_drone_discarded.png` | Fine-line drone; didn't define the service |
| v4 | (this) | Classy, editorial, service-led |

## Build
Run from this folder:

```bash
NODE_PATH=$(npm root -g) node ../../../FlytBase_Submission/_source/export.js source/hero_nestgen.html hero_nestgen_1920x1080.png
```

## v5: light and dark mode (`modes/`)
One token set drives both themes: `source/hero_nestgen.html?theme=dark`. A sun/moon toggle sits in the nav.
- **Dark:** near-black paper `#0B0B0C`, raised cards `#141416`, text `#F5F5F5`. The feature card flips to paper. Violet is lifted to `#BE5BF7` for contrast on black, with a faint violet-blue glow behind the cards.
- **Mobile (390):** `source/hero_nestgen_mobile.html`, the same copy and tokens, stacked, with compact offering cards.

| File | What it shows |
|---|---|
| `modes/hero_modes_side_by_side_1920x1080.png` | Light and dark halves: browser + phone in each, with the theme tokens |
| `modes/hero_modes_toggle_split_1920x1080.png` | One browser window, diagonal wipe from light to dark, toggle on the seam |
| `modes/hero_nestgen_{light,dark}_desktop.png` | Full hero, 3840x2160 |
| `modes/hero_nestgen_{light,dark}_mobile.png` | Mobile hero, 1170x2532 |

Boards are exported at 2x (3840x2160). Rebuild everything with `NODE_PATH=$(npm root -g) node source/export_modes.js`.
