---
name: 1-hifi-polish
description: High-fidelity polish for the Saigon / District 1 Three.js world: rebuild weak assets from real references, make every build prettier than the real place (beauty-first rules), raise parks, lawns and flower beds to the Glass House look, and check every change in day, sunset and night. Use for any polish, 'make it real', 'looks low-level / box / AI slop', reference-match, or planting request.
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
2. **Research online EVERY time, and look at the pictures.** Before building or changing anything (a building, a statue, a tree, a lamp, a rock), do a real web search AND open the photos in the browser pane (Wikimedia Commons, Wikipedia, museum or news pages): look at 3 or more real photos from different angles, then write down in the spec what you saw (proportions, pose, parts, colours, materials, how it is placed). A text description alone is not research: the first nghê statues on the river islet were built from search-result text and came out as poodles; the user had to point it out. After building, put a screenshot next to the reference photos and fix the biggest difference before saying it is done. In the reply and in `PROGRESS.md`, name the pages used. If nothing usable can be found, say so and ask.
   **Use Google Images when Wikimedia has nothing** (most modern or technical things: stage speakers, lamps, fountains, street furniture). In the browser pane open `https://www.google.com/search?q=<specific words>&tbm=isch` (it works without signing in). Search with specific words (the object, its type, its setting, and "concert", "street", "park" and so on), click a result to open it large, then press Next to see other angles. Look at 3 or more, write down proportions, parts, materials and colours, and name the pages the photos came from (for example the Facebook post, the shop guide, the manufacturer page). Photos are reference only: never use them as textures, and never download them. Do not sign in or solve a CAPTCHA; if Google asks for one (it does after many searches), switch to Bing Images (`https://www.bing.com/images/search?q=<words>`), which opens a large viewer with arrows and needs no sign-in, or to Wikimedia Commons.
3. **Find the real object.** Use the references the user gives (Maps links, photos, TikTok or YouTube videos) and search online for more. For a video, scrub it frame by frame instead of sampling a few seconds. `references/research.md` has the method, including how to step through a TikTok video in the browser pane.
4. **Write a short spec before building.** Make it a list of what the references actually show:
   - position relative to known neighbours (which end, which side, how far, what faces what)
   - footprint and height in metres
   - silhouette
   - each material and colour
   - signage text and style
   - lighting (LED strips, warm interior)
   - furniture and props, with their colours
   - what surrounds it

   Mark anything you are guessing. If placement is ambiguous after research, ask **one** pointed question with options rather than guessing twice. Moving a building three times costs the user more than one question.
5. **Inspect the existing code and renderer settings before changing them.** That includes the tone mapping, composer passes, bloom per mood, shadow type and the shared material library. Do not stack post effects or add dependencies to fix a look problem.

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

---

## Part B. Beauty first (recognisable, then more beautiful than real)

Reference photos decide **what and where** (place, silhouette, layout, names, signature details). This skill decides **how it looks**. Where the real thing is dull, stained, cluttered or grey, show its best day.

### Keep true (never "improve" these)
- Position, size, orientation and silhouette of real buildings, roads and landmarks.
- Names and Vietnamese diacritics on signs. No invented brands, no phone numbers or websites.
- `docs/ART_DIRECTION.md`: stylised realism, not low-poly, no AI slop, no Chinese-style motifs.

### Make more beautiful (do these on every generation)
| Subject | Real | Show instead |
| --- | --- | --- |
| Water | flat, murky, still | clear jade-to-teal, floor pattern bent by ripples, mirror reflection, glints, low fountain jets, lamps under water at night (`poolwater.js` is the worked example) |
| Green | patchy, dusty | full leafy shapes, never a smooth ball or a box; clipped hedges with leaves; flower masses, one colour per bed (coral, white, yellow, magenta) |
| Stone and paving | stained, one tone | warm granite, visible joints, a pale coping or border line, two tones in a pattern |
| Walls and facades | grime, air-con clutter | clean, with rhythm; one accent colour repeated two or three times |
| Metal and carving | dull brown | warm copper or bronze that catches light |
| Night | dark patches, mixed lamps | warm lit edges, under-water and uplights, soft glow on signs; nothing important left black |
| Empty ground | bare | something with a purpose: planting, seats, people, a pattern. Not random dots |

### The pass (in order)
1. **Primitives out.** Any bare sphere, box or cylinder a visitor can see up close gets real shape, edge or leaves.
2. **One hero, clear frame.** Each view has one thing the eye goes to first. Nothing large and plain in front of it.
3. **Colour.** Warm stone against cool water and sky; one flower or brand accent; no neon green, no muddy olive.
4. **Layers.** Foreground, subject, background all have something.
5. **Light and motion.** Check day, sunset and night. Add one quiet moving thing where it helps (water, wind, jets).
6. **Postcard test.** Screenshot at eye height and from the drone. Would the user post it? If not, fix the weakest part and shoot again.

### Cost rules (beauty must not make it lag)
- Instance repeats, merge static parts, `farCopy` heavy models, `mergeGeometries([])` guard.
- Small hedge shrubs do not cast shadows; a dark core casts one for them.
- A mirror (`Reflector`) is a second render: draw it only near the camera, every other frame, one per area.
- Measure fps before and after at the same camera.

### Report
Say what was made more beautiful than real, so the user knows where it differs from the photo. Log it in `PROGRESS.md`.

---

## Part C. Glass House recipe (planted places, parks, verges, beds)

The Glass House looks real because of seven things together. Missing any one makes a place look like a game map.
Read `src/city/glasshouse.js` (53 lines) and `src/city/garden.js` once before using this; together they are the worked example.

### The pieces inside the Glass House (copy these, not just the idea)
All built in `buildGarden()` (garden.js), in a local space centred on the dome:
| Piece | Where | What makes it work |
| --- | --- | --- |
| Hero tree (banyan) | `trees()` with `limb()` | thick ridged trunk, roots creeping out over the ground, thin aerial roots hanging from the limbs, wide leaning limbs, leaf clouds of single leaves (`leafCloud`) |
| Arching tree and fallen trunk | `trees()` | one trunk bent into an arch over the view; a fallen trunk bridging two boulders with vines and hanging moss under it |
| Mossy boulders | `boulders()` + scanned `rock_moss_set_01` | big rocks half sunk into the ground, small stones scattered and ringing the pond |
| Lotus pond | `pond()`, `lotus()`, `goldfish()` | a real mirror (Reflector) only drawn within 140 m, lily pads and flowers, fish swimming, dark wet soil at the edge |
| Tulip beds | `tulips.js` | one colour per bed, packed tight so the bed reads as a block of white, leaves showing at the edge |
| Stepping-stone path | `flagstones()`, `pathX()` | a winding path of separate stones, sand between them, fallen petals and leaves |
| Ground and grass | `land()`, `plants()`, `scanned()` | shaped, mossy ground with soil; 4,200 blade tufts plus 1,100 scanned grass clumps in 40x40 m; ferns, shrubs, flower drifts, rose bushes on the rocks, orange flower spikes by the water |
| Air and life | `sunShafts()`, `pollen()`, `butterflies()` | shafts of light, drifting pollen, butterflies, wind on every blade and leaf |
| Pavilion | `pavilion.js` | a small built focal point with lanterns and a bell (style is under review: the art rules say no Chinese-style motifs) |

Rule of thumb from it: every view has one hero (the big tree), one built focal point (pavilion), one water surface, a clear path, a mass of one colour (tulips), and nothing left bare.

### 0. A built frame around the planting
- The dome (`glasshouse.js`): a fine square grid of slim bars bent over the curve, a few heavy ribs, small braces, clear panes and a ring of columns, sides open. Pale steel (0xe9eee6, metalness 0.45), not grey boxes.
- It does three jobs: it frames the sky into a pattern, it gives scale (you can count the bars), and it puts something man-made and precise next to the soft, wild planting. That contrast is much of the look.
- Elsewhere, the same job is done by pergolas, shade sails, the bridge deck overhead, canopies, arcades and railings: a fine, repeated, well-made structure in front of or above the planting. Fine bars (5-8 cm), real joints, many repeats: one InstancedMesh or one merged mesh.

### 1. Real shapes, not pictures
- Every leaf is a small folded 3D leaf (`leafShape`) and every grass blade a curved, tapering strip (`grassTuft` in plants.js), drawn thousands of times with `InstancedMesh`.
- Trunks are ridged, tapering limbs along curved paths (`limb`), with roots, a lean and an odd branch. Never a cylinder with a ball on top.
- Scanned Poly Haven plants (`nature.js`: grass_medium_01, fern_02, flower_gazania, shrub_01, rock_moss_set_01, island_tree_02) mix in for realism.

### 2. Ground with shape and colour
- Ground is never one flat colour: moss and grass greens mixed by noise, worn soil, wet dark edges by water, sand along paths (`land()`).
- Gentle lumps and rises (`height()`), stones sunk into it, flagstones, fallen petals on paths.
- Greens stay in the garden's range: deep moss 0x4d6b22 to sunny 0x78992c, never pure neon.

### 3. Layers, no bare floor
Front to back: tall blades and ferns, flower drifts (clusters of one colour, 30-150 heads), low shrubs, bushes, trees. Planting gathers in drifts with open space between, not an even sprinkle.

### 4. Light that feels warm and alive
- Leaves glow when the sun is behind them (`through` in the foliage shader) and are dappled.
- The garden light turns golden (`golden` in main.js / look.js).
- Air has life: pollen, butterflies, light shafts, fish (`pollen`, `butterflies`, `sunShafts`).

### 5. Motion
Wind on blades and leaves from the shared `windTime`; patch shaders that move vertices must also move their shadow (customDepthMaterial).

### 6. Detail only where the camera can see it
The garden is small and seen close, so it can be dense. Everywhere else:
- Dense blades only near the camera (`src/city/carpet.js`: a grass field that follows the camera and fades out by 30 m).
- Heavy repeated models get `farCopy` / `lighterGeometry` (kit.js).
- Far away, the ground shader carries the look: colour patches, mowing stripes, dry patches, darker hollows (`grainGround` in textures.js).
- Check the drone view triangle count with `npm run profile -- --view=drone` before and after.

### Checklist for a place
1. Ground: patches, soil, edges, no single neon green.
2. Blades near camera, flower drifts, shrubs, trees with character.
3. Light and life: glow through leaves, one moving thing.
4. Screenshots day/sunset/night at eye height and from the drone view; triangles and fps compared with before.
5. Log in PROGRESS.md.

Art rules still apply (docs/ART_DIRECTION.md): Vietnamese planting (frangipani, bougainvillea, tamarind, rain trees, lotus), no Chinese-style motifs.
