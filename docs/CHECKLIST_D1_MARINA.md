# Checklist: Saigon Marina IFC / Grand Marina Saigon glass, 2026-12-22

Scope: the four Marina towers on the District 1 bank north of Ba Son bridge (marina.js), and how their glass looks. Out of scope: the riverfront stage, the plaza, the shapes of the towers.

References: web search only. VnExpress ("Marina Central Tower new symbol in HCMC center": a sleek square facade with stylised multi-level floors, sky gardens), BM Windows (façade contractor: stick system, vertical louvres on floors 54 and 55, a canopy slanted at 60°), Skyscraper Center (55 floors, about 240 m), the Saigon Marina IFC leasing page (double-layer heat-absorbing low-E glass). The photo pages could not be opened: this session's network blocks bmwindows.vn, vnexpress and tatlerasia. So the glass tint and how mirror-like it is are guesses (blue low-E glass, a strong reflection, as in the photos the code comments name).

Scores are for the glass look, judged from screenshots, not measured.

| | Tower | Glass now | Seen (light) | Score |
|---|---|---|---|---|
| [x] | Marina Central Tower (lead, 55 floors) | mirror blue panes, matte mullions; cream sky-garden ledges and podium terraces stay matte; the LED skin comes on from sunset | day, sunset, night: from across the river, eye height on the plaza, drone, podium close | 7 |
| [x] | Apartment tower 2 (47 floors) | deep navy glass between pale fins (0x2f4560, was 0x4a6e98), a softer mirror (dark glass reflects less) | day, sunset, night, close from below and from the river | 7 |
| [x] | Apartment tower 3 (52 floors) | same | day, sunset, night | 7 |
| [~] | Apartment tower (36 floors) | same | seen only behind the others | 6 |

## Fixes in this pass
- The Marina parts (cream slabs, planters, fins, crown, roofs) are merged into the same mesh as the glass. The mirror coating made them shiny, so now only blue vertical glass mirrors (a mask in the shader).

## Second pass (2026-12-22, later)
- Looked at six places in day, sunset and night: the stage and plaza, the podium terraces, the drone view of the site, the Waterfront corner, the road and quay north of the site, and the apartment towers from below (tmp/glass/marina-qa-6-views-day-sunset-night.png).
- Number scan of the site (x -300 to -40, z -330 to -20): the only sunk items are the quay piles and river props at the water line (y about -2.4, which is correct) and four light pools at -0.5 under the quay. The floating hits are window panes, ledges and lamp heads on walls, not props in the air. Nothing to move.
- Fixed: the apartment glass read pale grey-blue once mirrored. The photo notes in marina.js say near-black glass, so the panes are deep navy now, and dark glass gets a softer mirror (×0.3 to 1.0 by how blue it is). Before and after: tmp/glass/marina-apartment-glass-before-after.png.

## Marina Central Tower follow-up
- [x] Checked the [BM Windows elevation](https://bmwindows.vn/en/saigon-marina-ifc) and [night street photo](https://commons.wikimedia.org/wiki/File:Blue_Oblong.jpg). The first shows planted projecting terraces, the second shows five strong gold lines and blue vertical lighting around a dark upper band.
- [x] Restored a full-height tour composition. Split the metalwork, podium and door glazing away from the illuminated window shader. Checked the terrace profile, crown louvers and fountain approach.
- [x] Captured tour, river, crown, lobby and ground views in three moods, plus the festival sequence, under tmp/marina.
- [x] 2026-12-23: near-black glass, deep planted terraces, a lit lobby interior (layout guessed), roof plant room, sound towers standing on the ground, mirrored fountain, mown lawn. See the last PROGRESS.md entry.
- Remaining limits: the lobby layout is a guess. The glass uses skyline reflections without individual neighbouring towers. The red Vietnam display stays on throughout the night.
