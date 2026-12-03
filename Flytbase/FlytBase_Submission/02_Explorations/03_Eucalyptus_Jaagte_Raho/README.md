# Discarded: "Jaagte Raho" (Eucalyptus, India, bilingual)

Replaced at owner review: "I want design change completely. Not the same in eucalyptus green. Also I don't want Hindi version." It reused the orange route's trace layout and added Hindi. The final green route is in `02_Explorations/04_Eucalyptus_Count_to_90/`.


A second campaign route for Track A, in FlytBase's **Eucalyptus / Success** scale, written for Indian site security teams.

## Idea
**जागते रहो (Jaagte raho, "stay awake")** is the call of India's night watchman, the chowkidar, doing his rounds with a lathi and a whistle. Every Indian site has one. FlytBase doesn't replace him; the drone takes the watch: the alarm trips, and the drone is airborne in 90 seconds.

Why green works here: in the brand kit, eucalyptus means **success**. In this route it reads as "all clear", the state every security manager wants, rather than as decoration.

| Asset | File | Copy |
|---|---|---|
| Hero 16:9 | `hero_eucalyptus_india_1920x1080.png` | Kicker जागते रहो · "From alarm to drone flight in 90 *seconds*" · Hindi line अलार्म से उड़ान तक, 90 सेकंड में ("From alarm to flight, in 90 seconds") |
| LinkedIn 16:9 | `linkedin_eucalyptus_india_1920x1080.png` | जागते रहो (210px) · "The drone keeps *watch* now" |
| Merch mockup | `coaster_eucalyptus_india_mockup_1920x1080.png` | Coaster: "Drone udd gaya. Chai abhi garam hai" ("The drone's up. The chai's still hot"), under a cutting-chai glass |
| Print artwork | `merch/coaster_front_3color.svg`, `_transparent`, `_1color`, `merch/coaster_back_logo.svg` | Text outlined, 3 colours |

## Palette (FlytBase Eucalyptus / Success scale, nothing invented)
| Role | Token | Hex |
|---|---|---|
| Base | e900 | `#0F2219` |
| Surface / mockup board | e800 | `#1B3A30` |
| Fence line | e400 | `#3A7A65` |
| Accent: trace, dock, CTA | e200 | `#72A899` |
| Secondary text | e100 | `#BACDD0` |
| Headlines, lines | e50 | `#EAF0EE` |
| Alarm (status, with icon + label) | error | `#F43F5E` |

Type: Lora / Geist / Geist Mono (brand), plus **Tiro Devanagari Hindi** (OFL) for Hindi. It is a serif designed to pair with Latin serifs like Lora, since the brand fonts have no Devanagari.

## Brand flags for sign-off
1. The kit says green "is no longer a brand accent - it now signals success". This route deliberately uses the success scale as the palette. Treat it as a regional exploration, not a brand change.
2. The primary CTA is e200 instead of Signal Orange, to keep the route single-accent.
3. Hindi copy should be checked by a native reviewer before use. Hinglish (Latin script) is used on the coaster so it reads across non-Hindi-speaking states too.

## Local cues
- **Jaagte raho:** the chowkidar's call, recognisable nationwide.
- **Cutting chai:** the security cabin's universal drink, swapped in for the coffee of the global coaster.
- **Bilingual hero:** English for the enterprise buyer, Hindi for the people on the ground.

## Rebuild
Run from this folder:

```bash
NODE_PATH=$(npm root -g) node ../01_Final_Visuals/source/export.js source/hero_eucalyptus.html hero_eucalyptus_india_1920x1080.png
```
