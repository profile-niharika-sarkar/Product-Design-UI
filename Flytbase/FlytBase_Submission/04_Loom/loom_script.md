# Loom script: Track A, FlytBase Site Security (about 5 min)

Final set: **"Drone Shift" crew tee** (`01_Final_Visuals/01_Merch_Crew_Tee/`), **landing page hero** (`01_Final_Visuals/02_Landing_Hero/`), **LinkedIn post + 6 s motion** (`01_Final_Visuals/03_LinkedIn_Post/`).
Lines in [brackets] are what to show on screen. Everything said here happened in the process log. No tool is named that wasn't used.

---

## 1. The brief and my read of it (0:00-0:40)
[The Site Security page on flytbase.com, then the three finals side by side]

"FlytBase asked for three things: merch, a landing page hero and a LinkedIn post, all selling one idea, 'From alarm to drone flight in 90 seconds'.

The link in the brief goes to the Security Service Providers page. So my audience isn't only a site security manager; it's the guard companies who run security for those sites and are adding drones to their service. That one insight shaped everything: I designed for people who wear a uniform and work in shifts."

## 2. Research (0:40-1:15)
[`00_research/insight_sheet.md`, then the brand kit page]

"I started with Claude Code as a research agent. It pulled the six links out of the assignment PDF, read the Security Service Providers page, the four case studies and the brand kit, and built a one-page insight sheet where every number has a source.

A few facts became the backbone:
- Docked drones launch in 10 to 45 seconds (Discovery Land).
- Guard dispatch takes 15 to 30 minutes, against under 5 minutes for drone verification.
- 'Automated missions execute 24/7'.
- 'Integrate with client sensors to auto-launch verification flights'.

'90 seconds' itself isn't a published stat, so I treated it as the story, not a claim.

From the brand kit:
- Charcoal base, with Signal Orange as the only accent.
- Orange never signals status, so every alarm is the kit's red error colour, always with an icon and a label.
- Lora for display, Geist for body, Geist Mono for data."

## 3. How it evolved: the discarded directions (1:15-2:30)
[Flip through `02_Explorations/` in this order, about 10 s each]

"This took several rounds, and the discards are the most honest part of the process.
- **Concept stage:** the agent scored eight ideas. Two runners-up are here: an *incident log*, which was credible but had no focal point, and *the race*, drone against guard, which I dropped because it pits the product against the guards who buy it.
- **v1, 'the flight log':** a dotted flight path across a site plan. A separate critic agent, which had never seen how the work was made, reviewed it twice: 18 fixes in round one, and a LinkedIn pass in round two. [`03_AI_Screenshots/critic_round1.md`] Even after the fixes, it was too dense.
- **v2:** the same idea stripped back to a minimalist version.
- **Two green explorations:** in FlytBase's eucalyptus palette I tried 'Jaagte Raho' for India, then 'Count to 90', a 90-tick dial. My feedback on the dial was that it didn't show what the business actually is, so I put a drone and its dock inside it. That lesson, *show the product*, carried into the final.
- **The crew tee's first version** had the illustration much smaller than the type. I asked for proportion, so the drone art is now exactly the width of the SECURITY wordmark."

## 4. The final set (2:30-4:00)

### Merch: "Drone Shift" crew tee (2:30-3:05)
[`01_Final_Visuals/01_Merch_Crew_Tee/crew_tee_mockup_flat_vector_1920x1080.png`, then the 3D mockup]

"Every guard knows the tee with SECURITY across the back. I kept that uniform and added the newest member of the crew: a drone lifting off its dock, with 'DRONE SHIFT · 24/7'. The sleeve says 'PATROL LOG: AUTOMATED', straight from the page's 'manual patrol logs to automated documentation'.
- **Mockups:** a flat vector version, and a 3D one where the fabric is lit from a height map and the print bends with the folds.
- **Print files:** two inks, text outlined, plus layered PSDs."

### Landing page hero (3:05-3:35)
[`01_Final_Visuals/02_Landing_Hero/hero_ssp_1920x1080.png`]

"The headline is the brief's line. The product sits front and centre: the dock, the drone, and a flight path to an alarm on the fence. The bottom of the hero makes the 90 seconds literal: 90 ticks, one per second, from a red 00:00 Alarm to an orange 01:30 Airborne. The body copy is built on the page's own claim about auto-launch from client sensors."

### LinkedIn (3:35-4:00)
[Play `01_Final_Visuals/03_LinkedIn_Post/linkedin_ssp_motion_6s_1920x1080.mp4` twice]

"The post reuses the tee's line, 'Night shift. Day shift. *Drone* shift', so merch, hero and social read as one campaign. In motion:
1. The alarm pulses.
2. The ticks count up to 01:30.
3. The dock opens, and the drone is airborne on the final tick.

It's six seconds, loops cleanly, and every word is readable on a phone."

## 5. AI tools and how I used them (4:00-4:40)
[The process log `process_log.md`, then a short scroll of this Claude Code session]

"One AI tool did most of the work: **Claude Code**, which I directed through the assignment's eight-agent prompt pack.
- **Agents:** research, concepts, design system, each asset, a fresh-context critic, and the producer who wrote this script's skeleton.
- **Code instead of image generators:** it built every visual in HTML and SVG, and exported them with Playwright. That meant the real logo, exact brand type, and no AI-garbled text.
- **Supporting tools:** opentype.js to outline type for print, ffmpeg to encode the motion, and ag-psd to write layered Photoshop files, which psd-tools then read back to verify.
- **No image or video model:** I didn't use one. The prompts are ready, but vector art kept everything on-brand and editable.
- **My role:** every revision you saw came from my review: too dense, show the product, fix the proportion."

## 6. What I'd do next (4:40-5:00)
[The tee 3D mockup]

"Next, I'd:
- print ten tees and put them on a real guard team
- A/B test the LinkedIn post against the hero headline
- get FlytBase's sign-off on using the error red for alarms."

---
### Recording checklist
- [ ] Open the finals: `01_Final_Visuals/01_Merch_Crew_Tee/*.png`, `01_Final_Visuals/02_Landing_Hero/hero_ssp_1920x1080.png`, `01_Final_Visuals/03_LinkedIn_Post/*.mp4`
- [ ] Explorations in order: `02_Explorations/01_Concept_Runners_Up/`, `02_Flight_Log/` (v1 dense, then v2), `03_Eucalyptus_Jaagte_Raho/`, `04_Eucalyptus_Count_to_90/`, `05_Crew_Tee_v1/` (the folders are numbered in this order)
- [ ] Raw AI outputs: `03_AI_Screenshots/critic_round1.md`, `critic_round2.md`, `00_research/insight_sheet.md`, and screenshots of this session
- [ ] Keep it under 5 minutes
