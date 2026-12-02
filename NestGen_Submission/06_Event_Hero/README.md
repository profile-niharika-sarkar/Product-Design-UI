# NestGen event hero: "Nobody flies alone"

`hero_nestgen_1920x1080.png`, 16:9.

## What it says
One giant drone, seen from above, with the NestGen mark as its body. Its four rotors are thick rings in the mark's three face colours (orange, violet, blue) plus white. It's minimalist (one shape, flat colour, no texture) and loud (it fills half the frame at 780 px, tilted -14 degrees for motion). NestGen is the drone community; the drone carries the nest.

Revised at owner review: the first version, a 300-drone flock spiralling into the mark, read as busy and was replaced. It is kept as `02_Explorations/event_hero_v1_flock_discarded.png`.

## The creative world
- **The big drone** is the recurring device. It scales from stage backdrops and lanyards to app icons. The four rotor colours can each own a track or a day.
- **The headline** is "Nobody flies *alone*", with the italic word in the mark's orange-violet-blue gradient. It comes from the site's promise "so no one has to figure it all out alone", and matches the "Nobody flies alone" sticker in `05_Stickers/`.
- **The tone** is warm and peer-to-peer: Instrument Serif display type (an OFL stand-in for the site's Reckless), Geist and Geist Mono, and pill buttons as on nestgen.org.

## Copy and facts (all from nestgen.org)
| On the hero | Source |
|---|---|
| "The community for drone autonomy and physical AI" | Site title |
| "Summits, retreats and honest conversations…" | Hero paragraph |
| Get the next invitation · Watch the library | Newsletter CTA, video library |
| Since 2022 · 12 events · 196 sessions | Manifesto "Since 2022"; "12 events, 2022 to 2026"; "196 sessions in the library" |

No next-event date is shown, because the site lists the next events as "coming soon".

## Build
`source/hero_nestgen.html` (the drone is inline SVG). Run from this folder:

```bash
NODE_PATH=$(npm root -g) node ../../FlytBase_Submission/01_Final_Visuals/source/export.js source/hero_nestgen.html hero_nestgen_1920x1080.png
```
