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
- Side streets inland of Tôn Đức Thắng.
