# FlytBase design assignment: Track A, Site Security

Campaign line: **"From alarm to drone flight in 90 seconds"**, made for the Security Service Providers page.

## Final set
| # | Deliverable | Main file | Also in the folder |
|---|---|---|---|
| 1 | Merch: "Drone Shift" crew tee | `01_Final_Visuals/01_Merch_Crew_Tee/crew_tee_mockup_flat_vector_1920x1080.png` and `crew_tee_mockup_3d_1920x1080.png` | Print SVGs in `merch/`, layered PSDs in `psd/`, sources |
| 2 | Landing page hero | `01_Final_Visuals/02_Landing_Hero/hero_ssp_1920x1080.png` | Layered PSD, source |
| 3 | LinkedIn post | `01_Final_Visuals/03_LinkedIn_Post/linkedin_ssp_1920x1080.png` and `linkedin_ssp_motion_6s_1920x1080.mp4` | Layered PSD, source |

Each final folder has its own README with the idea, copy and rebuild commands.

## Folder guide
| Folder / file | What's in it |
|---|---|
| `brief.md` | Core idea, proof points with sources, design system and decisions log |
| `process_log.md` | Every agent run: prompt, output and my decision |
| `00_research/` | One-page insight sheet and the six source URLs |
| `01_Final_Visuals/` | The three final deliverables above |
| `02_Explorations/` | Every discarded or replaced direction, numbered in the order it happened |
| `03_AI_Screenshots/` | Raw AI outputs: critic rounds 1 and 2, image and video prompts |
| `04_Loom/` | The Loom script (`loom_script.md`) with its recording checklist |
| `_source/` | Shared build files: brand tokens (`assets/brand.css`), OFL fonts, official logo SVGs, `export.js` (HTML to PNG) and `make_layered_psd.js` + `psd_jobs.json` (layered PSDs for both submissions) |

## Before sending
- [ ] Add screenshots of the AI session (research, concept table, critic verdicts) as PNGs in `03_AI_Screenshots/`
- [ ] Record the Loom from `04_Loom/loom_script.md` and save the link in `04_Loom/loom_link.txt`
- [ ] Upload this folder to Google Drive as-is
- [ ] Set sharing to "Anyone with the link can view" and test the link in an incognito window

Open brand questions to raise in the Loom: alarms use the kit's `error` red (the kit reserves it for validation), and logo clear space and minimum size aren't in the kit (the defaults used are in `brief.md`).
