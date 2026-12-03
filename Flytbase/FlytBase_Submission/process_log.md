# Process log

Running log for Agent 8: prompt, output, decision. All entries are from 2026-12-02. Prompts are the agent prompts in `FlytBase_Assignment_Agent_Prompt_Pack_Track_A.md` unless noted.

| # | Agent | Prompt / tool | Output (one line) | Decision |
|---|---|---|---|---|
| 0 | Setup | Pack step 1 | Folder structure and `brief.md` template | Proceed |
| 1a | Agent 1 Research | Agent 1 prompt. Web fetch of flytbase.com | Blocked: the host was not on the environment's network allowlist | Added flytbase.com to a personal environment |
| 1b | Agent 1 Research | Extracted the 6 hyperlinks from `Design_Assignment.pdf` (pypdf), then fetched them with curl | All 6 returned 200: the site page, 4 case studies and the brand kit. Also the official logo kit and brand skill zips | Use them as the only sources (`00_research/sources.md`) |
| 1c | Agent 1 Research | Agent 1 prompt | `00_research/insight_sheet.md`: buyers, 5 pains, proof table, tone rules, 5 angles. "90 seconds" is marked UNVERIFIED as a stat | Use 90 s as the narrative; 10-45 s launch [S2] as support |
| 2 | Agent 2 Concept | Agent 2 prompt | 8 ideas scored. "The flight log" 18/20, "Incident log" 15, "The race" 14 | Chose the flight log. Built both runners-up as discarded heroes (`02_Explorations/`) |
| 3 | Agent 3 Design system | Agent 3 prompt + brand kit + DESIGN-SYSTEM.md | Palette, type scale, motif "the trace", grid, logo defaults, never rules written into `brief.md` | Alarm takes the `error` status colour, not orange. Flagged for sign-off |
| 4 | Agent 4 Hero | Agent 4 prompt | 3 background prompts. `hero.html` at 1920x1080 with a vector site plan, the trace, the timeline and a logo slot. Playwright export | Shipped the vector version. The photo slot is ready for prompt A |
| 5 | Agent 5 LinkedIn | Agent 5 prompt | 3 headlines, `linkedin.html`, a 40-word caption, a 5 s storyboard and 2 clip prompts. 600 px check | Chose "The alarm is the launch button" |
| 6 | Agent 6 Merch | Agent 6 prompt | 3 concepts. A coaster dial chosen. SVGs (3-colour, transparent, 1-colour, back) with text outlined via opentype.js. Coded mockup and an AI mockup prompt | Copy "Drone's up. Coffee's still hot" |
| 7a | Agent 7 Critic, round 1 | Agent 7 prompt in a fresh subagent (saw only brief + PNGs) | REVISE, 18 fixes (LinkedIn lost the idea, coaster off-system, hero safe area) | Applied all 18 |
| 7b | Agent 7 Critic, round 2 | Same prompt, fresh subagent, plus the round-1 list | REVISE: 12 resolved, 6 partial. LinkedIn must-fixes | Applied the must-fixes and most should-fixes. Declined 5 with reasons |
| 8 | Agent 8 Producer | Agent 8 prompt over this log | Checklist, Loom script, file captions (`04_Loom/`) | Gaps listed in the checklist |
| 9 | Owner review | Uploaded the brand kit zips (identical to the kit already used) and chose "Redo it minimalist" | Hero, LinkedIn and coaster rebuilt with one trace and two timestamps. v1 archived as `02_Explorations/02_Flight_Log/v1_*_dense_discarded.png` | Shipped v2 |
| 10 | Owner request | "One more design idea in Eucalyptus / Success, resonating with the local audience" (India, all three assets) | "Jaagte Raho" route: bilingual hero, Devanagari LinkedIn, Hinglish chai coaster + mockup. Tiro Devanagari Hindi added (OFL) | Shipped as alternate route; brand flags listed in its README |
| 11 | Owner review | "Design change completely, not the same in green, no Hindi" | Jaagte Raho moved to `02_Explorations/03_Eucalyptus_Jaagte_Raho/`. New "Count to 90" route: dial generator, hero, LinkedIn, tote mockup + print SVGs | Shipped |
| 12 | Owner review | "Doesn't give clarity to drone business... revise" | Dock (helipad, lids, mast) + drone illustration added to the dial and tote; product-naming copy; 3-step strip on the hero. Numeral-only version archived | Shipped |
| 13 | Owner request | Track A merch for the Security Service Providers page | "Drone Shift" crew tee: SECURITY back print with drone + dock, DRONE SHIFT 24/7, sleeve PATROL LOG: AUTOMATED, logo front. Mockup + print SVGs (`01_Final_Visuals/01_Merch_Crew_Tee/`) | Shipped |
| 14 | Owner review | "Text and image should be proportionate; give 2 designs: flat vector and 3D T-shirt mockup" | Back print rebalanced (art width = SECURITY width). Flat vector mockup + 3D mockup (height-map lighting and print displacement, hangers) | Shipped both |
| 15 | Owner request | Landing page hero for the SSP page ("From Alarm to Drone Flight in 90 Seconds") | `01_Final_Visuals/02_Landing_Hero/`: headline, drone + dock + alarm illustration (matches the crew tee), full-width 90-tick timeline, copy from the page's auto-launch claim | Shipped |
| 16 | Owner request | LinkedIn creative for the SSP page (static, motion or video) | `01_Final_Visuals/03_LinkedIn_Post/`: static PNG + 6 s MP4 loop (alarm pulse, 90-tick count, lids open, drone lifts, path to alarm). Line "Night shift. Day shift. Drone shift" ties to the crew tee | Shipped |

## Tools actually used
- **Claude Code (Claude, an LLM agent):** ran agents 1-8, wrote the copy, the code layouts and the SVG generator. Agent 7 ran as separate fresh-context subagents.
- **Web fetch / curl:** read the PDF's six links. **pypdf:** extracted the links from the PDF.
- **Playwright + Chromium:** HTML to PNG export and the 600 px legibility check.
- **opentype.js:** converted the coaster text to outlines.
- **Not yet used (prompts are ready):** an image tool for the hero background and mockup photo, and a video tool for the LinkedIn clips. Add them to this log if you run them.
