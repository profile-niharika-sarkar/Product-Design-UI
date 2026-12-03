# Landing page hero: Site Security (Security Service Providers)

`hero_ssp_1920x1080.png`, 16:9, for a refreshed https://flytbase.com/industries/security-service-providers.

## How it tells "From alarm to drone flight in 90 seconds"
1. **Headline:** Lora 104px, "From alarm to drone flight in 90 *seconds*" (one italic noun, sentence case, per the brand kit).
2. **Product, front and centre:** the same drone-and-dock illustration as the "Drone Shift" crew tee (`01_Final_Visuals/01_Merch_Crew_Tee/`), so the hero and the merch read as one campaign. The drone lifts off its dock, and a dotted flight path leads to an **ALARM · FENCE ZONE 4** marker on the fence line.
3. **The 90 seconds, made literal:** a full-width timeline of 91 ticks, one per second. The red tick is 00:00 Alarm trips; the orange tick is 01:30 Drone airborne. Taller ticks mark every 15 s.
4. **Copy built on the page's own claim:** "Integrate with client sensors to auto-launch verification flights" became "Connect your client sensors once. When an alarm trips, a docked drone launches on its own and streams live video to your operations center."
5. **CTAs:** Book a demo (primary, Signal Orange) and See how it works (ghost).

## Brand
Charcoal base with the 32px grid, one thermal glow behind the product, Signal Orange as the only accent, and the alarm in the status `error` colour with an icon and label. Official logo, sharp corners, and Lora / Geist / Geist Mono.

## Rebuild
Run from this folder:

```bash
NODE_PATH=$(npm root -g) node ../../_source/export.js source/hero_ssp.html hero_ssp_1920x1080.png
```
