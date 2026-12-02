# Final visual: NestGen merch (Track B, item 1)

| File | What it is |
|---|---|
| `merch_tee_mockup_1920x1080.png` | **The deliverable**: a black tee mockup with the back, the front and the sleeve |
| `merch/tee_back_print.svg` | Back print, 12 x 16 in, transparent, text outlined, official mark embedded |
| `merch/tee_back_print_preview.png` | The back print at full size on black, for review |
| `merch/tee_front_chest_print.svg` | Front left-chest print, 4 in |
| `merch/tee_sleeve_print.svg` | Sleeve line "Ran out of time talking" |
| `source/make_tee.js` | Generates all print SVGs (opentype.js outlines the text) |
| `source/tee_mockup.html` | Mockup layout (Playwright export) |

## Agent 6 deliverables
1. **Concepts:** see `../02_Explorations/concepts.md`. Recommended: **Return to nest** tee.
2. **Artwork:** the SVGs above. White plus the three face colours of the mark, on black.
3. **Copy (under 8 words):** "Low battery. Returning to *nest*" (5 words).
4. **Mockup:** done in code. For a photographic version, see `../03_AI_Screenshots/prompts_image_video.md`.

## Rebuild
Run from this folder:

```bash
SP=<dir with node_modules containing opentype.js and @fontsource/{geist-mono,instrument-serif}>
NODE_PATH=$SP/node_modules:$(npm root -g) node source/make_tee.js $SP/node_modules/@fontsource source/assets/logo/nestgen-mark.svg merch
NODE_PATH=$(npm root -g) node ../../FlytBase_Submission/01_Final_Visuals/source/export.js source/tee_mockup.html merch_tee_mockup_1920x1080.png
```
