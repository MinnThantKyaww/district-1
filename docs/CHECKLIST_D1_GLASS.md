# Checklist: glass on the District 1 side, 2026-12-22

Scope: the glass of the D1 buildings in the main area (Ba Son to Bitexco along Tôn Đức Thắng and round Công trường Mê Linh). Out of scope: building shapes and placement.
References: web search text only, because the photo pages are blocked by this session's network:
- Vietcombank Tower: Pelli Clarke Pelli, 206 m, 35 floors, sun shading over the vision glass (Wikipedia, e-architect)
- Hilton Saigon: unitized façade with triple low-E glass (BM Windows)
- The Nexus: unitized façade, Viracon glass (BM Windows, Cushman & Wakefield)
- Marina Central Tower: double-layer low-E glass (see CHECKLIST_D1_MARINA.md)
Scores are for the glass look only, judged from screenshots.

| | Building | Glass now | Seen (light) | Score |
|---|---|---|---|---|
| [x] | Saigon Marina IFC, 4 towers | mirror, frames and terraces matte | day, sunset, night | 7 |
| [x] | The Nexus, Le Meridien, The Waterfront | mirror (shared tower glass) | Nexus from the street: day, sunset, night | 7 |
| [x] | Vietcombank Tower | mirror blue glass between cream stone piers (the pale look is its real stone piers) | from the statue and from below: day, sunset, night | 7 |
| [x] | Hilton Saigon | was near-black dark metal, now blue mirror glass | from the statue and close: day, sunset, night | 7 |
| [x] | Melinh Point, Renaissance Riverside | windows now mirror glass | crossing and above: day, sunset, night | 6 |
| [x] | The Myst, Hotel Grand Saigon | windows now mirror glass | close from the street: day, sunset, night | 6 |
| [x] | Bitexco and the towers behind | shared tower glass, mirror | from the river: day, sunset, night | 6 |
| [x] | Lotte Hotel | cream stone slab; only its dark glass bits use the tower glass | not re-shot | n/a |
| [x] | The Landmark (Tôn Đức Thắng row) | tan block with window bands, not a glass tower, left as is | day, sunset, night | 5 (the building itself is plain, not the glass) |
|  | ↳ 2026-12-22: the sides and back now carry the frame (slab edge every floor, glass bands, piers every ~8 m) instead of a plain blue-grey box | from both street corners and above: day, night | 6 |

## Fixes in this pass
- Hilton, Melinh Point, Renaissance, The Myst and Grand Saigon used a dark metal as their glass (MeshStandardMaterial, metalness about 0.65), which three.js lit without their own reflection. They now use coatedGlass.
- The shared tower glass now tests "is it glass" by colour ratio (blue more than 1.4 × red), so dark navy glass counts too.

## Known and left
- No real photos compared (blocked here).
- The Landmark block looks plain (its shape, not its glass): rebuild later.
- Far towers with plain window pictures stay matte.
- Fixed: the window glass of the generic street fronts (facades.js) now takes the mirror map at strength 2.0.
- The Myst's tall arch glass shows the night window-light grid as big squares (lightWindows cell size); a small tweak for later.
