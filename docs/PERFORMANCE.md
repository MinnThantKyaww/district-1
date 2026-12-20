# Performance guideline

How we keep the District 1 / Ba Son world smooth without making it look worse.
Read this before any speed work (Light mode, far copies, shadows, crowds, traffic).

## The two standing rules (owner's decisions)

1. **The main area keeps full quality in every mode, Light included** (2026-12-20).
   - The main area is everything within about **600 m of the Ba Son bridge deck**: the bridge itself, the District 1 waterfront at both ends of the bridge, and the Thủ Thiêm park side.
   - In the main area, never lower model detail, textures, planting, people or shadows to gain speed.
   - Only **far-away** things may be simplified. "Far" is measured from the **camera**, so whatever the camera is close to always stays at full detail.
2. **Desktop only: there is no phone or mobile version** (2026-12-18).
   - No phone layouts, touch controls or phone-width checks. Check at 1280 x 720 and wider.
   - Phone and tablet visitors are only warned on the loading screen (`index.html`, device check) that the city is made for desktop computers. Nothing else is built for them.

## Anything that lowers quality is allowed only far from the camera (owner's decision, 2026-12-20)

This covers every kind of cut, not only triangles. If a change makes something near the camera or in the main area look worse, do not make it, in Full, Light or Auto.

Quality-touching cuts, all far-from-the-camera only:
- triangles: lighter copies, simplified models, fewer segments, LOD switches
- textures: smaller or lower-resolution maps
- shadows: smaller shadow map, slower refresh, fewer casters
- mirror and reflections: smaller or lower-rate river mirror
- render sharpness: lower pixel ratio or dynamic resolution
- planting and grass: fewer blades, fewer leaves, no carpet
- people, traffic, props: fewer of them, hidden small things
- effects: bloom, fog, lights, particles switched off or weakened

Before adding a cut, write down in `PROGRESS.md` which of these it is and what is "far" for it. If it cannot be limited to far things (render sharpness and shadow-map size apply to the whole screen), do not ship it as a default. Offer it only as an explicit player choice and say so in the log.

Where every cut lives: **Light mode only**. Full never loses anything, and Auto stays at Full quality until the frame rate drops under 24 fps, then switches to Light (fixed 2026-12-20: Auto used to lower the resolution a little at a time before Light, which also cut Full).

Known cases (found 2026-12-20):
- Light lowers render sharpness, shadow-map size and refresh rate, and the river mirror for the whole screen, so it also reduces quality in the main area. This is the one place such cuts are accepted, because the player chooses it or Auto needs it on a weak computer. Making these far-only is still open work.

## Graphics setting (`src/city/quality.js`)

The **?** panel has a Graphics row: **Auto · Full · Light**. The choice is saved in the browser.

| | Full | Light |
| --- | --- | --- |
| Render sharpness (pixel ratio) | screen, up to 2 | 0.8 to 1 |
| Sun shadow map | 4096, refreshed every 2nd frame | 2048, every 4th frame |
| River mirror | full size | half size |
| Close-up grass carpet | on | off |
| Tiny far objects hidden below | 0.0025 of view | 0.004 of view |

- **Full is the reference quality.** Nothing may make Full look worse than it does now.
- **Auto** (the default) starts in Light on a machine with no graphics card or with under 4 GB memory or 4 cores, otherwise Full. While running, it stays at Full quality; if fps stays under 24 it switches to Light (and inside Light may lower sharpness further), and it steps back up above 50 fps.
- New Light savings must follow rule 1: only far-away things.

## What we may do to gain speed

| Tool | Where | Use for |
| --- | --- | --- |
| Instancing (`InstancedMesh`) | everywhere | any object drawn more than a few times |
| Merging static parts | everywhere | one mesh per material; guard `mergeGeometries([])`, it crashes the scene |
| `farCopy(im)` | `src/city/kit.js` | still models over ~1,000 triangles drawn many times: a lighter copy beyond 80 m from the camera |
| `lighterGeometry(geo)` | `src/city/kit.js` | the same for moving models (cars, boats, people) |
| No shadow for tiny or far things | per mesh `castShadow` | small props, low shrubs, far fields; a dark core can cast for a cluster |
| Frustum culling | three.js default | keep `frustumCulled` on unless a shader moves vertices far |
| Hide tiny far objects (`shrinkSmall`) | `src/city/main.js` | objects only a few pixels across |

## What we do not do

- Lower anything in the main area (rule 1), in any mode.
- Make Full look different from before.
- Add npm packages, or textures larger than 2K, for speed or looks, without asking.
- Cut people or traffic in a way that changes what the player sees close by.

## Current numbers (2026-12-20, drone view, Full)

Measured with a headless browser (software graphics), so these are counts, not real fps.

| What | Triangles | Share |
| --- | --- | --- |
| Whole scene, visible meshes | 25.2 M | 100% |
| Within 250 m of the bridge | 13.2 M | 52% |
| 250 to 600 m | 9.1 M | 36% |
| Beyond 600 m | 2.9 M | 12% |
| Inside the drone camera's view | 12.9 M | 51% |
| Meshes that cast shadows | 11.3 M | 45% |

What this means: most of the cost is **in the main area itself** (88% within 600 m). Far-only savings are real but limited (the 12% beyond 600 m, plus shadows of things far from the camera). The safest big wins are camera-distance far copies and fewer shadow casters far from the camera, which leave the main area untouched whenever the camera is in it.

Frame time, Full vs Light (headless, 1600 x 900): drone 5.5 s → 3.8 s (−32%), Opera 4.2 s → 3.4 s (−20%). Light draws 36% fewer pixels.

## How to measure

- `npm run check`: builds, opens the main views in Day, Sunset and Night, fails on console errors or low fps. Headless fps swings with machine load: compare draw calls and triangles, not fps.
- `npm run profile -- --view=drone`: the meshes that cost the most triangles in a view.
- In the browser: `renderer.info` (set `autoReset = false`, reset, wait a few frames) gives draw calls and triangles per frame, shadows and mirror included.
- **Real fps only comes from a real computer:** open **?** and read "Running at N fps" in Full and in Light.

## Targets

- Drone view: about 30 fps on an ordinary desktop in Full.
- Light: playable (about 30 fps) on a weak desktop or office laptop.
- No change may raise the triangle count or draw calls of a view without a reason written in `PROGRESS.md`.

## Checklist before a speed change is merged

1. Measure before: triangles, draw calls, and fps on a real computer if possible.
2. Change only far-away things (rule 1). Full must look the same.
3. Screenshots of the main area in Full and Light, before and after, side by side: no visible change near the bridge.
4. `npm run check` (or the headless load): 0 console errors.
5. Measure after, and log both numbers in `PROGRESS.md`.
