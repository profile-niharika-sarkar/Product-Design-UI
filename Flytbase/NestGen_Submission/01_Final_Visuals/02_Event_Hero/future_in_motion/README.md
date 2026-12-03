# NestGen key art: "Future in Motion"

`nestgen_future_in_motion_1920x1080.png` and `nestgen_future_in_motion_3840x2160.png`, 16:9.

## Composition
- **Focal point:** a real autonomous drone photographed in flight (FlytBase, flytbase.com), set in a violet duotone panel. Thermal "sensor slices" of the same frame are displaced across it, so the motors and arms glow hot. A yellow tracking reticle and a telemetry tag ("TRK 01 · Locked / Mode · Autonomous / Path · Replanned") sit on top.
- **Layered world:** electric violet stage on a modular 98 px grid with halftone and grain. Overlapping rectangular panels:
  - **Infrastructure:** refinery aerial in cobalt duotone.
  - **Autonomous ops centre:** black-and-white halftone.
  - **Humans in the loop:** NestGen attendees in black and white, with an orange edge.
  - **Technical diagram:** quad top view, "Sense → decide → act".
  - **Data:** a telemetry strip and a bar chart.
  - **Pixel clusters:** in the NestGen mark's colours.
- **Motion:** speed streaks trail the drone panel; the slices read as the frame being scanned.
- **Type:**
  - **NESTGEN:** full width across the base, with NEST in solid white and GEN as an outline. The ops panel cuts in front of the S for depth.
  - **Headline:** "THE FUTURE IS AUTONOMOUS." in Geist Black.
  - **Supporting line:** "Where intelligence takes flight." in Instrument Serif italic.

## Palette
Electric violet `#8A2BF2` / ultraviolet `#5A12D8` dominant. Cobalt `#1E45EC`, orange `#FF7A1A`, yellow `#FFE14D` as sharp accents. Black `#07050C`, lavender `#E9DCFF`.

## Extending it into an identity
The system is the parts, not the picture: violet stage + grid, duotone/thermal photo treatment, displaced sensor slices, reticle + mono telemetry, pixel clusters, and the solid/outline NESTGEN split. Each part can carry a social post, a stage screen or a lanyard on its own.

## Notes
- **Photography:** no AI imagery. The drone and infrastructure photos are FlytBase's own (flytbase.com); the people are NestGen attendees (nestgen.org). Confirm usage rights before public use.
- **Resolution:** the drone source is about 1000 px wide, so at 3840 px it is upscaled about 2.6×. The duotone and grain hide most of it, but for a large event screen, swap in a higher-resolution flight photo. The layout scales as-is.

## Build
```bash
NODE_PATH=$(npm root -g) node source/export.js 2   # 3840x2160
NODE_PATH=$(npm root -g) node source/export.js 1 nestgen_future_in_motion_1920x1080.png
```
