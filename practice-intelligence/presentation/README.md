# Presentation

Everything here is made from the working app, so it can be made again after a change.

| File | What it is |
| --- | --- |
| `figma/architecture.svg` | UX architecture: loop, site map, core flow, journey, score, decisions |
| `figma/design-system.svg` | Colours, type, components and rules |
| `figma/screen-*.svg` | Four real screens, redrawn as editable layers |
| `figma/tokens.json` | Colours, sizes and radii in the W3C design token format |

## Open the boards in Figma

1. Create a design file and drag all six SVG files onto the canvas. They arrive as named groups of shapes and live text, not pictures.
2. If a title looks wrong, set its font to Poppins SemiBold. The others are Inter and JetBrains Mono. All three come with Figma.
3. To use the tokens as variables, import `tokens.json` with a design token plugin.

Groups aren't components and have no auto layout. Turn the ones you want to reuse into components.

## Make it again

```bash
npm run build && npm run presentation
```

Needs `ffmpeg`. It takes the screenshots, prints the PDF, writes the Figma files and records the video, in about three minutes. Build once more afterwards, so that the app includes the new files.

The video's voice is a finished track, `voiceover.m4a`. To change the words, edit `narration.json` and run `voiceover.py`, which also writes the subtitles and explains what it needs. The voice is AI-generated (Kokoro 82M, Apache 2.0), in Indian English.
