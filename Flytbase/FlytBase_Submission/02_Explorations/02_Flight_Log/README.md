# Final visuals

| File | What it is |
|---|---|
| `hero_1920x1080.png` | Landing page hero, 16:9 (v2, minimal). Headline, one trace from dock to alarm, 00:00 Alarm and 01:30 Airborne, one CTA |
| `linkedin_1920x1080.png` | LinkedIn post, 16:9 (v2, minimal). "The alarm is the launch button", the same trace and two timestamps |
| `linkedin_mobile_600.png` | The same post at 600 px wide, as a legibility check |
| `merch_coaster_mockup_1920x1080.png` | Coaster mockup (v2, minimal): front (ring, one line, trace) and back (logo) |
| `merch/coaster_front_3color.svg` | Print-ready coaster front. Text outlined, charcoal base disc, 3 colours |
| `merch/coaster_front_transparent.svg` | The same artwork on a transparent background |
| `merch/coaster_front_1color.svg` | One-colour version (charcoal ink), transparent background |
| `merch/coaster_back_logo.svg` | Coaster back with the official logo, unmodified |
| `source/` | Editable HTML/SVG sources, brand CSS, fonts (OFL), the official logo kit SVGs and the export scripts |

## Hero (Agent 4)

### Step 1: background prompts for an image tool
Use any one to replace the vector-only background. Generate the image, then save it as `source/assets/hero-bg.jpg`. The trace and the UI stay on top as code.

- **A. Aerial night yard:** Top-down aerial photograph of a large industrial logistics yard at night, container rows, a perimeter fence, sodium floodlights making pools of light, wet asphalt, restrained desaturated colour, map-like clarity, shot from 120 m straight down. No text, no logos, no people, 16:9, the left third falls off into deep charcoal shadow for a headline.
- **B. Dock on the roof:** A single drone docking station on a flat warehouse roof at blue hour, lid open, the quadcopter lifting straight up a metre above it, a fence line and floodlights far behind, calm and precise, shallow depth of field. No text, no logos, 16:9, empty dark space on the left third.
- **C. Thermal fence line:** Overhead thermal drone image at night of a chain-link perimeter fence beside a storage yard, one warm human figure near the fence, white-hot palette toned toward orange, realistic sensor grain. No text, no overlays, no logos, 16:9, empty cool area on the left third.

Recommended: **A**, because it matches the motif's top-down view. With A, keep the plan's fill subtle or switch it off so the photo shows through.

### Step 2: layout
`source/hero.html`, 1920x1080, self-contained apart from `../../_source/assets/`:
- To swap the background, set `--hero-image: url("assets/hero-bg.jpg")` at the top of the file.
- Logo slot: `.logo-slot` holds the official `flytbase-white.svg` from the brand logo kit. To place it by hand instead, empty the `<img>`.

### Step 3: export
Playwright is preinstalled. Run from `01_Final_Visuals/`:

```bash
NODE_PATH=$(npm root -g) node ../../_source/export.js source/hero.html hero_1920x1080.png 1920 1080
```

If you're outside this repo, the equivalent one-liner is:

```bash
npx playwright screenshot --viewport-size=1920,1080 --wait-for-timeout=500 "file://$PWD/source/hero.html" hero_1920x1080.png
```

## LinkedIn (Agent 5)

Headline options (each under 8 words, none repeating the hero headline):
1. **The alarm is the launch button**: chosen. It names the mechanism, auto-launch on sensor trigger [S5], in 6 words.
2. Your fastest responder lives in a dock
3. Sensor trips. Drone flies. You watch

Caption (40 words):
> A fence sensor trips. A docked drone launches on its own, flies to the alarm and streams live thermal video to your operators, with every second recorded. From alarm to drone flight in 90 seconds. Book a demo with FlytBase.

Export:

```bash
NODE_PATH=$(npm root -g) node ../../_source/export.js source/linkedin.html linkedin_1920x1080.png 1920 1080
```

Motion storyboard and clip prompts are in `03_AI_Screenshots/prompts_image_video.md`.

## Merch (Agent 6)

Artwork concepts:
1. **90-second dial coaster.** The coaster is a stopwatch face (18 ticks = 5 s each) with the trace in the middle. The copy reads "Drone's up. Coffee's still hot". **Chosen:** it sits on every SOC desk under the coffee mug, it's round like a dial, and the joke only lands with people who run alarm response.
2. "Dock drones don't call in sick" sticker, a real line from Premier Security [S4]. It's funny, but it quotes a customer, and it pokes at guards (see discarded direction B).
3. A night-shift roster tee with the drone listed on every shift. A tee needs sizes and stock, and it's slower to make look finished.

Why a coaster: it's the fastest format to make look finished, it fits the idea (a dial), it's used daily at the desk where alarms are watched, and it prints well in one colour on cork.

Mockup instructions:
- Artboard: 1200 x 1200 px = 101.6 mm (4 in) at 300 dpi. Trim circle 94 mm, 3 mm bleed, 5 mm safe area.
- **Figma / Photoshop:** place `coaster_front_3color.svg` as a smart object inside an ellipse mask on a top-down coaster photo, then add a 2 px darker edge and a soft contact shadow. Put the back (`coaster_back_logo.svg`) on a second coaster rotated about 15 degrees.
- **AI mockup prompt (photo only, add the artwork afterwards):** "Top-down product photograph of a plain matte black round 4-inch coaster on a light grey concrete desk, a white ceramic coffee mug with light steam beside it, soft north-window daylight, realistic texture. No print on the coaster, no text, no logos, 16:9." Then place the SVG on the blank coaster in Photoshop, so no AI model draws the artwork or the logo.
