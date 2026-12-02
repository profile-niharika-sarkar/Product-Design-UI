# LinkedIn creative: Site Security (Security Service Providers)

| File | What it is |
|---|---|
| `linkedin_ssp_1920x1080.png` | Static post, 16:9 (the loop's final frame) |
| `linkedin_ssp_motion_6s_1920x1080.mp4` | Motion post: 6 s seamless loop, H.264, 30 fps, 1920x1080 |
| `source/linkedin_ssp.html` | Source. Open it to play the loop, or add `?t=<seconds>` for a single frame |

## Idea
The campaign line from the crew tee, **"Night shift. Day shift. *Drone* shift"**, next to the product (a drone lifting off its dock toward a fence alarm) and the hero's 90-second tick timeline. The tee, the hero and the post read as one campaign.

## Motion beats (6 s loop)
| Time | What happens |
|---|---|
| 0.0-0.9 s | Alarm ring pulses on the fence (status red). 00:00 Alarm |
| 0.8-3.6 s | Ticks fill one per second in Signal Orange. The clock counts 00:00 → 01:30 "Launching" |
| 2.0-2.6 s | Dock lids slide open |
| 2.4-3.6 s | Drone lifts off the pad, rotors spinning. Lands on 01:30 "Airborne" |
| 3.6-6.0 s | Flight path to the alarm draws in. Hold (brand motion rule: reveal, then hold) |

## Legibility
All text is 52px or larger at 1920 wide, so it stays at least 16px on a 600px mobile feed.

## Caption (40 words)
> Night shift. Day shift. Drone shift. Connect your client sensors once, and when an alarm trips, a docked drone launches on its own and streams live video to your operations center. From alarm to drone flight in 90 seconds. Book a demo.

## Rebuild
Render 180 frames by calling `render(t)` (see the commit history for the script), then:

```bash
ffmpeg -framerate 30 -i f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 18 linkedin_ssp_motion_6s_1920x1080.mp4
```
