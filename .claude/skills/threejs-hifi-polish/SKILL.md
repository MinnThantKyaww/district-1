---
name: threejs-hifi-polish
description: High-fidelity polish pass for a Three.js / WebGL 3D scene or world. It rebuilds weak assets from real references, upgrades geometry, materials, textures and lighting, adds life and detail, and checks every change with day/sunset/night screenshots and a scorecard. Use this skill whenever the user asks to polish, refine, make hi-fi, make premium, make it look real or better, "enhance aesthetic", fix how a building, shop, prop or area looks, match a photo, video, map or TikTok reference, or says something "looks low-level", "looks like a box" or "not like the real place". This includes the District 1 / Ba Son / Thủ Thiêm world, even when the user never says "polish".
---

# Three.js hi-fi polish

The goal is a premium, stylised-realistic scene that someone who knows the real place would recognise. It should look art-directed: colourful and welcoming, not photoreal, not low-poly, not cartoon.

Polish here means **rebuilding**, not decorating. A box with a nice texture still reads as a box. Most user complaints in this kind of project come down to three things:
1. **Wrong place, orientation or relationship.** "It is not at the edge", "the ticket counter is in the middle", "move it to the front like Starbucks".
2. **Wrong silhouette or construction.** "It looks like a ticket counter", "a primitive".
3. **Flat or plastic surfaces and dead lighting.**

Fix them in that order. Each one hides the next.

## Aesthetics are essential, not a bonus

The user judges the result first by whether it is **beautiful**, and only second by whether it is accurate. Accuracy only gets it recognised; beauty is what makes someone want to stay. So every pass, beyond matching the reference, should also aim for:
- **An elegant silhouette:** generous, confident proportions. Roofs and canopies should feel lofty, not squashed. If a canopy or roof looks low or heavy next to people, raise it and give it a profile (gable, curve, overhang) before adding detail.
- **Rhythm:** repeated elements such as columns, mullions, ribs, seams, lamps and tables should be evenly spaced, with clear lines that lead the eye.
- **Colour harmony:** one brand or accent colour, supported by neutrals and natural greens. Repeat the accent in two or three places (fascia, furniture, planters) so the scene feels designed.
- **Layered depth:** something in the foreground (plants, a table), the subject in the middle ground, and sky, river or skyline behind it.
- **Light that flatters:** warm interiors, gentle LED lines and soft emissive signs. The golden-hour shot should look like a postcard.
- **Craft at close range:** trims, edges, joints, readable signage with the right diacritics, and planters with real plants rather than blobs.

After every screenshot, ask: "Would this make a good postcard or a TikTok frame?" If not, find what breaks it (a squashed proportion, clutter, a dead colour, a flat light) and fix that first, even if all the accuracy scores already pass.

## Before touching code

1. **Read the project's own rules first.** In this repo they are in `docs/ART_DIRECTION.md`, the end of `PROGRESS.md`, and the memory notes. Follow them over anything here: they record what this user already rejected or asked for.
2. **Find the real object.** Use the references the user gives (Maps links, photos, TikTok or YouTube videos) and search online for more. For a video, scrub it frame by frame instead of sampling a few seconds. `references/research.md` has the method, including how to step through a TikTok video in the browser pane.
3. **Write a short spec before building.** Make it a list of what the references actually show:
   - position relative to known neighbours (which end, which side, how far, what faces what)
   - footprint and height in metres
   - silhouette
   - each material and colour
   - signage text and style
   - lighting (LED strips, warm interior)
   - furniture and props, with their colours
   - what surrounds it

   Mark anything you are guessing. If placement is ambiguous after research, ask **one** pointed question with options rather than guessing twice. Moving a building three times costs the user more than one question.
4. **Inspect the existing code and renderer settings before changing them.** That includes the tone mapping, composer passes, bloom per mood, shadow type and the shared material library. Do not stack post effects or add dependencies to fix a look problem.

## The polish passes

Work one subject at a time, such as a building with its terrace, or a plaza. Do the passes in order, and take a screenshot after each pass that changes the look.

### 1. Placement and massing
- Get position, orientation and footprint right against the references and the user's landmarks ("like the Starbucks at the other end").
- Keep a local frame per site. Define the footprint as named constants (`X0, X1, Z0, Z1, H`) so moves are one-line edits.
- If one detail only exists on one side (for example a curved corner), mirror the build inside a group (`scale.z = -1`). Flip any text textures (`map.repeat.x = -1`) so the lettering still reads correctly.
- Clear what the move now overlaps (seats, planters, trees, lamps). Move those to sensible new places rather than deleting them.

### 2. Geometry: primary → secondary → tertiary
- **Primary:** real proportions and a recognisable silhouette, including curves where the real one curves. Corner radius and roof profile matter most.
- **Secondary:** construction detail, such as mullions, fascia bands, kerbs and plinths, column bases, door handles, eaves, gutters, rails and balusters.
- **Tertiary:** small surface detail, such as seams, LED strips, vents, menu boards, cups on tables.
- Give things real thickness, bevels or soft edges (rounded boxes rather than sharp ones), joints, and a little imperfection.
- Use the geometry recipes in `references/recipes.md`.

### 3. Materials and textures
- Every real material must behave differently: stone, concrete, timber grain, painted vs bare metal, glass with frame depth, foliage, water.
- Use the project's material library first (in this repo `MAT.*`, `weather()`, `surfaced()`, `grain3d()`).
- Use procedural canvas textures (pavers, planks, terrazzo, wave panels, signs) when the library lacks one. They cost nothing and stay light; recipes are in `references/recipes.md`.
- AI-generated or downloaded textures and models are optional upgrades. They need the user's explicit OK: say the file, the source, the size and any cost first. Check the licence and resolution, and keep textures at 1–2K at most.

### 4. Light and atmosphere
- Lit interiors: a warm emissive ceiling or pendants plus see-through glass make a shop feel alive at dusk.
- Use LED strips and signs with modest emissive values (about 0.2–1.6) so they bloom gently rather than blow out.
- Make sure shadows ground every object. Floating objects and missing contact shadows read as fake instantly.
- Check **day, sunset and night**. Many references are dusk shots, and a scene that only works at noon is not finished.

### 5. Life and set-dressing
- Add furniture in the right colours and counts, people, plants and planters, parasols (open or furled as the reference shows), and bikes.
- Use instancing for anything repeated. Vary rotation, scale and colour slightly so it never looks stamped.

### 6. Performance check
- Merge static parts into one mesh per material, and instance repeats.
- Do not merge an empty array (`mergeGeometries([])` crashes the whole scene load). Guard it.
- Keep the console clean, and keep the frame rate where it was before the pass.

## Verify with screenshots, every time

After each meaningful change:
1. Reload and wait for the scene object to exist. In this repo that is `window.__w`; wait up to about 40 s.
2. Capture fixed cameras: an establishing view, an eye-level view from where a visitor stands, and the reference's own camera angle. A snippet for this is in `references/research.md`.
3. Score it with `references/scorecard.md`, comparing the screenshot to the reference frame and not to your memory of it.
4. Fix the lowest-scoring item, then screenshot again.

Stop when nothing scores below 7, or when the remaining gaps need the user's decision.

Never claim a match you have not looked at. Report plainly what was checked (which views and which moods) and what was not.

## Report and log

- Add an entry to `PROGRESS.md` covering: the reference used, what changed (with file names and key numbers), what was checked, and what is still weak.
- Reply to the user in plain words: what the references showed, what you built, what still differs, and one clear next step.
