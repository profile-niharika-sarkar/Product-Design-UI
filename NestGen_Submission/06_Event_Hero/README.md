# NestGen event hero: "Nobody flies alone"

`hero_nestgen_1920x1080.png`, 16:9.

## What it says
NestGen is where the pioneers of drone autonomy and physical AI come together. Around 300 drones, in the three face colours of the NestGen mark (orange, violet, blue), fly in on three spiral arms and converge on the mark at the centre. The mark is the nest; the community is the flock.

## The creative world
- **The flock** is the recurring device. The same drone glyph and three-colour arms can scale to event badges, stage screens, social posts and the "Nobody flies alone" sticker in `05_Stickers/`.
- **The headline** is "Nobody flies *alone*", with the italic word in the mark's orange-violet-blue gradient. It comes from the site's promise "so no one has to figure it all out alone".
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
`source/hero_nestgen.html` (the flock is drawn on a seeded canvas, so every render is identical). Run from this folder:

```bash
NODE_PATH=$(npm root -g) node ../../FlytBase_Submission/01_Final_Visuals/source/export.js source/hero_nestgen.html hero_nestgen_1920x1080.png
```
