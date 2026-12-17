# Checklist: District 1 bank, Saigon Marina to Renaissance Riverside (2026-12-15)

Scope: the river side and the fronts of the buildings facing it, north (z -153) to south (z 626). Sides, backs and the inland blocks are out of scope (see Later).
Legend: [x] looked at and good, [~] good with a note, [ ] open. "Seen" = the view and light I actually looked at.

## Places, north to south
- [x] Saigon Marina IFC and fireworks stage (x -132, z -153). Polished: the three residential towers rebuilt with fins, corner columns and stepped crowns from 3 real photos (look score 5 to 7). Seen: aerial day and night, eye height day and night. Stage, LED wall, speakers, truss, seating steps and the blue pavilion read well. The stage and tower positions are my reading of satellite photos (no usable photos found).
- [x] Starbucks Waterfront and the Ba Son ramp area (x -207, z -65). Seen: aerial day. Ramp, kerbs, steps and stairs clean.
- [x] Le Meridien tower and its front garden (x -251, z -12). Seen: aerial day and night. Lit windows read well.
- [x] The Nexus tower and Nexus Square (x -259, z 42). Seen: eye height day and night, aerial. Ring sculpture, name wall, planters, columns good. At night the tower is a red LED wall (judged OK, flag colours).
- [x] Tôn Đức Thắng row (x -230, z 139): Every Half Coffee Roasters, office shopfronts. Seen: aerial day. Every Half updated 2026-12-17. Sign clear at eye height in day, sunset and night via ?view=everyhalf.
- [x] Lotte Hotel Saigon and its pool terrace (x -258, z 116). Seen: aerial day and night, pool terrace from above. Pools, paving, parasols clean. At night the tower reads orange-pink (warm wash), left.
- [x] Bạch Đằng waterbus station, pier and boats (x -253, z 528). Seen: aerial day and night, eye height on the pier day. Waterbuses, railings, parasols good.
- [x] River wall, promenade rail and trees from Nexus to Bạch Đằng. Seen: aerial day and night.
- [x] Ho Chi Minh statue plaza and its parked-bike lot (x -327, z 520). Seen: eye height day and night. Bikes and lit arches good.
- [~] Hilton Saigon (x -415, z 546). Seen: eye height day and night. Black glass tower with its name; the front is a simple match (no Street View photo to compare).
- [x] Vietcombank Tower (x -436, z 478). Seen: aerial day.
- [x] Mê Linh Point (x -404, z 606). Rebuilt earlier from the owner's Street View. Seen earlier today.
- [~] Renaissance Riverside (x -356, z 626). Seen: eye height day and night (from the park). Cream tower on a rose base with arched shop windows, yellow-lit arches at night. Bing image search gave no usable front photo, so I could not match it more closely. Open: needs a Street View front photo.

## Machine checks
- [x] `npm run check` (11 views, day, sunset, night): 33 screenshots, no console errors; fps 34 to 60, bridge 40 to 44, bird 34 to 37 (headless).
- [x] `npm run check` on the District 1 views d1walk, d1bank, d1north, d1wall (day, sunset, night): 12 screenshots, no console errors; fps 35 to 60. d1walk is the heaviest (4.9k draws, 31M tris).

## Scans (x -540..-120, z -170..650)
- [x] Road cover: 1,862 points on roads, 25 hits. Hits at 4 to 6 m are tree canopies (fine). Low hits (0.6 to 1.0 m) are the Lotte forecourt fountain and hedges on a service road, and parked bikes at Bạch Đằng. No trunk, wall or post on a carriageway.
- [x] Trees fused: 103 pairs closer than 2.4 m and 49 exact duplicates, but they are leaf clouds placed inside building footprints (a ray dropped on them hits a building roof at 60 m), so they are invisible. Wasteful, not wrong to look at. Not changed.
- [x] Flicker: 792 rays on the river strip, 22 pairs within 12 mm, 7 with the same depth offset, all in the Lotte pool terrace paving (three flat layers at 0.32 to 0.33 m). I looked at the terrace from above: no visible flicker.
- [x] Sunk props: the instances below -0.45 m are the river islet plants (on the slope into the water), the quay-wall bank plants and under-ground footings of the Tôn Đức Thắng row. None visible.

## Not covered
- Eye height at night for the Marina's far side, Lotte, Hilton and Vietcombank (aerial only).
- The scans cannot see road edges, footways under buildings, kerb ends or two hand-built places clipping each other.
- fps is from a headless browser and swings with machine load.

## Later (out of this pass)
- Sides and backs of the buildings, the inland blocks, and the tree clouds hidden inside buildings (remove them at the source to save draw calls).
- Renaissance and Hilton fronts, when a Street View photo is available.

## Look scores (judged from screenshots, not measured; error checks above do not cover this)
Bạch Đằng station 7, Marina stage 7, Lotte pool terrace 7, Nexus 6, statue plaza 6, Lotte tower 5, Le Meridien 5, Renaissance 5, Hilton 4, Tôn Đức Thắng row 4. Vietcombank and Mê Linh Point not scored. Under 6 = rebuild list: Hilton, Tôn Đức Thắng row, Lotte tower, Le Meridien, Renaissance.

## Marina second pass (2026-12-15)
- [x] Quay LED line: steady ribbon at night (wider strips).
- [x] Stage terraces and lawn strips: planted, warmer stone.
- [x] Lead icon tower: fine dark mullion grid and deeper blue glass added from 3 photos (two day views and a render).
- Look score Marina now about 7.

## Le Meridien and Waterfront (2026-12-15)
- [x] Le Meridien: wing, floor lines and white pod added from photos and Google Maps (look score 5 to 7). Night close up not looked at.
- [~] Waterfront / Starbucks corner: curved road-side podium matches the satellite; the Starbucks corner is plain and sits under the Ba Son ramp (look score 5).
- [x] Waterfront base wall: blank dark wall replaced by a glazed shop front with dado, mullions and lit bays (guess pattern, no photo). Starbucks corner look score now about 6.
- [x] Starbucks Waterfront shop removed (user request; it was an error behind the tower base). Waterfront corner now a clean glazed base with planters.
- [x] Ba Son ramp underside: green mossy marbling removed (concrete grain 0.28 to 0.1). Night soffit not re-looked at.
- [x] Waterfront south corner (user screenshots): floating rail, steps onto the lawn and bare navy wall fixed with a stone-clad base. Dark joint strips and the night look not re-checked.
- [x] Night view Marina twins, Le Meridien, Waterfront: glare and pink windows fixed with a calm warm window style (`glassMaterial(true)`). Nexus and Lotte at night not looked at yet.
