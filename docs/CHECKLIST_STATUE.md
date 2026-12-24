# Area QA: around the Trần Hưng Đạo statue (2026-12-17)

Scope: a 75 m circle round the statue at (-327, 520): the half-round plaza, its pool and hedge beds, the river-side strip and the ring road. Out of scope: the towers (Bitexco, Vietcombank, Hilton, Sunwah), the Bạch Đằng quay beyond the road, and anything outside the circle.

How it was checked: scripted scans on the live scene (object data and ray drops, no rendering). Nothing was looked at in a picture. The cloud container has no GPU, so the city could not be drawn there. Look scores (1 to 10) were therefore NOT given.

## Scans (circle r = 75 m)
- [x] Tree spacing: 0 close pairs, 0 duplicates.
- [x] Sunk instances (below -0.45 m): 0.
- [x] Floating small instances: 333 hits, mostly 18-instance sets at y 2.7 to 3.3 beside the statue (x -323, z 517 to 523). Checked 2026-12-20 by eye and with a ray down from each: they are the flower wreaths, urns and shrubs on the statue's stepped pedestal, 0.01 to 0.11 m above the stone. Not floating.
- [x] Road cover (247 sample points on the map roads): 1 hit, three sets of low shrubs (0.6 to 1.0 m, 32 instances in all) at about (-293, 540) on the line of service road 874. Checked 2026-12-20 in pictures (eye height and high): they stand on the grass strip beside the station's bollard path, which is where the built road is; the map line runs a little off it. Not on a road, left as is.
- [x] Console: no errors on load.

## Flicker (two flat layers within 12 mm)
- [x] FIXED: the grey key-pattern bands on the plaza (y 0.268) lay only 8 mm above the paving disc (y 0.26) with no depth offset, so they could shimmer from the drone view. The flat layers now carry a polygon offset (`src/city/circletowers.js`, the `layers` loop).
- [~] The ground (y 0.03) against the white road layer (y 0.022, offset -1/-1): 8 mm apart, 580 sample points. The road layer already has an offset, so it was left alone.
- [~] Hedge shrubs against the hedge base meshes (crossing, not flat): fine.

## Known and left
- ~~Low shrubs on service road 874 at (-293, 540)~~: checked 2026-12-20, they are on grass beside the path, not on the road.
- Not checked: eye-height and drone pictures in day, sunset and night, signs, the figure and its relief panels, fps. Headless fps from the cloud would not mean anything.

# Fronts round the statue and the harbour walk (2026-12-24)
Judged from pictures at eye height (headless browser), not measured.
- [x] Vietcombank Tower, Hilton, Melinh Point, Renaissance: day, sunset, night (the last door and sign fixes: day and night)
- [x] The Myst, Hotel Grand Saigon: day, night
- [x] Bạch Đằng gate and path, café end: day, night
- [x] River walk, wharf, motorbike park: day (wharf also night and sunset earlier the same day)
- [~] Hilton back wing and market fronts are plain; shop pictures repeat; far blocks are simple boxes
