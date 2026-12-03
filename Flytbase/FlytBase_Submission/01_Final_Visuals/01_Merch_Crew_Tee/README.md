# Merch for Security Service Providers: "Drone Shift" crew tee

Built for https://flytbase.com/industries/security-service-providers, whose audience is security service providers adding drones to their guard services.

## Idea
Every guard company has the same uniform: a dark tee with **SECURITY** across the back. This tee keeps that uniform and adds the newest member of the crew: a **drone lifting off from its dock**, and the line **DRONE SHIFT · 24/7**.

It gives a security manager something to wear on site with the crew. It's community-driven (the guard uniform everyone recognises), witty (night shift, day shift, drone shift) and clear about the product (dock, helipad, drone).

| Placement | Artwork | Source on the page |
|---|---|---|
| Back, 12 x 16 in | Drone and dock line art · SECURITY · orange rule · DRONE SHIFT · 24/7 | "Automated missions execute 24/7" |
| Sleeve | PATROL LOG: AUTOMATED | "Manual patrol logs to automated documentation" |
| Front, left chest | Official FlytBase logo (logo kit, unmodified) | |

## Files
| File | What it is |
|---|---|
| `crew_tee_mockup_flat_vector_1920x1080.png` | **Design 1, flat vector mockup**: flat fills, no gradients or textures. Back and front tees at equal size |
| `crew_tee_mockup_3d_1920x1080.png` | **Design 2, 3D mockup**: tees on hangers. Fabric lit from a height map (chest volume, drape folds, sleeve creases), with the print displaced to follow the cloth |
| `merch/crew_tee_back.svg` | Back print, 2 inks (off-white `#F0F0F0` + Signal Orange `#D95B28`), text outlined, transparent |
| `merch/crew_tee_back_1color.svg` | One-colour version |
| `merch/crew_tee_sleeve.svg`, `merch/crew_tee_front_logo.svg` | Sleeve line and front logo |
| `source/make_crew_tee.js` | Print generator |
| `source/crew_tee_mockup_flat.html`, `source/crew_tee_mockup_3d.html`, `source/tee_heightmap.svg/.png` | Mockups and the fabric height map |

## v2: proportion
The drone and dock illustration is scaled to exactly the width of the SECURITY wordmark (scale = wordmark width / 590), and the drone sits closer to the dock. Image and text now read as one balanced lockup. v1 is in `02_Explorations/05_Crew_Tee_v1/ssp_crew_tee_v1_unbalanced_discarded.png`.
In both mockups, the headline, the two tees (equal size) and the labels share one grid.

## Brand
FlytBase core kit: charcoal tee, off-white, and Signal Orange as the only accent. Geist (SECURITY), Geist Mono (labels) and Lora (mockup headline, one italic word). The logo is never redrawn. The front logo is full colour, as a separate print or embroidery.
