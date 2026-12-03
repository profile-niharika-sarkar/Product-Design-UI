# Brief: FlytBase Site Security

## Core idea (one sentence)
**The flight log:** tell "alarm to drone flight in 90 seconds" as one dotted flight path across a top-down site plan, stamped with three timestamps, so every asset reads like the telemetry an operator would see.

## Audience
Enterprise site security manager or director at large industrial, energy, logistics or campus sites. Also the security service providers who run drone programmes for them (Premier, Titan, UVT).

## Message
From Alarm to Drone Flight in 90 Seconds.
Set in sentence case per the brand kit: "From alarm to drone flight in 90 *seconds*".

## Proof points
Full table with sources in `00_research/insight_sheet.md`. Approved for use on assets:
- Docked drones launch within 10-45 seconds [S2 Discovery Land]
- Guard dispatch 15-30 min vs drone verification under 5 min [S1 Site page]
- The sensor triggers the drone launch with no human intervention [S5 Titan]
- Live thermal and optical feeds stream into the existing VMS, e.g. Genetec [S2]
- Every flight is recorded as timestamped, geo-referenced evidence [S1]
- 6,000+ flights (Premier) [S4]; 40% fewer incidents (Titan) [S5]
- "90 seconds" is the campaign narrative, not a measured stat. The timeline stamps (00:00 / 00:45 / 01:30) are an illustrative sequence. 00:45 is the top of the sourced 10-45 s launch window.

## Design system
Source: FlytBase Brand system v1, Edition 2026.04 [S6] and its bundled DESIGN-SYSTEM.md.

### 1. Palette (brand tokens only)
| Role | Token | Hex | Use |
|---|---|---|---|
| Dominant | `dbg` Charcoal | `#1A1A1A` | Every background |
| Surfaces | `ds` / `de` / `db` | `#242424` / `#2E2E2E` / `#3D3D3D` | Panels, hairlines |
| Text | `dh` / `dbd` / `dsc` / `dm` | `#F0F0F0` / `#D6D6D6` / `#999999` / `#8A8A8A` | Headline / body / secondary / muted (never darker than `dm`) |
| Accent (the only brand accent) | `o400` Signal Orange | `#D95B28` | The trace, CTA, eyebrow square, drone marker |
| Accent text | `o200` | `#EC7D42` | Orange text on charcoal (more contrast than o400) |
| Hero glow | Thermal gradient | `#FE5C0C → #A90901 → #5C1A0A → #2E1510 → #1A1A1A` | One per hero, never inside cards |
| **Alert** | `error` | `#F43F5E` | The alarm marker only, always with an icon and the label "ALARM" |
| Confirmed | `success` | `#3A7A65` | The "live" dot only, with a label |

Decision: the kit reserves `error` for validation and forbids orange for status. An intrusion alarm is a status, so it takes the status layer, not orange. This is a deliberate, flagged stretch of hard rule 15 for brand sign-off. Fallback: `warning` `#D9A441`.

### 2. Type (brand families only)
Families: Lora (display), Geist (interface), Geist Mono (metadata). Self-hosted, never loaded from fonts.googleapis.com.

| Role | Family | Hero / LinkedIn @1920 | Merch @1200 artboard |
|---|---|---|---|
| Headline | Lora 400, one italic noun, -0.02em, lh 1.0 | 104px / 132px | 64px |
| Subhead | Geist 400, lh 1.45, `dbd` | 28px / 40px | not used |
| Label / eyebrow | Geist Mono 500, uppercase, 0.12em, 8x8 orange square lead | 16px / 28px | 30px |
| Number / timecode | Geist Mono 500, tabular | 40px timeline / 200px feature | 44px |

Mobile check: LinkedIn text must be at least 48px at 1920 so it renders at 15px or more at 600px wide.

### 3. Motif: the trace
- **Drawing:** a 4px dotted line in `o400` (round caps, dots on an 8px pitch) from a square dock marker to a ring alarm marker, on a top-down site plan drawn in 1px `db` hairlines. Optional mono timestamps sit at the start, a midpoint and the end.
- **May appear:** over site plans, aerial photos, maps, the coaster dial, and as a thin divider in motion.
- **May not appear:** over faces or people, inside buttons, as decoration with no start and end point, in any colour but orange, or more than once per asset.

### 4. Grid and margins
- **16:9 (1920x1080):** 12 columns, 96px outer margin, 24px gutters, 122px columns, 8px baseline. Copy in columns 1-5 (the left third plus). Visual in columns 6-12. 96px top and bottom safe area. Background patterns are the 32px grid at 4% white.
- **Square merch (1200x1200 px = 101.6 mm at 300 dpi, a 4 in round coaster):** 36px (3 mm) bleed, 60px (5 mm) safe area inside the trim, everything centred on a 6-column radial layout. Minimum stroke 6px (0.5 mm). Minimum text 30px (about 7 pt).

### 5. Logo
- The official SVG from the brand logo kit (`flytbase-white.svg` on dark), placed by hand in code and never drawn by an AI model.
- **Clear space:** not specified in the kit. Proposed default: clear space equal to the height of the logo motif on all sides.
- **Minimum size:** not specified. Proposed default: 160px wide in digital, 25mm in print.
- Placement: top-left in the hero, bottom-left in LinkedIn, on the back of the coaster. On one-colour print, use a single-colour wordmark only after brand approval (none is in the kit).

### 6. Mood and never rules
Mood: **aerial, precise, calm, operational, inevitable**.

Never:
1. Never show the drone as a hero object in the sky (no beauty shots, no sunsets).
2. Never use orange for the alarm or any status.
3. Never round a corner (coaster outline excepted, because the object is round).
4. Never let a timestamp imply a measured result. 00:00 / 00:45 / 01:30 is an illustrative sequence.
5. Never put text, UI or a logo inside generated imagery.

## Headlines and taglines
- Hero: **From alarm to drone flight in 90 *seconds***
- LinkedIn: **The alarm is the launch *button***
- Merch: **Drone's up. Coffee's still hot** (roman: no single noun to italicise)
- Shared timestamp labels on every asset: 00:00 Alarm / 00:45 Airborne / 01:30 Live feed
- Sign-off / CTA: Book a demo

## Never do
- No invented logos or brand marks. Real logo only, placed by hand.
- No text generated inside images.
- No generic drone-over-sunset stock look.
- No numbers or claims that are not on the FlytBase site or case studies.
- No em or en dashes, no emoji, no period at the end of headlines (brand voice).

## Decisions log
(date | agent | decision | why)
- 2026-12-02 | Setup | Created folder structure and brief.md from the prompt pack | Pack step 1
- 2026-12-02 | Agent 1 | First web fetch blocked. Resumed once the PDF supplied the exact six URLs | Network policy, then flytbase.com allowed
- 2026-12-02 | Agent 1 | "90 seconds" marked UNVERIFIED as a stat and used as the narrative only | Not on any source page. The 10-45 s launch [S2] supports it
- 2026-12-02 | Agent 2 | Chose "The flight log" (18/20). Runners-up "Incident log" (15) and "The race" (14) | One motif that scales from hero to coaster. The race picks a fight with the buyer's own guards
- 2026-12-02 | Agent 3 | Alarm uses `error` with icon and label, not orange | The kit forbids orange for status. Flagged for brand sign-off
- 2026-12-02 | Agent 3 | Headline set in sentence case with "seconds" in italic | Kit: sentence case, one italic noun
- 2026-12-02 | Agent 3 | Fonts self-hosted from the OFL npm packages | Kit: never load from Google at runtime
- 2026-12-02 | Agent 4 | Hero key visual drawn as a vector site plan in code, with a photo slot underneath | Finished without an AI image. The motif stays as a code overlay on any generated photo
- 2026-12-02 | Agent 4/5 | Real logo from the official logo kit SVG, placed in code | Placed by hand, never AI-drawn
- 2026-12-02 | Agent 5 | LinkedIn headline "The alarm is the launch button" (option 1 of 3) | Names the auto-launch mechanism [S5] in 6 words
- 2026-12-02 | Agent 6 | Coaster chosen over a sticker and a tee | A 90-second dial at the SOC desk. One-colour friendly. Fastest to finish
- 2026-12-02 | Agent 6 | Coaster text converted to outlines (opentype.js) | Standalone, print-safe SVG
- 2026-12-02 | Agent 7 | Round 1: REVISE, 18 fixes. All applied | See 03_AI_Screenshots/critic_round1.md
- 2026-12-02 | Agent 7 | Round 2: REVISE, LinkedIn pass. Must-fixes applied, 5 items declined with reasons | See 03_AI_Screenshots/critic_round2.md
- 2026-12-02 | Agent 7 | Coaster alarm is mono (icon + label), not red | 3-colour print limit. Needs brand sign-off, as does the one-colour cork trace
- 2026-12-02 | Owner review | v2 minimalist rebuild of all three assets: one trace, two timestamps (00:00 Alarm, 01:30 Airborne), no site plan, feed card, timeline or disclaimer. Coaster: ring, one line, trace only. Mockup: front + back only | Owner asked for neat and minimalist (same direction as NestGen). 01:30 Airborne states exactly the brief's '90 seconds to drone flight' and nothing more. v1 kept in 02_Explorations
- 2026-12-02 | Owner request | Alternate route "Jaagte Raho" in the Eucalyptus / Success palette for an Indian audience: hero, LinkedIn and chai coaster (`02_Explorations/03_Eucalyptus_Jaagte_Raho/`) | Owner asked for a eucalyptus idea that resonates locally. Green framed as "all clear" to respect its success meaning. Flagged for brand sign-off
- 2026-12-02 | Owner review | Jaagte Raho route discarded ("change completely, no Hindi"). New green route "Count to 90": a 90-tick dial, hero, LinkedIn and tote (`02_Explorations/04_Eucalyptus_Count_to_90/`) | A structurally different motif from the trace. English only. Green read as success
- 2026-12-02 | Owner review | Count to 90 revised for business clarity: drone dock + lifting drone drawn inside the dial; copy names "autonomous drone security"; hero gets a 3-step how-it-works strip | The numeral-only dial didn't say what the product is
