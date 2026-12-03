# Image and video prompts

These prompts are for the image and video tools (Midjourney, Gemini, Firefly, Runway, Veo, Kling). Save each raw output in this folder next to its prompt, named `<asset>_<tool>_<n>.png`, so the Loom can show the raw output beside the final.

House rules for every prompt: no text, no logos, no UI drawn by the model, and nothing that reads as drone over a sunset.

## Hero backgrounds (16:9, empty left third)
See `02_Explorations/02_Flight_Log/README.md`, Hero step 1, for prompts A, B and C.

## LinkedIn motion: 5-second loop storyboard
Built from `02_Explorations/02_Flight_Log/source/linkedin.html` (the static end frame).

| Beat | Time | On screen | Motion |
|---|---|---|---|
| 1 | 0.0-0.6 s | Charcoal grid, fence line, dock square. Timecode `00:00` | The alarm ring pulses twice in the `error` colour. The "Alarm" label appears |
| 2 | 0.6-2.4 s | The trace draws from dock to alarm, dot by dot on an 8 px pitch | The timecode runs `00:00 → 01:30` (compressed). The drone icon rides the leading dot |
| 3 | 2.4-3.6 s | The drone arrives. `01:30 · Live feed` label | The live clip (below) fades in inside a small feed frame next to the alarm, rising 24 px (brand reveal) |
| 4 | 3.6-4.6 s | Hold on the headline "The alarm is the launch button" | No motion. The brand rule is to reveal, then hold |
| 5 | 4.6-5.0 s | Reset | The trace and feed fade to 0. The loop restarts on the alarm pulse |

Clip prompts (generate, then mask into the feed frame in the edit):
- **Clip 1, thermal feed (beats 3-4, 2 s):** "Overhead thermal drone camera footage at night, one person walking beside a chain-link fence in an industrial yard, white-hot palette, steady hover with a slow push-in, realistic sensor noise, 16:9. No text, no overlays, no logos."
- **Clip 2, alternative beat 2 B-roll (1.5 s):** "Top-down view of a drone docking station on a warehouse roof at night, the lid opens and a quadcopter lifts straight up out of frame, floodlit, realistic, 16:9. No text, no logos."

## Merch mockup photo
See `02_Explorations/02_Flight_Log/README.md`, Merch, for the prompt. The prompt asks for a blank coaster. The artwork is placed by hand.
