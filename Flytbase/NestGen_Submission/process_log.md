# Process log: NestGen merch

All entries are from 2026-12-02. The prompts are the Agent prompts from the Track A pack with the Track B swaps applied.

| # | Agent | Prompt / tool | Output | Decision |
|---|---|---|---|---|
| 1 | Research | Agent 1 (Track B swap). curl of nestgen.org after adding it to the environment allowlist | `00_research/insight_sheet.md`: positioning, audience, tone, 12 events, colours and fonts from the CSS, the logo mark | The mark's 3 faces become the palette |
| 2 | Concept | Agent 2 (Track B swap), merch only | 6 ideas scored. "Return to nest" 20/20, checklist stickers 15 | Tee. Stickers built as the discarded direction |
| 3 | Direction | Agent 3 (Track B swap) | Palette, type (Instrument Serif in place of the commercial Reckless), motif, print spec in `brief.md` | |
| 6 | Merch | Agent 6 prompt | `make_tee.js` → back, front and sleeve SVGs. Coded mockup | v1 spiral had colliding labels and read as a circle; v2 fixed both |
| 7 | Critic | Agent 7 prompt, fresh subagent | REVISE, 12 points | Fixed 8, partly fixed 1, declined 3 with reasons (`03_AI_Screenshots/critic_round1.md`) |

Tools: Claude Code (agents and subagent critic), curl, Playwright + Chromium (exports), opentype.js (text to outlines). No image or video model was used; the prompts are ready in `03_AI_Screenshots/`.
| 8 | Owner review | "No, I don't want such a cluttered back. Neat and minimalist design" | Back rebuilt: one tapered path into the mark, headline, sign-off. 12 labels and the telemetry header removed | Spiral moved to `02_Explorations/` |
| 9 | Production | "Now turn this into a photoshop print ready file" | `make_psd.js`: 3 layered PSDs at 300 dpi (back 3600x4800, front 1200x1200, sleeve 1200x135), grouped layers, hidden tee-colour reference, plus flattened PNGs. Verified with psd-tools: layer tree, 300 PPI, recomposite matches the artwork | DTG print spec in `print_ready/PRINT_SPEC.md` |
| 10 | Production | "Give me the psd mockup file here" | `make_mockup_psd.js`: layered mockup PSD at 3840x2160 with 4 groups and 8 layers. Verified with psd-tools: the recomposite matches the render (266 of 8.3M pixels differ by more than 8/255, all antialiasing) | Delivered |
| 11 | Owner request | NestGen merch again (Track B item 1) | New concept: "Field badges" sticker set (6 die-cut, in-jokes from nestgen.org). Flat vector mockup + 3D laptop mockup (`01_Final_Visuals/01_Merch_Field_Badges/`) | Shipped |
| 12 | Owner request | Track B item 2: event hero | "Nobody flies alone": a three-colour drone flock spiralling into the NestGen mark, facts from nestgen.org (`01_Final_Visuals/02_Event_Hero/`). v1 flock too dense, so drones were spaced with collision checks | Shipped |
| 13 | Owner review | "Image on the banner looks very awful. Change it to something minimalist yet loud" | Flock replaced with one giant top-view drone: tri-colour rotor rings, NestGen mark as the body. Flock archived in `02_Explorations/` | Shipped |
| 14 | Owner review | "Too big and too loud. Revise it to a decent design style" | v3: fine-line drone at 540 px (thin rotor rings, soft arms, smaller mark, softer glow). v2 archived | Shipped |
| 15 | Owner review | "Revamp and restyle: classy minimalist, on trend, does justice to the brand, product/service well defined" | v4: light editorial hero, the site's headline, four offering cards (Summit, Forums & retreats, Community, 196-session library) with the site's own descriptions, city strip. v3 archived | Shipped |
| 16 | Owner request | Track B item 3: social creative (less text, visual, performance-optimised) | `01_Final_Visuals/03_Social_Post/`: "Drones. Robots. AI. One community." Three accent tiles wired to the NestGen mark. Static + 6 s MP4 (hook at 0 s, logo always on, free offer, CTA, 48px+ text), ad-copy variants | Shipped |
| 17 | Owner request | "A better visual representation of the landing page in dark and light mode" | `01_Final_Visuals/02_Event_Hero/` v5: theme tokens (`?theme=dark`), nav toggle, mobile 390 layout; two boards in `modes/` (side by side with browser + phone; one window with a diagonal light-to-dark wipe) | Shipped |
| 18 | Owner review | "I want design, not just texts. Look at their website... light and dark mode mockup, web, mobile, tab views" | v6: photo-led landing in nestgen.org's own language. Real event photos, a pixel mosaic revealing the site's thermal frame, the blue "Together." block, a photo strip tagged Summits/Forums/Retreats/Socials/Xpress with 196 and 12 tiles. Desktop, tablet and mobile in light and dark, plus three device boards. v5 archived | Shipped |
