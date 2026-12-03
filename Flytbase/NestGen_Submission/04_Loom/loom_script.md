# Loom script: Track B, NestGen (about 5 min)

Final set: **"Field badges" sticker set** (`01_Final_Visuals/01_Merch_Field_Badges/`), **event hero** (`01_Final_Visuals/02_Event_Hero/`), **social creative + 6 s motion** (`01_Final_Visuals/03_Social_Post/`).
Earlier merch, kept in the folder: the **"Return to nest" tee** (`02_Explorations/02_Return_to_Nest_Tee/`).
Lines in [brackets] are what to show on screen. Everything said here happened in the process log.

---

## 1. What NestGen is (0:00-0:40)
[nestgen.org, scrolled slowly, then the three finals side by side]

"NestGen isn't a product. It's FlytBase's community for drone autonomy and physical AI: online summits, in-person forums and retreats, an invite-only community, and a library of 196 recorded sessions.

The site's own promise is 'so no one has to figure it all out alone'. That line was my brief within the brief: everything I made had to feel like *belonging*, not like a product ad."

## 2. Research and the visual world (0:40-1:20)
[`00_research/insight_sheet.md`, then the NestGen mark zoomed in]

"I used Claude Code to read nestgen.org and pull out the tone, the audience and every fact I'd be allowed to use:
- 12 events since 2022, across Jaipur, Detroit, Houston, Las Vegas and Sint-Truiden
- 142 countries registered in 2024
- 196 sessions
- 'Free, open to everyone'

There's no public NestGen brand kit, so I built the identity from the site itself:
- The mark is a box (a nest, or a dock) with a navigation arrow, and its three faces are orange, violet and blue. Those became my only accents.
- Paper white and ink black, as on the site.
- The site's serif, Reckless, is commercial, so I used Instrument Serif as an open-licence stand-in, with Geist for body text."

## 3. How it evolved: the discarded directions (1:20-2:30)
[`02_Explorations/`, folders 01 to 03 in order]

- **Merch v1, the 'Return to nest' tee:** "Every pilot knows return-to-home, so the tee said 'Low battery. Returning to *nest*'. The first back was a spiral flight log through all 12 events. A fresh critic agent sent it back: the ending read as a question mark, the labels collided, and 'you don't land at a webinar'. [`03_AI_Screenshots/critic_round1.md`] I then cut it to a minimal back myself, and turned it into 300 dpi layered print files."
- **The pre-flight checklist stickers:** "Funny, but six jokes rather than one idea, so I discarded them. They later evolved into the final Field badges."
- **The event hero took four versions**, and they show my taste getting sharper:
  1. A flock of 300 drones. Too busy.
  2. One giant bold drone. Too big and too loud.
  3. A fine-line drone. Calmer, but it still didn't say what NestGen *offers*.
  4. The final: editorial, and service-led.

## 4. The final set (2:30-4:10)

### Merch: Field badges sticker set (2:30-3:10)
[`01_Final_Visuals/01_Merch_Field_Badges/stickers_mockup_flat_vector_1920x1080.png`, then the 3D laptop mockup]

"Laptop stickers are the merch tech people actually use: they collect them, swap them and show them off. Six badges, each an in-joke from the site:
- **BVLOS attendee:** joined from 142 countries. BVLOS is 'beyond visual line of sight', the pilot's term for remote.
- **Dock whisperer**
- **Ran out of time talking:** from an attendee quote.
- **Physical AI crew:** the drones-and-Spot session.
- **Nobody flies alone:** the manifesto.
- **The NestGen mark itself.**

In each badge the icon and the headline share one width. There are two mockups, flat vector and a 3D laptop lid, plus die-cut print files."

### Event hero (3:10-3:40)
[`01_Final_Visuals/02_Event_Hero/hero_nestgen_1920x1080.png`]

"The final hero is light and editorial, in NestGen's own paper and ink. The headline is the site's own, 'Writing the playbooks for drone autonomy, *together*'. Four cards define the service: the Summit, Forums & retreats, the Community, and 196 sessions in the library. Each card owns one accent from the mark. Along the bottom is a strip of the cities it has run in. I deliberately didn't invent a date, because the site says 'coming soon'."

### Social creative (3:40-4:10)
[Play `01_Final_Visuals/03_Social_Post/social_nestgen_motion_6s_1920x1080.mp4` twice]

"For social I optimised for performance:
- **Hook in the first half-second:** 'Drones. Robots. AI.' Each word lands with a coloured tile.
- **Payoff:** they wire into the NestGen mark, 'One *community*.'
- **Offer and CTA:** 'Free. Open to everyone.' and a big 'Get your invitation' button.
- **Built for feeds:** the logo is on screen the whole time, all text is 48px or larger, and it works with sound off. I also wrote ad-copy variants for A/B testing."

## 5. AI tools and how I used them (4:10-4:45)
[`process_log.md`, then a short scroll of this Claude Code session]

"My main tool was **Claude Code**, run through the assignment's agent pipeline: research, concepts, a visual direction, each asset, and a fresh-context critic agent that reviewed work without seeing how it was made.
- **Built as code:** every visual is HTML and SVG, so the NestGen mark is the real file and the type is exact.
- **Exports:** Playwright for images, ffmpeg for the motion loop, and ag-psd for the layered Photoshop mockups, which psd-tools read back to check that they rebuild correctly.
- **Print:** opentype.js turned the text into outlines.
- **No image or video model:** I didn't use one.
- **My role:** the creative calls were mine. Too busy, too loud, define the service: each review moved the work forward."

## 6. What I'd do next (4:45-5:00)
[The sticker 3D mockup]

"Next, I'd:
- hand the stickers out at the next Forum and watch which ones people trade
- run the social post as a paid test against the hero headline
- confirm logo usage with the NestGen team."

---
### Recording checklist
- [ ] Finals: `01_Final_Visuals/01_Merch_Field_Badges/*mockup*.png`, `01_Final_Visuals/02_Event_Hero/hero_nestgen_1920x1080.png`, `01_Final_Visuals/03_Social_Post/*.mp4`
- [ ] Explorations: `02_Explorations/02_Return_to_Nest_Tee/merch_tee_mockup_1920x1080.png`, `02_Explorations/02_Return_to_Nest_Tee/v1_spiral_back_discarded.png`, `A_preflight_stickers_discarded.png`, `event_hero_v1/v2/v3_*`
- [ ] Raw AI outputs: `03_AI_Screenshots/critic_round1.md`, `00_research/insight_sheet.md`, and screenshots of this session
- [ ] Keep it under 5 minutes
