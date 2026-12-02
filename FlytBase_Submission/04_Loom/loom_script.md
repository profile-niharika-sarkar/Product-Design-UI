# Loom script (about 4 minutes)

Uses only what is in `process_log.md`. Lines in [brackets] are what to show on screen.

## (a) The idea and why (30 s)
[Hero full screen]
"The brief is 'From alarm to drone flight in 90 seconds'. The audience is a security director who lives in a control room. So I told the story the way they'd see it: as a flight log. One alarm, one dotted flight path across a top-down site plan, and three timestamps: 00:00 alarm, 00:45 airborne, 01:30 live feed. I call that path the trace. It's the one device that repeats on every asset. It comes straight from the FlytBase brand kit, which asks for views from altitude, mono telemetry, dotted hairlines and one orange accent."

## (b) How it evolved (60 s)
[`02_Explorations/concepts.md` table, then A and B side by side with the final hero]
"I had the concept agent generate eight ideas and score them on clarity, distinctiveness, enterprise credibility and merch potential. Two runners-up made it to layout.
- The incident log, which tells the story as SOC log lines. It was credible, but there was no focal point. It read like a dashboard. Its timestamps survived as the hero timeline.
- The race: 90 seconds by air against 15 minutes on foot, using the 15-to-30-minute guard dispatch figure from the FlytBase site. It was the clearest comparison, but it pits the product against the guards who buy and run these programmes. That fact moved into the caption instead.
The flight log won 18 out of 20, because the same trace works at 1920 pixels and on a 4-inch coaster."

## (c) AI tools, what for, raw next to final (90 s)
[Screenshots from `03_AI_Screenshots/`, then each final]
- "**Research**: I used Claude Code as the research agent. The first fetch of flytbase.com was blocked by the sandbox network, so I pulled the six links out of the assignment PDF, allowed the domain and read the Site Security page, the four case studies and the brand kit. Every number on the assets traces to a source. '90 seconds' itself isn't a published stat, so I marked it unverified and backed it with Discovery Land's 10-to-45-second launch."
- "**Design system**: the agent wrote the palette, type and grid from the brand kit's own tokens: Lora, Geist and Geist Mono, charcoal, Signal Orange. One decision I'm flagging: the alarm is red, not orange, because the kit says orange never signals status."
- "**Layouts**: the hero, LinkedIn post and coaster are all built in code: HTML and SVG, exported with Playwright. So the logo is the official SVG, and no image model ever drew text or a logo."
- "**Critic**: I ran a separate critic agent that had never seen the making-of. Round one said revise, with 18 fixes. [show round-1 LinkedIn next to the final] It caught that my LinkedIn post had labelled the dock as the alarm and that the text failed at 600 pixels. Round two said the hero was ready to ship and LinkedIn needed one more pass. I applied that and declined five points, with reasons in the log."
- [If you ran an image or video tool, show the raw output and the final here. Otherwise say: "The background and clip prompts are ready. The finals are deliberately vector, so they hold up without generated imagery."]

## (d) What I'd do next (30 s)
[Coaster mockup]
"Next, I'd:
- generate the aerial night background from prompt A and drop it under the hero's trace
- animate the LinkedIn post as the 5-second loop in the storyboard
- get brand sign-off on three things: red for alarms, the mono alarm on the coaster, and a one-colour logo for cork prints.
And then I'd print ten coasters and leave them in a customer's SOC."
