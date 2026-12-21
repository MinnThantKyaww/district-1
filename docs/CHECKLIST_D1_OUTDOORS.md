# District 1 outdoor route | 20 December 2026

From the Ba Son bridge landing on Tôn Đức Thắng south to the Bạch Đằng landing (Hàm Nghi), with the paths round Mê Linh Square, the Trần Hưng Đạo statue and the park loop. Buildings were not part of this pass. Tested in the full city (headless Chromium, 1280 × 720), traffic and walking people hidden during the rides so they could not block the test.

Routes are the OpenStreetMap lines from `public/data/bason.json` (way numbers below). Rides use the real Play code (`player.update`), with a test autopilot: the bike steers with A/D toward a point 9 m ahead at about 29 km/h; the walker walks (Shift) toward a point 4 m ahead.

| Route | Ways | Length | Ground (every 1 m) | Ride or walk |
| --- | --- | ---: | --- | --- |
| Tôn Đức Thắng southbound, bike | 1762, 980, 491, 246, 256, 1723, 149 | 1131 m | 0.30-0.34 m, no hole, no step | End to end: 0 stops, 0 bumps, 0 falls, 0 rescues |
| Tôn Đức Thắng northbound, bike | 238, 230, 895, 899, 979 | 1173 m | 0.30-0.35 m, no hole, no step | End to end: 0 stops, 0 bumps, 0 falls, 0 rescues |
| Riverside footway, walk | 937 (reversed), 947 | 1140 m | 0-0.5 m, 3 kerb steps at crossings | Before: 8 stops. After the step-round fix: 1 (see below) |
| Inner footway, walk | 897 (reversed) | 499 m | 0-0.45 m, 5 kerb steps | End to end, 0 stops |
| Statue loop, walk | 591 | 240 m | 0.2-0.87 m (plaza steps) | End to end, 0 stops |
| Mê Linh path, walk | 948 | 68 m | 0.16-0.28 m | End to end, 0 stops |
| Statue link, walk | 594 | 104 m | 0.2-0.77 m (plaza steps) | End to end, 0 stops |
| Park loop, walk | 1076 | 375 m | 0.2-0.7 m | End to end, 0 stops |

## What the stops were

All 8 walking stops were thin things standing on the mapped footway line, which runs along the kerb edge or the verge, not down the middle of the paved walk. Pictures at each one (eye height, day):

| Spot | Thing | Verdict |
| --- | --- | --- |
| -235, 225 | young staked tree in the grass verge | right; the paved walk beside it is clear |
| -299, 533 | street sign post at the kerb | right |
| -320, 803 / 816 / 831 | lamp posts on the kerb line, Bến Bạch Đằng park | right |
| -325.5, 861 / 867 | street trees in the narrow footway | right (Saigon trees stand in the footway); the walk passes on the grass |
| -337.5, 1008 | sign post at the crossing to the Bạch Đằng landing | right |

## Changed

- `src/city/player.js`: on foot, when the next step is blocked, the walker now tries the step turned 20, 40 and 60 degrees either way before sliding along the wall (the bike already did this). A wall met head on still stops you. Riverside walk stops: 8 to 1. The last one is a tree trunk dead centre on the mapped line, walked straight into by the test; a player steers round it.
- `src/city/bachdang.js`: the hedge row along the kerb of Bến Bạch Đằng park (z 796-850) stood straight on the paving. It now stands in three narrow edged beds (grey coping, cream lip, turf), broken at each lamp, like the park's crescent beds. Seen at eye height in day, sunset and night and from above in day. The bed style follows the park's own beds; not checked against a photo of the real strip (guess).

## Not covered

- Moving traffic and walking people (hidden in the rides on purpose).
- Desktop frame rate (headless numbers mean nothing here).
- Building fronts (next: the weakest, from the 2026-12-15 checklist: Hilton and the Tôn Đức Thắng row 4/10).
- Side streets inland of Tôn Đức Thắng: done below.

## Side streets and footways | 20 December 2026

Every other mapped way on the District 1 side between x -560 and -120, z -300 and 1060 (OpenStreetMap service roads, residential streets, footways and pedestrian ways; Tôn Đức Thắng and the routes above left out): 116 bike rides (9880 m) and 34 walks (2381 m), same autopilot, full city, day. 134 went end to end with no stop. 0 console errors.

The other 16, each looked at in two pictures (eye height and from above, `tmp/run/d1s-*.png`, not in git):

| Spot | Route | What stops you | Verdict |
| --- | --- | --- | --- |
| -288, 543 | footway past the Bạch Đằng station forecourt | two parked cars that were plain boxes, standing on the footway | **fixed** |
| -289.5, 565 | same footway, further south | a flower totem's plinth half on the footway | **fixed** |
| -254, 525 | footway over the station plaza | café tables and umbrellas | right |
| -323, 903 | riverside promenade | bench and planter | right |
| -335, 1027 | riverside walk to the landing | stone seats, a post | right |
| -290, 906 / -298, 1000 / -299, 1014 | footways out over the river (Pier 3 pontoon, the wooden jetty) | the mapped line starts in the water; the pontoon and the jetty are reached by their own gangway and landing | right |
| -249, 135 / -262, 110 / -271, 105 / -237, 93 | parking aisles drawn through a fountain garden | the hedge ring and wall (0.8 m) | right: no driveway into the garden |
| -287, 522 / -291, 589 | station paths | the north totem, stone blocks on the grass (you go round) | right |
| -150, -108 / -127, -187 | footways at the Marina | a bench, a raised flower bed | right |
| -265, 192 | pedestrian way by an office front | a street tree in the paving (you go round) | right |
| -281, 172 / -243, 51 / -403, 486 | parking aisles and drop-offs inside building plots | a palm in the courtyard, porch columns, low planter walls | right |
| -281, 182 / -253, -46 / -435, -178 / -373, -218 / -475, 849 / -500, 826 | service roads, an alley and a footway loop | a building stands on the mapped line | **open, building** (not part of this pass) |

### Changed

- `src/city/bachdang.js`, station forecourt: the two parked cars were boxes (a white block with a dark glass block on top) standing across the mapped footway. They are now the real sedan and SUV models from the traffic (`cars.js`), white and silver, parked nose-in towards the hall between the fan palms, clear of the footway. The south flower totem moved 2.2 m east, onto the grass beside the footway.
- Re-test: the footway past the forecourt (way 944) now goes end to end with no stop and no step (it stopped at the first car, then climbed the totem plinth); ways 874, 939, 941 still clean. Pictures in day and night: `tmp/run/d1fix-grid.png`.

### Not covered

- Buildings standing on mapped service roads, an alley and a footway loop (six spots in the table): building placement, left out on the owner's word.
- Moving traffic and people, desktop frame rate.

## Scene-tidy scans and evening light | 20 December 2026

Area x -560 to -120, z -300 to 1060 (the District 1 side), full city, day. Buildings left out.

| Scan | Raw hits | After sorting | Result |
| --- | ---: | --- | --- |
| Road cover: the top surface over 4,376 points, every 5 m along every mapped road and footway | 38 | bridge deck and canopies 4-6 m up, the Pier 3 pontoon, the statue plaza steps, hedges round a garden, building podiums | no error |
| Things standing on a road (instances whose foot is inside a road edge by 1.5 m, footways 0.4 m) | 674 | Hàm Nghi's planted median (real), verge shrubs and trees on Tôn Đức Thắng, park shrubs along footways that wind off the mapped line, the Ba Son ramp's railings | no error |
| Trees closer than 2.4 m, and exact duplicates | 843 / 320 | all are shop-front bays of buildings (3 m wide, 3.8 m tall), plus trees already switched off under slabs and the bridge (see note) | no tree error |
| Props floating or sunk | 768 | awnings and shutters (building parts), leaf crowns, parked motorbikes measured against the road under a raised lot | no error (bikes looked at: wheels on the ground) |

Note: trees switched off by `treefix.js` (scale 0) read back as full size at their group's centre, because `Matrix4.decompose` returns scale 1 for a matrix with no volume. They are invisible in the scene; scans must skip instances whose matrix determinant is 0.

Evening (sunset) light, 10 views: d1walk, d1bank, d1north, melinhcrossing, wharfgate, everyhalf, ferrywalk, harbourstreet, quayfront, kimngan. Warm sky and light in all, nothing black or blown out, 0 console errors. Pictures: `tmp/run/d1sun-grid.png` (not in git).

### Still not covered
- Moving traffic with the rider: in the headless test the traffic does not move, so cars only stand still in the way. Needs a real computer.
- Desktop frame rate.
- The six building spots in the table above.

## Open items closed (2026-12-20, third pass)
- [x] Statue "floating" sets: flower wreaths, urns and shrubs on the stepped pedestal, 0.01 to 0.11 m above the stone (ray down from each, and a picture). Fine.
- [x] Shrubs on service road 874 at (-293, 540): on the grass strip beside the station's bollard path (pictures at eye height and from above). The map line runs a little off the built path. Fine.
- [x] Benches: the 249 "benches that only block in the middle" from the earlier scan were the seats on the moving tour buses (they move, so they are left out of collision on purpose). The District 1 benches you can walk to are built as solid meshes and block along their whole length. No bench problem.
- [x] FIXED, `src/city/player.js` (`meshGrid`, posts): a thin prop turned at an angle (a lamp post with an arm, a barrier or bench following the river) was measured with its map-aligned box, looked too wide, and so blocked nothing at all. It is now measured along its own sides. Low long props (under 1.6 m, more than 2.2 times as long as wide, over 1 m long) block along their whole length with a row of circles; tall ones (lamps) keep one circle at the pole, so the path under a lamp's arm stays open.
- Re-test (full city, day): the 7 walk routes this touches (riverside, inner footway, park loop, 784, 1251, 1269, 2022) are back to the earlier result: only the known tree trunk on the riverside footway line stops the walker. 0 console errors. A first try that also made lamps block along their arms stopped the riverside walk 15 times; that is why tall props keep a single circle.
- Not shown: the long-side rule on a real District 1 prop. The only low long props found (red barriers at (-227, 140) and (-220, 142)) stand on the raised bridge ramp, where props do not collide (posts are only made for things standing at ground level, y -0.6 to 0.6). District 2 routes were not re-run after this change.


## Area check: night look, flicker scan, look scores (2026-12-20, fourth pass, `1-area-qa`)
Outdoor only; buildings out of scope (the owner's call). Full city, headless Chromium without a GPU, 0 console errors in every run.

### Flicker scan (upward faces of different meshes within 12 mm at the same 1 m cell, same polygon offset, x -560..-120, z -300..1060)
- First run counted downward faces too: 302 pairs, nearly all the bottoms of buildings and kerbs sitting on the ground (hidden). Upward faces only: 53 pairs.
- [x] FIXED, `src/city/bachdang.js`: the open lawn by the station gate (top 0.16) lay exactly level with the forecourt paving (top 0.16) over about 28 m², so the two fought. The lawn now stands 3 cm proud (top 0.19), clear of the paving and of the 0.172 path stones.
- [~] The Marina's layered paving (inlays 5 to 10 mm apart at 0.15 to 0.17) and the inset lawn beds on the south promenade (6 mm above the walk): no shimmer in pictures from eye height, from 30 m and from about 300 m away. With the camera's near plane at 1 m, layers this close can shimmer from far drone heights; left, noted.
- [x] Not faults: bottoms of solid kerbs on the statue forecourt (hidden under the kerb), near and far copies of boats and buildings (one shows at a time), the big ground under the paving.

### Fixed in this pass
- [x] The `d1walk` view ("eye height on the District 1 promenade") stood inside the speed ferry terminal built after it, so it showed a dark ceiling. Moved to (-306, 1.7, 770) beside the terminal, looking north along the promenade (`src/city/main.js`). Looked at in day and night.
- [x] Station wharf tents (`src/city/bachdang.js`, `wharf`): the three white pagoda tents were bare pyramids. They now have a valance skirt under the eaves with a grey hem and a finial on top, like real event tents (a guess: no photo of these tents could be opened). Looked at in day and night.

### Look scores (judged from screenshots, not measured)
| Place (view) | Lights seen | Score | Note |
|---|---|---|---|
| Tôn Đức Thắng at eye height (tdtLow) and from above (tdtHigh) | night | 6 | road light reads as soft bands, lamps and trees in rhythm |
| D1 promenade by the speed ferry terminal (d1walk, new spot) | day, night | 6 | lawn islands, planters, lamps, terminal sign |
| D1 lawns by the promenade (d1bank) | night | 6 | |
| Quay and river at the north end (d1north) | night | 6 | |
| Mê Linh crossing (melinhcrossing) | night | 6 | a bus stood in the frame (traffic) |
| Wharf gate promenade (wharfgate) | day, sunset, night | 7 | gate rebuilt 2026-12-21: bougainvillea arch on planter-piers, paver ramp with granite kerbs, verge beds, herringbone runner, fairy lights and lantern at night (all added, not real); still: plain render piers, leaves a little lime in close sun |
| Ferry walk (ferrywalk) | night | 7 | |
| Along the quay to Khánh Hội (harbourstreet) | night | 6 | |
| Timber walkway at the landing (quayfront) | night | 6 | |
| Kim Ngân street (kimngan) | night | 6 | |
| Mê Linh Square from above (melinhfront) | night | 6 | dim at night |
| Bạch Đằng station wharf (stationLow) | day, sunset, night | 6 | beauty pass 2026-12-21: string lights tent to tent and to the river lamps, magenta bougainvillea in the flag planters, frangipani bowls |

Rebuild list (under 6): none left after the beauty pass of 2026-12-21 (station wharf deck and wharf gate promenade, both 5 → 6).

### Not looked at in this pass
Sunset (done in the third pass), moving traffic, desktop frame rate, the far drone views at full resolution for shimmer.
