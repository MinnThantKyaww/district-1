# District 1: Saigon / Thủ Thiêm 3D world around Ba Son bridge

Three.js + Vite, plain JavaScript. Most code is in `src/city/`, one file per place or thing. 1 unit = 1 m, x = east, z = south, land y = 0, river y = -2.5.

## Read first
1. `docs/ART_DIRECTION.md`: the standing art rules (premium stylised realism, not low-poly, no "AI slop", no Chinese-style motifs).
2. `PROGRESS.md`: "START HERE" at the top, then the newest notes at the end.
3. For any polish or "make it real" request, use the `1-hifi-polish` skill (`.claude/skills/`).
   Also in `.claude/skills/` (from Meng To's MIT skills): `3d-harbour-water` for the river and quays, `3d-sky-rays` for sun shafts, `3d-modular-buildings` for facades.
4. `docs/PERFORMANCE.md`: before any speed work. The main area (about 600 m around Ba Son bridge) keeps full quality in every mode; only far-away things may be simplified. Desktop only, no phone version.

## Working rules
- **Beauty first, on every generation.** Use the `1-hifi-polish` skill (Part B, beauty first; Part C, planted places) for everything built or changed: keep it recognisable (place, shape, names), then make it prettier than real.
- **Research first, every time, and look at the photos.** Search online for everything you build or change (also statues, props, plants): open real photos in the browser pane, look at 3 or more angles, write down what you saw, and compare your screenshot to them before saying done. Text from a search result is not enough. Check the real place on Google Maps satellite, Street View and photos before building. Photos are reference only, never textures. Say which parts are guesses.
- **Rebuild, don't decorate.** Fix placement, then silhouette and construction, then materials and light. A box with a texture is still a box.
- **Ask first** before downloading any file (name, source, size), before spending paid credits, and before committing. Never paste API keys into chat.
- Leave real phone numbers and websites off signs. List real brand names used.
- Do not solve CAPTCHAs or sign in for the user.
- Use shared materials from `src/city/materials.js` (`MAT.*`) before making new ones. Add no new npm dependencies without asking.
- Guard merges: `mergeGeometries([])` crashes the whole scene.
- Heavy repeated models (over about 1,000 triangles, drawn many times) need a far copy: `farCopy(im)` for still ones, `lighterGeometry(geo)` for moving ones (both in `src/city/kit.js`).
- Desktop only: no phone or touch layout is needed (the user's call, 2026-12-18).
- Keep the frame rate. The drone view runs at about 30 fps; instance and merge repeats. Speed work follows `docs/PERFORMANCE.md`.

## Check every change
- After each code edit, a hook runs `vite build` and reports errors.
- Run `npm run check` before saying a change is done. It builds, opens the main views in Day, Sunset and Night in headless Chrome, saves screenshots to `tmp/check/`, and fails on console errors or low fps. Look at the screenshots yourself.
- `npm run profile -- --view=drone` lists the meshes that cost the most triangles in a view.
- `npm run check -- --views=opera,drone --lights=day` checks only some views. The view names are in `VIEWS` in `src/city/main.js`.
- In the browser, `window.__w.look([x,y,z], [tx,ty,tz], fov)` moves the camera; `?view=<name>&light=day|sunset|night` opens a view.
- Report plainly what was checked (which views, which lights) and what was not.

## Agents
- `modeler` (Opus): hero assets, such as landmarks, towers, vehicles and rides, rebuilt from references.
- `builder` (Sonnet): normal fixes, placement, roads, props.
- `checker` (Sonnet): runs checks, compares screenshots with references, scores honestly. It does not edit code.
Run one Opus agent at a time; three at once used up the usage limit. Give each agent its own files, never the same file at the same time.

## Log
After each piece of work, add a dated entry at the end of `PROGRESS.md`: the reference used, what changed (files), what was checked, and what is still weak.
