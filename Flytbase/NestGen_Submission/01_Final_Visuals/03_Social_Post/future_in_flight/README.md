# NestGen social creative: "The future, in flight."

16:9 static, 1920x1080 (plus 3840x2160), in two themes:
- `nestgen_future_in_flight_light_*.png`: warm white `#F7F6F3`
- `nestgen_future_in_flight_dark_*.png`: midnight navy `#10152B`

## Composition
- **One subject:** a real FlytBase drone photographed in flight (flytbase.com), in a wide panel top-right. The photo is graded through the brief's palette: blue sky to deep violet `#5424A8`, the grey airframe to lavender `#B9A2E8`, highlights to warm white. The sky was smoothed in the source to remove JPEG banding, and a fine grain was added.
- **Technical linework, kept delicate:**
  - thin tracking corners around the drone
  - one dotted planned path in electric blue `#4263EB`, leaving the panel toward a next waypoint ("WP 04 · Next")
  - two caption lines: "Fig. 01 · Autonomous flight" and "Alt 120 m · Hdg 274° · Link stable"
- **Asymmetric hierarchy:**
  - **Brand:** "NESTGEN" letterspaced top-left, with a small violet square.
  - **Headline:** "THE FUTURE, / IN FLIGHT." large at bottom-left, with the second line in violet (lavender on navy).
  - **Supporting line and CTA:** right column under a hairline, with "EXPLORE THE FUTURE →" in electric blue.
- **Negative space:** the empty top-left quadrant and the bottom margin are deliberate.

## Type
Sora (OFL), weights 300 / 400 / 600. Self-hosted in `_source/assets/fonts/`.

## Notes
- **Rights:** the photo is FlytBase's own. Confirm usage before running it as paid media.
- **Safe zone:** at feed size (about 600 px wide) the headline is about 46 px tall and the supporting line about 9 px. The supporting line is decorative at that size; the headline and CTA carry the message.

## Build
```bash
NODE_PATH=$(npm root -g) node source/export.js
```
