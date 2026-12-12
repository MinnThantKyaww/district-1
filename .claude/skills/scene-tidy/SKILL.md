---
name: scene-tidy
description: Find and fix unrealistic creation errors in the Saigon 3D world and make the place tidy. Trees merging into each other, fences, walls, cars or buildings; trunks or canopies on roads; props floating or sunk; things overlapping or clipping through each other (ponds over roads, pavement over kerbs); roads that stop in nothing; stacked or duplicate objects; uneven, messy or cluttered placement. Use when the user says something "merges", "overlaps", "goes through", "is not tidy", "looks like an error or a mistake", shows a screenshot with clipping, or asks for a clean-up or an error check of an area.
---

# Scene tidy: find the error, fix it at the source, check it stayed fixed

This is the clean-up pass. It is not decoration: it removes things that look wrong. Do it after building, and before saying an area is finished. Read `docs/ART_DIRECTION.md` first; use `glasshouse-recipe` for planting and `threejs-hifi-polish` for rebuilding a weak asset.

## What counts as an error (look for these)
1. **Merging:** two trees whose trunks or root flares fuse; a trunk through a fence, kerb, wall, bench or lamp; a canopy cutting through a facade or sign; a tree standing in a carriageway or on a pavement joint.
2. **Overlap of flat things:** a pond, lawn, paving or plot lying over a road; two surfaces at the same height (flicker, "z-fighting"); a footpath running under a building.
3. **Floating or sunk:** props above the ground, under it, or half in a kerb; people, cars and bikes in walls or trees.
4. **Roads:** roads that stop in the grass, markings across junctions or through buildings, a kerb that breaks off, a road that is drawn twice.
5. **Duplicates:** the same object placed twice at one point (looks heavier or darker, costs triangles).
6. **Untidy rhythm:** trees, lamps or benches at random spacing along a line that should be regular; one row at three different kerb distances; a single dot of colour in a flat lawn; clutter in front of an entrance.
7. **Scale and style breaks:** a tree twice as tall as it should be; a neon colour; a texture that repeats in a visible grid.

## The method
1. **Scope.** Say which area (x and z range) and which views you will check. Fix only that area; list what you saw elsewhere and leave it.
2. **Scan with numbers, not only eyes.** The scans in `references/scans.md` run in the browser pane (`window.__w`). They are fast and find what a screenshot misses:
   - *road cover scan:* a ray dropped on points along every road, to find anything lying over or standing on a road;
   - *tree spacing scan:* upright tree-sized instanced things closer than a limit (default 2.4 m), and exact duplicates.
   Read the results as clues, not verdicts: a hit can be a lamp, a bush or a canopy at 4 m (overhanging a road is fine; a trunk on it is not).
3. **Look at each hit and at the screenshot the user gave.** Use `window.__w.look([x,y,z],[tx,ty,tz],fov)` and `document.body.classList.add('quiet')` (hides the UI). Check from eye height and from above. Sort the hits: **error** (fix), **fine** (say why), **not sure** (ask).
4. **Find the source.** Never patch by hiding or moving one instance in the scene. Find the code that placed it (`plants.js plant()`, `streets.js`, `decor.js`, `centralpark.js`, `riverwalk.js`, `bank.js`, `far.js trees()`) and fix the rule there.
5. **Fix with a rule, not a nudge.** Typical rules:
   - minimum spacing between trunks: reject a spot closer than about 1.3 times the crown radius, or 5 m for street trees;
   - keep-out tests before placing: `onRoad(x, z, pad)` in far.js, `inside(ring, x, z)`, the `inGalleria / inOpera / inCentral / inSkyled` helpers in `layout.js`, `inRiver`;
   - trees at a fixed kerb offset, spaced evenly along `walkLine(...)` with a small jitter (about 10 to 15%), not random;
   - give each fence, wall and kerb a clear gap from trunks (trunk radius plus 0.5 m);
   - for two flat layers keep a height step of at least 0.02 m, or use `polygonOffset` in the material;
   - shrink or move a hand-built plot (as done for the lotus ponds in `temple.js`) rather than moving a map road.
6. **Check it stayed fixed.** Re-run the same scan and the same screenshot. Run `npm run check` for the views that show the area, in day, sunset and night. Compare the triangle count; a tidy pass should not make the scene heavier.
7. **Log it.** Add a dated entry at the end of `PROGRESS.md`: what the error was, the rule you changed (file and function), what the scan said before and after, which views and lights you checked, and what is still untidy.

## Rules while fixing
- Do not delete things to hide an error unless it is a duplicate. Move or resize with a rule.
- Do not add far-field trees to fill a gap (the user said they make the scene heavy). Only river-bank trees and planting inside planned areas.
- Keep the frame rate: merge and instance; no per-frame work for static clean-ups.
- Ask before committing. Report plainly what was scanned, what was fixed, what was left, and what was not checked.

## Reporting
Tell the user in short plain words: the errors found (with places), what was changed, what the scans and screenshots show now, and what is still not tidy. End with one clear next step.
