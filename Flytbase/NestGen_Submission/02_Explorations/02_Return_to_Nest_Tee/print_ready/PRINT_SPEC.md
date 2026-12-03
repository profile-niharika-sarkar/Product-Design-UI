# Print spec: NestGen "Return to nest" tee

Garment: black cotton crew-neck tee. Method: **DTG** (direct-to-garment), because the NestGen mark has gradients.

| File | Placement | Size | Pixels |
|---|---|---|---|
| `NestGen_tee_back_12x16in_300dpi.psd` | Back, centred, top of the artwork about 3 in below the collar seam | 12 x 16 in | 3600 x 4800 |
| `NestGen_tee_front_4x4in_300dpi.psd` | Wearer's left chest, about 3.5 in below the shoulder seam, centred about 4 in from the centre front | 4 x 4 in | 1200 x 1200 |
| `NestGen_tee_sleeve_4x0.45in_300dpi.psd` | Wearer's right sleeve, parallel to the hem, about 1 in above it | 4 x 0.45 in | 1200 x 135 |

The matching `.png` files are flattened, transparent 300 dpi versions for printers that don't take PSD.

## File setup
- 300 PPI, RGB, 8-bit, transparent background, sRGB (untagged). If Photoshop asks on open, assign **sRGB IEC61966-2.1**.
- Every element sits on its own named layer, in groups: **Flight path** (orange, violet, blue, takeoff ring), **Logo**, **Type (outlined)**.
- All type is converted to outlines, so no fonts are needed.
- **Tee colour reference** (bottom layer) is a black fill for previewing only. **Keep it hidden when printing**, or the black fill will print as an ink block.

## Colours
| Use | Hex |
|---|---|
| Path, takeoff ring, "nest", "SINCE 2022" | Orange `#F3950D` |
| Path | Violet `#A21CF0` |
| Path | Blue `#1E83EC` |
| Type | White `#FFFFFF` (needs a white underbase on black) |
| Logo | Official NestGen mark, full-colour gradient. **Do not recolour or redraw it** |

## Checks before printing
- [ ] Tee colour reference layer hidden
- [ ] White underbase on for all artwork
- [ ] Logo use approved by the NestGen team
- [ ] Print a strike-off (test print) on the actual garment blank before the full run
