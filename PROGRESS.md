# START HERE (new chat)

## Handover, 2026-12-24 (work moves to another device)
**Where it stands:** District 1 (river side from under the Ba Son bridge to Hàm Nghi, ending at the Hồ Tùng Mậu crossing) and District 2 (the Thủ Thiêm river side) are built and polished. No known console errors. Everything is committed; the live site is https://saigon-riverside.pages.dev. Full story of the last round: the entry "2026-12-24 (25)" at the end of this file. Scores and open items: `docs/CHECKLIST_D1_D2_WEAK3D.md`.

**Set up on the new device**
1. Clone or pull `main` from GitHub, then run `npm install` (Node 24 was used here).
2. `npx vite --port 5175 --strictPort`, open http://localhost:5175 (or start the preview called "saigon" from `.claude/launch.json`).
3. `npm run check` needs a Chrome: pass `--chrome="<path>"` if it finds none, and `--port=5175` when the server is already open. Run one check at a time, and do not edit `src` while it runs.
4. The rules in `CLAUDE.md` and the skills in `.claude/skills/` come with the repository. Claude's own memory notes and the sign-ins (GitHub, Cloudflare) do not: sign in again there.
5. Publish: `npx vite build`, then `npx wrangler pages deploy dist --project-name saigon-riverside`. Pushing to GitHub does not update the live site.

**How the owner likes to work:** short plain words, a ✅ checklist, and the localhost link in every finishing message. Ask before committing, publishing or downloading. Say what is my own design and what is still weak.

**Start next with (small things, nothing is broken)**
1. Known and left: a corner of the Renaissance and one of Vietcombank stand 3 to 6 m outside their plots; the glass fronts of Le Méridien and The Nexus are 2 to 6 m behind the real line.
2. Speed: never measured in a normal window; measure it before any speed work.
3. Files rebuilt from the live site (see "the unpushed work", 2026-12-24) have short bundler names; tidy each one when it is next worked on.

The notes below are older. Where they disagree with this section, this section is right.

**Desktop only: we do not build a mobile or phone version** (owner's decision, 2026-12-18). No phone layouts, touch controls or phone-width checks; check at 1280 x 720 and wider.

Read `docs/ART_DIRECTION.md` (the standing rules), then the sections below, and the newest notes at the end of this file (last: 2026-12-11). Done so far: roads, playground, rocket ride, carousel, drop tower, facades and tower crowns, material library (`src/city/materials.js`), street furniture. Next priorities: vehicles and people materials, far skyline, trees and understorey, decor.js props, window and balcony modules, water, night check of lamp pools, tone-mapping decision.

# Thủ Thiêm / Ba Son 3D world: audit and progress

Last updated 2026-12-09. Scores are my honest judgement from screenshots, 1–10.

## How the world is built

- Three.js + Vite (`src/city/*.js`), map data from OpenStreetMap in `public/data/bason.json` (1 unit = 1 m, x east, z south).
- **Detailed zone** (`ZONE` in `layout.js`, the riverside park from the bridge to z = 277): painted ground canvas (`bank.js`) plus hand-built places.
- **Hand-built landmarks**: Ba Son bridge, D-Joy, Katinat, Highlands, LĀR, Riverstage + temple, waterbus pier, The Opera residence, The Galleria Residence, SKY LED screens, exhibition centre, central park, glasshouse, tour bus, waterbus.
- **Far zone** (`far.js`): generic OSM extrusions with facades (`facades.js`), flat roads and green polygons, a random far skyline, park forest.

## Audit: what still looks like AI slop (priority order)

| # | Area | Problem | Score |
|---|------|---------|------:|
| 1 | Far-zone buildings | Every OSM block is a plain extrusion with a random height and facade; The Crest and neighbours are generic boxes | 4 |
| 2 | Far-zone roads | Flat grey ribbons: no markings, kerbs or footways; wide boulevards are bare asphalt with green strips | 4 |
| 3 | Far skyline | Random four-kind towers; reads as filler from the drone view | 5 |
| 4 | Far ground | Big uniform meadow; empty lots look unfinished rather than like Thủ Thiêm's real vacant land | 5 |
| 5 | Riverbank corner by the pier | Satellite shows a paved promenade and retaining wall; the model has lawn | 5 |
| 6 | Waterbus ticket hall | No Starbucks Waterbus form or signage | 6 |
| 7 | Detailed park, landmarks, bridge | Researched and hand-built; good from the drone view | 7–8 |
| 8 | Water, sky, light | Stylized and coherent | 7 |

## Done

- **The Galleria Residence** (`galleria.js`): both OSM towers, stepped 12-storey towers on a 4-storey glazed base, amenity deck with pool between them, name wall. Interpretation: deck layout, setbacks, planting.
- **Riverbank vs satellite**: bank road now follows the real bend to the N12 junction; pier gangway moved 12 m to match.
- **Main streets** (`streets.js`): the six streets around the bend have 11 m asphalt, kerbs, edge lines, centre dashes, 3 m footways and street trees.
- **Road flaws** (2026-12-09):
  - Grass wedges at junctions → asphalt junction patches.
  - Footways and trees crossing other roads → footways narrow out, trees and dashes keep clear.
  - Random skyline tower standing on a street east of the car park → filler towers now avoid every mapped road and building.
  - Trees standing on the wide boulevard's carriageways → roadside trees placed by real road width; no tree is planted on any carriageway.
- **Junction sweep** (2026-12-09): ray-tested every junction within 1.1 km (453 junctions, ~10,000 rays) for gaps and for anything standing on the asphalt.
  - No ground or grass gaps found on any far-zone junction.
  - Removed all 10 hand-placed filler towers in `far.js`: every one stood on a real road or overlapped a real OSM block (one on the secondary-road junction at 415, 226, two inside the Galleria lot).
  - Accepted as correct: bridge ramps over roads, and OSM service ways running into the Galleria and Opera podiums (driveways).
- **Street joins** (2026-12-09):
  - Every node where a marked street meets another road gets a junction surface: each arm out to the far kerb of the crossing road, with kerb corners between arms. Edge lines and kerbs now stop at the junction mouth.
  - Zebra crossings and a stop line on the incoming (right-hand) lane at junctions with three or more non-driveway arms; centre dashes kept off them.
  - Plain far roads use the same asphalt colour and grain as the marked streets, so a street running into a plain road has no colour step.
  - Removed things standing on junction asphalt: roadside flower beds and blossom along the extended bank road (`decor.js`), bank kerb bars running under the junction (`bank.js`), and meadow planting now kept back by each road's real width plus footway.
  - Fixed 2 cm paver slivers left where footways narrow to nothing across another road.
- **Boulevard medians** (2026-12-09, `streets.js`): the divided road east of the Opera (OSM ways 909/910) is now two 7.5 m marked carriageways with a raised grass median between them, plus a planted verge against each plain service road (908, 911): shrub hedge, flower clumps, a tree every ~9 m. Medians are open where a street crosses and nothing is planted in the crossing. Before, the two carriageways were drawn 11 m wide on 11 m centres, so they touched with a dark seam.

- **Opera Residence podium vs user's photo** (2026-12-09, `residence.js`): the pool deck now stands 4.2 m over the base roof (was 1.4 m), held up on the court side by a wavy ribbon of three terraces: pale slab edges, glass rails, planting on every ledge and vertical teak fins with gaps showing the dark backing. Steps down to the court lengthened to match. The photo is of the Opera Residence (Metropole Thủ Thiêm), not the Galleria.
- **Fun park in front of the Opera** (2026-12-09, new `playground.js`; the old ball-and-cone carousel and box bouncy castle in `bank.js` are removed): a fairground carousel (stepped base, mirrored drum, 12 modelled horses bobbing on brass poles, scalloped canopy, rim bulbs that glow at night); an inflatable castle (puffy walls, domed towers with flags, arch, slide, blower); and a fenced playground on rubber surfacing (play fort with two slides, rope bridge, climbing wall, swings that rock, springers, seesaw, sandpit under a shade sail, benches). The playground spot is kept free of trees and grass (`PLAY` in `layout.js`). The rocket ride and drop tower in `djoy.js` are unchanged.

## Remaining problems / next priorities

0. Opera court (reworked 2026-12-09 from the photo: two pale S-curve paving bands, round stone tree pits, lens-shaped beds, glass skylight steps by the terrace wall): still on the base roof level, not lowered; skylight ramp position and the stepped-glass look are approximations; the dark loop disc is unchanged.

1. District 1 bank (400 m+ away): some OSM buildings stand inside the assumed road widths (e.g. primaries 1590 and 864, service ways 624, 678, 1678), so a road edge slides under a wall. Needs per-road real widths.
1c. One tree overhangs a footway in the central park (35, 673).
2. Boulevard: no footways on its outer edges (the plain service roads 908/911 beside it have none); median edge is painted kerb, not a raised kerb stone; widths 7.5 m are my estimate.
3. Far-zone roads: markings and kerbs for secondary roads, not just the six main streets.
4. Riverside promenade and retaining wall at the pier corner.
5. Near neighbours behind the Galleria: done 2026-12-15 (`metropole.js`). Correction: OSM 1125 is the Galleria's third building, not The Crest (which is not in the map data).
6. Starbucks Waterbus ticket hall.

## Research references

- OpenStreetMap footprints and roads (via `bason.json`).
- Google satellite screenshots supplied by the user (riverbank bend, waterbus station).
- Photos of The Galleria Residence on Bing/Google image results (massing and materials only).

## Technical notes

- Dev server: `npm run dev` (port 5175). Debug: `window.__w.look(pos, target, fov)`, `?view=<name>`, `?light=night`.
- Changing skyline exclusions reshuffles the seeded random skyline (expected).

## Art direction v2 (2026-12-09): premium stylized realism

Target: believable geometry, developed PBR materials, natural imperfection, cinematic atmosphere, still colourful and inviting. Not low-poly, not toy-like, not photoreal. NOTE: the "supplied cinematic reference" image was not attached to the brief, so scoring below is against the written target only; please supply it to calibrate.

### Audit (score /10 against the target, from screenshots of the live scene)
| Area | Score | Main artificial-looking issues |
|---|---|---|
| Sky / atmosphere | 4 -> 6 | Over-saturated flat blue, no haze at the horizon. First pass done: paler horizon, softer zenith, warmer haze and cloud tint (look.js, day mood). Still to do: sun shafts, height fog, warmer light grade. |
| Trees / vegetation | 4 | One or two tree silhouettes repeated, same yellow-green leaf colour, sparse canopy, mottled flat lawn. Needs species variety (rain tree, tamarind, palms, frangipani), leaf colour spread, undergrowth. |
| Lawns / ground | 4 | Flat mottled green, no micro-relief, no worn paths or edge detail. |
| Towers (Opera, Galleria) | 6 | Good massing and facades; glass reads flat, little reflection variation, rooftop equipment sparse. |
| Streets / junctions | 6 | Markings and joins fixed; asphalt lacks wear, patches, oil stains, manhole covers. |
| Fun park | 6 | Rebuilt with modelled forms and a watercolour finish; trees and surroundings still plain. |
| Far skyline | 5 | Generic boxes with gradient glass, thin silhouettes. Needs podium/crown variety and aerial perspective. |
| Vehicles / people | 5 | Small and simple; acceptable at distance, weak close up. |

### Migration plan (weakest first, each step: render, screenshot, score, fix)
1. Atmosphere and grade: sky done; next height fog, sun shafts, contact shadow strength, subtle colour grade (look.js).
2. Vegetation: new species set with varied canopies, bark and leaf colour; lawn micro-relief and worn paths (plants.js, nature.js, bank.js).
3. Far skyline variety and aerial perspective (far.js).
4. Street surface wear and furniture (streets.js).
5. Tower glass and roof detail (residence.js, galleria.js).
6. Vehicles and people close-up detail.
Blender: not installed/connected here; complex hero models (trees, vehicles) are better candidates for it if the user can provide a Blender setup, otherwise they stay procedural.

### Vegetation pass 1 (2026-12-09)
- `plants.js`: added `rainTree` (wide flat umbrella crown, near-level limbs, buttress roots) and `palm` (leaning ringed trunk, crownshaft, coconuts, 12 arching fronds built as tapering folded strips). Both join the existing mixed-species planting (`species()`), so about 5 in 18 full-grown trees in any group are now a different silhouette (golden, copper, purple-blossom, rain tree, palm).
- Verified close up: palm reads well, fronds could be fuller. Vegetation score 4 -> 5.5.
- Still to do: fuller palm crowns, lawn micro-relief and worn paths, understorey (ferns, hedges), per-tree size and lean variation, leaf colour spread toward olive and blue-green.
- Dependencies: package.json has only three and vite; nothing was installed. three-bvh-csg, postprocessing, GSAP, KTX2/Draco are not needed for this work and were not added. Existing EffectComposer is kept.

### Playground pass 2 (2026-12-09, playground.js)
- Watercolour wash cut to a light hand-finish (0.3 to 0.7 per material) so it no longer reads as a faded toy; EPDM granule texture and bump on the rubber floor.
- Picket fence (about 0.2 m pickets of varied height) with gate posts, a stabilised-gravel path from the gate to the fort, litter bin, rules board, balusters on both fort platforms.
- Score 6 -> 7. Weak points left: rubber patches have hard polygon edges (need soft borders and a kerb), springers and fort roofs are still simple shapes, no mulch/leaf litter, shade sail is a flat triangle (needs catenary edges and fittings), nearby lawn still flat.

### Playground pass 3 (2026-12-09, playground.js)
- Rubber patches now blend into the green surround through two skirt rings, and a low rubber kerb holds the area in.
- Shade sail rebuilt as a 12-division mesh with hems pulled in and a belly sag, steel rings and caps at the corners.
- Springers: coiled steel springs (tori), foot plates and grips. Fort roofs: eave trim, gold finial.
- Playground score 7 -> 8. Left: leaf litter / mulch, more detailed springer bodies, soft grass edge outside the fence (belongs to the lawn pass).

## Target reference received (2026-12-09): "Hongdeng" night bell pavilion
Reference for polish only, not to be built. What it does that our scene does not yet:
1. Every surface has a worked material: chipped, stained, weathered stone; painted wood with visible grain; bronze with patina. Nothing is a flat colour.
2. Beveled edges and thickness everywhere (steps, lantern caps, roof eaves). No sharp razor-edge boxes.
3. Dense small detail on every hero object: carved panels, painted beams, rings on the bell, stepped stone bases.
4. Lighting tells the story: warm emissive lanterns with soft falloff against a cool blue ambient, light spilling on nearby surfaces.
5. Atmosphere: layered mist in valleys, distant silhouettes fading in colour steps, stars, depth.
6. Composition: a strong foreground frame, a focal subject in the middle, depth layers behind it.
7. Restrained palette: a few saturated accents (red, orange) over muted, cohesive neutrals.
Mapping for our world: bevelled/chipped paving and kerbs, weathered facade materials, warm night lighting from windows and lamps with falloff, layered river mist, framed hero views.

### Polish pass: night light and mist (2026-12-09, new glow.js)
- `lightPools`: warm ground pools and camera-facing halos under every bank street lamp and walkway lamp, additive, scaled by the night uniform (invisible by day).
- `riverMist`: three drifting noise sheets at 0.9, 2.4 and 4.6 m over the river; terrain and buildings hide them by depth, they fade near the camera and far away, and take colour from the mood (soft blue-grey at night).
- Checked at night and day from the river bank: lamp pools read on the road, mist is a subtle veil along the bank, day view unchanged. Night atmosphere score 5 -> 6.5.
- Next: lamp pools on the other streets (streets.js, bridge deck), window light spilling on facades, weathered paving and bevelled kerbs, sunset check.

- Mist removed again at the user's request (2026-12-09): `riverMist` is no longer used in main.js. Lamp light pools stay.

### Playground pass 4: reference-level detail (2026-12-09, playground.js)
- Wear shader on every playground material: wood grain, dirt gathering low down, chipped paint, uneven gloss.
- Rounded edges on fort posts, platforms, gate posts and kerb; pointed pickets and post caps; painted blue band with gold diamonds along each fort eave.
- Red paper lanterns (ribbed gold trim, tassels) on the fort eaves and shade-sail posts; two weathered stone lanterns at the gate (stepped base, vase column, lamp house, roof, finial). All glow at night and throw warm pools and halos (glow.js).
- Checked day and night close up. Score 8 -> 8.5. Left: fort roofs still plain pyramids (no tile rows), swing and springer bodies simple, rubber patches lack seams, no night light on the seesaw and sandpit.
- Console shows many harmless "toNonIndexed already non-indexed" warnings from geometry merging; worth cleaning up.

- Reverted at the user's request (2026-12-09): paper lanterns, stone lanterns and gold-diamond eave trim removed from the playground. No Chinese-style motifs; the Hongdeng reference is for material and lighting quality only. Wear shader, rounded edges and pointed pickets stay.

### Rocket ride rebuilt (2026-12-09, new rocketride.js; djoy.js now calls it)
- Rocket: lofted hull with a separate red ogive nose, colour bands, 72 rivets, 18 panel seams, six chrome-rimmed portholes with glass, four bevelled swept fins, engine bells, antenna.
- Platform: layered foundation, blue deck with white ring and eight inlaid stars, chrome rims, 48 edge bulbs that glow at night, stepped collar.
- Ride: gold-trimmed hub with eight brackets and truss arms with joints. Vehicles: four spaceships (lofted fuselage, canopy glass, three fins, engine flame) and four planet pods (banded ball, tilted ring, cockpit, craters on the moon). They orbit and rock.
- Barrier: 56 posts with caps, three rails, red gate bollards and a gate gap.
- Score for the ride: modelling 5 -> 7.5, materials 5 -> 7. Left: decals/logo on the hull, hanging safety harness bars in the vehicles, soft ground shadow under the platform, rail bulbs.

### Carousel and paving rebuilt (2026-12-09)
- Carousel (playground.js): horses now sculpted from lofted barrel, neck and head with ears, eyes, bridle, mane, tail, jointed legs with knees and gold hooves, chest harness with medallions, saddle with pommel and cantle, blanket, stirrups, reins. Twelve gold support columns with banded shafts, bases and capitals; gold ribs up the roof; moulded double fascia with rosettes; 24 gold panels with red studs round the platform; rim bulbs shrunk and seated on the fascia.
- Paving (textures.js grainGround): the repeating photo-stone look replaced by 1.2 m x 0.6 m slabs in running bond, per-slab tone, dark joints, bevelled edges that catch light (normal from a slab height field), photo grain kept underneath at half strength. Applies to every paved area painted by the ground texture.
- Scores (out of 10), modelling / materials / geometry / environment / lighting / overall:
  - Rocket ride 7.5 / 7 / 7.5 / 6 / 6.5 / 7
  - Carousel 7 / 6.5 / 7 / 6 / 6.5 / 6.5
  - Paving 6.5 / 7 / 6 / 6 / 6 / 6.5
  - Not yet touched in this pass: facade detail on towers (6), street furniture (5), tree shapes beyond the palm and rain tree (5.5), grass and ground cover (4.5).
- Next: tower facades (balconies, frames, glass), street furniture, vegetation understorey, drop tower rebuild, hull decals and harness bars on the rocket ride.

### Drop tower rebuilt (2026-12-09, new droptower.js; djoy.js now calls it)
- Braced square lattice tower: four banded corner columns with collars, ring braces and X bracing in every face, access ladder.
- Flanged stepped base with bolted foot plates and a hazard-stripe kerb; machinery head with housing, sheaves, domed cap, mast and beacon.
- Sliding carriage: square beam frame with guide wheels, eight shoulder-harness seats (pan, back, headrest, harness, lap bar, footplate). Four hoist cables stretch with the carriage. Chasing lights on all four columns pulse in sequence. Queue barrier with a gate, operator booth with glass.
- Same ride cycle as before (slow lift, quick drop). Score: modelling 4 -> 7, materials 5 -> 6.5, overall 4.5 -> 7. Left: no brand panel on the head (names on boards need checking), seat colour variation, footplates swing, night glow check.

### Material library and facades (2026-12-09, new materials.js; facades.js uses it)
- `materials.js`: reusable presets `MAT.stone / concrete / agedWood / paintedWood / brushedMetal / paintedMetal / glass / soil / grass / foliage`, plus a pointer for water (`buildWater`). Each has its own roughness and metalness and its own wear through `weather()`: grain (wood), dirt gathering low down, paint chipped back to bare metal, large soft tone patches, uneven gloss. Works on instanced meshes. Presets take the base colour so landmark colours are kept.
- Facades: curtain-wall module rebuilt with floor slab edge and cap, dark enamelled spandrel, deep mullions and fins, a sunshade over the vision glass. Tall glass towers get corner pilasters and a crown (plant enclosure with louvres, setback, mast). Per-floor tone variation in the glass. Frames now use painted steel or anodised aluminium; trims use weathered concrete.
- Renderer inspected, not changed: WebGL renderer, no explicit tone mapping (OutputPass converts linear to sRGB), half-float composer with 4x MSAA, lens pass and bloom per mood, PCF shadows refreshed every other frame. No extra post-processing was added. ACES tone mapping and ambient occlusion are candidates but would change the whole world's look and need a deliberate pass.
- Scores: facades modelling 6 -> 7, materials 5.5 -> 7, tower tops 4 -> 6.5. Not yet applied: the library to the other assets (playground, rides, street furniture still use their own materials); balcony and window modules still simple; mid-rise towers share one look; far skyline untouched.

### Library rollout to rides and park (2026-12-09)
- playground.js, rocketride.js and droptower.js now take their materials from `MAT` (painted wood, aged wood, brushed metal, painted metal, glass) plus `weather()` for park-specific vinyl, cloth and rubber. The earlier one-off watercolour shader is gone, so the park no longer looks washed out; colours are richer and every surface has its own gloss and wear.
- Library fix: the preset cache is now keyed by all options, so two presets with different roughness or opacity can no longer share one material.
- Verified in screenshots: rocket ride, playground, carousel; no console errors. Not yet moved: street furniture, bank.js props, vehicles, people, far buildings.
- Scores: park materials 6.5 -> 7.5 (consistency with facades now matches).

### Street furniture (2026-12-09, bank.js)
- Benches rebuilt: four-slat seat, three-slat tilted back, cast-iron ends with armrests and foot plates; aged-wood library material (grain, grime, uneven gloss).
- Bins: 16-sided, banded, rimmed with a lid opening. Lamps, bins, bollards and cones use painted metal from the library (chipped paint, dirt low down).
- Verified close-up (bench), no console errors. Not yet checked: lamps and bins close up, night. Decor.js benches, signage, vehicles, people still use own materials.
- Score: street furniture 4.5 -> 6.5.

### Polish pass: vehicles (2026-12-09, cars.js, vehicles.js)
- Vehicle models were already detailed (lofted hulls, wheels, plates, lamps). The weak part was materials: car paint is now clear-coated with road dirt thrown up the lower body and uneven gloss (`weather()`); bus, truck and motorbike trim use the library's painted metal.
- Verified: parked scooters close up, no console errors. Not yet checked: bus, taxi and truck in motion, night headlamp glow.
- Weak and next: people (materials, clothing variety), decor.js props, far skyline, window and balcony modules, water.
- Score: vehicles materials 6 -> 7, geometry unchanged (7).

### Playground removed (2026-12-09)
- User asked to remove anything not real. Searched (VnExpress, Tuổi Trẻ, Vietnam News, D-Joy reports): the riverside park near Ba Son has only a *planned* play area in a rendering caption; no built children's playground confirmed. The invented playground (fort, slides, swings) is no longer built (`funPark` skips it; trees may grow there again). Code kept in playground.js.
- Carousel, bouncy castle and rides stay: D-Joy is described as a pop-up theme park, but a carousel or these rides are not confirmed by sources either. Flag for the user.

### Polish pass: castle and drop tower (2026-12-09)
- References: commercial inflatables (15 oz PVC, heat-welded and stitched seams, mesh netting, ground anchors, 1.5 HP blowers; sample [listing](https://www.newegg.com/inflatable-hq-trampolines-bouncers/p/03O-01FE-00005)); Zamperla kids' shoot-and-drop towers (about 6-8 m, over-the-shoulder restraints; [Sky Tower](https://zamperla.com/product/sky-tower39)).
- Castle: stitched seams on walls, hems and tower caps; mesh netting in the side walls; entrance step; four sewn D-rings with webbing straps to stakes; blower on a skid with a hose looping into the rear wall. Score 4 -> 6.
- Drop tower: 12 m -> 7.5 m (kids' scale), four bands, fewer braces, ride travel and chasing lights rescaled. Seats are still square-footprint (real towers use a round ring) and the harness bars are simple.
- Not yet: plaza paving wear and ride kerbs, castle colours not sourced, hose ribs a little crude, carousel canopy colours unsourced, rocket ride stays a stylised design (no real model found).

### Polish pass: plaza paving (2026-12-09, textures.js)
- Slab paving now has life on top of the laid pattern: broad lighter and darker areas (batch variation), foot-worn and stained patches, dirt packed into the joints, and occasional replaced slabs in a greyer tone. Applies everywhere the paving kind is used (plazas, walks).
- Verified from above at the ride plaza, no console errors. The pattern is clearly less uniform; patches are still subtle at distance.
- Not done: raised kerbs around ride areas (rides already have their own bases and barriers), cracks, puddle or moss detail. Score: paving 5.5 -> 7.

### Inflatable vinyl look (2026-12-09, materials.js, playground.js)
- Reference: user's image of a glossy inflatable castle (clear-coated PVC, pressure creases, gold finials). `weather()` gained a `crease` option: long, soft wrinkles that bend the normal so highlights break up like stretched vinyl. Castle material is now a clear-coated physical material with sheen, mottle and low dirt; tower flag poles end in gold balls.
- Verified close-up, no console errors. Gap to reference: reference towers are taller and fatter with sharper cone caps, wall panels more puffy and uneven in shape; sunlit gloss is stronger in the reference. Next: reshape towers and walls (more bulge and sag), brighter specular.
- Score: castle materials 5 -> 7, shape 6.

### Castle court (2026-12-09, playground.js castleCourt())
- Brief (premium stylized environment, truncated at "Ambient oc..." when pasted): added a designed court around the castle: blue-grey rubber safety mat, granite kerb border open at the front, terracotta entrance path with light bands, stone planters with five flower varieties, shrubs and grass, attraction board (name, ages, rules), four park lamps with opal globes and warm light pools, bunting between lamps, two benches, drainage grate, soft contact shadow under the inflatable.
- Verified from above, no console errors. Planting is still sparse at distance; benches are small; the castle itself still needs puffier towers; the remaining brief (lighting and atmosphere section) was cut off, so not addressed beyond existing sun and shadow settings.

### Castle: bright candy colours and details (2026-12-09)
- New saturated palette local to the castle (red, orange, yellow, green, cyan, blue, purple, pink) with four differently coloured towers and caps; white and yellow stripe rings, polka-dot belts and a bead collar on each tower; rainbow battlement balls; triple rainbow arch over the door; polka dots on the back wall; stars on the front blocks; candy-striped slide.
- Verified close-up, no console errors. Note: the outer arch bands run wider than the door blocks (slightly floating), colours are deliberately brighter than the rest of the park.

### Carousel livery and castle medallions (2026-12-09)
- Castle: stars removed (user: not good); round three-ring medallions on the front blocks instead.
- Carousel concept: "jewel fairground livery". Horses now ivory, chestnut, black, palomino, rose, teal, violet and dapple grey with painted rose medallions on both flanks and a jewelled breast plate; manes in gold, magenta, teal, cream and crimson. Centre drum alternates mirrors with ruby, teal, violet and orange painted panels. A rounding board of 24 gold-framed jewel panels with rosettes runs under the canopy. Canopy red deepened.
- Verified close-up, no console errors. Rounding board is mostly hidden behind the scalloped valance; horse faces are still simple; gold has no craquelure texture yet.

### Rocket ride polish and place-by-place survey (2026-12-09)
- Rocket ride: brighter candy colours for the eight pods; chequered band under the nose, red/white/blue roundels and gold lightning flashes on two sides of the hull; chrome safety bars over the ship and planet seats. Verified (pods); the hull decals are on the sides facing east and west, so not seen in this shot.
- SURVEY, views checked (Drone, Riverside, Bridge, Pier, Riverstage, Opera Residence, Highlands, SKY LED, Sunflowers, fun park):
  1. WATER (worst, seen in Drone, Pier, SKY LED): bright swimming-pool turquoise with a cracked-glass cell pattern, uniform everywhere. The Saigon River is a silty green-brown with long streaky ripples and no cells. Fix first: water.js colour, ripple pattern, depth, shoreline foam, reflections of the bridge and skyline.
  2. Far ground and skyline (Opera view): flat empty green plains, repeating blue towers. Needs varied ground, groves, haze and mid-distance buildings.
  3. Riverside road (view 4): good, but trees repeat the same crown and the planting strip looks regular.
  4. Pier: boats good; deck and shed plain, no mooring detail (ropes, tyres, bollards).
  5. Riverstage: plaza ring pattern good; paving flat and clean, umbrellas identical shapes.
  6. Highlands and sunflowers: close to the target bar.
  7. SKY LED screen: good; the grass in front is bare and regular.
  8. Fun park: castle, carousel, rides improved; drop tower seats, ride kerbs and colour sourcing still open.
- Order proposed: water, far ground and skyline, tree variety, pier details, plaza wear, drop tower seats.

### Water (2026-12-09, water.js)
- First try made the river silty green-brown; the user prefers the earlier blue-green, so the colour is back to turquoise near and deeper blue far.
- Kept: the cracked-glass cell pattern is removed; long streaks stretched along the current now comb the surface and vary the tone slightly. Reflections, sun glints and mouse ripples unchanged.
- Verified in the Drone view, no console errors. Not done: shoreline foam and depth colouring (the shader has no depth or bank information; would need a shore-distance mask), night and sunset check.

### Lawns and far roofs (2026-12-09, textures.js, far.js)
- Lawns: the ground shader now varies every green area: broad warm and cool patches, faint mown stripes in some regions, and a scatter of clover, daisies and violets. (GLSL pitfall: `patch` is a reserved word; the first version failed to compile and showed the old look until renamed.)
- Far roofs: palette changed from one orange-red to six coverings (pale concrete, weathered grey, soft terracotta, green-grey membrane, whitewash, dark tar); rooftop clutter now mixes plant boxes, stair houses with doors, and round water tanks on legs.
- Verified: lawn patches visible at the Exhibition Centre; no new console errors after the fix (older ones in the buffer are from the failed load). Not re-checked: the Bird view roofs after the final reload; tree clustering and understorey, path edges.

### Pier dock details (2026-12-09, pier.js)
- The floating dock already had rails, tyre fenders, mooring piles and lifebuoys. Added: long deck boards with cross joints and ribbed anti-slip strips, a cable duct with junction boxes along the inside edge, coiled mooring rope beside every bollard, and slim lamp posts with opal globes.
- Verified from the water side; no new errors (the console's "ball is not defined" and shader messages were from earlier page loads, fixed). The boat, roofs and people are unchanged.
- Not done: hanging ropes to the boats, ticket-hall wear, bank-side planting, night lighting check of the new lamps.

### Trees: groves and understorey (2026-12-09, bank.js greenery)
- Step 1: shade trees were placed by even-spacing sampling (every tree 6.5 m from the next). Now 24 groves of 5-11 trees (one dominant species per grove, mature trees in the middle and smaller ones at the edge, 3.8 m minimum spacing) with open lawn clearings between, plus lone specimens at least 10 m apart. Cap about 205 trees.
- Step 2: each grove tree gets shrubs and flower clumps 1.6-3.4 m from its trunk, so the base of every tree is planted instead of bare.
- Verified from above and at ground level near the dome and the ruin; no new errors (older console entries are from earlier page loads). Not done: ground cover under dense groves (leaf litter), grass height variation, young-tree rows along the road still regular, other zones (garden, Central Park) not touched.

### Road trees (2026-12-09, bank.js greenery)
- Young trees along the road: jittered along and across the line, 15% gaps, sizes 0.72-1.3, occasional species swap; each now stands in a pit with a granite kerb, dark soil and a cast-iron grille, with small flower clumps at the corners.
- Verified at the Riverside view: rows are irregular and mixed; no new errors (the listed console entry is from an earlier page load, already fixed).
- Not done: tree guards or uplights, mulch texture in the pits at close range, the road-edge shrub hedge, trees in the garden, Central Park and Galleria zones.

### Central Park trees (2026-12-09, centralpark.js)
- Waterside shade trees: spacing 3.4-9.5 m instead of fixed 6.2 m, 14% gaps, sizes 0.4-0.78, lateral jitter; groves of 3-4 trees on the lawn (bigger in the middle); young pavement trees with gaps and size variation. Every shade tree has shrubs, flower clumps and grass tufts at its foot.
- Verified in the Sunflowers view; no new errors (the console's older entries are from an earlier page load).
- Not done: the garden zone (garden.js, 599 lines, tree placement not yet read), night check. Blender MCP is not available in this session (no such tools), so all modelling stays procedural.

### Garden check and night review (2026-12-09)
- Garden (garden.js): its trees are a hand-composed set piece (a banyan with aerial roots, a leaning tree, rocks, ferns, gazania, shrubs already around every group), so the grove and understorey treatment was not applied; the scene already reads as planted.
- FLAGS for the user: (1) the garden is an artistic invention ("not on the real map", per its header); (2) the garden contains a red-roofed pavilion with a red lantern (pavilion.js) that looks Chinese-style; the user earlier rejected Chinese style for the playground. Ask whether to restyle or remove them.
- Night review: Riverside view shows warm lamp pools on the road, lit tower windows and string lights over the market; the D-Joy entrance arch glows well. No problems found. Not checked at night: carousel, drop tower, rocket ride bulbs and the new castle court lamps.

### Sunflowers rebuilt + ride night check (2026-12-09, centralpark.js)
- Sunflower: two rings of tapered cupped petals (gradient deep gold base to bright tip), domed seed head with floret flecks, green bracts, two-tone stem, ovate drooping leaves shaded by distance from centre. Seen in the Sunflowers view; no new errors.
- Night: carousel bulbs, castle court lamp and rocket read well; castle towers look good lit.
- Not done: close-up shot of one flower, wind sway, leaf veining.

### Sunflower redesigned from user's reference photo (2026-12-09)
- 38 broad pointed petals in 3 layers (outer drooping back, middle flat, inner cupped), raised centre vein, edges lighter, deep-gold root to pale tip; dished dark-brown seed disc with olive centre and speckled florets; green bracts. About 400 triangles each.
- Checked in Sunflowers view (foreground flowers read like the photo). Not done: fine curly floret texture (would need a texture), wind sway.

### Sunflower field redesign (2026-12-09, new src/city/sunflowers.js + centralpark.js field)
- Five seeded variants (young, medium, large, tilted, old/nodding), two builds each: three petal layers with per-petal length, width, bend, twist and tilt; domed umber seed head with Fermat-spiral seeds (amber rim, olive centre); curved tapering stem with neck cone and calyx bracts; heart-shaped serrated leaves with midrib and alternating vein shading, drooping.
- Field: smooth noise makes clumps (tall mature in the cores, young at the fringe, gaps with grass and white/violet/pink wildflowers), jittered spacing, grass tufts between stems.
- Checked in the Sunflowers view; no new errors.
- Not done: wind sway, real translucency, ambient-occlusion at the base, fine floret texture; far-distance LOD if performance dips.

### Fountain plaza redesign + smaller sunflowers (2026-12-09, centralpark.js)
- Sunflowers scaled 0.66-0.9 (was 0.88-1.18).
- Fountain rebuilt from the user's reference: 6 rings of cut tiles (about 270, individual tone and height) over a grout bed, bronze inlay ring and studs, granite band and kerb; basin with step, carved wall (32 recessed panels, pilasters), cap; lathe-turned two-bowl centrepiece with torus bands, scalloped rim, corbels, bronze finial; 12 bronze cap nozzles + 12 water nozzles; jets: centre column, 12 arches, 12 low jets, 16 overflow falls (about 900 drops); animated ripples and foam ring; clear physical water.
- Ring of 8 stone-edged beds (5 colours, shrubs, tall grass), 6 stone benches, 10 lanterns with night glow and light pools, walks west to the promenade and east to the lawn.
- Verified from two angles; no new errors. Not done: wind sway on plants, reflections (no env map), ornamental relief on the bowl, bench timber, water ripple normals, other angles at night.

### Promenade cleanup (2026-12-09, centralpark.js)
- User saw bushes, grass and flowers on the riverside walk: the tree understorey I added scattered them 1.4-3.2 m round each waterside tree, onto the path. Waterside trees now plant only 0.5-1.3 m on the river side of the trunk; the walk is clear. Verified in the Sunflowers view.

### Tulips white, menu bar hidden (2026-12-09)
- All tulips (red, yellow, buds) recoloured to white with green feet (tulips.js); tour caption now "White tulips in bloom".
- The bottom view bar and the Next view button are hidden with CSS (index.html, `#bar,#next{display:none !important}`); number keys and the Day/Sunset/Night strip at the top still work. Remove that rule to bring them back.
- Update: the bottom view bar and Next button are shown again at the user's request (hide rule removed).

### Stone material research for the fountain plaza (2026-12-09), nothing downloaded yet
- Poly Haven assets are CC0 per polyhaven.com/license ("all licensed as CC0", no credit needed). ambientCG returned HTTP 502 twice, so its licence and list are unverified; retry later.
- Candidates (1k JPG set: diffuse, GL normal, roughness, AO, displacement, ARM; size is for all seven maps): cobblestone_pavement (Charlotte Baglioni, 16k max, 3.5 MB), rock_tile_floor (Charlotte Baglioni, 8k, 5.7 MB), mixed_rock_tiles (Dimitrios Savva, 8k, 5.0 MB), monastery_stone_floor (Amal Kumar, 8k, 4.9 MB), red_sandstone_pavement (Amal Kumar, 8k, 4.2 MB).
- Listed real-world size is 1.8-2.5 (unit not stated by the API, probably mm for metres, unconfirmed).
- Awaiting the user's yes to download; plan: pull only diffuse, normal, roughness, AO at 1k, check, then wire in through materials.js with weather().

### Stone textures integrated + bánh mì cart and food stalls rebuilt (2026-12-09)
- Poly Haven CC0 stone: rock_tile_floor (plaza and basin, 1.6 m repeat) and cobblestone_pavement (walks, 1.4 m repeat), 1k diffuse/normal/roughness; files and source in public/textures/polyhaven/SOURCES.txt; applied as world-space top-projected detail over the existing tile layout (stoneDetail() in centralpark.js). Fountain drops made smaller (0.05).
- bank.js market(): bánh mì cart rebuilt: red-painted cabinet with doors and vent slots, stainless counter with rolled lip, aluminium-frame glass showcase (separate transparent mesh), trays of pâté, chả lụa slices, pickled carrot, herbs, scored tapered baguettes on a shelf and a bundle below, sauce bottles, chopping board and knife, paper bags on a hook, spoked bicycle wheels, stand legs and push bar, gas bottle, red parasol. The "BÁNH MÌ" sign was mirrored when seen from behind (double-sided plane); now two single-sided planes, with a subtitle line.
- Food stalls rebuilt: painted counter with doors and a stainless top, striped canvas roof with scalloped valance, shelf of bowls and bottles, wok on a burner, stock pot, gas bottle, produce crates, utensil rail, a chalkboard menu on both sides, and a table with three stools in front.
- Research note: web searches found no source describing bánh mì cart or stall construction (only a VnExpress note about a converted container truck selling bánh mì, and a Saigoneer note about a "massive food cart" with a display case); the details come from general knowledge of Saigon carts, not verified references. Photos were not viewable through the tools.
- Not done: vendors and cooked food at stalls, hanging bulbs glow, steam, a second cart style, ambient clutter; real reference photos to compare.

### Stall vendors, cooked food, steam, second cart style (2026-12-09, bank.js)
- Every food stall has a cook behind the counter (pose 'cook', via the seats list), noodles in the wok, broth in the pot, covered steel pans, roast ducks hanging at one end, and steam rising from wok and pot (existing smoke puffs).
- Second bánh mì cart style (teal body, wooden frame, corrugated roof, blue parasol, basket of bread, drinks crate) at the western cart; the first stays red/aluminium. Signs repainted so the accents on BÁNH MÌ are not lost in the top border.
- Survey of other views (food truck, tour bus, river taxi, pier, Grab bike, Riverstage): the plainest ones are the food truck body, the far vegetable plots and flat umbrellas at Riverstage, and the Waterbus pier building; not yet rebuilt.

### Waterbus pier surroundings vs. the user's satellite image (2026-12-09, pier.js)
- The user sent a Google Maps satellite crop of the Waterbus Thủ Thiêm station (no text). Compared with the model: hall, pier and two boats already match the OpenStreetMap footprint. The satellite shows a dense dark rubble-and-mangrove strip along the foot of the wall, dense planted masses beside the hall on the road side, and a wedge-shaped planted park to the north with the curved Nguyễn Thiện Thành road.
- Added: rock rubble and mangrove fringe along the wall (about 33 rocks, mangroves at random), two dense planted masses (7 trees + 26 shrubs each) at the hall's two road-side ends. Checked from the river side; not yet checked from above against the satellite, and the wedge park and the road curve are not changed.
- Riverstage details (umbrellas, furniture, paving, planters): still pending, decor.js plaza() and stage.js grounds() are the places.

### Riverstage details (2026-12-09, stage.js grounds())
- Plaza umbrellas now have a base, a pole, a round table with cups and a menu stand, and three aluminium chairs each (instanced). Twelve street lamps with lantern heads ring the plaza, lit at night with the existing warm material.
- The six rows of flat green planting slabs beside the road are now raised granite-edged beds with a coping, dark mulch, a clipped hedge along the back, mixed shrubs, three colours of flower drifts and ornamental grass (about 50 plants per bed).
- Checked from above; the "RIVERSTAGE" lettering reads correctly from the plaza and is only mirrored when seen from behind the hall (double-sided sign, by design).
- Not done: stone texture on the plaza arcs, stalls on the plaza, wind sway, the sculpture garden pieces, night check of the new lamps.

### Pier corner vs. the satellite crop (2026-12-09, corner.js new; bason.json, layout.js, pier.js)
- The user said the platform at the corner north of the Waterbus station did not match their Google Maps satellite crop. Cause: the shoreline there was only three coarse OpenStreetMap points (a small V-notch, no wedge), and south of z=277 (outside the detailed zone) it was plain meadow with no wall, no paving and no planting.
- Shoreline (public/data/bason.json, backup in the scratchpad): replaced two points with a nine-point line: a wedge platform that sticks out to the west near z 246, a small inlet at about (78, 271), then a straight wall running down the station axis to the hall. EDGE and WALK in layout.js follow it, so the existing rubble, coping, rail and brick promenade now wrap around the wedge.
- New src/city/corner.js (called from pier()): grey paved apron south of the notch, concrete coping with rail, posts and lamps along the wall, rubble and mangrove fringe at its foot, benches, one dense irregular planted island (about 120 shrubs, 6 trees), and on the wedge a small white shelter with trees and shrubs.
- Registration to the satellite is approximate (scale about 8.8 px per metre from the hall's 17 m roof width; the notch is about 15 m from where a straight transfer puts it, because our road corner sits in between). Not matched: the road curve itself, the exact tree positions, the second inlet wall line at the notch top.

### Road curve + Phúc Long (2026-12-09)
- Road: ROAD in layout.js now bends in a wider arc at the corner north of the pier (points from (123,289) round to (90,246)); sharp inner corner gone. The hard seam where the detailed bank ends at z=277 is still visible on the road.
- Phúc Long Coffee & Tea (new src/city/phuclong.js, called from pier()): the user sent a Google Maps pin (10.77667 N, 106.71026 E), which converts to about (83, 369) metres, local (11, 15) in the station frame, on the road side of the hall beside the ticket kiosk. Built as a small corner café: cream walls, timber-slat road face, glass front with dark-green mullions, flat roof with deep green fascia and sign bands (white "Phúc Long" / "COFFEE & TEA", readable from the hall and from the road), counter, back bar, pendant lights, terrace with three round tables, parasols and chairs, planters. Dimensions and colours are from the brand's general look only (no photo; Google Maps imagery was not scraped); the user's photo would let me match it. Station-side planters and my earlier tree mass were moved off its footprint.

### Phúc Long redone from the Maps photos + House of Paint (2026-12-09)
- Opened the user's Google Maps links in the in-app browser and looked at the listing photos only (nothing downloaded or copied). Phúc Long (pin 10.77667, 106.71026): glass pavilion under a faceted mirror-steel canopy, dark green fascia with white capitals "PHÚC LONG", wavy stainless lines on a green panel, pale-green pedestal tables, steel chairs with green cushions, dark parasols. phuclong.js rebuilt to that: glass on three sides, steel columns, four mirror canopy facets, wave-pattern road face, two-sided lettering, terrace with pedestal tables and a second row at the north end.
- House of Paint (pin 10.77633, 106.71142 = about x 210, z 406): the listing has one interior photo (plywood cubby wall of pastel spray cans, a yellow moulded chair) and no exterior photo. New houseofpaint.js, called from stagePark(): black corrugated shop beside the lane (the pin falls on the lane itself, so it stands at (198, 399) on the stage side, turned to the lane), glazed front, a 22 x 8 cubby wall with 350 cans in six pastel colours, counter, pendant lights, "HOUSE OF PAINT" fascia, graffiti mural panels on both ends and a free-standing mural wall, a giant spray-can sculpture, a yellow chair, buckets and pallets. The outside is my design, not copied from a photo.
- Not checked: night lighting for either shop; whether the house number of the real shop faces the lane.

### Phúc Long moved under the hall canopy (2026-12-09)
- The user's photo (and the Maps listing photos, viewed in the in-app browser) show Phúc Long standing under the station's faceted mirror canopy, not outside it: raised stone step, glass front, green fascia with white "PHUC LONG" (no accents), wavy green panel, pale-green pedestal tables with steel chairs and green cushions, a water tank on its roof. The pin (local x 11, z 15) is just beyond the canopy's east edge, so it is the landward end of the hall, where the round ticket kiosk stood.
- phuclong.js now stands at local x 0.2..7.0, z 9.6..19.4 (under the canopy), without its own canopy; the ticket kiosk moved south to z 24.2; the station planters I had removed are back.
- Not matched: the curved glass corner and curved fascia of the real shop (mine is a box), the A-frame menu boards and balloon columns from the grand-opening photo.

### Phúc Long refined (2026-12-09)
- phuclong.js: curved glass corner (quarter-cylinder glass, R 2.2 m, on the north-west) with a curved dark-green fascia and steel edge line; the front now has the door bay in glass and a 3.4 m wave wall on its right (green panel with raised wavy stainless ribbons); wave panel and ribbons also on the south end and the road face; two menu boards with posters by the door. Checked by day from the hall side and from a close angle. Night not checked; the balloon columns from the grand-opening photo were left out on purpose (temporary).

### Phúc Long at the hall's edge (2026-12-09)
- The user said Phúc Long looked like a ticket counter, and had to be at the edge of the hall, not where the ticket kiosk is. The Maps pin is about 4 m beyond the canopy's east edge and about 10 m west of the road, so the café now straddles the east edge: glass front at x = 7.0 (the canopy line), body x 7..14, terrace under the canopy, plus its own faceted mirror canopy wing (irregular triangle facets) over the body. The round ticket kiosk is back in the middle (z 14.5), and the station planters at that stretch are removed.
- Judged from the pin, the road distance and the photos only. Imagery on Maps at the pin is older than the build, so the exact footprint (which way the front faces, how far it sticks out) is a best reading.

### Ticket centre to the middle, Phúc Long at the side
- Round PHÒNG VÉ kiosk moved from local z 14.5 to z 0 (middle of the hall); Phúc Long stays at the east edge (z 9.6..19.4), now clearly beside it. Web search found no source for the exact footprint; position follows the Maps pin. Not checked at night.

### Phúc Long terrace from the TikTok video (@tamdichill, 4-29)
- Video shows a long open terrace of mint round tables and green chairs along a walkway, dark-green parasols, glass café with round green logo, mangroves overhead, view to the towers. Terrace rebuilt: 5.6 m wide step, two rows of 5 tables, two parasols. Video gives no coordinates, so position still follows the Maps pin.

### Phúc Long fully inside the hall (TikTok @chillcungminhcafe, 4-28)
- Video: café is a pale-green/cream glass box under the hall's own faceted mirror canopy, terrace facing the river under the same roof. Removed my separate canopy wing, moved the café to local x 1..7 (inside canopy x -9.6..7.4), pale wave wall. Not checked at night.

### Phúc Long rechecked frame by frame (TikTok @chillcungminhcafe, 25 s)
- Video: café is the END of the station block under the hall's faceted canopy, curved corner with a round green logo at the end, pale-mint fascia with dark-green PHUC LONG letters, cream/glass front, long terrace along the facade facing the river with mint slatted chairs and furled dark-green parasols.
- Changes: café moved to local z 17.6..27.4 (hall end), built mirrored so the curved corner sits at the end, mint fascia/cream roof, smaller dark lettering, round logo on the corner, mint chair frames, 4 furled parasols; hall waiting seats moved to z 5.5..10.5 (between kiosk and terrace). Not checked at night.

### Phúc Long at the front of the canopy (TikTok @saigondidautaaa, 4-29, 31 s)
- Video: café sits at the front tip of the station canopy; big curved glass corner, green fascia with white PHUC LONG and a warm LED strip, round green blade logo, warm-lit interior full of tables; open-air terrace beyond the canopy with mint tables on grey pavers, plank deck by the rail, slatted benches, brown folding deck chairs round a white umbrella.
- Changes: café to local z 19.4..28.6 (curved corner flush with canopy end), R 3.4, green fascia + white letters, LED strip (emissive), blade logo, 5 interior tables, new outdoorTerrace() with canvas paver and plank textures, 8 tables, benches, 6 deck chairs, umbrella. Checked day + sunset.
- Follow-up: Phúc Long shifted 4.8 m toward the river (X0 1.0 → -3.8) so its glass front lines up with the Starbucks front (x -3.85) at the other end of the hall.

### Polish pass: Phúc Long (first test of the threejs-hifi-polish skill)
- References: the three TikTok videos (4-28/4-29). Views: establishing (terrace beyond canopy), eye level at the curved corner; moods day, sunset, night.
- Baseline scores: placement 8, silhouette 6 (square white roof slab over the curved corner), construction 5 (steel columns inside the curved glass), lighting 4 (dark interior at night), integration 6 (blown-out white umbrella), others 6–8.
- Fixes (phuclong.js): slab() helper extrudes plinth/floor/roof/ceiling with the same rounded corner as the glass; no columns inside the curve; dark-green roof (no white band); warm emissive ceiling, floor tint and lit back wall; light counter with green kick, timber bar top, lit shelves; sign now "PHÚC LONG"; smaller corner logo that fits the band; umbrella toned to 0xd9d3c4 and moved to (-8, 39.6).
- After: placement 8, silhouette 8, proportion 7, construction 8, materials 7, colour 8, lighting 7, life 7, integration 7, performance 8. Console clean.
- Still weak: no texture on the wave panel/glass reflections, parasols lack print, people not seated at tables.

### Polish pass 2: Phúc Long from five user photos (threejs-hifi-polish)
- Photos: mirror-steel faceted canopy with dark seams and warm LED rim; ribbed green fascia with silver trims and raised white letters; oval PHUC LONG / SINCE 1968 logo on top of the curved corner; frosted curved glass with mullions; mint vertical-slat armchairs, mint cone-base tables, furled green parasols; beige planters with bird-of-paradise; mint slatted benches.
- phuclong.js: ribMat() ribbed fascia mesh + top/bottom silver trims (arc + straight); letters on transparent canvas over the ribs; logoMat() oval board on two posts; frosted arc + end face with mullions (faint warm emissive for night); slatChair(), coneTable() used inside, on the terrace and outdoors; tropical() planters (4 by the glass, 4 outdoors); benches mint.
- stationroof.js: soffit tints add green reflections, roughness 0.06 / metalness 0.95, dark 2 cm seams; warm LED line round the canopy rim.
- Checked day (curved-corner eye level), sunset and night (establishing). Scores: placement 8, silhouette 8, proportion 8, construction 8, materials 7, colour 8, lighting 8, life 8, integration 7, performance 8. Console clean.
- Still weak: canopy reads matte grey rather than mirror in daylight (no real reflections), parasols lack print, mural panel next to the café not built, no seated people.

### Mural wall beside Phúc Long (user photo 5)
- muralWall() in phuclong.js: a 1.8 m deep block continuing the café front toward the hall middle (local x -3.8..-2.0, z 15.6..19.35), same ribbed green band and silver trims on top; muralMat(): dense bold abstract shapes (orange, pink, teal, blue, yellow, purple) over an orange-pink gradient, a blue river with a white arch bridge, white brush arcs and spray speckle; mural on the terrace face and on the end facing the ticket kiosk; steel frame.
- Checked day (along the facade: sign → wave wall → mural, as in the photo) and sunset (front-on). Console clean. Scores: accuracy 7 (abstract design is mine, photo only shows colours), integration 8, colour 8.

### Higher gable roof, Starbucks pavilion, real plants, corner plaza (aesthetics pass)
- stationroof.js: eaves raised 5.96 → 6.6 m and the roof is now a shallow gable (PEAK 1.9 m over the middle, ridge() helper). The folded mirror underside follows the gable, the polished round rim and warm LED line rise to a point at both ends, and the top is two sloping skins with seams and solar panels. The name letters sit on the eave rim.
- starbucks.js (new, from three user photos): pill-shaped glass pavilion. Gold fish-scale screen over a warm-lit band with an LED top, a timber bar ledge all round with stools, and a gold perforated lower panel (abstract leaves and waves instead of the mythical creature, per the no-Chinese-motif rule). Warm timber ceiling with downlights, a wood back wall with shelves, a white counter, menu boards. Plank deck with a kerb; black tables, chairs and furled parasols; white planters with white flowers; round logos hung from the hall canopy. Replaces the old glass box in pier.js; the empty glassy merge is now guarded.
- phuclong.js: tropical() rebuilt as a bird-of-paradise: about 10 long-stalked leaves fanned in one plane, each with a V fold, a pale midrib, a darker base, droop and torn edges (vertex colours), plus low arching filler leaves.
- corner.js (corner plaza north of Starbucks): the bare soil is now a raised green bed with a granite seat kerb (timber tops), a clipped hedge ring, dense layered shrubs, pink flowers, and trees raised onto the bed. Light granite bands every 3 m on the paving; shade trees in iron grates along the road edge.
- Skill: threejs-hifi-polish now has an "Aesthetics are essential" section and a Beauty row in the scorecard (a pass is not done below 7).
- Checked: roof from the terrace by day; Starbucks at sunset and night; plants close up; plaza top-down and at eye level. Console clean. Scores: roof beauty 8, Starbucks accuracy 7 / beauty 8 (night interior could be warmer still), plants 8, plaza 8.
- Still weak: grass patches and footpaths south of the plaza come from another module and clash a little; no seated people inside the Starbucks.

### Garden strip between the corner plaza and the Starbucks deck
- The clashing grass patches and beige footpaths there came from far.js, the rough OpenStreetMap background layer. corner.js now draws a designed garden over that strip (GAP polygon, about 66–105 × 306–325): one even lawn with a granite edge; three paved paths (with joints and a granite border) that continue the plaza to the station deck and the roadside; a pink-flowering hedge along the road; four trees, shrub clumps, two timber benches, and bollard lights along the paths.
- Checked top-down and at eye level by day. Console clean. Scores: integration 8, beauty 8. Not checked at night.

### D-Joy block matched to the Google Maps satellite view (Dec 2026)
- Satellite (user asked to check it): the block between Ba Son bridge, the riverside road (Nguyễn Thiện Thành), road N12 and The Opera is one open lot of packed sand and earth, with trees only along the roads. The OM Nướng BBQ tent and the Sunday Game tent stand side by side in the corner by the bridge. The rides and attractions line the east side, the pickleball courts are in the south-east, and three grey concrete pads (kids' electric cars) sit south of the middle.
- layout.js: new LOT polygon and inLot() (isOpen now keeps trees to a 5 m belt round the lot); TENTS[1] moved from (194,183) to (189,170) so the tents touch; new PADS.
- bank.js: the lawn, brick yard and grey tiled plaza in the block are now a painted sand lot (grit specks, soft worn and darker patches, faint tyre tracks, weedy edges), with timber floors only under the tents and a paler gravel apron under the stalls. New kidsPads(): three concrete slabs with painted lanes, a kerb and orange cones.
- textures.js grainGround: warm beige ground (saturation 0.38–0.66 in linear colour) is now drawn as gritty soil, not slab paving.
- Checked top-down, at the user's aerial angle and at eye level by the tents. Console clean. Scores: accuracy 7 → 8 for the layout. Not checked: sunset and night; whether far.js beige footpaths elsewhere look different with the new sand rule.

### OM Nướng Ba Son rebuilt (omnuong.js, from three user photos and Google Maps)
- References: the user's photos (dusk from above, OM sign at golden hour, night), plus the Google Maps place and satellite. These show two big round membrane canopies with radial seams side by side by the bridge, with the green-roofed Sunday Game court beside them.
- Canopy: a giant white "umbrella". OM r 17 m with 12 panels, rim 4.4 m, crown about 9 m; Sunday Game's next to it r 12 m with 10 panels. Panels sag slightly between seams and the edge is scalloped. Silver tube rim, seam cables on top, leaning silver struts with footings, a central mast and crown ring, and warm lamps under each strut head. The membrane has a soft warm glow.
- Grounds: a gravel disc (canvas grit texture), a pale concrete loop path, a hub and an entrance path toward the riverside road.
- Furniture: long dark timber tables with two benches and a charcoal grill each (about 34 + 24), in tangential, radial and outer rings. Seated people come from the shared seats list.
- Planting and props: crape myrtles with purple blossom clusters, terracotta pots of white flowers, pedestal fans, and warm lamp posts round the outside.
- Sign: marquee "OM" (extruded O ring and M outline, dark frame, amber face, about 60 warm bulbs) on a dark timber base reading "NƯỚNG" in white letters, at the entrance facing the riverside path, with tall grass behind and beside it.
- Removed: the old striped tents, string-light poles, the red "QUÁN NƯỚNG" board, the wooden palm planters and the timber floor paint. TENTS in layout.js are now (167,158) r17 and (193,179) r12.
- Checked: aerial by day, eye level at sunset (matches photo 2) and night (matches photo 3). Console clean. Scores: silhouette 8, beauty 8, accuracy 7 (the real canopy is smoother and more domed in photo 1; the table count is a guess).

### OM Nướng: smoother dome and layout matched to the satellite (user's satellite crop plus four more photos)
- Dome: the profile is now a full smooth dome, y = eave + rise·(1−u^2.4)^0.62, with almost no panel sag (0.1), a barely scalloped rim (1%), thin light seams (r 0.025), and a finer mesh (16×gores by 40). OM: rim 4.0 m, rise 4.6 m; second canopy: 3.8 m and 3.8 m.
- Satellite (scaled by car length ≈ 4.5 m): OM is 28 m across (r 14), about 6 m from the riverside road and 18 m from the bridge. The second canopy is 22 m across (r 11), about 26 m east and 20 m south of OM. Sunday Game is a green-roofed hall about 34 × 22 m along the bridge. A crescent of pale flat-roofed rooms wraps OM's east side, with a round white kiosk to its north-east.
- layout.js: TENTS are now (158.3,153.9) r14 and (184.8,173.4) r11. New OM_CRESCENT/inCrescent, SUNDAY and OM_SIGN. isOpen keeps trees 6 m clear of the canopies and 9 m clear of the sign, plus off the crescent and the hall.
- omnuong.js: crescent() (sand render, alternating dark timber and warm-lit shopfronts, pale roof with parapet, teal awning ring toward the rim); kiosk() (white drum with blue glazing); sundayGame() (dark frame, pale green standing-seam roof, blue courts). Tables, myrtles and lamps skip the crescent and the hall.
- life.js: people around the tents avoid the crescent and the hall.
- Checked: top-down against the satellite, the drone angle (photo 4) at sunset, and the sign at eye level at sunset (photos 2 and 3). Console clean. Scores: placement 8, silhouette 8, beauty 8.
- Still weak: the crescent's end walls are plain; trees on the road strip partly block the sign from the promenade.

### OM crescent shopfronts and Sunday Game arcade detailed (Google Maps photos of SUNDAY GAME, 2025)
- Reference: the Google Maps photos show Sunday Game as an indoor arcade signed "GAME D-JOY": a pale green corrugated hall with a low gable, white lettering and a red D badge on the gable, claw machines and game cabinets inside, a black-and-white checker ceiling, a pink floor and purple neon, and a lane of booths with coloured fascias and white awnings outside. The crescent follows the beige-render-and-dark-timber kiosk in the user's photo 3.
- omnuong.js crescent(): body set back from the front, darker plinth, a dark timber fascia band. Two in three bays are open counters (warm-lit back wall, timber-topped counter, cups, pendant lamps, a menu board on every third); the rest are timber-slat walls. Teal awning, AC units on the roof, terracotta pots along the back, timber-clad end walls with lit OM plaques.
- sundayGame() rebuilt: corrugated green walls with ribs, gable ends, a two-slope roof (new tbox helper using YXZ Euler order, because kit box's XYZ order tilted the slopes wrongly) with seams and a ridge cap; a glazed south front in a dark frame with a purple neon strip; inside, a pink floor, a lit checker ceiling and three rows of claw machines glowing in five colours (MeshBasic). "GAME D-JOY" and a red D badge on the west gable. Six booths face out to the lot with coloured fascias, white awnings, counters, lit backs and hanging plush toys.
- Crape myrtle blooms are now about 90 small clusters per tree instead of 26 big blobs.
- Checked at night: the arcade and booth lane from the lot, and the crescent from under the canopy. Also checked by day from the air. Console clean. Scores: accuracy 7 (no photo of the booth lane's exact layout), beauty 8, life 8.
- Still weak: the menu boards read dark from a distance; the arcade's north and east walls are plain.

### Fountain water rebuilt (2026-12-09, centralpark.js fountain())
- User's sunset screenshot: the jets read as strings of white beads and the pool as flat colour.
- Jets are now smooth glassy tubes with a scrolling streak alpha texture: 12 arches from the cap nozzles landing outside the overflow, 12 bubblers, and a centre column with a 14-arc umbrella crown into the upper bowl.
- Overflow sheets: lathe curtains from both bowl rims, scrolling streaks, opacity 0.72; water discs in both bowls.
- Pool: teal physical water with a generated ripple normal map that drifts. The floor is a blue-green mosaic (canvas, with two dark bands) with additive caustics that move. Foam rings where sheets land, foam spots under jets, expanding ripples, and a light spray of small droplets at each landing and round the crown (about 400 drops instead of about 900 big ones).
- Night: the mosaic floor glows teal and 36 uplight lenses shine under the jets and round the pedestal (glowAtNight).
- Carving: 28 gadroons under the lower bowl and a 10-leaf collar on the stem. Benches have timber slat seats (MAT.agedWood).
- Checked at sunset (drone and close), night (drone and close) and day (close). Console clean. Scores: beauty 8.5, craft 8, light 8.5.
- Not done: jets do not taper; water does not reflect the sky (no env map).

### Nguyễn Thiện Thành asphalt restored + tree belt along Cầu Ba Son (2026-12-09, bank.js)
- User: the riverside road west of OM was drawn as grass (the tour bus drove on lawn), and the satellite shows trees beside the bridge.
- Cause: ground() in bank.js painted the whole zone as lawn and only drew the road's lines; the asphalt fill was lost when the D-Joy lot was redone. Now it paints a 10.2 m dark asphalt carriageway, concrete gutters, about 2.6 m grey paved footways each side with joint lines, and stains and patches. grainGround gives it the road texture.
- New bridgeBelt(): four staggered rows of shade trees (with some flame trees) and shrubs along the south edge of the deck, from the riverside road east past the Sunday Game hall. They keep clear of the deck, the road, the walk, the canopies, the crescent, the kiosk and the hall footprint (exact rotated rectangle).
- Checked from the air by day, top-down against the satellite, and at night from the user's camera. Console clean.
- Not done: the round rides and striped tunnel east of the hall; the footway on the river side is not raised as a kerb.

### Ba Son bridge vs. the user's three drone photos (2026-12-09, bridge.js, bank.js, layout.js)
- Photos: a drone shot down the Thủ Thiêm ramp and a side view of the pylon. The pylon is an inverted U whose legs close in a rounded hairpin loop, not a point. Both sides of the ramp are lined end to end with tall, dense, dark-green round crowns reaching the parapet. White triangular fins run under the deck edge.
- Pylon: legs now end 7 m apart at about 107 m and join in a rounded hairpin (lofted with an in-plane cross-section; loft() now takes a side function). The aircraft light sits on top of the loop. Cable anchors are unchanged.
- Deck: white fins (a diagonal strut and a drop) at every centre-line point on the raised spans, both sides.
- Trees: bridgeBelt() now plants both sides from x 96 to 340. The front row sits hard against the deck edge (scale 1.25-1.45) with looser rows behind, all dark green (no flame trees). isOpen() takes an optional bridge clearance (default 19) so the north side can come to 14.5.
- Checked from the photo's drone angle, the pylon head-on, and the deck underside from the water, by day. Console clean.
- Still differs: crowns look lighter and more yellow-green in strong sun than in the photos; the girders under the deck are red, while the photo shows a pale underside; the skyline towers are generic (the real one has the tiered tower on the right).

### D-Joy lot rearranged to the user's satellite crop (2026-12-09, layout.js, bank.js, djoy.js, playground.js, life.js)
- Method: rendered an exact orthographic top-down of the model (render target, metres grid) to compare with the satellite. Anchoring on OM put the south end about 15 m off against road N12 (the model's lot is slightly stretched north–south), so the south half is placed relative to the pickleball block on N12 instead.
- Pickleball block: stays on N12 at (201, 282), narrowed to the satellite width (w 37, cells 8.6 m).
- PADS are now two grey court slabs with blue courts, white lines, nets and posts, plus a few kids' ride-on cars round the edge. A long two-court slab sits mid-lot at (171.5, 252.5), 46 × 11.8 m. A wide three-court slab sits beside N12 at (159.2, 283.4), 26.5 × 19 m. New helpers padAt and inPads; isOpen keeps 2 m clear of them.
- Carousel moved to the red round roof just north of the courts (199.5, 246.5); the bouncy castle sits on open sand at (204, 226).
- Light tunnel moved to the pink-striped tunnel beside Sunday Game: centre (218.6, 189), 30 m long, ry 1.024, with its entrance and tables at the south end. TUNNEL is now rotated; the funpark view follows it.
- Market stalls moved into two rows west of the long slab (x 140–163). Parasols, crates, planters and bunting were moved or filtered off the slabs.
- LOT now wraps the block's north-west corner. A new sandApron() carries the sand south of the bank ground down to the N12 footway, on both sides of the block (the area was bare lawn and mud before).
- Checked top-down against the satellite and at eye level. Console clean.
- Still differs: the stalls and kiosks the satellite shows east of the lot (pool, ice-cream stall, white sheds) are not built; the kids' cars are simple blocks.

### Playground and pickleball moved; grass wedge on the Starbucks-corner road removed (2026-12-09)
- User screenshot of the lot with an arrow: the playground belongs back on the open sand in front of the bridge-corner trees, and the pickleball block should sit close against the Opera residence.
- Bouncy-castle playground: new CASTLE = (242, 196), r 10 in layout.js (the castle, its court and clearance for trees and the lot all follow it).
- Pickleball block (DJOY) now at (238.6, 295.7), still on N12, its east side against the Opera residence. The two court slabs and the carousel moved by the same +37.6 m east, keeping the satellite spacing; the drop tower and the d-joy view camera moved too. LOT, the sand apron and the tree belt were adjusted around them. Checked with a top-down render.
- Grass error near Starbucks (user screenshot): ground() in bank.js ends at z 277 and the N12 junction asphalt starts a little further south, leaving a lawn wedge across the road. New roadTail() lays the bank road's asphalt, gutters and footway edge over that gap (z > 275.5). Checked at eye level and top-down.
- Still differs: the Aga ice-cream stall, pool and white sheds east of Sunday Game are not built.

### Junction near Starbucks (N12 / Nguyễn Thiện Thành) rebuilt (2026-12-09, streets.js)
- Problems in the user's screenshot: the street asphalt sat 0.22 m above the bank's ground with no kerb face (a bare cliff at the seam), the junction polygon had razor-sharp corner points, the footway edges did not follow them, and a lawn wedge showed where the bank road ended.
- Corners are now rounded: cornersOf() finds each kerb corner and cuts it with a real circular fillet (up to 7 m radius, limited by how far the neighbouring arms run straight). The junction asphalt follows the arc, with a stone kerb band along it and paver footway around it (the footway of each street arm now continues out of the junction too).
- Way 578 (the bank road continuing into the street) now starts one point back inside the bank and ramps from the bank's ground height to the street height over 13 m, so there is no step. The overlap patches that padded the hull of each junction are shorter.
- roadTail() in bank.js (added earlier) still covers the strip between the painted bank road and the street.
- Checked top-down and from two eye-level cameras; console clean after reload (one stale error in the log came from the load before the rewrite).
- Still differs: the bank's own asphalt (#3a3c3f) is a little darker than the street asphalt (#55565a); the two-tone is faint at the old seam. A shared asphalt colour would fix it but also shifts every far road.

### Edge lines no longer cross the junction curves (2026-12-09, streets.js)
- User: a white line ran straight across the mouth of the rounded corner. The white edge lines were baked into the street asphalt texture, so they ran right up to the junction and past the start of the curve.
- They are now separate strips (edgeLines) that stop a few metres before each junction (junction.cut = longest arm reach + 7 m at a crossing, +3 m otherwise). The texture no longer carries them.
- Checked from the NW eye-level camera: the curves are clean, lines end before the zebras. Console clean.

### Bank-road mouth: wedge and stray edge lines removed (2026-12-09, streets.js, bank.js)
- User screenshot: a dark hard-edged wedge at the mouth where the bank road meets the junction, with white edge lines ending on it. The bank's painted asphalt (#3a3c3f) was darker than the street asphalt (#55565a), so the overlap of the two showed as a wedge; the street's edge lines also started inside the bank, on top of it.
- Bank asphalt (ground and roadTail) is now #4b4c50, close to the street colour, so the seam is gone. Edge lines on the ramp (first 14 m of way 578) are omitted.
- Checked from two eye-level cameras; console clean.

### Opera Residence pool deck polish (2026-12-09, residence.js)
- Reference: web search and the CBRE / VIR articles only confirm "an impressive combination of pools" with no description, no photos; the existing layout (long infinity pool, lagoon, spa, cabanas) was kept and only the pool detail was improved. A pool brochure or the project site would give more.
- Added: drifting ripples and a scrolling caustic-light layer on the pool floor; stronger depth shading; swim-lane centre line, T-ends and white tile borders on the floor texture; a thin water sheet and dark catch trough at the infinity edge; rounded stone coping along the deck side and ends; glowing underwater wall lights (night); rolled towels on alternate loungers; two shower columns.
- Checked: day from above and night from the river side; console clean. Not checked: sunset, eye-level on the deck.
- Still weak: the floor lane line bends with the pool's wavy outline; no real reflections.

### Opera pool: guests, waves and stone, from the user's TikTok (2026-12-09, residence.js)
- Reference: TikTok by luxuryhomeshcm (night frames: city lights streaking across the water, infinity edge melting into the river), plus three user screenshots (rippled blue water with sky reflections, dark veined stone coping, wide timber boards, stone-clad planters, orange lifebuoy).
- Water: three ripple layers cross at different scales and drift (shader patch on the pool water material), stronger normals and sky reflection. Coping is now dark veined slate.
- Guests in swimwear (code-made stylised figures built from joints): two swimmers in caps doing lengths, a pair chatting in the shallows, two leaning on the infinity edge, waders, one in the lagoon, four sunbathers on loungers. A lifebuoy was added on the rail.
- Checked by day from above and from the river side; console clean. Not checked: sunset, new people at night, hover reaction (none built).
- Still weak: guests are simple mannequins; no skyline reflection streaks on the water at night; deck boards are not as wide as the photos.

### Opera pool: real people models in swimwear, night skyline streaks (2026-12-09)
- People: the code-made mannequins were replaced by the project's own Rocketbox people. scripts/make-people.py got a "swim" kind: clothes are repainted as bare skin (skin tone sampled from each face), with a bikini top and a sarong or board shorts in a suit colour; sleeves are slimmed to the arm. sw1/sw2 (Female_Adult_02: teal and coral sarong), sw3/sw4 (Female_Adult_12: yellow and navy board shorts); poses stand, crossed, sit and walk0-7. poolGuests() in residence.js places them in the crowd (life.js): wading and chatting, leaning on the infinity edge, two wading up and down, two sitting on the coping, one in the lagoon, four sunbathing on loungers with sunglasses.
- Water: three ripple layers, stronger sky reflection; night streaks of skyline light (gold, pink, cyan) drifting over the pool; night glow of water and tiles lowered.
- Checked: day close-ups and night from above, console clean (after a duplicated-block fix). The last glow reduction was not re-viewed.
- Still weak: no men (the male models wear long trousers, so no swimwear variant yet); sleeves and waistbands have slightly ragged paint edges; swimmers are wading only.

### Men at the Opera pool (2026-12-09, make-people.py, residence.js, people.js)
- sw5 (navy) and sw6 (coral): Male_Adult_09 with the T-shirt repainted as bare chest, jeans cut to board shorts at the knee, lower legs bare and eased in to the calf. They wade, lean on the edge, sit on the coping and sunbathe (4 of the 13 guests). MALE regex in people.js includes sw5/sw6 so sunglasses fit.
- Checked in the day view wading; console clean. Not checked: men sunbathing and sitting close up, night.
- Still weak: lower legs and bare feet are a bit thick (shoe shape kept); ragged waistband edges.

### Edge lines removed on the bank-road street leg (2026-12-09, streets.js)
- User screenshot: a long white edge line ran diagonally across the junction asphalt at the mouth of the bank road. The leg that continues the bank road (way 578) no longer gets white edge lines at all; its centre dashes and the other streets are unchanged.

### Edge lines now stop 18 m before crossings (2026-12-09, streets.js)
- User screenshot of the Highlands-corner junction: diagonal edge lines ran along the leg right at the kerb curve. Edge lines now stop `reach + 18 m` from any crossing (was +7), so the corner mouths are plain asphalt. Checked from the river side; console clean.

### Seam line across the bank-road mouth removed (2026-12-09, bank.js)
- User drew a red line across the road where the bank road meets the junction: a thin pale line from the start edge of roadTail()'s ribbons (z 275.5), lying across the asphalt. Found by raycasting the pixel to world (94, 275.5). The ribbons now start at z 266, deeper inside the painted bank ground (same colours), so the start edge is hidden. `camera` is also exposed on window.__w for debugging.
- Checked at eye level from the junction; console clean.

### Pool: more bikini guests, stronger waves (2026-12-09, residence.js)
- Swimwear already existed (sw1–sw6, repainted Rocketbox bikinis / board shorts); added 3 more waders mid-pool so more are in view.
- Waves: normalScale 1.4→2.3, layer weights 1.15/1.7, plus a drifting "swell" streak layer and expanding white splash rings (2 per wader, 7 spots) at the waterline.
- Checked from the deck and a low water-level view in day mood; console clean. Not re-checked at sunset/night.

### True two-piece bikinis (2026-12-09, make-people.py)
- User's reference: Pinterest-style triangle-top string bikinis. Women's swim repaint now draws triangle cups with halter straps and a band, bare midriff, high-cut string bottoms; everything else (thighs, calves, feet) is skin. sw1/sw2 moved off the skirted Female_Adult_02 to Female_Adult_05 / 08 (no skirt geometry). Checked in day mood at deck level; legs/skin seam at the ankle and night not checked.

### Ripple flash fixed; summer outfits restored (2026-12-09)
- Splash rings popped in at full opacity when each cycle restarted; they now fade in over the first 18% (residence.js).
- User preferred the earlier summer look: women's swim repaint reverted to bikini top + sarong (sw1/sw2, Female_Adult_02) / board shorts (sw3/sw4); the two-piece experiment is removed from make-people.py.

### Pool: no swimmers, clothed deck guests, hover ripples (2026-12-10, residence.js, main.js)
- Removed every guest in/at the water; poolGuests() now returns 6 standing and 2 strolling guests on the timber deck in ordinary summer clothes (random Rocketbox looks), because the painted swimwear hands looked bad.
- Pool water now reacts to the pointer like the river: main.js pointermove calls stirPool(); a 16-slot trail feeds the pool shader (rings in the normals plus a pale crest). Also drifting sparkle glints layer; splash rings around people removed.
- Checked: ripples seen from a high view; clothed guest seen at deck level; console clean after the last fix. Hover not tried with a real mouse; sunset/night not checked. The camera drifted away during tests (the app's own motion), so the foam crest was not seen in a close shot.

### Glowy sunflower field (2026-12-10, sunflowers.js, centralpark.js)
- Petals glow from within (emissive 0.1 + 0.5 gold + night boost via MOOD.uNight); a soft golden haze sheet 1.6 m above the field (opacity follows the mood); 1,100 drifting, twinkling pollen / firefly points over the blooms, larger and brighter at night.
- Checked day (subtle), sunset and night from the park view; night first blown out to a yellow mass, then toned down (emissive 1.5 to 0.6, haze night boost 0.2 to 0.03). Console clean.

### Waterbus station night lighting (2026-12-10, new pierlight.js, pier.js)
- Night-only (MOOD.uNight): warm light pools + halos along the promenade, cool pools on the floating dock, warm glow round the boats, cyan LED edges on the dock/gangway, warm LED line on the river edge, pink LED on the waiting roofs, fairy-light strings (twinkling bulbs on slim posts) along the walk, and seven shimmering gold/cyan/pink lamp reflections across the water.
- First reflections looked like zig-zag arrows; reshaped into straighter broken bands. Checked at night from the pier view; console clean. Not checked at sunset (nothing shows by design).

### Storybook island at the quiet corner (2026-12-10, new storybook.js, corner.js)
- User sent a stylised fantasy-game reference (lilac hero tree, saturated yellow-green trees, mossy rocks, tall grass, mist) and asked for the generic planted island by the junction (the island in corner.js, around x 91, z 296) to look "a little like this", without more water.
- Replaced its hedge ring, 240 shrubs and six trees with: a pale twisting-trunk hero tree with a lilac crown (shadeTree with a lilac palette, recoloured trunk plus spiral bark ridges), four yellow-green rim trees, six mossy boulders, ~900 long grass tufts with lilac/pink/white/yellow wildflowers, drifting mist sheets, 260 rising petals/fireflies, and a lilac light pool at night. The island's ground is a brighter green. Timber seat tops kept.
- Checked day and night from a west-of-junction view; console clean. First version's crown was small, so the hero tree was scaled up (1.45 to 1.85) and not re-viewed afterwards. Sunset not checked.

### More outfits for the street crowd (2026-12-10, make-people.py, people.js)
- New models: fd1–fd6 (summer dresses on the long-skirted woman: buttercup flowers, sky-blue dots, coral, mint blossom, white linen, lilac dots), ft1–ft4 (new tops on the trousered women), md1–md5 (new shirts on the men). Poses stand, phone, crossed, sit, walk0-7. 15 new GLBs of 3–5 MB each (about 60 MB more people models), made from the existing Rocketbox bodies.
- lookFor() now picks them for people on foot (twice as likely as the old outfits); riders and special poses are unchanged; MALE regex includes md*.
- Checked in the day view at the Katinat plaza: pink, blue and green shirts and floral dresses seen; console clean. Not checked: sunset/night colours, every dress close-up. Download size is a concern if the world is shared.

### Quieter night, real bark on the storybook trees (2026-12-10, storybook.js)
- User: the trees should not glow so much at night, and the hero tree needs a bark texture and a hi-fi look.
- Trunks of the hero tree and the four rim trees now use the project's bark_brown_02 picture (grain3d, projected in world space) with a pale warm tint; the white spiral ropes are removed. Night: lilac light pool 0.42 to 0.1, mist and petal boost cut to almost nothing.
- Checked day (close view of the trunk) and night; console clean. Sunset not checked. The day trunk reads slightly grey-green; could warm it.

### Bánh mì cart moved out of the trees (2026-12-10, bank.js)
- The teal bánh mì cart was hidden under trees on the lawn at (133, 197). Moved to open sand at (151, 203), facing east into the plaza, beside the parked-scooter row. Checked from above; clear and visible.
- Weak-3D audit started (day view of the sand market plaza): plain cube crates and stools, flat sand ground, repeating scooters, flat pickleball fencing. Not yet fixed.

### Market crates and stools rebuilt (2026-12-10, new marketprops.js, bank.js)
- Stall seating is now four moulded plastic stools (dished seat, slotted skirt, splayed legs, ring brace, rubber feet) round a low steel table with a tea tray; the cube crates behind stalls are now two heaps of ventilated slatted crates (some with bottles) with LPG gas bottles (collar, valve, foot ring).
- Checked in day views of the plaza; console clean. Items are small, so detail only shows up close; not checked at night.

### Beer-drinking group by the river rail, cart moved again (2026-12-10, new picnic.js, pier.js, bank.js)
- Reference: friends sitting on a mat on a river promenade with food, beer and a karaoke speaker. Built beerPicnic(): blue woven mat, plates (snacks, squid, chillies), bowls, bottles and cans (some lying), foam cooler with cans, sandals, bag, and a battery speaker on wheels with two woofers, handle, antenna and red LED; plus a soft warm light pool at night. Five men sit on the ground (pose ground, models m09/m10) facing the middle. Placed on the paved promenade south of the gangway, pier frame (-16.3, 27.5), clear of the cafe terrace and benches.
- Bánh mì cart moved off the scooter row to (144.5, 196) on open sand near the lawn edge.
- Checked in day only; night not checked; no console errors.

### Casual beer group, and a Grab driver napping on his bike (2026-12-10, make-people.py, pier.js, life.js)
- Beer group now wear the casual coloured shirt models (md1-md5, regenerated with the ground-sitting pose) instead of the jacketed ones.
- New pose 'nap' (grab1 model, green Grab top): seated pose tipped back 70 degrees about the hips (new 'tilt' option in make-people.py), one leg stretched, one knee up, arms down. Placed on parked scooter number 10 in the row at (161.5, 203.5): he lies back on the seat with his feet over the handlebar, after the user's reference photo.
- Checked in day view; console clean. His hands lie at his sides rather than folded on his chest. The scooter-row rebuild (varied parking, helmets, bags, bay lines) was started in planning but not yet built.

### Scooter row rebuilt, beer groups moved onto grass (2026-12-10, new parking.js, picnic.js, life.js, pier.js)
- Parked scooters (both rows) now lean 4-7 degrees on the side stand, sit at their own angle and size, and about a third each carry a helmet on the seat, a bag on the handlebar or a top box; white bays are painted on the sand. The napping Grab driver's bike stays upright.
- Beer groups: the platform one is gone. Four groups sit on lawns, each with its own mat (red striped, green, teal, purple), people and drinks: two on the lawn north of the pier, one on the Thu Thiem park lawn (122, 209), one on the lawn at the junction (134.5, 309). A warm light pool at night each.
- Checked in day view, no console errors; night not checked. Orange group on the island lawn was dropped because trees hid it.

### Sand lot given depth (2026-12-10, new sandwork.js, bank.js)
- The packed-sand lot (market plaza, scooter row, aerobics ground) was a flat painted texture. Added real small objects over it: about 4,000 pebbles in drifts and singles (three sizes, five pale tones), about 5,000 dry leaves (more near the edges), about 400 weed tufts and tiny white and yellow wildflowers creeping in at the lot edge. Kept off the pads, courts, tents, castle and ruins.
- Checked day view only; the effect is subtle from far and shows up close. Night not checked. The base colour is still a single sand tone; worn paths or footprints could come next. Console clean (the two old 'inside' errors came from an earlier reload).

### Pickleball fence rebuilt (2026-12-10, djoy.js)
- The fence was two flat planes per side (sponsor strip and net). Now: a concrete kerb all round, separate sponsor panels (12 per long side, 15 per short side, four board designs, dark frame, readable from both faces) bolted between posts, a steel rail above them, a top rail and a tension cable for the green netting; posts are thicker with concrete feet and ball caps.
- Checked day view, close and medium; console clean (two stale 'inside' errors are from an earlier reload). Night not checked; no gate door yet.

### More napping Grab drivers (2026-12-10, life.js, parking.js)
- Six sleepers now: three in the scooter rows (two on the market-plaza sand row, two by the D-Joy gate row, counting the original), one on a bike of his own on the paved promenade by the pier benches, one on the paved plaza beside the lilac island. All on paving or sand, none on a road. Standalone bikes get no painted bay.
- Checked the pier and plaza ones in day view; the two D-Joy gate ones not looked at individually.

### Bridge right-hand side: fewer trees, lamps, flowering plants (2026-12-10, bank.js)
- Assumed "right side" = the sand-lot side of Ba Son bridge when heading toward Thu Thiem (south side, the dense tree belt). Dropped about 45 percent of its trees. Added a new verge() under that belt: 10 slender plum-coloured double-arm lamps with brass fittings and warm lanterns (glow after dark, each with a soft light pool), flower beds in five colours (magenta, orange, white, lilac, yellow; about 116 clumps), 63 ornamental grass clumps, 25 shrub clumps, and a few pink and golden blossom trees.
- Checked in day view close to the belt and at night from above; the lamps are mostly hidden by the remaining trees from drone height. Console clean.

### Glass-dome side trees thinned, fenced side courts, toy cars removed (2026-12-10, bank.js, decor.js)
- "Right side" confirmed as the glass-dome (north) side too. Both bridge verges now drop about half their trees (bank.js bridgeBelt), and decor.js plants 40 percent fewer blossom trees, so the lawn and sky show through.
- The two side pickleball slabs (PADS) now have chain-link fences: steel posts on concrete feet, top and bottom rails, green mesh, and a gate gap on one end (padFence in bank.js).
- Removed the small white toy cars that were parked around those slabs.
- Checked in day view from above; console clean. Night view of the fences not checked.

### Court fences fixed (2026-12-10, bank.js padFence)
- Bug: the fence panels and rails were turned 90 degrees, so they stuck out as long diagonal sheets. Fixed the angle.
- Now one short fence per court (2.6 m high, darker green mesh, steel posts, gate gap on one side) instead of one wall round the whole slab. Checked in day view only.

### Glass-dome park: fewer trees, more flowering plants (2026-12-10, bank.js, nature.js)
- bank.js groves: 24 to 15 clumps, smaller clumps, lone trees capped at about 105 (was 205). Each tree gets more flowers round its foot.
- nature.js: scanned island trees cut from 7 to 3 percent of drifts. Added about 1100 ornamental drifts across the lawns in seven colours (magenta, orange, white, lilac, yellow, coral, blue), plus tall grass tufts and soft shrub clumps.
- Checked in day view from above, console clean. Night and close-up views not checked.

### Plants kept off people, and planted in patches (2026-12-10, nature.js, bank.js)
- New flower drifts, grass tufts and shrubs are now about half their earlier size so they stay below knee height and do not hide walkers.
- The new planting follows a soft "vegetation map" (smooth wave mask), so it gathers in patches with open lawn between, not evenly everywhere.
- Checked from above in day view only; close-up near walkers seen once before the mask was added.

### Katinat Coffee & Tea House: aesthetic pass (2026-12-10, katinat.js)
- Research: searched for the Thu Thiem shop (opened early 2024, central in the riverside park opposite Bach Dang). No source describes its building shape or materials, so the existing round tea house (built from OSM, satellite and map photos) was kept and not re-invented. Other Katinat stores are known for patterned glass block and warm, site-specific design.
- Added: frosted dot band on the lower glass, warm timber slat soffit under the eaves, hedge crowning the back of the roof, door canopy with two lamps, pendant lamps over the indoor tables, menu board, two pairs of navy and gold planters with white flowers flanking the steps, and warm light pools on the terrace after dark.
- Checked: day and night from the Katinat camera, console clean. Weak: the interior still looks dim at night from outside; the door canopy is a little heavy and hides some of the door.

### Thu Thiem Riverstage plaza, from the user's drone photo (2026-12-10, stage.js)
- Reference: the user's aerial photo (oval plaza of long grey and cream stone bands with speckled mosaic strips, a round stepped stage on the lawn, staked young trees, pale footways). Web search only gave the address (16bis Nguyen Thien Thanh) and a "music box" curved-roof description, nothing on the paving or the round stage.
- Replaced the fan arcs and spokes with parallel diagonal stone bands (five tones, varied widths) with scattered pale mosaic chips on alternate bands and a pale kerb ring. Replaced the flat round bed by a stepped round stage: five concentric steps with risers, striped timber floor, four lighting trusses, speakers, warm edge light. Young trees round the plaza now stand on three timber stakes.
- Checked in day view from above and from the stage; not checked at night or at the real photo's exact angle. Console clean. Not done: the two round pavilions in the photo were not changed, and the plaza is a circle where the photo's is an oval.

### Riverstage plaza made an oval (2026-12-10, stage.js)
- The plaza is now an ellipse (32 by 22.5 m, long axis along the stone bands, same centre). Stripes, kerb rings, umbrellas, lamps and young trees all follow the oval. Checked from straight above in day view, console clean. Night not checked.

### Riverstage hall re-clad from the user's photos (2026-12-10, stage.js hall())
- References: the user's ground photos (mirrored steel fins above a glazed ground floor, two polished bands, dark portal with planted beds, name on the roof edge) and the VTC aerial photos (flat pale roof, silver banded drum, separate LED billboard on poles, triangular exhibition hall, staked young trees, curved pale mosaic footpaths).
- Changed: white rings and pilasters replaced by 7.8 m tall mirrored fins (six silver tones, each turned a little from its neighbour) with two white polished bands; dark entrance portal with canopy and two steps; low stone-edged planted beds (shrubs, grasses, pink and white flowers) either side; the blue screen box on the hall roof removed (the real billboard is separate); blue carpet removed.
- Checked in day view from the plaza. Not checked: night, the entrance from straight on (Highlands hides it from the plaza), the glass drum beside the hall, curved mosaic footpaths on the lawns (not built yet).

### Billboard behind the Riverstage raised (2026-12-10, layout.js SKYLED)
- The orange BIZMAN MEDIA screen behind the hall (second SKYLED entry) now has its lower edge at 14 m instead of 9 m, so it rises clear of the hall roof and lettering. Checked in day view; the poles scale with it. Night not checked.

### D-Joy lot: sand changed to worn concrete (2026-12-10, bank.js, sandwork.js)
- The big lot (and its south apron) was painted packed sand; now poured concrete in two greys: 6 m slab tones with fine joints, oil and water stains, hairline cracks, faint tyre tracks, grey chips instead of sand-coloured pebbles. Leaves and weed tufts stay. Checked in day view from above and low; night not checked.

### Highlands Coffee (Thu Thiem Park): 3D detail pass (2026-12-10, highlands.js detail())
- Research: Vietnamese and English searches found no page describing this branch's building, so the existing round café (from the satellite view and map photos) was kept and not re-invented.
- Added: stone step ring round the base; 72 timber rafters and downlight discs under the eave; railed roof top with 18 planters and two air-conditioning units; brass door pulls, red mat, A-frame menu board; bar stools, two espresso machines and a row of cups at the counter; pendant lamps over the indoor tables; warm light pools under the umbrellas and inside after dark.
- Checked from the Highlands camera in day and night, console clean. Not checked: from the river side or above.

### Highlands Coffee polish from the night photo (2026-12-10, highlands.js)
- Reference: the user's night photo (red neon bands on the eave, curtain of hanging red baubles, big lit red ribbon bow, tropical plants inside the glass, wooden tables with bentwood chairs, wooden trough planters).
- Added: two red neon bands on the fascia, three rows (about 390) of glowing hanging baubles with warm wires under the eave, a glowing red tube bow replacing the flat rosette, seven small palms with shrubs inside along the glass, wood-top tables.
- Checked at night from the Highlands camera, console clean. Not checked: close-up day view of the bow and baubles, palm scale from inside.

### House of Paint shopfront polish + board raised (2026-12-10)
- houseofpaint.js: readable large "HOUSE OF PAINT" sign (2048 px texture) with glowing pink tube frame, spray-splash plinth under the glass, 9 downlights and warm strip under the canopy, sliding-door trim, two planters with shrubs, pallet bench with cushions, bin, bike rack, pink light pools at night.
- layout.js: second SKYLED board (orange BIZMAN billboard behind the apartment) base 14 -> 21.
- Checked in day from the front and from a distance; console clean. Not checked: House of Paint at night.

### LAR Asian Izakaya detail pass (2026-12-10, lar.js)
- Reference: Google Maps satellite (oval pavilion, pale concrete roof with parapet, inner ring and a low spiral wall).
- Roof top rebuilt as flat pale deck + parapet + inner ring + spiral low wall + two plant units (replaces the stepped cake). Added: 40 red paper lanterns under the eave, noren panels over the door, timber slat screens, sake barrels, A-frame menu board, 90 string-light bulbs, pink neon strip round the deck.
- Checked at night from the plaza; console clean. Roof spiral orientation fixed after an aerial check; re-check after reload.
- LAR roof follow-up: radial streaks were z-fighting between coplanar roof slabs; removed the extra slabs, spiral wall (380 blocks) now reads cleanly from above in day. Not re-checked from above at night.

### LAR rebuilt from the user's street photo (2026-12-10, lar.js)
- Reference: Google Maps street photo (dark saucer roof with blue-lit shoulder, red neon ASIAN IZAKAYA on the upper drum, big white block LẢR on the roof, steps with riser lights, Heineken boards, rabbit mascot, white hostess podium, radial rafters + downlights).
- Added a dark drum (1.28 m) above the eave with blue/violet neon rings and red neon lettering; roof deck + spiral lifted onto it; white LẢR block sign; 3 stone steps with lights; thick door columns; podium; 40 radial rafters with downlights; two A-frame boards; rabbit mascot; warm LED strip on the deck edge.
- Checked at night from the plaza, console clean. Not checked: day close-up, rabbit up close.

### Thu Thiem Stone Sculpture Park (Công viên Điêu khắc đá Thủ Thiêm) rebuilt step by step (2026-12-10, stage.js)
- Reference: Google Maps satellite (round lawn ringed by one pale loop path, cross path east and west, a few big pale stones, dense tree wall, shrub edge).
- Step 1: layout: tilted oval lawn, single loop path (pale, two tones) with inner lawn, 9 mown patches in two greens, cross paths, replacing the two separate rings.
- Step 2: 9 carved stones (3 kinds on plinths, taller, two-tone stone) + 7 boulders, 8 benches and 8 low lamps along the loop, dense ring of ~150 tree tries plus a shrub/flower understorey (120 spots).
- Checked in day from above and from the ground; console clean (the "TH already declared" line was from a mid-edit load, fixed). Not checked: night, the cross path ends meeting the lane.
- Sculpture park night check: park was dark; added warm light pools under the 8 lamps and half of the stones (stage.js glowAt + lightPools). Re-checked at night from the lawn, console clean. Still weak: lawn reads flat dark; no uplighting on the tallest pieces.
- Sculpture park: glowing warm plinth pads under every carved stone (night). LAR day close-up checked: drum, neon lettering, LẢR sign, steps, lanterns and arcade all read; the LẢR sign sits in front of the Riverstage lettering from this angle.
- Follow-ups: LAR roof sign made smaller (6.6 x 2.8) so it no longer swamps the Riverstage lettering; sculpture lawn gets two soft cool-blue night pools so it is no longer a flat dark green. Checked at night, console clean.

### Weak-point pass: carved stones and rabbit mascot (2026-12-10, stage.js rock(), lar.js)
- Weak points found: sculpture-park stones were smooth primitive blobs; LAR rabbit was a few spheres.
- AI model attempt: Magnific text-to-3D (Tripo) for a carved monolith, a balanced-stone cairn and the rabbit was refused: last subscription payment failed, nothing generated, no credits charged. Not retried. To redo with AI later: fix billing, then regenerate (faceLimit 20000), check topology/licence, import GLB.
- Procedural fallback: rock() = noise-displaced flat-bottomed sphere. 9 sculptures now rock monoliths with finial or 5-stone cairns; 7 boulders use rock(). Rabbit rebuilt with body, head, muzzle, nose, tall ears with pink inner, round glasses, straw hat with band, apron, arms, feet, bottle.
- Checked in day (park from above, rabbit from the plaza), console clean. Not checked: night, Katinat interior dimness (still open).

### Riverstage hall night lighting (2026-12-10, stage.js hall())
- Weak point: hall was almost black at night. Added warm edge lines above/below both polished bands and along the roof edge, warm window panes on the upper floors (about 1 in 5 brighter), 8 downlights under the entrance canopy, 10 uplights in the front beds, warm light pools at the entrance and round the base, roof lettering emissive 0.45 -> 0.9. No change to shape or materials by day.
- Also: LAR rabbit mascot removed (user request).
- Checked at night from the plaza, console clean (the 500 line is from an earlier mid-edit load). Not checked: day view of the new panes, hall from the river side.

### Far land trimmed (2026-12-10, far.js)
- User asked to drop the far area beyond the boards ("far land only"). Map buildings more than 650 m from the river bend (FAR_CUT, centre 120,420) are no longer built, and the six distant skyline tower clusters are removed. Landmark 81 and everything near the river, boards and parks are kept. The flat ground plain itself is unchanged (no void at the horizon).
- Checked at night from two river views, console clean. Not checked: day view, Landmark 81 line of sight. Revert = git checkout ee3f2cc -- src/city/far.js
- Far ground trimmed (far.js): land slab 2200 -> 1150 half-size; far roads and green patches beyond FAR_CUT no longer built. Beyond the edge the dark water plane shows, so the horizon reads as open water. Runtime geometry only: the downloadable size is dominated by public/models/people (177 MB of 223 MB), bason.json is 0.45 MB.
- Undid the far ground shrink (02d5a7a): with LAND 1150 the river outline ran outside the ground slab and the river got filled with ground. far.js is back to the state at 8db7e4c (far buildings and tower clusters still removed, ground and river as before). To shrink ground safely later, clip the river holes to the slab first.
- Far plain cut properly (far.js keepInside + KEEP box x -120..395, z -150..900): ground, far roads and green patches are discarded in the shader outside the box, so the river outline and slab are untouched (the earlier slab-shrink filled the river). Beyond the box the dark water shows. Checked at night from two views, river intact; day not checked. Runtime geometry is the same; this is a visual cut, not a file-size saving.
- User said the far cut was too much and the north-side buildings must stay: far.js restored to ee3f2cc (far map buildings and the six skyline tower clusters are back) and the ground cut kept only as a small east/south trim (keepInside box x < 520, z < 1100, nothing cut north or west). Checked at night: north (bridge side) and Thu Thiem views, river intact.
- Undid the far ground trim completely (user: something missing): far.js is exactly as at ee3f2cc, before any far-land change. Buildings, skyline, ground and green all back.
- Far ground cropped (far.js): the 4400 m square slab is now a rectangle sized from the extent of all map data (river, buildings, green, roads) plus 120 m, so the empty green on every side is cropped and the river outline always lies inside the slab (no water replacement, no shader cut). Checked at night from a high view, console clean; not checked from the ground at each edge or in day. Revert = git checkout 3ab99e4 -- src/city/far.js
- Water behind the crop removed (far.js bounds + main.js): the reflective water plane is scaled/centred to the cropped ground rectangle (was 4400 x 4400), and map water polygons outside the slab are not built. Honest note: the plane is one quad, so this saves little GPU time (the cost is the reflection pass, same size texture), but nothing renders outside the crop. Checked at night, high view and ground view, console clean.

### People models: size analysis + Landmark 81 grass (2026-12-10)
- People GLBs (50 files, ~177 MB): the textures are already small WebP (~0.4 MB each). The weight is geometry: every file stores each pose as its own mesh in full detail (hi, ~6200 verts) and light (lo, ~1600 verts) versions, about 32 meshes per person. I tried quantising normals/UVs/colours on a copy: only 5% smaller (185.7 -> 176.3 MB), not worth the change, so the copy and script were deleted and the originals are untouched. Real savings need mesh compression (meshopt or Draco, needs an npm package download and loader setup) or dropping poses/hi versions.
- far.js: a 170 m grass pad under Landmark 81 (it stood beyond the cropped ground). Other far tower clusters beyond the crop still float over the void.
- far.js skyline: towers whose footprint would hang past the cropped ground are no longer built (onGround check). Landmark 81 stays on its grass pad. Checked at night from the Landmark corner and a high view. Not checked in day.

### People models compressed with meshopt (2026-12-10)
- Installed nothing permanently: ran npx @gltf-transform/cli meshopt --level medium on all 49 people GLBs into public/models/people_small (177 MB -> 59 MB, f11: 6.9 -> 2.0 MB). people.js now uses GLTFLoader.setMeshoptDecoder (three's bundled decoder) and loads people_small by default; add ?full to the URL to load the originals for comparison. Originals are still in public/models/people (not deleted).
- Checked at night: all 43 models requested from people_small, 200 OK, console clean, guests at LAR tables look right. Not checked: every pose close-up, day view, the guide/Grab riders up close.

### Tighter crop on the west/north side (2026-12-10)
- far.js: the visible ground is now cropped to where the buildings are (3rd-97th percentile of building centres + 150 m, never smaller than the hand-built area) instead of the bounding box of all data. The full slab stays (so river holes stay valid) and fragments outside the crop are discarded in a shader (keepInside). Far buildings, trees, roads, green polygons and skyline towers outside the crop are no longer built. Water plane follows the crop.
- Checked at night: high view and a west-side view, console clean, river intact. Landmark 81 (outside the crop) keeps its grass pad, which now floats as a disc over the void: not checked in day.
- Landmark 81 side refilled: far.js crop now keeps the full data extent on the north/east (x1, z0) and stays tight on the west/south. Skyline towers there are built again. Checked at night, high view, console clean. Day not checked.
- UNDO of the meshopt people copies (user screenshot of the aerobics class: bodies cut off at the thigh and sunk in the ground). Originals show full legs with ?full, so the compression broke the poses. people.js loads public/models/people again; people_small deleted. Real size is back to ~282 MB. A safer way to cut it would be dropping the unused hi/lo versions or poses per person, not mesh compression.
- People compression, fixed (2026-12-10): the legs were cut off because meshopt moves each pose's scale/offset onto its glTF node and people.js reads only node.geometry. people.js ready() now bakes that node matrix into float positions. Recompressed all 49 files into public/models/people_small (177 -> 58 MB), loaded by default, ?full for originals. Checked at night: aerobics class (full legs), LAR seated guests, console clean. Not checked: every pose, day view, riders/guide close up. Pose trimming alone would save only ~13% (128 of 952 meshes unused), so it was not done.
- Originals moved to assets-src/people-originals (not served); people.js always loads people_small; ?full removed. public is now ~105 MB.
- Day check (2026-12-10): high views from the west and the Landmark 81 side look right, crop edges hidden by haze, console clean. Build: dist ~105 MB real (largest file croc_fixed.glb 14.6 MB), JS 1.3 MB (0.4 MB gzip). Static site, no server code.
- far.js: far buildings and skyline towers whose footprint touches the river polygon are no longer built (inRiver). Checked day, two high views: river clear. Loading screen today is only the text 'Painting the riverside…', no progress.
- Loading screen (2026-12-10): index.html now shows a branded bar with percent and stage text (Reading the map / Laying the river / Planting / Building shops / Raising the city); main.js paints each stage before the next heavy build. People files load after the scene opens, with a small 'Loading people n/total' pill (hidden in quiet mode). Checked: bar visible, overlay fades out, pill ends at full. Not tested on a slow network or phone; the bar is stage-based for the build, not byte-based, and the pill counts textures too.
- Crop trimmed a little more on the west and south edges (far.js: x0 uses 10th percentile - 80 m, z1 90th percentile + 80 m). Checked one night high view; the user's day screenshot view not re-shot.
- Performance (2026-12-10): measured triangles in the far group (not trees: I first guessed wrong). The heavy part was the detailed far buildings (window frames, balconies, shop fronts) in facades.js showNear(), which stayed switched on from any height (radius 260 + 1.5 x camera height). Now the detail shows only within 260 + 1.2 x min(height, 250) m, and not at all above 450 m (glass panes stay). High view: 44 M -> 23 M triangles (not frustum culled, so real drawn is lower); drone view ~27 M, street view ~26 M (those views unchanged). Looks the same from 420 m up. Crop trimmed again (x0/z1 use 20th/80th percentile -/+ 40 m). Tree thinning tried and removed (trees were not the problem).
- Crop cut further (user: cut more building area): x0 = 32nd percentile of building centres - 20 m, z1 = 72nd percentile + 20 m (never below the hand-built area); far buildings whose footprint crosses the crop edge are skipped so none overhang. Bounds now x -966..1520, z -1611..950. Checked one night view.
- Crop cut one or two building rows more (about 150 m): x0 -816, z1 800 (floor lowered from 950 to 800, still beyond the hand-built area). River, bridge and Ba Son intact in a night check.
- Back (north) area blanked: far map buildings with z < -550 and x < 900 are no longer built, and the two filler skyline clusters at (-800,-500) and (0,-1500) are removed. Landmark 81 and its tower cluster (x >= 900) kept. Roads and ground stay. Checked a drone view and a high view from the south at night. Reduces runtime weight only; the download is unchanged (buildings are built by code).
- Ground slab wider than the build crop (far.js): buildings/trees/roads still use the tight crop, but the visible ground and water plane extend 350 m further west and 450 m further south, so the drone view never shows the cut edge. That extra ground is blank (grass only). Checked the default drone view and a view from the south, night.
- Ground widened again: 600 m west and 800 m south of the build crop (blank grass); night check from the south shows no edge.
- Loading screen redesign (user sent a red paper image as the background): index.html loading overlay is now a red paper-style background (dark top vignette, bright centre, paper grain, made in CSS because the pasted image was not available as a file) with a cream paper-cut illustration of the Ba Son bridge: tower grows, deck and cables draw in, a paper boat sails across and gold lanterns bob, all driven by the --p progress variable that main.js sets per stage. Checked by injecting a copy at 55%; real load not screenshotted (it is too fast on localhost).
- Loading screen: animated paper-cut noodle bowl under the bridge (steam curls rise, noodle strands flow, chopsticks lift), size clamp(190px,17vw,320px). Checked in an injected copy; the bowl looked small before the size bump, not re-shot after.
- Loading screen: removed the bridge, waves and boat at the user's request; the noodle bowl is now the hero (260-460 px) with floating lanterns.
- Loading screen: removed the yellow lantern dots.
- Loading screen: noodle bowl made smaller, clamp(130px,11vw,190px).
- Loading screen title changed from 'Sài Gòn · Thủ Thiêm' to 'Saigon Riverside' (visitors outside Vietnam would not know Thủ Thiêm); first line 'Loading the city…'.
- Loading bar smoothing: the bar and the noodle animation use only transform/opacity (compositor, keep moving while the page is busy building); the bar glides over 1.6 s to the END value of each stage, set before the heavy work starts. The percent text still changes only at stage points. Page loads, overlay fades, console clean; smoothness itself not measured on a slow device. Lighter-version options listed in the reply (not applied): people models 58 MB, textures 20 MB, croc files only used by croc.html.
- Cloudflare Pages prep: public/_headers (long cache for models, textures, fonts, assets; 1 day for data). Build checked: 91 files, no file over 20 MB, dist/_headers present. Not deployed: the Cloudflare dashboard in the built-in browser is signed out, and sign-in is the user's step.

### Deployed + header font (2026-12-10)
- Deployed to Cloudflare Pages (user ran wrangler): project saigon-riverside, first deployment https://012c7adc.saigon-riverside.pages.dev (90 files). Redeploy after changes: npx vite build, then npx wrangler pages deploy dist --project-name saigon-riverside.
- Headline font swapped to Bodoni Moda (Google Fonts, SIL Open Font License; latin and latin-ext woff2, 71 KB in total, public/fonts). #story h1 and the loading title use it, with Noto Serif Display kept as the fallback because Bodoni Moda has no Vietnamese subset (letters like ệ, ơ, ư fall back). Checked: font loads (document.fonts), headline renders in the new face. The small brand label and body text still use the old stack.
- Safari toolbar was tinted blue because the page had no theme-color and its background was #1565d8; added theme-color #14181f and set the page background to the same dark. Needs a redeploy; not tested in Safari from here.
- Loading page type and spacing: title Bodoni Moda caps, wide tracking, clamp(30px,3.6vw,58px); stage line in Bodoni italic; percent in Bodoni with tracking; more air between bowl, title, line, bar and percent (vh-based margins). Checked in an injected copy at 60%; not on a phone.
- Loading page, second pass (user: text spacing not good, bowl too flat): bowl redrawn taller (deeper body, foot ring, noodle mound with four strands piled above the rim, taller chopsticks, viewBox 200x150); stage line 17-26 px with wider letter and word spacing; bar 8 px with more air above; percent 15-20 px with wide tracking. Checked on the real loading screen mid-load (35%), localhost, one screen size.
- Loading title shortened to 'Saigon' (user: Riverside not needed).
- Noodle animation smoother: no filter on the animated svg, compositor-friendly transforms (translate3d, will-change), slower cycles (steam 3.4 s, strands 2.4 s, chopsticks 3.2 s), and none of it moves for people who prefer reduced motion. Frame rate not measured.
- Loading bar stop-and-go fixed: the bar is now one continuous CSS animation (22 s ease-out creep to 95%, runs on the compositor so it keeps moving while the city builds); stages only change the wording; 'Ready' finishes it to 100%. The percent number is hidden because it could only change at stage points. The bar is a time estimate, not a byte count. Checked: page loads, overlay fades, console clean; the motion itself was not watched frame by frame.
- Loading made slower and smoother on purpose (user allowed more time): bar creep now 40 s (gentler curve), the loading screen shows at least 5 s from page start, the finish to 100% takes 0.6 s, then a 0.6 s hold before the fade. On localhost the screen lasted about 9 s in total. If the real site loads slower than 5 s the minimum adds nothing.
- Noodle animation, third pass: sine-style easing, every strand on its own period (4.6-7.2 s) and phase so the bowl never moves in lockstep, steam curls drift up and sideways over 4.8 s, chopsticks lift on a 4.2 s swing and now hold two hanging noodle strands so it looks like noodles being lifted. All transform/opacity only (compositor). Checked that the transforms change over time; not watched on a slow device.
- Noodle animation calmed (user: not too much move): strands sway +-1.8 px (was 5) on 6.4-9.6 s cycles, chopsticks lift 3 px and tilt about 1 degree over 6 s, steam rises 9 px (was 20) over 6.4 s at lower opacity.
- noodle-preview.html (project root, dev server only): the loading screen on its own with the bar looping every 9 s, to judge the noodle animation without loading the city. Not part of the build, so it is not deployed.
- Noodles inside the bowl are now still (no strand sway); only the steam and the chopsticks with their hanging noodles move. Preview page regenerated.
- Loading sub text uses the site's sub font (system sans, as the story paragraphs), 13-17 px, no italic; preview page regenerated.
- Bowl animation slowed again: steam 10 s per cycle, chopsticks 9.5 s per swing.
- Bowl animation made independent of the city build: the bowl is now separate layers (steam x3, chopsticks with noodles, still noodles, bowl), each moving layer is its own svg element with will-change, so the browser animates it on the graphics layer instead of the busy main thread (before, the moving parts were shapes INSIDE one svg, which browsers often animate on the main thread and so stutter while the city builds). Checked: renders the same, five animations running. Not measured under the real load on a slow device.
- Smoother load for visitors: the city build is cut into small pieces with a pause (setTimeout 0) between them (main.js between each build step, far.js between buildings/trees/streets/etc.), and the 43 people models are downloaded together but unpacked one at a time with a 16 ms pause, so decoding no longer freezes the page for seconds. The moving noodle strands are back in the bowl (own layers, +-1% sway, 7-11.5 s). Tried renderer.compileAsync before reveal: made it worse (7 s freeze), reverted. Measured on localhost (day): longest freezes now about 0.8-1.6 s (was a single 3.3 s one); total load about 5.6 s; console clean; people all load. Not tested on a phone.
- Bowl animation sped up (user: too slow): strands 2.8-4.6 s, steam 4.5 s, chopsticks 4 s.
- Warm-up behind the loading screen: before 'Ready' the camera visits bird, street, postcard, garden, LAR, Opera and top views (3 frames each) and returns to the starting view, so shaders/textures are prepared before the visitor enters. Loading screen total about 9 s on localhost (was ~6-9 s). After entering, first jump to garden had a worst frame gap of 261 ms (a few ms of 20-50 afterwards); I did not measure before the warm-up, so the gain is not proven. Console clean.
- People models now load on demand: a model is fetched only when the camera is within 150 m of someone who wears it (people.js WAKE, hold flag keeps the loading-screen warm-up from waking everything). First visit at the drone view fetches 28 of 43 files, 34.8 MB (was all 43, about 51 MB measured as transfer size); flying to LAR pulled in the rest. Saving on first entry is about a third, not the 28 MB I first guessed, because the plaza start view is busy. People far from the camera appear when you get within 150 m. Not tested on a phone.
- Download lightening without any quality change: Cloudflare was sending the .glb models uncompressed (checked with curl: no content-encoding, while data/bason.json had br). Brotli on the people files is 58 MB -> 39 MB (measured locally); gzip only 52 MB. public/_headers now labels /models/people_small and /models/nature as application/json so Cloudflare compresses them; the loaders ignore the type. NOT yet verified on the live site: after the next deploy check with curl -I -H 'Accept-Encoding: br' that content-encoding: br appears. Also found: people textures are already WebP (0.4 MB of each 1.9 MB file; the rest is the 32 animation poses), so smaller textures would not help the download. Each 2048 atlas uses about 22 MB of video memory (43 of them), a runtime weight, not fixable without touching quality.
- Deployed (eb9237fd, main address https://saigon-riverside.pages.dev): everything above is live. Verified on the live site: models now come with content-encoding br (f11.glb 1.97 MB -> 1.41 MB); a first visit at the drone view sent 24.9 MB for 26 model files (33.5 MB unpacked); loading screen ends, city draws, console clean. Not tested on a phone or the Safari toolbar colour.

### Night lighting pass: KATINAT, LĀR, Highlands (2026-12-10)
- References (Google Maps photo galleries, opened in the browser pane; web search and TikTok gave nothing usable for these venues): KATINAT = two bright gold LED rings on the roof edge, saturated yellow glowing letters, warm curved ceiling light inside, yellow umbrellas; LĀR = magenta/pink LED line on the saucer roof, red curtain panels glowing like backlit cloth, white glowing "LĀR" sign, lit warm interior with a violet disc light over the bar; Highlands = warm white LED ring on the roof edge, red logo glowing, bright white-gold curved ceiling lights inside.
- New helper boostAtNight(material, base, extra) in paint.js (look.js now does emissiveIntensity = base + extra * night), so day and sunset keep their old values and only night gets brighter.
- KATINAT: roof rings and lamps +0.7 at night and slightly thicker; letters +0.5, subtitle +0.35 (first try +1.5 blew the letters out to white); warm glowing ceiling disc inside; floor pools 0.5 -> 0.9, centre pool r 8.
- LĀR: curtains +1.5 (backlit red), neon band +0.3, white block name +0.25 (first try +1.6 made a white blob), warm amber-red pools over the bar, indoor tables and terrace (1.4), glowing ceiling disc.
- Highlands: ring lights +1.2, name and logo +0.3 (first try +1.1 blew out), ceiling curls thicker, a glowing white-gold ceiling disc, pools 0.45 -> 0.8, inside pool r 9.
- Checked: night and day views of all three, console clean. Still weak: LĀR and Highlands interiors read as dim from a high camera because the roof and curtains hide them; Riverstage, Exhibition Center, SKY LED, Galleria and Opera night looks not compared to references yet. Not deployed.

### Night lighting pass 2: Riverstage, SKY LED, Exhibition Center (2026-12-10)
- References: Google Images and TikTok search (opened in the browser pane after the user asked for them), plus the Maps photo gallery. Riverstage: glass drum lit from inside in cool blue/cyan with white ring lines and a white sign (Google Images, Facebook posts from the venue). SKY LED: one long bright strip against dark surroundings with long coloured streaks reflected on the river (Google Images). Exhibition Center: only daytime and fireworks photos exist, so no real night look; kept modest. The TikTok video I opened was a table close-up, so only the TikTok thumbnails (night aerials, purple/blue riverside) were useful.
- Riverstage: the glass material now glows blue (0x3b8fe6 at 0.6) only at night (glowAtNight).
- SKY LED: pink light pools (r 32, power 0.5) on the ground in front of each screen at night. Not done: the long colour streaks on the water, because the river is far from the screens in our scene; the real photos show them clearly.
- Exhibition Center: lobby glass glows warm at night (0.22; 0.5 looked like a flat orange slab), sign +0.9, four warm pools on the forecourt.
- Checked: night and day views of all three, console clean. Not deployed. Still weak: SKY LED water reflection, Galleria and Opera night looks not compared, no real night photo for the Exhibition Center.

### Ba Son bridge night lighting (2026-12-10)
- References: Google Images ("cầu Ba Son đêm chiếu sáng") and TikTok search. The real bridge at night: the tall leaning pylon is washed bright white, the fan of cables glows white-lavender, a white LED line runs along both deck edges, and the lighting can change to magenta, purple, blue or orange for events and fireworks (TikTok shows vivid coloured cables). The white look is the default, so that is what was built; colour cycling was not added.
- Changes in bridge.js: cables glow 0.75 -> 0.95 at night (1.15 bloomed too much from under the cables); new `led` light line along each deck edge (white-blue, 1.6 at night, thin beam under the handrail); the tower concrete material now glows soft white-blue at night (0.4, glowAtNight), which also gives the long pylon reflection on the river.
- Checked: river view and the under-the-cables view at night, river view by day (unchanged), console clean. Not deployed. Not added: colour-changing cables.

### Ba Son bridge colour show (2026-12-10)
- Added from the Google Images and TikTok references (pink/magenta, purple, blue and orange bridge nights): at night the cables, the deck-edge light line and the tower glow follow a slow colour show. Sequence per 120 s cycle: white-blue, magenta, white-blue, purple, blue, orange; each held 14 s then faded over 6 s. The cables take the full colour, the deck line 70% and the tower 55%, the rest stays white, so the pylon stays paler like the photos.
- Code: tintBridge(t) in bridge.js (called each frame from main.js) copies a blended colour into the emissive colour of the cable, led and tower materials; brightness is still the night glow from before, so by day nothing changes. Cost is a few colour copies per frame.
- Checked: night view during the magenta phase (cables, tower and reflection turn pink-violet), console clean. Not looked at: the blue, purple and orange phases. Not deployed.

### LĀR claw machines rebuilt (2026-12-10)
- Problem: the two "doll picker" machines on LĀR's deck were plain boxes with coloured balls and a pink slab, which looked like placeholder 3D.
- Reference: Google Images "máy gắp thú claw machine arcade" (lacquered cabinet, glass cage, lit marquee sign, slanted control deck with joystick and buttons, prize chute, plush pile).
- Rebuilt in lar.js as `clawMachine()`: plinth, lacquered cabinet with trim band, prize chute with lip, slanted control deck (chrome joystick with red ball, two buttons, coin slot), pink cage floor, four posts, top cap, back panel, gantry rail and carriage, cable and a three-prong chrome claw, 13 small plush bears (body, head, ears, snout, eyes) in two layers, translucent glass on three sides, neon front edges, two warm inside light strips, and a canvas-text lit sign ("GẮP THÚ" pink, "GẮP GẤU" cyan, glows at night via boostAtNight). One merged mesh per machine plus a few small ones.
- Checked at night from close and mid range, console clean. Not checked: day look, the control deck from a high camera. Not deployed.

### Ba Son bridge: one colour at a time, full strength (2026-12-10)
- Reference: user's TikTok (quochungfly, "Cầu Ba Son lung linh về đêm") and the cyan photo. The whole bridge (pylon, every cable, deck edge) takes ONE saturated colour, then dissolves into the next.
- Changes in bridge.js: cables, deck light line and pylon now take 100% of the show colour (before 100/70/55%); pylon glow 0.4 -> 1.0; show is cyan, magenta, purple, blue, orange, white, each held 10 s and dissolved over 8 s; a second light line under each deck edge; a soft coloured glow on the water round the pylon and along the deck (`wash`, additive, follows the colour, only at night).
- Checked: cyan phase (matches the photo), magenta phase, deck view, console clean. Not checked: purple, blue, orange, white phases, day look. Not deployed.

### Night lighting in front of the Opera: D-Joy and OM Nướng (2026-12-10)
- References: TikTok searches "OM nướng Ba Son đêm" (warm lit canopy, glowing OM sign, wooden tables under string lights) and "D-Joy Thu Thiem pickleball đêm" (bright blue courts under floodlights). The fun-park gate was already well lit and was left alone.
- D-Joy (djoy.js): floodlight heads now glow stronger at night (boostAtNight 1.6 +1.2), a cool-white light pool plus halo under each of the floodlight poles (r 15) washes the courts, gate sign and entrance board glow brighter.
- OM Nướng (omnuong.js): both canopy membranes glow warm from inside at night (0.16 +0.5), warm light pools under both tents (r about 2x canopy radius) and a soft pool plus halo at each lamp post.
- Checked: night views of D-Joy courts and OM/Sunday Game from above, console clean. Not checked: Sunday Game hall interior, day look (only night values changed), eye-level views. Not deployed.

### Brighter night everywhere + D-Joy courts (2026-12-10)
- User: night looked a little dark in all places; add "night" to the reference searches (pickleball court night view).
- TikTok "D-Joy pickleball night view": the courts read bright, saturated blue/green under strong floodlights.
- look.js night mood: moon light 0.6 -> 1.0, sky dome 0x4a5e9c -> 0x5a70b4 and fill 0.9 -> 1.35, ground bounce lighter, environment 0.5 -> 0.8, surface tint (0.13,0.2,0.36) -> (0.2,0.3,0.5), haze slightly lighter. Day and sunset untouched.
- djoy.js: court floodlight pools 0.38 -> 0.75.
- Checked: D-Joy and drone night views (ground, trees, water now readable, lit windows and bridge still stand out), console clean. Not re-checked: every other venue interior at night, sunset. Not deployed.

### Night brightness compared with the user's three real photos (2026-12-10)
- Photos (Thủ Thiêm plaza, skyline across the river, aerial of the bridge): dark navy sky but never black, plaza paving lit near-white by floodlights, water full of long coloured reflections, saturated tents and lit towers.
- Tried a strong global lift (moon 1.9, fill 2.1): looked like moonlit twilight, turquoise river, lights lost contrast, rejected. Kept a middle value in look.js: moon light 0.6 -> 1.35 (day-one value 0.6), sky fill 0.9 -> 1.65, environment 0.5 -> 0.95, surface tint (0.13,0.2,0.36) -> (0.30,0.38,0.58), haze and sky colours about 2x lighter.
- Local light instead of only a global lift: lamp pools on the riverside walk (bank.js 0.42 -> 0.72, radius 6.5 -> 9, halos 1.1), stall pools 0.55 -> 0.8, 0.5 -> 0.75, Central Park lamp pools 0.4 -> 0.65.
- Checked: riverside (street) and drone night views, console clean. Still different from the photos: the plaza paving is not floodlit near-white and the water lacks long skyline reflections. Not deployed.

### Floodlit plaza and skyline reflections on the water (2026-12-10)
- stage.js: the Riverstage plaza oval gets a broad cool-white night pool (r 78 + two r 38, power 0.62) and a warm pool plus halo at each of its 12 lamps, so the paving reads near-white like the user's plaza photo.
- water.js: at night the water gets soft, narrow, shimmering coloured streaks (orange, red, cream, blue, pink) in bands along the far bank, strongest near it and fading toward the camera, only at low viewing angles. First try used a 300 m river width and hard rectangles; the far bank is about 172 m across from the east edge, and the streaks are now gaussian bands with ripple shimmer.
- Weak points checked at night (2026-12-10): Opera and Galleria facades have few lit windows and no strong facade light (Opera's gold ribbons are good, Galleria is dim); SKY LED screen looks good but its water reflection is weak and has no long streak; far District 1 skyline across the river is plain lit boxes, not the colourful LED towers in the photos; Exhibition Center still has no real night reference; LĀR and Highlands interiors still dim from high cameras; in-world lag (23-26M triangles) unresolved; sunset not re-checked after the brighter night mood. Console clean. Not deployed.

### Tower facades and far skyline at night (2026-12-10)
- Opera (residence.js) facade glow 1.0 -> 1.7: lit rooms and the podium read clearly from far. Galleria (galleria.js) 1.0 -> 1.15 (1.7 blew windows out to white blobs), shop fronts 0.5 -> 0.9, other fronts 0.3 -> 0.65.
- paint.js `lightWindows` (far skyline and all lit-window buildings): about 50% of rooms lit instead of 42%, brightness 1.1 -> 1.35, and about 15% of towers wear their own colour (red, blue, pink) like the real skyline photos.
- Checked: Opera, Galleria and the view across the river at night, console clean. Still weak: SKY LED has no dedicated water streak (only the shared coloured bands), Exhibition Center has no real night reference, LĀR and Highlands interiors dim from high cameras, lag unresolved, sunset not re-checked. Not deployed.

### Tall light posts on the Riverstage field (2026-12-10)
- From the user's aerial night photo: tall street lamps with bright white heads light the whole plaza and riverside walk.
- stage.js: up to 15 posts 11 m tall (10 round the plaza oval, 5 further out toward the river), dark steel pole with base collar, an arm bending over the plaza and a bright LED head (night glow 3.2), each with a 30 m wide pool and a halo (power 0.7, warm white). Only posts inside the stage zone are built.
- Checked: stage view at night from above, console clean. Not checked: eye-level, day look (posts are plain dark poles by day). Not deployed.

### Dark places: tall posts along the road, softer bridge wash (2026-12-10)
- Survey at night (pier, garden, park, exhibition, meadow, top, street): roads were dark with sparse small lamps, the Exhibition Center area was dark, a round pink blob from the bridge's water glow showed from above, and the water streaks became rows of dashes from high cameras.
- New tallposts.js (added in main.js): 9 m poles with a bending arm and bright LED head every 38 m along the main road, alternating sides 8.5 m from the centre, skipping the bridge and the Riverstage zone; each with a 26 m warm-white pool and halo (power 0.62).
- bridge.js: the round water wash under the pylon 120 m / 0.5 -> 90 m / 0.2. water.js: the skyline streaks fade out faster at steep viewing angles (1.4 -> view*1.5, 2.2).
- Checked: street and top views at night, console clean. Still weak: Exhibition Center, garden park paths, temple area still dark and have no posts; far riverbank to the north is plain; lag unresolved. Not deployed.

### Posts for the Exhibition Center, temple and park path (2026-12-10)
- tallposts.js now also builds: a ring of 9 m posts every 30 m just outside the Exhibition Center quad, a ring of 8 m posts inside the temple grounds boundary, and 5.5 m posts (15 m pools) every 30 m on alternating sides of the park path; same bright LED head and warm-white pool as the road posts.
- Checked at night: Exhibition view (posts and forecourt glow visible), temple view, sunflower view, console clean. Not checked: temple posts from outside, eye-level path posts, day look. Not deployed.

### Dim fair lot lit with big posts (2026-12-10)
- User screenshot: the big open lot in front of the Opera (D-Joy courts, rides, stalls, OM tents) was a dim grey slab with only small lamps.
- tallposts.js: 10 m posts with 30 m pools on a 28 m staggered grid across LOT, skipping the D-Joy courts, tents, castle, Sunday Game hall, kids' pads, play area, crescent and bridge, lamps leaning toward the middle.
- Checked: night view from above, console clean. Not checked: eye level, post count per area, whether a few posts stand close to stalls. Not deployed.

### Dark park: posts, festoon lights, path bollards (2026-12-10)
- User screenshot: the big riverside park (lawn, trees, glass dome) was dark at night with only tiny lamp pools.
- tallposts.js: 9 m posts on a 30 m staggered grid over the park (off the roads, walk, garden patch, wildlife pond, bridge), 28 m pools; festoon strings of warm bulbs (every 5th pink) sagging between neighbouring posts up to 36 m apart; glowing amber bollards every 7 m on both sides of the park path, each with a small pool and halo.
- Checked: night view from above, console clean. Weak: the string web looks a little regular from above; the far west lawn beyond the grid is still dark; no decoration on the dome itself yet. Not deployed after this change.

### Glass dome and west lawn lit (2026-12-10)
- tallposts.js: the dome (garden.js centre 222,-4, r 24) gets a violet rim ring (y 4.5), a smaller pink ring at 13.3 m, a bright finial at 19.2 m, and 28 pink floor uplights with pools round its base. The park post grid now starts at x 125 so the west lawn gets posts and string lights too.
- Checked: close and high night views of the dome and lawn, console clean. Not checked: day look (rings are a dim emissive tint by day), eye level inside the dome. Not deployed after this change.

### Side court blocks lit, night survey (2026-12-10)
- tallposts.js: the two side court blocks (PADS) get four 8 m floodlight posts at their corners leaning in, plus a cool white pool (power 0.8) over every court. The lot grid had skipped them, which is why they looked dark in the user's screenshot.
- Survey at night (cafe, pavilion, tulips, aerobics, bird, taxi): cafe, bell pavilion and waterbus read well; still dark: the long strip of lawn along the river north of the bell garden (tulips view), the far District 1 bank ground (bird view: dark flat land beside the lit towers), and the bridge approach roads outside the post grid. Console clean. Not deployed after this change.

### Temple night lighting (2026-12-10, temple.js)
- Analysis of what lit the temple at night: only a faint 0.14 board glow and 0.6 lantern glow, everything else dark.
- Added: name and couplet boards glow (0.14 + 0.95 at night) so the gold letters read; gilded ridge and dragons glow slightly (1 + 1.1); under-eave lanterns glow stronger (0.6 + 2.2) with red halos and pools; warm halos below the gate board and the hall board; broad warm pools over the court; four warm uplight fixtures at the foot of the boards.
- Checked: temple view at night, console clean. Not lit yet: the lotus pond, the stele and censer, side houses. Not deployed after this change.

### Bridge white phase, lotus ponds, lawn, Exhibition Center, stone garden (2026-12-10)
- Bridge white phase was blooming into a white blob (user screenshot): white in the show 0xd6e6ff -> 0x7fa4e0 (dimmer, bluer), pylon glow 1.0 -> 0.6. Not re-checked in the white phase itself (it comes at 90-108 s of page time; the check timed out).
- Temple ponds (temple.js, tallposts.js): violet LED line round both pond rims, cyan wash on the water, 32 floating lotus lanterns (pink, amber) with halos, glowing lotus blooms; 9 m posts on a grid over the kite lawn, 6 m posts along the ponds' long sides, string lights between lawn posts.
- Exhibition Center (exhibition.js): panel skin lit cold blue-white at night through its own panel texture (0.08 day, +1.0 night), white LED line along the four roof edges, blue-white uplight pools along every base edge. By day only the faint tint changes.
- Stone sculpture garden (stage.js, tallposts.js): pools under every stone (r 6.5, power 0.8), glowing plinths, a cool wash over the lawn, eight 7 m posts on a ring round it.
- Checked: ponds and lawn, Exhibition view, wide night overview, console clean. Not checked: the stone garden close up, the white bridge phase. Not deployed after these changes.

### Lotus pond pink border removed (2026-12-10)
- User asked to remove the violet/pink LED line round the two lotus pond rims (temple.js). Removed; the cyan water wash, floating lanterns and glowing lotus blooms stay. Not deployed.

### Waterbus station, Phúc Long and harbour plaza (2026-12-10)
- User screenshot: the Thủ Thiêm station plaza, the Phúc Long café and the lawn beside it were dim.
- stationroof.js: the "Ga tàu thủy THỦ THIÊM" board now glows at night (0.06 day, +1.1 night), the ticket-office sign and the screens glow more, roof LED strip 1.4 +1.4. phuclong.js: shop sign 0.35 +0.9, interior warm ceiling lights 0.7 +0.9, LED strip 1.6 +1.2. All only add at night.
- tallposts.js: a waterfront row of 7 m posts (every 21 m, leaning inland) and two inland rows of 9 m posts every 26 m over the plaza and the lawn, in the pier frame.
- Checked: pier view at night, console clean. Not checked: Phúc Long up close, eye level. Not deployed.

### Waterbus night lights (2026-12-10, waterbus.js)
- User screenshot: the yellow river taxi had no lights on the water at night.
- Added: cabin windows glow warm from inside (1.1 at night), red port and green starboard lights, white masthead light, two bow headlights, a warm LED line along each side of the roof, and soft pools on the water under and ahead of the boat. All night-only.
- Checked: taxi view at night, console clean. Headlights read slightly strong (bloom) and could be dimmed. Not deployed.

### Waterbus detail + lights, fewer but bigger light posts (2026-12-10)
- waterbus.js: more hardware (outboard engines with prop guards, bow bollards/cleats, anchor roller, hatches, radar scanner and antennas, searchlight, roof grab rails, deck cleats). Night lights redone: small red/green side lights, white masthead lamp, two headlights with soft additive beam cones, warm cabin strips, roof-edge LEDs, cyan underglow under the hulls, softer pools (no big halos).
- tallposts.js: user said "too much light post, reduce count, just big power". Spacing about doubled everywhere (road 38->76 m, lot grid 28->56, park grid 30->60, rings 30->60, path 30->60, pier and pond rows halved, stone garden 8->4 posts), posts taller (12-14 m) with wider pools, pool power 0.62->0.75. Four 18 m floodlight masts (six-lamp banks, r 56 pools) over the fair plaza. First try with 8 masts at power 1.15 blew the plaza out to white; settled at 4 masts / power 0.5.
- Checked: plaza from above, console clean. Boat close-up not re-checked after the detail pass. Not deployed.

### Black-screen bug: waterbus headlight beams removed (2026-12-10)
- User screenshot: most of the canvas drew black (a rectangle that filled in slowly). Console clean, context not lost, rAF 28 fps, but the canvas painted progressively. Disabling the two additive headlight cone beams (custom ShaderMaterial, waterbus.js) fixed it on a fresh tab at the same size, so they were the cause. Removed the beam mesh, material and helper; the water pool ahead of the boat stands in for the beam. Other night lights on the boat unchanged.
- Research for "Công viên gầm cầu Ba Son": Google Maps pins it on the District 1 bank (10.78088, 106.70822), a small green patch under the bridge ramp beside Ba Son metro exits 1 and 2 and an empty lot (Saigon Marina / fireworks stage). Google image results for the name mostly show the Thủ Thiêm side: big lawn with the pylon behind, a roofed crowd plaza at night, a round coloured sun mosaic plaza beside a tree-lined path, light-arch tunnel, D-Joy. User chose the Thủ Thiêm side. TikTok blocked in the pane (server error), so Maps satellite and Google images only. Not built yet.

### Fountain basin floor painted like the real one (2026-12-10, centralpark.js)
- User photo of the real basin: pale blue rim ring with teal scrolls, teal field, twelve yellow lotus petals each with a red flame, green leaves between, pale centre with an orange ring. Replaced the blue-green tile mosaic with a 1024 px painted canvas of exactly that, and made the pool water clearer (opacity 0.66 -> 0.3, lighter tint, caustics 0.22 -> 0.12) so the floor shows. The night underwater glow still uses the same texture.
- Checked: day view from above, console clean. Not checked: sunset and night look. The real basin's raised orange centre disc is not copied: the working fountain tower stands there. Not deployed.

### Fewer string lights, brighter Phúc Long and ticket kiosk (2026-12-10)
- User: string lights too many, Phúc Long and the ticket counter need more light. tallposts.js: festoons now only join about a fifth of neighbouring post pairs and the bulbs are spaced 3 m instead of 1.6 m. pierlight.js: six wide warm pools (r 11-17, power 0.85) plus halos in front of the kiosk and Phúc Long. stationroof.js ticket sign boost 0.9 -> 1.8. phuclong.js sign 0.9 -> 1.6, ceiling lights 0.9 -> 1.7, LED strip 1.2 -> 1.8.
- Checked: pier view and the land-side view at night, console clean. Not checked: the plaza from above again after the string-light cut. Not deployed.

### Interior light for Phúc Long and the ticket booth (2026-12-10)
- phuclong.js: floor glow 0.18 + 0.55 at night, ceiling panel 0.55 + 1.8, lit back wall 0.4 + 1.2, three warm floor pools inside (r 8-10, power 1.1). stationroof.js: booth glass glows warm from inside (1.4), a warm ring light under the booth roof (3.6) and three warm floor pools. All night-only.
- Checked: pier from the river side and from the road side at night, console clean; the booth reads warm. Phúc Long's interior is only visible through the curved glass corner and I did not get a clear view of it, so its interior brightness is unconfirmed. Not deployed.

### Phúc Long interior lit at all hours (2026-12-10, phuclong.js)
- User screenshot (evening): the café interior seen through the glass was still dark. The interior glow only had a small base value, so it was dim at sunset. Raised the base (all-day) glow: ceiling panel 0.55 -> 1.0, floor 0.18 -> 0.45, back wall 0.4 -> 0.85, pendant/warm lamps 0.7 -> 1.3, glass frost 0.14 -> 0.4. The night boosts stay on top. Day was not re-checked, so the interior may look a little bright by day.
- Checked: the glass corner from the terrace side with the world on the night/sunset mood, console clean. Not deployed.

### Ticket sign and Phúc Long toned down (2026-12-10)
- User: ticket counter text and Phúc Long too bright. stationroof.js: ticket sign night boost 1.8 -> 0.7, station name board 1.1 -> 0.5, roof LED 1.4 -> 0.7, screens 0.6 -> 0.35. phuclong.js: shop sign 1.6 -> 0.6, LED strip 1.2 base +0.6 (was 1.6 + 1.8), warm lamps 1.0 + 1.0, ceiling 0.8 + 1.0. Interior glow stays clearly lit.
- Checked: Phúc Long front at night, console clean; the sign text is readable. Not deployed.

### Phúc Long curved glass and terrace chairs lit (2026-12-10, phuclong.js)
- User screenshot: the curved glass interior and the terrace chairs outside were dark. Glass material now glows warm at night (0.7), every terrace table has a small glowing lamp (3.0) with a 3.6 m pool and halo on the paving, and three wider warm pools (r 9-15) cover the terrace.
- Checked: night view from the river side, the terrace reads lit with lamps over the chairs, console clean. The glass corner itself was not checked from the road side. Not deployed.

### Hall roof lights, blue seats, calmer Phúc Long tables (2026-12-10)
- User screenshot: the blue seats near the ticket counter and the hall under the roof were dark, and the Phúc Long outside table lamps were too bright. stationroof.js: four warm-white tube rows hung under the hall roof (LIP - 0.45, glow 2.4), a grid of cool pools down the hall (r 9, power 0.4), cool pools over the blue seats (power 0.7), seats a lighter blue (0x2f78bb). phuclong.js: table lamps 3.0 -> 1.3, per-table pools r 3.6 -> 3.0 with halo 0.45 -> 0.1, terrace pools 0.8 -> 0.4. First try put the tubes through the roof surface (a bright streak on top); lowered.
- Checked: Phúc Long terrace and the hall at night, console clean. The blue seat rows themselves sit just out of frame in the checked view; not clearly seen. Not deployed.

### Phúc Long interior and hall tubes calmed (2026-12-10)
- User sent a screenshot with no text: the café interior was blown out to white and the hall tube lights were harsh streaks. Read as "too bright". phuclong.js: glass glow 0.7 -> 0.2, interior pools power 1.1 -> 0.45 (halo 2.2 -> 0.6), ceiling 0.8+1.0 -> 0.6+0.6, floor 0.45+0.6 -> 0.3+0.3, lamps 1.0+1.0 -> 0.8+0.6. stationroof.js: hall tubes 2.4 -> 1.2.
- Checked: night view from the road side, the interior now shows counter and plants instead of white, console clean. Not deployed.

### River's edge lit on both banks (2026-12-10, tallposts.js)
- Weak points from the riverside survey: the water's edge vanished between lamps, the strip beside the sunflowers was dim, and the north end of the bank was dark. Added a thin warm kerb light (glow 2.2, 0.045 m rod) along the north bank (EDGE inset 1.4 m, skipped under the bridge) and the south bank (riverAt + 1.0 m, z 410-606), low warm pools every 9-10 m along both (r 6.5-7, power 0.5), and cooler pools every 15 m into the sunflower field (r 10, power 0.4).
- Checked: the sunflower strip and fountain side, and the north bank beside the dome, at night, console clean. Not checked: sunset, eye level. The far north meadow past the park (outside ZONE) is untouched. Not deployed.

### Saigon Marina IFC and the riverfront fireworks stage, District 1 bank (2026-12-10, marina.js, far.js)
- Reference: Google Maps pins "Saigon Marina IFC Fireworks Stage" at 10.78139 N, 106.70830 E = world (-132, -153), on the cleared lot between the bank and the riverside road; press pieces give the towers (60-floor commercial tower, apartment towers of 47, 47, 36 floors). Google images and TikTok were blocked, so the stage design is my reading of the Maps photo (LED wall, side LED columns, truss roof, FOH tower). Tower positions are guessed on free ground behind the road.
- Built: four towers (podium, fin-ribbed glass shaft with the far-skyline window shader, sky-garden bands, crown, LED band, red beacon), a paved forecourt with a quay wall and railing, four stepped terraces, a stage with truss, spot bar, speaker stacks, side LED columns and a 33 m LED wall (canvas fireworks and "SAIGON MARINA IFC"), FOH tower, lamps, benches, trees, a jetty and three launch barges with tube racks and nav lights. Ground pools and a blue wash for night.
- Checked: night close-up and tower overview, day close-up, console clean. Tower LED edge lines first bloomed white, then toned (glow 0.9, 0.22 m lines). Not checked: sunset, eye level, barges up close. Fireworks animation not built yet. Not deployed.

### Lead tower rebuilt from the TikTok photos, Ba Son metro gate 3 (2026-12-10, marina.js)
- Photos from the user (night fireworks, day shot): one slender square tower with a bronze edge column, nine gold projecting ledges mid-height, a narrower upper block and a helipad roof, red LED screens on all faces with yellow National Day stars. Rebuilt the lead tower that way (about 240 m, 55 floors) with a red LED skin (stripes below, star panels above, pixel grid) and gold ledge lines; fireworks now also fire from the roof and ring out flat from the ledges.
- Gate 3, Ba Son station: pinned at 10.781938, 106.708449 (about (-115,-214), on a road in the map data, so placed a few metres toward the river). The street-view photo would not open; the canopy, stair and "GA BA SON / CỬA SỐ 3" sign are my guess.
- TikTok @meowbui_ clip on the under-bridge park only shows the road approach and says to look for the car park and search the map; no park footage. Park still unbuilt.
- Checked: tower red-and-star top seen at night before the gate was added. Gate, ledges up close, bursts from the roof not yet viewed (page was slow to load). Console showed NaN bounding-sphere warnings that may be from an earlier load: unconfirmed. Not deployed.

### Marina tower relocated and restyled to the TikTok video (2026-12-10, marina.js)
- Search: Saigon Marina IFC (55 floors, Marina Central Tower) stands at Tôn Đức Thắng / Nguyễn Hữu Cảnh beside Ba Son bridge, with a direct link to Ba Son metro (gates 4 and 5 in the compound). Moved the lead tower to world (-150,-225), by gate 3 and the road, and shifted the 47-floor tower to (-182,-244).
- Restyled from the user's video frames: terraced podium (four tiers, planting, gold edge lines), deep-red LED shaft with fine bright vertical lines and one "VIỆT NAM" word rotated down each face, red flag panel with yellow star on the upper block, roof fireworks and flat spoke rings from the ledges. Fireworks made smaller, fewer and higher so the other towers stay visible.
- Checked: the red shaft and text at night close-up (before the final smaller lettering). Not checked: the new lettering, the podium, the apartments' view of the bursts. Not deployed.

### Moving LED screens, tower stands alone (2026-12-10, marina.js, far.js)
- The tower's screens are no longer static: the lower shaft scrolls rotated words (VIỆT NAM, 80 NĂM QUỐC KHÁNH, TỰ DO · HẠNH PHÚC, VƯƠN MÌNH, SÀI GÒN; changes every 9 s) with a light band climbing, and the flag panel ripples while the star pulses (canvas redrawn about 12 times a second at night only).
- Per the poster: no apartments beside or in front of the tower. Removed my 47-floor tower next to it and skip OSM blocks within 240 m of the tower on the river side and beside it; blocks behind stay. Gold ledge glow lowered (2.4 to 1.3).
- Checked: moving words and the flag top at night. Not re-checked after the 240 m radius and glow edits. Not deployed.

### Podium light calmed, screen made solid (2026-12-10, marina.js)
- Gold ledge/tier lines were blowing out at the tower base (bloom): lines thinned (0.07-0.08 m) and glow 1.3 to 0.45, pinker colour. LED skin now fully opaque at night so the window grid no longer shows through the red screen.
- TikTok @huongnoilamphim (Saigon Marina IFC rooftop park): the podium tiers are a public sky park with wood decking, railings and yellow/cyan edge lights. Not built yet; podium tiers are plain with planting. The user's photo of the front also shows a lawn with the old low building and a lit pavilion at the quay: not built.
- Checked: base glow no longer blown out (night close-up). Skin opacity change not re-viewed. Not deployed.

### Front of the Marina tower, day look (2026-12-10, marina.js)
- From the user's photos and the TikTok flycam videos (@huongnoilamphim, @nguyenthanhtai30031994): by day the tower is dark blue-black glass with cream ledges carrying a green planting strip, and in front a lawn with a patterned flower parterre, the old red-brick Ba Son building at a corner, and a lit pavilion on the quay. Built all of that (lawn, diamond-bed parterre, hedge, brick building with hipped roof, white tiered pavilion that glows at night, quay bollard lamps, pools), plus a wood-deck sky park with railings on top of the podium.
- Day fixes: shaft glass 0x3d5873 so the window grid reads blue, not brown; planting colours; bronze edge column pushed proud to stop z-fighting (it showed as a large brown patch).
- Checked: day views of the tower and ledge band (before the column fix). Not checked: the lawn parterre up close, the pavilion and brick building at night, sunset. Not deployed.

### Street-level check of the Marina tower (2026-12-10, marina.js)
- TikTok @travelvnwithme (car-park entrance): the video froze on one frame in the pane. It shows the tower's dark façade with cantilevered ledges beside a paved street, and a staggered row of tall pale-blue glass residential towers behind. Changed my three apartment towers behind the tower to pale blue (0x6f9ccc, 0x82abd6) and added a fourth (-244,-292, 52 floors) to make the row. Not viewed on screen. Not deployed.

### Podium and plaza from the aerial photo (2026-12-10, marina.js)
- User's aerial photo of the tower base: cream cantilevered terraces stepping out toward the lawn with planting on the edges and columns under them, a teal glass entrance at the foot, wide granite steps, a long flat-roofed red-brick building with pilasters, a blue-roofed pavilion, a patterned yellow-red parterre. Rebuilt the podium as four slabs that step toward the river (30, 23, 16, 9 m beyond the shaft) with planting, columns, gold edge line and a teal glass entrance; granite steps; the brick building is now long and flat-roofed with pilasters; added the blue-roof pavilion; parterre moved clear of the podium.
- Checked: day view from above the front (terraces, parterre, lawn). The @hothitsaigon TikTok link itself was not opened; the photo was used. Not checked: night, sunset, eye level. NaN geometry console warnings from earlier loads still not traced. Not deployed.

### Wall of dark slabs beside the tower, matching the aerial photo (2026-12-10, marina.js)
- User's photo (Marina Central from the river, a row of slender near-black glass slabs running along the bank beside it, low townhouses with red roofs by the water, Landmark 81 beyond) and asks: "add some tower on other side" and "apartment color and style also match".
- Added a new `slab()` builder (near-black glass 0x26323f, pale floor bands every 6 floors, dark mullion strips, plinth, notched roof) and seven slabs (48-60 floors, 22 x 32 m) in a row north along the bank from 62 m beyond the lead tower, plus 16 low white townhouses with red hipped roofs on the water side. The three slabs behind the tower use the same style now (the pale-blue ones were replaced). The lead tower's bronze edge column is now dark glass (the photo shows none).
- Fix: `merge(leds.band)` crashed the load once no tower() was left using it; guarded.
- Checked: day view along the row, console load error cleared. Not checked: night, sunset, eye level. Not deployed.

### LED on every face, side terraces, more fireworks (2026-12-10, marina.js)
- Bug: the red LED skin only showed on one face; on the others the glass windows drew over it (depth fight with the shaft). Skin boxes widened (+2.8 / +2.4 m) with a polygon offset: all four faces now show the red moving LED with the white words at night.
- User correction with the Maison Office photo: the terraced "ladder" podium is on the SIDE of the tower, not the front. Rebuilt the four cream slabs to run out along the north side (away from the bridge: 26, 20, 14, 8 m beyond the shaft) with planting, columns and a gold edge line; the river face now has only the teal glass entrance.
- Fireworks: 14 shells (was 8): 9 from the barges, 5 from the roof and ledges (ring bursts on every second one).
- Checked: night view of all red faces and the plain river face from the south-east. Not checked: the new side terraces up close (day or night), the extra fireworks in motion. Not deployed.

### Slab row moved away and set back (2026-12-10, marina.js)
- User's photo of Marina Central from the river: the dark slabs stand in a line along the harbour, set back behind the villas and beside, not against, the tower. Moved the row to start 100 m north of the tower (was 62), spaced 26 m, pushed 8-14 m inland, six slabs (was seven); townhouses run 78-240 m north at 30 m toward the water.
- Checked: day view along the row. Not checked at night. Not deployed.

### South side of the tower, between it and the bridge (2026-12-10, marina.js `front()`)
- From the user's two ground photos and the Nov view: striped grey/cream paving, three lawn beds edged in pale stone with young staked trees, a gravel bed, four white event umbrellas, a sloping teal glass skirt at the tower foot, and 26 small people (legs, torso, head, five outfit palettes) on the paving.
- Fixed a duplicate `bed` name that broke the load.
- Checked: day overview from the river (loads, console clean). The paving, beds and people are hard to see from there and were NOT checked up close or at night; the glass skirt angle was adjusted once. Not deployed.

### Real people and glass skirt moved (2026-12-10, marina.js, life.js)
- User: use the project's own people models. Removed my box figures; `marinaPeople(crowd)` (exported from marina.js, called in life.js) adds 30 Rocketbox people on the south paving and 22 around the tower's river face and the gate-3 canopy, standing, phoning, arms crossed or walking.
- User's Ba Son metro entrance photo shows the glass skirt on the face beside the terraces, not the south face: moved to the river face (14 m wide slope, ~11 m tall). 
- Checked: day view, people and skirt show. Gate 3 canopy still stands about 25 m from the tower rather than tucked under the terraces; night not checked. Not deployed.

### Glass skirt back on its face; gate 3 moved to the tower foot (2026-12-10, marina.js)
- User: the glass was right on the first face; put it back and keep it off the ground. Skirt restored to the south face, 14 m deep, bottom lifted to about 3 m. Gate 3 canopy moved from 26 m out to the tower's south-east corner (-129, -208); people queue at its front.
- Checked: day view from the south-east (skirt, steps). Gate and queue not seen up close, night not checked. Not deployed.

### Real trees and parasols; townhouses closer to the slabs (2026-12-10, marina.js)
- Replaced the ball-on-stick trees (south beds, lawn strips, quay) with the project's `youngTree` (timber tripod stakes, as in the user's photo) and `shadeTree`; the five event umbrellas now use `parasol()`. Townhouse row moved from 30 m to 19 m toward the river so it hugs the slab bases (user's night aerial).
- Checked: night view of the row, day close-up of the trees (render, leafy). Parasols and fairy lights on the new trees not checked up close. The speaker towers and paving still look basic. Not deployed.

### Speaker hangs on the stage (2026-12-10, marina.js)
- Beside each LED column: a rigged line array of 12 fanned cabinets with grille faces, plus a row of nine subwoofers at the deck front (were plain black slabs).
- Checked: night view of the stage (hangs read as real speaker stacks, console loads). Day not rechecked. Not deployed.

### Công viên gầm cầu Ba Son and Cửa 2 - Ga Ba Son (2026-12-10, marina.js)
- Reference: Google Maps. Cửa 2 - Ga Ba Son = 10.78108, 106.70798 (a stair gate on the bridge-approach road edge, reviews: "gate 2 leads towards the bridge"); Công viên gầm cầu Ba Son = 10.78088, 106.70822 (4.6 stars, 242 reviews, view of the bridge and Landmark 81). Satellite: a green wedge between the approach road and the river bank, gate 2 about 25 m north-west of it.
- Built: a lawn wedge south of the stage plaza, winding stone path from gate 2 to a stone river edge, steel railing, bollards, granite steps down to the water, 9 shade trees, staked young trees, shrubs, benches, six lamps with ground pools, a green name sign "CÔNG VIÊN GẦM CẦU BA SON". The metro gate builder is now a function; gate 2 reuses it (sign "CỬA SỐ 2 · GATE 2") at world (-166, -119).
- Checked: day and night view from the river. Not checked at eye level or sunset; the bridge underside has no extra columns. Not deployed.

### Starbucks - The Waterfront Saigon (2026-12-10, marina.js)
- Reference: Google Maps pin 10.78059, 106.70775 (shop G.02, foot of The Waterfront Saigon, 4.8 stars, 1,076 reviews, river and Ba Son bridge view, open to 22:00) plus the Maps night photo: dark curved canopy, white STARBUCKS fascia, lime-green backlit slats on the back wall, big potted palms, dark stone planter ledge with warm uplights, standing "THE WATERFRONT SAIGON" sign. Web search found nothing useful.
- Built: glazed shop (mullions, timber bar ledge with stools, tables, counter), rolled canopy with lit edge, glowing STARBUCKS fascia, lime slat wall, planter ledge with LED line and three palms, black terrace tables and chairs, tower sign, warm pools, 9 shared-model customers on the terrace.
- Placement: the pin falls on open ground 60 m north of the OSM Waterfront block, so the shop sits at that block's north-east foot (-209, -8) beside the road instead.
- Checked: night close-up of the front (matches the photo), night overview. Not checked by day at eye level, sunset. Not deployed.

### Park side of the bridge: extra road removed, spiral stair (2026-12-10, bridge.js, marina.js)
- User: the road on the bridge beside the park is wrong; there should be a place like the photo (a concrete spiral stair under the bridge) and the Maps layout (park directly against the main carriageways). Removed the OSM north branch N2 (id 945317490) from the raised ramps in bridge.js; the main deck and N1 remain.
- Added `spiral()` in marina.js: stout concrete column, a stair winding 1.75 turns with stained concrete edges, round landings, grey steel railing with ball posts, at world (-152, -99) under the deck, top at 9.2 m.
- Checked: top-down (extra strip gone), eye level from the lawn (stair stands under the red-beamed deck). Night and the height meeting the deck not checked. Not deployed.

### Spiral stair raised to the deck and moved beside it (2026-12-10, marina.js)
- User: the circle ladder must be the same height as the bridge and close to it so people can walk down. Deck height read from bridge.js maths (12.7 m here, edge ~13 m from the centre line); stair moved to (-144, -91.5), height 12.4 m, 2.6 turns, with a short railed walkway from the top landing to the deck edge.
- Checked: day views from the deck and from the park (stair reaches the deck underside at its edge). Not checked at night or with people on it. Not deployed.

### Blue daytime glass on the apartment slabs (2026-12-10, marina.js)
- User: day glass too dark, make it blue and good; night is already good. Slab glass colours lifted from near-black (0x26323f..0x3a4e63) to mid blues (0x5088be..0x72a9d9), floor bands near-white, mullions mid blue. The window shader darkens panes by 0.42-0.72 so the day colour reads blue without going toy-bright; night windows are separate, so night is unchanged.
- Checked: day, sunset and night from the river. Not deployed.

### Marina tower day colour (2026-12-10, marina.js)
- User: the tower colour too. The river face was solid black by day: the "bronze edge column" box was d*1.02 deep, so it covered the whole river face, not an edge (and the day photos show no column). Removed it, and lifted the lead glass from 0x3d5873 to 0x5a8fc6 so it reads blue like the slabs. Night is unchanged (the LED skin covers the shaft).
- Checked: day from the south-east. Night/sunset of the tower not rechecked. Not deployed.

### Bigger, shinier tower fireworks (2026-12-10, marina.js)
- User: more big shiny fireworks from the tower at night. Tower bursts now 48-72 m wide (were 24-34), rings 62 m; 230 sparks per shell (was 150), sparks 2.6 units (was 1.7), glitter flicker, tower shells 2.3x brighter and live 4.4 s (was 3.2). A soft additive halo layer (10 units) round every spark so bursts bloom.
- Checked: night view from the south-east; bursts clearly bigger and brighter, tower still readable. Rings and the barge bursts not checked at close range. Not deployed.

### Bridge road lighter, branch trimmed at the deck edge (2026-12-10, bridge.js)
- User: road error where a branch lies across the main deck, and the bridge road too dark. Asphalt base lifted from #4a4b50 to #6b6d73 (speckle too). Link-ramp points inside the main deck footprint (+1.5 m) are dropped, so branches stop at the deck edge instead of lying across the lanes.
- Checked: day, two views of the junction. Night and sunset road brightness not rechecked. Not deployed.

### Branch ramp joins the main deck (2026-12-10, bridge.js)
- User: the two bridge sections must read as one. The ramp I trimmed last time stopped short and lower. Now it runs 2.5 m under the deck edge and its top height equals the deck height (was 0.8 m lower), so it merges flush. Expansion-joint strips lightened (#55585e) to suit the lighter asphalt.
- Checked: day close-up of the junction. Night not rechecked. Not deployed.

### Ramp end no longer blocks the road (2026-12-10, bridge.js)
- User circled a railing/kerb standing across the main lanes where the branch ramp joins. The ramp's own rails, kerbs, posts and light lines are now skipped for any segment lying on the main deck footprint (+0.5 m).
- Checked: day view down the carriageway, lanes clear. Night not rechecked. Not deployed.

### Ramp joint: continuous rail and filled corner (2026-12-10, bridge.js)
- User marked (red) a railing gap and (green) a missing deck/barrier wedge at the ramp join. Ramp now runs 6 m under the main deck (surface 5 cm below it, hidden), filling the corner wedge; ramp rails are dropped only on spans fully inside the main deck, so they run unbroken up to the main deck's own barrier.
- Checked: day view over the junction, rail and deck continuous. Night not rechecked. Not deployed.

### Ramp aligned to the carriageway like the Maps satellite (2026-12-10, bridge.js)
- References: Maps satellite and drone photos of the Ba Son bridge end, where the branch swings round, runs beside the carriageway and slides into its outer lane. Ramp is now built from its OSM path to 9 m from the deck, then 34 steps (136 m) along the deck: 12 steps swing tangent, 10 run against the edge, 12 slide over the outer lane at deck height. The main deck's barrier opens only over the sliding stretch (6 m radius gaps).
- Checked: day, top view and two oblique views, ramp curves in tangent. Night/sunset not checked; the merge stretch not inspected at eye level; no traffic on the ramp. Not deployed.

### The Nexus and Nexus Square (2026-12-10, nexus.js, far.js)
- References: Google Maps pin (10.7792935, 106.7069721 = world about -276, 78), Maps satellite (tower on the Ton Duc Thang side between Le Meridien and Lotte, courtyard with a ring sculpture), Maps photo (silver ring sculpture, glass towers behind), web search (The Nexus, 3A-3B Ton Duc Thang, 35 floors, Nexus Square is its ground-floor outdoor courtyard). The tower's glass colour/lettering is from your first photo (NEXUS sign, teal glass).
- Built: teal glass tower 136 m with rounded road-side corners, floor bands, plant-room crown, red beacon, NEXUS lettering, dark glass lobby with white canopy and fins; courtyard 27 x 44 m with paving joints, silver ring sculpture on a plinth, planters, benches, 6 young trees, 2 shade trees, light pools at night. The generic OSM block there is removed.
- Guessed: tower footprint/height (OSM 38x40 m, height by floors), courtyard depth, ring size. Checked: day oblique, night oblique. Not checked at sunset or street level (the N1 ramp runs in front). Not deployed.

### Nexus rebuilt as two towers, square kept off the road (2026-12-10, nexus.js)
- User's aerials, river-side photos and satellite showed The Nexus is two rectangular blue-teal glass towers with thin white vertical mullions, the taller (about 142 m) with a mint glass pergola crown and the lower (about 100 m) with a mint parapet, Lotte hotel to the south and Le Meridien to the north. The first version (one tower with rounded corners) was wrong. Now: two towers, mullions, dark spandrel bands every 3 floors, mint canopy edge, small NEXUS sign on the lower one.
- Nexus Square shrunk to the building's own forecourt (12.5 x 34 m) so it no longer reaches the service road or Ton Duc Thang; ring sculpture smaller. Checked: day oblique and top view, plaza clear of road/ramp. Night, sunset not rechecked; the RICONS banners in the photos were not copied (a brand sign). Not deployed.

### Nexus neighbours and look matched to the river-side photo (2026-12-10, nexus.js, far.js)
- Photo: from the Thu Thiem bank the skyline reads, south to north: cream-pink Lotte Hotel with pink podium and palms, the tall Nexus tower with a mint cage crown and a lower tower in front, wide teal-green Le Meridien with its name on top, then a slender dark-blue tower with a white crown. Built all of those by hand (hotel(), slender tower) and left out the generic OSM blocks there (inNexusBlock in far.js). Nexus glass lightened to sky-blue with pale mullions; big shade tree in front of the tall tower.
- Guessed: Lotte/Meridien footprints and heights (from Maps pins plus the photo), the slender tower's position (north of Meridien). Lotte's cream still reads greyish from the shared window shader. Checked: day view from the river side. Night, sunset not rechecked. Not deployed.

### Starbucks moved off the road (2026-12-10, marina.js)
- User's Street View shots (Jun 2024) show the shop on the ground floor of The Waterfront Saigon behind a raised terrace and the pavement, with the road beyond. My top view showed the shop standing on asphalt. SB moved from (-209,-8) to (-219,-9), onto the lawn at the tower's foot, 10 m from the road edge.
- Checked: day top and oblique, shop on grass against the blue tower, road clear. Night not rechecked; the terrace steps and "THE WATERFRONT SAIGON" plinth sign from the Street View are still not built. Not deployed.

## Waterfront corner filled in (Ton Duc Thang, north of Starbucks)
- Reference: Google Maps satellite at 10.77985,106.70765 — the corner between Ngo Van Nam and the river road is built up (Vero / Waterfront block, Le Meridien, Riverfront Financial Centre), not lawn.
- Cause: the Marina "keep clear" rule in `far.js` dropped every OSM building within 240 m of the lead tower; narrowed to 165 m, so the real blocks stand on that corner again.
- Le Meridien in `nexus.js` pulled back to x -6, 30x40 m so it no longer swallows the neighbouring OSM building; added `roadside()` (pale pavement, big shade trees, lamps, bus shelter along the west side of Ton Duc Thang).
- Checked: day oblique. Not checked: sunset/night for the new blocks.

## Under-bridge look matched to Street View (Apr 2022 walk along Ton Duc Thang)
- Reference: walked the road-level Street View at 10.7800,106.7077 — the deck approach is pale grey concrete on big round columns with flared caps, not red steel on square piers.
- `bridge.js`: girders are concrete grey except within 230 m of the pylon (red steel stays there); ramp piers are now round columns (r 1.35) with a flared cap.
- Checked: day eye-level from (-186,2,-22) looking north. Not checked: night/sunset, Starbucks terrace steps/curved glass canopy of The Waterfront (seen in Street View, not yet built).

## Waterfront entrance (Street View Jun 2024)
- `marina.js`: five wide granite entrance steps in front of the Starbucks terrace with stainless hand rails, and two curved stainless canopy bands wrapping the tower base; `nexus.js` roadside paving/trees now keep 24 m clear of the shop.
- Checked: day oblique. Weak: canopy bands are thin and float rather than attach to the tower; night/sunset not checked.

- Bridge concrete-grey/round-column change above was REVERTED at the user's request; the earlier red-girder, square-pier bridge is back.

- Ramp junction: restored `bridge.js` to the version before the tangent-merge rewrite (state at 7213d9e), at the user's request — the merge version looked wrong.

## The Waterfront street front (Street View Jun 2024, 4 photos)
- `marina.js` (Starbucks group): grey stone pavement, black marble planter walls with shrubs and palms, wide stone steps to a bronze-framed dark-glass entrance under a stainless canopy slab, granite wall with steel rails, dark car-park mouth with yellow-black kerbs, black leasing hoarding (no phone number) above it. `far.js` drops the low OSM shop-front at (-223,12) that sat on that spot.
- Checked: day oblique only. Weak: curved canopy bands still thin; no night/sunset check; the median trees and white ornamental rail at the shop end are not built.

## The Waterfront tower rebuilt by hand
- Reference: satellite (wedge along Ton Duc Thang, rounded corner, roof courtyard with pool) and Street View (smooth pale glass, slim mullions, stainless canopy bands, plain dark base, no awnings).
- `nexus.js` `waterfront()`: OSM footprint smoothed (Chaikin) into a rounded glass shaft 96 m on a dark 9 m base, pale mullions and stainless bands on the road face, roof slab with pool and glass strip. `far.js` skips the generic OSM buildings there (`inWaterfront`).
- Checked: day oblique only. Weak: canopy bands barely visible from afar, roof detail small, Starbucks group still stands at (-219,-9) rather than at this tower's foot; night/sunset unchecked.

## Starbucks and entrance moved to the Waterfront tower's foot
- `marina.js`: `SB = {x:-194.5, z:-66, ry:-0.347, k:0.62}` — the whole street-front group (shop, steps, planters, car-park mouth, hoarding) now stands on the tower's road face, turned to the road and scaled to fit the ~9 m of pavement; terrace customers follow. `far.js`: removed the old exclusion of the low shop-front at (-223,12).
- Checked: day oblique. Not checked: sunset/night, eye-level, whether the scaled group clips the road edge.

## Waterfront base re-checked in Street View (Feb 2021 pano at 10.78048,106.70780)
- Showed: dark podium with a bank sign and steps, black marble planter, a white curved cantilever corner, yellow barrier rail, and a row of tall shade trees on a stone pavement along the kerb.
- `nexus.js waterfront()`: added the stone pavement strip and a row of big shade trees along the tower's road face (kept clear of the Starbucks group).
- Not built: the white curved corner canopy, bank signage (brand left out), the yellow barrier rail; day view only.

- Waterfront south corner: white curved cantilever canopy round the rounded corner and a yellow barrier rail along the kerb (`nexus.js waterfront()`, within 17 m of (-205,-36)). Checked: day oblique only; the rail also runs along the side street.

- Waterfront road face (side checked at user's request): the blank black base now has bronze glazing mullions and a transom, a black marble planter with shrubs along the foot, darker teal-grey base. Checked: day oblique from the river side; night/sunset not checked.

## Waterfront base detail (Street View Jun 2024) and traffic on the river-side ramp
- `nexus.js waterfront()`: glassier lighter base, bronze mullions with transoms, two stainless canopy tiers with diagonal braces, stone paving with joints, dark kerb drain strip, lamp posts, tree grates.
- `life.js`: the river-side ramp road along Ton Duc Thang (`bridge.ramps[0]`) now carries 16 motorbikes, 5 sedans, 3 SUVs, 2 taxis and a bus, in two lanes at ramp speed.
- Checked: day oblique; a bike is seen on the ramp. Not checked: cars/bus close up, night, sunset, whether vehicles clip the merge at the deck end.

## Waterfront entrance cluster detail pass (Street View Jun 2024, 3 photos)
- `marina.js` Starbucks group: 7 shallow stone treads; canopy now two nested tiers with rounded tube edges, diagonal struts and panel joints; etched gold-lotus glazed doors (canvas texture); granite wall in speckled panels with three steel rails; denser planting with spiky agave; car-park portal with stone frame, header, louvred vents and orange LỐI RA / LỐI VÀO signs. `nexus.js`: roadside trees thinned in front of the entrance.
- Checked: day views from above and eye level — canopy tiers, planters and Starbucks read well; the door and steps are small and partly hidden by trees/ramp rail at oblique angles. Not checked: night, sunset, close-up of doors.

## Starbucks off the carriageway (user report + Street View: shop sits in the tower's base behind a paved frontage)
- `SB` moved to (-203,-64) so the shop front is flush with the tower face instead of out on the OSM road; a broad stone pavement (19x62 m in the group frame) now lies in front of it. Roadside trees keep clear of the new spot.
- Checked: day top view — shop sits at the foot of the tower on pavement. Not checked: eye level, night.

- Removed the slender dark-blue tower beside Le Meridien (`nexus.js`) at the user's request; its footprint stays empty (still excluded from the generic map buildings). Checked: day aerial.

- Waterfront tower matched to the river-side photo (right of Le Meridien): 124 m, deeper blue glass, bolder white mullions, white crown block on a flat roof; roof pool boxes dropped. Checked: day river-side view — skyline order Nexus, Le Meridien, Waterfront matches the photo; our tower is wider than the real one.

## Waterfront front rebuilt in 3D; Le Meridien lined up with the road (Street View Jun 2024 + river-side photo)
- `nexus.js` `waterfront()` road face: teal curtain wall with transoms, round white columns with collars, deep white cantilever slab (warm soffit strip for night), raised granite plaza with two stepped risers, black marble planter wall with shrubs and palms, gaps in the wall for steps.
- Le Meridien now has its own group (`MER`) square to Ton Duc Thang, its north face 12 m south of the Waterfront, forecourt ending short of the carriageway; podium and sign move with it; `inNexusBlock` follows it.
- Checked: day aerial and two close views. Not checked: sunset, night (soffit light strip), eye level on the plaza steps.

- Nexus group (Nexus towers, Lotte Hotel, Starbucks-side props) rotated and shifted to the road's bearing (`NEXUS = {x:-250,z:45,ry:-0.3416}`), so Lotte, Nexus, Le Meridien and the Waterfront stand in one row square to Ton Duc Thang as in the river-side photo. Checked: day aerial only; gaps between Nexus and Le Meridien are tight and the Lotte wing/roads near it not re-checked.

## Nexus front rebuilt + night lighting (Street View Jun 2024, 4 photos)
- `nexus.js` Nexus road face: smoked-teal curtain wall with dark mullion fins and transoms, big round white marble columns with collars, deep dark cantilever canopy with a stepped second slab, corten-red louvred "THE NEXUS" sign planter on a black granite planter with hedge, grey stone forecourt with dark stripes and bollards. Brand logos left off on purpose.
- Night: lobby bays, soffit strips and column up-lights glow only after dark (`glowAtNight`), three forecourt lamp posts with light pools; same after-dark glowing lobby bays on the Waterfront and Le Meridien fronts.
- Checked: day and night views of the Nexus front, night aerial of Le Meridien and the Waterfront. Not checked: sunset, eye level, crosswalk stripes and the VPBank corner (not built).

## Lotte Hotel front, Meridien trees, traffic on Ton Duc Thang (Street View Jun 2024)
- `nexus.js` Lotte: rose-stone podium with pilasters, string course and glazed bands, porte-cochere with pyramid roof and lit lobby, stepped entrance, lawn with round island, pink stone fence with pyramid-capped posts (gap for the gate), hedges, double-arm lamps with night glow, palms moved off the drive, ledge lines up the cream tower.
- Le Meridien's kerbside trees cut to four small ones clear of the canopy; roadside pavement/trees/lamps now yield to its forecourt (`merFront`); the bus shelter moved south beside Lotte. Guarded empty merges in `roadside()` (an empty pavement array had broken loading).
- `life.js`: ground traffic path `tdt` along Ton Duc Thang (46 bikes, cars, SUVs, taxis, buses) and a denser river-side ramp (44 bikes, 12 cars, 8 SUVs, 6 taxis, 3 buses).
- Checked: day views of Lotte front, Nexus front and the traffic. Not checked: night/sunset for Lotte, the ground road is mostly hidden under the ramp from the drone angle.

## Fixes: things standing on the carriageway (user report)
- Measured the real carriageway by raycasting (road surface y 0.30, about 16 m wide between the pavement and the ramp rail). Le Meridien moved 6 m back from the road (`MER`), so its kerbside trees stand on the pavement; Lotte's fence, hedge, lawn and lamps pulled 3.4 m back and the gate widened; the bus shelter moved off the road to the pavement north of the Nexus.
- Added lane markings (yellow double centre line, white dashes, solid edge lines) and lifted the ground traffic to the road surface (`life.js` `tdt` y 0.31), so cars no longer sink into the asphalt.
- Checked: top-down and oblique day views. Not checked: night/sunset for these changes; the pavement in front of Lotte is still missing (the street pavement only runs north of Lotte).

- Fixed the flickering pavement artefact on Ton Duc Thang: the footway tiles were coplanar with the road surface (both at y 0.30) and overlapped each other, so they z-fought. The footway is now a raised kerb-height slab (0.44 m) with alternate tiles 1 cm apart, and its trees sit on top. Checked in day oblique view: clean.

- Lotte Hotel (tower, podium, porte-cochere, lawn, fence, palms) now lives in its own group in `nexus.js`: set back 9 m from the road and turned 3.6 degrees to the carriageway's bearing, so the whole block runs parallel to Ton Duc Thang. `inNexusBlock` widened to keep generic buildings out. Checked: day oblique; not checked: night/sunset after the move, and the grass strip between the road and Lotte's fence has no footway yet.

## Satellite check of Ton Duc Thang (Google satellite + map labels)
- Compared the satellite with a top-down render: road, ramp, Meridien frontage, bus stops and junction agree. Missing and now built: the zebra crossing just north of the Ngo Van Nam junction, and the long T-shaped concrete jetty off the river bank opposite Lotte (46 m deck, 20 m cross-head, bollards, planted strips, piles) -- `nexus.js` `roadside()`.
- Not built: Riverfront Financial Centre's solar-panel roof (it is a generic map building), the second bus stop beside Meridien. Not checked: night/sunset for the jetty and the crossing.

- Le Meridien forecourt: the mapped lanes that curved round its site were being drawn as street ribbons beside the porte-cochere. `merRoadClear()` in `nexus.js` now makes `far.js` skip any road segment inside the Meridien site (local x -22..34, |z| < 42), so the carriageway runs straight and only the real drive remains. Checked: day top-down and oblique. Not checked: night/sunset.

- Lotte Hotel Saigon tower rebuilt after listings (17 floors, 283 rooms) and Street View: solid cream wall with small separate windows over white sills in tight columns on all four faces (night-lit warm), ledge bands, stepped peach crown, sign on the road face. Le Meridien block and its four trees moved a further 4 m back from the road (`MER` -247.1, -11.2). Checked: day views. Not checked: night/sunset of the new Lotte windows; the real crown shape is only approximated.

- Pavement and trees on the carriageway (user screenshot): the footway line was only ~11.8 m from the map centreline but the road's west edge is ~12.3 m, so the 6.4 m slab and trees overlapped the outer lane. Footway and trees moved to 15.4-15.6 m, lamp posts to 13.4 m, bus shelter to x -215.2. Checked: day oblique -- white edge line now runs along the kerb with the slab and trees clear of the lanes.

- Tôn Đức Thắng straightened: the centreline had an S-bend near Le Méridien (bearings 14 -> 3 -> 20 degrees). Lane markings, the ground traffic path (`life.js` `tdt`) and the roadside footway line now follow one straight line `(-229.8,142) -> (-177.4,-73)`; footway/trees/lamps sit 12.2 m (slab 12.4 m) off it, with the road half-width 8 m, so everything stays on the pavement behind the kerb. The underlying asphalt mesh is from the map data and was not changed (it already has a wider junction bulge at z 0..30). Checked: day top-down. Not checked: night/sunset.

- Waterfront south corner (eye-level screenshot): the yellow barrier rail (9 m out) and a tall lamp post (7.4 m out) stood on the carriageway edge after the road was straightened. Rail moved to 6.5 m and lamps to 5.6 m (arm and head pulled in to 3.5-4.6 m) so both sit on the pavement. Checked: day eye-level from the same camera -- rail and pole now clear of the lanes.

- Waterfront road face: removed its street lamp posts (one stood in front of the entrance palm); the planter palms were scaled to 0.6 (about 5-6.5 m) because the full-size palm's trunk and crown ran up through the 8.5 m white cantilever slab, which was the "coconut tree error"; planter hedges rebuilt as layered clipped hedge (three lumpy leaf masses in four greens, a lighter new-growth crown on each, pink and white flowers on every third bay) instead of one stretched ball. Checked: day eye-level and close-up. Not checked: night/sunset.

- Waterfront / Starbucks corner (user screenshot): removed the two floating stainless canopy rings (marina.js `ring`) that hung in mid-air and sliced through the trees there; the tower's own cantilever canopy stays. Still weak: the curved podium wall round that corner is a plain dark teal surface and the car-park mouth is a plain black box; both want real glazing/detail next. Checked: day eye-level.

- Waterfront planter bushes rebuilt: the stacked-ball hedges looked low quality, so they are now real leaf-card shrubs (`shrub()` from plants.js, the same foliage as the trees, four deeper greens) two per bay with pink flower clumps, via `instances`. (`merge(leaf)` guarded -- an empty array crashed the load once while doing this.)
- Waterfront corner above the Starbucks shop and car-park mouth (previously a blank dark wall): added the same teal curtain wall at 4.2-8.4 m with steel transoms and bronze mullions and a bronze sill line. Still weak: the lower wall (0-4 m) is plain dark teal and the car-park mouth is a plain black box. Checked: day eye-level. Not checked: night/sunset.

- Waterfront/Starbucks corner: removed the group of people on the Starbucks terrace and the long black planter ledge (with its uplights) across the shop front (marina.js), as asked. Potted palms stay. Checked: day eye-level from the same side; no people or black slab left at the corner.

- Empty motorbikes: the bikes I added on the Ton Duc Thang ramp (44) and on the ground road in front of the towers (46) were never given riders; only the deck and old street bikes were. Both sets now go through `riders()` in life.js (helmets, masks, jackets, delivery boxes, some passengers). That adds about 100 riders to the crowd. Checked: day eye-level along the road, riders on bikes. Not checked: frame rate on a slow machine, night/sunset.

- Nexus forecourt: removed the staked young tree at the road end of the forecourt (local x 33.2, z -15.6), which stood on the kerb line beside the white edge line; three forecourt trees remain (x 23-29.8) well back from the road. Checked: day aerial of the forecourt.

## Lotte Hotel Saigon from the front-elevation dusk photo
- Facade now follows the photo: 16 floors above the podium in 15 window bays between two solid end bays (3.2 m pitch), a lighter top-floor balcony band with rails, two end pavilions with brown caps, a dark roof parapet with a white lit "LOTTE HOTELS" sign, and a warm orange wash on the walls and crown after dark. Front court: a row of six flagpoles with flags down the lawn's south side, two bronze statues on stone plinths, and six more palms in tight clusters either side of the portico. Search/listings (17 floors, 283 rooms; formerly Legend Saigon) agree with the floor count.
- Checked: day front elevation and oblique. NOT checked: night (the Night button did not switch in the preview, so the warm wash is unverified); a small dark mark shows in the middle of the roof sign; the real front court's pool/fountain and curved drive are not built; the left 12-floor wing is not built.

- Lotte, from three more photos (porte-cochere close-up, Legend-era front, dusk aerial): palms raised to king-palm scale (about 10-14 m, scale 1.1-1.3) so they rise past the podium roof; round topiary in stone pots either side of the doors; a white shuttle van under the canopy; a dark "LOTTE HOTEL" fascia sign on the porte-cochere. Still missing: the fountain pool and the fan-cobbled curved drive in front of the portico (the lawn is only 9 m deep here), the cut-stone podium texture, the 12-floor left wing. Checked: loads clean in day; not framed for a close eye-level check; night not checked.

- Lotte (built from the extra photos): a 12-floor pale-pink left wing (local x -13..9, z 98..128, set back 6 m from the tower face, same small windows over sills, brown cap), two round fountain pools with jets on the lawn at z 53 and 87 (the lawn is only 9 m deep, so one pool in front of the portico would not fit), and cobbled curved drive arcs sweeping from the gate towards the porte-cochere with pink kerb strips. `inNexusBlock` widened to lz 22..134 so no generic building overlaps. Checked: day aerials; loads clean. Not checked: close eye-level, night, whether the wing clashes with anything south of it.

## Straight road clear of the ramp, four buildings set back
- Cause of vehicles driving under the bridge: the ground road's centreline (x about -209.8 at z 60) lay east of the ramp's west edge (ramp centreline -201.0 from the map data, 4.5 m half width plus barrier, so its edge is about -206.7). Only 11.8 m is left between the west kerb (about -218.5) and the ramp. New straight centreline runs parallel to the ramp 11.6 m west of it, `(-235.7,142) -> (-175.2,-73)`; traffic lanes offsets cut to 1.8-4.8 m so no lane or bike reaches the ramp, edge lines at +/-6.2 m, dashes at +/-3.1 m; footway, trees, lamps re-set against the new kerb (9.5 m slab, 9.3 m trees, 7.3 m posts).
- All four buildings moved 4 m back from the road (vector -3.8, -1.3): the Nexus group (so Lotte and Le Meridien move with it; `NEXUS` -253.8, 43.7; `MER` -250.9, -12.5), the Waterfront footprint ring `WF`, and the Starbucks (`SB` -206.8, -65.3) plus the proximity checks tied to them.
- Checked: day aerial -- one straight road with all traffic west of the ramp edge. Not checked: eye-level from every angle, sunset/night, whether the moved Waterfront and Starbucks still meet the satellite footprint exactly.

## Lotte Hotel rebuilt to the dusk front-elevation photo (new src/city/lotte.js)
- Photo showed: cream slab with small windows far back behind a deep lawn, a low rose-granite podium with a deep portico (green roof) on round columns, a round fountain pool with a cobbled drive looping round it from the gate, bronze statues and flagpoles, palm clusters either side, a pink stone fence with pyramid-capped posts, and a pale-pink 12-floor wing on the left. The old version had the tower 23 m behind a 9 m lawn, which is why it never looked like the photo.
- Moved all Lotte code out of nexus.js into `lotteHotel()`: tower set 22 m and podium 30 m back from the old line (lawn now about 39 m deep, fence still 9 m from the road), portico of six columns, 8-jet fountain with a drive ring (R 9 m, 3.7 m cobbles, pink kerbs), statues at z 52/88, flagpoles, hedge and leaf-card shrub rows, 36+ king palms in side clusters, topiary, shuttle van, lit roof sign and fascia sign. `inNexusBlock` Lotte exclusion widened to lx -62..40 so generic buildings stay off the deeper plot.
- Checked: day aerial and oblique from the road; no NaN geometry, no crash. Not checked: night/sunset, eye-level from the road, the area behind the tower (x < -50 Nexus-local) for overlaps with the back street.

- Nexus tower and its front square moved 6 m back from the road (`NEXUS` -259.5, 41.7). Lotte, Le Meridien and the shade tree are compensated so they stay where they were (Lotte `TX` 26). Block exclusion for Lotte shifted to match. Checked: day aerial only.

## South frontage from the satellite map (new src/city/tdtrow.js)
- Audit of the Google satellite crop against the scene: the scene had nothing between Lotte and the south edge of the detailed area (the map data holds only 2 buildings there) and no riverside platform opposite. Missing: Every Half Coffee Roasters, 4B office / motorbike-rescue shopfront, The Landmark (5B, 16 floors per listings), the Ton Duc Thang museum, the Bach Dang / EDULaR wharf platform. (Web search could not confirm "Burotel", Hyundai Merchant Marine or EDULaR; names taken from the Maps pins only.)
- Built from the pixel layout of the screenshot at about 0.2 m/px, frame set from raycasts of the road corridor (west edge about 16 m off the corridor centre): cafe (2 floors), 4B (9 floors, red awning, air-con boxes), The Landmark (16 floors, tiered, dark window bands, entrance canopy), museum (13 m, vertical fins, lawn, palms), footway, bus stop, shade trees; and a 50 x 116 m concrete platform on piles over the water with orange paving patches, a dark rectangle, rails and a tree band on the bank. Generic OSM buildings excluded from the row footprint (`inSouthRow`).
- Checked: day aerial and low oblique, no console errors. Not checked: night/sunset, eye level on the platform, exact sizes (estimated from the map, so tell me where they differ), Saigon Central Market and the red-roofed blocks at the bottom of the crop (not built), traffic south of z 142 (none exists there).

## Lotte Hotel details from the hotel site, listings and reviews
- Research (lottehotel.com, Saigoneer, Oyster, Vietnamese travel pages): opened 2001 as Legend Hotel Saigon, Lotte since 2014; 283 rooms; plain pale exterior with a small manicured front garden; cream Romanesque pillars and Eurasian Art Deco inside; "the largest outdoor pool in the area" with a poolside garden, a kids' pool, a pool bar and four restaurants. No source gave the exterior facade materials, so those stay from the photos.
- Added: poolside garden south of the lawn (48 x 33 m cream deck, four-lobe pool with coping, kids' pool, 12 loungers, 6 parasols, pool-bar pavilion with thatch-brown roof, king palms, fence and hedge extended); arched tall windows at both podium ends; capitals on the portico columns; carriage lamps at the doors; pilasters framing the tower's end bays; roof plant room, water tank and mast.
- Checked: day aerials, no console errors. Not checked: night lighting on the pool garden, eye level. Not built: interior (lobby, restaurants), the green rooftop square with an X on the satellite crop (purpose unknown).

- Traffic carried on along the southern road: new `tdtS` path from (-291,380) up to the end of the Lotte-side path at z 142, with about 70 riders-on-bikes, 16 cars, 8 SUVs, 8 taxis and 4 buses across four lane offsets (the asphalt there is about 32 m wide). Checked: day aerial, vehicles spread over the whole width and stay on the asphalt. Not checked: night, frame rate with the extra vehicles, the join at z 142 where vehicles loop back.

- Removed the stray yellow four-storey OSM block that sat against Le Meridien's back and overlapped its base (centre at Meridien-local x -18, just outside the exclusion). `merBlock` now starts at lx -32. Checked by raycast: ground only where the block stood, Le Meridien itself untouched. Not checked by eye from the original camera.

## Neighbour of Lotte (river-side night photo) and a polish of Lotte's front court
- The photo shows, going south from Lotte: a pale pinkish mid-rise, a lower teal-glass wing, then a wide grey-brown concrete-grid block of about 16 floors with dark glass bands. Web search found no source naming them; matched by position and floor count to The Landmark (5B, 16 floors). Rebuilt in tdtrow.js: 4B recoloured pale pink and 11 floors (z 72-96), a 12-floor teal-glass wing with white mullions (z 96-109), The Landmark as an untiered 16-floor grey-brown block with continuous dark glass bands, pale spandrels and vertical mullions (z 109-154). Not seen on screen after the change.
- Lotte court polish: mapped lanes that cut across the court removed (`lotteRoadClear`), mown lawn stripes, flower ring round the fountain, ten carriage lamps with glow, stone portico terrace with hedge border and flower urns instead of the flat green roof, taller skylight, two palm seeds with varied heights. Checked: day aerials. Not checked: night, close eye level.

## The Landmark and Saigon Riverside Office Center rebuilt from the three Street View photos (tdtrow.js)
- Photos (Jun 2024, 2 and 4 Ton Duc Thang) show, south to north: The Landmark, then Saigon Riverside Office Center (4B), then Lotte's pink wing. So the earlier teal-glass wing and tiered tan block were wrong; both are replaced.
- The Landmark (16 floors, z 92-138): white concrete frame of 13 piers and floor slabs 2 m proud of a recessed glazed core; upper floors on the south half open to cantilevered balconies with tan rails and round columns; open pergola frame on the roof; base with big square columns, a dark fascia sign "The Landmark", a glazed lobby, a "Vesper" sign over the bar and a dark car-park opening.
- Saigon Riverside Office Center (14 floors, z 54-92): grey stone-panel frame with teal glass ribbons, vertical mullions, dark louvres at the south end, a curved glass bay at the top north corner, a blue band over the ground floor and the brown site board "SAIGON RIVERSIDE OFFICE CENTER" at the kerb. Bank and Toyota Tsusho logos left out on purpose.
- Cafe shrunk to 12 m (z 40-52). Checked: day, frontal and oblique. Not checked: night, the two upper-left stepped terraces (my balconies run as one block, the photo steps back in tiers).

## Lotte front court redesigned (the earlier version read as clutter)
- Removed: the candy-coloured flower balls round the fountain and on the terrace urns, the cluster of 38 thick lime-crowned palms, bright flags, the flat pyramid skylight, saturated lawn.
- Now: a tiered stone fountain (stem, two bowls, one thin jet and ten fine ones, translucent), a 72-slab three-tone cobble ring with pink kerbs, a low clipped hedge ring open at the gate with lamps outside it, two staggered avenues of 8 king palms (darker greens, scale 0.95-1.1) plus two by the portico, muted flags, pale pink flower clumps along the fence and portico hedge, a stone balustrade and low glass lantern on the portico terrace, calmer mown-stripe lawn.
- Checked: day aerial and a low oblique. Not checked: night, very close eye level.

- Fixed: a generic far-scatter tree stood in the fountain. `far.js` tree scatter now skips the Nexus/Lotte block, the south frontage and the Waterfront (all plant their own).
- Pool water rebuilt (`poolWater()` in lotte.js): clear coat physical material with ripple normals drifting on a shared clock, a Fresnel sky sheen and fine sun glints; fountain and the pool garden pools share it. Fountain water now sits 3 cm over a pale blue basin floor inside a stone lip (it was hidden under the rim disc for a moment). Checked: day aerial, no console errors. Not checked: night, sunset (the sheen is not tied to the mood colours).

- Fixes from a close-up of the pool garden: the flat teal polygon lying across the deck and lawn was OSM's mapped pool drawn as flat water by far.js; mapped water inside the Lotte block and the south frontage is now skipped. Palms (plants.js, whole world): slimmer smoother trunk (0.24 m, warm grey), subtle rings every other step instead of heavy dark bands, a muted green crownshaft instead of lime, 15 fronds. Statues: crude brown blobs replaced by two bronze lions couchant on stepped plinths. Flagpoles: five 2.7 m apart with hanging flags and gold finials (they were stiff panels overlapping the next pole). Checked: day aerial of the court; the close-up angle itself not re-taken. Not checked: night.

- Lotte verge (the strip between the fence and the kerb) rebuilt in lotte.js: textured lawn with blade, clover and daisy flecks, a paved footway with joints and a pale kerb, a clipped hedge along the fence (open at the gate), pale pink flower clumps, grass tufts, and a shade tree every 11 m in the footway. Checked: day aerial. Not checked: night, sunset, eye level.

- Ton Duc Thang museum rebuilt from the Street View photos (tdtrow.js): salmon brick base with dark glazed entrance, canopy and slim columns; boxy upper floor wrapped in white horizontal louvres (overhanging the base 1.5 m), roof edge and two red flags; paved forecourt; yellow flower-mural hoarding with red wave and blue skirt along the footway; guard booth and brown "TÔN ĐỨC THẮNG MUSEUM" board at the gate; three small palms. Checked: day, from the road and from above. Not checked: night, sunset. Weak: hoarding mostly hidden behind footway trees; no vendors, bus shelter or sculpture.

- Blank lawn north of Lotte's court (between the court and the Nexus podium) planted in lotte.js: curved paved walk, two clipped hedges, benches, five shade trees, flower beds, shrub tufts and a palm row. Checked: day, one oblique. A strip at the very north edge is still plain grass; night and sunset not checked.

- Dark asphalt patch in the verge north of Lotte's court removed: a mapped road ribbon lay over the grass. `lotteRoadClear` (nexus.js) widened to lx -56..49, lz 12..136 so far.js skips it. Checked: day oblique, grass is continuous. Night not checked.

- Museum surroundings (tdtrow.js) from the two Street View photos: the generic mapped 5-storey block south of the museum removed (`inSouthRow` now runs to lz 250); replaced by the white balcony-banded building seen at right in the photo; the old ochre Ba Son building with grey hip roof added to the north, the hoarding continued in front of it; vendor umbrellas (pink, red, tan), pink flower sculpture on a turf plinth, red patterned pavers at the corner. Checked: day view from the north. Not checked: night, the pavilion bus shelter, the museum from the photo angle.

- Swapped the museum's neighbours (tdtrow.js): the ochre Ba Son building and its hoarding now sit south of the museum (z 209..233) and the white balcony building north of it (z 144..168), matching the photo (yellow on one side, white office on the other). Checked: day, looking north from the south.

- Lane markings added to the southern stretch of Ton Duc Thang (nexus.js): double yellow centre, white dashes at ±4.1 and ±8.2, solid white edges at ±12.4 along the tdtS path (they stopped at z 142 before). Ramp traffic (life.js `oneWay`) now flows one way only, heading south off the bridge onto Ton Duc Thang (the direction is my assumption: the map data has no oneway tag). Checked: day aerial of the markings; ramp flow not watched.

- Riverside promenade rebuilt from the Street View photo (new src/city/riverwalk.js, from the Lotte reach south along the map's river bank): green metal balustrade with fine balusters, grass edge, grey paved footpath with joints and a drain-grate run, grass strip with young trees and shrubs, dark grey kerb against the road, mast lamps every ~70 m. The dense tree band on the platform bank (tdtrow.js) removed, and `inRiverWalk` keeps far-scatter and street trees off the corridor. Checked: day, from the road. Weak: the north end (z < 38) is not covered; no star lantern decorations; night and sunset not checked.

- Ramp traffic tidied (life.js `rampPlan`): everything on the one-way ramp now runs at one speed in its own lane with even gaps (two car lanes at ±1.5 m, two bike lanes at ±4.3 m), so vehicles no longer bunch, overtake through each other or straddle lanes. Checked: day view of the ramp from the south, lanes look orderly; not watched for long, night not checked.

- Ramp vehicles no longer clip the bridge fence: the ramp deck is 9 m wide with its rails and kerbs at ±4.3 m, and my bike lanes (±4.3) sat right on them. Lanes moved inside: bikes ±3.1, cars/buses ±1.15. Checked: day close-up, all vehicles inside the rails. The main bridge deck lanes (8.4–10.4) were not changed or re-checked.

- Ramp flow reversed: all ramp traffic now climbs from Ton Duc Thang up onto the bridge (life.js `rampPlan` dir +1). Checked: day view from the south, vehicles show their rear ends heading toward the bridge.

- Ramp lane paint (bridge.js, ramp loop): solid white edge lines at ±3.55 m and dashed lines at 0 and ±1.95 m, skipped where the ramp lies on the main deck; ramp lanes tightened (bikes ±2.75, cars ±0.95) so each vehicle sits between lines, well clear of the fence. Checked: day view from the south, lines visible and vehicles inside them. Night not checked.

- Ground-road cars no longer ride on the ramp's west fence: the southern Ton Duc Thang lanes (life.js `lanesSplit`) keep the east (northbound) lanes at 2.4–4.6 m from the centre line (the ramp rail is ~7.1 m away), while the west lanes still spread to 12 m. Edge/dash markings on that stretch (nexus.js) moved to match: solid east edge at 6.2 m, a dash at 3.4 m. Checked: day view from the south, a clear gap between the traffic and the fence.

- Southern Ton Duc Thang lane path (life.js tdtS, nexus.js markings) re-run as one gentle curve that leaves the northern straight at its own angle (slope 0.281) and eases to 0.232 by z 380, instead of the 2.8° kink at z 142. West lanes capped at 9 m and the west edge line moved to 10.4 m so traffic stays on the mapped asphalt. Checked: day oblique, markings and traffic now flow straight through z 142. The mapped asphalt outline itself (OSM) still has its own small notches.

- Ramp extension undone (ea10737), then the ramp and road combined instead: the ramp's low end now lands at 0.34 m, level with the ground road, with no fence or kerb on the low section (bridge.js), and the road's east edge line is left out across the ramp mouth (z 181–235, nexus.js), so vehicles pass straight from the road onto the ramp. Checked: day oblique, the mouth opens onto the asphalt. Weak: a thin step of ~3 cm and the ramp's side wall ends abruptly; night not checked.

- Old Ba Son barracks rebuilt from the Street View photos (tdtrow.js): a four-floor yellow loggia wing (z 232–280) and a pale-pyramid-roofed end wing (214–232) with arched green-shuttered windows, a low perimeter wall (z 227–284) with white piers and lotus/anchor roundels, the compound gate with red name board, barrier arm and guard booth; the museum's hoarding extension was removed and the south frontage footway/trees extended to z 292. Checked: day views from the road and the gate. Weak: the large left-hand five-floor block next to the gate, the tall trees in front and the bike-share board are only approximated; night/sunset not checked.
- Lotte pool garden (lotte.js): slab-paved deck with joints and border, pale rolled coping plus shadow joint, tile waterline band, floor deepening toward the middle, steel ladders, a stone feature wall with a water sheet, two arching jets, ring floats, towels, two cabanas with curtains, swim-up bar stools and deck lamps. Checked: day oblique and overhead. Weak: jets read as sticks, no underwater lights at night, night not checked.

- River wharf (tdtrow.js) reduced from 50×116 m to 32×70 m and fenced on all four edges (posts every 2 m, close balusters, mid and capped top rails); orange and dark paving patches resized to fit. Checked: day aerial. Weak: night/sunset not checked.
- Lotte pool garden second pass (lotte.js): stone planters with topiary and flowers, a mosaic inlay band, finer jets, aqua under-water light pools at night. Checked: night overhead. Weak: sunset not checked.

- Old Ba Son barracks lengthened to the full street front seen in the Street View photos (tdtrow.js, z 214–352): arched end wing, a 40 m four-floor loggia block with a raised pavilion and gold star disc and the gate in its middle (booth to its south), a 40 m five-floor yellow block of paired framed windows with white band courses and balconies, a tall cream block with long dark vertical glazing, and a low red cafe with a pink flowering tree; perimeter wall with lotus/anchor roundels now runs z 216–340 with a gate gap. Windows have frames, sills, lintels and mullions. Checked: three day views. Weak: night/sunset not checked; brand names on the neighbours deliberately left out; trees in front are generic.

- Barracks row shortened to match the Street View proportions (tdtrow.js): loggia block 30 m, yellow window block 28 m × 4 floors, cream block 20 m × 24 m high, red cafe 10 m, wall and footway trimmed to z 312/330. Checked: one day oblique, proportions now read like the photo. Weak: night/sunset not checked.

- Yellow window block cut from 28 m to 12 m (three window bays per floor instead of seven); the cream block, café, wall and footway shifted north to close the gap (tdtrow.js). Checked: day oblique.

- Barracks detail pass (tdtrow.js): warmer golden yellow with cream trim, full-height cream pilasters and dentil courses on the loggia block, lighter terracotta loggia interiors with a lit rim on each arch, green shutters and keystones on every window of the window block, and two large shade trees in front of the gate as in the Street View photo. Checked: day eye-level and oblique, sunset. Weak: night not checked; the big bare-branched trees in the photo are approximated with the generic shade tree.

- Riverside promenade rebuilt to the new Street View photos (riverwalk.js): grey-blue steel fence with square capped posts every 3 m, close balusters, a scalloped arch band under the top rail, on a low concrete plinth; a wide grass verge behind it; the grey slab footpath moved inland with a yellow-brown tactile strip with raised ribs down its middle; a grass bank with larger round shrubs and young trees beside the road. Checked: day oblique and from the river. Weak: night/sunset not checked; the orange boom line on the water and the old fence on the east wharf are unchanged.

- South end of the riverside bank (riverwalk.js, far.js): the mapped tan block that stood on the grass peninsula south of the promenade is removed (new `inBankSouth` skips buildings and scatter trees); the arched fence, footpath with tactile strip, verge and shrubs now continue around the bank bend to z 530; dark green double-globe lamp posts every 28 m along the whole promenade; a floating restaurant is moored off the bank (grey pontoon, two-floor glazed cabin facing the bank with climbers and flower beds, green roof garden, steel rail, gangway), as in the Street View photo; brand signs left out. Checked: day aerial and eye-level. Weak: the bus shelter, brick-paver spur path with white inlay dots and the cabinet pillar are not built; night/sunset not checked.

- Cream block and café redone from the Street View photo (tdtrow.js): the cream block is 27 m high with five tall arched dark-glass strips between wide cream piers, open shop ground floor with a red lantern frieze, pink flowers and umbrellas, a dark timber pergola and a blank red-and-white billboard on the roof; the café is two floors in red with a red ribbon bow on the roof, a dark gold-framed board (no lettering), dark-wood windows, planters and a big bougainvillea tree; yellow-block windows now have green frames; the barracks wall stops before the cream block. Checked: two day views. Weak: night/sunset not checked; neighbouring brand signs deliberately omitted.

- Removed the blobby pink sphere cluster beside the café (tdtrow.js): the bougainvillea is now a real branching tree with pink foliage, and the café roof bow is two lens-shaped loops with a knot and ribbon tails instead of tilted boxes. Checked: day oblique. Not deployed.

- Cream block shopfront (tdtrow.js): the big pink and red sphere "decorations" were removed; the frieze is now red paper lanterns (drum, gold caps, tassel) on a cord, and the pink spheres became a stone planter with a clipped hedge dotted with tiny blossoms. Checked: day eye-level. Not deployed.

### Bạch Đằng waterbus station (new bachdang.js, life.js, far.js)
- Request: "Ga Tàu Thuỷ Bạch Đằng, Tôn Đức Thắng, Bến Nghé: check this place and add". Research: web search gave the role (first and central stop of the Saigon Waterbus, floating pontoon "cầu phao", wharf park, ticket/waiting building) and the real coordinates (about 10.7733 N, 106.7064 E, which on the map is around world (-275, 668) on the bank, found from the OSM river edge at x -275 for z 646-685). No source gave dimensions or a photo of the building, so the fit-out follows the Thủ Thiêm station (pier.js, same operator).
- Built: a paved forecourt with joints, setts band and stone coping, quay rail with a gangway opening, benches, lamps, planters, shade trees, stone name wall with a blue board "BẾN BẠCH ĐẰNG", a ticket booth; a white-railed steel gangway down to a 40 m floating pontoon with ribbed deck, yellow edge stripe, tyre fenders, cleats, a long flat blue-fascia roof with ceiling lights and benches, lifebuoys and red-capped mooring piles; two yellow river taxis docked on the outer side; passengers; night light pools. Map buildings and scattered trees are kept off the footprint (inBachDang).
- Checked: day oblique and close view, night view; no new console errors. Weak: no photo of the real building, so the forecourt is a best guess; sunset not checked; the real promenade between z 530 and 640 is still plain.

- Cafe front planters (tdtrow.js): the two green sphere "bushes" on brown boxes are replaced by three stone troughs (plinth, body, moulded rim, soil) holding real leafy shrubs (plants.js `shrub`) and a pink flower clump. Checked: day eye-level. Not deployed.

### Bạch Đằng station moved to the right place and rebuilt from the photos; car park added (bachdang.js, riverwalk.js, life.js)
- User: "your harbour is wrong place, check on map and satellite" (then three drone/street photos of the real station) and "bãi gửi xe tại bến tàu water bus Bạch Đằng" (the station's car park). The first version was put at z 668 from a guessed latitude. OpenStreetMap (Nominatim) marks "Bến tàu Bạch Đằng" at 10.77524 N 106.70700 E = world (-273, 526), and the Mê Linh statue square at (-350, 519), matching the aerial photo (statue behind the hall). The station now stands on the bank at world (-253, 540); the old one at z 668 is gone.
- Rebuilt from the photos: a wide paved wharf platform on piles with a yellow fascia, white rail and a green carpet path; a flat glass-roofed hall on slim white columns with a deep white frame, the thin-letter name "Ga tàu thủy BẠCH ĐẰNG" above the roof edge and a taller white pavilion cube at the south end; round planters with flag poles; white tents and parasols with round tables on the north side; palms; a lower grey pontoon with a yellow edge stripe, tyre fenders, lifebuoys; two yellow river taxis; passengers. The riverside fence now stops at z 500 so it does not cut through the station.
- Car park (bãi gửi xe): painted bays in three rows, an entrance barrier and ticket booth, a blue "BÃI GỬI XE" board, a hedge, shade trees and about 45 parked motorbikes.
- Left out: the operator's logo and brand signs, the Trần Hưng Đạo statue park behind, the cruise boats, the long cafe terrace. Checked: day, two views, no console errors. Not checked: night, sunset.

### Mê Linh square, Vietcombank Tower, Hilton Saigon and the statue (new circletowers.js, far.js)
- User sent two Street View photos (2 Tôn Đức Thắng, 1 Công trường Mê Linh) and asked to place "these apartments" by the station and to check the map around them until done. Checked on OSM (Nominatim): "2 Tôn Đức Thắng" is the Ba Son compound far north at (-305, -286), so the cream block row is not misplaced: the cream block (world about (-332, 420)) already stands on the west side of Tôn Đức Thắng just north of the Mê Linh loop road junction at (-322, 464), matching the photos. What was missing were the buildings behind and around it: Vietcombank Tower (OSM (-431, 475)), Hilton Saigon (OSM (-414, 547)) and the Trần Hưng Đạo statue in the oval park (park centre about (-349, 521)). These were generic extruded boxes of random height.
- Built: Vietcombank Tower, 206 m plus mast: stone podium with pale piers, four tapering glass tiers with setback ledges and white fins, a frustum crown, pyramid, mast and red beacon; Hilton Saigon: stone-banded podium, three stepped glass tiers with corner posts and mullions, pale crown; the statue: round pool with coping, ring of slabs, hedge ring, lamps, granite steps, terracotta pedestal with bands, bronze figure facing the river. Mapped boxes and trees within those footprints are skipped (inCircleTowers, inMeLinh). Checked: day (two aerial, one close) and night views; the tower reads as a glass shaft at night. Not built: the brand lettering, the other glass towers in the photos (Saigon Centre side), the billboards.

### More buildings round Mê Linh square (circletowers.js, far.js)
- User: "search on google and make it same, other building also add". Searched OSM via Overpass (mail.ru mirror): names, floors, heights and positions: Vietcombank Tower 35 floors/186 m (published 206 m), Hilton Saigon 34 floors/154 m, Renaissance Riverside 21 floors, Mê Linh Point, Grand Hotel, Majestic Hotel (35 m), Times Square (165 m), IBC (the cream block, 30 m, at (-338, 432), confirming its place). Orientation taken from each mapped footprint.
- Built from the photos: Vietcombank Tower rescaled to a true 206 m including mast; Hilton raised to 154 m; Renaissance Riverside (pink-beige stone-banded shaft with dark glass strips, podium with arcade piers); Mê Linh Point (dark red-brown shaft with teal glass strips and a stepped crown); Times Square (blue-grey glass tower, 165 m); Grand and Majestic hotels as cream colonial blocks with arched, white-framed windows, balcony bands, a cornice, a hip roof in red tile and a central roofed tower with a dome. Mapped boxes at those centres are skipped. Checked: day, three views, no console errors. Not checked: night/sunset for the new ones; brand lettering and the glass towers further south (Saigon Centre side) not built.

- Shapes matched to the Mê Linh Street View photo (circletowers.js, tdtrow.js): Vietcombank Tower is now one long even taper (36 m to 25.5 m over 8 short tiers, hairline ledges) in pale ribbed glass with fine vertical fins on every face, a stepped crown, then a tall white blade fin and the mast (206 m); Hilton Saigon is a dark blue-grey glass slab with a pale projecting slab at every floor edge, floors stepping sideways in staggered groups, and a deep crown of eight louvres wider than the shaft (154 m). The cream IBC block is a warmer yellow-cream with a blank blue rooftop board on a frame with lamps (no lettering). Checked: day, two low views from the road junction. Weak: the cream block's chamfered corner and the Hilton's sloped sides are only approximated; not checked at night after this change.

### Bitexco Financial Tower (circletowers.js)
- User: "also add Vietnam avenger tower, I don't know how to call it, search on Google then Google Map". Searches found no building called "Avenger tower" in Ho Chi Minh City; asked, and the user chose Bitexco Financial Tower (2 Hải Triều). OSM position (-551, 900), footprint x -589..-513, z 861..939.
- Built: 262 m lotus-bud glass tower as a lathe profile (swells to a 22 m radius at 60 m, narrows to a lantern), twelve pale curved ribs, floor bands, a stone podium with a dark glass band and a sloped glass entrance, the helipad disc cantilevered at about 176 m on three braces under a glass-skirt cone with a yellow ring and an H, lit rim, crown lantern, mast and red beacon. Mapped boxes within 52 m are skipped. Checked: day wide view, night close view, no console errors. Weak: the real petal-shaped cut-out of the bud is not modelled; the ground around it (z > 800) has no mapped city, so it stands in open grass.

- Weak-point pass on the south side (far.js): the built city used to stop at about z 860 (the crop's south edge, `z1`), so the Bitexco Financial Tower stood alone in open grass. The crop now reaches z 1180, which adds the mapped streets, parks and about 130 buildings around Bitexco and Hải Triều. Frame rate checked on the drone view over the new area: 61 fps. Sunset checked over the Bạch Đằng station, Mê Linh square, Hilton, Vietcombank and the cream block: the new towers hold up (dark glass with lit windows, warm stone). Still weak: Bitexco's petal cut-out, the south-bank promenade between z 540 and 640 (the car park hedge meets bare grass), no night check of the Renaissance, Mê Linh Point, Times Square or colonial hotels.

- Real-place pass from OSM (bachdang.js, riverwalk.js): OSM lists "Cầu tàu số 1" at (-254, 522) and "Cầu tàu số 3" at (-298, 910). The Bạch Đằng station moved to z 528 and its car park was shortened (z 27–47 local) so it stays on land; the promenade fence now runs the whole bank from z 1010 up to the station (the stations build their own quays); a new Pier 3 by Bitexco was added (plaza, gangway, 36 m pontoon with canopy, tyres, mooring piles, and a white two-deck cruise boat without lettering). Checked in day, two views, no console errors. Not checked: night/sunset for Pier 3; the real Majestic park (-390, 830) and Bến Bạch Đằng park (-329, 854) are only mapped green, not detailed.

- More real places (bachdang.js): the Overpass mirror timed out, so a web search was used. Found that the Mê Linh statue already built is the Trần Hưng Đạo statue (1967, pointing across the river), and that the Thủ Ngữ flagpole (French signal mast, 1865) marks the Bến Nghé channel mouth; OSM has it at (-328, 952). Built it on the bank at (-311, 952): a 38 m slim white mast with three yard-arms, a red flag, round stone plinth, paved ring and bollards. Checked day, one view, no console errors. Weak: the mast is thin at distance; real mast has more rigging; not checked at night; Nhà Rồng Wharf (across the channel) not built.

- Night pass for Pier 3 and the Thủ Ngữ flagpole (bachdang.js): they were dark; added warm light pools on the pontoon, plaza, boat deck and flagpole plinth. Checked at night, one view. Weak: the cruise boat's own windows do not glow; no lamp posts on Pier 3 yet.

- Majestic Hotel park (bachdang.js `majesticPark`, OSM polygon x -381..-357, z 790..872): paved loop with two cross paths, central round flower bed with real flower clumps, eight benches, six lamps (glow at night), about 35 shade trees, shrubs and a row of palms along the road edge. Mapped buildings and scatter trees are skipped there. Checked day, one view, no console errors. Weak: not checked at night/sunset; the Bến Bạch Đằng park at (-329, 854) is still only mapped green.

- Promenade stretch (riverwalk.js): the bank walk between the old end and the Bạch Đằng station already had fence, slabs, trees and lamps; added slatted timber benches with steel ends every 38 m along the whole bank, facing the water. Checked day, one eye-level view, no console errors. Weak: no bins or shelters; night not checked.

- Bến Bạch Đằng park (bachdang.js `riversidePark`, OSM strip x -327..-314, z 853..903): winding paved path, round shelter with white conical roof and blue rim, timber benches, glowing lamps, yellow flower clumps, palms along the road side, scattered trees and shrubs. Checked day, one aerial view, no console errors. Weak: not checked at night/sunset; the shelter is simple.

- Mê Linh square rebuilt from the user's Street View photo (circletowers.js `statue`, far.js): the round pool is gone; there is now a 44 m pale brick-paved square (canvas paver texture), two stepped stone-clad terraces with clipped hedge boxes and gaps on the four axes, stone urns with shrubs on the outer wall, four tan corner pillars, four lamps, a granite stepped plinth, a tall sandstone shaft with two recessed red panels per face and the lettering TRẦN HƯNG ĐẠO on each face, and a better armoured figure (cone helmet with plume, cape, right arm pointing over the river, left hand on the sword). Mapped water inside 40 m of the statue is no longer drawn (it covered the paving) and scatter trees are cleared within 25 m. Checked day, one view, no errors. Weak: terrace rings read as separate pieces at the corners; not checked at night/sunset; the red-brown block behind (Mê Linh Point) has a teal strip but not the photo's rounded teal corner.

- Bitexco detail pass (circletowers.js): web search confirmed the lotus concept (Zapata), about 6,000 uniquely cut glass panels, a petal-like swirl in the curtain wall, a cantilevered helipad on about the 50th–52nd floor and an outrigger truss (sources disagree on the exact floor). Added a curved glass "petal" shell on the helipad side that stands 0.5–4 m off the façade from the base up to 200 m, with a white steel diagonal frame and horizontal ties. Checked day, close and wide, no console errors. Weak: the real petal is a deep notch cut into the bud under the helipad, which is only suggested here; helipad is small; night glow of the frame not added.

- Bitexco rebuilt from the user's three photos (circletowers.js `bitexco`): the earlier symmetric bud was wrong. The real tower is a round dark-glass body tapering to a stem at about 190 m, topped by a wide round helipad disc cantilevered to the river side (+x) with a flared underside, and above the stem only the back half continues as a leaning half-shell "petal" blade (flat bright slanted front face) to a sharp tip at 262 m; a dark spiral seam winds up the body from low left to the stem; fine horizontal fins every 3.6 m; the podium is grey metal panel with a dark glass band and a sloped glass entrance. The earlier lotus-petal shell and ribs were removed. Checked day, one view, matches the silhouette of the photos; no console errors. Weak: the front face is plain; the real tower has finer vertical mullions and a glass sheen; not checked at sunset/night after the rebuild; the real mall podium has an angular roof.

- Bitexco polish (circletowers.js): checked sunset (lit windows, helipad disc and blade read well) and night (body windows glow; the podium is hidden behind a mapped block from low views). Added the mall's angular upper roofs from the street photo: two dark glass prisms on the podium's river corners with tilted louvred metal canopies. Checked day, one aerial view, no errors. Weak: podium still a plain slab elsewhere; blade face has no mullions; no night glow on the seam or canopies.

- Two harbours + round square, from the user's two aerial photos (bachdang.js, circletowers.js): the photos show the big Bạch Đằng wharf near Mê Linh and a second smaller wharf with two white boats further down the curve of the bank, beside the curved-lawn park. The Overpass/Nominatim lookups for a second pier returned nothing, so the position is read from the photos: `PIER2 = (-285, 742)` on the bank opposite the Majestic park. Built with the pier generator (plaza, gangway, 36 m pontoon, canopy, tyres, mooring piles) plus a small ticket pavilion and two small white sightseeing boats; lit at night. Also the Mê Linh plaza is now round as in the aerials: green ring, pale paved ring and a big terracotta disc under the statue, over the hedge terraces. Checked day, two views, no console errors. Weak: Pier 2's location is an estimate from photos; night not checked; the first wharf's long white roofs from the photo are still a glass hall.

- Trần Hưng Đạo statue detail from the close photo (circletowers.js): the pedestal now ends in a gold granite block with white lettering "ĐỨC THÁNH / TRẦN HƯNG ĐẠO" on all four faces (red panels stay lower down); the figure was rebuilt as in the photo: wide stance (front leg straight, rear leg bent, tall boots), right arm thrust out over the river with a pointing finger, left hand gripping a sword that slants down behind, layered armour (pauldrons, chest plate, belt, hip plates), flaring coat and cape tail, bearded head, pointed helmet with ear flaps and a finial. Checked day, close view from the road, no console errors. Weak: blocky at very close range (no scale texture or face detail); not checked at night.

- Bạch Đằng station street gate from the two Street View photos (bachdang.js `gate`): the real entrance is a white slatted pergola gate in a tall clipped hedge wall, not an open plaza. Built: two-tone hedge wall (3.4 m) along the street side with a 9 m gap; the pergola (row of slim white posts on one side, thick posts on the other, sloping slatted roof, fascia with "Bến tàu BẠCH ĐẰNG"); a small ticket booth behind; an oval lawn island with a white kerb rail and black bollard lights; steel crowd barriers; grey brick paving with white dashes; four dark green double-globe lamps (glow at night); trees along the street. The Waterbus "W" logo and the Heineken star in the photo are deliberately left out. Note: the Google Maps link given was for "Công viên gầm cầu Ba Son" (under the Ba Son bridge, about (-140, -97)), but the Street View photos show the Bạch Đằng station gate, so the gate was added to the station. Checked day, two street views, no console errors. Weak: not checked at night; the gate only faces the street side.

- Bank corner north of the station filled (bachdang.js `cornerGarden`, x -300..-251, z 452..497): it was a bare lawn. From the Street View photo: yellow-flowering shrub masses and mixed shrubs, palms and young trees, a grey utility pillar with louvred cabinet, black bollard lights along a grey brick path with white dashes cutting across the lawn, two dark green double-globe lamps, a white rail seat. The blue VinFast charging kiosk in the photo is left out (brand). Checked sunset, one aerial view, no console errors. Weak: not checked day/night; the lawn east of the path (near the bank fence) is still fairly open.

- Satellite + Google Street View check of the station and Mê Linh square (circletowers.js, bachdang.js, far.js). Google Maps was opened in the browser pane (pin 10.77525, 106.70726; scale 20 m = 110 px) and measured against the satellite image the user attached: the pin matched my station; the Renaissance hotel label matched its OSM position, so the scale/anchors are reliable. Findings and fixes:
  1. The Mê Linh plaza is a HALF-round plaza of radius about 45 m with its flat edge on the river side, the Trần Hưng Đạo statue standing at the middle of that flat edge at about (-327, 520), concentric arcs of green and pale terraces round a teal stepped pool, radial paths and outer planting beds. Rebuilt exactly that (STATUE moved from (-349, 521) to (-327, 520); the old full disc and square hedge terraces removed; mapped water, buildings and trees cleared inside the half-disc).
  2. North of the station (z 450–498) there is a surface car park beside the road and a big flat-roofed block over the water edge with a green roof, not a lawn: added `northBlock` (car park with bays and about thirty cars, hedge wall, white block with dark band and roof garden). The garden from the Street View photo (yellow shrubs, utility pillar, bollards, brick path, lamps) was squeezed to the road-side strip x -300..-281.
  3. Street View of Tôn Đức Thắng: main entrance is a long flat white canopy beam on slim posts over open ticket counters with blue boards, a red/orange/yellow flower strip on the road verge, palms; added to the gate.
  Not changed: the pontoon is about 10 m further east and shorter than the satellite (80 m, x -244); the south café parasol terrace and the bare lot south of it are only partly matched. Checked day, one aerial view, no console errors after fixing an empty-merge crash.

- Station south corner and pontoon (bachdang.js). Reference: user's Street View of the Katinat café end plus the satellite. Added `katinat()`: a long low café with a stone-clad base, glass walls, a flat timber roof with a pale fascia, five tall palms along the front, outside tables and chairs, black bollards, two dark-green double-globe lamps, and a red-brown planter bowl with a clipped bonsai; no lettering. `terrace()`: eleven round cream parasols moved south. Pontoon lengthened to 80 m and thinned to 4.5 m, moved 2.5 m nearer the quay, with a third boat. Checked day, one aerial and one close view, no console errors. Weak: night, the lawn and curving brick path in front of the café, the roof overhang at the water edge.

- Katinat corner, second pass (bachdang.js `katinat()`): compared the scene with the user's Street View from the compound. The Street View tool in the browser pane works (viewpoint/heading URL) but snapped to a 2018 indoor Waterbus photo here, so the user's photo stayed the reference. Fixes: the lawn is now a raised green patch with a curving grey brick path (bezier, 16 segments, widening toward the café, white dash tiles) running to the café entrance; the planter bowl moved from the scooter lot to the gate end of the café and brightened to terracotta. Checked day (eye-level and aerial) and sunset, no console errors. Weak: the lawn is narrow because the old hall sits only ~10 m from the café; palms hide it from the south; night not checked.

- Street View walk of the station, step by step (Google Maps pane, pano URL with heading): (1) 2019 user photo of the riverside edge at night: paved with white lines, planters on a low wall; (2) Nov 2018 photo at the road gate: the real entrance is a LONG CURVED white steel arcade with a clear slatted roof and slim white posts, a small white guard booth with yellow trim, low concrete planters with hedges, patterned granite paving; (3) Mar 2026 Google car pano: a wide open grey-paved forecourt inside the road gate, hedge strip, palms, a shuttle van. Fixes made: Katinat glass now glows warm at night with a row of fascia lights (checked night); the parasol terrace was floating over water, so it now stands on a paved deck (checked day). NOT yet done: rebuild the entrance pergola as the long curved arcade, widen the forecourt, add concrete planters; my gate pergola is still a short straight one.

- Entrance arcade rebuilt (bachdang.js `gate()`): replaced the straight ticket-counter canopy with a long CURVED arcade (cubic bezier from the road forecourt bending in to the gate; 14 segments, 5.2 m wide) after the Nov 2018 Street View: slim white posts every other segment, thick white edge beams, five slats, a pale clear roof panel, ticket counters with blue boards under it, concrete planters with clipped shrubs on the outer side, a grey granite apron, name sign on the outer beam. Checked day (aerial, close) and sunset, no console errors. Weak: night lighting under the arcade, the guard booth with yellow trim, a wider open forecourt.

- North verge rebuilt from Street View (Apr 2022, road looking east at the gate; bachdang.js `cornerGarden`): a grass verge between road and hedge wall with a mid-grey brick footpath running NORTH-SOUTH (it had been east-west and read as a dark blob), a taller dark-grey granite utility pillar with a lighter cap, three dark-green double-globe lamps, black bollards every 6 m along the path, four flame trees along the kerb, three palms against the hedge. Checked day, eye level and aerial, no console errors. Weak: sunset/night not checked; shrubs are a little sparse; the verge edge near the south end meets bare asphalt.

- Bạch Đằng station audit and tidy (bachdang.js). Read the whole file against the verified satellite/Street View facts and the coordinator's Feb 2026 night Street View of the ticket hall. Removed: the old straight slatted pergola and its sign in the hedge gap (redundant with the curved arcade; the arcade had been running into the hedge instead of the gap, so the gap now sits where the arcade arrives, z 2.6-10.4 local); the crowd-barrier funnel in front of that old gap (moved to line the arcade's road end); two wharf palms that grew up through the hall roof; the fourth wharf planter with flag at z 21 (it stood inside the café) and the south wharf rail (it cut through the café); the thin name letters above the old glass roof; dead code (unused `glass`, `rnd`, `bulbs`, `white` arrays, `rotateY(0)`/`scale(1,1,1)` no-ops, a doubled roof box) and stale comments (pergola, flat canopy beam, rail seat, east-west path, misplaced lot/flagpole comments, old header). Fixed: the ticket hall is now the OPEN-FRONT pavilion from Street View (flat white roof with a 2.2 m deep soffit to the river, round white columns, granite floor, glazed back wall and north return, teal-and-yellow counters set back, queue stanchions with blue tape, kiosks and brochure racks, benches, ~90 paper lanterns in orange/red/pink/yellow that glow in their own colour at night, warm string lights along the beams, and a lit fascia with "Bến tàu BẠCH ĐẰNG"); hall narrowed to 12 m so it clears the wharf planters; the pavilion south of it is now the small green-roofed pavilion (5.5 x 10 m) so it no longer covers the café lawn; the café lawn and curving brick path no longer lie under the hall and pavilion (lawn z 15.5-32.6, path starts at the hall's south end); the bonsai bowl no longer overlaps a wharf planter; the guard booth that stood inside the hall is now the small white booth with yellow trim just inside the gap; the motorbike lot starts at z 33 (it overlapped the café tables, palms and lamps, and its booth stood inside the café); the terrace deck now runs on from the wharf platform at z 26 so the café's river half is no longer over open water, with a white rail on its water edges; the Pier 2 ticket pavilion was pushed after the merge and never drawn (now drawn); a gate palm that stood in a shade tree moved; car-park asphalt trimmed to the block wall. Structure: sections for shared helpers, wharf/hall/pontoon, gate, south corner, north block/verge, other piers/parks/flagpole, assembly; shared `globeLamp`, `tyre`, `warmGlow`, `tintedGlow` helpers; named HALL, DECK, LOT_ROWS, GAP, BOWL constants. Exports unchanged. Cost: station-area meshes 106 to 105, triangles about the same (+0.15% in the station area; lanterns paid for by lighter tyre fenders, which also lightens Piers 2 and 3). Checked: aerial from the river (day, night), top-down, gate from the road (day), hall front from the platform (day, night, sunset), café/terrace corner (day), north block and verge (day), Pier 2 (day); no new console errors. Weak: the hall is 12 x 22 m plus a 10 m pavilion, not one 10 x 38 m block; the lanterns are simple cylinders; the café palms still stand on the lawn path; the north block's river half was checked and stands on land here, so no deck was added.

- Fence and verge by the gate, from the user's Mar 2026 Street View (pillar by the fence, entrance pergola ~15 m away): the road-side "fence" is a loose yellow-flowering hedge on a low brick planter, not a tall dark clipped wall. Rebuilt it along the north block and both gate segments (lower 2.9 m backing hedge, brick planter, instanced yellow shrubs and flower clumps). The verge now runs right up to the gate: brick footpath moved next to the fence (x -285), bollards both sides, four double-globe lamps beside the path, the grey utility pillar moved against the fence ~18 m north of the gate (louvred cabinet on top). Removed the old lawn island and cut the dark forecourt paving to the south of the gap. far.js: a mapped OSM road segment drew asphalt over the verge, now skipped inside x -299..-279, z 450..530 (Tôn Đức Thắng itself checked intact). Checked day at eye level (the photo's angle) and aerial, no console errors. Not checked: sunset/night.

- Gate and fence length, from the user's two Mar 2026 Street Views (pillar by the fence; the portal gate with lawn and barriers): the yellow-flowering fence now runs only from about z 498 (just north of the pillar) to the gate gap; the car-park frontage north of it is a low 1 m clipped hedge. Built the real portal gate in the gap: white frame, a fan of seven tall white slats on the north side, two square posts on the south side, slatted flat roof, "Bến tàu BẠCH ĐẰNG" letters on top facing the road (no logo), a lawn with three crowd barriers in front. Removed the 2018-era curved arcade (it is not in the 2026 photos and hid the gate) and replaced it with a curving grey brick path with white dashes from the road to the gate; moved a shade tree and two lamps off the approach. far.js verge road-skip zone extended to z 546. Checked day at the photo's eye level and aerial, no console errors. Not checked: sunset/night.

- Gate moved north next to the pillar (user's Mar 2026 Street View from the south-west): the gate gap moved 8 m north (local GAP -5.4..2.4, world z 522.6–530.4) and the utility pillar sits ~4.5 m north of it (z 518) instead of 18 m away; the brick path, portal, lamps and guard booth follow GAP. South of the gate the fence is now a tall dense clipped dark hedge (3.4 m + cap) on a low grey stone-clad wall, as in the photo; the yellow-flowering fence stays only between the pillar end and the gate. Verge lamps respaced to z 466/484/502. Checked day at the photo's angle, no console errors. Not checked: sunset/night, aerial.

- Gate moved again on the user's request to sit right beside the north block's car park: GAP local -29.6..-21.8 (world z 498.4–506.2), pillar at z 494 just north of it, a short yellow-flowering fence between the car-park hedge (now ends z 492) and the gate, and the tall clipped hedge on its stone wall running south from the gate to the hall (~38 m). Moved a gate palm, two shade trees and a verge lamp off the new approach. Checked day aerial, no console errors. Not checked: eye level, sunset/night.

- Road frontage re-laid out from two Street View panoramas (user, road side) plus a fresh satellite measurement (Google Maps, map centre anchored on the pin: 3.9 px/m at the 224 m view; verified with the pontoon length ~85 m). Real order north to south along the road: car park, pillar and yellow fence, the white portal gate, a ~20 m tall clipped hedge block, lawn, then a wide OPEN grey-brick forecourt (~15 m deep, x -297..-279) with cars parked nose-in, a row of fan palms, the long flat-roofed ticket block (10 m wide, west face on the old road line) with its name on the roof, then the Katinat café and the green-roofed Saigon River Tour building and palms to the south. Before, a 38 m tall hedge wall hid all of this and a grass verge covered the forecourt. Changes (bachdang.js): hedge south of the gate cut from 38 m to 20 m (local z -21.8..-2), forecourt paving plane extended to z 22, verge lawn ends at z 527, four parked boxy cars, fan palm row (z 4..40), hall moved 4 m west (HALL x -25..-13), two wharf palms inside the new hall footprint removed, shade trees cleared off the forecourt. Checked day at road eye level and aerial, no console errors. Not matched: the real ticket block is ~38 m long (mine 22 m), the blue mural hoarding wall along the south palms is omitted on purpose, cars are simple boxes. Not checked: sunset/night.

- Frontage details added from two more road-side panoramas (left: pillar, gate, hedge, lawn and totem; right: hedge end, four oil palms, big shade tree, forecourt, second totem): two tall blue-and-white flower totems (blue plate, fan of white rods, pink blossoms, plain yellow disc with no logo, green plinth) at the hedge end and the forecourt's south end; four tall oil palms between hedge end and forecourt; the forecourt's own palm row cut to shorter fan-like palms from z 18; tree guards on the two road trees; two tall grey street-light poles with a curved arm over the road; a row of white crowd barriers and three orange cones along the forecourt edge. Checked day at road eye level, no console errors. Still different: the totems are blockier than the real ones (no curved ribbons), the blue mural hoarding and the white gazebo by the pontoon are left out, fan palms are the same model as the tall ones, and the real ticket pavilion sits further south than my hall (not moved yet). Not checked: sunset/night, aerial.

- Ticket pavilion moved 11 m south (HALL z 4..26, was -7..15) so it stands at the south end of the forecourt beside the Katinat café, as in both road-side panoramas; the wharf plaza and its umbrellas now show between the hedge end and the pavilion. Forecourt paving extended to z 28 and the crowd positions beside the hall moved with it. Checked day aerial, no console errors. Not checked: eye level, sunset/night; the real pavilion is still ~38 m long (mine 22 m).

- Gate, pillar and yellow fence moved 6 m further south on the user's request ("move to south more"): GAP local -23.6..-15.8 (world z 504.4–512.2), pillar z 500, car-park hedge and verge shrubs extended to z 498/494, tall hedge south of the gate now ~14 m. Checked one day view near the gate, no console errors. Not checked: sunset/night, road level.

- Ticket pavilion moved a further 6 m south (HALL z 10..32), forecourt paving extended to z 34, crowd positions shifted. It now overlaps part of the café's front lawn (lawn boxes at x -25..-6, z 26..32 and x -15..-6, z 15..26 are still built under it); the lawn and its curving path were not re-laid. Checked day aerial, no console errors. Not checked: eye level, sunset/night.

- Café lawn re-laid for the moved pavilion: the two old lawn boxes under it are gone; one 6.4 x 22 m lawn strip with a pale kerb now runs between the pavilion's east wall and the café (x -12.6..-6.2, z 10.5..32.5), with the curving dashed brick path re-aimed along it (capped 2.6 m wide) and the café's palm row standing on it. Checked day aerials from the north and from the river side, no console errors. Not checked: eye level, sunset/night.

- Corrected the pavilion: the last two moves put it in front of Katinat. Two more road-side Street Views (south end of the forecourt, and the café's lawn from the road) show the white pavilion with the name on its roof at the NORTH side of the open forecourt, and Katinat with its lawn and a row of oil palms facing the road across it. HALL is back at z -7..15; the original café lawn and curving dashed path are restored; forecourt paving, cars and crowd positions back to their earlier places (fourth car pulled onto the paving at z 20.5); the short palm row moved in front of the pavilion (z 6..15); the road-side name "Bến tàu BẠCH ĐẰNG" now stands on the pavilion roof facing the road. Checked day from the road side, no console errors. Still different: Katinat's lawn is one wedge, the real one forks round a path into its front; the real pavilion is ~38 m long; plain blue hoardings left out. Not checked: sunset/night.

- Katinat brought out to the road (user: "you need to move out to front"; Street View shows the café at the road end of the wharf, behind a lawn and a row of oil palms, level with the ticket pavilion across the forecourt): café structure, tables, palm row, bollards, lamps moved 15 m west (X 4..6 -> -19..-9, z 17..32); the planter bowl now stands at its south end; the café lawn and dashed path re-laid west of it (x about -32..-22.5); the small green-roofed shop moved to the forecourt's south edge by the road (x -35.5..-30); forecourt cars cut to two white-ish cars; paving extended to z 28. Checked day aerial and top view, no console errors. Not checked: eye level from the road, night. Doubts: exact setback behind the pavilion (I measured about 6 m from the photos by eye), and the lawn is only ~8 m deep and half hidden behind the small shop.

- Pavilion row and Katinat re-planned from three more Street Views (the forecourt, the pavilion's front, Katinat's neighbour): the ticket pavilion and a small teal café (no lettering, brand left off) now stand in one row along the road, z -7..27, teal road-side wall; Katinat moved south of it (z 28..43, x -19..-9) with its lawn and dashed path re-laid west of it (x about -33..-23, z 28..43) and the planter bowl at its river end; the motorbike lot pushed 11 m south (z 44..58) to make room; fan palms in front of the pavilion row (z 8..24); queue stanchions with a pale-blue belt and three cones along the pavilion front. Checked day aerial, no console errors. Not checked: eye level, night, whether the pushed-back lot now touches the riverside park south of z 58.

- Checked the pushed-back bike lot against the riverside park: it ends before the park's riverwalk (no overlap), but its east end overhung the bank, so the lot is now x -23..-9 and z 44..57 (was x to -5, z to 58). Seen from straight above by day, no console errors.

- Open lawn area between the hedge block and the forecourt, from the user's panorama (hedge, then a wide lawn with a gentle dashed path, black bollards and a white gazebo with the pontoon open behind, then the forecourt with a dark car and fan palms, then the pavilion): everything south of the hedge moved 17-20 m south to open it. Ticket pavilion z 10..26 (16 m, was 22), teal café z 26..34 (8 m), forecourt paving z 10..36, cars/fan palms/barriers/stanchions/cones moved with it, Katinat z 35..48 with its lawn and path, second totem z 37, bike lot z 49..57 (two rows, 8 m deep, was three rows). New open lawn z -2..10 with a curving dashed path, five bollards, a white gazebo canopy on the plaza edge and two benches. Checked day aerial, no console errors. Trade-offs: the lawn is ~12 m long (the panorama suggests ~20), the pavilion and lot got shorter because the riverside park bounds the land at z ~58; the real pavilion is ~38 m long. Not checked: eye level, night.

- Detail pass on the station frontage (user: "find weaknesses of 3D on these area and polish everything"). Weaknesses found in the screenshot: totem was a blue block with red balls; oil palms had thin bamboo-like bare trunks and sparse crowns; teal café was a flat box; Katinat's base was a plain tan box and its chairs were cubes; lawns were flat colour; lanterns read as pink cubes; a shade tree stood in front of the totem. Fixes: plants.js gets oilPalm (stout trunk with frond-base scars, woolly collar, orange fruit bunches, 26-frond crown with outer fronds hanging) and fanPalm (grey trunk, shaggy skirt, round head of broad fan leaves); used for the hedge-end row, the Katinat row, the wharf row and the forecourt row. Totem rebuilt: green plinth, an S-curved blue ribbon built from 16 tilted segments with a white inlay, a fan of 13 white rods with pink bead tips, five five-petal blossoms, a real yellow disc (no logo). Teal café: leaf-pattern wall in diagonal rows, glazed lit shopfront with a step, warm light bar, two black umbrellas with tables and chairs, planters with shrubs. Katinat: irregular tan ashlar cladding on the road face (canvas texture) and proper chairs with backs and legs. Lawns: mottled blade-stroke grass map on both lawns. Lanterns: round beads with a cap. Moved the shade tree and its guard off the totem. Checked day (road level, aerial) and night, no console errors. Still weak: Katinat roof is a flat slab, kerbs along the lawn paths are plain, the pavilion's lanterns and the hall interior were not re-checked close up, the second totem was not viewed close up, grass is one texture scale on all lawns.

- Second detail pass plus online research (user: "search these across online and build details"). Web search results: botanical facts for oil palms (Elaeis guineensis: single unbranched trunk 22-75 cm across, spiral leaf bases kept on the trunk, pinnate fronds 3-7.5 m, 20-50 fronds in the crown; sources: Agroforestree, FAO EcoCrop, Wikipedia, Linnaeus useful-plants, Purdue) -> oilPalm trunk radius cut to 0.31 (62 cm), scars kept, crown raised to 32 fronds in three tiers. Nothing found online describing this pavilion, the teal café or Katinat's Bạch Đằng branch (only other Katinat branches such as Bình Phú, and Wikipedia's general Bạch Đằng Quay entry), so the user's Street View photos remain the only reference for them. Built: Katinat low gable roof of timber shingles with a ridge beam and rafter tails under the eaves, a curved timber entrance arch, granite kerbs on the road and south edges of its lawn, and a plain dark "no parking area" post sign at the lane corner. Checked day aerial, no console errors. Still weak: the pavilion's lanterns/interior and the second totem not viewed close up; the arch is faint from the road; sunset not checked.

- Ticket pavilion pass from the close-up Street View (standing roof letters + orange globe, flagpole, bunting, open front, hanging coloured boxes, brochure racks). Built in hall(): road side opened up (glass kept only at the two ends, dark slanted blade panel at the north end); standing-letter frame with the name as free-standing grey letters (no backing board) and a warm-orange globe at the south end of the roof; flagpole with red flag and yellow star-diamond; red/yellow bunting along the roofline; hanging lanterns changed to tilted coloured boxes (orange, red, pink, yellow, teal, blue) on thin cords; two brochure racks; counters, kiosks and benches re-anchored to Z0 so they sit inside the hall. Globe is a plain ball (no Vietnam-map relief, deliberately no logo). Checked day eye-level at two angles, no console errors. Not checked: sunset/night for these additions. Still weak: roof letters low-contrast against bright sky, the hanging boxes are not printed with artwork, flag is flat.

- Teal café rebuilt from a new close Street View (no logo, name or mascot, as before): the road wall is now one canvas-textured panel of dark-green laser-cut leaf lace with a lighter sweeping diagonal band and a plain header band; a glazed corner shopfront at the north end with black frames, cream inner panel, dark step, warm glow and a blank sandwich board; three black umbrellas with tables and chairs along the wall; a timber planter with a fan of large leaves at the south end. Checked day from a raised angle, no console errors. Not checked: close eye-level (palms block the sight line), sunset, night. Still weak: lace is fine-grained and subtle at distance; the café is 8 m deep so the entrance and wall are tighter than in the photo.

- Teal café matched to the user's close Street View ("make exact details look like this"); brand name, logo and the bear mascot still left off by the standing brand rule. Built: wall texture redrawn (dark lace, lighter leaf frieze along the top, a lighter lace panel running beside the swoosh); a real raised swoosh band (22 tilted segments on a bezier, 12 cm proud, with a lighter lip) running level under the header then sweeping to the ground; a projecting glass shopfront (0.9 m deep) with black frames, door handle, transom, cream panel, lit counter, warm interior back panel and red extinguisher box; a projecting dark-green header box with a light leaf band (no name); white steel column, downpipe and a white beam along the road edge; a black step; round metal tables with slatted grey chairs against the wall; three black square umbrellas; long timber planters with big tropical leaves and a slatted timber screen towards Katinat; the café's south end closed in the same lace. The pavilion's bunting became small red pennants with a yellow star; fairy lights wound round the forecourt fan palm trunks. Checked day (eye level north and south of the café), sunset, night; no console errors. Still differs: the café is 8 m long so the wall is shorter than in the photo; no motorbike parked in front.

- User reversed the earlier brand rule for this frontage (asked for the Starbucks name and logo, and Katinat built in detail from three new Street Views). Starbucks: "STARBUCKS" lettering on the projecting header box; a simplified round logo (green ring with the name round it, white centre with a crowned long-haired figure drawn from curves, not a copy of the artwork) on the lace wall beside the umbrellas, slightly emissive at night. Katinat: khaki fascia beam with painted leaf-and-bean emblems; a slatted timber pergola roof (95 slats, tilted up behind the fascia on three rails and posts); a 3.7 m tall stone end wall with the same ashlar texture (UVs rescaled) and a vertical-plank timber column; a curved timber arch (16 beams) round the counter window with timber counter ledge, glowing teal menu boards and a planter below; standing "KATINAT" letters on the roof with a dark shadow copy behind them and a "TEA HOUSE" plate; an A-frame board with a green drink poster; steel-coloured chairs; fairy lights spiralled round the five palm trunks. Checked day and night, no console errors. Not checked: sunset. Still weak: the pergola barely shows from low angles, the café interior behind the glass is a dark box, no people.

- Life pass on the frontage: seated guests at eight Katinat steel-table chairs (facing the table), two people at the order window, a two-person queue at the teal café door, three diners under the black umbrellas (all via the shared lookFor people models); Katinat interior behind the glass now has 15 warm pendant lamps, tables with chairs, a timber bench along the back wall and two warm light strips. Checked sunset (no console errors). Not re-checked: night, close-up of seated poses (seat height may need a nudge). Still weak: pergola barely visible from low angles; no motorbike by the café.

- Harbour polish after the user's screenshot ("remove the yellow ball on the house and polish details and weaknesses"): removed the orange globe from the pavilion roof letters; Katinat's name now stands in the middle of its road face (as in the new panorama) with a "COFFEE & TEA HOUSE" plate; the tall south hedge got ~170 clipped leaf clumps along the road face and top so it reads as foliage; the pavilion's flat roof got condensers with fans, a hatch, vent stacks and a cable tray. The white boxes with dark tops in the forecourt are parked cars (instanced), not a defect. Checked day aerial, no console errors. Not checked: sunset/night of the roof plant and hedge. Still weak: roof letters are low-contrast, the pergola barely shows from low angles, forecourt paving is a plain dark grid.

- Removed the motorbike car park south of Katinat (user: it looked wrong): lot() replaced by southGarden() — a lawn with kerbs on three sides, a pale stepping path, a low shrub edge and three shade trees. BD_BIKES stays exported but empty; life.js now skips parkedBikes for an empty list (merging an empty list crashed the scene load; caught on first reload and fixed). Checked day aerial after reload, no new console errors (the one logged error was from the earlier page load). Not checked: sunset/night.

- Removed two buildings at the user's request ("what is this apartment, can you remove also this"): (1) the floating restaurant moored north of the station (riverwalk.js: pontoon, cabin, green roof with shrub balls, gangway) and (2) the white block with the dark band and green roof garden (bachdang.js northBlock walls + roof). The north car park, its hedge and asphalt stay. Both are in git history (commit before this one) if either is wanted back. Checked day aerial after reload, no new console errors. Not checked: sunset/night.

- Removed the lawn/path/shrubs/trees patch (southGarden) that replaced the car park: its south and east edges stuck out past the river bank and looked like it floated over the water (user screenshot). The land now ends at Katinat's stone wall. Checked day after a full reload, no console errors.

- Katinat terrace edge rebuilt from the Street View of its river corner: grey setts paving (canvas texture, staggered rows) under the tables instead of grass; two long concrete planters with hydrangea clusters (small pastel blue/pink florets on large leaves) and variegated shrubs, with a gap where the lawn path arrives; bamboo posts with bands under the fascia; a black steel railing (posts, three rails, top rail) along the river edge so the terrace no longer drops open into the water. Checked day from two angles, no console errors. Not checked: sunset/night, and the railing's east end against the Katinat south wall. Not done: the white kiosk beyond (its logo omitted deliberately before; not built).

- Backs of the two shops (river side) no longer blank: Katinat river face now has a lit glazed facade (canvas texture with pendant lights, guest silhouettes and mullions, glows at night), khaki fascia with bamboo posts, timber mullions, double doors, a stone planter with hedge balls and steel tables/chairs; the teal café's east wall is closed in with the lace panel and carries a grey service door with vent and pipes, two condensers, a green wheelie bin and a low planter. "KATINAT" and "Bến tàu BẠCH ĐẰNG" roof lettering was mirrored from behind; each now has a second copy facing the river. Checked day from the river side, no console errors. Not checked: sunset/night of the new glazing; silhouettes are flat paint, not real people.

- Removed the parasols/tables/stools that hung over the water at the south edge of the terrace deck (the fourth row sat at z≈52, past the deck end at 49.5). Terrace now has three rows (9 parasols). Checked day aerial from the river, no floating furniture seen.

- Night check of Katinat's new river face: the glazing glow was blown out (0.65 → 0.2, silhouettes and mullions now read), and the glowing glass core showed as a flat peach slab on the south face, now covered by a closed plank wall with battens and a top trim. Day and night checked from the river/south-east, no console errors. Not checked: sunset.

- Extended the black steel railing east along the river edge of the lawn south of Katinat, so it now runs unbroken from the road-side corner to the terrace deck rail. Checked day from the river, no console errors.

- Teal café back/south walls: they shared the front's lace texture, so the swoosh panel showed as a bright diagonal patch and the fine leaf speckle shimmered. They now use their own calmer leaf lace (bigger leaves, low contrast, anisotropy 8) on a plane moved 2 cm outside the wall to avoid z-fighting. Checked day from the plaza, no console errors. Not checked: sunset/night.

- Removed the clipped green balls (and the empty stone planter slab) in front of Katinat's river face, and the three balls plus planter slab by the teal café's back door: they read as weak 3D from above. Checked day aerial, no console errors. Other ball-shaped shrubs elsewhere (café front planters, hedge clumps on the road hedge) were not touched.

- Two "through/over" errors fixed: (1) the gangway's extra 2 m green carpet piece sat past the yellow fascia and floated over the water; removed (the carpet path now ends at the fascia). (2) Two wharf palms left over from an earlier layout ([-18,27], [-12,26.5]) stood inside the teal café / pavilion roofs, trunks piercing the slab; removed. Added a scan (raycast down from above every tall instanced plant, flag any with a roof/slab hit between 2.4 m and its crown height): the station area is now clean. The whole-map scan flagged ~65 other spots, mostly far districts (tall trees beside low podiums); only one near the drone area was checked (a tree beside a building column, harmless). The others are NOT verified.

- Tree issues (user: "find all the tree issues and fixes"): trees/palms with their trunk under a floor slab, balcony or canopy and the crown poking up through it. I had wrongly waved some of these through earlier; a full scan of all 14,637 tall plant spots (raycast down; slab 2.3 m+ above ground and more than 0.5 m below the crown top) found 56 spots across the map. New src/city/treefix.js holds those spots and main.js calls removeTreesUnderSlabs(scene) after the scene is built, switching off the plants (and any tall plant within 0.5 m) at each. Re-scan after the fix: 0 bad of 14,515. Re-run the scan if buildings or planting move. Not covered: plants standing on raised ground above 1.5 m (terrace/podium planting) and plants that are not instanced.
- Boat routes: the river taxi/sampan route ran down past the Bạch Đằng harbour and the lanes crossed the north lawn, pontoon and docked taxis (user screenshot: a waterbus on the grass). The route now ends at z 420, north of the station, and the five boats use lanes 56/68/80 (taxis) and 76/72 (sampans), each raycast-checked down the whole route for land/piers (the old lanes 34/48/62/72/78 hit land or piers). The River taxi view follows boat 1, so it still works. Not checked by eye over time: boats now vanish at z 420 and reappear at the start of the route (as the old loop did at its end).

- North lawn (where the white block and floating restaurant stood) was a bare slab of grass with a raw bank edge. Now a small riverside park in northBlock(): 3.6 m setts promenade along the bank with a low kerb and a black steel railing (posts, three rails, top rail), four timber benches facing the water, four green globe lamps, a setts path from the car park with red/orange/yellow flower borders, and eight shade trees. Checked day aerial, no new console errors (one stale 404 from my own test import). Not checked: sunset/night, ground-level view.

- North lawn changed from the riverside park to a motorbike park (user: "this should be parking, ok bike, and need fence"): paved lot (x -264..-250, z 449.5..489.5) with four rows of bikes nose to two aisles (BD_BIKES, drawn by life.js with painted bays), yellow aisle centre lines, "BÃI GỬI XE MÁY" sign on posts, a white attendant's booth, a low hedge on the car-park side and shade trees at the ends. Kept the setts promenade, benches and globe lamps along the river. The black steel railing now runs the whole river edge and turns the north corner at the real bank edge (land stops at z 444.8, measured by raycast). Checked day and night from above, no new console errors. Not checked: sunset, ground-level view, bike facing direction up close.

- Road/path error at the north corner of the Bạch Đằng lawn (user screenshot): the riverside walk (grey setts with the yellow tactile strip) came down the bank, turned diagonally and stopped in the grass at the car park corner. It now continues as a 2.4 m setts walk with the same yellow tactile strip along the bank (x -270 to -249.6, z 446.2–448.6), meeting the promenade, with the black railing along its river side. Two shade trees that stood on the new walk were moved. Checked top-down and from the river, day, no console errors. The ornate balustrade of the northern walk still hands over to the black steel one at the corner (style change, not a gap). Not checked: sunset/night; other roads further afield (only this junction was reviewed).

- North car park cars: they were modelled 4.3 m long along z but spaced 2.6 m along z, so neighbours overlapped into long striped slabs (z-fighting side colours), and the painted bays run along x. Cars are now turned along the bays (length along x, rows centred in the bays at x -274 and -268) so each car stands alone. Checked day aerial after reload, no new console errors. Still boxy (body + cab), not modelled cars; not checked at sunset/night.

- Removed the north car park altogether (user: "we don't need car parking"): asphalt, bay lines and all parked cars. The strip (x -278.5..-265, z 450..490) is now lawn with eight shade trees, a shrub border along the road hedge and a red/orange/yellow flower edge beside the bike park. The road-side hedge stays. Checked day aerial after a full reload; the scene renders and the console errors listed were from earlier loads (HMR mid-edit). Not checked: sunset/night.

- Closed the dead-end road at the north corner (user: "there should not be road in here, it should be close and remove"): the riverwalk's last diagonal bank segment ((-266,446)→(-278,441) in riverwalk.js BANK) is now fence-only: the ornate balustrade and plinth stay on the bank, but its path, grass verge, kerb, tactile strip, trees, lamps and benches are gone. The extension walk I had added in bachdang.js was removed, and the black north railing now runs to x -266.6 so it meets the balustrade with no gap. Surveyed four more views (plaza, north lawn, bank from the river, south end) and saw no further errors; the dark wedge on the road is a building shadow. The riverwalk path at x -278 still ends at the black railing south of Katinat (closed end by the fence). Not checked: sunset/night, ground-level views.

- Removed the west part of the black railing south of Katinat (x -286 to -272, z 576.6): it crossed the lawn at the end of the riverside walk. The railing from Katinat's south-west corner to the deck rail along the water stays. Checked day from the south after reload.

- Katinat terrace planters rebuilt as real planting (user: plants look more hi-fi 3D): the old leaf-box and floret-ball hydrangeas are replaced by instanced shrub clumps (dark leafy base) plus four bloom colours of flowerClump (blue, pink, lilac, white) along both planters. Checked day from two angles; the planting reads as leafy clumps now. Not changed: the grey plinth strip under the balustrade (riverwalk.js fence-only segment) still ends abruptly beside the lawn; not checked at sunset/night.

- Katinat terrace edge: the fifth oil palm (z 48.9) stood past the setts edge and hung over the bank, so the row is now four palms, set on the paving (y 0.2). The black railing is restored along the terrace's own south edge (X0-7.2 to X0+0.1); the lawn west of it stays open. Checked day from the south. The grey plinth strip under the balustrade is unchanged.

- Removed the floating fairy-light sparkles (the string-light spirals still ran around a fifth palm that no longer exists, so they hung in the air over the water: loop 5 -> 4 in katinat()). Filled the water slit where the lawn south of Katinat meets the end of the riverwalk (x -281.7..-277, z 576.3..578.1) with turf. Checked day from above: bank continuous, no stray lights. Not checked at night.

- Waterbus hall interior rebuilt in detail (user: more 3D detail, better look inside the hall), all in hall() of bachdang.js: lanterns are now round paper lanterns (ellipsoid body, dark ribs, gold caps, hanging cord, tassel) instead of cubes; benches are slatted timber on steel frames (seat and back slats, legs, arm rails, feet); columns got a plinth, base moulding, capital and steel band; the floor has a cross joint grid, a grey granite walkway down the middle with brass edge lines; ticket counters got a kick plinth, recessed front panels with brass handles, a glass screen with window frames, monitors, number plates and pendant lamps; recessed light panels in the soffit. Checked day and night from inside the hall, no console errors. Not checked: sunset; turnstile-style gates and kiosks were left as they were.

- Hall kiosks rebuilt: the information totems (rounded charcoal body on a plinth, lit blue screen in a bezel, map panel, header cap with warm strip) and the brochure racks (steel frame on feet, four slanted pockets of coloured leaflets, orange header board). Checked sunset and day from inside the hall, no console errors. The queue-side gate posts at x +4.3 are still the old plain boxes.

- The hall flag was a flat red box with a yellow bar (user: "this flag also"). Replaced by a proper national flag: red field with a gold five-point star on a canvas texture, on a rippling cloth mesh (amplitude grows toward the free end, zero at the pole), a rope at the hoist and a gold finial on the pole (katinat-side hall(), bachdang.js). Also rebuilt the queue gates as boarding pedestals (white soft-edged bodies, steel tops, card readers, lit green arrows, glass flaps, small overhead number plates). Checked day, no console errors; sunset/night not checked for these two.

- Hall roof lettering ("Bến tàu BẠCH ĐẰNG", both faces) changed from pale grey (almost invisible on the white roof) to the sign blue #27558f. Checked day from the road side; sunset/night not checked.

- Night check of the Katinat terrace edge, filled bank and planters: no stray fairy lights, bank continuous, railing and planting read correctly. Sunset still not checked for these.

- Katinat south-west corner: closed the last 2.9 x 1.1 m pocket of water (x -277.2..-274.3, z 576.8..577.9) with turf so the terrace rail, filled bank and balustrade meet without a hole. Street check (user: "check and update the street"): surveyed Tôn Đức Thắng from the north and south; it already has a yellow dashed centre line, white edge lines and turn arrows, trees, kerbs and the brick footpath, so nothing was changed there. (I tried adding extra lane markings in far.js, saw they doubled the existing lines, and reverted that.) Checked day.

- Fixed my own turf fill at Katinat's south-west corner (user: "do you see here"): the patch stuck out past the bank as a stepped green block over the water. It is now a single flush slab (x -281.8..-277.6, z 576.4..577.9) that stops at the bank line; the river stays open east of it. Checked day from the south-west, corner reads as continuous bank with no overhang.

- Sunset check of the north lawn, hall forecourt and roof, Katinat corner: warm light reads well, no floating objects, fences and bank continuous, no console errors. All recent changes have now been seen by day, and the main ones also at night and sunset. Still undeployed since 5fc9ab6.

- Trees on the road (user): the lawn strip where the car park stood still had the map's road/asphalt texture as its ground, so the new trees stood on asphalt. Laid a real lawn slab (x -278.5..-265, z 450..490, grass material) and set the trees, shrubs and flower edge on it (y 0.1). Then scanned all tall plants within the map for any standing inside a road's carriageway (map road lines, minus a 0.8 m margin): found 13 more street trees on asphalt (Bạch Đằng verge line, south of the Landmark, near the Majestic, etc.) and added them to treefix.js, which switches them off. Re-scan: 0 left. Checked sunset aerial of the strip: trees on grass.

- Second scan, low plants (shrubs, flowers) against the map's road lines: 83 flagged, mostly along the riverside road between z 300 and 390. Looked at that stretch from above: the drawn road is narrower than the map line there and the shrubs stand on the verge, so these are false positives, not errors. Nothing changed.

- Road/walk joints (user: "check these kinds of error on the roads, analyse and fix"): the riverwalk was built as straight boxes per bank segment, so at every bend the path, verges and kerb left a notch or jogged sideways (visible near z 640 and at the ends before the Bạch Đằng quay). Analysis: each strip was laid along its own segment with no join. Fix in riverwalk.js: at every shared vertex where the direction turns, a flat join quad joins the previous segment's end edge to the next one's start edge, per strip (verges, slab path, kerb, plinth, tactile strip), at each strip's own top height. Checked day at the worst bend: path and verge continuous. Not checked: other bends along the whole walk (same code), sunset/night.

- Katinat river-face terrace polished (user: polish details here): bare turf under the tables replaced by a timber plank deck (canvas plank texture with joints and grain, dark nosing); bistro tables rebuilt (weighted foot, pedestal, rimmed top, bud vase with a flower, small saucer); café chairs rebuilt (padded seat with cushion, four tapered legs, uprights, curved top rail and two slats); festoon string lights hung between the bamboo posts on a wire; the terracotta planter bowl got a lip, banding, a soil disc and stones. Checked day from two angles, no console errors. Not checked: sunset/night.

- Katinat roof (user: "the roof is lagging, polish"): the roof slab's top was coplanar with the khaki fascia tops, so it flickered (z-fighting), and the tilted slat pergola cut a diagonal across it. The slab now sits a few mm above the fascia, with a grey membrane inset with seams, a coping ring round the edge, two vents, a skylight and a drain; pergola slats clear the coping. Hall roof (white) got the same treatment: pale membrane with seams, two drains, a paver walkway to the plant, a water tank on a steel frame and a yellow safety rail round the hatch. Checked day from above for both roofs, no console errors; not checked at sunset/night.

- Teal café roof polished: the flat green slab is now a green roof with a patchwork of eight sedum shades, a white coping ring with cap, stepping stones, two rooflights, a vent, scuppers on the river edge and small shrubs and yellow flowers rooted in the bed. Checked day from above, no console errors.
- Road closed (user: "dont open the road here, close here, remove turning road"): the little service loop (map ways 951 and 952, off the main road at z 468 into the Bạch Đằng lawn) is no longer drawn (far.js), and the riverwalk no longer turns round the lawn's north corner: its last two bank segments, (-247,458)->(-255,451)->(-266,446), are fence-only like the one before them (riverwalk.js), so the walk ends at the bike-park promenade with the stone balustrade closing the bank. Checked day from the south and from above.

- Pier and pontoon (dock() in bachdang.js): the yellow bollards are now horn cleats on base plates with rope coils beside them; low LED bollards every 8 m along the water edge; boarding ladders at both pontoon ends; the gangway got anti-slip treads, side skirts and a landing plate. Checked day.
- Bike-park corner (user: "looks like an error, close the road to parking, make it look good"): the strip between the end of the riverwalk and the bike park was bare map ground (olive texture). It is now a real lawn, a setts promenade with a kerb along the railing, two benches facing the water, a shrub border with yellow flowers and a shade tree, so there is no road into the lot. Checked day, no console errors; not checked at sunset/night.

- Walk end, simplified to the Street View reference (user: "just simple, make like this"): the riverside walk now continues as a plain grey-brick path with white dashes inside the bank railing down to the promenade (bachdang.js, northBlock), with a yellow and red flowering border, a stone utility pillar and a double-globe lamp. Checked day, no console errors; not checked at sunset/night. Gate/arcade forecourt itself not changed yet.

- Closed bank end (user: "remove that grey fence and just fill with black fence"): the three fence-only bank segments in riverwalk.js now get a plain black steel fence (square posts every 2 m, three rails and a top rail, same as the bike park's) instead of the grey scalloped balustrade and its plinth. Checked day, from the lawn.

- Open-road look removed (user confirmed the grey-brick path along the fence read as a road into the parking): the brick path is gone; the lawn now runs to a straight black steel fence along its north edge, continuing the lot's railing (bachdang.js). The three angled bank fence segments in riverwalk.js were merged into one long fence-only segment (the stations skip it), so the grey scalloped balustrade no longer appears there. Checked day from above, no console errors; not checked at sunset/night.

- Gate forecourt approach path (bachdang.js, gate()): the curved dashed path now has pale concrete edging on both sides, brick joints across each segment, caps with a small light on the black bollards, and a flowering border (yellow and red clumps with clipped shrubs behind) along its outer edge. Checked day, no console errors. Arcade, hedge and the flower-arch sculpture unchanged; not checked at sunset/night.

- Corner gap closed (user: "close this, confirm understanding"): the black bank fence now turns north at the lawn's west corner and meets the end of the walk's balustrade, and the bare map ground in that gap is covered with a lawn strip (bachdang.js, northBlock). Checked day from the road side, no console errors.

- Hedge opening closed (user: "close the green fence, confirm"): the clipped road-side hedge along the lawn (x -279.4) started at z 449, leaving a 4 m opening to the black fence at z 445. It now runs from z 444.6 to 498 so the lawn is closed on the road side. Checked day from the road side.

- Road-side footway made straight (user: "one straight alone road"): the pale brick footway had two diagonal branches (map footways 953 and 954) that zigzagged to the bank and into the lawn, with a pointed grass wedge between them. Both are no longer drawn (far.js); only the straight footway along the road (937) remains. Checked day from above.

- Land blocks sticking out past the balustrade (user: "do you see the block out here, find this kind of thing and fix one after one"): the map's river edge left grass-topped land blocks beyond the riverwalk fence (found at z 400-406 and 4 m wide, user's crop). far.js now pulls every river and green-polygon vertex lying 0.3-9 m on the water side of the walk's bank line back to the bank line (skipping the hand-built Bạch Đằng station zone), and riverwalk.js exports BANK for it. Re-scanned the whole bank from z 38 to 1010 with downward rays at 1, 2.5 and 5 m past the fence: no blocks left outside the station zones (those are the station's own quays). Checked day from the water side, no console errors; not checked at sunset/night.

- Road edge beside the walk (user: "fix road issue here also"): the pale brick footway drifted away from the walk's kerb and left a tapering green wedge. The map footway (937) is no longer drawn for z 395-452 (far.js) and riverwalk.js lays one straight brick-coloured strip, 2.6 m wide, right beside the kerb along the last two walk segments. Checked day from above. The strip is a flat colour for now (no brick joints).

- Tan strips removed (user: "I think we should remove that"): the straight brick strip I added beside the kerb also fell on the road lanes along the angled walk segments further south. Removed from riverwalk.js; the drifting map footway stays off for z 395-452, so the walk now meets the road edge with grass only. Checked day from above.

- Road side made tidy (user: "make it tidy"): sampled the real road edge with downward rays (x -284.4 at z 410 to -291.9 at z 449, almost a straight line), then laid one straight brick pavement (2.4 m wide, real brick texture) with a pale kerb each side along it (bachdang.js, northBlock). All loose map footways in x -300..-268, z 388..452 are no longer drawn (far.js), so no stray brick blocks or tiles remain. The road lanes are untouched. Checked day from above, no console errors; not checked at sunset/night.

- Pale road strip removed (user: "just remove pale white road"): the brick pavement and pale kerbs I laid along the road edge are gone again (bachdang.js). The road side is now plain grass up to the asphalt; the loose map footways in that stretch stay off (far.js). Checked day from above.

- White/pale road removed along the whole walk (user: "pls remove white road"): any map footway whose two ends both lie within 15 m of the riverwalk's bank line is no longer drawn (far.js, nearBank), so no pale brick wedge runs along the kerb anywhere on the walk. Crossing footways stay. Checked day at z 340-440 and z 360, no console errors.

- Road errors, one by one. Error 1 (user's red-building junction crop): a thin gap between two road ribbons let the green map ground show as a stray sliver on the road at x -332..-324.5, z 453.75..454.75. far.js now lays a matching asphalt patch over it (found by sampling downward rays for ground-level hits across the junction). Checked day from above, no console errors. Still to do from that crop: the grass lot's uneven edges, the loose brick pieces, the dead-end stub, the square pavement end.

- Road error 2 (red-building lot): the two loose brick footway strips at the grass lot's edge (map ways 897 and 1104) are no longer drawn (far.js). Checked day from the user's angle, no stray strips left. Still to do from that crop: the grass lot's uneven edges and missing kerb, the dead-end road stub at the top left, the square pavement end.

- Road error 3 (red-building lot): added a straight pale kerb (0.32 wide, 0.5 high) along the lot's road edges, east side (-316,424)->(-321,444) and south side (-350,449)->(-321,445), edge positions sampled from the ground (far.js). The lot now has a clean edge. Checked day from the user's angle, no console errors. Still to do: the grey pavement end pokes past the kerb at the corner, the dead-end stub at the top left, the west side of the lot.

- Road error 4 (red-building lot): the grey footway slab along the Ton Duc Thang frontage ran 3 m past the lot's kerb onto the road; its south end now stops at the kerb (tdtrow.js, second slab 117.2 long, centre 262.6). Checked day from above, no console errors. Still to do from that crop: the dead-end road stub at the top left.

- Bike-park gate polish (user: bike and lamppost inside the booth; remove the brick cover I added): the 20.4 x 2 m setts (brick) promenade I added at the bike-park corner is now plain lawn (bachdang.js); the bike row at x -251.2 no longer starts inside the attendant's booth (nothing before z 454 there); the first globe lamp moved from z 452.5 to 456.5 so it no longer stands against the booth. Checked day from above, no console errors. The older grey setts strip along the railing (3.6 x 40 m) is untouched; still to look at: other places where props overlap buildings.

- Grey setts strip beside the bike-park railing removed (user: yes): now lawn (bachdang.js, 3.6 x 40 m). Checked day from above; the two console 500s are from the earlier broken-build reload, none on this load.

- Grey brick kerb removed (user: "I mean the grey brick from here"): the kerb I added round the red-building lot is gone again (far.js); the lot edge is plain grass up to the asphalt. The pavement end still stops at the old trimmed length. Checked day, no console errors.

- Gate hedge wall polished (user: "polish this green wall and make it details"): the tall hedge south of the gate gap (bachdang.js gate()) lost its big faceted icosahedron lumps. It is now a dense clipped hedge with a generated leaf texture (1500 small overlapping leaves in five greens, vein strokes) plus a matching bump map, a cap in the same texture, horizontal clip lines, soft small leaf lumps along the ridge and base, and a stone-clad base wall (ashlar texture) with pilasters every 3.6 m and a cap slab. Checked day from the lawn side; no new console errors. Not checked at sunset/night, nor from the road side. The older plain hedge north of the gate (the 1.0 m box hedge beside the bike park) is untouched.

- 3D leaf walls on the other hedges too (user: "3d wall in this side also"): a shared leafHedge() helper (bachdang.js) now builds the hedge north of the gate gap (the stepped block beside the granite pillar) and the long 1 m hedge along the road beside the bike park as real leaf-textured blocks with bump maps, instead of flat-coloured boxes. Night check of the gate's south hedge: reads well under the lamps, no glare. Checked day from the lawn side; the console errors listed are from a reload before an empty-merge guard went in, the current load is clean. Not checked at sunset/night for the two new walls.

## Check of the project state (2026-12-11, from the first Claude account)

- The project is now a git repo with 325 commits (2026-12-09 to 2026-12-11), most of them from the other account. Latest: "Leaf-textured 3D hedge walls on the north hedges beside the gate and bike park".
- Build is clean (`npx vite build`). The drone view loads in the browser with no console errors and runs at about 32 fps (day light, measured over 5 s).
- Earlier work from this account that is still in the code:
  - Opera Residence pool deck (`residence.js`): curved inner pool edge traced from the Google satellite view (`LAP_EDGE` / `lapEast`), straight infinity edge on the river side, round spa inside the pool, second pool moved beside the bulge, loungers and parasols following the curve, no lane lines (none in the real photos). Reference: TikTok resident videos (daylight view from an apartment) and Google satellite.
  - Day / Sunset / Night lighting, yellow-green leaves, the animals meadow (`wildlife.js`), SKY LED screen moved to its real place.
- Three Opus "hi-fi" builders (buildings, river and boats, ground places) were started on 2026-12-08 but stopped at the usage limit **before writing any code**. Do not resume them: their briefs were written for the old code, and far.js, bank.js, water.js and others have changed a lot since. Start new briefs from this file and `docs/ART_DIRECTION.md` instead.
- Still open from that plan: river water reads like a swimming pool from the drone view (net pattern); boats; plain far buildings outside the hand-built Ton Duc Thang / Mê Linh blocks.

## Project setup for fewer errors (2026-12-11)

- `CLAUDE.md`: the rules every chat and agent reads first (points to ART_DIRECTION.md, this file and the hi-fi skill).
- `.claude/agents/`: `modeler` (Opus, hero assets), `builder` (Sonnet, normal fixes), `checker` (Sonnet, read-only QA). Run one Opus agent at a time.
- `npm run check` (`scripts/check.mjs`): builds, opens views in headless Chrome (installed Chrome, no new packages), switches Day/Sunset/Night, saves `tmp/check/<view>-<light>.png` and `report.json`, fails on console errors or exceptions. Options: `--views=a,b --lights=day --wait=4 --minfps=20`.
- `window.__w` now also has `views`, `view(name)` and `light(name)` (main.js), used by the check. The old `// TEMPDEBUG` tag is gone: the hook is permanent, do not delete it with sed.
- `.claude/settings.json`: after every Edit/Write of app code, `scripts/hook-build.sh` runs `vite build` and sends any error back to Claude.
- `tmp` added to `.gitignore`.
- First full run: 33 screenshots, no console errors. Per frame the scene draws 1,500–7,100 draw calls and 25–49 million triangles (shadow passes included); bird and drone views are the heaviest. That is the main speed problem to look at next.

## Triangle count cut (2026-12-11)

- New `npm run profile -- --view=<name>` (`scripts/profile.mjs`): lists the meshes that cost the most triangles in a view. `window.__w.THREE` added for it.
- Found: every car was about 37,000 triangles and every motorbike about 6,300, at any distance; scanned trees 60,000 + 16,000 + 14,000, scanned shrubs 12,000.
- `kit.js`: `lighterGeometry(geo, keep)` makes a lighter copy in the background with Three's SimplifyModifier (meshoptimizer, already in three, no new package). Flat-shaded parts are welded first, or nothing could collapse. `farCopy(im)` swaps a still InstancedMesh to its light copy beyond 80 m; `updateFarCopies` runs each frame (main.js).
- `life.js` traffic: each road has a near set and a far set of instanced meshes; vehicles within 70 m of the camera use the full model, the rest a copy with 20% of the triangles. Colours and order are unchanged.
- `nature.js` (scanned plants, also used by the garden) and `parking.js` (parked bikes) use `farCopy`.
- Result, triangles drawn per frame (incl. shadows): drone 42.2M → 27.3M, bird 49.1M → 34.7M, bridge 45.9M → 31.6M, street 40.2M → 27.1M, opera 31.2M → 19.0M, meadow 24.9M → 13.1M. Drone view in the app browser: about 32 → 41 fps. Headless fps is noisy (back-to-back runs gave mostly higher fps, two cases slightly lower).
- Checked: full `npm run check` (11 views × 3 lights, no console errors), screenshots of drone, bird, street and meadow; tour bus and motorbike full vs far copy side by side up close (livery, windows, wheels kept).
- Still weak: draw calls are unchanged (1,500–7,100 per frame; bird view worst), now the likely main cost. The far tree copy was only judged from normal views, not side by side.

## River water rebuilt with the harbour-water method (2026-12-11)

- Source: Meng To's open skills (github.com/MengTo/Skills, MIT). Copied `3d-harbour-water`, `3d-sky-rays` and `3d-modular-buildings` into `.claude/skills/` (text and code only, no bundled three.js or preview images; each has a SOURCE.md).
- `water.js` rewritten (same interface: `buildWater`, `update`, `stir`, `WATER_Y`):
  - ripples from a small periodic slope texture at four sizes (34, 15, 5.6 and 2.6 m), each faded out once a pixel covers it, so the far river no longer turns to grain or a net pattern;
  - long streaks along the current kept, so it reads as a river;
  - the reflection is bent by the real distance to what it shows (depth texture on the Reflector): the pylon meets its own reflection, far towers and night lights break into moving facets;
  - water body darker and greener (still the blue-green family the user liked), coloured mostly by what it reflects (Fresnel), with slow silt-green patches;
  - silver sheen on the ripple backs by day, sun glitter with a broad and a sharp lobe; the old random sparkle dots removed;
  - mouse ripples and the coloured night streaks from the far bank kept.
- Checked: drone, river and bridge views in day, sunset and night; meadow by day. No console errors. Drone in the app browser 40 fps (41 before), so no real cost.
- Still weak: the near water by day is still bluer than the real Saigon River (which is olive-brown); kept on purpose. Boats have no wake that follows their turns yet, and quay lamps do not yet make their own glints (the skill supports 8 lamps). Red bridge girders show as broken red bands far out at sunset.

## Light tricks from open-3d-skills (2026-12-11)

- Source: github.com/Moh4696/open-3d-skills (MIT), `threejs-scene` skill notes on light and performance. Nothing installed or copied; only ideas.
- look.js: the sun's shadow box now moves only in whole shadow-map pixels (snapped in light space), so shadow edges should no longer shimmer when the camera moves.
- look.js / paint.js / water.js: new `SKY_SUN`. At sunset the sun is painted low in the sky (about 7°) and its glitter on the river follows it, while the light on buildings stays at about 16°, so facades stay readable.
- main.js: `renderer.compileAsync(scene, camera)` behind the loading screen before the view warm-up, so materials outside the warm-up views do not stutter on first sight.
- Contact shadows: already in `lens.js` (screen-space AO up to 420 m), so GTAO was not added.
- Checked: drone, river, street, bridge in day, sunset, night; no console errors; fps same as before. Not checked: shimmer in motion by eye (only still screenshots).

## Glass House recipe and park lawns (2026-12-11)

- Reference: the Glass House itself (user's screenshots of the dome garden), i.e. `glasshouse.js` + `garden.js`.
- New skill `.claude/skills/glasshouse-recipe/SKILL.md`: what makes the Glass House look high-fidelity (built frame overhead, real leaf/blade shapes, shaped mossy ground, layers, warm light and life, motion, detail only near the camera) and a table of every piece inside it (banyan with aerial roots, arching tree, fallen trunk, mossy boulders, lotus pond with fish, tulip beds, stepping stones, pollen, butterflies, pavilion) with the function that builds it.
- New `src/city/carpet.js`: real grass blade tufts (the Glass House `grassTuft` + `grassMaterial`) on the park lawns, one per 0.55 m cell within 30 m of the camera, sized by tall/mown patches, shrinking to nothing at the edge; rebuilt every 2 m of camera movement; off above 26 m. Wired in main.js.
- bank.js park ground: base green `#4f9e26` (neon) -> `#4c7f24`, deeper speckles, broad moss hollows and small worn-soil patches (own rng(907), so tree placement is unchanged); yellow-green dry patches toned down.
- textures.js lawn tone: deeper moss-to-sun range, broad 38 m shading, worn patches.
- New view `lawn` (eye height in the park) for checking.
- Checked: lawn, drone, meadow in day and sunset; no console errors; drone triangles unchanged (27.4M; blades are off at drone height); lawn view 18.5M.
- Still weak: from the drone view the park is only a little less neon; park trees are simple (not the Glass House banyan method); the blades cover only the park ZONE, not the District 1 verges.

## Riverside pass with the skills (2026-12-11)

- Analysis at eye height (new views `walk`, `quay`, `d1walk` in main.js): worst were the Thủ Thiêm stone bank (flat-shaded twelve-sided grey blocks, no wet line, no growth) and the District 1 Pier 2 plaza (one flat grey slab, box kiosk). The Thủ Thiêm walk itself was fair.
- Stone bank (bank.js `shore`, Glass House method): 2,650 rocks are now three lumpy, smooth-shaded boulder shapes (`shoreRock`, noise-displaced icosahedron, flattened base and one broken face) in the real `mossy_rock` texture (grain3d), pale and dry on top, dark and greenish at the waterline (by height), with grass tufts in the gaps of the top rows. `farCopy` for distance.
- Pier 2 / Pier 3 plaza (bachdang.js `pier3`): paving now uses the shared ground shader (slabs, joints, stains). Pier 2's ticket pavilion rebuilt (modular-buildings method): stone plinth, slim white columns, glazed walls with mullions, ticket window with sill, thin overhanging roof with warm timber soffit and a blue edge band. Land side: five square planters with a shade tree and shrubs, benches between.
- Checked: quay, drone, walk (day, night); d1walk, pier (day, night). No console errors. Drone triangles 27.4M -> 28.5M.
- Still weak: the neon lawn polygons on the District 1 side (far.js green) with hard edges, no grass blades there; the shoreline rocks are a bit uniform and pale; shared tree model (`shadeTree`) not yet rebuilt the Glass House way; Thủ Thiêm walk grass strip still flat.

## District 1 riverside lawns (2026-12-11)

- far.js: map green polygons 0x52a62a (neon) -> 0x4c8226 (Glass House greens); ROAD_WIDTH exported.
- carpet.js: grass blades now also grow on District 1 lawns from the map's green polygons within 60 m of the promenade (BANK), kept off map roads and paths (by width + 0.8 m), buildings, the Mê Linh square, the riverwalk corridor and the Bạch Đằng station areas; at Pier 2 / Pier 3 they grow round the plazas but not on them. Lookups are bucketed (32 m) and cached per cell. main.js passes `map` to buildCarpet.
- New views `d1bank`, `d1north` (they sit at the 3 m camera floor, so they look from the water's edge).
- Checked (day): d1walk (blades soften the plaza edge), pier, drone, bird, d1bank, d1north; no console errors; no blades seen through paving or paths. Not checked: sunset/night, every D1 lawn by eye.
- Still weak: the flagpole plinth and bollards near Pier 3 are plain grey cylinders; the promenade's own grass strips (riverwalk.js) have no blades; the river wall below the D1 fence is one flat grey face.

## District 1 river wall (2026-12-11)

- Reference: Saigon river walls along Tôn Đức Thắng (from earlier Street View checks): pale granite blocks, a concrete coping, dark wet stone below the tide line, algae at the water.
- far.js: the side of the land slab (the river wall) was one flat 0x8f8775 colour. New `riverWall()` shader in world space: 1.3 x 0.62 m block courses with running bond and joints, per-block tone, uneven rain streaks below the coping, a pale coping band, a wavy dark wet band below about -1.3 m, and green-black algae near the water. No new geometry, no extra draws.
- main.js: new view `d1wall` (close on the wall).
- Checked: d1wall, d1bank, river in day, sunset and night; no console errors.
- Note: a 0.36 darkening barely showed after lighting and tone mapping; the wet band needed about 0.2.
- Still weak: the wall is still a flat plane (no real stone depth, drain outlets, ladders or mooring rings); the promenade's own top wall course (riverwalk.js) is a separate mesh and is plain.

## District 1 river wall details (2026-12-11)

- Reference: Saigon quay walls on Tôn Đức Thắng: round drain outlets with run-off stains, steel access ladders, iron mooring rings. Exact spacing is a guess.
- New src/city/quaywall.js (`quayWall(map.river)`, added in far.js), along BANK, skipping the Bạch Đằng stations:
  - drain outlets every 24 m: concrete collar, dark mouth, run-off stain, moss
  - steel ladders every 70 m: two stiles, rungs every 0.3 m, wall brackets, top hooks over the coping, running into the water
  - mooring rings on plates every 16 m
- Each detail is snapped to the real wall face by intersecting the river ring along the wall normal. The map edge sits up to about 0.5 m off BANK, and the first try hid the details inside the wall.
- Two merged meshes (iron, stone).
- main.js: d1wall view now aims at a ladder; fixed mixed-up view comments.
- Checked: d1wall, d1bank, drone in day, sunset and night; no console errors; draws and triangles about the same.
- Still weak: the stains are flat boxes, not soft decals; no rubber fenders or boat ties; the wall is still flat between blocks.

## Unreal Engine ideas, part 1: height fog and soft decals (2026-12-11)

- **Height fog** (look.js): like Unreal's Exponential Height Fog.
  - Three's fog shader chunks are replaced globally.
  - The old linear near/far fog is scaled by the mean air density along each pixel's ray. Density falls by e every 70 m of height, with a 0.4 floor so the drone view keeps its depth.
  - Result: haze sits low over the river and streets, and tower tops stay crisp.
  - Only built-in materials use fog in this project (grep found no custom fog chunks).
- **Soft decals** (quaywall.js): the drain stain boxes are now streaky alpha decals from one canvas texture, in one merged mesh.
  - New rust runs under the mooring rings and the ladder brackets.
  - Polygon offset, no depth write.
- Checked:
  - drone, river, d1bank, street in day, sunset and night
  - d1wall in all three lights
  - no console errors; fps about the same
- Not done:
  - scanned textures (need a download OK)
  - better ambient light (screen-space AO in lens.js already covers part of it)
  - sun-coloured fog in-scatter

## Unreal Engine ideas, part 2: scanned granite on the river wall (2026-12-11)

- **Download** (user approved): Poly Haven `granite_wall` 1k, CC0, 3 files, about 2.4 MB, saved as:
  - public/textures/granite_wall_color.jpg
  - public/textures/granite_wall_normal.jpg
  - public/textures/granite_wall_rough.jpg
- **far.js `riverWall()`:** the scan is laid in world space along the wall (3.2 m tile).
  - Colour: divided by its own mean, part-desaturated (the scan has a green cast).
  - Bumps: the normal map uses a wall tangent frame built from the flipped view normal, so it works with DoubleSide.
  - Shine: the roughness map, with wet stone below the tide line made shinier (roughness 0.32).
  - The painted block joints are dropped, because the scan's own courses doubled them.
- **Checked:** d1wall and d1bank in day, sunset and night (first pass) and day and night (final); no console errors.
- **Still weak:**
  - one tile repeats along long runs (no anti-repeat blend yet)
  - the promenade's own top course (riverwalk.js) is still plain
  - the Thủ Thiêm quay could use the same texture

## Granite on both banks (2026-12-11)

Same Poly Haven `granite_wall` scan, via `grain3d` (world triplanar, colour only):
- **District 1:** the fence plinth along the promenade has its own mesh in riverwalk.js (was part of the plain path mesh). The river wall's pale top band in far.js now has the scan grain too.
- **Thủ Thiêm:** the coping beam on top of the rock bank (bank.js `shore`) is now granite.

**Checked:** d1wall, d1walk, quay, walk in day, sunset and night; no console errors; draws and triangles unchanged.

**Still weak:**
- the coping and plinth have grain only, with no normal-map bumps (instanced or merged boxes have stretched UVs)
- the Thủ Thiêm coping is mostly hidden behind the rocks from the water

## Trees rebuilt the Glass House way (2026-12-11)

- Reference: the Glass House trees (garden.js `limb()`): one smooth curved tube per limb, with bark ridges.
- plants.js:
  - new `tube()`: a Catmull-Rom tube with ridges and a buttress flare. It uses no rng, so tree layouts and crowns stay where they were.
  - new `curvedLimb()`: same path and random draws as `limb()`, built as one tube.
  - new `trunkTube()`: a leaning, gently bent trunk with a flared foot.
  - `shadeTree`: curved flared trunk; roots now arch out of the flare; the 6 heavy limbs are curved tubes. Small branches and twigs are still rods.
  - `parkTree`: the near level gets a curved flared trunk; the far level is unchanged.
  - `plant()`: trunks now get `farCopy` (skipped for kinds with no trunk geometry, which crashed the first try).
- scripts/check.mjs: when the scene fails to load, it now prints the captured exceptions instead of only "did not load".
- Checked: lawn, walk, street, drone (day); lawn, d1walk, drone (sunset, night); no console errors; drone triangles 28.5M -> 27.8M.
- Still weak:
  - young street trees, palms, rainTree and mangrove still use straight rods
  - no aerial roots yet
  - the crowns are the same leaf sprays as before

## The rest of the trees, greener river, full check (2026-12-11)

- plants.js:
  - `youngTree`: curved trunk with a slight flare; its 9 limbs are curved tubes (stakes stay straight poles).
  - `rainTree`: wide buttressed trunk; surface roots snake out; heavy limbs are curved tubes.
  - `mangrove`: stems arch up out of the water; 3 curved stilt roots per stem (no rng, so layouts are unchanged).
- water.js (user: "river water more green blue"):
  - near colour 0.03/0.21/0.21 and 0.08/0.24/0.17 -> 0.02/0.30/0.26 and 0.05/0.33/0.21
  - far colour -> 0.02/0.26/0.30
  - reflection base 0.15 -> 0.10, so the body colour shows more
- Checked, all 28 views; no console errors anywhere:
  - day, sunset and night: drone, bird, street, river, bridge, opera, stage, park, temple, expo, meadow
  - day and night: top, close, detail, garden, highlands, katinat, lar, lawn, walk, quay, d1walk, d1bank, d1north, d1wall, skyled, taxi, galleria
- Watch:
  - `garden` (Glass House interior) is the heaviest view: 47.9M tris, 14-18 fps headless
  - the Glass House pavilion is still Chinese-style (red columns, painted eaves, lantern), against docs/ART_DIRECTION.md; flagged to the user again
- Still weak: palms keep straight trunks (right for palms); no aerial roots on shade trees.

## Glass House pavilion -> Vietnamese bell house (2026-12-11)

- Reference: northern Vietnamese pagoda bell houses (gác chuông, e.g. Bút Tháp): dark ironwood (lim) columns on stone feet, plain timber beams and bẩy brackets, unglazed terracotta tiles, upturned đầu đao corners, lotus-bud (búp sen) finial; Hội An silk lanterns. From general knowledge, not measured photos (a guess in the details).
- pavilion.js:
  - red lacquer -> oiled ironwood (bark grain)
  - painted blue/green/gold beams and brackets -> timber tones; beamArt() removed
  - gilded column bands -> one aged-bronze ring at the foot
  - glazed red/gold roof -> unglazed terracotta; the green hip ridges -> terracotta, and the corners curl up and out (đầu đao)
  - gold spire -> terracotta lotus bud
  - blue ceiling rafters -> timber
  - red Chinese lanterns -> yellow Hội An silk lanterns with wooden caps and golden tassels
  - the stone lamps' curved tōrō-style roofs -> square stone cap with a lotus bud
  - the bronze bell is kept
- Checked: garden in day, sunset and night; no console errors.
- Still weak: the platform's stone rail is a generic balustrade (a Vietnamese pagoda would have lower brick or stone walls); the roof uses round barrel tiles where a real gác chuông often has flat fish-scale (vảy cá) tiles.

## Bell house finished: fish-scale tiles and a brick wall (2026-12-11)

- pavilion.js `roof()`:
  - the round barrel-tile tubes are replaced by flat fish-scale tiles (ngói vảy cá): a canvas texture (staggered rounded tile ends, each row lying over the one below, with cast shadows) used as both colour and bump map
  - the roof sheet's UVs are in metres, so the tiles keep one size as each face narrows
  - a row of rounded tile ends (ngói mũi hài) along each eave gives a scalloped edge
- `platform()`: the generic stone balustrade is replaced by a low old-red-brick wall (stretcher-bond canvas texture, bump) on three sides, open at the steps, with a lime-plaster coping.
- Checked: garden in day, sunset and night; no console errors; triangles about the same (the tile tubes were heavier than the textured sheet).
- Still weak: the brick wall's texture is stretched on the 0.24 m end faces; the tiles are a texture, so the roof silhouette is smooth apart from the eave edge.

## 2026-12-12 — District 1 riverfront: building fronts, tower glass, Thủ Ngữ flagpole plaza
- Picked by survey: the weakest riverside stretch was the District 1 side behind the promenade (d1bank, d1north, d1walk views).
- **Buildings** (`far.js`): map blocks in the District 1 riverside corridor (x -700..-150, z 400..1150) now go through `facades()` too. They were textured boxes; now they have framed windows, balconies, shopfronts with awnings, AC units and roof tanks. 59 more buildings; triangles barely changed (drone ~27.7M).
- **Tower glass** (`marina.js` `glassMaterial`, now also used by `far.js` skyline): curtain wall instead of the window mosaic. 1.3 m mullions, a dark spandrel at each floor, a small tone shift per floor, sky reflection stronger at glancing angles. Night window lights unchanged.
- **Thủ Ngữ flagpole** (`bachdang.js` `flagpole()`): the three flat discs and white sticks are replaced.
  - Paved round plaza with radial joints, a two-step granite plinth with nosings, a bevelled drum with cap and bronze plaque.
  - Mast collar, yard-arm stays, halyard and ball finial.
  - Granite-post ring rail with iron bars (opening to the road), lawn ring with a red/yellow flower border, clipped shrubs, granite benches, uplights.
  - Scanned granite grain, mown-lawn texture.
- Reference: Saigoneer (Jan 2021) only says it was repaired, repainted, lit and set in a new 3,530 m² park. **The base, rail, lawn and benches are guesses.**
- Checked: d1north, d1walk, d1bank, river, bird, street, drone in day, sunset and night. No console errors. Headless fps was noisy (drone 25–44 across runs with the same triangle count).
- Still weak: the mast itself is unchanged (real photos not checked); the generic facade buildings all share one window style; the d1walk paving at sunset looks pink-flat.

## 2026-12-12 — Window styles on the District 1 riverfront
- `facades.js`: three new bay modules beside window, balcony and curtain: **arch** (colonial arched opening with surround, keystone, sill), **shutter** (louvred green shutters and a sill planter), **ribbon** (continuous glass band between slab edges with spandrel and sunshade).
- Each block picks one: arch on the cream, peach and yellow blocks, shutters on low pastel ones, ribbon on some plain offices, balconies on mid-rise flats, curtain wall on tall blue-glass towers.
- Checked: d1north, d1walk, d1bank, drone, street in day, sunset and night; arch and shutter inspected close up in the live scene. The ribbon style was not inspected close up. Styles are invented, not copied from real buildings. Not committed.

## 2026-12-12 — Ribbon windows and plaster walls
- Ribbon windows inspected close up at (-476, 4, 1120): the style reads right, but the sunshade was too deep and heavy. Slimmed it to 0.38 m and 0.05 m thick (`facades.js`).
- Surveyed quay, walk, d1wall, stage, park and bridge in day: all fine apart from the points below.
- The detailed-facade walls used large `mossy_rock` grain (scale 7), which made blue walls look like marbled paint. Now a fine plaster grain (scale 1.6, strength 0.12). Checked quay, d1north and d1bank in day and night: no errors.
- Still weak: distant blocks drawn with the painted-window texture in `far.js buildings()` (e.g. the blue cube behind the Thủ Thiêm bank in the quay view) are still plain boxes with no roof or base detail. The ribbon style was checked in day only. Not committed.

## 2026-12-12 — Distant blocks get a base, cornice and parapet
- `far.js buildings()`: distant generic blocks (the ones outside the detailed-facade zone) now carry, merged into one mesh: a darker stone base (3.4 m), a thin string course above it, a cornice band under the roof and a parapet lip. Each ring is grown 0.18–0.3 m outward from its centroid (rough on concave footprints).
- Checked: quay, drone, bird in day; street, drone, river in day, sunset and night. No console errors, triangles about +0.1M.
- Not done: the painted-window texture on those distant blocks is unchanged (one window style per block). The effect is subtle in these views because few generic blocks are in frame; bird and top views show more. Not committed.

## 2026-12-12 — Detail polish pass (threejs-hifi-polish): glass calm-down and tower podiums
- Reference: none new; this pass fixes flaws seen in the d1bank screenshot (the view used as the benchmark). Podium look (glazed ground floor, canopy, upper glazed band) is a generic guess, not copied from Renaissance Riverside, Mê Linh Point or Times Square.
- `facades.js`: curtain-wall tone variation cut from ±18% to ±5% (per bay) plus a gentle per-floor wave. The tall blue blocks no longer look like a patchwork of squares.
- `circletowers.js tower()`: podiums were flat cream slabs. Now each face has a glazed ground-floor shopfront under a projecting canopy, a string course, an upper glazed band between pilasters, and corner piers. The glass uses the curtain-wall shader, so it shows mullions and lights up at night. Applies to Renaissance, Mê Linh Point and Times Square.
- Checked: d1bank, street, drone in day and night; d1bank, d1north, drone in day and night after the glass change. No console errors; triangles +~0.1M. Sunset not re-checked for the podiums.
- Scores (my own, d1bank day): construction 7, materials 7, colour 7, lighting 7, beauty 7. Still weak: the lawn beyond the fence is a flat green with no texture or furniture; the road beyond has no markings or kerb detail; the far-right glass towers are still smooth boxes. Not committed (this entry, the distant-block trims and the glass/podium work are all uncommitted).

## 2026-12-12 — Horizon fade (the user's aerial view of the river bend)
- Problem (user screenshot, camera ~[260,330,-320] looking at [-150,0,560]): the cropped ground ends in a hard straight edge against a pale sky band.
- `far.js keepInside()`: the ground, river wall and meadow materials now mix to the fog/haze colour over the last 450 m before the crop edge, so the land melts into the sky in day, sunset and night.
- Checked: drone, bird, top in day, sunset and night, plus the user's own angle in day. No console errors; triangles unchanged.
- Still weak from this angle: the river visibly ends in a rounded point in the distance (the map data stops there; the water mesh ends too); the Thủ Thiêm land on the left is flat meadow with sparse blocks; the far glass towers are still smooth boxes. Not committed (with the earlier uncommitted glass, podium and distant-block work).

## 2026-12-12 — The river runs on to the horizon
- Problem: the map's river outline stops square at z = 1400 (the data boundary), so from the aerial view the river ended in a lake-like tip with solid land beyond.
- `far.js`: before the land is cut, the south end of `map.river[0]` is spliced to continue as a 340 m wide channel bending east to z ≈ 1960 (points [215,1560], [300,1760], [410,1960], [70,1960], [-40,1760], [-120,1560]). The ground fade from the previous entry hides the far end in haze. **The channel is invented**; the real Saigon River bends toward the south-east here, but its exact line is not from the map data.
- Checked: drone, bird, river, top, quay, d1wall in day, sunset and night, plus the user's angle in day. No console errors; triangles about the same.
- Still weak: the extended river has no embankment walls or boats; the flat Thủ Thiêm meadow on the left is sparse; the far glass towers are smooth boxes. Not committed (with the earlier glass, podium, distant-block and horizon work).

## 2026-12-12 — River-bank tree fringe (far field kept bare)
- First tried tree clumps and boulevard trees across the Thủ Thiêm field. The user said no: trees far from the river make the scene heavy, only the two river sides should have them. Removed both.
- `far.js trees()`: only a green fringe (5-16 m off the water) along both river banks beyond the centre (z > 200), including the extended channel. Invented from the satellite look, not surveyed.
- Checked: drone, bird, top, river in day, sunset and night. No console errors; drone triangles 27.6–28.0M, the same as before this change.
- Not done: the Thủ Thiêm field is still flat meadow with simple towers (kept on purpose for performance). Not committed.

## 2026-12-12 — Focus set: Thủ Thiêm "Galleria–SKY LED riverfront", river-facing sides only
- The user set the work area: the Thủ Thiêm (east) bank from Galleria (north) to SKY LED (south), fixing only each building's side that faces the river, never the back. When it is done they will name the next side. Saved in memory.
- Survey (day): the hand-built fronts (Opera Residence, Galleria, City Planning Exhibition Center, SKY LED screen) already look solid. The weakest are the generic filler towers in the second row behind them, with flat cream bases.
- `far.js tower()`: the filler towers' bases now have a glazed ground-floor shopfront on each face, a canopy, a string course and corner piers (same recipe as the District 1 tower podiums). Applies to every skyline tower, not only the river-facing side; the towers are rotated at random, so their river face cannot be picked out.
- Checked: skyled, drone, opera, river in day and night. No console errors; triangles about +0.05M. The change is barely visible in these views (the bases are far or behind SKY LED); closer views of those towers were not made.
- Not committed (with the river-bank tree change before it).

## 2026-12-12 — Galleria river front (Galleria–SKY LED riverfront, first building)
- Reference: the model's own header notes (rust-bronze framed glass under deep pale slab edges; name wall among trees) and the project's earlier photos. The shop row, fins, entrances and apron furniture are judged by eye, not measured.
- `galleria.js riverFront(RINGS)`, new; only faces whose outward normal points west (nx < -0.3) and that do not face the courtyard get it:
  - the ground row: smoked-glass shop panes (70% lit warm at night) between bronze fins every ~3.6 m, under a dark bronze fascia with a bronze lip
  - pale stone piers every ~14 m up the three glass floors of the base
  - an entrance about every 36 m: a deep stone canopy blade on two slim bronze posts, a stone surround on the door, a warm light strip under the canopy
  - teak-and-steel benches and bollard lights on the apron between the kerb trees
- No lettering added (the name wall already carries it).
- Checked: galleria, opera, drone in day, sunset and night; galleria close up at eye height in day. No console errors; galleria 14.9M → 15.1M triangles, drone unchanged (27.6–27.9M).
- My scores (galleria day): construction 7, materials 7, colour 7, lighting 7 (night warm shop row works), beauty 7.
- Still weak: the tower floors above the base are unchanged; the ground-floor texture on the courtyard and back faces is still the old beige (left alone on purpose); the apron paving is thin. Not committed (also uncommitted: the filler-tower bases and the river-bank tree change).

## 2026-12-12 — Opera Residence river front (Galleria–SKY LED riverfront, second building)
- Reference: the model's own header notes and the earlier photos; all additions are by eye, not measured.
- `residence.js riverFront()`, new; only west-facing sides (nx < -0.3, longer than 12 m): two smoked-glass shop windows per colonnade bay (2 in 3 warm-lit at night) between bronze mullions, a transom rail and dark plinth; warm light strips under the three loggia floors; stone planters with a green top between the columns; teak benches and bollard lights on the pavement.
- Checked: opera and drone in day, sunset, night; opera close-up at eye height in day. No console errors; opera 20.50M → 20.51M tris, drone unchanged.
- Scores (opera): construction 7, materials 7, colour 7, lighting 8 (night shop row and loggia strips work), beauty 7.
- Still weak: in day the ground row is dark and subtle; the dark pool fascia over the loggias is heavy; road and back sides untouched on purpose. Not committed (also uncommitted: Galleria front, filler-tower bases, river-bank trees).

## 2026-12-12 — Exhibition Center river end (Galleria–SKY LED riverfront, third building)
- Reference: the file's own notes (two leaning silver wings, tall triangular cleft, recessed glass ground floor). The panel joints, cleft mullions and the plaza are by eye, not measured.
- `exhibition.js`: only the west end (the one that faces the river) changed.
  - `face()` has a new `joints` option: 27 fine vertical panel joints, stopping where the cleft opens, so the face reads as long metal panels.
  - Cleft: 13 dark vertical mullions in the back glass.
  - Forecourt: a wider pale plaza with a darker band, four low stone planters with shrubs, six bollard lights (warm at night).
  - The other faces, the screen front and the roof are untouched.
- Checked: expo and drone in day, sunset, night. No console errors; expo 13.75M tris (before the change not recorded in this log; drone unchanged at 27.7M).
- Scores (expo day/night): construction 7, materials 7, colour 7, lighting 7, beauty 7.
- Still weak: the ground floor glass is still a thin dark band; the clean white arrises are bright; panel texture is still the old canvas. Not committed (with the Galleria, Opera, tower bases and bank trees).

## 2026-12-12 — Filler towers rebuilt a step further (Galleria–SKY LED riverfront, second row)
- Reference: the generic towers in `far.js tower()` are not real buildings, so there is no reference to match; this is shape variety only.
- `far.js tower()`: kinds 0, 1 and 3 get a sky-lobby band every ~26 m; kinds 0 and 1 get four slim corner fins; every tower gets a parapet, a dark crown cap and a slightly higher top for the plant rooms. `glass` tints gain three richer colours (deeper blue, soft teal, champagne) for a brighter palette.
- Checked: skyled, drone, opera in day and night. No console errors; skyled 12.70M tris, drone 27.77M (about +0.1M).
- Scores (skyled day): construction 6, materials 6, colour 7, lighting 6, beauty 7.
- Still weak: the shafts are still smooth curtain-wall boxes with plain tops (no setbacks varied per tower, no signs or lit crowns at night); far towers of the other three clusters also changed, not only this stretch. Not committed (with the five earlier pieces).

## 2026-12-12 — Galleria–SKY LED riverfront: whole-strip audit (trees, lawns, roads)
- Method: eye-level and aerial passes along the strip in day (bridge ramp, Galleria lawn, Riverstage plaza, kite lawn, lotus pond, SKY LED), then fixes for what looked wrong.
- Found and fixed:
  - The kite lawn (`centralpark.js`) was one flat neon green with a bare brown strip beside it and no trees. `strip()` now takes an optional map (with uv); the lawn is mown in broad stripes with soft patches, runs z 500–562 and out to x 125, and has six groves of 3–4 trees on its far edge, leaving the middle clear for the kites.
  - The big lawn in front of the Galleria had single trees scattered like dots. `far.js trees()`: on the Thủ Thiêm bank (x > 150, z 40–620) each scattered tree now brings two neighbours within 6 m, so they read as groves.
- Checked OK, left alone: the riverside road and its kerbs, the Riverstage plaza, the pier and café fronts, the street trees in front of the Galleria and Opera, the lotus pond.
- Checked: park, drone, skyled, galleria in day and night, no console errors. Triangles: drone 27.77M → 27.86M, skyled 12.70M → 12.89M.
- Still weak: a bare brown patch of ground remains between the temple court and the kite lawn (OSM ground, not touched); the far meadow behind SKY LED is still flat and sparse; the road in front of the Galleria has no lane markings. Not committed.

## 2026-12-12 — Brown patch and lane markings (Galleria–SKY LED riverfront)
- `centralpark.js`: a second mown lawn strip (z 484–501, out to x 100) covers the bare brown corner beside the temple wall; checked top-down, the lawn is now continuous.
- `far.js`: the plain OSM side streets east of x 150 (kind width ≥ 7 m, z -20 to 640, not the ways `streets.js` already marks) now carry white lane markings: a dashed centre line (3 m dash, 6 m pitch) and solid edge lines, merged into one mesh. Left out within about 12 m of any junction (vertices shared by two roads) and on segments under 12 m. The road in front of the Galleria has them now.
- Checked: galleria, park, drone in day and night; the lawn corner top-down in day. No console errors; drone 27.86M tris (unchanged by this step).
- Still weak: markings are plain dashes, with no crossings or stop lines; the far meadow behind SKY LED is still flat and sparse. Not committed (with the kite lawn and Galleria grove changes before it).

## 2026-12-12 — Meadow behind SKY LED: planned lots
- Reference: none exact; the real Thủ Thiêm ground there is empty planned lots, so the layout is by eye. No trees added (the user wants none far from the river).
- `far.js lots()`, new, called after `skyline()`: up to 26 flat rectangles (36–96 m by 28–64 m) in x 160–430, z 545–790 in four tones (mown lawn, dry grass, darker field, bare earth), each with a thin pale kerb (0.6 m, merged into one mesh). They are kept off roads, buildings, the river, SKY LED and the hand-built places, and do not overlap. Own rng (9091), so no other random layout moved.
- Checked: skyled and drone in day, sunset and night; the aerial angle over the meadow in day. No console errors; triangles unchanged within noise (drone 27.87M).
- Still weak: the lots are flat rectangles with no texture of their own (no mow stripes, no weeds at the edges); the dark roads there still end in the grass; tower bases stand in plain meadow. Not committed.

## 2026-12-12 — Lots redone to the Glass House recipe (flat neon squares were an error)
- Problem (user screenshot): the new lots behind SKY LED were hard-edged flat squares in one bright colour, and the kite-lawn extension was neon; the recipe says ground is never one flat colour, no neon, no bare kerbs.
- `textures.js lotGround(material, kind)`, new: world-space ground shader for four kinds, using the same noise as the meadow: lawn (mow stripes, deep moss to sunny green, straw patches), dry grass (olive and straw with green patches), crop field (1.7 m rows), bare earth (cracked, with weed patches); blades near the camera.
- `far.js lots()`: uses `lotGround`; plus planting round the lots in drifts (no trees): grass tufts (wind shader), a few shrubs and one-colour flower clumps (yellow, pink, white) along about two-thirds of the sides, three instanced batches.
- `centralpark.js`: the two kite-lawn strips toned from 0x78b83f to 0x5f9a35 (garden range).
- Checked: skyled, drone, park in day, sunset, night; the user's angle in day at eye-high height. No console errors; drone 27.95M tris day (was 27.87M).
- Scores (meadow, day): ground 7, planting 6, colour 7, beauty 6.
- Still weak: the planting along the lots is sparse next to the Glass House; the filler towers stand on bare meadow with no landscaping; roads there still end in the grass; no light shafts or pollen over this ground. Not committed.

## 2026-12-12 — Lotus ponds off the service road
- Problem (user screenshot): the two lotus ponds beside the temple ran over the OSM service road (way 5, z about 555–559) at their south end, so the pond bank cut across the asphalt.
- `temple.js lotus()`: ponds shortened from 40 m to 34 m (water now z 516–550, centre 533), banks and end banks moved to match (north bank 515.4, south bank 550.6), lily pads and lanterns kept inside the new extent, glow spots moved to z 533. The road stays where the map has it, about 5 m clear of the south bank.
- Checked: temple, park, drone in day and night; an aerial view of the ponds and the road in day. No console errors; drone 27.86M tris (unchanged).
- Not checked: other places where a map road could clip a hand-built plot; I only fixed this one. Not committed (with the lot ground redo).

## 2026-12-12 — Road clash scan, Thủ Thiêm bank
- Method: in the running scene, a ray dropped from 120 m onto 1,115 points spaced 5 m along every map road (x 60–560, z 30–780, widths 4.5 m and up); the topmost surface at each point was read.
- Result: nothing else covers a road at ground level. Only 4 points were hit by something between 0.5 and 6 m, all at 4–5 m (tree canopies overhanging, not trunks); 3 of them were fine, 1 pair was my kite-lawn grove at (92, 558), standing on service road 5. That grove moved to (96, 546).
- The points that read lower than the road (roads 578 and 1733 near the bank) are the detailed bank road, which other modules draw lower; checked from above, the road is there.
- Not covered: road edges (only centre points), footways and paths, and clashes between two hand-built places. Checked park and drone in day, no console errors. Not committed.

## 2026-12-12 — Glass House recipe pass on the Thủ Thiêm strip (all five improvements)
- Reference: the Glass House recipe (hero tree, path, air and life, no bare floor). Tree shapes, spots and the air effects are by eye, not measured. Correction to my earlier analysis: the kite lawn and sunflower field already had butterflies (decor.js haunts); only the Galleria and Opera lawns lacked them.
- 1 Hero trees: `herotrees.js`, new. Ridged leaning trunk, six surface roots, four or five wide arms, crowns of single folded leaves with the Glass House bark and leaf shader (own rng, so the garden's trees did not change). Two kinds: rain tree and flame tree (red flowers). Five trees: Galleria lawn (342,152) and (354,112), kite lawn (110,518), riverside park (30,575) and (28,545). `garden.js` now exports `noise`, `leafShape`, `foliage`, `bark`.
- 2 Air and life: `airlife.js`, new. Drifting pollen (wind shader, about 1,700 points over five lawns; fades by distance, tinted greener at night). Butterflies: haunts added over the Galleria lawn and Opera park in `decor.js`.
- 3 Sun shafts: nine crossed-plane shafts along the sun direction through the hero trees and along the Galleria and Opera fronts; they follow `SUN_DIR` and fade out at night.
- 4 Stepping stones: `far.js steppingPaths()`, three winding paths (Galleria lawn, kite lawn, riverside park): separate stones with a sand bed and fallen petals; stones dropped where they would hit a road, a hand-built place or the river.
- 5 Tower bases and road ends: filler towers on the bank get a ring of shrubs, grass tufts and flower clumps; every dead-end map road on the bank ends in a turning bulb with two bollards and shrubs.
- Checked: galleria, opera, park, drone, skyled in day, sunset and night; Galleria lawn at eye height in day. No console errors. Cost: drone 27.87M → about 28.4M tris (+0.5M, mostly the hero trees), skyled 12.9M → 13.4M.
- Scores (Galleria lawn, day): hero tree 6, path 6, air and life 6, ground 6, beauty 7.
- Still weak: hero crowns are thin next to the banyan (no hanging roots, no moss); shafts are faint in day and hard to see from above; I did not check the sunset look of the stepping stones close up; the hero trees have no far copy yet. Not committed.

## 2026-12-12 — Hero crowns filled, with a lighter far copy
- `herotrees.js`: each arm now carries four leaf clouds (tip 800, middle 380, an underskirt 220, plus two side twigs with their own 200-leaf crowns), a filler cloud on the trunk top (420) and a bigger top crown (640); the rain tree gets two thin hanging roots per arm (as on the Glass House banyan). About 10,000 leaves per tree, up from about 7,000.
- Far copy: leaves are one InstancedMesh per tree, shuffled; beyond 130 m a tree draws 40% of its leaves, each larger (`leafShape` 0.6 vs 0.42), swapped from `g.userData.update` in `far.js` each frame, like `farCopy`.
- Checked: galleria, park, drone, skyled in day, sunset, night; the Galleria lawn rain tree at eye height in day. No console errors. Drone 28.4M → 27.9M tris (fuller crowns, but the far copy more than pays for them), draws +about 20.
- Still weak: the flame trees and the kite lawn / riverside park hero trees not looked at closely this pass; no moss or vines on the rain tree trunk; the swap pops slightly at exactly 130 m. Not committed.

## 2026-12-12 — New skill: scene-tidy
- `.claude/skills/scene-tidy/SKILL.md` and `references/scans.md`: a method to find and fix unrealistic creation errors (trees merging with each other, fences, walls or roads; ponds or plots over roads; floating or duplicate objects; uneven rhythm; dead-end roads) and to keep the place tidy. Scope first, scan with numbers, look at each hit, fix the rule at the source, re-scan, log.
- Two scans were run on the real scene before writing them down: the road cover scan (1,115 road points) and the tree spacing scan (203 close pairs in one planting in the far south, not yet looked at). A third scan for trunks on obstacles errored in the browser pane ("Internal error"), so it is NOT in the skill; that check is described as a by-eye step.
- Not yet used on the user's screenshot (a street-tree row whose trunks fuse into each other and the fence). Not committed.

## 2026-12-12 — scene-tidy first use: the tree belt along the bridge end (Thủ Thiêm ramp)
- Error (user screenshot, from above the deck): the two tree rows beside the Cầu Ba Son ramp were so dense that crowns fused into one green wall, hung over the deck edge and railing, and a palm stood through the deck side.
- Source: `bank.js bridgeBelt()` (trees every 2.6 m in four rows with only random thinning, front row 17.2 m from the deck centre line "hugging the edge of the deck").
- Rule changed: front row now 19.4 m from the centre line (crown radius about 5 m, deck edge about 14.5 m); rows 5.2 m apart; a trunk is rejected if closer than 3 m per unit of combined scale to one already kept (about 8 m between big trees); crown scales 1.1–1.3 (front) and 0.9–1.2; shrubs also kept 1.4 m from any trunk. Lot side keeps its air gaps.
- Checked: eye-high-above views of both sides of the ramp (clean, separate trees, lawn visible); `npm run check` drone and bridge in day, sunset, night, no console errors. Drone 27.9M → 27.2–27.7M tris (fewer trees).
- Not checked: the instanced-tree overlap scan only found 4 crowns over the deck before the fix, because the belt trees are merged plants (the scan misses them): the scan skill should add a crown-versus-deck test using rendered bounds. The palm through the deck side was not hunted down separately. Not committed.

## 2026-12-12 — Thủ Thiêm strip: closing audit (scene-tidy + Glass House recipe)
- Scans: road cover scan, 748 road points on x 150–520, z 20–700: 4 hits, all canopies or a grass tuft (fine). Tree spacing scan: 0 duplicates, 7 close pairs, all minor (near Riverstage at (163–182, 406–451) and one at (407, 573)).
- Looked at (day): galleria, opera, expo, skyled, temple, park views and an eye-height Opera front. No errors found; no console errors.
- Left (not fixed): (1) the bare tan lot beside the SKY LED park has flat ground and trees in an even dot grid; (2) the Exhibition Center's side lawns are plain mown grass with few trees; (3) the 7 close tree pairs; (4) flame trees, kite-lawn and riverside hero trees not inspected close up; (5) pollen and sun shafts are faint from above; (6) Riverstage, pier and cafés were judged good earlier and not re-checked this pass.

## 2026-12-12 — Left-overs 1 and 2 of the closing audit: SKY LED riverside ground, Exhibition side lawns
- far.js `lawnZone()` (was a one-off): flat 5 m cells of mown `lotGround('lawn')` cut to the bank, roads (6 m), buildings and hand-built places, plus irregular groves of 3–4 trees (no two closer than 3.4 per unit of scale), grass tufts, shrubs and one-colour flower clumps round each grove. Used twice: the bare tan riverside ground south of the SKY LED park (x -40..70, z 648..905, up to 22 groves) and the Exhibition Center's side lawns (x 170..345, z 385..535, ground only, footprint ±25% excluded).
- exhibition.js: groves of 2–4 trees 16–38 m off each wall (four on the west side, seven on the others; the forecourt in front of the west cleft kept open), with shrubs, tufts and flower clumps; trees by shadeTree seed 75.
- Checked: expo, skyled, drone in day, sunset, night: no console errors; drone 27.9M → 27.4–27.7M tris (the lawns replace the old dot trees' cost). Road scan on both zones: 7 hits at 3.8–4.8 m, all crowns over road, none lower.
- Still weak: a patch of tan map ground still shows between the SKY LED park and the new lawn (cells near the bank and the road are skipped); the lawn cells show faint patch edges from above; no stepping path on either lawn. Not committed.

## 2026-12-12 — Lag report at the Exhibition lawns: two cheap fixes
- User: "this place is lagging" (aerial view over the Exhibition Center's lawns and the striped lot beside it).
- Suspects (new this session): the lawn-zone cells (a second full ground shader drawn over the meadow slab, so every pixel there paid for two noise-heavy shaders), and the hero-tree leaves casting shadows (five trees at about 10,000 leaves × 66 triangles is about 3.3M shadow triangles).
- Changes: `textures.js lotGround` has a new cheap kind `'lite'` (3 noise reads, no blades) now used by `far.js lawnZone()`; `herotrees.js` leaf meshes cast shadows only when the camera is within 70 m.
- Checked: `npm run check` expo, galleria, drone in day and night: no console errors; expo/day 40 → 51 fps in headless Chrome (noisy), drone about the same (28 fps). In-browser A/B timing was too noisy to trust. Profile: no single mesh of mine is the top cost in the drone view.
- Not measured: the real lag on the user's screen. If it still stutters, next suspects are the stripe-lot shader (`lots()`, 26 big plots) and the shadow map (13M shadow-caster triangles in the drone view, mostly older modules).

## 2026-12-12 — Aerobics class moves more; Exhibition cleft lag looked at
- User screenshot of the class (all arms up at once) and "make these people don't just ..." (message cut off); answered "Move, not freeze". The class already cycled 24 arm frames in unison, so in a still it looked frozen.
- `life.js aerobics()`: each person now steps side to side (step-touch, 13.6 s cycle, 0.4 m; leader 0.7 m), bounces twice per cycle (6 cm; leader 9 cm), twists the shoulders a little, and is up to 0.5 rad out of step with the neighbour so the rows ripple. Two screenshots 1.7 s apart show different frames and positions. Checked aerobics in day and sunset: no console errors.
- Exhibition cleft close-up lag ("this also lagging"): the building itself is only about 22,000 triangles (31 meshes; one 9,400-triangle roof mesh is the largest), so it is not the cause. The shadow map already refreshes every other frame at 4096. Probable cause is scene-wide (about 13M shadow-caster triangles in the drone view, mostly older modules) plus the large glass and reflection fill. Not fixed; no cheap single culprit found.

## 2026-12-12 — Aerobics class stands (no jumping) + plaza tidy (scene-tidy, Glass House)
- User: the characters should not jump, just stand and move their hands, then analyse the side with the skills. `life.js aerobics()`: removed the bounce, the side step and the shoulder twist; people stand on their spot, the 24 arm frames play, and each person is up to 0.5 rad out of step with the neighbour (ripple).
- Scans of the plaza (x 110–215, z 140–240): 38 tall trees, no real duplicates or fused crowns (the three hits were the trunk and crown meshes of one tree). The plaza itself was a wide bare brick floor with no tree or seat near the class.
- Added `life.js classPlanters()`: four stone-kerbed planters with a shade tree each, 13–14 m round the class, soil, three shrubs each, and two teak benches; no crown over the rows.
- Checked: aerobics and drone in day, sunset and night, no console errors; eye/aerial view of the plaza. Not checked: the plaza stalls, umbrellas and courts beside it (left as they are).

## 2026-12-12 — Aerobics: no more jumping (frames limited to the arm moves)
- User: still jumping. Cause: frames 0–11 of the class model (`aero1/2/3.glb`) are jumping jacks (arms over the head and the feet flung from 0.35 m to 0.61 m apart); the body never leaves the ground (feet y ≈ 0 in all 24 frames), so it was the leg spread that read as jumping. Frames 12–23 keep the feet together (0.11–0.35 m) and move the forearms.
- `people.js`: new `frameOf()`; the class pose `aero` now plays only frames 12–23 (12 frames, one cycle every 3.0 s from `life.js`). Walk and play poses unchanged.
- Checked: aerobics view in day and night, two screenshots 0.2 s apart show different arm poses with feet planted; no console errors. Not checked: whether the leader's model (aero3) frames 12–23 read as a good lead move.

## 2026-12-12 — Aerobics class frozen
- User: make the aerobics girls freeze. `life.js aerobics()`: no animation; each person holds one fixed arm pose picked from six standing frames (feet together) by their index, so the class is not copied; the leader holds her own. Two screenshots a fraction of a second apart are identical. Aerobics day check: no console errors.

## 2026-12-12 — Aerobics: girls "in the air" fixed
- Cause: the frozen poses I had picked (frames 13, 17, 19, 23 of the class model) lift one knee 11 cm, and frames 14–16 and 20–22 lift it 30–38 cm (a marching move), so those girls stood on one leg with the other foot in the air. Measured by loading the GLB in the page and taking the lowest vertex of each leg per frame. The floor under the class is flat at y 0.08 (ray scan of 35 points), so it was not the ground.
- Fix (`life.js`, `people.js`): `people.js` goes back to all 24 frames; the class holds only frames 12, 18 (arms bent), 2, 3 (arms out) and 4 (arms in a V), where both feet are on the ground. Checked aerobics in day and sunset: all feet on the bricks, no console errors.

## 2026-12-12 — Corner place: the cream café block on Tôn Đức Thắng (1 Tôn Đức Thắng)
- Reference: user's Street View (Jun 2024) of the cream 8-floor block with tall arched dark-glass strips, a black ground-floor fascia with the café name, a stack of rooftop boards (orange board, red-and-blue strip, GS25 letters), a packed row of parked motorbikes under it, the yellow building to its right. Parts I am guessing: sign text layout, bike count and colours, board proportions.
- `tdtrow.js`: facade cream from yellow 0xf0e2b0 to off-white 0xebe5d0 (piers 0xf1ecda); new `board()` painted-canvas helper; roof: orange board with a white-and-red diamond logo and "KIM NGÂN", a red/blue strip with "itel" and "METRANG COFFEE", the "GS25" letters; ground floor: black fascia with a gold ring "M" and "METRANG COFFEE". Brand names used (real, on signs): KIM NGÂN, itel, METRANG COFFEE, GS25; no phone numbers or web addresses.
- `tdtrow.js` exports `TDT_BIKES` (15 spots, world coordinates, in two slightly staggered rows 5.6 m off the wall); `life.js` builds them with `parkedBikes()` like the Bạch Đằng lot.
- Checked: eye-level view from the road (boards, fascia, bikes read well); `npm run check` drone, d1bank and d1walk in day, sunset, night (my first run named a view "riverside" that does not exist; rerun). Still weak: the front trees are smaller and lighter than the big dark rain tree in the photo; the red-blue strip and GS25 are small from the road; boards are unlit-style (always bright, also at night); the right-hand yellow building and the red café with the bow were not re-checked this pass.

## 2026-12-12 — Cream café block: side and back
- User asked how the block looks from the side and back (Street View photos from the Mê Linh side and Thi Sách side). Before: the back and the south face above the red café were blank cream walls.
- `tdtrow.js`: a cornice and a band under the roof all round; the back (west) face now has the five tall arched dark-glass strips between piers, a glass shop floor and a black "GS25" fascia; the south face above the café roof has three arched strips. The north end is left plain (hidden by the yellow neighbour).
- Guesses: the real building has a heavier moulded cornice and a big "HYOSUNG" / "KHAI HOAN LAND" roof sign on the river side; I did not add those (brand text from the photo; could be added). Side-street trees, the utility pole with wires and the packed bikes on the Thi Sách side are not built.
- Checked: back and side views at eye level; `npm run check` drone and d1bank, day and night.

## 2026-12-12 — Aerobic girls in the air: real cause found (double-baked people geometry)
- Cause: in `people.js ready()`, the pose scale/offset on each GLB node is baked into the geometry. A geometry shared by two nodes was baked twice, so those poses came out 0.87 m too high and 13% smaller. My earlier guesses (knee-lift frames, floor height) were wrong. Found by measuring each class instance's lowest vertex in the scene: 12 of 21 were 0.87–1.0 m above the floor (raw geometry y 0.87..2.37 instead of 0..1.74).
- Fix: `BAKED` WeakSet, bake each geometry once. After the fix all 21 class instances have their lowest point exactly on the floor (0.000 m above 0.08); screenshot shows the whole class standing on the bricks, with more girls visible than before (the floating ones had been hiding behind/above others). This also fixes any other crowd pose that shared geometry.
- Not changed: the class is still frozen in the five both-feet-down poses. Not explained: 29 other instanced meshes with raw floor y 1.2–1.4 (4,876 / 23,330 verts, probably not people); not checked.
- Cream block: HYOSUNG blue board with green strip, KHAI HOAN LAND boards on the cornice, brackets and a projecting cornice slab on the back and south faces (guess: sides). `npm run check` aerobics, drone, walk in day and night: no console errors.

## 2026-12-12 — Mê Linh lot: building-site hoarding, and a paler Vietcombank tower
- Reference: user's Street View (Jun 2024, 1 and 3 Công trường Mê Linh): the lot beside the cream café block is a building site closed by a ~5 m hoarding of printed yellow / red / green panels with slanted roof lamps; Vietcombank Tower behind it is pale champagne-silver with light fins and a stone podium. Our scene had a park (the OSM map calls the lot green): lawn with groves, a dark-blue tower.
- New `src/city/melinhsite.js`: the lot polygon (OSM green ring 132: -411,321 / -469,381 / -381,459 / -364,449), hoarding on all four edges (panel textures yellow "THÔNG BÁO" with a round mascot, red "10 ĐIỂM MỚI" with a star and text boxes, green notice cards; steel posts, rail, slanted lamp arms), packed-earth yard with ruts, two stacked blue site cabins, a pipe stack, sand and gravel heaps. No real brand names, phone numbers or web addresses; the wording is generic and invented.
- `far.js`: the lot's green patch and the random trees skip it (`inMelinhLot`); `carpet.js`: no grass blades in it.
- `circletowers.js`: Vietcombank shaft and crown use a new pale material (0xd6dde4 / 0xc4cfda, lighter fins), separate from the dark podium glass.
- Checked: eye-level views of the hoarding from the road and from above; `npm run check` drone, d1bank, park in day, sunset, night (no console errors; drone/night 14 fps once, headless, noisy).
- Still weak: the real tower's podium is taller with big stone piers; the shaft's lattice pattern and the real crown are not matched; the green construction netting building behind the hoarding, the street trees with guards and the utility pole with wires are not built; the yard contents are guesses.

## 2026-12-12 — Aerobics class moves again, without jumping
- User: "you can move now aerobic girl but dont jump" (after the double-bake fix put everyone on the floor).
- `life.js aerobics()`: the class cycles through frames 12, 13, 17, 18, 19, 23 of the class model (arms swing, one heel lifts at most 11 cm), about 1.3 frames a second, each person a little out of step. Left out: knee-lift frames 14–16 and 20–22 (up to 38 cm) and jumping-jack frames 0–11 (legs 0.6 m apart, arms overhead).
- Checked: over 4 s of play, 126 samples of the lowest point of each of the 21 girls (every 8th vertex) were all on the floor (0.001 m); aerobics view in day, sunset, night, no console errors. Not checked: how the motion looks in a real-time window (headless only), and the 11 cm heel lift may still read as a tiny step.

## 2026-12-12 — Teal bánh mì cart moved to open plaza
- User: the cart was hidden behind a tree and my class planter (11 of 25 ray tests around it hit trees or a planter). Moved from (144.5, 196) to (181, 199), facing west (`bank.js` carts); the ray test there found 0 obstacles. Checked: eye-level view from the class side (cart and sign clear), aerobics and drone day views, no console errors.
- Not changed: the vendor figure stays at (133.9, 195.9), 47 m from the new spot (it was already 10 m from the old one, so it may have belonged to something else); no vendor stands behind the cart now.

## 2026-12-12 — Floodlight masts rebuilt (user: "this lamppost needs the skill"); vendor behind the moved cart
- Before: the four 18 m plaza masts ([145,186], [188,222], [140,240], [196,180] in `tallposts.js`) were a plain cylinder with two crossed bars and six white cubes (screenshot: cubes stacked on a cross). Scene-tidy/hi-fi rule: a box with a texture is still a box.
- Now: each mast is a tapered 12-sided pole on a bolted base plate with an anchor cover and a service door, a ladder, a catwalk ring with a rail and 12 posts, and two steel frames (3×2 and 2×2 lamps) on standing arms with braces. Each lamp: housing, cooling fins on the back, visor, yoke arms, a lens that is the only glowing part; tilted 29° down; the big bank faces the middle of the plaza (158, 190). Light pools unchanged.
- Vendor: a 'cook' with a non-la hat stands behind the teal bánh mì cart at (182.5, 198.7), facing its customer side (`life.js`).
- Checked: close and mid views of a mast, eye-level view of the cart and vendor; `npm run check` aerobics, drone, park in day and night.
- Still weak: the masts at night were not looked at close up (glow comes from the same lens material and pool as before); other lamp types (bank.js street lamps, stage.js posts) were not reviewed in this pass.
- Night check of the masts (close view at [152,19,176]): the six lenses of the main bank glow bright with bloom, housings, visors and the catwalk stay dark and readable, the second bank shows lit lens edges; no blown-out blocks like the old cubes. Not checked: night view from the plaza floor and from the drone distance by eye (drone night check has no errors).

## 2026-12-12 — Weak 3D points, same kind as the old floodlight cubes: street lamps rebuilt
- Audit: read the galleria, opera, skyled and park check screenshots and the lamp code (`tallposts.js`, `bank.js`). The three lamp types seen all along the strip were a plain pole with a straight bar and a flat white or green box for a head.
- `tallposts.js post()` (main road, Exhibition ring, temple ring; 12 m / 9 m lamps): tapered 10-sided pole on a plinth and cover with a collar, a five-point gooseneck arm, a cobra-head luminaire (grey housing, cap, rounded end cap) with a flat glowing lens underneath. Light pools unchanged.
- `bank.js` road lamp (green, 8 m): same idea (plinth, cover, collar, gooseneck, housing with cap and end cap; glass under it unchanged). `bank.js` park lamp (4.5 m): fluted plinth, slim pole with two collars, four-post glass lantern, pointed cap and a finial. A ball finial broke `mergeGeometries` (non-indexed ball with indexed parts), so the finial is a short cylinder.
- Checked: close view of an Exhibition-ring lamp in day; park, skyled and drone in day, sunset and night by eye/screens.
- Open issue, not mine: `npm run check` park/night reports one "computeBoundingSphere NaN" console warning at load. I bisected it: it still appears on clean `git stash` HEAD (no changes of this session), so it is older and only at night in the park view; the other views and park/day are clean. Cause not found.
- Not yet looked at: other crude repeated props in the strip (benches, bins, bollards, rail posts, flagpoles, fountain lamps), the tan lot patch beside the SKY LED lawn, and the Opera podium's dark band.

## 2026-12-12 — Benches, bins, bollards (bank.js street details)
- Bench: concrete pad, five rounded seat slats and three raked back slats, cast-iron ends with legs, armrests with a front post and bolt heads, two rails under the seat. Bin: plinth ring, ribbed painted-steel body, two stainless hoops, reflective strip, hooded lid with a dark flap opening and a hinge. Bollard: base flange, tapered orange post with two white bands, stepped domed cap (the old one used a non-indexed ball in a merge; replaced by stacked cylinders).
- Checked: eye-level views of a bench, a bin and a bollard row in day; `npm run check` park, skyled, drone in day and night, no new errors.
- Seen: the bench pad and the bin plinth sit under the tall grass blades and barely show; the bin still stands in grass (a paved bin spot would help).
- Open: the "computeBoundingSphere NaN" warning at load (park/night, appears on clean HEAD) is still there. A probe in `merge()` found no NaN or null merge, so it comes from another geometry (not a `merge`, probably an instance, extrude or loaded model); not found, probe removed.

## 2026-12-12 — Exhibition Center flagpoles
- Before: three 9 m cylinders with a flat 1.9 × 1.2 box for a flag. Now: base plate, tapered pole with a collar and a plinth sleeve, gold finial with cap, a halyard rope, and cloth flags (a 16 × 6 grid pushed into ripples that grow towards the free end and droop a little, two-sided). Red flags carry a yellow star (the national flag); the middle one is blue with a white stripe (invented city-style colours, no real flag).
- Checked: eye-level close view in day (flags read as cloth); `npm run check` expo and drone in day and night.
- Not checked: flag look at night, and the flags do not move (static ripples).

## 2026-12-12 — Tan patch beside the SKY LED lawn
- The tan gap sat between the Sunflower park / fountain and the riverside lawn (about x -30..45, z 600..648): `RIVER_LAWN` started at z 648. Now `far.js RIVER_LAWN.z0 = 600`, so the mown lawn runs up to the fountain park (the zone still skips roads, buildings, SKY LED, stage and the central area).
- Checked: top view before/after (gap closed); `npm run check` skyled and drone in day, sunset, night.
- Not checked: eye-level close view of the join with the fountain park, and the lawn's tree count there (looks thin in the top view).

## 2026-12-12 — River railing posts (bank.js shore())
- The balusters were bare 5 cm boxes. Now each is a round 4.4 cm bar with a base ring, a collar and a tapered cap; the thick end posts (2.4× scale) get the same, so they read as cast stanchions. Same instance count, a few more triangles per post.
- Checked: eye-level view from the walk (rails, caps, granite coping and rocks read well); `npm run check` park and drone, day and night.
- Not checked: sunset; the lamp-post shadow on the rail at night.

## 2026-12-12 — Trần Hưng Đạo statue park (Công trường Mê Linh), circletowers.js statue()
- Reference: the user's Street Views (Mar 2026, Jun 2024) of the square. What they show: a rose-grey brick-paved square, a brick axis to the statue, symmetrical parterres with sandstone-coped low walls on dark rubble faces, hedge boxes round lawns, cream bowls on piers with round clipped shrubs, cream granite columns, black lamp posts with a flat disc head, conical topiary, a hedge ring on the road side, a shallow round pool with a salmon wall and pink coping, a stepped round dais, a sandstone pedestal with horizontal joints, and offerings (bronze incense burner, orchids, cycads, glazed pots) at the west face.
- Changed: replaced the green concentric arcs, teal terraces, radial paths and ball lamps with the above (brick half-disc with a canvas paver texture, four parterres, 32 bowls, 4 columns, 6 lamps, pool with causeway, six-tread dais, joint lines on the shaft, offerings). The whole group now sits 0.14 m up so it is not buried by the ground polygons. Pedestal, lettering and bronze figure unchanged.
- Guesses: parterre sizes and count (two pairs each side), pool radius (17 m, half-round to the plaza), column and lamp positions, flower-bed spots, the offering layout. The figure is still the old crude bronze; the pedestal's four red panels are the old ones (real faces show two bronze relief panels).
- Checked: eye-level view from the road, two elevated views; `npm run check` d1bank, drone, d1walk (see the run in the chat).
- Weak: shrubs are smooth spheres, hedges are plain boxes, no young trees with steel stakes, no figure rebuild, no water motion, no night lights on the lamp discs (they are plain emissive-free colour).

## 2026-12-12 — Trần Hưng Đạo statue figure and reliefs (circletowers.js statue())
- Reference: the user's Street Views plus a web search (Tuổi Trẻ and others): the statue is nearly 6 m, stands on a pedestal of about 10 m, was put up in 1967 (sculptor Phạm Thông), and points out over the river; the plinth was repaired in 2022. The web gave no description of the reliefs, so those come from the photos only.
- Changed: the bronze figure is rebuilt (base slab, bent and straight legs with cuffed boots, pleated flared coat with a hem band and split tails, layered cuirass with studs and a belt clasp, three-tier shoulder guards, head with beard, pointed helmet with rim, ear flaps and spike, right arm with a bell sleeve and a pointing finger, left hand on a wrapped hilt with guard and pommel, a scabbard running back). The four red slabs per face became two framed bronze relief panels per face (canvas relief of small figures and spears). Also fixed a bug where the frames on the north and south faces stuck out sideways (a float cos(π/2) test).
- Checked: close views from the west and from above in day; `npm run check` d1bank and drone in day, sunset, night.
- Weak: still box-and-cylinder construction (no sculpted face, hands or cloth folds), the pedestal is a plain rectangle (one source calls it a triangular prism; the photos show four faces), the relief is a texture not carved, no night spotlights on the figure, no lamp glow.

## 2026-12-12 — Nexus night LED screen and statue park planting
- Nexus (nexus.js): the user's night photo from the Thủ Thiêm side shows a tall red-lit facade next to Lotte. I assumed it is the Nexus lower tower (TB) and put a 17 × 84 m additive LED panel on its river face (vertical LED rows, floor lines, white arrow, vertical "2027" text): invisible by day, red glow after dark (intensity 0.8; at 1.5 the middle washed out to white). Text and arrow are a guess at the festive display; the building identity is also a guess (no web source found).
- Statue park (circletowers.js), Glass House layers: a second row of parterres (now 8 boxes), 46 mown tufts per lawn, a young tree on a steel tripod in each lawn, red/pink/orange flower drifts in front of the hedge ring; the two loose flower-bed boxes were removed.
- Checked: night view of the Nexus from the river, two elevated day views of the park; `npm run check` d1bank and drone, day, sunset, night.
- Weak: LED screen not checked at eye level; park hedges are plain boxes; lawn tufts are few; no sun shafts or pollen in the park.

## 2026-12-12 — Nexus glass and flag LED facade (nexus.js)
- References: the user's daytime river-side photo (pale blue, very reflective curtain wall in large square panes, no dark bands, flat roof with a thin frame, dark blue corner fins; front block about 120 m, back tower about 140 m by comparing with Lotte) and night photo (the whole river face of the lower block is the Vietnamese flag in fine vertical LED lines with offices showing through; a lit white "THE NEXUS" sign high on the taller tower).
- Changed: both towers use one canvas pane texture each (4.2 m panes, light mullions, pale sky gradient, low metalness plus a small emissive so they stay light), heights 140 and 118 m, dark blue corner fins. Replaced my earlier red "2027" LED with the flag: red field, yellow star, vertical LED lines, scattered lit offices, additive and night-only. Added the lit "THE NEXUS" sign.
- Guesses: which block carries the flag (the lower one, from the photo's front position), exact heights, star size and position. The sign text is brand lettering, no phone or web address.
- Checked: day and night views from the river; `npm run check` d1bank, drone, d1walk in day, sunset, night.
- Weak: the flag looks slightly pink over the blue glass at night, the glass has no real reflections, roof frame and fins are simple boxes, and the screen does not animate.

## 2026-12-12 — Nexus night loop against the user's flag photo (nexus.js)
- Search: Cushman & Wakefield listing says two towers (Parcel 1A and 1B), 35 floors above ground, 5 basements, about 134,000 m², completed 2023; nothing on the facade, so the facade stays from the photos.
- Loop: (1) night render purple and blown out → (2) glass emissive was always on and the LED was additive over blue glass: glass now dims at night (`boostAtNight` 0.28 → 0), window overlay lowered, LED red deepened, (3) the lobby "NEXUS" sign sat on the star → moved to the roof of the flag block, (4) windows and red tuned. Lit-window overlay added on both towers (warm and white offices, night only). The flag block is wider (28 m on the river face, 95 m tall); the taller tower is 125 m.
- Matches the photo: red flag block with a pale yellow star and vertical LED lines, dark blue tower beside it with warm lit windows and a lit "THE NEXUS" sign. Differs: star is a flatter yellow, windows look like rectangles not small dots, no green logo on the flag block roof, the glass at night is not reflecting the river.
- Checked: close night view from the river after each build (four passes); `npm run check` d1bank, drone, d1walk in day, sunset, night.

## 2026-12-12 — Nexus: web check, comparison, bolder LED (nexus.js)
- Web (saigonoffice.com.vn, a contractor-linked CafeF piece): 3A-3B Tôn Đức Thắng, developer Refico, 35 upper floors, 5 basements, GFA over 133,000 m², in use since late 2023. No architect, parcel breakdown or metre height found; no facade description.
- Compared with the build: floors fit if the taller tower is about 140 m (it was 125 m, now 140 m). Footprint 38 × 40 m (OSM) and two towers match. The facade colour and pane size come from the user's photos, not the web.
- LED: the red looked pink because the additive panel was washed by the sky-blue glass behind it. The panel is now opaque at night (its opacity follows the night glow, so it is absent by day), base red #b6000c, star #ffe814, fewer lit-office rects. Day view checked: no trace of the panel.
- Still to fix on the Nexus: glass has no river reflections, roof frame and corner fins are plain boxes, lobby is still a guess from one Street View, no green logo on the flag block roof, no animation.
- Checked: night and day close views; `npm run check` d1bank and drone, day, sunset, night.

## 2026-12-12 — Nexus recoloured from the aerial photo (nexus.js)
- Reference: the user's aerial photo from the land side (dark green-teal reflective glass, tall black vertical fins, solar panels and plant on the taller roof, a parapet on the lower roof). The user said the Nexus has only two towers, front and behind, and that the colour was the problem; the photo's third, far-left tower is not built.
- Changed: pane texture is dark green-teal (sky-bright at the top of each pane), small day emissive in the same green (dims at night), black fins every 4.2 m on all four faces and thicker at the corners, grey instead of mint roof trim, solar panel rows on the taller roof. Heights stay 140 m and 95 m; LED, lit windows and signs unchanged.
- Checked: one day view from the land side; `npm run check` d1bank and drone in day, sunset, night.
- Not checked: the night look of the new glass against the LED, the real podium (low brown-roofed blocks), the real roof crown of the taller tower.

## 2026-12-12 — Nexus: colour from the street photo, gap between the towers (nexus.js)
- Reference: Maison Office daytime photo from Lotte's side. Glass reads bright blue with a teal base (it mirrors sky above and trees below, so the aerial photo looks green), dark vertical fins, a flat roof with a thin parapet on the front tower, "THE NEXUS" in white near the top of the taller tower, seen on its south face. A narrow slit separates the two towers.
- Changed: glass palette is now blue (top) to teal-blue (base) with dark fins (the dark green from the aerial photo was too dark from the street), the front tower moved north (z -19, 24 m deep, 105 m tall) so a 4 m gap shows between the towers (before they overlapped), a dark base under it, a second "THE NEXUS" sign on the south face of the taller tower.
- Checked: one day view of the gap and colour; `npm run check` d1bank and drone in day, sunset, night.
- Not checked: the LED panel position after the move at night (it follows the tower), the horizontal light bands seen on the real front tower.

## 2026-12-12 — Nexus: the gap is between front and back, not left and right (nexus.js)
- The user corrected my last move: the space belongs between the front tower (toward the road) and the back tower (toward the river-less side), not between left and right. TB is back at z -9 (24 m deep, 105 m) with its face on the road; the taller tower TA moved back to x -18.5 so a 4 m gap shows between them in depth; a dark base under TA.
- Checked: one raised view from the Lotte side shows the gap and the two heights as in the Maison Office photo; `npm run check` d1bank and drone, day, sunset, night.
- Not checked: the night view of the gap, and the taller tower's sign facing the road is now partly behind the front tower.

## 2026-12-12 — Nexus: both towers full width (nexus.js)
- The user's screenshot showed the two towers offset along the road with blank space beside each. Now both stand on the same centre line and are full width: 36 m across the road face (z -18..18), 18 m deep each, the front tower (x -1..17, 105 m) and the back tower (x -23..-5, 140 m) with a 4 m gap between them in depth. The LED flag panel (35.4 × 104 m) now has a ~2.9 : 1 shape, close to the night photo. The "THE NEXUS" sign on the east face of the taller tower stands above the front tower's roof so the road can see it.
- Checked: raised day view from the road side (full-width front block, the gap shows as a slit at the side), night close view of the flag; `npm run check` d1bank, drone, d1walk in day, sunset, night.
- Weak: from straight on the gap is hidden behind the front tower (as in the photo); the lobby base is still the old glass box with extra dark bases.

## 2026-12-13 — Trần Hưng Đạo statue rebuilt in Blender (tools/statue_model.py, public/models/statue.glb, circletowers.js)
- Reference: the user's close photo of the figure and Street View from the road (Jun 2024). Web: bronze about 6 m, pedestal about 10 m, 1967, sculptor Phạm Thông; several pages call the pedestal triangular.
- Changed: figure modelled in Blender 5.3 (background mode, the MCP add-on was not listening): near-black bronze, smooth breastplate, baggy trousers, tall boots, hanging armour flaps, long robe and cloak, helmet with finial and neck flaps, beard, right hand forward, left hand on an upright sword (22k tris). Eight relief panels with boats, stakes, soldiers and banners (5.8k each). Pedestal is now one tapering speckled granite shaft on three low steps, raised silver lettering; no plinth or cornices. Front: brick forecourt, urn on a table, cycads, golden shrubs, flower bed with three clipped cones, hedge block, lamps (trees cleared there through inMeLinh). Glass House layers: leafy clipped hedges instead of boxes, planted ring round the pool. Lamp discs and a warm floodlight glow at night.
- Re-export: /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python tools/statue_model.py
- Checked: day front and close views, one night view; `npm run check` d1bank, drone, d1walk in day, sunset, night, no console errors.
- Guesses or weak: the pedestal stays four-sided (not confirmed either way), relief scenes and the back of the figure are invented, night floodlight is assumed, relief soldiers are simple close up, sunset close view not looked at.

## 2026-12-13 — Vietcombank Tower rebuilt front and side (circletowers.js)
- Reference: the user's Street Views (Mar 2026, Jun 2024) of the front, the Hai Bà Trưng side, the Phan Văn Đạt side and the crown; web: 206 m, Pelli Clarke Pelli, completed 2015 (Wikipedia, Savills, Skyscraper Center).
- Changed: six round stone columns with joints, stone spandrels, name beam and cornice, bank mark plaque, glass and steel canopy, doors, forecourt with red brick drive, steps, green "Vietcombank" letters, clipped columns, six flags, red stone marker, two trees; shaft of glass between stone piers and fine fins with a glazed strip up the middle; stepped crown and flat white spire to 206 m; lower wing behind (74 m and 62 m) with close louvres; lit offices and sign at night.
- Brand names shown: Vietcombank ("Ngân hàng TMCP Ngoại thương Việt Nam"). No phone numbers or websites.
- Built in three.js (repeated straight parts, lighter than a model file); no Blender this time.
- Checked: day views front, side, far crown; one night front view; `npm run check` d1bank, drone, d1walk in day, sunset, night, then d1bank and drone day and night after the last glow change.
- Weak: widths, step heights and the wing depth are judged from photos; flag designs are simplified; no people or cars at the entrance; the roof of the wing is plain.

## 2026-12-13: District 1 side, statue square to the Ba Son bridge (fix pass)

Reference: the user's "check and fix the weak places" request; scene-tidy method. No new downloads.

Changed:
- `circletowers.js`: Vietcombank Tower turned to face the statue (`VCB` x -436, z 478, ry 1.18); rear wing shortened so it stays off the roads.
- `d1streets.js` (new): pale city paving west of Tôn Đức Thắng; kerbs, edge lines, lane dashes on the plain map roads; zebra crossings round the statue square.
- `d1streets.js d1Infill`: small houses and low offices fill the empty blocks. **Invented**, not surveyed. Crossing places are also by rule, not surveyed.
- `far.js trees`: one trunk per 4 m at most.
- `carpet.js`: no grass blades on the paved area.
- `tdtrow.js`: the bare river platform got planters, flowers, benches and lamps (dressing is a guess).

Checked: `npm run check` d1bank, drone, d1walk in day, sunset, night: no console errors (headless fps 28-53, d1walk lowest). Screenshots from above of the square, the bridge end and the frontage; one night view.
Tree scan (thickness over 1.2 m) after: 2 close pairs, 13 same-spot entries, not all looked at. The earlier larger counts were facade panels, not trees.

Still weak: road-cover hits on the minor service road under the Nexus base not fixed; some paved blocks are still empty and plain; infill houses repeat the same facades; eye-level views of the new streets not checked.

## 2026-12-13: Mê Linh square rebuilt from satellite and drone photos

Reference: the user's Google Maps satellite crop; Google Images drone photos of Công trường Mê Linh (a TikTok still dated 2023, and news thumbnails from Lao Động, Tuổi Trẻ, 24H). Reference only, not used as textures.

Changed:
- `circletowers.js statue()`: the brick parterres, causeway and small round pool replaced with pale stone paving, a wide half-round pool (radius 22 m) with two darker water rings, six star-shaped hedge gardens, seven curved rim beds, grey paving bands, lamps, four flat-side hedge beds, two red zebra crossings on Tôn Đức Thắng.
- `d1streets.js`: big shade trees on the pavement outside the ring road.

Checked: `npm run check` d1bank, drone, d1walk in day, sunset, night: no console errors. Top and 3/4 views of the square in day, compared with the photos.

Guesses and still weak: sizes judged from pictures; crossing positions judged from the satellite crop; the key pattern on the paving is only plain grey bands; fewer and smaller trees round the square than in the photos; no people or traffic on the square; square not looked at from eye height.

## 2026-12-13: Bến Bạch Đằng lawn park south of Katinat

Reference: the user's three Street Views at 3, 4 and 10 Tôn Đức Thắng (Jun 2024). Reference only.

Changed: `bdpark.js` (new): lawn, winding grey paths, kerb hedge, framed trees, twin lantern lamps, bollard lights, granite block seats, entrance paving with a blue flower sculpture and round flower bed, green bin, bus shelter, two-arm street lights (z 580 to 728). `far.js` and `carpet.js` keep their trees and grass off it.

Checked: `npm run check` d1bank, drone, d1walk (day, sunset, night before the leaf colour change; day and night after). View from above and from the road in day.

Guesses and still weak: path shapes and positions judged from the photos; no people, bikes or overhead sign gantry; the speed ferry terminal south of the park (red banners, name) is not rebuilt.

## 2026-12-13: speed ferry terminal and life in the riverside park (weak points)

Reference: the user's Street View at 10 Tôn Đức Thắng; threejs-hifi-polish scorecard, glasshouse-recipe layering.

Changed:
- `bachdang.js speedTerminal()` replaces the small glazed pavilion at the second wharf: long ticket hall, red ticket banners, roof name, glass and open bays, rails, picture board, steel canopy, window wall on the river side, roof seams and units, lit inside at night.
- `bdpark.js`: people (standing, on phones, seated), parked scooters (drawn by `life.js`), the steel frame over the road, flower drifts and low shrubs, one big old tree; park now ends at z 718 to clear the terminal.

Scores by eye (park, then terminal): placement 7/7, silhouette 8/7, materials 7/6, colour 7/7, life 6/4, beauty 7/6.
Checked: `npm run check` d1bank, drone, d1walk in day, sunset, night (before the last night-light edit), then d1bank and drone day and night; no console errors. fps varied a lot between runs (15 to 53) with the machine busy after an app restart; draws and triangles barely changed, so this looks like noise but was not proven.
Then added eight travellers at the terminal (life 4 to 6).
Weak: terminal position and length judged from the photo; boats there are generic; flower drifts hardly show from above.

## 2026-12-13: road speed, and a clear bus stop

Reference: the user's screenshots ("the road in here lagging", clear the bush at the bus stop).

Changed: hedge shrubs (square and park) spaced wider with no second shadow pass, fewer grass tufts, square paint pieces merged by colour, filler houses more than 130 m from the statue use the plain textured blocks (`far.js`). `bdpark.js`: paved apron at the bus stop, no hedge, tree, tufts or bollards there.

Measured (headless, same session, now vs commit 5fb9e4a), fps: road view 47 vs 49, road by the park 45 vs 47, drone over the square 54 vs 58. Before this fix: 41/34, 33/46, 39/59.
Checked: `npm run check` d1bank, drone, d1walk in day, sunset, night. Weak: the street views still draw about 3,600-4,000 calls, as they did before today.

## 2026-12-13: the pool behind the statue, and the beauty-first skill

Reference: the user's Street View of the pool, and "adding aesthetic more than reality" on every generation.

Changed: new `src/city/poolwater.js` (mirror water, curved jade rings on the floor, fountain jets, warm underwater lamps at night). `circletowers.js`: raised basin with stone face and granite coping, curved steps into the water, rim bowls and benches, copper reliefs, leafy bushes instead of smooth green balls, one flower colour per garden. New skill `.claude/skills/beauty-first/`, rule added to CLAUDE.md.

More beautiful than real on purpose: the water is clearer and jade (real: olive), it has fountains and lamps, and the flower beds are fuller.

Cost: the mirror is a second render, so it only redraws within 30 m of the pool, every 2nd or 3rd frame; further off the water shows a painted sky tone.
Checked: `npm run check` d1bank, drone, d1walk in day, sunset, night; headless close shots of the pool in day, sunset, night. Weak: jets and stone joints are simple; the reflection switches on as you come near.

## 2026-12-13: square kerbs, lamps, urns, benches

Reference: the user's screenshot (planting past the road); web search on the 2022 Mê Linh renovation (granite paving, new benches, new lighting: tuoitre.vn, vneconomy.vn). No new photo was matched for lamp or bench shape.

Changed: `circletowers.js`: roadside beds moved inside the kerb and filled with flowers; lantern posts, moulded stone urns and slatted benches replace the box and disc shapes. `d1streets.js`: kerb and edge-line pieces that lie on asphalt are dropped, so lines no longer cross at corners.

Checked: top-down and eye-level headless shots; `npm run check` d1bank, drone, d1walk in day, sunset, night. Weak: lamp and bench design is invented (more beautiful than real on purpose); small gaps between kerb pieces at bends; hoarding lot north of the square is still plain; far buildings repeat.

## 2026-12-13: the offering in front of the statue

Reference: znews.vn, 17/3/2022, "Lư hương Đức thánh Trần về lại vị trí cũ" (photos of the golden incense urn and flower stands). Photos used for shape only.

Changed (`circletowers.js`): the small table, ball fruit, white boxes and stick palms are replaced by a large gilt three-legged incense urn on a round plinth with incense sticks, two flower stands with red ribbons, and two stone pots of yellow chrysanthemums; the bronze figure is warmer and lighter. Removed the now-empty `bronze` merge list (it crashed the load once).

Checked: headless close shots day and night; `npm run check` d1bank, drone, d1walk in day, sunset, night. Weak: urn size and leg detail judged from distant photos; flower stands are simpler than real wreaths.

## 2026-12-13: lighter, and the zebra crossings

Lighter: `kit.js` new `batch()` bakes look-alike static meshes (used by the statue square, riverside park, District 1 streets, speed terminal); hedges and flower beds swap to light copies beyond 70 m. Effect is small: about 6% fewer triangles around the square, draw calls about unchanged. Over the square the frame rate matches commit 5fb9e4a in a same-session test (35 vs 30, noisy, capped near 30 in the second run); beside the pool the mirror still adds about 750 draw calls.

Crossings: fitted to the road's middle, width and slope (`CROSSINGS` in `circletowers.js`); lane dashes are left out there; the statue's steps were pulled back inside the kerb (radius 9 m) and the pool's side walls lengthened to meet them.

Checked: headless shots; `npm run check` d1bank, drone, d1walk in day, sunset, night.

## 2026-12-13: ring-road traffic and the buildings round the statue
Reference: the owner's Street View picture of Melinh Point (March 2026), Frasers Property's street photo and a drone photo on an office-listing page. Pictures were reference only. Heights and sizes are judged from them, not surveyed.
Changed:
- `life.js`: bikes, cars, taxis and a bus now drive the ring road round the statue, anticlockwise.
- `melinhsquare.js` (new): Melinh Point rebuilt. Front: tall middle arch with fan window and gold Roman-numeral clock, name plate, two side arches with terracotta lattice, shop signs, slit windows, awning, stairs, planters. Above: open loggia floor, shallow bowed glass bay, round crown. Renaissance Riverside rebuilt: rose base with arched shopfronts, cream shaft with a small-window grid, name on the roof storey.
- `circletowers.js`: Hilton has an open louvre crown, glazed end walls and mullions, lit windows at night, and its name on the podium. `inMelinhDoors` keeps ring trees off the Melinh Point entrance (`d1streets.js`).
Brand names on signs (plain lettering, not logos): Melinh Point, Starbucks, Frasers Property, VIB, Renaissance, Hilton, Vietcombank.
Checked: `npm run check` d1bank, drone, d1walk in day, sunset and night, no console errors. Headless fps: drone 40/34/31, d1bank 45/37/33, d1walk 26/19/21.
Weak: Renaissance and Hilton are built from less reference than Melinh Point (their own pages did not load). Side and back faces of Melinh Point are invented. Times Square and Vietcombank were not changed. d1walk is still the slowest view.

## 2026-12-13: two hotels between the Hilton and Melinh Point (Mê Linh square, west side)
- Reference: Google Maps satellite (The Myst Đồng Khởi on the triangle north of Huấn Nghiệp; Hotel Grand Saigon on the long wedge south of it, OSM way 127). Heights, colours and facade rhythm are guesses from the satellite.
- New `src/city/melinhhotels.js`: `mystHotel` (cream slabs, timber fins, lit lobby, rooftop pool, 12 storeys) and `grandSaigon` (sand shaft, arched base, copper hipped top, pool terrace, 15 storeys). Wired in `circletowers.js` (`OTHERS.myst`, `OTHERS.grandsg`; `inCircleTowers` already covers them via OTHERS, so the filler OSM blocks are skipped).
- Checked: top-down, plaza side, west side in day; night from the west. No console errors. `npm run check` run after this entry (see the reply).
- Weak: positions about 10 m by eye; Grand Saigon's pool and copper roof are simplified; Melinh Point and Renaissance rotation not re-aimed.

### 2026-12-13 (later): Grand Saigon was blocking a street
- Cause: Grand Saigon was placed by the plot centre at 56x38 m and sat on a residential street (16 map road points under it). Found by testing every new building against `bason.json` roads.
- Fix: a footprint search inside OSM way 127 that keeps 5.5 m off every road gave 50x24 m at (-434,650), ry 2.454; built 45x21 m, 43 m tall (`melinhhotels.js`, `circletowers.js`). Melinh Point moved 6 m west (-404,606) so its podium no longer clips Ngô Đức Kế. Road-overlap test now 0 for the hotels.
- Weak: Grand Saigon is now narrower than the real wedge; Renaissance is still a single tower, not the long podium block.

### 2026-12-13: the river islet (postcard.js) rebuilt as a real island
- Problem: the "Postcard" islet was the koi pond's bank slab. 82,000 grass blades and 3 of the small trees stood where the 56x34 land mesh did not reach (floating in the air), the ground rose to ~5 m and ended in a sheer cut, and the whole group was switched off beyond 90 m, so it only appeared up close. It is an artistic spot, not on the map; kept on purpose.
- Rebuilt (`src/city/postcard.js`, small hooks in `src/pond/environment.js`: a `site` object whose defaults leave the pond unchanged): an irregular islet (about 105 x 65 m) with a ground that slopes 3 m under the water, sand and mud toward the waterline, a foam line, ~2,600 reeds, a timber landing stage with a lantern, grass/flowers/trees/rocks only on land, 12 shrub clumps. Always in the scene; grass and flowers are off beyond 170 m. Mood tint added to the pond shaders, so it follows day, sunset and night.
- Checked: postcard view, river-level and top-down in day; night from the river. Not checked: sunset, fps on the postcard view.
- Weak: still only 4 big trees; no boat at the landing.

### 2026-12-13 (later): islet moved out and dressed
- `postcard.js`: islet moved off Pier 3 (see next entry) into the river (now about 90 m from either bank, checked against the river polygon); the viewing spot stayed, so the postcard view looks across water at it with the bridge behind. Added a moored sampan (bobs), two egrets on the landing posts, lotus pads and pink blooms in the shallows, stepping stones from the landing to the bending tree, five more trees.
- Checked: postcard view, close landing, day, sunset, night; `npm run check` (see reply). Weak: boat canopy is simple; blooms read slightly purple.

### 2026-12-13 (later): islet moved to the harbour off Pier 3, pavilion added
- `postcard.js`: the islet now lies in open water at (-205, 925), about 110 m from the Bạch Đằng pier no. 3 quay and the Thủ Ngũ flagpole and 130 m from the far bank (river outline checked). The postcard view is placed 72 m before it, looking toward the Ba Son tower (`ISLE`, `TOWER`, `LOOKBACK` constants).
- Polish: a white eight-post pavilion with terracotta roof, bench and lantern; stepping stones continue from the bending tree to it; flower speckle (white, yellow, lilac) in the meadow colour so it shows from far; pinker lotus blooms.
- Checked: postcard view and an aerial of the harbour in day, close pavilion in day, island from the water at night; no NaN geometry. Not checked: sunset at the new spot.

### 2026-12-13 (later): islet back at its earlier place, glasshouse-recipe pass
- `postcard.js`: islet back in open water south-west of the Ba Son bridge (-48, 360), about 95 m from either bank; postcard view 71 m before it, as before the harbour move (`ISLE`, `DIR`, `LOOKBACK`).
- Glasshouse recipe applied: moss patches and wet margin in the ground colour; six one-colour flower beds on green shrub cushions (bougainvillea round the pavilion, coral ixora, white jasmine, yellow, lilac, pink); ten mossy boulders half sunk along the shore (vertex-coloured, smooth); fallen petals on the path; drifting pollen and seven butterflies (day and sunset only); existing hero tree, pavilion, stepping stones, lotus, reeds, foam, boat and egrets kept.
- Checked: postcard view, close shore, day and night. Not checked: sunset, fps on the postcard view.

### 2026-12-13 (later): postcard camera on the island, sampan and pavilion rebuilt
- `postcard.js`: the Postcard view now stands on the island's meadow under the bending tree again (the pond's own camera spot, `EYE`), looking at the bridge tower over the water.
- Audit: the Ba Son tower (`bridge.js` `tower()`) already has ribbed legs, pour joints, stay sleeves, anchors and a pile footing; left alone. The weak pieces were my own islet props, rebuilt in the glasshouse manner (real shapes, fine repeats, merged by material): `sampan()` (lofted hull with sheer, bilge and painted bow eyes, gunwale rails, thwarts, seven bamboo hoops with slats and a woven mat, oar on a pin, mooring rope to the post) and `pavilion()` (two stone steps, eight posts with bases and capitals, ring beam, baluster rail open on the path side, concave lathe roof with hip ridges, eave board, rafter tails, finial, hanging lantern).
- Checked: postcard view, landing and boat close up, day; no console errors. Not checked: sunset, night after the rebuild, other boats (waterbuses, cruise boats) up close.

### 2026-12-13 (later still): pavilion and flowers rebuilt from real references
- Reference: Vietnamese riverside wooden pavilions (lương đình, photos via image search, reference only): two-tier tiled roof, tile rows with raised cover-tile ribs, thick eave with fascia and rafter tails, slatted band between the tiers, round tapered timber columns on stone bases, bench rails, granite plinth and steps. Flowers: real cosmos/daisy, marigold and tulip shapes. Not copied: dragons and sharply upturned corners (art rules); the corners lift only 13 cm.
- `postcard.js`: `pavilion()` rewritten (course-coloured tile pans, ribs, hip ridges with round caps, fascia, soffit, rafter tails, lotus-bud finial, lantern; scale 0.58, open side faces the meadow). `drifts()` rewritten: the icosahedron blobs are gone; each bed is an InstancedMesh of real flowers (`bloomGeo`: bent stem, leaves, folded petals around a centre; kinds open/multi/cup) over leaf rosettes (`rosetteGeo`), about 2,000 flowers, hidden beyond 170 m, kept out of the pavilion plinth.
- Checked: close day views of pavilion, tulips, open flowers; night close view; `npm run check`. Not checked: sunset close-up; fps in a real window. Weak: flower heads are drawn about 1.5x life size on purpose; no sway in the wind yet.

### 2026-12-13 (end): island audit pass, dock, egrets, boat, rocks
- Method change after the user's complaint ("I don't want to tell you these things always"): audit every visible part of the view myself and fix all that fall short, not only what is pointed at.
- `postcard.js`: `landing()` rebuilt (15 separate toned planks with gaps and nail heads, stringers, bearers, tapered piles with wet band, chamfered caps and rope wraps, diagonal braces, shore-side rope rail, cleats, ladder, framed glass lantern on a tapered pole); `egret()` new (tapered body, tail, S-neck, yellow bill, folded wings, thin legs); `sampan()` gained painted strakes, inner ribs, bamboo pole, rope coil and bow lamp; `boulders()` replaced smooth moss spheres with `rockGeo()` displaced, strata-banded stones with moss tops, lichen and a wet foot, in clusters of four with fern rosettes.
- Checked: day close views of dock, boat, egrets, rocks, island; `npm run check`. Not checked: night/sunset close-ups after this pass, fps in a real window. Not touched: waterbuses and the pier behind (they looked fine at this distance).

### 2026-12-13 (night): island moved to mid-river, boats kept clear
- River polygon (`bason.json`) measured: at the island's latitude the medial axis is about (-100, 335), about 150 m from both banks (the island was 92 m from the Thủ Thiêm bank, 217 m from the District 1 bank). `ISLE` in `postcard.js` is now (-100, 0, 335).
- Boats: the route lanes (sides 56 to 80) run 100 m or more west of the new spot. As a safeguard `life.js` `keepOffIsland()` pushes any boat out of a 78 m circle (`ISLE_KEEPOUT`, exported from `postcard.js`; the island reaches about 53 m), and drifting water hyacinth inside the circle is not drawn.
- Checked: top-down day (island centred, open water both sides), postcard click-view from the new spot (bridge tower framed by the tree), `npm run check`. Not checked: boats actually sailing past over time, sunset/night of the new spot. The postcard camera still uses the pond's yaw.
- Follow-up check (same day): island mid-river and the postcard click-view looked at in night (bridge lit, fireworks, island with clear water all round, waterbuses far on their lane) and sunset (warm sky, tower framed by the tree). A NaN bounding-sphere warning seen once during a light switch came from a transient load: a full scene scan found no non-finite geometry. Still not watched: boats sailing past over a long time.

### 2026-12-13 (night): river sampans rebuilt
- User flagged the small boat on the river (night postcard view) as unrealistic: `sampan()` in `life.js` was a box hull plus a green tube. Rebuilt from my island-sampan recipe as a merged vertex-coloured model (~7.9k triangles each, two boats): lofted hull with sheer, cream gunwale band, dark boot-top, plank strakes, gunwale rail, inner liner and floor, thwarts, nine bamboo hoops with slats and a woven mat with ribs, painted bow eyes, tyre fenders, rope coil, bow lamp, long-tail diesel with shaft and propeller, boatman in a conical hat with an oar. Two colour schemes (teal/ochre, oxblood/olive).
- Checked: close day view of one sampan. Not checked: night/sunset close-up, fps with the extra triangles in a real window. Real brand: none.

### 2026-12-13 (night, later): Nexus forecourt fixed from references; real people on the sampans
- Reference: The Nexus Tower street-level photo (galaxyoffice.vn listing, found by image search; reference only): low corten-red louvred sign wall with small white "THE NEXUS" behind a trimmed hedge and flowering shrubs, a small tree, round stone bollards, wide granite paving with dark bands, round marble columns under a dark canopy. No blob ring in the photo; the silver ring sculpture comes from the earlier Maps note in `nexus.js` and stays (guess: a single polished loop).
- `nexus.js`: the lumpy ring (14 pillow-like balls) is now one smooth polished-steel torus on a stepped granite plinth with a tapered steel foot; the sign wall is a dark-backed steel frame with 44 vertical corten louvres and the name small and centred (the blotchy dark panels are gone); the ball shrubs are replaced by leaf-spray shrubs (`shrub`) and white/yellow `flowerClump` beds; the brown box bench is a teak-slat bench with sloped back and steel legs and arms. Empty-merge crash from the emptied shrub list fixed by dropping that mesh.
- `life.js`: the boatman lump on the river sampans is gone; each sampan now carries one of our Rocketbox people (standing, conical hat) and the first also a seated passenger, via `sampanPeople()`; a punting pole stands beside the bow.
- Checked: close day views of the Nexus forecourt and a sampan; `npm run check` result below. Not checked: night/sunset of the forecourt, the seated passenger up close.

### 2026-12-13 (late): river-wall railing extended, casual boatmen, sampans lifted at night
- User: the fence was missing on the river wall under the Ba Son ramp, and the boat should be a little lighter at night. Also "boatman should not be with suit".
- `riverwalk.js`: the balustrade on its granite plinth now continues from (-175,38) north along the river ring to (-106,-87) (`LINE` = `BANK` plus those points; the extension builds only plinth and rail, no path, verge, lamps or trees).
- `life.js`: sampans use their own material with a soft night lift (`glowAtNight`, 0.16); boatmen use casual-shirt models (md2/md4, passenger md5), not the suited ones.
- Checked: day close views of the wall and fence; night view of a sampan; `npm run check -- --views=postcard,drone --lights=day` passed (45 and 50 fps headless). Not checked: sunset of the new railing; fps at night.

### 2026-12-13 (late): tree removed from the Central Park fountain
- User: a tree stood inside the fountain. A hero flame tree at (28, 545) in `far.js` `heroTrees` sat on the fountain (28.5, 545.5); removed. Checked: night view from above, fountain and basin clear, no console errors. Full `npm run check` not re-run for this one-line change.

### 2026-12-13 (late): conical hats sit on women's heads
- User: the girl's conical hat floated above her head. `people.js`: women now use the lower `woman` fit for the nonla hat (it used the generic `head` fit, which raises it 7 cm and is for the men's higher heads); men and boatmen unchanged. By arithmetic the brim drops about 7 cm and the hat shrinks 8%. Not seen on a woman up close (could not find one in frame), so check it.

### 2026-12-13 (late): kite lawn rebuilt (kites, picnic blankets)
- Audit of the night kite-lawn shot: flat single-colour diamond kites with a detached tail and a straight rod for a string; flat plain-colour picnic cloths with a box for a basket; no other errors seen. Skill used: `threejs-hifi-polish` (merged: Part B beauty rules).
- `centralpark.js` `kites()`: four-panel two-colour sail that bellies away from the flyer, spine and cross-spar, two-leg bridle to a tow bead, tail of nine ribbon bows hung from the lower tip, string with a gentle sag from the flyer's hand. Sail faces the flyer.
- `decor.js` `riverPark()`: gingham blanket (pale ground, colour bands both ways with darker crossings, edge bands, fringe, folded corner) with a wicker basket (lid, arched handle, bands), bottle, two cups, fruit plate and a round cushion.
- Checked: day close-ups of a kite from the flyer's side and of a blanket. Not checked: the night shot again, sunset, fps (the scene has seven kites of about 1k triangles each). Guess: colours of the kites.

### 2026-12-13 (late): kite-lawn road blinking, picnic blankets on the ground
- User: the road by the kite lawn "blinks" (flickers), and the picnic cloths floated. Cause of the blink (a best reading, not reproduced on screen): the road meshes carry polygon offsets of -4 to -9 and the lawn strips in `centralpark.js` had none, so at low angles the asphalt could win over grass 4-5 cm above it. Fix: each lawn strip now has its own offset, -(12 + 120 x height).
- Blankets: the cloth was built for ground at 0.26 but the lawn is at 0.08, so it floated 17 cm; it is lowered by 0.168 so it rests on the grass. It is now its own mesh (`out.rugs` in `decor.js`) with offset -30 so the lawn offset never hides it (the first try hid the whole cloth).
- Checked: day close-up of the blankets on the lawn. Not checked: that the blinking is gone (the flicker could not be seen in stills), night, sunset. Also noted: the kite flyers and other people on this lawn stand at y 0.2 on grass at 0.08, so their feet float about 12 cm; not changed yet.

### 2026-12-13 (late): Thủ Thiêm bank rail extended north; kite-lawn people on the grass
- User: no fence on the east bank by the kite lawn / Phuc Long side. The low white rail in `centralpark.js` stopped at z 416; it now runs north to z 332 along the map's river edge (x = 35.9 + 0.356 (400 - z)), with a lower rail added. The bank north of z 407 was not covered by `riverAt`, so the edge line comes from the river polygon.
- People standing on the kite lawn (`folk()` `stand`) are now at y 0.08 (grass) instead of 0.2.
- Checked: day view from the island toward the bank (rail visible along the whole edge). Not checked: night/sunset; z 332 to 345 where the bank may meet buildings.
- Same day, later: the white rail also continues south along the SKY LED bank from z 588 to 736 (end of the board), following the river polygon's east edge (`bankS` in `centralpark.js`). Checked in a day view from the river; not checked at night.

### 2026-12-13 (night): Thủ Thiêm bank audit, Galleria to the SKY LED board (skill: threejs-hifi-polish, Parts B and C)
- Audited from the check screenshots (quay, walk, park, skyled, galleria; day and night). Findings: (1) the Thủ Thiêm balustrade was a thin white rail only for z 416-588, so the bank had no fence north and south of it, and the rail did not match the grey-blue steel balustrade of the north walk; (2) the lawn beside the SKY LED was bare mown grass; (3) the Galleria frontage is a flat green strip with small sparse trees; (4) the sunflower field reads as sparse flowers on bare brown soil; (5) the quay wall is a plain grey strip with no coping.
- Fixed (1) and (2) in `centralpark.js`: one `balustrade()` (square posts with caps every 3.4 m, close pickets, top and lower rail) now runs along the whole bank, z 332 to 736 along the three edge lines (map river edge north, `riverAt` in the park, polygon edge south to the end of the board). New planting ribbon behind the north (z 340-412) and south (z 592-732) stretches: clipped shrubs every 2.6 m with white, yellow and coral flower drifts (instanced, ~110 shrubs + ~110 flower clumps).
- Not done yet: (3), (4), (5). Checked: day close-up from the river at the LED bank; `npm run check` below.

### 2026-12-13 (night): Galleria frontage (`galleria.js` `frontage()`)
- Was: apron paving, sparse kerb trees, the name wall; the strip toward the road was bare green. Now, on every street-facing side: a granite kerb line with a pale coping, a raised soil bed with clipped shrubs every 1.5 m, pink and white flower drifts in front (changing every 12 m), and round stone bollards with a warm lamp between the trees (`lamp` glows at night). Planting is richer than the real strip on purpose (beauty-first); layout is a guess, not measured.
- Checked: day views from the river side and over the frontage (shrub band and trees visible). Not checked: night or sunset close-up, the flower colours at close range (trees hide the bed from the usual camera).

### 2026-12-13 (night): peach block removed; sunflower field readable from far
- User: remove the peach six-storey block beside the Galleria (OSM building at x 404-425, z -49 to -14), and the sunflowers could only be seen up close. `far.js` now skips that footprint. The field's soil strip in `centralpark.js` is a painted bed (leaf blobs, about 230 yellow heads with brown centres per 9 m tile), so the field reads yellow from the drone; the real 3D flowers (under 1 m wide) still stand over it up close.
- Checked: day view over the cleared spot and a high view over the field. Not checked: night/sunset of the field, tiling repeat visible from very high.

### 2026-12-13 (night): "fix all" pass on the Thủ Thiêm bank
- Audit of the skipped views (stage, temple, expo; day) found them in good shape: Riverstage plaza, temple and Exhibition Center read well. The weak parts were on the bank itself.
- `centralpark.js`: pale granite coping on the lip of the quay wall and a granite plinth under the balustrade posts (z 332 to 736); a warm LED line under the top rail; lamp posts with glowing globes every 21 m along the two new stretches (night view of the LED bank was dark).
- `far.js`: four more character trees (rain and flame, `heroTrees`) on the lawns by the park and the LED board, so the trees are not one lime kind in even rows.
- Checked: skyled view in day, sunset and night after the change. Not checked: coping up close; lawn colour variety is unchanged (the lawn is still plain mown green); sunflower rows up close.

### 2026-12-13 (late): lawns, denser sunflowers, night/sunset audit
- `centralpark.js`: soft alpha-faded patches (dry, deep, clover green) laid over the lawns behind the north and south fence stretches; sunflower field now planted about 1.5x denser (rows 0.62 m, columns 0.84 m, was 0.76 and 0.98), so it fills up close.
- `far.js` `lawnZone`: the same soft patches over the riverside and Exhibition side lawns (30% of the 5 m cells).
- Audit, sunset and night, from the check shots: Highlands, Katinat, Riverstage plaza, meadow pond, Glass House garden, Opera residence, park sunflowers at night all read well. The Galleria frontage bed is hard to see at night from the usual camera; the lot behind the Opera residence is still a plain flat field (far field, left).
- Check: all 33 shots, no console errors; fps unchanged (drone 44 to 47, park 47 to 51 headless).

### 2026-12-13 (late): side pickleball courts match the main block; scope kept to the river front
- `bank.js` `kidsPads()`: the two side court slabs now use D-Joy's green surround (0x3d9468), blue courts (0x2f6fd0) with the violet kitchen (0x43359c), white lines as before; the grey apron is gone.
- User: change nothing behind the river-front buildings. `far.js` lawn patches now apply to the riverside lawn only (the Exhibition Center lawn patches were switched off).
- Checked: djoy and skyled views in day. Not checked: night/sunset of the repainted courts.

### 2026-12-13 (late): remaining weak points on the Thủ Thiêm river front
- `galleria.js` `frontage()`: continuous clipped hedge wall (0.9 m high) along the kerb bed so the planting reads from the drone; taller street lamps with glowing heads every 23 m at 6.9 m out; kerb trees 0.95-1.4 scale (was 0.7-1.0), hedge shrubs and flower drifts bigger. Imported `ball`.
- `centralpark.js`: balustrade, plinth and lamps now also run along the bank from the bridge landing to the park (z 105 to 332), following the surveyed river edge (`bankB`); before, this stretch had no fence.
- Checked: galleria frontage and bridge-side bank, day. Not checked: those two at sunset and night; the conical hat on a woman and the kite-lawn road flicker are still unconfirmed (never reproduced).

### 2026-12-13 (late): blue block beside the Thủ Ngữ flagpole removed
- User: the blue four-storey block next to the flagpole looks wrong, remove it and leave the park open. It was the mapped OSM footprint at (-328, 952), 5 x 43 m; `far.js` now skips it. The flagpole park, lawn and path are untouched.
- Checked: close day view of the flagpole from the river. Not checked: sunset and night.

### 2026-12-13 (late): stone guardians, lantern and rocks on the river islet (`postcard.js` `statues()`)
- Reference: Vietnamese nghê stone guardians (Huế imperial tombs and gates: seated, dog-like body, curled mane, pearl in the mouth); a Japanese stone lantern (tōrō). Shapes are by eye from descriptions and photos, not measured. No Chinese-style motifs used (art rules).
- A pair of nghê on stepped plinths either side of the stepping-stone path to the pavilion (facing the walker), two stone lanterns with a warm lit box, and three groups of tall standing rocks on the lawn. All merged per material (about 10 draw calls).
- Checked: close day view of the pair, and the islet from above at night. Not checked: sunset, the lantern glow at close range.

### 2026-12-13 (late): nghê guardians redone from photos and moved to the landing
- User: the first statues looked like poodles; research online and look at photos; move them. New rule written into `.claude/skills/threejs-hifi-polish/SKILL.md` (step 2) and `CLAUDE.md`: for everything built or changed, search online AND open real photos in the browser pane (3 or more angles), write down what was seen, compare the screenshot with them, and name the pages used.
- Photos viewed (Wikimedia Commons): Phổ Minh Temple granite guardian (Chua_Pho_Minh_Temple_044.jpg), Bắc Mã Temple painted nghê (Bac_Ma_Temple_detail_(3695183136).jpg), and the Category:Nghê page. Seen: upright sit, tall chest, straight front legs, big head with bulging eyes under a heavy brow, open mouth with teeth, fin-like ears, flame mane, ridged beard, spiral scrolls on shoulder and haunch, big clawed paws, a ball under one paw, flame tail.
- `postcard.js` `statues()`: rebuilt on those notes (upright body, open mouth, scrolls, ball, rounded mane tufts); the pair now stands one each side of the path where it leaves the landing, facing visitors who land; lanterns and rocks kept.
- Tried a Blender sculpt (headless, `/Applications/Blender.app`): the metaball and flame placement came out scattered and worse than the in-scene build, so it was dropped and the files removed. The Blender connector was not running (port 9876).
- Checked: day views of the pair at the landing and the old spot. Not checked: sunset and night after the move; the model is still simple next to the real carvings.

### 2026-12-13 (night): islet guardians rebuilt from the user's photo (marble guardian lion pair)
- Reference: the photo the user sent (pair of pale marble guardian lions on carved blocks). Seen: squat body, huge head, heavy brow, bulging eyes, flat wide nose, open mouth with teeth, curled tufts on the crown, rolled mane curls down both sides, chest collar with round medallions and a bell, thick front legs with big claws, one paw on a ball and the other on a cub, scroll relief on the plinth front. Guessed: proportions and the back/tail.
- `postcard.js` `nghe()`: rebuilt on those points, pale marble colour, carved plinth with spirals; the second statue is mirrored so the ball and cub swap sides. Still at the landing gate. Scaled 1.25.
- Checked: day close-up at the landing. Not checked: sunset and night. Still weak: the head is simple next to a real carving and the tufts are small.

### 2026-12-13 (late night): guardian lions sculpted in Blender from the user's reference sheet
- Reference: the user's photo sheet (front, 3/4, side, back of a marble guardian lion pair). Seen: upright tall pose, long straight front legs, smaller head with heavy brow, two curled horns, open snarl, carved collar with teardrop pendant, paw on a ball, rows of spiral curls down the back, flame tail, carved scroll plinth. Guessed: exact proportions; fine carving (pores, collar relief, ball lattice) is not modelled.
- `tools/nghe.py` (headless Blender: `/Applications/Blender.app/Contents/MacOS/Blender -b -P tools/nghe.py`, env `PREVIEW=1` renders, `EXPORT=path` writes glb): ellipsoids fused by voxel remesh, smoothed, light stone noise, then teeth, eyes, spiral curls, collar, ball, claws; decimated to ~14.8k triangles. Output `public/models/nghe.glb` (356 KB), one shared geometry for both statues.
- `postcard.js` `statues()`: loads the glb with GLTFLoader, plinth stays procedural, second statue mirrored, scale 0.95, at the landing gate.
- Checked: Blender renders from front, 3/4, back; day close views in the scene. Not checked: sunset and night. Weak: plinth has no scroll relief yet, no fine surface carving.

### 2026-12-13 (late night 2): plinth scroll carving
- `postcard.js` `nghe()`: the plinth now has a framed band of spirals joined by wave arcs on all four faces (as on the reference sheet's block). Checked: builds, no console errors, pair seen from the landing in day. Not checked up close (the spirals are small, about 7 cm tubes), and not at sunset or night. Weak: relief is raised rods, not carved depth.

### 2026-12-13 (night 3): statue detail pass
- `tools/nghe.py`: collar relief spirals, side-of-face scrolls, a pierced lattice ball (core plus four crossing rings, as on the reference sheet), stronger carving noise, marble veining baked into vertex colours (pale base, soft clouds, dark thin veins). Now ~15.7k triangles, glb ~0.4 MB. `postcard.js`: stone material uses the vertex colours; a paved pad under each plinth so the grass stops hiding the base.
- Checked live: day, sunset, night close views of the pair from the landing. Weak: still no real carved folds in the mane or brow (the forehead arcs I tried floated off the head and were removed); plinth relief still raised rods.

### 2026-12-14: river-front leftovers audit, statue brow and plinth relief
- Checked live at night: bridge-side bank (rail glow and lamps fine), SKY LED strip (fine), D-Joy courts (fine; the side courts look paler only because a plaza lamp lights them directly). Day and sunset of the islet pair were checked earlier.
- `tools/nghe.py`: forehead curls and eyebrow folds placed on the skull surface (an earlier version floated off the head). `public/models/nghe.glb` re-exported (16.3k triangles). `postcard.js`: scroll band now stands on a darker recessed panel so it reads as relief.
- Not done / unconfirmed: mane has no locks beyond curls; kite-lawn road flicker and the conical hat on a woman never reproduced; Opera residence back lot left plain (far field, on purpose); plinth recess not seen up close.

### 2026-12-14 (2): D-Joy playground night light
- User: the playground and plaza were too dark at night, then: no small lamp posts, just one or two big lights. `playground.js` `funPark()`: two tall (12 m) floodlight masts with three big warm lamp heads each at (212,226) and (246,224), each lighting a wide warm pool (r 30) over the paving, plus softer pools under the carousel, castle, rocket ride and drop tower. Checked: djoy night view from the castle side (much brighter, warm, simple). Not checked: day and sunset look of the masts.

### 2026-12-14 (3): river-front audit (Galleria to SKY LED), day, sunset, night
- Looked at: galleria, lawn, walk, quay, park (sunflowers), expo, skyled, river views and four river-side cameras along the bank (z 170, 300, 440, 540) in day and sunset; sunflowers, expo, skyled and river at night; D-Joy night. Findings: frontage, quay wall, lamps, rail, sunflower strip, exhibition center and SKY LED all hold up in all three lights. Weak: the wide mown lawn in front of SKY LED had only trees and a few flowers (flat green in the middle); the exhibition roof seen from above is a plain dark slab (far view, left); a few knee-high white pegs on the park lawn near the bridge landing that I could not trace to a source (left).
- Changed: `centralpark.js` flower drifts (one colour each, 32 to 45 big clumps) and shrub clumps spaced along the lawn in front of SKY LED (z 520 to 604). `far.js` same kind of drifts on the riverside lawn further south (z 600 to 905).
- Not checked closely: my later camera shots were disturbed by page interaction, so the new drifts were seen only from the air.

### 2026-12-14 (4): SKY LED lawn readable from far, exhibition roof
- User screenshot: from a distance the lawn in front of SKY LED was flat green; detail only showed close up. Cause: my flower clumps and shrubs are small 3D instances that thin out beyond about 60 m. `centralpark.js`: painted flat beds (leaf mass plus pink, yellow or white flower dots, 10 m wide) under each of about 12 drifts in two rows (z 534 to 608, none over the sunflowers), plus 90 soft colour patches (sun-dried, deep, fresh green, opacity 0.6) over the lawn, so both read from the drone view. 3D clumps made a little smaller (1.2 to 1.8) so no glowing yellow balls.
- `exhibition.js`: roof from above is no longer a bare slab: green roof-garden band between the panel fields, pale parapet round the edge, expansion joints and a row of small plant units.
- Checked: skyled river camera and the expo roof camera in day. Not checked: sunset and night of the new beds and roof; knee-high white pegs on the park lawn still untraced (look deliberate).

### 2026-12-14 (5): leftovers on the river front
- White knee-high pegs on the bridge-landing park lawn: traced to the glowing path bollards in `tallposts.js` (plain white cylinders by day). Rebuilt as a dark bronze-green post on a round foot with a pale collar and a small warm lens on top (lens glows at night, halo smaller). Checked in day from the lawn: no more white pegs.
- Lion manes: tried carved flame locks in `tools/nghe.py` (tapered ribbons). They floated off the body as thin wires and looked worse than the curls, so they were removed. The mane stays curls and ellipsoid masses; `nghe.glb` unchanged. Still weak: no carved locks.
- Lawn beds at eye level (SKY LED lawn): checked in day, beds and patches read well.
- Not checked: bollards at sunset and night.

### 2026-12-14 (6): bridge name boards removed
- User: the blue "CẦU BA SON / Sông Sài Gòn" board on the bridge deck must go. Removed both boards (one at each end of the deck) from `bridge.js`. Build passes; the full check was not rerun for this small removal.

### 2026-12-14 (7): Glass House bell house restored to the earlier version
- User: the newer bell house (brown timber, tiled upturned roof) in the Glass House garden is worse than the one before it. Restored `src/city/pavilion.js` from commit 07aaab4 (red lacquer columns, painted beams, gold-edged curved roof, bronze bell, lanterns, two stone lamps). Same exports, so `garden.js` needed no change. The version it replaces is kept at `tmp/pavilion.current.js`.
- Art note: this version is red and Chinese-looking, which `docs/ART_DIRECTION.md` says to avoid; restored because the user chose it.
- Checked: "Bell pavilion" view in day. Not checked: sunset and night close-ups.

### 2026-12-14 (8): river island and bridge audit
- Reference: VnExpress photo story on the Ba Son bridge lighting (Jan 2025): arched 113 m tower leaning toward Thủ Thiêm, cable-stayed, six lanes, colour-changing LED on cables and tower, tall gooseneck deck lamps. No real islet exists there (the island is a stylised foreground), so it is judged by the project's own style.
- Looked at: island in day, sunset and night (high and low cameras); bridge from the river in day and night, from the deck in day and sunset, tower base from the river in day.
- Findings: the bridge holds up in all three lights (arch, cable fan, tower base with striped fender, lit cables at night). The island's canopies look chunky from the air (the pond's alpha-tested leaf quads); I tried alpha-to-coverage and saw no change, so it was reverted. The island was nearly dark at night.
- Changed: `postcard.js` warm night light pools and halos at both stone lanterns, the pavilion and the lion gate (`lightPools`, night only).
- Mistake and recovery: I ran `git checkout src/pond/environment.js` to revert the leaf test and it also threw away this session's earlier uncommitted island edits (the `site` hook). I replayed those two edits from the transcript; the island renders as before.
- Still weak: island canopies look chunky from the air; pavilion lantern is small.

### 2026-12-14 (9): island leftovers
- `pond/environment.js` `tree(dens = 1)`: same canopy cover from more, smaller leaves; the pond keeps 1. The islet uses `tree(2.4)` and its bushes use 150 leaves of 0.29 (was 90 of 0.38), so the canopy no longer looks blocky from the air.
- `postcard.js`: island pavilion lantern made bigger and brighter (scale 1.8, emissive 2.0, wider cap); it now glows clearly at night.
- Checked: island from the air in day (canopy), pavilion at night, lions and plinths close in day, Glass House bell house at sunset and night. Not checked: island canopy at sunset and night from the air; fps in a real window (extra leaves are instanced: about 20k quads on the big tree).
- Still weak: lion manes have curls only (carved locks failed earlier); plinth carving is not very visible from the walking angle.

### 2026-12-14 (10): lion manes carved, plinth carving bolder
- Reference (modeler agent, photos reference only): grey stone lion side view (rows of tongue-shaped grooved locks sweeping back and down, tips rolling into knobs), white marble lion back view (crown curls then broad wavy locks), Vietnamese marble nghê 3/4 (flame locks with outward tips), Chinese guardian lion grid for proportions.
- `tools/nghe.py` and `public/models/nghe.glb` (modeler, Opus): flame-shaped locks traced over the fused body surface with a groove and spiral tip each, pushed out about 5.5 cm so they are part of the stone (nothing floats); lower back ball rows replaced by a smooth pad; crown, shoulder and forehead curls, collar, ball and horns kept. 20,040 tris (was 16,314). Old model at `tmp/nghe.before.glb`. Debug env vars `CLOSE`, `RD`, `KEEP`.
- `postcard.js`: plinth block taller (0.46), larger recessed panel, thicker spirals and wave arcs, lions lifted to match.
- Checked: 3/4 front and side views in day in the browser (locks read as curled carved locks, attached). Agent also checked back, sunset and night 3/4. Weak (agent and me): lower side mane behind the shoulder is lumpy; lock grooves are subtle in flat light; triangle facets visible when very close; a smooth band between crown curls and back fan; lock rows and tip directions are guessed.

## 2026-12-14 (11) Mane clean-up, ramp opening, island checks
- Reference: earlier lion sheet and Ba Son bridge photos (VnExpress); the ramp-to-main-bridge junction as the user marked it in the Postcard and River views.
- `tools/nghe.py` + `public/models/nghe.glb` (21.2k tris): lowest two lock rows stay near the spine and are shorter (no lumpy side tufts), furrows wider and deeper (0.020 wide, 62% of height) so they read at night, RATIO 0.13.
- `src/city/bridge.js`: the barrier (rails, kerb, posts, edge lights) is opened where each side ramp turns into the main bridge (17 m on the edge facing the junction, on both decks) so traffic flows across.
- Checked: `npm run check` passes (no console errors, 33 screenshots); island canopy from the air at sunset and night looks full; ramp junction in day from the air.
- Not measured: fps in a real window (the browser pane was hidden, so rAF was throttled; headless drone 32-44 fps, bird 23-30). Still weak: the lower side mane is only partly smoother, grooves are subtle in flat light; opening checked in day only.

## 2026-12-14 (12) Ramp junction fence redone
- What was wrong (user screenshot): the first opening took the wrong edge, left the main deck's raised footpath, kerb and white edge beam running through the gap (a wedge across the lanes), and the rail stopped in mid-air.
- `src/city/bridge.js`: the edge that faces the main deck (nearest main centreline, within 42 m of the junction, was 17) now has no rail, kerb, footpath or edge beam; asphalt runs flush across it, and the rail ends in a stout terminal post. The river-side edge keeps its full rail.
- Checked: bridge/river/postcard/drone in day from the air. Not checked at sunset or night.
- Follow-up: the first 17 m left half of the facing-side rail ending in a post across the lane; opening lengthened to 42 m. Checked from the air in day.
- Fix 3: 42 m removed too much rail. The opening now follows the road: the ramp's inner edge opens only within 10 m of the main deck edge, the main deck edge only within 12 m of the ramp lanes (was a fixed 17/42 m round a point). Checked top-down and from the air in day.
- Fix 4: user showed an open corner with a drop and no rail. Opening cut to where the decks touch: ramp edge within 1.5 m of the main deck edge, main edge within 5.5 m of the ramp centreline; rails restored elsewhere. Not matched to the user's exact low camera.
- Fix 5: one rail block was still missing on the river-side edge between the ramp rail end and the main deck rail (about 4 m, bare kerb over a drop). Main-deck opening width 5.5 -> 3.2 m; river-side rail is now continuous. Checked from the air and top-down in day.
- Fix 6: the ramp's own (front) inner fence now stops 3 blocks sooner, where it meets the main bridge's fence, so the two no longer run side by side. Checked from above in day; not matched to the user's exact low view.
- Fix 7 (replaces fix 6): user said the 3 blocks come off the REAR fence, not the front. Ramp's front fence restored; the main bridge's ramp-side fence stops 3 blocks sooner at the upstream end of the opening (the river-side end stays closed). Checked top-down in day only.
- Fix 8: user said the rear cut was slightly too long; restored one block (rear fence now stops 2 blocks sooner, was 3).
- Fix 9: user asked for a little more fence on both: rear fence cut 2 -> 1 block, and the ramp's front fence gets one block back at the open end.

## 2026-12-14 (13) Saigon Marina IFC tower and its park lawn
- Reference: VnExpress "Marina Central Tower: new symbol in HCMC center" (Masterise render: slender 55-floor glass shaft, stepped sky-garden floors 36-44, five-storey podium, park at the foot, trees, white sculptural canopies) and Tuổi Trẻ inauguration photo (Aug 2025: dark glass shaft, band of staggered pale floor plates, stepped cascading podium terraces, large lawn at the foot). Guessed: where individual trees stand.
- Audit: the tower shaft, terrace band, LED skin and fireworks already match; user said it is mostly good, so the shaft, colours and LED were left alone. The weak part was the lawn in front: large and flat, few trees.
- `src/city/marina.js` `front()`: shade trees and young trees in loose groups along the two cross paths and the lawn edges (kept clear of the parterre, brick house and pavilions), and eleven timber benches facing the lawn along the podium path.
- Checked: river view from the air in day and night. Not checked: sunset, eye level, fps in a real window. Still weak (not done): the parterre is a flat texture, no musical fountain (press says there is one; position unknown), the white tree-canopy sculptures from the render are not built.

## 2026-12-14 (14) Marina tower base, glass skirt and parterre
- Reference: same VnExpress render and Tuổi Trẻ photo as entry 13 (planted cascading podium terraces; lawn at the foot). Guessed: exact planting.
- `src/city/marina.js`: leafy shrubs (a few in magenta bloom) on the edge and side strips of the four podium terraces (instanced, no shadows); the glass skirt gets a pale steel frame (edge rails, 7 mullions, 3 transoms) so it reads as a glazed canopy; the diamond parterre gets real flower clumps, one colour per ring, in the same ring order as the painted texture.
- Checked: river view from the air in day, sunset and night; `npm run check` stage, river, drone, bird in all lights. Not checked: eye level, real-window fps. Still weak: no musical fountain, no white canopy sculptures, sky-garden ledges high on the shaft are plain.

## 2026-12-14 (15) Marina tower: fountain and sky-garden edges
- Reference: Tuổi Trẻ (Aug 2025): "a modern musical fountain plaza" and the stepped planted floors; VnExpress render. Guessed: the fountain's exact spot (between the podium path and the granite steps, local x 43.8) and its jet pattern.
- `src/city/marina.js`: round stone fountain basin with teal water, 14 arching jets that meet over the middle plus a tall centre jet (animated streaks, shader like poolwater.js), cyan light pool at night; low planted edge on the nine projecting sky-garden ledges (about 600 instanced shrubs, no shadows).
- Checked: river view from the air in day and night; `npm run check` stage, river, drone, bird in all lights. Not built on purpose: the white tree-shaped canopy sculptures from the render (one render only, would be a pure guess). Not checked: eye level, real-window fps; the jets do not follow music.

## 2026-12-14 (16) Marina tower: eye-level audit and night podium
- Reference: same as entries 13-15. Audit at eye level in day and night: the terraces, shrubs, fountain, benches and parterre read well; the weak part was the podium at night (dark tiers, only sparse white window blobs).
- `src/city/marina.js`: warm soffit light line under the front edge of each of the four terraces and a warm line in the planting at the back of each tier.
- Checked: eye level day and night, `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: sunset at eye level, real-window fps. Still weak: some lit windows in the shared window system are blown-out white (left alone, the user likes the night look); white canopy sculptures not built (guess).

## 2026-12-14 (17) Marina tower: tree through the glass skirt
- Audit from the west side at eye level in day: a street tree stood just behind the glass skirt and its crown poked through the glass; three more stood on the tower's own footprint.
- `src/city/treefix.js`: four more spots switched off ([-160.4,-203.9], [-159.7,-211.8], [-153.5,-208.2], [-155.9,-215.9]), using the project's existing tree-removal list.
- Checked: west eye-level view in day; `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: the same corner at sunset and night.

## 2026-12-14 (18) Marina plaza: people walk
- User: the people in the tower plaza were frozen. Cause: `marinaPeople` placed everyone as a fixed matrix, and the 'walk' pose was a frozen mid-stride.
- `src/city/marina.js`: static 'walk' people now stand (same random draws, so nobody else moves); 19 strollers walk back and forth along the quay walk (5), the podium path (4), the two lawn cross paths (3+3) and across the striped paving (4), facing the way they go, at 0.8-1.35 m/s, using the shared crowd's moving-person hook.
- Checked: two screenshots 5 s apart in the river view (walkers had moved); `npm run check` stage, river, drone, postcard in all lights. Not checked: sunset and night close-ups of the walkers; walkers do not step around each other or the benches.
- (18b) User: lag and a crowd at the metro entrance. Standing people cut from 52 to about 20 (paving 12, steps and quay 8) and strollers from 19 to 14, so there are about 34 people in the plaza instead of 52. Checked: river eye-level view in day (no crowd), `npm run check` stage, river, drone, postcard.

## 2026-12-14 (19) Marina front: the two weakest buildings rebuilt
- Reference: the user's screenshots and the earlier Ba Son brick building notes; no new photo (guess: window and roof details).
- Weak: the blue-roof pavilion was a white box under a flat blue slab; the red-brick Ba Son house had flat slab roofs and no windows.
- `src/city/marina.js`: new `hip()` hipped-roof helper. Pavilion: glazed room on a stone plinth, white mullions and rails, blue hipped roof with a lantern, counter, two tables, planters with shrubs, warm floor and shelf glow at night. Brick house: clay-tile hipped roof, two chimneys, plinth, string course, six arched windows with white frames and sills, a pedimented door (the pilaster in front of it removed), small upper windows, lit windows at night.
- Checked: both from eye level in day, the house and pavilion at night; `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: sunset close-ups, the granite steps (still plain slabs).

## 2026-12-14 (20) Marina parterre: tree in the bed, hedge
- User screenshot from the quay. Errors found: a street tree standing in the middle of the flower bed; the box hedge round the bed read as a plain dark-green wall.
- `src/city/treefix.js`: the tree at [-87,-201.8] switched off. `src/city/marina.js`: about 105 clipped shrubs along the hedge (instanced, no shadows) so it reads as a hedge.
- Checked: the user's quay view in day; `npm run check` stage, river, drone, postcard in all lights. Not checked: the long steel rail near the white pavilion the user's screenshot shows (it looked like the normal quay railing; not changed), sunset and night close-ups of the hedge.

## 2026-12-14 (21) Marina lawn: granite steps rebuilt
- Weak: five plain stacked slabs across the lawn.
- `src/city/marina.js`: dark risers, pale treads, a proud nosing and cut joints every 4 m on each of the five steps; a back wall with coping on the top terrace; two steel handrails (rail and posts) dividing the flight in three; granite planters with clipped shrubs at both ends. Sizes unchanged, so nothing else moved.
- Checked: aerial view in day; `npm run check` stage, river, drone, postcard in all lights. Not checked: sunset and night close-ups, eye level (trees block the near angles).

## 2026-12-14 (22) Marina parterre floating over the river, steps terrace
- User screenshot: the flower garden stuck out over the river wall ("floating in the air") and people walked through its hedge. Cause: the parterre was 30 m wide (x 51-81), the lawn ends at x 77 and the quay walk runs at x 76.
- `src/city/marina.js`: the whole parterre (bed, flowers, hedge, hedge shrubs) scaled to 0.46 so it sits between the granite steps and the quay walk (x 59-73); the quay strollers no longer cross it. Steps: warmer granite colours; the top terrace now has a clipped shrub strip with pink and white flower drifts along the back wall and five timber benches facing the river.
- Checked: river view from the water and an aerial of the whole front in day; `npm run check` stage, river, drone, postcard in all lights. Not checked: sunset and night close-ups. The parterre is now much smaller than the first design (a guess either way).

## 2026-12-14 (23) Marina fountain rebuilt, trees standing inside things
- Reference (looked at, Wikimedia Commons): Margaret Island musical fountain, Budapest (wide shallow round basin, low rim, jets in rings under a tall centre column, pale paving round it, coloured light at night); Republic Square fountains, Yerevan (basin flush with the paving, many thin white columns of different heights); Fountains in Ho Chi Minh City category (only jar fountains, not usable). Tower coverage (VnExpress, Masterise) only says "musical fountain plaza", no photo. Guessed: the spot and the jet pattern.
- `src/city/marina.js`: fountain rebuilt: a paved disc (r 5.4) with inlaid rings and radial joints, a low rim, clear teal water, a tall centre column, six columns round it, 12 and 16 arching jets and a ring of 24 low sprays (tapering shapes, animated streaks), ripple rings where they land, sunk lights; the night glow cut so it no longer blows out. Cost: a few merged meshes.
- `src/city/treefix.js`: found by a scan of tree positions against the footprints of the buildings and beds: 12 street trees standing inside the parterre, the white pavilion, the blue pavilion, the glass skirt and on the steps' end planter, switched off. A second scan finds none left in those places.
- Checked: day and night eye views of the fountain, aerial of the lawn; `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: sunset close-up of the fountain; the jets do not follow music.

## 2026-12-14 (24) Marina fountain redone from real photos (second pass)
- Reference, actually opened at 1280 px and compared: Wikimedia Commons Budapest_fontanna_muzyczna_01, _03, _07 (Margaret Island musical fountain, day and dusk). Saw: wide shallow two-tier basin, thick pale slab coping, one thick white centre column, soft fan plumes, thick arcs thrown outward, foam at jet feet, violet light at dusk. My first version had a tiny basin and thin wire jets.
- `src/city/marina.js`: two-tier basin with 28 coping slabs and a raised inner pool, thick tapering centre column plus inner column, 8 + 10 fan plumes, 14 thick outward arcs, 28 rim sprays, foam discs and ripples, violet sunk lights at night.
- Guessed: position and layout at Marina. Still weak: fan plumes look a bit like cups from close up; the jets do not follow music; the real basin is far bigger than the gap on the lawn allows.

## 2026-12-14 (25) Tidy pass: Marina towers and front (skill 1-scene-tidy)
- Scope: x -240..-50, z -300..-110 (lead tower, apartment towers 2-4, park in front). Scans (browser pane): tree spacing (2.4 m), trees inside tower footprints, trees within 3 m of the pavilions, brick house, fountain, parterre, steps.
- Found and fixed (treefix.js spots): 10 trees standing inside apartment tower 4 (a row of the 183-instance south planting passing through it), 4 trees inside the lead tower's front corner (one grew out of the terrace wall), 6 trees touching or inside the white pavilion, blue pavilion and brick house footprints.
- Fine, left: 2 close pairs (1.8 m) at the far south edge, part of that same south planting; the steps end-planter shrubs; trees about 3 m from the pavilions.
- After: footprint scan returns 0 hits. Checked eye view of the lead tower base and aerial of the front in day; npm run check stage, river, drone, postcard in all lights. Not checked: sunset close-ups; road cover scan (the Marina area is outside the old map roads); the fix is by spot list, not a rule in the planting code, because the source of the trees is the shared south planting.

## 2026-12-14 (26) Polish pass on Marina front: floating fairy lights
- Looked at the white quay pavilion and the lawn from eye level in day. Found: ~15 cream balls floating in mid-air next to the pavilion (night fairy lights in `marina.js` wrapped round trees that the tidy pass had switched off, and visible as beads by day).
- Fix: `treefix.js` exports `treeRemoved(x, z)`; the fairy-light `wrap()` in `marina.js` skips any tree that is switched off; the bulbs are smaller (r 0.09). 
- Reference: searched for a real photo of a white pavilion in the Grand Marina / La Sen park (Masterise, VnExpress, Newtecons pages): none found, so the white pavilion (two-tier white roof on four posts) is still my guess from the user's earlier photo and was NOT rebuilt. Need a photo from the user.
- Checked: eye-level day view of the pavilion (balls gone); npm run check stage, river, drone, postcard all lights. Not checked: night view of the fairy lights after the change.

## 2026-12-14 (27) Marina quay: white pavilion canopy, lamp posts, bollards (1-hifi-polish)
- Reference, opened large on Wikimedia Commons: Boat_Quay_11.JPG (white tensile sail canopies peaking to a mast with concave sides; dark multi-lantern lamp post; low planted beds) and Coleman_Bridge_2.JPG (dark tapered iron lamp post, flared base, collars, curved arms with lantern heads), Singapore street-lights category. No photo of the real Marina pavilion exists online, so its position and footprint stay as before; only its roof and the street furniture follow the references.
- `src/city/marina.js`: white pavilion roof replaced by a sagging fabric canopy (custom 18x14 grid surface, concave sides, drooping edges, peak 7.2 m), mast with finial, corner stays; promenade lamp posts rebuilt (flared base, collars, tapered pole, two curved arms with lantern roofs and glowing glass); bollards got a pale reflective band and a cap.
- Checked: eye-level day and night views of the pavilion, lamp and bollards; npm run check stage, river, drone, postcard in all lights. Not checked: sunset close-up. Still weak: quay railing (thin posts and rail), the stage speaker stacks, white pavilion furniture is plain.

## 2026-12-14 (28) Marina quay railing and granite seats (1-hifi-polish)
- Reference: Wikimedia Commons 2011-12-17_Singapore_11.JPG (Boat Quay promenade: stainless railing with round posts, top handrail, thin horizontal rods; dark granite block seats), plus the two photos from entry (27).
- `src/city/marina.js`: quay railing rebuilt: round stainless posts with base plates and ball caps every 3 m, a 4 cm top handrail and three 1.4 cm rods; dark granite block seats along the rail every 18 m.
- Checked: eye-level day view; npm run check stage, river, drone, postcard in all lights. Not checked: sunset and night close-ups of the railing. Still weak: Riverstage speaker stacks (a different place), white pavilion furniture, people on the quay.

## 2026-12-14 (29) Fountain jets and white pavilion furniture (1-hifi-polish)
- Reference: same Margaret Island photos as (24) (the fan plumes there are soft sprays, not solid cups) and the Boat Quay photo (tables and white chairs under the canopy).
- `src/city/marina.js`: the 18 cup-like fan plumes replaced by 18 nozzle bouquets of thin arcs (6 to 7 each); basin water more saturated turquoise; coping and slabs warmer sandstone; three café tables (coral cloth, steel pedestal) with 12 white chairs under the white canopy.
- Checked: eye-level day views of the fountain and the pavilion; npm run check stage, river, drone, postcard all lights. Not checked: fountain at night after the change, sunset. Still weak: Riverstage speaker stacks (a different place), people on the quay.

## 2026-12-14 (30) Deeper pass: parterre planters, fountain benches, violet night jets (1-hifi-polish)
- Reference: Margaret Island photos 01, 03, 07 (dusk photo 07: jets lit violet and pink, dim surroundings; stone coping), Yerevan Republic Square (stone benches round the plaza), Boat Quay photos.
- `src/city/marina.js`: the four flat painted orange discs of the parterre removed from the texture and replaced by four raised round stone planters (rim, dark soil, clipped shrub, ring of yellow and red flower clumps); two curved sandstone benches (6 blocks each) on the fountain paving; fountain jets now tint violet and pink at night (shader uses MOOD.uNight, alpha cut 40%), foam discs dimmer, so the jets no longer blow out to white.
- Checked: sunset aerial, night eye view, day aerial and eye view; npm run check stage, river, drone, bird, postcard in all lights. Not checked: fountain at sunset close-up. Still weak: Riverstage speaker stacks (a different place), steps are a large plain field, people on the quay.

## 2026-12-14 (31) Fountain water was hidden: fixed; steps and speakers (1-hifi-polish)
- Bug found from the user's sunset screenshot: the fountain basin showed no water. The stone wall of the basin is a solid cylinder whose top (y 0.56) sat above the water disc (y 0.52 to 0.54), so it covered the water. Water, inner pool, glow ring, foam, ripples, jet landing points and the bouquet bases were all raised above the wall (outer water y 0.585, inner 0.725, jets start 0.76). The basin now shows clear turquoise water with ripples in day, sunset and night.
- Granite steps: a warm LED line under each of the five nosings (on at night) and a darker granite band inlaid down the middle of each tread.
- Stage speakers: the four delay stacks per side got a grille face, two woofer cones with dust caps and corner fittings; the line-array cabinets got three grille ribs each. No reference photo was found (Wikimedia search for line arrays returned nothing usable), so these are general-knowledge detail, not copied from a photo.
- Reference for the water and jets: Margaret Island photos 01, 03, 07 (as in entries 24 and 30).
- Checked: day close-up of the basin, night aerial of the whole front; npm run check stage, river, drone, bird, postcard in all lights. Not checked: sunset close-up after the water fix; the speakers at eye level. Still weak: people on the quay, the stage itself (Riverstage place).

## 2026-12-14 (32) Speaker hangs rebuilt from Google Images photos; skill updated
- Reference (Google Images, opened large): a Facebook post by Beta Three Audio (curved flown array with sub cabinets at the top), the ElectronicsHub by Alibaba.com 4-way line array guide (arrays hung from a truss), Q-SYS flown vs floor-stack page, and delay tower photos. Seen: wide short trapezoid cabinets, J-curve fan, subs on top, rigging frame, hoist chains, dark grille with slot rows, black cables. Guess: exact cabinet sizes.
- `src/city/marina.js`: each stage-side hang is now rigging frame + chains + 3 deeper sub cabinets with ports + 12 cabinets that fan in a J-curve, with grille plates, slot rows, corner rigging strips and cables.
- `.claude/skills/1-hifi-polish/SKILL.md` and `references/research.md`: added the Google Images research method.

## 2026-12-14 (33) Steps with seating and planters; glowing floor slab removed (1-hifi-polish)
- Reference (Google Images, opened large): Shutterstock "sunlit urban plaza staircase" (staggered terraces, timber bench blocks and planter boxes set into the flight, thin black rails), Chief Bricks granite steps (LED line under the nosing), Wuhan MixC terraced steps (planting pockets).
- `src/city/marina.js`: six timber bench blocks on the lower treads and four stone planter boxes with clipped shrubs on the higher treads, set into the granite flight, away from the handrails.
- Found at sunset eye level: a 3 x 3 m glowing slab on the floor under the white pavilion (a leftover floor glow part). Removed; the canopy underside glow stays.
- Checked: day aerial of the steps; sunset eye view of the pavilion and quay; npm run check stage, river, drone, bird, postcard in all lights. Not checked: steps at night close up. Still weak: quay people are the same shared figure models; plain square pavilion posts.

## 2026-12-14 (34) Stage frame rebuilt as aluminium box truss (1-hifi-polish)
- Reference (Google Images, opened large): Guangzhou Meile aluminium portable LED-screen truss (Made-in-China), Made-in-China outdoor concert line array stage, Shutterstock stage truss banner. Seen: silver square-section chords with zigzag diagonals, base plates and angled leg stays, roof beams around the edge, cross trusses carrying lights. Guess: the 0.9 m post and 1.1 m beam sizes.
- `src/city/marina.js`: the four solid black posts, the solid black roof slab and its edge beams are replaced by a `lattice()` helper (four chords + diagonals, rods merged into the steel mesh): 4 posts with base plates and leg stays, 4 roof beams, 7 cross trusses. The roof panel and spot-light bars stay.
- Checked: day aerial and close view of the stage; npm run check stage, river, drone, bird, postcard in all lights. Not checked: the stage at night close up. Still weak: large plain lawn stretches east of the stage, blue pavilion roof is a flat blue.

## 2026-12-14 (35) Blue pavilion roof and lawn flower beds (1-hifi-polish)
- Reference: the blue glazed-tile hip roofs seen in earlier entries (guess for tile courses and cream caps; no new photos opened for this roof). The lawn planting follows the Glass House recipe (one colour per bed, packed drifts, low kerb).
- `src/city/marina.js`: blue pavilion roof gets six tile courses on each slope, cream hip and ridge caps and a gold finial; four single-colour flower beds (pink, white, yellow, coral) with stone kerbs, soil and a clipped shrub row, on the plain grass strip between the podium path and the granite steps. The strip was chosen by a numeric scan of all instanced objects in the lawn (4 m grid), so no bed sits on a tree or prop.
- Checked: day aerial of the beds and roof, close views of the roof; npm run check stage, river, drone, bird, postcard in all lights. Not checked: beds at sunset and night close up; the end-slope tile courses (hidden behind a tree in the views I took). Still weak: wide plain grass to the north of the steps, white pavilion posts are plain squares.

## 2026-12-14 (36) White pavilion posts and domes, kerbed beds, north lavender bed (1-hifi-polish)
- Reference: Google Images hit a CAPTCHA (not solved); used Wikimedia Commons instead: Category "Structures with tent-roofs", Ver-o-Peso Market tensile structures: Ver_o_peso_-_panoramio_(6).jpg and Mercado-02.jpg. Seen: thick round grey steel posts with collars, a dome cap ring at each membrane peak, hemmed edges. Guess: post and collar sizes.
- `src/city/marina.js`: the four square posts of the white pavilion are now round steel tubes with base plates, two collars and head brackets; a dome cap ring sits under the mast finial. The five flower beds were half buried in the lawn (lawn top is y 0.18): kerbs, soil and flowers raised above it and flowers packed tighter, so each bed now reads as a kerbed single-colour bed. New lavender bed (7 x 9 m) with a clipped shrub rim and two timber benches on the empty north lawn, placed by scan away from two real trees and the road.
- Checked: day views of the pavilion, the north bed (top and angled) and the fountain beds; npm run check stage, river, drone, bird, postcard in all lights. Not checked: beds and pavilion posts at sunset and night close up. Still weak: wide grass further north of the lavender bed; pavilion membrane edge has no visible hem or cable.

## 2026-12-14 (37) Fireworks barges and jetty rebuilt from photos (1-hifi-polish)
- Reference: Google was blocked by a CAPTCHA (not solved), so Bing Images: Flickr "7-2-11 Marquette fireworks platform. Mortars on barge" (timber-framed racks of green fibre tubes in two rows either side of a central aisle, yellow cable, yellow control cabin at the stern), Getty Images (Bloomberg) Sydney harbour mortar racks (low timber crates of tan and orange tubes on a flat pale deck with painted lines). Guess: exact tube diameters and rack sizes.
- `src/city/marina.js`: the 27 tall, black, outward-leaning tubes per barge are replaced by 16 timber-framed racks of nine coloured tubes (green, tan, orange; two heights) with open dark mouths, firing cables along the aisle, orange firing boxes, a yellow control cabin with window strip, yellow safety lines, and five tyre fenders on each hull side. Jetty: dark plank joints every 0.55 m, pile caps and a wet band, cross braces between piles, two bollards on the end.
- Checked: day close-up of the barge, day view along the jetty; npm run check stage, river, drone, bird, postcard in all lights. Not checked: the fireworks barges at night close up (rockets still launch from the same points). Still weak: barge hull is a plain box; no rail or ropes on the barge.

## 2026-12-14 (38) Barge hulls, pavilion hem, five more kerbed beds (1-hifi-polish)
- Reference (Bing Images, opened large): TurboSquid "3D industrial flat deck barge blue" (painted hull, rounded bow, deck-edge strake, slim rail posts with wire rails, twin bollards on plates, tyres hung on chains), Dredge Brokers "work barges" photo (raked ends, bollards on pads, deck plates). Ver-o-Peso Market (Wikimedia Commons) for the hemmed membrane edge. Guess: rail post spacing, bollard sizes.
- `src/city/marina.js`: barge hulls painted navy blue, with a deck-edge rubbing strake, twin bollards on plates at the four corners, a slim two-wire rail on posts every 2.75 m, and chains that hang the tyre fenders. White pavilion: a hem cable follows the whole drooping edge of the sail. Five more single-colour kerbed beds (violet, orange, white on the north strip; pink, yellow on the south strip) continue the line of the first four on the strip between the podium path and the granite steps.
- Checked: day close-up of the barge, day views of the pavilion and the north strip; npm run check stage, river, drone, bird, postcard in all lights. Not checked: barges at night close up, beds at sunset/night. Still weak: the land north of the park plot is generic ground, outside the park scope; barge bow is a simple wedge.

## 2026-12-14 (39) Tree tidy around the Marina and the stage, front-fill speakers (1-scene-tidy)
- Scan: tree spacing and "what stands under a structure" (ray from 80 m, hit above 1 m) over x -300..-60, z -330..-80 (350 trunks).
- Errors found and fixed: two trees on the stage's front step and against the line-array hang (the user's screenshot), five trees under or inside the lead tower and its podium, four under other buildings, five doubled trunks 1 to 2 m apart, five doubled trunks 0.6 m apart on the west strip. All 21 added to `SPOTS` in `src/city/treefix.js`. Fine, left alone: the long rows of street trees at about 1.8 m (a planned avenue ring), and trees under flyovers.
- Stage front-fill speakers floated 0.4 m above the step: lowered onto it and given a grille plate and cone (`src/city/marina.js`).
- Checked: scan before and after, day view of the park; `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: the west strip and tower-podium trees by eye at sunset and night. Still untidy: trees on the far west avenue ring are closer than 2.4 m by design.

## 2026-12-14 (40) Barge bow and stern, night and sunset checks (1-hifi-polish)
- Reference: same Bing Images flat-deck barge photos as (38): raked plate ends, fender strip at the nose.
- `src/city/marina.js`: both ends of each launch barge are now raked blue plates with a deck-colour cap and a black fender strip, instead of square box ends.
- Checked: barge close-ups at night and sunset (racks, rails, fenders, bollards read well, lights fine), bow from the river at sunset; `npm run check` stage, river, drone, bird, postcard in all lights. Not checked: blue-roof end slopes (hidden by trees from every reachable angle). Still weak: hull is flat-bottomed, no rope coils.

## 2026-12-14 (41) Stage view lane cleared, lag measurement (1-scene-tidy)
- User: trees in front of the stage cover the screen. Removed the seven trees standing between the river promenade and the stage in the lane |z| < 22 m (site frame, x 15 to 36): added to `SPOTS` in `src/city/treefix.js`. Checked from the river view at sunset: the whole screen and truss now show.
- Lag: measured in the browser pane at the tower eye-level view (sunset). About 37 to 45 fps; hiding the whole `marina` group changed nothing measurable (45/41 with it, 33/41 without), and the group is only 544k of about 22M triangles in view range. So the Marina is not the cause. The cost is scene-wide: the crowd (about 420 instanced people meshes, 1,044 triangles each, shadow casting, never frustum culled) and the dense city; pixel ratio 2 doubles pixel cost. Not changed yet.
- Checked: `npm run check` stage, river, drone, bird, postcard, all lights.

## 2026-12-14 (42) Lag pass, lamp posts and tree thinning (1-scene-tidy)
- Lag: far people (the 'lo' detail meshes, about 420 instanced meshes) no longer cast shadows into the shadow map, they keep the soft blob shadow (`src/city/people.js`); pixel ratio capped at 1.5 instead of 2 (`src/city/main.js`). Pane fps at the tower view stayed in the 31 to 38 range in a noisy pane; headless numbers in the check below. Nothing proven faster yet on the user's own screen.
- Marina river edge (`src/city/marina.js`): big double-arm lamp posts every 12 m (was 18), river bollards every 19 m (was 6), path lamp bollards every 18 m (was 9); benches kept at 18 m in their own loop.
- Thủ Thiêm bank (`src/city/bank.js`): a tall road-style lamp every 30 m now leans over the walk; the small park lamps along the walk are one in three and not within 9 m of a tall one; the young street trees skip 40% of spots (was 15%) and the tree belt skips 42 to 45% (was 25 to 30%), using the same random draws so other placements stay put.
- Not checked: the new bank lamps and thinned trees from the café side at night. Still weak: lag not measured on a real window.

## 2026-12-14 (43) Floating things grounded, gate board removed, quay walls (1-hifi-polish)
- Reference: same Bing/Wikimedia pages as earlier entries (Boat Quay railing and quay photos; flown vs ground-stacked arrays). User screenshots pointed at the faults.
- `src/city/marina.js`: (1) the café pavilion's raised cream plate (it floated 0.2 m over the lawn and read as a platform) is flush warm-granite paving now, post base plates lowered to match; (2) the two 15 m LED columns started 1.5 m above the lawn: they now stand on the ground with a steel base plate; (3) each line-array hang gets a ground stack of sub cabinets under it so it touches the ground; (4) the 'GA BA SON / GATE n' sign board over the two metro gates is gone; (5) both quay walls (main Marina quay and the park under the bridge) are coursed granite with joints, a wet band, a pale lip and mooring rings; the park's river steps have darker wet treads and stone cheek walls. (6) Also this session: big double lamps every 12 m on the Marina river edge, bollards thinned; bank lamps and trees thinned (entry 42).
- Checked: day views of the quay wall, steps, columns and arrays, café floor; `npm run check` stage, river, drone, bird, postcard. Not checked: the gate entrances without the sign at sunset, the new quay joints at night.

## 2026-12-14 (44) Marina walk-through: floating quay plate, lamp in the pavilion, people on beds (1-hifi-polish + 1-scene-tidy)
- Floating plate: the lead-frame quay walk was 5 m wide at x 76 and hung about 3 m out past the quay wall over the water (found by ray from above at x 41.4 to 42.2 in the site frame). Now 3.4 m wide at x 73.6, ending on the coping (`src/city/marina.js` `front()`).
- Lamp post inside the white pavilion: the 12 m lamp rhythm put one at site z -42, through the café floor. That lamp is skipped.
- People on beds: standing people were placed at random over the south paving and could stand on the lawn beds and kerbs; they are now rejected inside a bed plus 1.4 m. The stroller route across the striped paving cut across a bed; it now runs along the 6 m open channel between the beds. The quay-walk strollers moved to x 73.6 with the narrower walk.
- Also: raised lawn strips beside the terraces got a granite kerb and a soil line; the event forecourt got a granite pattern (tone bands, joints every 2.4 m, a darker border band).
- Checked: ray scan before the change, day views of the forecourt and the quay wall and café; `npm run check` stage, river, drone, bird, postcard. Not checked by eye: the south-side people on the beds after the change (I could not find the camera spot), sunset and night of the new paving.

## 2026-12-14 (45) Front-of-house booth and floating light bits removed (1-hifi-polish)
- User: what is the small stage in front of the main stage. It was a black front-of-house booth (box, four posts, flat roof) 24 m in front of the stage with no reference photo: removed from `src/city/marina.js`.
- Floating bits: the fairy-light bulbs over the two lawn strips (no tree stood there, the bulbs hung in the air) and the short white LED tabs at the ends of the four terraces are removed.
- Checked: day view from the quay toward the stage (clean forecourt, screen unblocked); `npm run check` stage, river, drone, bird, postcard, all lights. Not checked at sunset and night. Still weak: the four stepped terraces are plain pale slabs, the south side people not checked by eye.

## 2026-12-14 (46) Green strip past the fence removed (1-scene-tidy)
- After narrowing the quay walk (44) the lead-frame lawn box still reached lead x 77, 2 m past the quay wall: a green plate hung over the river beyond the fence. The lawn now ends at x 71.9 where the walk begins (`src/city/marina.js` `front()`).
- Checked: day view along the quay edge (clean granite wall, no strip), `npm run check` stage, river, drone, bird, postcard.

## 2026-12-14 (47) People only on the walks, railing along the whole quay, stone steps with timber seats (1-hifi-polish + 1-scene-tidy)
- Request: people must not walk in front of the fence, and must only be placed on paths, not on lawn. Cause: the quay-walk strollers used x 73.6 with lanes up to 74.4, past the river railing at x 74.0 (tower frame); my first fix moved them to x 71, which is lawn along the north stretch (the wide promenade only starts at z 6.6). Paved strip there is x 71.9 to 74.0, so strollers now use x 72.9 with lanes of 0.4 m (72.5 to 73.3). The standing people who used to be placed on the lawn strip (x 20 to 36) now stand along the same walk; plaza standers are kept out of the lawn beds; the two cross-path strollers stop at x 72.4 (they went to 76, over the water).
- The river railing and big lamps now also run along the north stretch of the walk (site z -123 to -57), where the edge was bare; there the lamps stand on the paving edge (x 37.4). Seat blocks moved to 3 m from the edge so strollers pass between them and the railing. Benches turned to run along the walk and face the river. The short bollard row at the railing line was removed (and its empty merges deleted: a first try crashed on `merge([])`).
- Terraces: the four stepped slabs are now stone steps with a pale nosing, a darker riser panel, paving joints every 2.4 m and timber seat planks in 8 m bays along each tread. Reference: Bing Images search for riverside amphitheatre steps (stone riser with a timber plank seat, stone paving behind); proportions guessed.
- Checked: day views along the quay (people on the paved strip inside the railing), terraces from the river and from the stage side; `npm run check` stage, river, drone, bird, postcard. A numeric scan of instanced people beyond the railing line found none. Not done: a ground-colour scan of every person (could not isolate the people shadow mesh); sunset and night views of the new lamps and seats.

## 2026-12-14 (48) Remaining-things check: sunset and night of the new quay work (1-hifi-polish)
- Checked at sunset (quay from the river, north stretch): lamps lit, people on the paved strip inside the railing, steps readable. Checked at night (terraces from the river side): lamps and railing LED line fine, the terraces are dim but readable.
- Added a thin LED line under the nosing of each of the four terrace steps (`strips` in `src/city/marina.js`; the array is now declared with the other site arrays, because the terrace code runs before the old declaration). It faces the stage, so from the river side it is hardly visible.
- Not checked: the blue-roof end slopes (I could not find a clear camera spot; trees hide them), the barge hull bottoms (under water), and the white arch tubes (you said to ignore them). Still weak: the terraces are dark at night; every person has not been checked against the ground under them.

## 2026-12-14 (49) Nobody walks through the flower parterre or the café posts (1-hifi-polish)
- User screenshot (sunset, river view): a woman standing inside the flower parterre. Cause: my quay-walk lane (tower-frame x 72.5 to 73.3) overlapped the parterre's box hedge (x 72.6 to 73.5 for z -6 to 6) and the white café pavilion's posts (post x 73.2). Fix in `src/city/marina.js`: the parterre moved 1.8 m off the river (`PX = 64.2`, was 66: bed, hedge, hedge shrubs, flowers, light pool) and the café pavilion 2 m (`px = 67`, was 69, with its keep-clear test).
- Checked: a horizontal ray scan along the lane at three offsets and three heights, over every non-instanced mesh, finds nothing in the lane (the railing at x 74.0 and the seat blocks at x 71.6 do hit, so the scan works); sunset view from the river shows the people between the hedge and the railing; `npm run check` stage, river, drone, bird, postcard. Not scanned: instanced things (trees, hedge shrubs) in the lane, and the day and night views of the moved parterre and pavilion.

## 2026-12-14 (50) Every Marina person checked against the ground (1-hifi-polish + 1-scene-tidy)
- Scan: I called `marinaPeople` in the page with a stub crowd, so all 27 Marina people and their strolling routes (sampled every 5 s over 400 s, 2,160 positions) could be tested with a ray down onto the ground mesh colours. First run: 10 of 1,080 positions were over grass or a raised lawn strip. Causes: the podium path strollers walked to z 54 (the path ends at 50) and across the raised lawn strip of the stage terraces (z 30 to 35) and up to the stage truss (z 48). Fix in `src/city/marina.js`: two stretches only, z -48 to 28.5 (2 people) and z 36.5 to 46 (1 person). Second run: 0 of 2,160 over green.
- Day view of the moved parterre and café from the river: people walk on the paved strip between the hedge and the railing. Night views of the moved parterre and café come only from `npm run check` (stage, river, drone, bird, postcard, all lights, no console errors); I did not look at them closely.
- Still not done: the blue-roof end slopes (trees hide them) and a closer look at night.

## 2026-12-14 (51) Blue-roof pavilion: end slopes were missing their tile courses (1-hifi-polish)
- Looked from above at the glazed pavilion with the blue hipped roof (lead 60, 36). The long slopes had tile courses, the two end slopes did not: their courses were built for a 4.1 m deep slope, but the hip's ridge is 6 m long (rl 3.0), so the end slopes are only 2.6 m deep and the courses sat under the roof surface. Also the long-slope course lengths and the cream hip caps and ridge cap used the wrong ridge length. Fixed in `src/city/marina.js` (A2 = atan(1.7/2.6), course x = 5.6 - 2.6t, long courses 11.2 - 5.2t, hip caps to x ±3.0, ridge cap 6 m).
- Checked: day views from above (south-east and north-west angles; trees hide parts of the roof from other angles); `npm run check` stage, river, drone, bird, postcard. Still weak: the small lantern roof on top has plain slopes and no courses; two trees stand very close to the pavilion roof.

## 2026-12-14 (52) Blue-roof pavilion: lantern courses, trees cleared from the roof (1-hifi-polish + 1-scene-tidy)
- The small lantern roof on top now has three tile courses on each slope (`src/city/marina.js`, same pattern as the main roof). Two trees stood 3 to 4 m from the roof edge with crowns over it: the promenade tree at site z -24 and the strip tree at site x 15.6 (world -93.3,-167.8 and -109.2,-180.6) are removed in `src/city/treefix.js`; the lawn tree keep-clear box round the pavilion grew from 15 x 10 m to 29 x 19 m.
- Checked: tree scan around the pavilion before and after (only one tree 7 m away is left); day view from the south-east, the roof and lantern read cleanly; `npm run check` stage, river, drone, bird, postcard.
- Nothing known is left undone in the Marina walk-through except: the sunset and night close-ups of the moved parterre and café, and the white arch tubes (you said to ignore them).

## 2026-12-14 (53) Final Marina pass: the north end of the quay walk hung over the bank (1-hifi-polish)
- Night view of the parterre and café (moved in 49): fine. Night view of the quay showed the LED line and the wall changing at the junction, so I measured the river wall along the quay with rays (site x of the wall face at y -1): 41.0 along the Marina promenade (z -59 to 59), 40.0 to 40.1 from z -60 to -92, then the bank bends inland to 37.7 at z -112 and turns back out. The quay walk I narrowed earlier (3.4 m, edge at 40.7) therefore hung 0.6 m over the wall on the north stretch and up to 3 m over the water near the bend, and my new railing and lamps stood over the water at the bend.
- Fix (`src/city/marina.js`): the walk is 3.4 m wide on the south part and 2.7 m (edge at 40.0) on the north part, and ends at site z -97, where the bank starts to turn away; the railing and the big lamps start at z -96 and z -90; the strollers and standers use only the paved part (lead z -30 to 52). Day view from the river: wall clean, no plate over the water.
- Checked: ray profile of the wall before; day view of the north end after; the person-versus-ground scan again (27 people, 2,160 positions, 0 over grass); `npm run check` stage, river, drone, bird, postcard, all lights.
- Left, by choice or not checked: (1) the river wall steps 1 m inland at site z -59 where the Marina's own wall ends and the city bank begins (the two walls belong to different code); (2) the white arch tubes (you said to ignore them); (3) the terrace LED lines face the stage and are barely visible from the river; (4) pane fps could not prove the lag fix on the user's own screen.

## 2026-12-14 (54) Gate in the river railing at the jetty (1-hifi-polish)
- User: do not block the fence in front of the harbour road. The river railing ran straight across the entrance of the timber jetty (site z 0), with a granite seat block and a river bollard standing in the way too. Fix in `src/city/marina.js`: no post and no rails between the gate posts at z -3 and z 3 (a 6 m gap for a 4.4 m jetty), and the seat block and the bollard at z 0 are skipped.
- Checked: day view from the promenade toward the jetty (the railing stops either side of the jetty, the way onto it is clear); `npm run check` stage, river, drone, bird, postcard. Not checked: other openings that might be needed (the metro gates, the café, the park under the bridge), which I have not looked at for blocked entrances.

## 2026-12-15 (55) Metro gate canopies removed (1-hifi-polish)
- User: remove the gate (screenshot: a small steel-and-glass canopy over a dark stair standing against the Marina tower base), then check everything and finalise what still needs improving.
- Changed (`src/city/marina.js`): both `makeGate` calls are gone, gate 3 at (-129, -208) at the tower base and gate 2 at (-166, -119) on the bridge-approach road edge. The function stays in the file, unused (`void makeGate`), in case the gates come back. Eye-level day views of both places: bare paving and road, nothing floating, no gap in the ground.
- Checked: day views of both former gate sites; `npm run check` stage, river, drone, bird, postcard, all lights.
- Still to improve (final list): (1) the river wall steps 1 m inland at site z -59 where the Marina wall meets the city bank (two separate pieces of code); (2) Thủ Thiêm Riverstage speaker stacks and stage (a different place); (3) the white arch tubes (user said ignore); (4) windows on far towers blow out (shared window system, user said ignore); (5) the lag fix is only proved in headless Chrome; (6) quay people reuse the shared figure models; (7) not looked at since changes: night view of the Thủ Thiêm bank lamps, sunset and night close-ups of the moved parterre and café, the lantern roof at night.

## 2026-12-15 (56) The five items left from the Marina list (1-hifi-polish, 1-scene-tidy)
- Reference: Bing Images "small outdoor amphitheatre stage line array speakers subwoofer stack lighting truss": outdoor concert rigs with tall curved columns of black full-range cabinets with grey grilles stacked on pairs of subwoofer cabinets at both sides of the stage, a pale rigging bar on top, and square-section lighting trusses carrying rows of lamps (proportions and counts are my guess).
- (1) River wall step (`src/city/marina.js`): the city's own river wall (a world-level mesh from the map) has its face at site x 40.0 north of z -59, the Marina wall at 41.0, so it ended in a 1 m step. Added a 6 m angled wall return (same coursing, coping, LED-free) from (41.0, -59) to (40.0, -65). Checked from the river, day and sunset. The two walls still use different materials.
- (2) Riverstage (`src/city/stage.js`): the two plain dark boxes are now a PA each side, two subwoofer cabinets and a curved six-cabinet line array with grilles and a rigging bar; each truss tower has a lamp bar with four lamps, and two box-truss beams tie the towers into one rig. Checked at eye level in day and in the night check screenshot.
- (3) People (`marina.js`): nine new walkers in groups on the quay walk and the podium path: a couple, a mother with two children, a father with a child, two friends (children use `childLook`). Person-versus-ground scan: 36 people, 2,880 positions, 0 over grass.
- (3b) Found while checking: two big shade trees stood in the stage terraces (lead tree row at z 52 to 56 mapped onto the steps at site x 18.9 and 27.3). The keep-clear rule now excludes the terrace footprint; scan after: none on the terraces.
- (4) Night/sunset close-ups: sunset parterre, café, wall and people fine; night lantern roof courses read well, but the pavilion's lit ceiling and floor blew out to flat white, so they now have their own softer, warmer glow (0.9 instead of 2.2). Drone night shows the Thủ Thiêm bank lamps fine.
- (5) Lag: tried a half-weight far copy for tree leaf clouds beyond 110 m. First version crashed the scene load (some tree kinds have no leaf geometry); fixed, but the profile could not show a benefit (the top leaf meshes are inside 110 m of the drone camera and the view numbers move with the camera), and it changes how far trees look, so I reverted it. No lag change made.
- Checked: `npm run check` stage, river, drone, bird, postcard, all lights: no console errors. Headless fps this run was low (drone 15 to 17) because the machine was busy with other programs (Chrome and the Claude renderer were using the CPU); triangle counts are the same or lower (drone/day 28.80M, was 28.93M). Not checked: the Riverstage PA at sunset close up.
- Still left: lag on the user's own screen is unproven; the white arch tubes and the blown-out far-tower windows (user said ignore); the city wall north of the Marina is a different material from the Marina wall.

## 2026-12-15 (57) Floating bulbs round the young quay trees (1-hifi-polish)
- User screenshot (river view, the Marina stage across the lawn) with "what is wrong in here". Went to the same spot (site x 34, z 50, eye height 3.2) and found cream balls floating in the air round the young quay trees by day: the night fairy-light bulbs (18 cm cream spheres, wrap radius 2.4 at y 4.3) were wider than the small crowns and showed as white balls in daylight.
- Fix (`src/city/marina.js`, `wrap` and its call): bulbs 10 cm across, leaf-green by day (so they vanish into the crown), the wrap radius 1.2 at y 3.2, glowing at night (emissive 3.2). Checked from the same spot in day and night: no floating balls by day, warm points in the crowns at night.
- Also seen in that view and left: the white light arches are thick white tubes by day (an invention of mine for the night look, no reference; decision for the user: keep, make slimmer, or remove); the stage roof sits 20 m up with a 6 m gap above the 13 m LED wall (as built from the truss photos, left).
- Checked: `npm run check` stage, river, drone, bird, postcard, all lights.

## 2026-12-15 (58) Wall patch at the Marina/park junction, light arches removed (1-hifi-polish)
- User screenshots: (a) "the rainbow ring goes into the white plate and under the white plate there is a blank, remove the ring and fix the blank"; (b) "what is wrong in the wall" (a patch of different stone in the quay wall) and "check if any place to polish around Marina".
- Arches: the three white light arches over the promenade (and their light pools) are removed from `src/city/marina.js` (entry 57 asked whether to keep them; the user said remove). The fairy-bulb change from entry 57 stays.
- Wall patch: a ray scan along the quay wall (y -1.2, every 0.5 m) showed the city's own river wall mesh (world level, textured, 2,892 vertices) with its face at site x 41.01 to 41.02 between z 53 and 58, 1 to 2 cm in front of the Marina wall face (41.00), so its weathered blue-grey texture showed through as a patch, right at the Marina/park junction. Fix: the Marina wall, the park wall, their joint lines, mooring rings and the north wall return now sit at face x 41.08 (walls 1.28 m thick). Scan after: 927 rays from z -58 to 96, none hit the world wall first. Checked from the river in day at the junction.
- Survey of the Marina from above (day, aerial): nothing else broken. Weaker spots left: (1) the railing changes style at the junction, an ornate iron fence on the park side (from another layer) against the plain steel rail on the Marina side; (2) the wide plain paving north of the stage (site z -60 to -110) and the flat dark asphalt north-west of the stage; (3) the quay lamps differ between the Marina (black double lamp) and the park (plain pole and ball).
- Checked: `npm run check` stage, river, drone, bird, postcard, all lights: no console errors (drone/day 52 fps headless). Not checked: sunset and night close-ups of the thicker wall; the gap where the steps meet the wall at z 77 to 86 from the river at night.

### 59. River railing unified with the city's, plaza south of the stage dressed (2026-12-15)
- Reference: the city's own riverwalk balustrade (`src/city/riverwalk.js`, built from Street View earlier) that runs along the whole bank; for the plaza medallion I used my memory of granite plaza inlays (Boat Quay / Marina Bay); no new photos opened this time, so ring widths, tones and the bench spacing are guesses.
- `src/city/marina.js`: the Marina river railing is now the same grey-blue steel balustrade (square posts with cap and pyramid every 3 m, close balusters every 21 cm, scalloped arches, top and low rail), so the style no longer changes at the park junction. The jetty gate gap (site z -3 to 3) and the start at z -96 are kept. The park's own thin steel rail is removed (the city's balustrade already stood within 1 m of it, two fences side by side).
- Plaza south of the stage (site x -29 to -3, z 20 to 58): tone bands and joints like the forecourt, a border, a round inlay of six stone rings with 12 spokes and a bronze-coloured centre disc, three benches, three staked young trees. A raycast scan showed the city's asphalt covers the south-west corner from about z 42 at x -25, so the fourth bench and the south trees were left out.
- Checked: river view, aerial and eye-level in day; `npm run check` stage, river, drone, bird, postcard, all lights: no console errors, river/day 56 fps, drone/day 47 fps, drone/night 48 fps.
- Still weak: the flat dark asphalt north-west of the stage is city road surface (a different layer), left as it is; the plain paving further north (z -60 to -110) was not dressed; railing and plaza not looked at in the sunset and night close-ups; quay lamps still differ between Marina and park.

### 60. Quay walk paving and park lamps (2026-12-15)
- `src/city/marina.js`: the quay walk (lead frame, both stretches) was one flat slab; it now has alternating warm and pale granite bands every 1.8 m with fine joints and a pale border line each side (pattern is my guess, no new photos opened). The park's lamps (plain pole and ball) are now the same black double lantern as the Marina quay, with the glow heads in the park's night material.
- Checked: banded walk at eye level in day, park lamps in day and night, river sunset from `npm run check` (stage, river, drone, bird, postcard, all lights, no console errors; river/day 54 fps, drone/day 48 fps, drone/night 46 fps).
- Not changed: the plain strip of paving I called "north of the stage" is the quay walk itself, now dressed; the dark asphalt north-west of the stage is a city road layer and stays. Not checked: the new bands at sunset close-up and night close-up.

### 61. Paths, wall north of the Marina (2026-12-15)
- `src/city/marina.js`: the two cross paths and the podium path now have the same banded granite as the quay walk (pale border lines, 2.4 m panels, fine joints; stopped at the crossings so no layers share a height). The Marina wall now continues north as a veneer 8 cm or more in front of the city's wall (ray scan gave the city wall face at site x 40.07 at z -65 to 37.94 at z -110), so one stone and one coursing runs the whole quay. The return from the Marina wall is now 27 m long (0.9 m over z -59 to -86) instead of 6 m, because the 6 m version read as a hard step when seen head-on from the river.
- Checked: sunset and night close-ups of the quay walk, wall junction at night, Marina stage at sunset; wall from the river at sunset after the longer return; `npm run check` (stage, river, drone, bird, postcard, all lights): no console errors, drone/day 44 fps, drone/night 40 fps (machine busy; earlier runs 47 to 48).
- The user said they dislike "that black road you just added" and showed a view with a dark band in front of the tower. Nothing black was added to the ground in this session's diff; the dark roads in the Marina are the city's own asphalt (ray scan: a road mesh runs through lead x 24 to 36, z -70 to 5). Not changed yet, waiting for which road they mean.

### 62. Diagonal black road removed (2026-12-15)
- The user disliked the dark diagonal road across the Marina lawn. It was not added this session: it is map way 1673 (a `service` road in `public/data/bason.json`, lead frame (93,-103) to (-9,93)), drawn at y 0.30 (above the lawn and the new paving) by `src/city/far.js`. Fix: `far.js` skips way 1673 in the road loop. The Marina has its own paths, and the road ended in the plaza beyond.
- Checked: aerial of the lawn and of the plaza end in day (no dead end left, no road across the lawn); `npm run check` stage, river, drone, bird, postcard, all lights: no console errors, river/day 59 fps, drone/day 52 fps, drone/night 53 fps.
- Not checked: whether any cars or traffic code still drive along the removed road (none seen in the aerials).

### 63. Survey of the Marina area, north plaza (2026-12-15)
- A top-down scan of what lay under each spot found the real "plain paving north of the stage": site x -29 to -3, z -58 to -20 (the paving slab at y 0.15) was still bare, with a loose map footway (way 2021) zig-zagging over it. `src/city/marina.js`: the south plaza block is now a loop and is mirrored on the north side (tone bands, joints, border, round stone inlay, three benches, four young trees). `src/city/far.js`: way 2021 skipped.
- Checked: aerial of the plaza in day; `npm run check` stage, river, drone, bird, postcard, all lights, no console errors (river/day 59 fps, drone/day 52 fps, drone/night 44 fps).
- Still left in the area: the wide mid-grey slab leading from the plaza to the tower's glass canopy is plain; the dark asphalt and bridge-ramp shadow north-west of the stage is a city layer; some strips of the plaza edge, east of the inlay, are still the plain slab. Not checked: the new north plaza at sunset and night.

### 64. Gravel garden, plaza strip, tower pavement, plaza lamps (2026-12-15)
- The "plain grey slab" beside the tower was the 10 x 28 m gravel bed (lead x 7 to 17, z 26 to 54), a flat grey box. `src/city/marina.js`: it is now warm raked gravel (raked lines every 0.7 m), a meandering line of pale stepping stones, 26 clipped shrub mounds and three flower drifts (white, yellow, lavender), with two warm light pools for night. The planting choice is my guess (dry gardens on Singapore and Marina Bay plazas).
- The 8 m strip between the plazas and the forecourt (site x -3 to 4.8) got the same tone bands and joints. The tower's street-front pavement (the Waterfront, was dark grey) is now a warm light granite in two tones with softer joints.
- Four new double lanterns on the east edge of the two plazas (the quay lamp loop is now a list), because the plazas were dark at night.
- Checked: day aerial of the gravel garden, night views of the garden and the plazas, `npm run check` (stage, river, drone, bird, postcard, all lights): no console errors, river/day 58 fps, drone/day 51 fps, drone/night 46 fps. Not checked: the new bits at sunset close-up.
- Left in the area: the wide grey and pale stripes of the striped paving south of the tower (intended design, left as is); the city asphalt and bridge-ramp shadow north-west of the stage.

### 65. Flicker on the promenade footway, coping height (2026-12-15)
- User: "this road is lagging". It was a map footway (cream ribbon at y 0.2 in `far.js`) lying on the Marina promenade strip, whose top is also y 0.2: two surfaces at one height flickered into a ragged cobbled strip. `far.js`: footways (SOFT kinds) are no longer drawn inside the Marina block (site x -32..42, z -62..60), which has its own paving.
- `marina.js`: river coping raised from top 0.24 to 0.31 (and its pale lip to 0.32) in the site wall, the wall veneer and the park under the bridge, so it clears the banded quay-walk panels (top 0.252).
- Checked: close and far views of the strip in day (clean). Not checked: sunset and night of this strip.
- Not found: the light striped patch on the wall in the user's screenshot. The wall face scan z -125..58 is continuous and the jetty gate looks right, so I could not place it. Needs the user's camera position (or a view number).

### 66. Scene tidy of the Marina block (2026-12-15)
- Scope: site frame x -32..44, z -115..60 (promenade, plazas, forecourt, quay wall, veneer) and the lead-frame lawn edge. Views: river, stage, drone, bird, postcard in day, sunset, night; no sunset/night close-ups of the lamp move.
- Scans (browser pane, `window.__w`): (1) flat-layer scan, vertical rays every 2 m, pairs of upward faces within 1.5 mm: only same-colour duplicates (site ground at y 0.175 along the forecourt strip, map road at y 0.30 drawn twice where segments overlap) and the intended plaza ring stack: nothing visible, left. (2) Tree spacing scan: 47 trees in scope, no pair closer than 2.6 m, no exact duplicates (instances at scale 0 at the site origin are unused slots, not drawn). (3) Trees against the railing line, lamps: one tree 0.6 m from the north-most quay lamp.
- Fixed: `marina.js` quay lamp list: the lamp at z -90 moved to z -93.5 (3 m from the tree). Earlier today (entry 65): footway ribbons at y 0.2 flickered on the promenade strip (`far.js`), coping raised to 0.31 (`marina.js`).
- Wall face scan z -125..90 at y -2, -1, -0.3: continuous (x 37.7 to 41.1), no gaps; coping top 0.31 on both sides of z 58, no step.
- Not covered by the scans: objects under the ground, footways and road edges. Still unplaced: the pale striped patch on the wall from the user's screenshot (needs a camera position).

### 67. The wall patch at z -93 (2026-12-15)
- User screenshot: a pale, streaked rectangle in the harbour wall under a lamp, and a pale ledge ending in a notch. Found by going along the wall from the water (z 14, 32, -72, -96) and a raycast through the patch (it hit the city's textured river wall, 2892 vertices, at site (39.85, -1.1, -93)).
- Cause 1: the city wall has a corner at z -93 (x 39.85, then it runs back 0.11 m per metre). The veneer leg from (39.97,-90) to (39.73,-95) cut that corner, so the city wall poked 3 cm through for about 2 m. `marina.js` veneer points now have an extra vertex (39.95,-93), and (39.75,-95): each point is 10 cm in front of the city wall face.
- Cause 2: the north part of the lead quay-walk slab (lead x 73.25, z -31.4..6.6) reached x 39.98 at the face, beyond the veneer coping, giving the pale ledge that ended in a notch at z -97. It is now 2.4 m wide, centred at 73.0, and ends at z -27.
- Scan after: with first-hit rays at y -0.3 to -2.4 every 0.25 m, the city wall is first hit only beyond z -110 (the veneer's end), never between -110 and 60. Looked from the water at z -80 to -97 in day: clean.
- `npm run check` (stage, river, drone, bird, postcard, three lights): no console errors. Not checked: sunset and night close-up of this wall; the veneer's end at z -110 still ends in a block.

### 68. Fence junction at the south end of the promenade (2026-12-15)
- User screenshot: the river fence had a bad junction. A ray scan at y 1.0 to 1.3 showed the Marina railing at x 39.3 to 39.4 stopping at z 57, and the city's balustrade (`riverwalk.js`, mesh of 743,208 vertices) starting at z 58.2 at x 40.66: two runs 1.3 m apart, with a 1.2 m gap.
- `marina.js`: the railing line now eases 1.2 m toward the river over z 40 to 57 (`RXf`, smoothstep), each 3 m panel is angled along that line (posts, top and low rail, balusters, arches), and a last short panel closes the gap to the city's first post. No change to `riverwalk.js`. The jetty gate (posts at z -3 and 3) is unchanged and checked by ray scan.
- Checked: day views from the south and from the promenade (one continuous line). `npm run check` (stage, river, drone, bird, postcard, three lights): no console errors. Not checked: sunset and night close-ups.

### 69. Marina survey: promenade south of the banded quay walk (2026-12-15)
- Survey (day, sunset, night; drone-height and eye-level; north end, stage, south promenade): the largest bare area left in the Marina was the 64 m river promenade south of the banded quay walk (site z -6.6 to 57), one plain pale strip after the stray footway was removed.
- `marina.js`: the quay walk now continues there in the same granite: a slab 3.4 m wide (top 0.24), 1.8 m panels alternating warm and pale (0xc6bca4 / 0xe4dcc9), joints every 1.8 m, a pale border line on the inland edge. The coping and railing cover the river half, so the band shows as a 1.7 m strip beside the lamps.
- `npm run check` (stage, river, drone, bird, postcard, three lights): no console errors. Not checked: sunset close-up of the new strip.
- Left in the Marina (not fixed): (1) the dark road and bridge-ramp wedge west of the stage is a city layer; (2) the veneer wall ends in a block at z -110 where the city's bank turns away, and no balustrade continues past z -96; (3) the plazas west of the stage sit in the long speaker shadows in the evening.

### 70. Remaining Marina items: railing to the wall end, west plaza lamps (2026-12-15)
- `marina.js`: the river railing now follows the wall veneer from z -96 to -108 (it stopped at -96, leaving the lawn edge open): posts every 3 m, the line 0.25 m inside the wall face (x = 39.4 + 0.118 (z + 96)), same balusters and arches. Four more double lanterns on the west edge of the two plazas (x -28.5, z -50, -30, 30, 50) so those plazas are not dark at night.
- Not changed, with reasons: (1) the dark road wedge west of the stage is the city's map roads (an asphalt ring around a lot, seen in the day aerial); removing roads would break the ramp junction, so it stays; (2) the wall end at z -110: the city's bank juts riverward beyond it, so the end is an inner corner, but the veneer is a flat grey face against the city's rougher stone; (3) the evening speaker shadows on the west plazas are real shadows.
- `npm run check` (stage, river, drone, bird, postcard, three lights): no console errors. Looked at: day close view of the wall end and railing, night aerial of the plazas. Not looked at: sunset.

### 71. Final sunset check of the Marina (2026-12-15)
- Looked at the south promenade, fence line from the city balustrade to the wall end, plaza lamps and the plazas at sunset from the drone height: clean, no flicker, one continuous fence. Nothing else found in the Marina that is an error. Left as designed or belonging to the city: the road ring and ramp west of the stage, the flat veneer face meeting the city's wall at z -110, evening speaker shadows.

### 72. Polish check: forecourt paving (2026-12-15)
- Postcard test (sunset, eye level from the promenade looking at the stage): the stage is a clear hero, but the 28 x 118 m forecourt in front of it (site x 5 to 33) was one flat slab. `marina.js`: eight long bands 3.5 m wide in two tones (0xd3cbb9 base, 0xe0d8c6), a joint at each band edge and a cross joint every 3.5 m, layered at y 0.158 to 0.1655 (under the lawn patches at 0.18). Pattern is a guess at big granite slabs.
- `npm run check` (stage, river, drone, bird, postcard, three lights): no console errors. Looked at: sunset eye-level view of the stage. Not looked at: day and night close-ups of the new bands.
- Re-run (river, drone; day, night) after one noisy run at 17 to 33 fps (machine busy): river 48/49, drone 41/42 fps, no console errors. The bands add about 50 boxes.

### 73. Size audit before the live push (2026-12-15)
- No files changed; measurement only. `dist` is 138 MB: models 106 MB (people_small 79, nature 7, croc 18), textures 29 MB, fonts 3 MB, JS 1.86 MB (595 KB gzip), data 0.4 MB.
- Never loaded by the site (checked in `src/`): `models/croc_fixed.glb` 13.9 MB and `croc_original.glb` 3.6 MB (only the unlinked `src/croc.js` viewer uses them), `textures/stone_pathway_*` 2.0 MB, and the unused map kinds `mossy_rock_normal/rough`, `asphalt_02_rough`, `forest_ground_04_rough`, `pavement_02_rough` 3.2 MB. Total 22.8 MB (deploy size only; visitors never download them).
- Options that touch quality, not applied: JPEG textures re-encode (22.2 MB -> about 14 MB in a test, needs a side-by-side look), subset `NotoSerifDisplay.ttf` 1.8 MB to Latin plus Vietnamese (needs fonttools, not installed), add `nghe.glb` and `statue.glb` (1.9 MB) to the brotli trick in `_headers`, `island_tree_02.glb` 3.6 MB.
- Applied (entry 73 follow-up): the 10 unused files (croc models, stone_pathway, unused texture maps; 22.8 MB) moved from `public/` to `assets-src/unused-from-public/`, not deleted. `dist` 138 MB -> 115 MB. `npm run check` (stage, river, drone, bird, postcard, garden; three lights): no console errors, so nothing 404s; river/day 59, drone/day 49, bird/day 24 fps.
- Far buildings: not removed. A test across all 39 preset views (frustum test of 6,340 meshes) found no mesh with triangles that no view sees, so the far skyline is on screen in the drone, bird and postcard views. They are cheap merged blocks built from a 0.45 MB map file, so removing them saves almost no download and would leave gaps.

### 74. People model weight: test (2026-12-15)
- Correction to the size audit: the "up to 174,000 triangles" is the whole file (every pose, high and low detail), not one body. f11 has 16 poses; each high-detail pose is about 8,900 triangles, each low-detail one about 1,960; high detail is about 83% of the geometry.
- Read which poses the 1,365 people really use (temporary dev hook in `people.js`, removed again; the file matches HEAD). Dropping poses nobody uses would save 4.4 MB of 50.7 MB (9%), mostly in f08 and f02 (1.2 and 1.1 MB). Not applied: poses can change at run time, so the saving is small for a risk of a missing pose.
- No lighter model was made: cutting the 8,900-triangle bodies would show on faces and clothes in the close views (Pyjamas and dog, Grab bike, Morning aerobics), so it cannot be called no-quality-loss.
- Idea not done: the queue loads models in the order they wake, not nearest first.

### 75. People models download nearest first (2026-12-15)
- `people.js`: the download queue picked models in the order they woke. It now picks the model whose nearest person is closest to the camera at that moment (`this.dist`, refreshed every frame; a model out of range sinks to the back but still loads). `this.loaded` stops a loaded model being tracked. No model, pose or detail level changed, so nothing looks different; people near you just arrive first.
- Tested: forced a queue of f05 (90 m), m02 (10 m), guide (50 m) and the requests went m02, guide, f05. All 43 models still load and 864 shapes appear. In the drone and LĀR views every person is 126 to 225 m from the camera, so the order barely matters there; the gain shows on ground-level views and when flying toward a place.
- `npm run check` (drone, river, bird, aerobics; day and night): no console errors, 52 to 60 fps (bird 33 to 34); dog and grab (day) clean, dog screenshot looked right. Not measured: first-visit download time on the live site. Not deployed.

### 76. Lighter people files, preload, fireworks fix (2026-12-15)
- People files: `scripts/trim-people.py` drops poses nobody wears from 43 people GLBs (`scripts/people-used-poses.json`, read from the running game; people.js `ready()` already ignored those poses, so nothing the game reads is removed). 50.7 MB -> 47.6 MB (saved 3.1 MB; the 4.4 MB in entry 74 was an uncompressed estimate). Checked: all 864 pose shapes in the game have the same vertex count, index count and sampled position, normal, uv and index checksums before and after, none missing, none extra. The 6 `sw1-sw6` models (7.5 MB) have no one wearing them and are never requested; moved to `assets-src/unused-from-public/models/people_small`.
- `index.html`: preload for `data/bason.json` and the 11 first-wave textures (bark x3, mossy rock, forest ground x2, pavement x2, asphalt x2, granite colour; `crossorigin` so each file is fetched once; checked: no duplicate requests, no preload warnings). Not preloaded on purpose: the 1.8 MB title font (it is only fetched when needed), the leaf atlas (loaded without CORS, a preload would fetch it twice), the park and later textures. In the dev server the files were already asked for within 0.2 s, so no gain shows there; on the live site the gain depends on how long the code takes to arrive, not measured.
- `marina.js` fireworks: the first rockets had no radius or flatness, so their sparks were NaN when a page opened at night (console error from `npm run check -- --lights=night`, also on the live site). All rockets are now armed at creation, still staggered.
- `npm run check` (stage, river, drone, bird, postcard, aerobics, dog, grab, lar; night, day, sunset): no console errors; river/day 57, drone/day 50, drone/night 50, bird/day 32 fps. `dist` 99 MB (was 115). Aerobics screenshot looks right. Not measured: first-visit time on the live site.

## 77. Cars sunk into the road, night lights on vehicles, fewer vehicles and people (dev, not committed)
- **Reference:** none needed (a fix to heights and counts). Checked with rays dropped on the real meshes, not by eye.
- **Sunk cars:** dropped a ray on every vehicle that stands on the ground and compared its height to the surface under it. The bridge deck (median -0.00 m) and the Ton Duc Thang / ring roads (0.31 m, matching the road mesh) were right. The one real error was the park road (`street` in `life.js`): it was flat at 0.08 m, but its first stretch beside the plaza (z above about 281) is the 0.31 m road, so vehicles there sank 0.23 m. Fixed at the source: `streetY(z)` in `buildLife` rises smoothly from 0.08 to 0.31 between z 277 and 281.5. Other small scan hits (-0.06 to -0.15 m) are a hit on a kerb, a lamp base or a canopy edge, not sunk vehicles. Scan limit: rays only reach meshes under 40,000 vertices.
- **Night lights:** the bus, truck and motorbike had their lamps merged into the body, so they could not glow. They are now their own parts using the same `headlight` / `taillight` materials as the cars (`vehicles.js`). `life.js` `update` turns both materials up with `MOOD.uNight` (headlights 0.55 to 4.2, taillights 0.8 to 6.8), so every car, taxi, SUV, bus, truck and bike on the bridge, ramp and roads shows white fronts and red backs at night, one material pair so no extra draw calls.
- **Lighter:** vehicle counts cut by about a third (bridge bikes 110 to 76, cars 14 to 10, SUVs 12 to 8, taxis 8 to 6, buses 4 to 3, Grab bikes 18 to 12, dog bikes 12 to 8, Ton Duc Thang bikes 46 to 32 and 70 to 48, their cars and buses, ring road lanes 9 to 7 and bikes 16/22 to 12/16, ramp spacing 8 to 11 m and 16 to 22 m) and walking people cut: 56 to 40 walkers, 9 to 6 per tent, 22 to 15 market pairs, riverside 55% to 40%. Download size does not change (every people model is still worn by someone); it saves draw cost and triangles.
- **Checked:** `npm run check` (drone, bridge, river, bird, dog, grab; night, day, sunset): no console errors; drone 53, bridge 42-43, river 60, bird 33-34 fps; drone ~27.6M triangles. Looked at the bridge at night in the browser: bus headlights and bike taillights glow.
- **Still weak:** the lights are glowing materials, not real light pools on the road. The exact teal car in the user's screenshot was not singled out; the park-road start is the only place where a real sink was measured.

### 78. Live push of entries 66 to 77 (2026-12-15)
- No scene change. Full `npm run check` (11 views, three lights): no console errors; drone/day 52, bridge/day 39, bridge/night 32, bird/night 25 fps. Looked at: drone day, street day, bridge night, stage night, park sunset. Deployed with `wrangler pages deploy dist --project-name saigon-riverside`.
- Still weak: bird view is the slowest (25 to 31 fps); first-visit download time on the live site not measured.

## 2026-12-15: night light on the bridge and the main roads
Problem (user screenshot, drone view at night): the bridge deck and the roads on the Thủ Thiêm side were nearly black.
Changed: `bridge.js` puts a warm light pool and a lamp-head halo under each deck lamp (r 21 m, about every 32 m). New `roadlight.js` (called from `main.js`) puts the same pools every 38 m along mapped trunk, primary, secondary and tertiary roads and along the park-side carriageway (`ROAD`). Two instanced meshes in total, shown only at night (`lightPools` in `glow.js`).
Checked: `npm run check` drone, bridge, d1bank at night: no console errors; headless fps 32 to 53. Day and sunset were not re-run (the pools use `uNight`, so they are off by day).
Weak: lamp spots on mapped roads are by rule, not surveyed, with no lamp poles drawn. One road at the far right edge of the drone view is still dark (not found in the map roads yet).

## 2026-12-15 (later): lamp poles and wider, warmer bridge light
Reference: Bing image results for Ho Chi Minh City street lamps (tall grey poles, one curved gooseneck arm, flat cobra-head lamp); the bridge lamps already had this shape.
Changed: `roadlight.js` now stands an instanced lamp pole (about 10 m, alternate kerb sides, every 38 m) on trunk, primary, secondary and tertiary roads. `glow.js` `lightPools` got a `falloff` option. `bridge.js` pools are now r 42 m, warm amber 0xffb460, power 0.6, falloff 1.25 (user: spread wider, not white, not too bold).
Checked: `npm run check` drone, bridge, d1bank, d1walk in day, sunset and night, no console errors (headless fps 28 to 56). Last tweak re-checked only for drone and bridge at night.
Weak: poles are by rule on the map roads (not surveyed) and are small from the drone; the dark road at the far right of the drone view is still not found.
Update (same day): user asked for white lamp light on the bridge and roads. Lamp heads are now white and the pools are a soft white (0xfff4e6 on the bridge, 0xfff1de on the roads), still wide and gentle (`bridge.js`, `roadlight.js`). Checked drone, bridge, d1bank at night, no console errors.

## 2026-12-15 (night pass 2): side-road light, pier canopy, bridge colours
Changed: `roadlight.js` road pools are wider and softer (r 1.9 x road width, falloff 1.3, every 30 m, lamp halo at 10.7 m). `bachdang.js` `speedTerminal`: warm lamp strips and two floor pools under the dark south canopy (the d1walk view stood under a black ceiling). `stationroof.js`: the mirror underside gets a small night lift. `bridge.js`: the night colour show is now only pink and blue (orange, cyan, purple removed) at the user's request.
Checked: `npm run check` d1walk, drone, d1bank, d1north in day, sunset and night, no console errors (headless fps 20 to 39). Bridge show seen in its blue phase only; the pink phase was not re-shot.
Weak: the user's own side-road drone angle was not re-shot (checked d1bank and d1north from eye level instead). The far-right dark road in the drone view is still unlit.

## 2026-12-15 (night pass 3): road light too bright
User screenshot (drone view beside Lotte): the road lamp pools overlapped and blew out to white. `roadlight.js`: pools now r 1.3 x road width, every 34 m, power 0.26, falloff 1.9, smaller halo. Checked in the preview tab at the statue road (soft, no blown spots) and `npm run check` drone, bridge, d1bank, d1walk in day, sunset and night. Still weak: the user's exact angle was not reproduced; the bridge deck pools (`bridge.js`) were not changed in this pass.

## 2026-12-15 (scene-tidy): lamp poles standing on the road
Error (user screenshots, river road beside the Ba Son bridge, night): some new road lamp poles stood on the carriageway. Cause: `roadlight.js` placed each pole a fixed distance from its own road's centre line (table WIDE), but parallel and joining roads are drawn beside it, so the pole landed on the next road's asphalt.
Rule now (`roadlight.js`): the offset uses the drawn half-width (`ROAD_WIDTH` from `far.js`, `STREET_WAYS` from `streets.js`) plus 1.5 m, and a pole is dropped if it is within the asphalt reach plus 0.6 m of any road 7 m or wider (`onAsphalt`).
Checked: preview tab at the river road at night (poles at the kerb), `npm run check` drone, bridge, d1bank, d1walk in day, sunset and night, no console errors. Not done: a numeric scan of every pole against the road tables; older lamps from other files were not touched.

## 2026-12-15 (scene-tidy): plaza light too bright
Error (user screenshot, Katinat / Highlands plaza at night): stacked light pools made a white blob on the stone floor. Scan: pools listed per file; the plaza was covered by the stage floodlight wash (r 78 and 38, power 0.62), the stage lamp pools, the Katinat and Highlands floor pools, and the bank lamp pools, all adding up.
Rule changed: lower power and halo on those pools: `stage.js` (oval wash 0.62 to 0.3 with softer falloff, lamp pools 0.45 to 0.28, lawn washes about halved, tall spots 0.7 to 0.5), `bank.js` (walk lamps 0.75 to 0.45, halo 1.8 to 1.1, small lamps 0.72 to 0.5), `katinat.js` 0.9 to 0.65, `highlands.js` 0.8 to 0.6.
Checked: plaza at night from the drone angle (soft grey floor, signs still glow), `npm run check` drone, bridge, d1bank, d1walk in day, sunset and night.
Not fixed: the second screenshot (rock pond with an egret, fence and a flat platform): I could not find that spot from the picture. Looked at the Thu Thiem bank near the bridge, the park bank at z 400 to 450, the meadow pond, and the Lotte pools; none matched. Waiting for the user's position.

## 2026-12-15 (scene-tidy): blue gangway lines, harbour gate, one butterfly style
Errors (user screenshot, Thu Thiem station gangway at night): two long cyan lines glowing along the gangway rails and out over the water. Found by hiding all additive materials and raycasting: they were the two LED strips `strip(cool, -23.6 ... SHIFT +- 3, -33 ...)` in `pierlight.js`. Removed them. Also removed the blue underglow strips and cyan pool under the water buses (`waterbus.js`, `under` geometry): they showed as the same kind of line when a boat sat near.
Harbour gate: the barred gate leaves (`gangwayExtras`, `stationroof.js`) stand open, flush beside the rails at z +-1.95 with a 3.9 m clear passage; nothing blocks the walk, so left unchanged. Not sure what "closing" meant; asked the user.
Butterflies: four different looks (meadow painted wing, garden plain circles, decor flat bezier wing, postcard flat rectangle). Chose the meadow painted wing (dark outline, fore and hind lobes, gradient, white tip spots, four colourways) as the best. New `butterfly.js` (`butterflyMaterials`, `butterflyWing`); `wildlife.js`, `garden.js`, `decor.js` (four instanced meshes, one per colourway) and `postcard.js` now use it.
Checked: `npm run check` drone, garden, pier, d1bank, d1walk, bridge in day, sunset, night: no console errors; looked at pier-night and garden-day screenshots (no lines; a pink butterfly in the garden). Not checked: close-up of every butterfly colourway; the gate seen from the user's exact angle after the strips went.

Update: user asked to remove the gate. Removed the two barred gate leaves at the gangway head (`gangwayExtras`, `stationroof.js`); the solar lamp stays. Checked pier in day and night, no console errors.

## 2026-12-15 (scene-tidy + polish): park fence off the wall, bridge pier lights
Fence error (user screenshot, Thu Thiem park bank near z 400 to 420): the riverside balustrade hung over the water and then jumped about 3.5 m inland at z 416, so the warm LED line floated over the lawn. Cause: `bankN` in `centralpark.js` was a straight line that carried on to x 30 at z 416, but the wall flattens to x 33. Measured by dropping rays on the wall top (edge x: 43 at z 380, 34 at 410, 33 at 416 and 422). Rule now: `bankN = max(old line, 33.3)`. Checked by eye from the river (fence runs straight along the wall, no jump).
Bridge light (user asked what quiet light could be added): a thin warm line under both sides of every pier cap beam (`bridge.js`, `PIER_LED`, about a third as strong as the white deck LED). It outlines the dark underside without lighting the road or competing with the pink and blue cable show. Not added: ground pools under the piers (some piers stand in the river, a pool would float over the water).
Checked: `npm run check` drone, bridge, park, d1bank, d1walk, pier in day, sunset, night, no console errors. Not checked: the bridge piers from the user's exact angle (the new pier lines are small from the drone).

## 2026-12-15 (scene-tidy + polish): fence at the gangway, south lawn by the SKY LED board
Fence blocking the road (user screenshot, Thu Thiem station gangway at night): the park balustrade ran straight across the head of the gangway ramp. The station is built 12 m south of the pier frame's origin (SHIFT in `pier.js`), so the ramp head is at world z 355.5 (found by dropping rays on the ramp; `pier.js` already leaves a 4.4 m opening in its own promenade rail there). Fixed in `centralpark.js`: `balustrade()` now cuts `GANGWAY_GAP = [352.6, 358.4]` out of the run and puts a post at each open end. Checked by eye from the river: the ramp lands in a clear opening. (Took two tries: first put the gap at z 344, the wrong place, from the pier frame without the shift.)
Survey Galleria to SKY LED, river side (quay, lawn, park, expo, skyled, galleria views, day and night): the quay rocks and egrets, the sunflower park and the Galleria front are in good shape; the weakest part was the lawn south of the fountain beside the SKY LED board (z 598 to 730), plain mown grass next to the rich planting north of it. Added flower drifts there (`centralpark.js`, same rule as the drifts north of it: one colour per drift, 9 to 22 m inland of the wall, with shrubs and a painted bed under each), about 14 drifts.
Checked: top-down night view of the lawn (drifts visible all the way up), `npm run check` drone, skyled, park, pier in day and night, no console errors. Not checked: flowers against existing tree trunks up close (some may overlap a trunk); the lawn from eye height.
Still weak: the lawn by the fountain itself is plain mown green; the south stretch has few trees; the rock pond with the egret from the user's earlier screenshot is still not found.

## 2026-12-15 (scene-tidy 3): road lines, plaza glare, lawn patches over the wall
1. Too many white lines on the bridge ramp (user drone screenshot): the ramp had two solid edge lines, three dashed lines and the texture's own double centre line. Now one centre line and two dashed lines per ramp (`bridge.js`, ramp `stripe` loop and the asphalt texture).
2. One very bright spot by the aerobics class (user screenshot): the tall plaza posts threw a 56 m pool with a big halo, and the lamp pool beside it stacked on top. Dimmed in `tallposts.js`: bank pools power 0.5 to 0.3 (halo 6 to 3.4), road and plaza spots 0.75 to 0.45 (halo 0.27h to 0.17h), both with falloff 1.6 so the light spreads and fades.
3. Yellow-green blob lying over the wall and water beside the SKY LED lawn (user screenshot): the soft colour patches on the lawn (`centralpark.js`, `lay()`) were up to 17 m wide and placed 6 m from the wall, so they hung over it. Patch size is now capped by the room left inland of the wall.
Checked: drone, skyled, aerobics, bridge, park in day, sunset and night, no console errors; looked at aerobics night, skyled day and bridge night. Not checked: the ramp from the user's exact angle.

## 2026-12-15 (scene-tidy 4): rail across the gangway head, shrubs on the ramp
User screenshot from the gangway ramp: the white rail still ran across the ramp head and plants lay over the ramp deck. Cause found with rays: in `pier.js` only `dock()` (ramp, dock) is built SHIFT = 12 m south of the hall's middle; `station()` (promenade rail, plaza) is not, so the 4.4 m opening in the white rail was centred on z 344 while the ramp lands at z 355.5. My earlier fix only opened the park balustrade (`centralpark.js`). Now the pier rail opening is centred on SHIFT (`station()` rail calls). Also: park shrub/flower ribbon skips the gangway gap +/-2.2 m (`centralpark.js ribbon`); mangrove fringe and rocks skipped for |z| < 3.4 under the ramp (`pier.js`); the warm kerb light strip no longer crosses the opening (`tallposts.js bankLine`).
Checked: night view from the ramp (open, rail ends either side), pier, park, drone, d1walk day and night.

## 2026-12-15 (scene-tidy 5): green blobs spreading over the wall and water
User screenshots (night, from the river by the park): big soft green circles lying over the wall and the water. Found by scanning every translucent 4-vertex instanced plane at ground level between z 340 and 740 and comparing its reach (scale) with the wall edge (`riverAt`, `bankN`, `bankS`): the culprit was `lawnZone()` in `far.js`, the SKY LED riverside lawn: its soft colour patches were up to 16 m wide but only the cell corner was tested, so patches hung up to 4 m past the wall. Now each patch shrinks until a ring of 8 points at its full reach is still on the lawn (`ok()`: off river, roads, buildings). `centralpark.js` patch layers (bank lawn patches, SKY LED lawn patches) also cap size by the room inland of the wall, using the widest wall position 6 to 8 m either side.
Scan before: 6 patches over the wall (2 to 4 m) in z 340 to 740; after: none. Checked: night view from the river, drone, park, lawn, skyled, quay, galleria in day and night, no console errors. Not scanned: patches on the Saigon (west) bank z 105 to 332 gave only opaque 11 m quads (trees, not grass), left alone; river-front building fronts were not rebuilt in this pass.

## 2026-12-15 (scene-tidy 6): light line and flower pot left in the gangway opening
User screenshot from the ramp: a glowing orange line and a flower pot still lay in the opening. Same root cause as the rail: the hall frame is not shifted but the gangway is (SHIFT = 12 m), and three more things still had their gap at local z 0. Fixed: the warm promenade light strip (`pierlight.js`) now stops at SHIFT +/- 2.6; the row of flower pots (`decor.js station()`) skips z 12 +/- 4.8; the riverbank rocks and mangrove fringe skip rule in `pier.js` is now centred on SHIFT (it was centred on 0, so it had missed the ramp). Found by listing every mesh and instance inside a box around the opening.
Checked: night view from the ramp (opening clear), pier, park, drone day and night, no console errors. Not checked: other things built in the hall frame that I have not listed (only the opening box was scanned).

## 2026-12-15 (scene-tidy 7): audit Galleria to SKY LED, river side
Scans in the browser (x -70 to 200, z 330 to 745): road cover scan 172 points, 1 hit (a canopy at 5.6 m on a residential road at x 196 z 495, fine); tree spacing scan 76 pairs closer than 2.4 m, all in the 94-tree 8 m planting around x 135 to 195, z 405 to 450 (Galleria front lawn): by eye (galleria, lawn views) it reads as groves, not merging, left as is; 0 duplicates. Soft ground patches over the wall: none (fixed earlier today). Gangway opening: clear. Found and fixed: the falling and fallen blossom petals were flat five-sided discs (`decor.js`), close to the ground they read as pink pentagons; now a teardrop petal shape (`petalShape`).
Not fixed, listed for the user: Galleria foreground is a plain mown strip between kerb and shopfronts; the ground behind the Galleria towers is one flat green; the far south end of the SKY LED lawn has few trees. Not checked: the sides and back of the river-front buildings, building fronts at eye height.

## 2026-12-15 (polish): Galleria front strip and south SKY LED lawn
User: do not go behind the front buildings; fix the remaining weak things. Done (reference: the existing Galleria hedge and lamp rhythm in `galleria.js`, the flower-drift rule in `centralpark.js`; no new web photos this pass, planting is by eye).
- `galleria.js frontage()`: a second band of planting on the plain grass between the hedge and the street, 8.4 to 9.8 m from the building line: clipped shrubs every 3 m, a drift of 4 flower clumps in front, one colour per 12 m (pink, white, yellow). Kept off street corners (not within 8 m of a side end) and two spots found by a test ray (`KEEP`). Test ray on 84 points: none on asphalt after the keep-outs.
- `centralpark.js`: five groves of 3 to 4 trees (z 624 to 726, 15 to 19 m inland of the wall) between the flower drifts at the south end of the SKY LED lawn, with the usual understorey.
- Not done on purpose: the flat green ground behind the Galleria towers (behind the front buildings).
Checked: galleria, lawn, skyled, drone day and night, no console errors; looked at galleria day, skyled day and a night top-down of the south lawn. Weak: the Galleria strip planting is small from the drone view; the south-lawn groves were judged from one angle.

## 2026-12-15 (scene-tidy 8): lamp post in the middle of the dock landing
User screenshot: a lamp post stood in the middle of the floating dock where the gangway lands. Cause: the dock lamps in `pier.js dock()` are placed every 10 m from -half+6, and one fell at z 0.2, straight in line with the ramp. Now lamps within 3.5 m of the middle are skipped. Checked: night view from the ramp onto the dock (clear), `npm run check` pier night below.

## 2026-12-15 (scene-tidy 9): benches and lamp pole in line with the gangway
User screenshot from the ramp: benches and a black pole stood straight ahead of the ramp. Found by ray from the screen position: the pole was a fairy-light post in `pierlight.js` (posts every 12 m from z -36, one at z 12, the gangway opening); two river-side benches in `decor.js station()` (z 10 and 14) and one in `pier.js` (z 13.2) were also in the opening; the park lamp at z 361 (`centralpark.js lampRun`) stood 2.6 m from its edge. Fixes: fairy-light posts moved to z 6 + 12k (the string now passes 3 m up over the opening); benches skipped within 2.6 m of the opening centre; park lamps skip the gangway gap +/- 3.5 m.
Checked: night view from the ramp (clear path across the plaza), `npm run check` pier, park, drone day and night below. Not checked: day-time angle.

## 2026-12-15 (hifi-polish): flower ring round the fountain lawn
Weakest place found by eye-level and drone shots from Galleria to the SKY LED board: the mown lawn beside the fountain (drifts kept 17 m clear of the fountain, so nothing grew there). Added ten drifts at 20-23 m from the fountain centre (pink, yellow, white in turn, with clipped shrubs and painted beds), only inland of the wall (`water(z)+9`) and clear of the road (`road(z)-15`) (`centralpark.js`). Reference: no new photos; planting follows the existing sunflower-park and lawn drifts (a guess, not surveyed).
Checked: skyled, lawn, park, drone in day, sunset and night with `npm run check`, no console errors; looked at a sunset shot of the fountain lawn (beds visible, small from above). Not checked: eye height beside the fountain. Still weak: grass between the beds is still plain; drone fps in headless 24-25 on this run (machine load).

## 2026-12-15 (scene-tidy 10): fountain plaza paving hidden under the lawn
User: the fountain area showed detail only when the camera was close. Cause (found by painting the paving mesh red with depth test off, then listing what covered it): the park lawn strip (`centralpark.js` strip helper, 52-vertex mesh at y 0.1) has a polygon offset of about -20, which beat the plaza paving 0.1 m above it, so the grass drew over the tiles, bench feet, ring-bed rims and east walk from every distance (the plaza looked like plain lawn). Fix: `stoneDetail()` material now has polygonOffset -60, so paving, walks and bed rims stay on top. Side effects fixed: the east walk (hidden before) ran onto the road; it now ends 3.5 m before `roadAt(z)`. Also kept the soft lawn patches 16.5 m off the fountain centre and shrank the new ring flower beds to 7 m, moved to 22.5-25 m.
Checked: skyled, lawn, park, drone in day, sunset and night (no console errors, 44-60 fps headless); a day shot from the drone shows the paving ring, four planters, bench ring and walks. Not checked: eye height at the fountain; other stone-material pieces in `centralpark.js` (benches, walks) beyond the drone view.

## 2026-12-15 (scene-tidy 11): fountain close-up and the big trees over it
User screenshots (close drone view): plaza paving still green, a big crown over the basin. Findings: the stone depth offset I set to -60 earlier was too strong, it pulled the basin floor over the water and the bed soil over the flowers up close; now -26 (just beats the lawn's -20.4) in `stoneDetail()`, and the bed soil has its own plain material (`centralpark.js`). The big crown was a hero rain tree at [17, 548] in `far.js heroTrees` (10,060 leaf instances), plus one at [30, 575]: both removed. Also no `shade` tree within 26 m of the fountain (filtered after all draws, so the rest of the planting keeps its places).
Checked: close and far drone shots of the plaza (paving, water, planters with flowers visible, no crown over the basin) and `npm run check` below. Not checked: eye height; other views that might have used those two hero trees as a skyline feature.

## 2026-12-15 (hifi-polish): basin floor decoration readable from far, plain white paving outside
User: the flower design inside the water is only visible when close; the outside floor should be plain white (I had first painted a flower on the paving, removed on request). Changes in `centralpark.js`: paving circle now a plain off-white inlay (6.6-15.5 m) over the tiles; the basin floor mosaic redrawn in the ring that is not hidden by the centrepiece (0.46-1.0 of the 4.84 m radius): bright and deep teal, white rim with coral beads, sixteen yellow and coral lotus petals edged white, green leaves between them; water tint made clearer (opacity 0.1) and the floor given a day glow (emissive 0.55). Reference: the real basin (Cong vien bo song Sai Gon) as described in the earlier mosaic comment; the colours and petal count are my own (a guess).
Checked: close and drone shots in day (pattern readable from 40 m up) and `npm run check` (skyled, lawn, park, drone, day, sunset, night; see run below). Not checked: the basin at night close up; eye height.

## 2026-12-15 (scene-tidy 12): basin pattern only visible when close
User screenshot: only the near half of the basin floor pattern showed; the far half was dark, and more appeared as the camera came closer. Cause: the water was a glossy clear-coat material, so at a low angle its sky reflection covered the floor, and the basin wall (floor 0.33 m above the base) hid more of it. Fix in `centralpark.js`: water clearcoat off, specular 0.12, env map 0.25; floor raised to +0.5 and its caustics to +0.515. A drone shot at 13 m and one at 7 m height now show the whole ring of petals, including the far side. Checked those two shots in day only (and `npm run check`, see the run below); not checked at night or at eye level.

## 2026-12-15 (scene-tidy 13): basin floor dark beyond ~90 m
User screenshot (about 100 m up): the basin interior was dark brown with no pattern. Cause: depth offsets grow with distance; the stone (offset -26, added to keep the paving over the lawn) drew its grout and wall over the floor 0.3 m above it. Fix in `centralpark.js`: floor material offset -48, caustics -50, water -52 (all stronger than the stone's -26). Checked a 100 m oblique drone shot before (dark) and after (pattern visible) in day, and `npm run check` below. Not checked: night from far.

## 2026-12-15 (scene-tidy 14): plaza details lost from far (white overlay, grey paving)
User screenshot (about 60 m up): planters looked white inside, paving mid grey. Causes: the white overlay I added drew over the planters' soil and flowers from far (removed); the shared weathered stone material turned every tile mid grey, and two stone materials shared one compiled shader (fixed with a cache key in `stoneDetail`). The ring tiles are now their own mesh with a plain vertex-coloured white material (`PAVING` palette, depth offset -26), joints thinned (0.008 rad) and the grout bed made light grey; the dark granite band lightened. All in `centralpark.js`. Checked 60 m and 20 m drone shots in day (clean white plaza, planter flowers and basin pattern visible) and `npm run check` below. Not checked: night, eye height.

## 2026-12-15 (scene-tidy 15): people removed from the fountain plaza
User screenshot: people standing on the plaza looked half-bodied (legs sunk in the paving) and loaded in only when the camera came close. Fix in `centralpark.js folk()`: the loop that placed 14 people standing in a ring round the fountain no longer places them (random draws kept so other people keep their places). The kite-lawn people and riverside walkers are unchanged. Checked a 14 m drone shot in day: plaza clear, no people. Not checked: other lights by eye.

## 2026-12-15 (scene-tidy 16): no walkers in front of the SKY LED board
User screenshot showed two people on the stretch between the fountain plaza and the SKY LED board. In `centralpark.js folk()` the 12 riverside walkers now walk only z 420 to 530 (was 420 to 590), so nobody walks on the fountain and board stretch. Standing people on the kite lawn and sunflower paths are unchanged (the scan of that part of the lawn and the board platform showed no one). Checked an aerial shot of the plaza, lawn and board in day: no people; `npm run check` below. Not checked: night by eye.

## 2026-12-15 (scene-tidy 17): no riverside walkers at all
User asked for no people walking in front of the sunflower field. In `centralpark.js folk()` the 12 walkers on the riverside path are removed (draws kept). Earlier today they were already cut back to z 420-530; now none. Standing people among the sunflowers are unchanged. Checked an aerial day shot of the sunflower field and river path: nobody on the path; `npm run check` below. Not checked: night by eye.

## 2026-12-15 (hifi-polish): survey Galleria to SKY LED river side, river-walk benches
Survey (eye-height shots from the river and on the walk, aerials of the north and south lawns, day): the promenade, sunflower field, fountain plaza and groves read well; the weakest thing was that the long river walk (z 430 to 700) had lamps but nowhere to sit. Added in `centralpark.js` (after `lampRun`): about nine stone-slab benches with a timber seat and low back, facing the water, every 31 m beside the walk, kept off the fountain plaza, the gangway way and under lamps. A down-ray at one bench spot (x 34.5, z 463) hit the timber seat at 0.63 m, so they are built; I could not get a clean screenshot of one (trunks and my camera being moved by clicks), so how they look up close is NOT checked. Still weak: the big south lawn (z 600 to 730) is open grass between sparse groves; the strip between the sunflower field's south end and the Galleria is plain. Reference: no new photo research this pass (a bench is a plain stone-and-timber type like the fountain's).

## 2026-12-15 (hifi-polish 2): winding garden walk on the south SKY LED lawn
Survey: the road side of the south lawn (z 604 to 726, between the groves and the road) was bare mown grass; the Galleria-side strip (z 340 to 415) already has path, shrub beds and trees, so it was left. Added in `centralpark.js` (before the painted-bed pass): a pale stone path 2.4 m wide with a darker edge line, swaying about 3 m either way, 11.5 m inland of the road edge; flower drifts (pink, yellow, white in turn, each with three clipped shrubs, painted bed under it) on alternating sides every 8 to 11 m; a small tree opposite every third bed. Checked an aerial day shot: the path and drifts show down the lawn. No new photo research (garden walk by eye; a guess for the layout). Not checked: night and eye height on the path; the bench idea for the walk was not added.

## 2026-12-15 (finish pass): garden-walk lamps, dark road, what could not be done
- Night eye-height shot of the south garden walk: the path was dark, so `centralpark.js` now has low bollard lamps every 16 m along it (slim post, warm cap, soft light pool).
- Dark road at the far right of the drone view: `roadlight.js` only lit trunk to tertiary roads; residential and unclassified roads (9 m) are now lit too. I could not pin the exact road by ray (the drone view keeps flying), so this is the likely cause, not confirmed by a before/after screenshot.
- Rock pond with the egret and its fence and platform: NOT found. Egrets stand round the meadow pond (`wildlife.js`) and on the postcard piles, none with a rock ring and a lit fence; needs the user's camera position.
- Renaissance and Hilton: looked at Bing image results for the Renaissance (cream tower, reddish annex, lit porte-cochere). Our model is the right type (cream slab, rose base, arches); the real tower has stepped top and banded windows. Left unchanged; a Street View photo of the front would let me match it.
- Reference pages: Bing Images (cookies declined) for Renaissance Riverside Hotel Saigon.

## LATER (marked by the user, 2026-12-15): out of the Galleria to SKY LED focus, fix later
- Rock pond with the egret, and its fence and platform error: not found; needs a camera position (`__w.camera.position`) from the user's view.
- Renaissance Riverside and Hilton fronts: less exact than Mê Linh Point; need a Street View photo of each front.
- Dark road at the far right of the drone view: residential roads are now lit (`roadlight.js`), unconfirmed.
- Sides and backs of the river-front buildings; ground behind the Galleria towers (left flat on purpose).
Focus for now: only the river side from the Galleria to the SKY LED board.

## 2026-12-15 (hifi-polish): what is left, Galleria to SKY LED, river side (audit only, no code changed)
Sixteen cameras (11 from the river, 5 raised) in day, sunset and night, no console errors; reviewed all 16 in day, 15 at night, 3 at sunset. fps not measured. Reference: Bing Images results for the Galleria and Opera Residence (thumbnails only).
1. South lawn at z ~600: straight seam between bright flat green and the muted lawn, with round see-through patches beside it.
2. Railing along the wall missing from just south of the station lawn to z ~600 (sunflower field and fountain); it starts again at the seam.
3. The plain blue blocks between the Galleria and the Opera (OSM ring at 387,159 and the one behind) are generic `far.js` extrusions with random heights.
4. Night: sunflower walk, fountain-side lawn and temple roofs dark; only the far row of sunflowers is lit, the near field is brown.
5. Station: the road-side roof letters (`stationroof.js lettering`, DoubleSide) read backwards over the ridge from the river. Lamp halos shine through the dock roofs (`glow.js`).
6. SKY LED: white slogans blow out at night; pink spill on the road has hard edges; the paving under the board is bare.
7. Bare pale paving round the Riverstage flower beds.

## MARKED (2026-12-15): inland side of the Galleria to SKY LED stretch, to polish next
Seen in aerial day shots from the river looking east (x -50 to 130, z 420 to 640). The river side is done; the land behind the road is weak:
1. The plain behind the SKY LED board (x 60 to 250, z 560 to 760) is one flat mottled green and brown field with a few faint mown rectangles and nothing planned on it.
2. Isolated towers stand in that field with no podium, plaza or road frontage.
3. The back of the SKY LED board is a bare steel frame with no planting at its foot.
4. The terraced residential complex in the user's screenshot (grey roofs, rooftop planting) sits in an open lawn; its position was not pinned (the drone tour moved), so it is not located yet.
Rule: no far-field trees (memory); only planned areas get planting.

## LATER update (2026-12-15): only front things now
User: fix only the front things (the river-facing side, Galleria to SKY LED). The inland side (ground behind the LED board, isolated towers, back of the board, terraced complex) and the buildings themselves are LATER, together with the earlier LATER list above.
Front-things check (eye height, one shot each): river-walk bench by day (wood-and-stone bench seen on the walk, fine), fountain at night (basin pattern and jets fine), south garden walk at night (bollard lamps glow, path readable). No new fixes needed; the front stretch is done as far as checked.

## 2026-12-15 (hifi-polish + scene-tidy): clear errors 1, 2 and 5 of the audit above
No new photo research (error fixes only).
- **Root cause of the missing railing** (and of hidden sunflowers, fountain beds and, probably, the "half-sunk" people): the lawn strips in `centralpark.js strip()` had a polygon offset near -20. Seen from the river that pulls the grass up to about 12 m toward the camera, so it was drawn over whatever stood on it. Now about -2. The offsets raised to beat it (paving -26, basin -48 to -52, beds -14, patches -8 and -10, picnic rugs -30 in `decor.js`) are down to -3 to -5. Do not raise them again; fix heights instead.
- **Lawn seam at z 612:** one lawn in the same ground material as the south lawn (`lotGround 'lite'`) and one river walk now run from z 414 to 736, following the surveyed wall (`bankS`, `shoreAt`, `onRiverWalk` in `layout.js`). South lamps and benches moved beside the walk; planting on the walk is filtered out (`centralpark.js`, `far.js`).
- **Round patches:** their alphaMap was white with canvas alpha, and an alphaMap reads the colour, so they drew as hard discs. Now a white to black gradient (`centralpark.js`, `far.js`).
- **Station:** roof letters are front side only (`stationroof.js`); dock halos sit on the four real lamp heads (`pierlight.js`). A solar lamp standing in a fountain bed was removed.
- **Checked:** own cameras from the river, above and at eye height (day, night; sunset before the last planting filter); check run on drone, skyled, park, pier, river, stage in three lights, no console errors. A first `npm run check` gave mixed-up views (another run seems to have shared port 9339), so its numbers were discarded.
- **Still weak:** the walk is one plain slab and ends square at z 736; audit items 3, 4 (walk and temple), 6 and 7 are open.

## 2026-12-15 FINAL CHECK, Galleria to SKY LED river front
Full `npm run check`: 11 views (drone, bird, street, river, bridge, opera, stage, park, temple, expo, meadow) x day, sunset, night = 33 screenshots, no console errors (first run ended early with an unsettled-await warning, so it was re-run; the second run completed). fps in headless Chrome 18 to 60 (lowest: bird/day 18, drone/day 23). Looked at park-day, river-night, bridge-night and earlier eye-height shots (bench, fountain night, garden walk night, sunset from the water). Still open: see the LATER lists above. Nothing committed.

## 2026-12-15 check of the named places
`npm run check -- --views=garden,opera,funpark,expo,cafe,katinat,djoy,highlands` in day, sunset, night: 24 screenshots, no console errors, 23 to 60 fps (garden 23 to 29, 50M tris). Looked at garden-day, opera-night, funpark-day, expo-day, cafe-day (Starbucks), katinat-night, djoy-day (pickleball), highlands-sunset. Weak: the Glass House pavilion is a red Chinese-style roof with lantern and bell (art rules say no Chinese-style motifs, noted as under review in the skill); the Katinat sign glow is very bright at night; there is no view named bazaar (expo is the Planning Exhibition Center); playground.js was not looked at on its own. Not fixed, only reported.

## 2026-12-15 bazaar and Katinat glow
User: the "bazaar" is the market with tents near the pickleball courts and Katinat; the Glass House stays as it is (pavilion untouched). Bazaar = the street-food market lot in `bank.js` (8 striped stalls in two rows, cafe umbrellas, x 134 to 200, z 220 to 262). It was a few umbrellas on a wide empty paved lot. Added: three loose rows of umbrellas toward the courts (kept off the pads and inside the market polygon) and warm festoon light strings across the stall aisle (seven strings, glow at night). Katinat (`katinat.js`): night glow of the roof bands 0.7 to 0.4, letters 0.5 to 0.26, small sign 0.35 to 0.22; the name no longer blows out. Checked a night eye-height shot of the bazaar and of Katinat; full check below. Not checked: bazaar by day after the change, Katinat by day.

## 2026-12-15 the blue blocks between the Galleria and the Opera, rebuilt (`metropole.js`, new)
User: "Yes, rebuild them". **What they really are** (Google Maps labels set against our outlines): OSM 1125 (big blue corner block) = the Galleria's third building; OSM 1319 = The Hallmark; OSM 1320 = The METT; The Crest is missing from OSM, its outline is read off Google Maps. OSM 1321 (thin strip beside The METT) is on neither Google Maps nor the photos, so it was taken out.
- **References** (looked at, none downloaded): aerial from the river side (infocanho.com), aerials of The Hallmark / The METT / The Crest and a street view from the bridge road (maisonoffice.vn), The Crest from the north (infocanho.com), aerial toward the river (laodong.vn), view from the river (mda.com.vn), Galleria corner at dusk (bmwindows.vn), The Hallmark at dusk, developer's picture (cbrevietnam.com). Floors: Hallmark 30 with the lowest 3 or 4 for shops (sources differ), METT 23 (maisonoffice.vn), Crest 24 (cafeland.vn). Satellite view would not load; the map view did.
- **Built:** `galleria.js` now has its third building (`GALLERIA_W`, tower on its own outline `GALLERIA_W_TOWER`) in the same style as the other two, with street planting kept off the roads. `metropole.js`: The Hallmark (dark blue glass, slots, pale fins, bronze sign panels, canopy), The METT, The Crest (cream piers, balconies, three stepped blocks, bronze crowns, tallest toward the river), glass podiums with lit shops, planted roofs with beds and benches, street trees.
- **Also fixed:** shrubs on all the Galleria's top roofs stood 0.7 m outside the roof edge, in the air. The rain tree in front of the corner moved from [342, 152] to [328, 161] (it would have stood in the facade).
- `far.js`: the generic blocks are worked out and then taken back, so the random heights of every other building stay the same. `streets.js`, `far.js`: trees skip `inMetropole`.
- **Guessed:** heights in metres (floor counts x about 4 m offices, 3.45 m flats), where the towers sit on their podiums, crowns, roof gardens, shop interiors. **Prettier than real:** lit slots and crowns, fuller roof gardens.
- **Real brand names used:** The Hallmark, The METT, The Crest (building names only).
- **Checked:** own cameras at river, air and street height (day, sunset, night); check run on drone, opera, galleria, river, street, park in three lights, no console errors. After the last edit (The Crest's own window sheet) only a night close-up and drone / river / park by day were re-run. Triangles in the drone view: 28.0 to 28.7M, against 28.6M before. fps by day, with the towers / without: drone 25 / 30, river 29 / 30, park 30 / 30. These were read on a nearly empty battery, not back to back, so they do not settle whether the towers cost speed; measure again on mains power before the next live push.
- **Still weak:** the real Galleria has rust-bronze frames and white wall fins, ours has pale slabs on all three blocks; the shop rooms are flat pictures behind the glass; the land behind the towers is bare grass.

## 2026-12-15 scene-tidy scans of the Galleria to SKY LED river front
Scans (area x -60 to 260, z 330 to 745): road cover 233 points, 6 hits, all tree canopies at 3.6 to 5.9 m over side roads near x 200 to 247, z 495 to 505 (fine, overhang only). Tree spacing: 79 trunk pairs under 2.4 m, nearly all one 94-instance planting in the lawn south of the Galleria (pairs 0.1 to 1.4 m, crowns fused), 0 exact duplicates. Fix: `plant()` in `plants.js` now drops a full-grown tree closer than 2.4 m to one already kept. After: 10 pairs under 2.4 m, all 1.8 to 2.35 m (young street trees at x 55, z 341 to 345 and x 46, z 368 to 370, and three trees at x 166 to 168, z 352 to 355); left alone as fine. New work checked by ray: river-walk benches 5.5 to 6.8 m from the nearest trunk, south garden walk 3.1 to 6.3 m from trunks (one point 13.7 m, open lawn). Not covered by the scans: road edges, footways, two hand-built places clipping, flicker between flat layers.

### Deployed 2026-12-15
Commit 604e0ae pushed to GitHub main, then `npx vite build` and `npx wrangler pages deploy dist --project-name saigon-riverside`: https://28c5a8fc.saigon-riverside.pages.dev, main address https://saigon-riverside.pages.dev. Checked that the live page serves the new script file. Not looked at in a browser, and not tested on a phone.

## 2026-12-15 follow-up scans: flicker, sunk props, road edges, thinned lawn
River front strip (x -40 to 70, z 345 to 740, 912 rays down through every plain mesh): 13 spots where two layers sit within 0.012 m. All checked: each pair has a different polygonOffset (lawn -1.84, path -2.2, white strips -2.44, stone -3.2 to -7), or is one strip overlapping itself, so no flicker. Instances scan (x/z of the strip): 0 sunk props; the "high" ones are the SKY LED board and its lights, and butterflies. Looked at: the thinned lawn by the Exhibition Center from 60 m and from eye height (trees even, crowns separate, no gaps), the sunflower field at eye height, the south road edge and kerb. Nothing needed fixing. Not covered: footways under buildings, every single kerb end.

## 2026-12-15 checklist for Galleria to SKY LED and Galleria night polish
Wrote `docs/CHECKLIST_GALLERIA_TO_SKYLED.md` (every place and building front in the stretch, with view, light seen and status). Polish from looking at the night shots: Galleria tower windows were big white blocks that glared (towerWall strength 1.15 to 0.8 for the two Galleria walls, `galleria.js`) and the name sign THE GALLERIA was unreadable at night (sign glow 0.9 to 1.6). Checked galleria at night by eye after the change. Weak: pond/fence error and bridge and bird fps still open.

## 2026-12-15 frame rate: hide meshes under about 3.5 pixels
Cause looked at: the bridge and bird views (25 and 22 fps headless) draw 5.4k and 7.3k calls against 3.7k in the drone view (37 fps); about 3,800 separate meshes are in view in the bird view and 762 of them are under 3 pixels across. Tried first: redraw shadows every 3rd frame above 45 m, no gain, reverted. Kept: `shrinkSmall()` in `main.js`, every 15 frames takes meshes whose world radius / distance is under 0.0025 off the camera layer (not skinned, not reflectors, not shader-moved ones under 5 cm), and puts them back when the camera nears. Draw calls: bird 7297 to 6305, bridge 5400 to 5000, drone 3700 to 3400, street 3400 to 3050. Looked at bird-day and drone-day after: no visible change. Headless fps swings 15 to 60 with machine load between runs (first day pass: bridge 40, bird 30; later night pass: bridge 18, bird 17), so the fps gain is not measurable here; draws are. Full check: 33 screenshots, no console errors.
Pond with rock ring, egret and light fence: the quay (view `quay`, rock revetment, egrets, railing with a light line) matches the description and looks clean day and night; I could not find a fence or platform error there. Needs the user's screenshot or camera position.
Chinese-style items (temple, Glass House pavilion): user said they are fine, no change.

## 2026-12-15 simple checklist and D-JOY arch sign
Rewrote `docs/CHECKLIST_GALLERIA_TO_SKYLED.md` as a plain done list of every building, apartment and thing from the Galleria to the SKY LED board. Fix from looking at funpark-night: the D-JOY arch sign face was blown out white (night boost 0.55 to 0.16 in `djoy.js`), now readable. Not looked at closely: Phúc Long counter, drop tower, House of Paint. Check: funpark, djoy, galleria, skyled at night, no console errors.

## 2026-12-15 last three small places: Phúc Long, D-JOY drop tower, House of Paint
Looked at each at eye height, day (drop tower also night). References: Bing image search for Phúc Long at the Thủ Thiêm station (green pavilion with deep flat roof, PHUC LONG sign, glass walls, river seating) matched the model; Bing found no photos of the drop tower or of House of Paint beyond the one interior photo already used. Changes: Phúc Long interior was bleached white by day (back wall emissive 0.85, ceiling 0.6, frost 0.4 all day long): now day 0.25 / 0.2 / 0.12 with the night totals kept (`phuclong.js`). Drop tower (blue lattice, red-striped head, beacon, chasing lights, queue fence) and House of Paint (black shopfront, pink-tube sign, cubby wall of cans, giant can, mural wall, chair) already match their notes; left as they are. Brand names on signs: Phúc Long (oval logo), D-JOY. Checked pier, cafe, funpark, djoy in day, sunset, night: no console errors. Not checked: Phúc Long at night close up after the change.

Final: Phúc Long checked at night close up (warm, readable). Full npm run check: 33 screenshots, no console errors. Checklist file updated; nothing in the Galleria to SKY LED stretch is left except the fps note.

## 2026-12-15 new skill
Added .claude/skills/1-area-qa/SKILL.md: how to run a full 3D quality and error check of one area and write the done / note / open checklist (scope, place list, npm run check, profile, the four scans, eye-height shots in day and night, checklist file, log). Built from the Galleria to SKY LED pass.

### Deployed 2026-12-15 (second)
Commit 85075e7 pushed to GitHub main; vite build then wrangler pages deploy dist --project-name saigon-riverside: https://11f08048.saigon-riverside.pages.dev, main address https://saigon-riverside.pages.dev. Checked that the live page serves the new script file. Not opened in a browser.

## 2026-12-15 area QA: District 1 bank, Saigon Marina to Renaissance Riverside
Checklist: docs/CHECKLIST_D1_MARINA_TO_RENAISSANCE.md. Looked at each place from above and at eye height in day and night where listed; machine checks (npm run check 33 screenshots, and d1walk/d1bank/d1north/d1wall x3 lights) pass with no console errors, fps 34 to 60 headless. Scans: roads clean, flicker none visible, sunk none visible, duplicate or close trees are leaf clouds hidden inside buildings (not changed). Weak: Renaissance and Hilton fronts need a Street View photo (Bing gave none); Marina stage is my reading of satellite. No code changed in this pass. Not looked at: night at eye height for Lotte, Hilton, Vietcombank, Marina far side.

Update: the 1-area-qa skill now has a step 4b that scores the look of every place (silhouette, materials, detail, light) and lists anything under 6 for rebuild. D1 checklist has the first scores.

## 2026-12-15 Marina polish: the three Grand Marina residential towers (hifi-polish)
Reference (Bing Images, 3 photos opened large): the TwoG Architecture aerial of Grand Marina Saigon (twog-architecture.com project page), the lk-tech.com night view "Grand Marina Saigon - JW Marriott & Marriott Residences", and the Marriott Residences press picture. Seen: dark glass shafts wrapped in pale vertical fins, dark corner columns, terrace ledges, crowns that step in under a dark cap, warm-lit windows at night. Before: three plain blue glass slabs with faint lines.
Changed `slab()` in `src/city/marina.js`: darker glass 0x4a6e98, pale projecting fins every 3.9 m, dark corner columns, a ledge and a dark band every 8 floors, a crown with two set-backs and a dark cap. Same boxes merged into the same mesh, so draw calls and triangles are unchanged (drone 3444 draws, 28.3M tris). `slab()` is also used by the far residential row near line 1007, so those towers changed too.
Checked: Marina aerial and close view by day, aerial at sunset and night; npm run check drone, bird, river, street x 3 lights: no console errors (fps 18 to 39 this run, machine was busy with the open browser; same draws and tris as before). Not changed: the lead icon tower, the stage, the podium and the lawn. Still weak: the seating steps in front of the stage are plain grey; the stage lawn is open grass. Tower layout is still my reading of the aerial, not surveyed.

## 2026-12-15 Marina: blue quay line, stage steps and lawn strips
User: the blue line at the Marina quay lags (shimmers) and fix the weak things. Cause: the night LED strips were 5 to 20 cm wide and 3.5 to 8 cm tall (the quay line, the stage-edge line and the terrace nosing lines), so they crawled and flickered at sub-pixel size when the camera moved.
Changed in `src/city/marina.js`: strips now 34 cm (quay), 26 cm (stage edge) and 12 cm (terrace nosing) wide, 7 to 10 cm tall, glow 2.2 to 1.5 and a lighter blue 0x7ec0ff, with a depth offset so they do not fight the paving. Stage terraces: warmer two-tone granite treads (0xe2d8c2 / 0xbcae92), richer timber seats with dark brackets, clipped shrubs and flowers at the tier ends. The two raised lawn strips beside the terraces got a clipped shrub rim and one-colour flower drifts (pink, white, yellow; was bare turf). Reference: none new (the stage and steps layout are still my reading of the Maps photo; no usable photos found).
Checked: Marina quay at night (the line is one soft continuous ribbon), stage terraces and strips by day; npm run check drone, bird, river, street x 3 lights: no console errors, +9 draw calls and +0.03M tris. fps this run 17 to 58, noisy because the browser tab was also drawing the scene. Not checked: the new planting at eye height at night; the lead icon tower and the Marina lawn behind the towers.
Marina second pass (same day): looked at the whole Marina again (aerial day, tower base, lawn at eye height, quay at night). The lead icon tower is a plain glass shaft on purpose (the code comment and the user's photos say the real one is a plain square shaft with ledges and LED screens), so I left it. The lawn and stage area look full from above. Quay line at night checked again: one steady ribbon. No new code in this pass. Still weak: the lead tower shaft by day is plain glass with dark bands (true to the photos, not rebuilt); stage and steps layout is my reading of Maps, no usable photos found.
Marina lead tower (same day, user asked to fix what was left): reference (Bing Images, 3 photos): maisonoffice.vn "Saigon Marina IFC | 02 Ton Duc Thang" day photos (two angles) and the meoffice.vn "Marina Central Tower 2 Ton Duc Thang" night render. Seen: a deep blue curtain wall with a fine vertical grid and fine horizontal lines, a pale ledge band with green planters at about 62% height (gold-lit at night), a slightly narrower upper block, a low crown. Our proportions (140 / 26 / 62 m) already matched. Changed `iconTower()` in `marina.js`: thin dark mullions every 3 m on both shafts (0x1c2733, 0.3 m), deeper blue glass 0x4a7fb8. Checked: aerial close view by day (fine grid, ledges read), npm run check drone, bird, river, street x 3 lights: no console errors, draws and tris unchanged (+0.03M tris). The stage and steps layout stays my reading of Maps (no usable photo found). Not looked at: the lead tower at night close up after the mullions.

## 2026-12-15 Le Meridien (and the Waterfront / Starbucks corner) on the District 1 bank
Reference: Bing Images, "Riverbank Place (Le Meridien Saigon)" photos on niceoffice.com.vn (a close day view) and 2dhreal, plus the maisonoffice-style listing views; Google Maps satellite at 10.78059,106.70775 (Waterfront block: a slanted block with a curved glazed road-side annex, ribbed skylight roof, roof garden with a green pool; Starbucks pin on the road side) and at 10.7787,106.7061 (Le Meridien block). Seen: a teal reflective glass block with a pale grey-white ribbon-window wing at its north end that stands a little taller, floor lines on the glass, a small white pod jutting from the road face, the sign on the roof edge. The model had one plain teal box. Changed `src/city/nexus.js` (after the `hotel(-6,-54,...)` call): spandrel lines at every floor on the road face and both ends, the wing (24 x 11 m, 86 m high) with 24 ribbon-window bands and pale fins, the white pod, all merged (two meshes). Checked: Le Meridien from the air by day (matches the Riverbank photo: block, wing, pod); npm run check drone, d1walk, d1bank, d1north x 3 lights: no console errors (fps 16 to 37 headless, d1walk 4.9k draws / 31M tris, same as before). Waterfront block: our curved road-side podium with a blue canopy already matches the satellite; the Starbucks corner (dark teal base with a small sign, under the Ba Son ramp) is plain but hard to see; left as it is. Not checked: Le Meridien at night close up after the change; the Waterfront roof garden and skylight (not visible from the ground). The wing side (north end) comes from the photo; the satellite is oblique so I could not confirm it from above.
Weakness pass (same day, user asked "no weakness left?"): Le Meridien at night close up looked at after the wing change: fine (lit window blocks, wing bands, sign). Starbucks Waterfront corner looked at at eye height, day and night: the shop and its code are already detailed (glazed front, bar ledge, slats, fascia, tables, palms, entrance steps); what is weak is a large plain dark-navy curved wall of the tower base just north of the shop at pedestrian height. Not fixed: no photo of that wall found, and it belongs to the generated tower base. Still open: Nexus, Lotte, Tôn Đức Thắng row, Bạch Đằng station, Hilton, Renaissance, Vietcombank, Mê Linh Point were not re-scored this session; stage layout is still a guess.

## 2026-12-15 Waterfront base wall and Le Meridien wing base
User: fix the plain Waterfront wall, find weaknesses and details first before the next place. Cause: the Waterfront base (`base` prism, 0..9 m, dark navy 0x3f5b6a in `waterfront()` of `src/city/nexus.js`) had shop glazing only above 4.2 m on the road segments within 14 m of the Starbucks pin, so at walking height it was a blank dark wall; the entrance glazing in the Starbucks group (`marina.js`) sits behind that prism face. Fixed in the `else` branch: teal shop-front glazing from the dado up to the curtain wall, a stone dado with a pale cap, bronze mullions, a transom and warm lit bays after dark. Le Meridien wing (`nexus.js`): added a dark glazed ground floor, stone plinth and pale cap so it meets the ground like a building. Reference: Google Maps satellite and Street View notes already in the code comments, Bing photos of Riverbank Place (Le Meridien); no new photo of the Waterfront shop front found, so the shop front pattern is a guess. Checked: Waterfront corner at eye height, day and night (the wall now reads as a glazed shop front, warm at night, a little bright); Le Meridien front and wing base; npm run check drone, d1walk, d1bank, d1north x 3 lights: no console errors, draws unchanged (d1walk 4.9k / 31M tris), fps 26 to 44 headless. Not checked: the wing ground floor from the ground after the last edit (built, not looked at).
Waterfront follow-up (same day, user: remove the Starbucks if it is an error, then check around for weak 3D): removed the Starbucks shop at the Waterfront corner in `src/city/marina.js` (glazed front, bar, counter, tables, palms, slats and the STARBUCKS fascia; only the terrace paving stays): it stood behind the tower base and only a sign and a dark box showed. The lit panes added to the Waterfront shop front showed as pale blue patches by day, so they are now dark (0x2f5f6a) and still glow warm at night (`nexus.js`). Found while looking around: the Ba Son ramp underside had a green mossy marbling on its concrete panels (grain3d 'mossy_rock' at 0.28 in `bridge.js`); lowered to 0.1 so the concrete reads grey. Checked: Waterfront corner at eye height from the road, day (clean glazed base, planters, trees); npm run check drone, bridge, d1walk, d1bank, d1north x 3 lights: no console errors, draws and tris unchanged (fps 18 to 39 headless, noisy). Not checked: the soffit from under the ramp at night after the grain change; the bridge deck top at night.
Waterfront south corner scene-tidy (same day, user screenshots of the corner under the canopy): three errors from one rule in `waterfront()` (`src/city/nexus.js`): the curved corner segments that turn toward the lawn were treated like the road-facing front. (1) the yellow barrier rail ran over the lawn and ended in the air; (2) the stone steps and a dark planter led onto the grass; (3) the lawn-facing base was the bare navy prism. Fix: road-front detail (canopy glazing, plaza, steps, planters, pavement, trees, rail) now only where the wall normal faces the road (`ox > 0.6`); the other segments get a stone-clad base with a plinth, a dark glazed band, a transom and fins. Checked: three eye-height shots of the corner (rail and steps gone, clad wall with windows reads), npm run check drone, d1walk, d1bank, d1north x 3 lights: no console errors, draws and tris unchanged (fps 17 to 29 headless, noisy, machine was busy). Not checked: the corner at night; the dark navy strips at the joints between clad segments are still visible.

## 2026-12-15 Night view of the Marina to Le Meridien towers
User: check the night view of the buildings and their light. Looked at (night, eye height and aerial): Waterfront corner, Marina twin apartment towers, Le Meridien front and wing. Found: (1) the Marina twin towers and Le Meridien windows glared as blown-out white blocks (lamp 1.35 plus a cool white-blue share of 14%); (2) the Waterfront tower windows lit salmon pink, because `lightWindows` in `src/city/paint.js` tints a few towers pink, blue or red by 46 m map cell. Fix: `lightWindows(material, wide, tall, calm)` got a calm mode (warm lamps only, no tower tint, strength 0.95); `glassMaterial(calm)` in `marina.js` passes it; used by all glass in `nexus.js` (Nexus, Le Meridien, Waterfront) and the three Marina apartment towers (`marina.js` line 594). The lead tower LED screen and the far skyline keep the old style. Checked: night shots of the Marina twins, Le Meridien and the Waterfront corner (warm, readable, no glare); npm run check drone, bird, river, d1walk, d1bank, d1north x 3 lights: no console errors, draws and tris unchanged (bird night 20 fps, d1walk 21, headless noisy). Not checked: Nexus and Lotte at night close up; sunset look of the calm windows.

## 2026-12-15 View switch: Sky, Walk, River (visitor perspectives)
User asked which view is best for a visitor and for a switch control on the website. Answer: no single view is best; the drone is the best first look (the whole place, default), eye-height walking is the best for the detail, the river view is the best for the skyline. So a small three-button pill under the top bar (`#mode` in `index.html`, `MODES` in `src/city/main.js`): Sky flies to the drone view, Walk to the riverside walk at eye height (`walk`), River to the boat view. The active button follows whichever view is current (every bar view is mapped to one of the three; the District 1 views d1walk, d1bank, d1north, d1wall are mapped to Walk but have no bar button yet because that bank is still being polished). It hides with the words (Aa) and in quiet mode. Checked: clicked all three in the dev page (flies, button follows, no console errors); npm run check drone, walk, river, bird, d1walk x 3 lights: no console errors (first run lost the page object once, a one-off; re-run clean); headless fps 13 to 35 (bird 13 to 16, machine busy). Not checked: touch on a real phone; keyboard focus order.
Deployed (view switch release): commit 2b3b569 pushed to origin/main, built and deployed with wrangler pages deploy to https://saigon-riverside.pages.dev. Live page serves the new script file and the Sky/Walk/River buttons. Not opened in a browser or on a phone.
Keyboard shortcut for the view switch (same day): `[` and `]` step back and forward through Sky, Walk and River (`src/city/main.js`; no Ctrl combos because Ctrl is the spin key; Tab and letters were avoided because W A S D E Q and most letters are taken). Tips on the three buttons and the key hint line now mention it. The mode button is also lit at load. Checked: pressed `]` three times and `[` three times in the page (cycles correctly, button follows); npm run check drone, walk, river x day, night: no console errors (headless fps 10 to 24, machine busy, a dev tab was rendering too). Not committed or deployed yet; not tried on a keyboard with a non-US layout.


## 2026-12-17 Every Half on Ton Duc Thang
Local preview http://localhost:5173/?view=everyhalf&light=day. Used Dream House design views https://xddreamhouse.vn/every-half-coffee-ton-duc-thang-g809.html for the right-hand capsule sign, stone piers, recessed glazing, counter and seating. Kept the existing footprint. Opened the Lotte hedge, moved the tree and cleared overlapping plants. Build passed with a chunk size warning. Windows adaptation of scripts/check.mjs at eye height, day/sunset/night 42/33/35 fps, no console errors. Still approximate, particularly upper wall finish and dim interior. Aerial review and hotel fronts remain open.

## 2026-12-17 Kim Ngan junction and wharf
Local views ?view=kimngan, ?view=wharf and ?view=wharfgate. Judgments from screenshots, day/sunset/night, Windows adaptation of scripts/check.mjs. No console errors, build passed.
- [x] North arc 7/10. d1streets/far fill the inter-road seam and replace broken kerbs with a painted splitter. life.js smooths the closed route. Four lanes at 0.1 m intervals, largest step 3.67 to 0.18 m. 12,884 new samples, minimum centre clearance to estimated primary road edge 2.76 m. No vehicle body collision test.
- [~] Cafe corner 6/10. Three blocking trees cleared, path tapered and windows softened. New side glazing in tdtrow is inferred, not photo verified. Headless street 36/38/41 fps, aerial 33/50/51. Scene tidy road scan before and after 69 centre points, 0 flags, no duplicate or close tree pairs within the scanned groups. Not a complete edge or flicker test.
- [~] Wharf 6/10. Removed duplicate landward rail and joined promenade to deck with a ramp in riverwalk.js. Visual check only. Water-facing views 19-22 fps, 32-34M triangles. Next profile distant geometry and reflections from wharfgate. Phone, deployment and rest of district unchecked.

## 2026-12-17 Ton Duc Thang wharf only
The separate skyline trial was undone. Kept the previous road and gate work. Views wharf, wharfwalk and wharfgate. The wharf in tdtrow.js keeps the existing site layout. Exposed pile rows and beams, stone and terracotta paving, slate inlay, curved palm beds, slatted benches and green twin lamps with night pools are an interpretation. The new walking and gate presets in main.js allow eye height.
Reference context for the river edge, park beds and lamps, not a survey of this deck:
https://www.xanhsm.com/news/bao-tang-ton-duc-thang
https://nld.com.vn/thoi-su/tp-hcm-dien-mao-moi-cua-cong-vien-me-linh-va-cong-vien-ben-bach-dang-20220317094638954.htm
https://cafef.vn/dia-diem-hot-nhat-tphcm-nhung-ngay-nay-cong-vien-ven-song-voi-view-dat-xat-ra-mieng-gioi-tre-hao-huc-keo-den-check-in-dong-nghet-20220212111031228.chn
Build passed. Nine headless Chrome shots in day/sunset/night via a temporary Windows adaptation of check.mjs. No console errors. Aerial 46/34/50 fps, walk 30/24/42, entrance 18/15/24. Gate still draws 32-34M triangles facing across the river. Next profile distant geometry. No phone check or deployment.

## 2026-12-17 Red cafe to Bitexco waterfront only
Road, promenade and harbour only. No further changes to the separate northern wharf, hotels or towers. Local views harbourroad, ferryfront and pierthree. Visual scores below are subjective.
- [x] Road 7/10. Markings and kerbs follow the outer edges of 238, 1723 and 149 through Pier 3. Side streets 1714 and 276 kept open. Crossing aligned to map footway 1074. Positions and paint pattern approximate.
- [x] Main station 7/10. Forecourt planting clear of the path. Obsolete service loop stubs removed. Road scan 276 samples. Both repeated vegetation hits on 874 cleared. One final 1.2 m instance over 238 at (-311,566) consistent with moving traffic.
- [x] Pier 2 and 3 approaches 7/10. Linked plaza rails and opened a boarding corridor. Removed map paths over water. Added waiting seats, beds and lights, and lowered night pools to the pontoons. Interpreted details, no claim of surveyed access or exact sign layout.
- [~] Five close pairs and five coincident instance pairs near x -355 to -342, z 670 to 710 are inland of the waterfront. Tree heuristic only, not verified as duplicate trees. Out of scope.
Build and whitespace check passed. Temporary Windows version of scripts/check.mjs, day/sunset/night. Final station and road run 35-47 fps, updated harbour views 28-49 fps headless, no console errors. Does not verify collision physics or real phone performance. Not deployed.

## 2026-12-17 Riverfront road from the red cafe toward Bitexco
Joined Ba Son ramp pavement, shoulder and lane markings. Traffic follows continuous routes around Me Linh and along Ton Duc Thang past the harbour to Pier 3. Added rampview, redroad and harbourroad camera presets.
Compared the marked approach before and after. Six views across day, sunset and night produced no browser errors. Build passed with a bundle size warning. All 25,311 route samples stayed within estimated road widths. This does not test every collision.
Remaining concern is daytime performance at rampview (17 FPS in the final headless run, 40 at sunset and 39 at night). Mobile performance unverified.

## 2026-12-17 River water: turquoise, with light effects
User asked for the river to be green-blue with an aesthetic look, and gave one reference image (an anime-style sunlit turquoise lagoon seen from below the surface: turquoise to deep blue, a net of caustic light, soft light shafts, small bubbles, a faint rainbow shimmer). No web research this time: the user's own image was the reference. Only `src/city/water.js` changed (fragment shader). Colour: bright jade-cyan close by (about 0.06,0.60,0.56 mixed with a greener patch), deepening to sapphire blue (0.02,0.25,0.52) from about 70 m to 520 m; the sky reflection mix was lowered slightly (0.08 + 0.74 fresnel) so the colour shows. New, all fading out at night and with distance and blurred away when a pixel is wider than the pattern: (1) caustic net (`riverCaustic`; the name `caustic` already exists in `src/pond/common.js`), (2) soft sun-shaft bands along the sun direction, (3) sparkles, (4) a faint rainbow shimmer (strength 0.07). Not added: bubbles (they would float on the surface and read as foam). Checked: shader compiles with no console errors; rendered the water module alone in headless Chrome (software GL) with stand-in buildings at two camera heights. Not checked: the full city, `npm run check` (the script is written for a Mac and cannot run in the cloud container), sunset and night looks, frame rate on a real GPU. Still weak: the real far-bank reflection and the sunset/night colour of the new water are unseen; the caustic scale (about 1.4 m) may need tuning against real quay views.

## 2026-12-17 Area QA round the statue (scans only)
Checked the 75 m circle round the Trần Hưng Đạo statue with scripted scans on the live scene (tree spacing, sunk and floating instances, road cover, flat-layer flicker); no pictures, because the cloud container has no GPU. Result and left-overs in `docs/CHECKLIST_STATUE.md`. Fixed: the grey key-pattern bands of the plaza lay 8 mm above the paving disc with no offset (possible shimmer from the drone view); `src/city/circletowers.js` now gives every flat layer `polygonOffset` -2/-2. Not fixed: three sets of low shrubs (32 instances, 0.6 to 1.0 m) on service road 874 at (-293, 540); their code was not traced. Checked: vite build and a page load, no console errors. Not checked: any picture, fps, sunset and night looks (so the offset is unseen on a real GPU).
## 2026-12-17 Hilton grounded and re-placed; street vehicles lighter and cleaner
- Hilton Saigon (`circletowers.js` `hilton()`, `HILTON`): the podium glass started at y 2.5, so the tower floated. It now stands on a stone plinth with a recessed glass lobby floor between pale piers, and a porte-cochère canopy on two posts on the square side. Placement checked against the project map (OSM building ring 297, x -428..-403, z 523..570; plot about 2,200 m² per a CafeLand project page): the old 40 × 21 m block at (-415, 546, ry 0.35) sat on the loop road (way 835) and 2 m into Tôn Đức Thắng. Refitted by a search over centre, angle and size: (-417, 541), ry -1.48, 34 × 16 m, long glass face looking east over the square, kerb-to-wall gaps 3.1 m (way 835), 3.6 m (way 1213), 9.6 m (Tôn Đức Thắng). The blue name panel moved to the square-facing podium face. No photo of the real tower base was opened (no browser pane in this cloud session): the lobby, canopy and the 34 × 16 size are guesses from the outline.
- Vehicles (`cars.js`, `grabbike.js`, `vehicles.js`): same shapes, fewer hidden segments. Triangles per model, before → after: sedan/SUV/taxi 42.6k → 25.4k, Grab bike 63.7k → 24.7k, bus 17.2k → 13.2k, truck 13.6k → 10.0k (one wheel 2,096 → 1,200). Bus and truck trim now use `solid` like the cars: the painted-metal material's paint chips showed as white flecks on black chassis and door seals. Bus doors are glass panes with dark frames (they were a speckled flat panel).
- Truck back: rear doors with steel header and sill, two handles, three hinges a side; tail lamps moved up onto the door corners (truck 10.0k → 10.1k triangles).
- Checked in preview pages only (the user asked not to load the full app; `tmp/vehicles-preview.html` and `tmp/hilton-preview.html`, not part of the app): vehicle close-ups before and after, and the Mê Linh towers on flat ground with the map roads at their drawn widths (top, aerial, base at eye height, corner). Day light only; no console errors. Not checked: the full app, sunset and night, traffic in motion, `npm run check` (its Chrome path is macOS-only).
- People (`people.js`): not every model file has every pose (f02 and f08 have no walk, f12 no stand, kid3 only walk, the dressed and shirted sets no ride), but `lookFor` and `childLook` picked any model for any pose. Such a person was never drawn while their sunglasses, hat or bag still floated at head height. Now a pose table (`POSES`, read from the files in public/models/people_small) limits the pick to models that have the pose, with the same number of random draws so every other choice stays the same; and accessories are hidden (scale 0) for anyone whose body is not drawn yet, so nothing floats while models are still loading. Women's full helmets now use the lower `lady` fit; they sat on top of the head like a bowl.
- People checked in `tmp/people-preview.html`: walkers and riders before and after, masks and helmets on all eight rider models from the front and side. No triangles added.
- Still weak: the SUV reads a little van-like; the bus front has no real windscreen frame; helmets are large round shells with a stick-like black visor edge.

## 2026-12-17 River mouse-hover waves (like the kabarza koi-pond reel)
- Reference: Instagram reel by kabarza (koi pond in a white rotunda). Frames looked at: the cursor makes broad, smooth, glassy waves that roll out and bend the view of the pebble bottom, with soft bright streaks on the crests.
- Changed `src/city/water.js` only: the old small rings (uTrail[24]) are replaced by a real wave simulation on the GPU (256 x 256 height field, after Evan Wallace's WebGL Water, MIT). The pointer drags soft dents; the waves travel, cross and calm down in about 4-5 s. The patch follows the pointer and the camera zoom, and stops stepping 7 s after the last move (no cost when the river is still). The waves bend the reflection and the caustic net, and get a soft highlight on the crests (weaker at night).
- Checked in a water-only preview (`tmp/water-preview.html`, not part of the app), walk and drone views, daylight, frames at 1, 2 and 3 s; no console errors; `vite build` passes.
- Not checked: sunset, night, and the full city. Still weak: a moving pointer leaves a fairly bright band on the near side of the wake when the sky reflects in it.

## 2026-12-18 Game-style HUD, ground modes (walk, bike), time-of-day switch
- References: the user's Pinterest game-UI pins (hero / character-select screens, a "Futuristic HUD" pin) and the screenshots they pasted. Taken from them (shape language only, no art or text copied): angled parallelogram buttons, a lime call-to-action colour, controller-style key prompts, a round gauge, an altitude ladder, a compass tape. The other pins under them were phone-app and website layouts and were not used. Parts of the references are guesses (they are not our game), so the colours and angles are my reading of them.
- New `src/city/rider.js`: first-person ground control. Walk: W A S D, Shift to run, drag to look, arrows to turn, head bob. Bike: W pedal, S brake, A D steer, Shift sprint, lean into turns, a visible handlebar (bar, grips, brake levers, bell) on the camera, head eases back to straight ahead. It takes the camera only when you press a move key, drag, or press the Walk / Bike button; until then every view looks exactly as before.
- `src/city/main.js`: modes are now Drone, Walk, Bike, River (dock buttons, `[` `]` switch). Views at eye height (0.5 to 6 m) are walkable or rideable; higher ones are drone views. The place buttons list only the places that suit the mode. Time of day changes under a short colour wash (hides the sky and reflection rebuild); Z and the three buttons use it; "Sunset" is now "Evening". Compass tape, altitude ladder (drone), ring speedometer (bike), Back / Next view, controller-style key prompts per mode.
- `index.html`: the whole HUD restyled (time-of-day switch with sliding thumb, dock, chips, quiet mode hides everything except Aa).
- Checked: `vite build` passes; headless Chromium (software GL, 1100 x 620) on the dev server in day, evening and night: Day/Evening/Night switching, Drone to Bike to Walk to River, bike speed above 0 after W, handlebars visible with the UI hidden, altitude tag in drone view, no console errors. Not checked: `npm run check` (it needs a Mac Chrome; fails on Linux), frame rate (software rendering), touch screens, the other views in the three lights.
- Two headless captures in evening light came out blank (page background only, no console error, WebGL context not lost); a rerun of the same steps rendered fine, so it looks like a software-renderer capture glitch, but watch for it on a real GPU.
- Still weak: no collision, so you can walk through walls and ride over water; ground height is flat 0 (bridge decks and podiums are not walkable); no touch joystick; the bike is a bicycle (no motorbike, which would suit Saigon).
- Later the same day (user's ask): the Drone / Walk / Bike / River dock moved to the bottom left, place buttons and speedometer stacked above it, key prompts moved to the bottom centre, the people-loading note moved above them. Checked at 1280 x 720 in drone and bike, day light, no console errors.
- Gamified buttons (user's pin: a car-selection lobby screen from a mobile racing game by LeafStudio on ArtStation, plus a casual mobile game's level-complete and settings panels shown under it). Taken: chunky buttons with a dark outline, a hard ledge underneath that sinks when pressed, a glossy top edge, bold italic capitals, one colour per mode (sky drone, green walk, orange bike, teal river). Applied to the dock, Take the tour, Back, Next view, the time-of-day switch, the round ? and Aa buttons and the chosen place button (`index.html` only). Checked at 1280 x 720: drone in day, bike in evening, no console errors. Not checked: hover and press states (headless), phone widths.

## 2026-12-18 Blank river view fixed; flat HUD kept
- A game-lobby restyle of the HUD (picture cards per mode, angled tab strip, slanted header plate, yellow OK button) was built and shown; the user preferred the flat style and asked to keep it, so `index.html` is back to the flat HUD with the dock at the bottom left. The lobby version was not kept in the repository.
- `index.html`: while riding the bike, the place name moves up to the top right as a small title (text hidden) so it no longer covers the handlebars.
- Bug fix, `src/city/lens.js`: the river view (and other low views over flat water) went fully blank in every light. The soft-shadow pass took `normalize()` of a zero-length normal on water seen edge-on; the NaN pixel was spread over the whole frame by bloom. The normal is now divided by a safe length, and any NaN is dropped before bloom. This is likely what the "blank evening captures" above were. `__w.effects` added to `src/city/main.js` for debugging.
- Checked (headless Chromium, software GL, 1280 x 720, no console errors): river in day and night renders after the fix; drone in day; bike in day and evening (engages after the flight down from the drone). Not checked: `npm run check` (Mac only), frame rate on a real GPU, the other views after the lens fix, the ride title on the flat HUD in a browser.
- Phone layout: the user said a phone version is not needed (2026-12-18). Desktop only from now on (also noted in CLAUDE.md).
- Later (owner's call): the big place title with its sub-text on the right stays exactly as it was, also while riding; the ride-only move to the top right was taken out. Do not change that title.

## 2026-12-18 Road polish, part 1: the park road (sunflowers to SKY LED) and the Thủ Thiêm streets
- Brief: the owner's four-area road plan (1 Central Park / sunflower road, 2 Tôn Đức Thắng, 3 Ba Son bridge, 4 Nguyễn Thiện Thành and N12). The park road is OSM way 579, drawn by `streets.js` like the other Thủ Thiêm streets, so areas 1 and 4 were done together.
- References: no browser pane in this session, so no photos were opened (rule not met; say so). Text sources only: VnExpress on HCMC sidewalk renovation (granite paving, new granite kerbs "bó vỉa", replaced manhole covers), plo.vn on Thủ Thiêm's main roads (Nguyễn Thiện Thành partly unfinished, defects being repaired). QCVN 41:2019 marking sizes were not found in the results. Guesses: kerb size (0.3 x 0.15 m granite, 1 m stones), grate and cover designs, the amount of wear.
- New `src/city/roadwear.js`:
  - `roadSurface()` chains onto grainGround: wheel tracks and an oil line in every lane (darker, smoother), silt at the gutter edge, repair patches square to the road (fresh black or older grey with a sealed outline), long utility trenches, sealed transverse cracks, a sealed centre joint, a sparse net of sealed map cracks, broad tone changes, and a 0.3 m concrete gutter with a joint every metre. Sealed and polished parts are smoother, so they catch light.
  - `wornPaint()`: lane paint worn through to the asphalt in patches.
  - `kerbGeo()` + `kerbMaterial()`: granite kerb (road face, chamfer, top, a ramped back because the footways are laid at road level), one stone a metre with joints, chipped top edge, dirt at the foot.
  - `streetHardware()`: cast-iron gully grates (every 30 m each side), round manhole covers with a patched ring (every 52 m, lanes alternating), square utility covers on the footway (every 41 m), leaves (under street trees and in drifts along every kerb).
- `streets.js`: the canvas no longer paints the kerb band or fixed wheel strips; road, narrow road and junction materials use `roadSurface`; centre dashes, edge lines and zebras use `wornPaint`; kerbs along every street side that has a footway, and round every rounded corner; hardware and leaves placed from the street geometry (own random stream, so the trees did not move).
- `shapes.js` ribbons now carry uv (metres along, -1..1 across); `far.js` map roads use `roadSurface` (ribbon mode) and their lane marks `wornPaint`. This also gives the District 1 side's map roads the same wear.
- Counts: 46 grates, 25 manhole covers, about 3,200 leaves (4 triangles each).
- Checked (headless Chromium, software GL, 1280 x 720, no console errors): park road at eye level in day, evening and night; kerb, gutter and grate close-up; manhole close-up; the park road from 34 m up; a Thủ Thiêm junction with zebras from 9 m and 45 m. Not checked: frame rate and `npm run profile` (software rendering only here), `npm run check` (Mac only), the bridge, Tôn Đức Thắng up close.
- Still weak: night has no real road reflections yet (lamps are glow pools, not lights); leaves are hard to see except close to the kerb; the footway is at road level, so the kerb's back is a ramp rather than a step up; wear on the far map roads only shows close up.
- Next: area 2 (Tôn Đức Thắng: crossings, arrows and stop lines, Vietnamese signs, tactile paving, footway detail) and area 3 (Ba Son bridge: expansion joints, studs, barriers, night reflections; bridge.js already has joints, grates, studs and arrows, to be checked first).

## 2026-12-18 Road polish, part 2: the Ba Son bridge deck (area 3)
- References: no browser pane, so no photos opened (rule not met). Text only: QCVN 41:2019 marking widths (lane dashes 0.15 m, edge lines 0.2 m). Guesses: dash rhythm (4 m on, 8 m off), stud spacing and colours (white on lane lines, amber on edge lines), the look of the expansion-joint nosing.
- Bug found: the main deck asphalt was a lighter grey (#6b6d73) than the streets, just light enough that `grainGround` classed it as paving, so from the air the carriageway read as cobbles. It is now the street asphalt colour (0x55565a) with the `asphalt_02` grain.
- `src/city/bridge.js`:
  - Main deck and ramps use `roadSurface()` in the new 'metres' mode (strip uv = metres across, metres along): wheel tracks in each of the three lanes a side, repair patches, sealed cracks, tone changes; no utility trenches or centre joint on a deck.
  - The lane lines are no longer baked into a canvas picture: they are worn paint quads in one mesh (`paintQuads`): dashed lane lines at 4.2 and 7.7 m, solid edge lines 1 m in from the kerb, broken where a ramp joins. Arrows and the ramp lines use `wornPaint`.
  - Raised road studs (instanced): white in the gaps of the lane lines, amber on the edge lines, a faint glow at night. Expansion joints (every 48 m on the high deck) got a pale concrete nosing either side of the steel teeth.
- `src/city/roadwear.js`: `roadSurface()` options `mode: 'metres'`, `lanes` (lane centres for multi-lane roads), `trench`, `joint`; the map cracks are drawn thinner (they read as wide tar snakes up close).
- Checked (headless Chromium, software GL, 1280 x 720, no console errors): deck from 30 m up, at eye level from the footpath, an expansion joint, low over the lanes (day), and eye level at night. Not checked: frame rate on a real GPU, `npm run check` (Mac only), the ramps up close.
- Still weak: night has no real reflections on the deck (the lamp pools wash it pale and even); the barriers were not changed (rails, posts and fins already exist); the old orange studs by the median stay as they were.
- Next: area 2, Tôn Đức Thắng.

## 2026-12-18 Road polish, part 3: Tôn Đức Thắng crossings (area 2), and a device check on the loading screen
- Device check (owner's idea): `index.html` has a small note at the bottom of the loading screen, run by an inline script before the 3D code, so it still explains things when the 3D cannot start. Advice only, it never blocks entry. Green: "Your device is ready. Graphics: <card name>". Amber ("You can enter, but:"): no graphics card in use (software renderer such as SwiftShader, llvmpipe, Microsoft Basic Render; tells how to turn on graphics acceleration), a phone or tablet (desktop only), a window under 1100 x 600, or under 4 GB memory or 4 cores. Red: no WebGL 2. Checked headless: software GL (amber), a mocked NVIDIA card (green), WebGL 2 removed (red), an iPhone 13 profile (amber, two notes).
- References: no browser pane, so no photos opened (rule not met). QCVN 41:2019 by name only: sign I.423b (pedestrian crossing: blue square, white triangle, walker on stripes), stop line before a crossing, lane arrows. Guesses: the stop line 0.4 m wide, 1.5 m before the stripes; arrows 9 m before it; sign height (centre 2.45 m); yellow dot tiles at the kerb as on HCMC's renovated footways.
- New `src/city/tdtroad.js` (`tdtCrossings()`, added in `far.js`): at the two red crossings beside Mê Linh square (one-way northbound there) and the crossing north of Ngô Văn Năm (two-way): stop lines across the approach lanes, straight-ahead arrows per lane, I.423b signs facing the oncoming traffic (moved clear of a kerbside tree), yellow tactile pads where a footway meets the zebra (footway heights measured in the scene: 0.16 and 0.24 m; the Ngô Văn Năm crossing has no footway ends, the west end at Mê Linh 1 is lawn, so no pads there). No text on the signs.
- `nexus.js`: Tôn Đức Thắng's lane lines, yellow centre lines and the Ngô Văn Năm zebra use `wornPaint`.
- Also: the Mê Linh-to-Ba Son leaves are bigger (0.14 to 0.24 m) and warmer in colour so they read on dark asphalt (`roadwear.js`); the bridge's lamp pools are smaller and fall off faster (r 34, falloff 1.9), so the deck at night has pools of light with darker road between instead of one pale sheet (`bridge.js`).
- Checked (headless Chromium, software GL, 1280 x 720, no console errors): Mê Linh crossings from 28 m up and at eye level, the sign close up, Ngô Văn Năm from 24 m up and at eye level (day); the bridge deck and Mê Linh at night; leaves close up. Not checked: frame rate on a real GPU, `npm run check` (Mac only).
- Still weak: no real road reflections at night (the lamps are additive glow pools, not lights); the red zebra surface at Mê Linh is still flat paint (it is merged into circletowers' vertex-coloured mesh); "natural roadside shadows" were not changed (trees and lamps already cast shadows).

## 2026-12-18 Road polish, part 4: street light at night, leaves, worn red zebras
- Bug fix, `src/city/roadlight.js`: the night light pools of every mapped road were laid at y 0.14, under the asphalt (roads are drawn at 0.3 to 0.315), so the roads had no lamp light at all. They now lie at 0.335. Street pools a little stronger (power 0.32).
- `src/city/glow.js`: `lightPools()` has an optional `sheen`: each lamp's glint on the road, a soft streak from the lamp's foot toward the viewer, only when looking low along the road (none from above). Used by the street lights (0.55). Tried on the bridge too and taken off there: its lamps stand on the median, so the glint fell at the pole, not under the lamp heads. The bridge keeps its tighter pools (power 0.4). Not a true mirror reflection; costs no extra draw calls.
- `src/city/roadwear.js`: more leaves (36 per street tree, kerb drifts every 7 m at 60% with 8 to 21 leaves).
- `src/city/circletowers.js`: the two red crossings at Mê Linh are drawn as their own mesh with `wornPaint`, so the red and white wear through like the other crossings.
- Checked (headless Chromium, software GL, 1280 x 720, no console errors), night: Tôn Đức Thắng at eye level (pools and glints along the road), the park road at eye level, Mê Linh from 28 m up, the bridge deck low. The final sheen value (0.55, down from 0.8) was not re-shot.
- Still weak: the bridge deck at night is still pale and even close to the camera; leaves still read only near the kerb; no reference photos opened this session.

## 2026-12-18 Road polish, part 5: bridge lamps, bigger leaves, cost measured
- `src/city/bridge.js`: the night light now sits under each of the two lamp heads (2.62 m out over the lanes) instead of at the median pole, smaller and softer (r 26, power 0.3), with the heads' glint on the deck (`sheen` 0.5). The pale patch seen near the camera in the night test was the headlights of the car beside it, not the lamps.
- `src/city/roadwear.js`: leaves 0.15 to 0.28 m, with the red-orange of tropical almond (bàng) leaves added. Checked in the scene: 4,879 leaves; they lie on the asphalt (0.322 on 0.31 m), 139 within 25 m of the park-road kerb camera.
- Cost (renderer.info, one frame, headless software GL, 1280 x 720; the commit before the road work, f4e5f24, against now; traffic moves, so about 1 to 2% is noise):
  - drone day 2,862 calls / 22.65 M triangles → 2,886 / 22.74 M; night 3,676 / 31.65 M → 3,686 / 31.59 M
  - Tôn Đức Thắng eye day 4,220 / 21.12 M → 4,269 / 21.23 M; park road eye day 1,594 / 12.69 M → 1,604 / 12.58 M; bridge from above at night 1,458 → 1,543 calls
  - So the road work costs well under 1% in triangles and about 1% in draw calls. Frame rate on a real GPU not measured (`npm run profile` and `npm run check` are Mac only).
- Still open: no reference photos were opened this session (no browser pane); the footways are at road level, so the kerb's back is a ramp, not a step up (raising the footways would mean lifting trees, lamps, covers and building kerb ramps at every crossing: a separate job).

## 2026-12-18 Road polish, part 6: raised footways in Thủ Thiêm
- Reference: the usual Vietnamese street build (a 15 cm granite kerb with the paved footway level with its top, and a concrete ramp at each zebra). From memory of the earlier research; no photos were opened this session.
- `src/city/streets.js`:
  - Footways (long strips and junction corners) are now 0.15 m above the road (`RISE`), level with the kerb top. Utility covers and fallen leaves were lifted with them.
  - `footSkirt()` gives each footway a pale concrete side (0xc9c5bb) down to the ground, so a raised edge never shows a gap. It is skipped where a footway has faded to nothing (it stood on the road as a thin fin).
  - Each zebra on a street arm has a concrete ramp at both ends, from the road up to the footway, as wide as the zebra.
  - Bug fix: `strip()` and `upFace()` decided "which way is up" from the first point only. A footway that fades in from zero width has no direction there, so some came out facing down and could not be seen from above. That included the footway on the sunflower side of the park road, where the lower park pavement and a bare wall showed behind the kerb instead. Both now go by the whole shape.
- `src/city/roadwear.js`: the kerb's back is flat (it meets the raised footway) instead of ramping down.
- Checked (headless Chromium, software GL, 1280 x 720, day, no console errors): the park road kerb at eye level from both sides, the park road from 34 m up, a 4-way crossing from above and at eye level (ramps visible), the junction near (297, 518). Height cross-sections were taken with rays to confirm what lies behind the kerb.
- Still weak: corners with no rounded kerb show the plain concrete side instead of granite; tree trunks stand straight in the paving with no tree pits; sunset and night not re-shot for this part.

## 2026-12-18 Road polish, part 7: granite footway edges, tree pits, sunset and night
- `src/city/streets.js`:
  - The footways' side edges (`footSkirt`) now use the granite kerb material, with a joint every metre, instead of plain grey concrete. Corners with no rounded kerb now show granite at the road edge too. Each wall is built facing both ways, so it lights right from either side.
  - New `treePits()`: a square pit round every street tree, square to the kerb. It has a pale granite rim 1.3 m across (12 cm wide, 4 cm above the paving) and dark soil inside. The pits use the same 2.4 m spacing filter as `plant()`, so no pit is left without a tree. Polygon offsets keep the rim drawn over the soil, and the soil over the paving; without them, the soil covered the rim from a distance.
  - Cost: two instanced meshes (rims, soil). The side edges are still one merged mesh.
- Checked (headless Chromium, software GL, 1280 x 720, no console errors): a tree pit close up and at eye level; the 4-way crossing from above in day and sunset; the park road at eye level at sunset and night; the square-corner edge at the junction near (297, 518).
- Pit soil: a canvas texture (dark loam in clumps, grit, moss creeping in from the rim, a few fallen bàng leaves). Each pit is turned a random quarter turn, so neighbours differ. Checked close up by day and at night.
- Still weak: no reference photos opened this session; frame rate on a real GPU not measured.

## 2026-12-18 Play: walk the riverside as a tourist
- New Play button beside Sky / Walk / River (index.html). `src/city/player.js`: one Rocketbox person (md4, yellow T-shirt and jeans) with a cap, an orange backpack and a new camera-on-a-strap prop (`people.js` CAMERA, `look.camera`). Drawn by its own small `Crowd` (walk frames when moving, stand pose when still), so it costs two instanced shapes.
- Controls: W A S D walk the way the camera looks, Shift hurries (3.4 m/s), drag to look round, ← → swing the camera, Esc or any view leaves Play. The camera follows at its current angle and distance (2.2-30 m).
- Keeps out of the river (map.river minus islands) and ponds (map.water), off the mapped blocks far.js really builds (new `SOLID` export), and bumps into hand-built meshes under 20k triangles (knee and chest rays); kerbs and steps up to 0.45 m are climbed; grass, flowers and cut-out leaves are walked through.
- Checked: preview page `tmp/player-preview.html` (not part of the app): walks, climbs a 0.3 m step, stops at a wall and at the real river edge, no console errors. Full city, walk view, day: Play starts in 79 ms on the riverside walk, the tourist draws and moves the way the keys say, no console errors. This machine draws a frame every few seconds, so walking in the city was only checked by position, not watched.
- Not checked: sunset, night, collisions with the hand-built landmarks in the city. Still weak: no run pose (Shift plays the walk faster), no touch controls on phones, the camera can pass through walls and poles.
- Motorbike (same day, user: "make biking can go everywhere"): in Play, B gets on a red scooter (the traffic's own `motorbike()` from vehicles.js, plain meshes) and B again parks it where you stand. W goes (8.5 m/s, Shift 14), S brakes then rolls back, A D steer (tighter when slow), the bike leans into turns and the camera swings round behind it. Same limits as on foot (river, ponds, mapped blocks, hand-built meshes) with a 0.6 m radius; it stops dead when it runs into something. The rider is Rocketbox Male_Adult_09 (m09, the only file of his with the riding pose) in a navy helmet and the orange backpack. In Play the letter keys no longer jump to views (B is the bike); numbers, buttons and Esc still leave.
- Bike checked in the preview only: gets on, rides about 8 m/s, turns right with a lean, gets off beside the parked bike, no console errors. Not checked in the full city. Still weak: on the bike the man wears m09's own grey top, not the yellow T-shirt; the wheels do not turn.
- Bridge and map edge (same day, user: "can go every map ground?"): on foot and on the bike you can now ride over the Ba Son bridge, from one bank to the other (main deck, up to 12.7 m) and up the side ramp from the District 1 riverside. The decks are read from bridge.js's own centre lines (`bridge.centre`, `bridge.ramps`: height and width at each point), not from the meshes, which are too long for the bump-into grid. The main deck's ends sit 0.7 m above the road and are rolled onto; you stop at the deck fences (the swell round the tower legs is left out) and at the concrete median with its lamp posts; a deck less than 2.2 m overhead is a wall; no drop of more than 1.5 m. Play also stops 3 m in from the edge of the drawn ground (far.js `onMap`, the slab the ground shader keeps).
- Checked in the preview (`tmp/player-preview.html?bridge`, real bridge.js): rode the whole 1,010 m main deck in a lane, end to end, top 12.72 m; aimed at the outer fence mid-span: stopped 12.1 m from the centre line, still on the deck; aimed back across: stopped at the median; rode up the ramp from (-236, 185) to the deck at 12.4 m. The walking test gives the same results as before (wall, step, river edge). No console errors. The map edge was checked only by working out the crop: the start, both deck ends and the ramp foot are inside it. Not checked in the full city.
- Full-city test (same day, user: "test in my world, what happens if the bike goes over the river"), walk view, day, driven by a script (`window.__w` now also hands out `controls`, `held` and `bridge` for this):
  - Found: the riverside railing (instanced beams in bank.js, 0.8 m in from the water) is not in the bump-into grid, so the bike rode through it and stopped with its front wheel over the quay edge. Fixed in player.js: the river is now kept back by the railing's distance plus your reach (on foot 0.3 m, on the bike 1.0 m for the front wheel) from the river outline; ponds by your reach only.
  - After the fix: straight at the river on the Thủ Thiêm walk, then 10 s more at full throttle: stops 1.85 m from the water, never in it; slanting at it: slides along 1.98 m off; on the District 1 bank at (-263, 1273): stops 1.85 m off. On foot: stops before the water too.
  - Bridge, bank to bank: 1,010 m in a lane, top 12.72 m, no early stop at either end; fence mid-span: stops 12.1 m out (deck edge 12.9 m), stays up; median: stops 0.96 m from its centre line; off the bike on the deck: stays at 12.72 m, walks, gets back on; side ramp: up to 12.41 m, riding off its side half way up is stopped (stays at 7.8 m); under the deck where it is 4.2 m up: rides under; where it is 1.1 m up: stopped. Map edge: the limit was first the building crop, which stopped you in the middle of open grass with roads going on; it is now the drawn ground, so riding west from (-1386, -439) stops at -1412.9, 3 m in from where the ground fades into the haze. 0 console errors, about 1 fps here (no graphics card).
  - Not checked: sunset and night, phones. Still weak: traffic does not see you (cars and bikes pass through you, and you through them); the riverside railing itself is still not solid elsewhere (only the river distance stops you); lamp posts and small props drawn as instances can be ridden through.

## 2026-12-18 Play: merged with the Codex Game mode, and the remaining weak spots
- Merge: GitHub main had 6 Codex commits (Game switch, its own riverside walker and bicycle, new dock with icons, Back button, Clear mode). The user chose to keep both. Play keeps its own button in the new dock (play icon added in actions.js), switches the Game walker and bicycle off when it starts, and its key hint moved under the Game switch so the view bar no longer covers it. Checked in the full city: Play, Esc, Game on (walker), Game bike, Play again from the bike: all work, 0 console errors.
- Same man on foot and on the bike: the tourist is now Rocketbox Male_Adult_09 (m09) on foot too (cap, orange backpack, camera), so he no longer changes from the yellow md4 top into m09's dark one when he gets on.
- Turning wheels: vehicles.js `motorbike({ wheels: false })` leaves the two wheels out and `motorbikeWheel()` gives one wheel on its axle; Play draws them on their own and turns them by the distance ridden (0.305 m to the tread). Traffic still uses the merged model (no extra cost).
- Posts: every still, instanced thing that stands on the ground, is at least 0.6 m tall and at most 1.2 m across (lamp posts, poles, bollards, railing posts, trunks drawn apart from their crowns, shrubs) becomes a circle you bump into. People (`userData.moving`) and traffic are left out. About 13,000 within 400 m of the start; Play starts in 186 ms here.
- Traffic: life.js `traffic()` now tags its group with the vehicles' matrices and size (`userData.traffic`). Play blocks you from walking or riding into a vehicle (checked as it moves), and a vehicle that drives into you pushes you out to its nearest open side (on the bridge, along the deck).
- Checked in the full city (day, evening, night): lamp post: the bike stops with its front wheel 0.5 m from a 3.6 m post, wheels had turned 21.8 rad; a 12.4 m bus: on foot you stop 0.3 m from its side, on the bike 1.0 m (front wheel); standing inside it you are pushed out; river: 2.1 m from the water; bridge: crosses end to end with the traffic moved away (in the test the traffic stands still while the bike moves, so it queues behind it, as it should); evening and night pictures look right. 0 console errors.
- Not checked: phones. Still weak: people walking about are not solid; a fast car can pass through you between two frames at a very low frame rate; benches block only round their middle.

## 2026-12-19 Merged main (Codex Game mode, Play mode) into the road-polish branch
- `main` had moved on while the road polish was in progress: Codex's Game mode with riverside walking and cycling, park and water polish, the action buttons, and Play mode (tourist walk, motorbike anywhere).
- Main's UI was kept: `src/city/main.js` and `index.html` are main's versions. This branch's older walk/bike HUD was dropped, and `src/city/rider.js` was removed (nothing uses it now). Its log entries above are kept as history.
- Carried over on top of main:
  - all the road work (`roadwear.js`, `streets.js`, `bridge.js`, `tdtroad.js`, `glow.js`, `roadlight.js`, `nexus.js`, `circletowers.js`, `shapes.js`, `far.js`)
  - the NaN fix for the blank river view (`lens.js`)
  - the device-check note on the loading screen (`index.html`)
  - the desktop-only notes (`CLAUDE.md`, `docs/ART_DIRECTION.md`) and the action-buttons brief (`docs/`)
- `far.js` merged without conflict (main's additions plus the road surface, worn paint and Tôn Đức Thắng crossings).

## 2026-12-19 Second merge of the same branch, from another session, plus the day/night wash
- Another session merged the road branch into main at the same time (the entry above). Both merges kept main's UI and brought in the same road work, so the two were joined with no code differences except one addition kept from this session: the soft wash when the time of day changes (`#fade` in `index.html`, `changeLight()` in `src/city/main.js`; Z and the Day / Evening / Night buttons use it, `?light=` and `__w.light` stay instant). `rider.js` stays removed.
- Checked in the full city (headless Chromium, software GL, 1280 x 720): the device check note on the loading screen; the Thủ Thiêm junction from 32 m (worn asphalt, cracks, zebras, granite footways), the park road kerb at eye level by day and at night; the Night button starts the wash, lights the button and the wash clears; Play walks, B mounts the motorbike, Esc leaves; the Game switch, its Walk and Bike buttons; Z goes round the lights; 0 console errors. Not checked: the bridge deck up close (the shot missed it), frame rate on a real GPU.

## 2026-12-19 Bottom HUD back in the earlier game-style look
- Reference: the user's screenshot of the earlier HUD (commit 94a1582). Only the bottom was restored, as asked ("only bottom action UI style dont need top"). Main's top bar (Game switch, Day / Evening / Night, ?, eye) is unchanged.
- `src/city/hud.css` (new, loaded after `actions.css`):
  - slanted dock buttons (Drone / Walk / Bike / River / Play) with italic capitals and a lime active button;
  - a wider place-key row above the dock;
  - Back (glass) and Next view (lime), both slanted;
  - hovering the active button keeps its dark label on lime (it had turned white, which was hard to read).
- Round km/h dial (`#speedo` in `index.html`, updated in the `main.js` loop). It shows while riding the Codex bicycle (reads its speed) or the Play motorbike (new `player.kmh` in `player.js`). The Codex ride panel's own dial is hidden, so only one dial shows.
- Behaviour change: Bike is in the dock and in `[` / `]` with Game off as well (the Game-only gate in `setView` was removed).
- Checked headless, software GL, 1600×900:
  - sunflower road at night: Walk active, lime;
  - Codex bike at night: dial shows; it read 0 because the test holds W without key repeats, which ride.js ignores after 1.6 s;
  - Play motorbike by day: dial read 20–23 km/h;
  - Drone by day.
  - 0 console errors.
- Not brought back: the controller-style key hints (main's `actions.css` hides `#keys`) and the left altitude tape. Not checked: Evening light, Game on together with the new dock.

## 2026-12-19 Game mode uses the tourist and the motorbike
- Asked for by the owner: the Game switch's Walk and Bike now use the Play tourist and motorbike (`src/city/player.js`) instead of the Codex walker (`walker.js`, an m09 person kept between the river and the road) and bicycle (`ride.js`, `ride.css`). Those three files are removed; nothing else used them.
- `src/city/main.js`: with Game on, `setView('walk')` and `setView('bike')` call `playAs(bike)`: the tourist steps out where the camera is (or on the Thủ Thiêm riverside walk when the camera is high), Bike puts him on the motorbike, B swaps on the spot and lights the right dock button, Esc turns Game off and goes back to the view you came from. Any other view puts the tourist away; Game stays on.
- `index.html`: the separate Play button is gone (Game + Walk is the same thing now); Walk and Bike titles say what they do. `src/city/actions.js`: the help text describes the tourist and the motorbike; the unused play icon is removed.
- `index.html`: the key hint (`#playkeys`) is at most 440 px wide and wraps, so it no longer covers the compass under the light buttons.
- Checked in the full city (headless Chromium, software GL, 1280 x 720, day): Game on lights Walk, shows the Bike button, starts the tourist, keys and story change, walked 2.8 m in 2 s; Bike mounts (rode 29 m in 4 s, Bike lit); B gets off and on again with the dock following; ] goes on to River and puts the tourist away; Walk brings him back; view 1 in Game puts him away and keeps Game on; Back works; Esc turns Game off and returns to the riverside view; with Game off, Walk is the normal eye-level view and Bike is hidden; 0 console errors. Not checked: evening and night in this round (Play itself was checked at night before), frame rate on a real GPU.
- Still weak: `actions.css` keeps some `body.cycling` rules for the removed bicycle screen (unused, harmless).
- W A S D (and E / Q, Shift, ← →) fly the camera again in Drone, Walk and River with Game off, as the owner asked on 2026-12-18; the Codex Game mode had limited them to Game on (`else if (gameOn()) walk(dt)` is now `else walk(dt)` in the frame loop of `src/city/main.js`). While the tourist is out, W A S D move him instead.
- Joined with the bottom HUD restyle above (another session): Bike stays in the dock with Game off, as that change wanted, and is now always the tourist on the motorbike (the Codex bicycle is gone). With Game on, Walk is the tourist on foot; with Game off, Walk is the normal eye-level view. Esc with Game on turns Game off; with Game off it goes back to the view before. The km/h dial reads only the motorbike now.

## 2026-12-19: Vespa scooter, dog on the back seat, bounce-back, walk/bike speed
- Reference: Google Images 'vespa scooter' (side, front and rear three-quarter views, a classic 150 Sprint). Photos used as reference only. All dimensions are guesses.
- Changed: src/city/vespa.js (new Vespa model), src/city/player.js (Vespa swap, dog from dog.js on the rear seat with sway, head turn, bob and crash lurch, crash() bounce for head-on, glancing and traffic hits, unstick rescue, faster walk, bike speed that builds while W is held), src/city/main.js (speed dial scale), src/city/hud.css (no mode dock when Game is off).
- Checked: vite build passes; scripted ride tests show a 2-4 m rollback at 60, 30 and 15 fps; Vespa and dog viewed from behind, side and rear in Day in the browser pane. NOT checked: npm run check (this clone lacks the Windows fix in scripts/check.mjs), Sunset and Night, real-speed feel of the bounce and the unstick.
- Weak: no side-by-side comparison with the reference photos yet; no Blender used (not connected); front fork and fender are simple.
- Vespa shape pass 2 (same day): removed the stuck-on side discs, made the rear body and seat fuller, thinned the leg shield to a slanted plate, rounded the headlamp cowl and moved the lamp to its front face; the dog sits 4 cm higher on the thicker seat. Checked on a standalone copy in the sky in Day, from the side and the front three-quarter. Not checked: the rear view, Sunset and Night, or a side-by-side with the photos.
- Vespa detail pass 3 (same day), from Google Images: 'vespa primavera front headlight handlebar cowl close up' (Instagram, Lexham Insurance, shutterstock results), 'vespa primavera rear tail light seat side panel' (Scooter Center, Pedparts, Falan Parts results), 'vespa sprint side profile' (Dreamstime, Vespa Motorsport results). Saw: big round headlamp with a chrome ring, a bell-shaped red tail lens with a chrome edge, a tall rounded tail rising behind a seat that slopes up to the back, and a chrome grab rail behind the seat. Changed vespa.js: taller tail, sloped seat, chrome headlamp ring, big tail lens, indicators beside it, plate tucked under the tail, higher rack; the dog now sits at y 0.99. Blender MCP was not connected (Magnific reports nothing attached). Checked: rear three-quarter on a standalone copy in Day. Not checked: Night glow of the tail lens, or a rider's view.
- Bounce pass 4 (same day): crash() in player.js now rebounds on every hit, any speed and either direction (soft hits push back 2.2 m/s for 0.35 s, hard ones 2-4 m), and a scrape that gets under 60% of its way also counts as a hit. Scripted test, 30 headings from one spot at 30 fps: 24 had hits, none sat still longer than 0.5 s. Not checked: feel at real frame rate, reversing into things, traffic hits.
## 2026-12-19 Bạch Đằng to the Bến Nghé bend after the main pull
- Reference angles: Cao Kỳ Nhân via Tuổi Trẻ https://tuoitre.vn/ngam-50-bieu-tuong-tp-hcm-qua-ong-kinh-cua-cao-ky-nhan-20250411093035342.htm , Tạp chí Kiến Trúc https://www.tapchikientruc.com.vn/chuyen-muc/bao-ton-va-phat-huy-gia-tri-di-tich-cot-co-thu-ngu-thanh-pho-ho-chi-minh.html and Thanh Niên https://thanhnien.vn/tphcm-de-xuat-chinh-trang-khu-cang-nha-rong-khanh-hoi-theo-hop-dong-bt-185260306091126964.htm . White mast, red octagonal cap at the bend, curved lawns with inset hedges, warm twin lamps, hedge along the road. Matched the two overlapping mapped octagons near (-345,1120). Previous mast position near Pier 3 was wrong.
- bachdang.js, far.js, riverwalk.js, carpet.js: landscaped ferry approaches, pavers, supported T landing, fenders, lights, mast and flag, no duplicate tower or grass through walk. player.js handles the landing over water. Separate floor meshes fixed a 31 cm height error. d1streets.js, harbourJunction.js and tdtroad.js add markings, median, crossing equipment and drainage. main.js adds River cameras. No new dependencies or brands.
- Build and npm run check passed for hamnghi, thungu, harbourstreet, ferrywalk, quayfront, quaywalk, landing, harbourroad and southquay. Reviewed 27 shots (day, sunset, night), zero console errors. 4–58 fps headless, slowest ferrywalk sunset, quayfront heavy too. Sampled 18,259 lane positions against approximate pole centres. Full city Play at the T landing: foot and bike crossed at y=.31 and stopped at deck edge. Offset start stopped on shore. No physical mobile test or full traffic simulation. Signals static. Road layout and planting approximate. Khánh Hội elevated bridge and opposite shore remain outside this pass. Subjective placement 8, silhouette 8, materials 7, integration 7, lighting 7 out of 10.

## 2026-12-19 Bạch Đằng front view
- User narrowed this pass to the platform and road in the harbor-facing view. Camera is now framed on those surfaces. Used the existing map and model for geometry and referred to the Dân Việt, Nhân Dân and VietNamNet photos of the Bạch Đằng waterfront and Mê Linh road edge.
- bachdang.js joins the T landing to its road crossing with a paved approach, low threshold and drain. Recessed the quay coping at the opening and detailed the deck edge and mooring cleats. harbourJunction.js and tdtroad.js align the zebra, kerb opening and tactile paving. main.js adds harbourfront to the River views. No edits to buildings or the statue in this pass.
- Final npm run check for harbourfront and harbourstreet passed. Six screenshots reviewed across day, sunset and night, 17–29 fps headless and zero console errors. The exact drainage and cleat details are modeled interpretations. Play traversal was verified in the preceding pass and was not re-run here.
- Bridge ramp red flicker (2026-12-19): at the low end of each ramp the solid red girder block's outer face lay on the same plane as the white edge beam, so the red tore through it as the camera moved. src/city/bridge.js: the block is now set 0.65 m in from the deck edge (was 0.4). Checked: the ramp at about x -450, z -350 in Day from the road side; the jagged band is gone, a thin even red line remains under the edge beam. Not checked: Sunset and Night, the other ramps, or the main deck.
- Traffic frozen in Game mode (2026-12-19): my merge fix of main.js dropped Codex's second life.update call, so cars, bikes and boats stopped while the player was active. main.js: life.update and extras.update now run every frame. Checked: instanced vehicle positions change over 4 s with Game off and with Game on (7 moving groups in both). Not checked: Sunset and Night.
- Bike blocked on the road (2026-12-19): player.js. crash() now ignores a new hit while a rebound is under way, so a car brushing the stopped bike no longer re-triggers the bounce every frame and locks the throttle; shove() only bounces on a real impact (over 3 m/s); the unstick rescue now also works on the bridge deck (tries spots behind and beside through tryMove). Checked: 207 s and 310 s of scripted random driving at 30 fps, no stall over 1.5 s, the first run climbed onto the bridge deck (8 m). NOT checked: the bridge rescue itself (no stall could be reproduced to trigger it), a stopped bike with real moving cars, Sunset and Night.
- Test drive, bike blocked by the bridge median (2026-12-19): reproduced at x 334, z 180 (the low end of the bridge deck). Holding W drove the bike straight at the start of the main deck's concrete median, bounced, and drove back into it, again and again (10 s moved about 10 m). player.js: a glancing hit now glides along the wall (the move turned by 15, 30, 50 degrees either way), a head-on hit still bounces but also swings the nose about 20 degrees to the open side. Re-test at the same spot: 10 s of W goes up onto the bridge (78 km/h, 7.6 m high), 20 s goes 276 m; no stall over 0.5 s in 7 trials. The throwaway test hooks were removed. Not checked: moving cars at real speed (the pane renders about 1.5 fps), Sunset and Night.
- Start where you arrive (2026-12-19): player.js enter(). Coming from a high view (camera over 8 m), the player and bike now start on the ground the camera looks at, else the ground under it, else the nearest dry clear spot within about 45 m of either; only if none exists does it use the fixed riverside start. Before, any high view always started at the fixed spot. Checked: camera high over open land at x 210, z 440 starts exactly there (0 m); x 300, z 350 the same. Over the river or off the map it falls back to dry land nearby or the walk. Not checked: arriving by the numbered views one by one, or on the bridge deck.
- Blender Vespa (2026-12-19): scripts/blender/vespa.py, run headless: blender -b --python scripts/blender/vespa.py -- public/models/vespa.glb [preview_folder]. Blender 5.3 (already installed). Builds the scooter from lofted superellipse sections with subdivision: leg shield flaring to the floor, round headlamp cowl with chrome ring, tall rounded tail with a bell tail lens, sloped seat, chrome grab rail, front fender, one-sided fork, muffler, vents, plate. 8 materials (Paint, Seat, Chrome, Trim, Lamp, Tail, Amber, Plate), about 9,100 quads (about 18,000 triangles), 425 KB. Wheels are not in the file (the game's own spin). player.js loads it with GLTFLoader and swaps it in for the code-built vespa.js, which stays as the fallback; the Paint material is tinted red in code; the dog sits a little lower (0.93) on the new seat. References: the same Google Images photos as the code-built pass (Primavera front and rear, Sprint profile); sizes are guesses. Checked: Blender workbench previews (side, front, rear and front three-quarter) and the game in Day with the new bike loaded (8 materials found, side view looks right, no console errors). Not checked: Sunset and Night, fps against the old bike, npm run check (this folder lacks the Windows fix to check.mjs). Weak: mirrors look thin from the front, a pale blotch where the headlamp cowl meets the shield, 18k triangles is heavy for the shadow pass (lower subdivision if fps drops).
- Vespa vs real photos + dog turned round (2026-12-19): compared the Blender Vespa with Bing Images photos (Google asked for a CAPTCHA, so it was not used): a blue Primavera side profile (oto.com), a red 2026 Primavera 150 three-quarter (miamibeachscooter.com), a white Primavera front. Findings: narrow neck about as wide as the headlamp ring, raised centre ridge and chrome trims low on the shield, a rounded handlebar cover behind the lamp, big round mirrors on tall stalks, flatter-sided rear body. vespa.py: shield narrowed (0.26 half-width at the floor to 0.13 at the neck), added ridge, bar cover, shield trims, larger chrome mirrors on taller stalks, boxier rear body (superellipse 3.4); now about 9,900 quads. player.js animateDog: the dog sits turned round (rotation.y = PI plus the head sway) facing back down the road; lean sign reversed to match. Checked: Blender previews (side, front three-quarter) and the game in Day, dog seen facing backward. Not checked: Sunset, Night, fps, npm run check. Still differs: the real rear body rises toward the tail with the wheel showing under the seat; mine covers the rear wheel; mirrors look stick-like in orthographic previews.
- Vespa rear body rework (2026-12-19): vespa.py. The rear body underside now rises over the rear wheel (about 0.45 m at the hub, 0.6 m at the tail) so the tyre shows below it, tail tilts up toward the lens, added a rounded engine cowl over the right-hand hub with a chrome hub cap, vents moved up. About 10,700 quads. The preview script draws stand-in wheels (deleted before export) so the fit can be judged. Reference: the same Bing Images Primavera photos as the pass before. Checked: Blender side and rear previews, and the game in Day from behind (dog on the seat facing back). Not checked: a clean side view in the game, Sunset, Night, fps. Weak: the engine cowl is a plain bulge, the chrome side line crosses it, the body is still rounder than the real flat-sided panel.
- Vespa weak spots (2026-12-19): vespa.py. Rear body panels flatter (superellipse 4.4); the engine cowl is now a rounded pod (block, bevel 0.082) with four louvres, replacing the bulge; the right chrome side line stops before the cowl; mirrors are bigger chrome discs with a dark back on shorter, thicker stalks; removed the badge that showed as a pale blotch. 11,242 quads, 525 KB. Checked: Blender previews (side, front three-quarter, rear three-quarter) and the game loading it with no console errors (Day). Not checked: a clean side view of the right-hand cowl in the game, Sunset, Night, fps. Still weak: about 22,000 triangles for one bike (lower the subdivision if fps drops), the rear body is still plainer than the real panel, no side stand shadow detail.
- Vespa lights + fps (2026-12-19): checked the Blender Vespa riding in the game at Night and Sunset (screenshots): lit by its own headlight at night, dog face and round mirrors read clearly; warm rim at sunset, red paint stays red. Cost: the model is 22,324 triangles. Frame timing in the browser pane (about 65 to 70 fps in this view), three alternating 4 s runs, bike model shown versus hidden: 67.3 fps on, 69.5 fps off, about 3 percent, close to the run-to-run noise. Not checked: npm run check or the drone-view profile (this folder lacks the Windows fix to check.mjs), a tail light glowing at night, other graphics cards. If fps drops on weaker PCs, lower the Subsurf levels in vespa.py (loft subdiv 2 to 1).
- Open helmets for every rider + bike leftovers (2026-12-19): people.js, the helmet line: every person with hat helmet now gets the open-face helmet (openHelmet), men with the roomier snug fit, women and children with the lady/child fit; the full helmet shape HAT.helmet is no longer used. This covers the player, traffic riders, Grab drivers and passengers, pillion children, the pyjama riders. vespa.py: lamp and tail light emission raised (Lamp 1.4, Tail 1.6, Amber 0.6) so they glow at night, ribs across the floor mat, a chrome front edge on the floor, a plate lamp; 12,124 quads. Checked in the game: the player's rider from behind at Night, and the Grab bike view (Day): driver and passenger wear open helmets. Not checked: the other rider groups one by one, close-up of the new floor ribs, the tail light glow seen from behind at night close-up, npm run check. Still weak: the rear body is still smoother and plainer than a real panel, about 24,000 triangles for one bike.
- Remaining bike items (2026-12-19): vespa.py: panel seams (a dark line where the side panels meet the seat, a left access panel with a chrome latch), the chrome floor edge moved to the real front edge of the floor (it had landed in front of the wheel), plate lamp attached to the tail; lower tessellation on the shield, rear body and seat: 10,556 quads (was 12,124), 505 KB. Checked: Blender previews (rear and front three-quarter) show the seams sitting on the body. npm run check: the build passes, 33 screenshots (11 views x Day, Sunset, Night), no console errors; headless fps 10 to 36 (software rendering, slower than a real window), the worst view is bird/sunset at 10 fps and bridge at 14 to 15, the same cost as before the bike since Game mode is off in these views. Not checked: the bike inside npm run check (those views do not ride it); the final model seen in the game after the last export. Still weak: the rear body is smooth, panel seams are thin lines, not real gaps.
- Walker and bike sinking into the road (2026-12-19): cause in player.js meshGrid. The floor search left out every mesh whose top was under 0.1 m (flat marks) and every mesh wider than 300 m, and the road (+0.08 m) and the pavement and kerb tops (+0.2 to +0.31 m) are exactly those, so the walker and the bike stood at y 0 and sank 8 to 31 cm. Fix: low floors (top 0.4 m or less, under 8,000 triangles when wider than 300 m) now count as floors; they can always be stepped onto so they never become walls. Checked: at 40 spots on road, pavement and the 0.2 m surface the walker's height now equals the true surface height (40 of 40); bike drives on road, pavement and kerb tops follow the surface (y 0.08, 0.31); screenshot of the walker on the road: shoes on the paving. A scan of small static props and instanced shrubs for the same sinking found only deliberately buried shrub and tree bases, no other errors. Not checked: other people and traffic (they have their own heights), npm run check after this change, every road on the map. A planted bed near x 192, z 50 still bounces the bike between shrub trunks (existing plant collision, the unstick handles it in real time).
- Realistic dog (2026-12-19): the user approved downloading the CC0 rigged Golden Retriever from Grab3D (https://grab3d.com/models/animals/golden-retriever/, file golden-retriever-rigged.glb, 17.6 MB, 800,000 triangles, 4K textures; CC0 1.0, no attribution needed; the site notes its base mesh is AI-generated and reworked). Searched with Bing (Google showed a CAPTCHA); other candidates seen: Chocolate Labrador and Dachshund from the same site. Source file kept outside the repo. scripts/blender/dog_realistic.py (run headless: blender -b --python scripts/blender/dog_realistic.py -- <source.glb> public/models/dog.glb 50 28000): poses the skeleton at frame 50 of its sit clip, bakes the pose, removes the skeleton and a stray sphere, decimates to 28,000 triangles, 1K textures (JPEG), flat roughness, base on y 0, nose toward +z. Result public/models/dog.glb, 1.7 MB. player.js: loads it with GLTFLoader at scale 0.52 (0.35 m seated), replaces the code-built dog (dog.js stays as the fallback), same turn-round and sway; seat spot y 0.9, z -0.7. Checked in the game (Day): the dog sits on the saddle facing back, 28,000 triangles found in the scene, from the front and from behind. Not checked: Sunset, Night, fps with the dog, the fur at the closest zoom, npm run check. Weak: decimation leaves ragged fur edges at close range; the coat is lit like the rest, no wind or breathing beyond the sway; the dog is a retriever, not a Shiba.
- Cyborg + character changer (2026-12-19): the user gave https://grab3d.com/models/characters/cyborg/ and approved the download of the rigged GLB (https://grab3d.com/dl/cyborg-rigged/cyborg-rigged.glb, 14.4 MB, 800,000 triangles, 4K textures; CC0 1.0, no attribution; AI-generated base mesh reworked by the site, 1.80 m, prosthetic left arm and shin in orange, charcoal bomber jacket). Source file kept outside the repo. scripts/blender/cyborg_character.py (blender -b --python scripts/blender/cyborg_character.py -- <source.glb> public/models/cyborg.glb 30000): decimates to 30,000 triangles, 1K JPEG textures, flat roughness; clips: walk (the one that came with the model), stand (walk frame 6, feet together), ride (my own pose: hips on the Vespa seat, torso leaned forward, a two-bone solver puts each hand on a grip and each foot on the floor mat, using the coordinates of public/models/vespa.glb). Result public/models/cyborg.glb, 2.1 MB. player.js: GLTFLoader + AnimationMixer, loaded on first pick; the walk clip is driven by distance walked (me.phase), like the crowd's stride; boots lowered to y 0 when standing and walking, the ride pose is fitted to the bike so it is not lowered. Character changer: a small 'Character: Tourist / Cyborg' button at the top right in Game mode (hud.css #character), the choice kept in localStorage district1.character, Tourist is the default. Checked in the game (Day): the button flips, he rides with the dog behind him (seen from front, behind), walks with a stride on the road, 30,000 skinned triangles, no console errors. Not checked: Sunset and Night, fps with him, the cyborg standing still, other rider crowd members. Weak: no helmet on him (the tourist rider has one), hands only roughly on the grips, the ride pose is one frozen frame (no steering or lean in his body), the walk clip stride is not matched to speed exactly, and he is 1.78 m so taller than most people in the scene.

## 2026-12-19 The user's own portfolio avatar as the Play character
- Reference: the user's own 3D character, `public/assets/avatar.glb` in their private repo White-theme-portfolio (Mixamo rig, 52 bones, about 19.8k triangles, `walk` and `wave` clips). The repo is cloned to `C:\Users\Administrator\Documents\portfolio-whitetheme` (outside this repo); the source file is not kept here. No photos needed: it is the user's own work, no real brands added.
- New `scripts/blender/avatar_character.py` (run headless: `blender -b --python scripts/blender/avatar_character.py -- <avatar.glb> public/models/avatar_player.glb [absolute_preview_dir] [stand_frame]`): scales the character to 1.75 m, keeps the `walk` clip (drops `wave`), adds `stand` (walk frame 7) and `ride` (seated on the Vespa, two-bone IK to the same grip and foot targets as the cyborg script, starting from the standing pose, spine leaned 30 degrees forward), welds duplicate vertices (59k to 9.5k), 1K JPEG texture. Result `public/models/avatar_player.glb`, 2.5 MB. Blender 5.3 headless; previews in workbench (side and front three-quarter, walk frames).
- `src/city/player.js`: the Character button now cycles Tourist, Cyborg, Avatar (`SKINNED` table, `ORDER`); one skinned character is loaded at a time into `cy` and swapped when the choice changes; the choice is remembered. The old Tourist (Rocketbox man) stays the default.
- Checked in the browser pane (Game on, Day, walk view): Avatar button, the avatar walks the riverside, B puts him on the red Vespa with the dog behind him; no console errors; `vite build` passes. Not checked: Sunset and Night, `npm run check` (the shared dev server on port 5175 was in use by another chat), frame rate, other views.
- Still weak: no helmet on the Avatar (the Tourist has one); the stand pose is one frame of the walk (feet slightly apart); in the front view one hand sits a little off its grip; the walk clip is the portfolio's own and was not retimed to the walking speed; the crowd still uses the Rocketbox people.
- Santa Claus + bridge lamp fix (2026-12-19): (1) Santa: the user gave https://grab3d.com/models/characters/santa-claus/ and approved the download (rigged GLB 13.5 MB, 792,112 triangles, CC0 1.0, same 24-bone rig and walk/run clips as the cyborg). scripts/blender/cyborg_character.py now sets the seated hip height from each character's own rest pose (rest hips minus 3.7 cm) so it works for both; run on the Santa file with 30,000 triangles gives public/models/santa.glb (1.9 MB, clips stand / walk / ride). player.js: santa added to the SKINNED table and ORDER, so the Character button cycles Tourist, Cyborg, Avatar, Santa. Checked in the game: Santa rides with the dog behind him in Day and Night, preview renders show the seated and walking poses. Not checked in the game: Santa walking (synthetic key presses did not toggle B), Sunset, fps with him. Weak: his beard and coat fill the seat so the dog sits against his back; no helmet. (2) Bridge: a user screenshot showed a grey lamp arm and head hanging in the air over the lanes with no pole. Cause: roadlight.js stands a 10 m ground-level pole beside every mapped road, so where a road runs under the bridge the pole was hidden by the deck and its head stuck out above it. Fix: roadlight.js skips poles and light pools that lie under a map.bridge deck (16 m half-width for the main bridge, 8 m for ramps). Checked: the deck at the reported spot (-355, -267) now shows only the real median lamps, each with its pole; npm run check passed (33 screenshots, no console errors). Not checked: the night glow under the bridge, which is a little darker now because the road pools under the deck are gone.
- Loading bowl (2026-12-19): the user said the noodle-bowl loading animation does not work. Cause: index.html had a prefers-reduced-motion rule that set animation:none on the steam, chopsticks and noodles, and this PC (like many Windows PCs with animation effects off) reports reduce, so only the progress bar moved. Fix: under reduced motion the bowl keeps moving, slower and with half the travel (swayCalm, liftCalm, steam 7 s); the bowl is also bigger (190 to 290 px, was 150 to 220). Checked: in the browser pane with reduce on, steam, swayCalm x4, liftCalm and creep are all running. Not checked: how it looks to the eye frame by frame (the page freezes while the city builds, so screenshots time out), npm run check. Still weak: the main thread is blocked for several seconds during the build, so even compositor animations can hitch when the browser has to repaint.
- Bowl speed + Vietnamese soldier (2026-12-19): the loading bowl animations are about twice as fast (noodles 1.3 to 2.2 s, steam 2.2 s, chopsticks 1.8 s; reduced motion 2 to 3.4 s). The user asked for the Sketchfab model https://sketchfab.com/3d-models/vietnamese-tall-police-stylized-aa5ece1ce0364f87a5dc998dc3784725 (by EMHUYPINK, 116k triangles, no rig, no animation): NOT added, because its page shows no licence, it has no download button, and Sketchfab downloads need a login (not allowed to sign in for the user). Open: ask the author for a licence, or pick a CC0 soldier/police from Grab3D, or build one from the crowd's own people with a uniform. Committed and pushed as 0afa287 (user said commit and push).

## 2026-12-19 Bạch Đằng waterfront to the Trần Hưng Đạo statue
- Continued in district-1-main. Scope was the waterfront paving and road in the front-facing views. Google Maps satellite and Google photo results checked against Nhân Dân, Dân Việt and Người Lao Động views. See docs/CHECKLIST_BACHDANG_MELINH.md.
- First section: graded granite between the harbour landing and Pier 3 and a flush road gutter. Second section: grade-matched paths to Pier 2 and the park promenade, with openings in the verge and road kerbs. Third section: two graded Mê Linh crosswalk landings, tactile warning pads and a link along the station frontage. The crossing approach sits between the existing station barriers. New River views give overhead and eye-level checks.
- Production build passed. Reviewed 18 images across day, sunset and night, then six more after removing the kerb lip at Bạch Đằng Park. No console errors. Road surface and clearance checked at 195 road-centre points. Both statue-side approaches cleared the six static horizontal probes. Park recheck 23–30 FPS headless after one earlier 8 FPS sample. Grades are modeled estimates. Full Play traversal and physical-device performance remain unverified.
- Hiker as the default Tourist + Minn (2026-12-19): the user disliked the old code-built tourist and gave https://grab3d.com/models/characters/hiker/ (CC0 1.0, rigged GLB 14.5 MB, 790,986 triangles, red fleece, ginger beard, black backpack). Same pipeline as the cyborg and Santa: scripts/blender/cyborg_character.py gives public/models/hiker.glb (2.0 MB, 30,000 triangles, clips stand / walk / ride). player.js: SKINNED hiker is labelled 'Tourist' and is the default; the avatar_player.glb character is labelled 'Minn' (the user's name); the button cycles Tourist, Minn, Cyborg, Santa; the old crowd-built tourist is gone from the list (it only shows for the moment the file loads). A saved choice in localStorage district1.character still wins. Checked in the game (Day): the Hiker rides, default is Hiker with nothing saved. OPEN, to fix later: (1) the Vietnamese soldier / police: the Sketchfab model by EMHUYPINK (Vietnamese tall police stylized) has downloads off, so it is not in; the user said they will give a model, or use a CC0 one (Grab3D soldier / police-officer) or build a green-uniform one; (2) the Hiker's backpack and the dog share the back of the seat, the dog is pressed beside it (move the dog or shrink the pack); (3) not checked: Hiker walking, Sunset and Night with the Hiker, fps with the skinned characters, Minn and Santa walking; (4) the riders have no helmets; (5) no frame-by-frame look at the faster loading bowl; (6) the Chrome extension was never connected, so Sketchfab could not be opened in Chrome. Live site: https://saigon-riverside.pages.dev (Cloudflare Pages, wrangler login is saved on this PC; redeploy with npm run build then npx wrangler pages deploy dist --project-name saigon-riverside).

## 2026-12-19: Character switch without glitches
- The user saw "the old character glitching between three" when switching characters (Tourist / Minn / Cyborg / Santa). Cause: only one skinned character was kept, so every switch downloaded the file again, and while it loaded the crowd's code-built man (three swapped copies: walking, standing, riding) was shown; the clips also switched by turning one on and the others off, so poses snapped.
- `src/city/player.js`: the crowd man is gone (the user did not want him). Every character that has loaded stays loaded (`cy.chars`), and a file is never fetched twice; while a new one downloads, the one you had stays on screen. Once you play, the other characters load one by one in the background, so the Character button switches at once. Stand, walk and ride are blended by weight (about 0.1 s), so starting, stopping and getting on or off the bike no longer snap; the new character takes over the same pose.
- Checked in the quick preview (`tmp/player-preview.html`), day only: all 4 loaded in 3 s; 4 single switches, 6 fast clicks, walk / stop / bike / switching on the bike / off: exactly one character on screen in every frame (577 frames), 0 errors. Not checked in the full city.
- Still weak: the "stand" clip in the character files is a single mid-stride pose, so standing still looks like a paused step.

## 2026-12-19: Bike feel, like a real game
- Measured first (quick preview, fixed 1/30 s steps): 0-40 km/h in 0.67 s; turning 115°/s at every speed (2.6 g at 45 km/h, 5.4 g at 95 km/h, a 13 m circle at 95 km/h); letting go of W stopped it from 42 km/h in 2 s; a wall hit flung it back at up to 54 km/h.
- `src/city/player.js` ride(): speed is now forces in m/s². The engine pulls 7 m/s² (10 with Shift) from a standstill and eases off toward the top speed, which still grows the longer W is held (to 108 km/h). Letting go rolls on gently (rolling and wind drag); S brakes at about 0.9 g; W while rolling back brakes first. A D now turn the bars in about 0.1 s, and how fast the bike turns falls with speed (at most 1.3 g), so fast corners are wide and slow ones tight. It leans by what the turn pulls (up to about 30°). The bike and rider pitch with the slope (measured every 1.5 m, capped at about 6° so a kerb is a small nod) and the nose dips a little under the brakes. A hit is a knock back of 1 to 4 m/s and a short camera shake, not a fling. The lens widens by up to 9° at top speed (`player.fovKick`, added in `lens()` in `main.js`).
- After (preview): 0-40 km/h in 1.7 s, 0-100 in 7 s; 47 km/h to a stop in 1.33 s and 8.4 m; at 21 km/h a 4 m circle, at 45 km/h 15 m, at 95 km/h 56 m (0.85 to 1.26 g); driving into the test wall at 32 km/h knocked it back at 9 km/h, then it rolled to a stop. Crossed the whole bridge bank to bank twice (W, and Shift) with a steering robot, top 108 km/h. 0 errors.
- Full city (day): loaded, crossed onto the bridge, climbed to 12.6 m with the rider and dog on the Vespa; full throttle at the Thủ Thiêm riverside railing: knocked back each time, no fling, stayed on land; 0 errors. Not checked: evening, night.
- Still weak / ideas: no engine or horn sound; the front wheel and bars do not turn; the tail light does not brighten under the brakes and the headlamp casts no beam at night; traffic pushes you aside instead of braking for you; a high-speed crash does not throw the rider; people walking are not solid.

## 2026-12-19 Nothing through the Ba Son bridge; less traffic on the District 1 side
- The user saw metal lamp posts and trees coming up through the bridge. A raycast scan of everything planted against the bridge meshes found them mostly at the District 1 landing (x −420 to −470, deck 2–4 m up), a tree crown in the median there, and park tree crowns spreading over the deck edge at the Thủ Thiêm end.
- `src/city/treefix.js` `clearUnderBridge(scene, bridge)` (called in `main.js` after `removeTreesUnderSlabs`) uses the bridge's own centre line and ramps (x, z, width, deck height). It tests each planted instance's rotated outline (centre, corners pulled in 15%, edge middles), and switches off anything 1 m or taller that:
  - reaches the deck from below within 1 m of its edge,
  - hangs over the deck lower than 3 m, or
  - rises past the railing within 3 m of a deck that is 3 m up or more.
  It then removes crowns and leaves that stood on a removed trunk. Traffic, moving things and the bridge's own parts are left alone. 169 were removed.
- `src/city/bridge.js` now exports `DECK` and `nearDeck(x, z, margin)`, the real deck outline. `tallposts.js` keeps its posts and masts 6 m clear of it; `underBridge` in `layout.js` is a straight line that drifts off the curved ends.
- District 1 traffic (`life.js` `waterfrontPlan`, the three Tôn Đức Thắng routes): spacing doubled, so half the motorbikes and cars. Bridge traffic is unchanged.
- Checked: headless, software GL, 1280×720.
  - Measured check of the whole 1,010 m deck and the District 1 ramp: nothing left going into or standing on it.
  - Leftovers in the check:
    - the spiral staircase under the deck at the District 1 bank (`marina.js`), which is meant to reach the deck;
    - a 0.9 m bush at the very end of the Thủ Thiêm landing;
    - one crown that only meets the deck at its box corner.
  - Screenshots by day from the deck at 3, 12, 22, 32, 42, 52, 62, 72, 82 and 95% of its length, both ends from the side, the middle, the ramp from above and from the ground, the District 1 end at night. 0 console errors.
  - The lamp next to the District 1 ramp and a 14 m mast at the Thủ Thiêm end only look close because of the camera angle. Each is a street lamp beside the deck (the mast is 14 m clear of it).
- Not checked: evening; frame rate on a real GPU.

## 2026-12-19: Food deliveries (a simple first version)
- The user asked for a simple food-delivery game. New `src/city/delivery.js` + `delivery.css`, hooked into `main.js` (built after the player, updated every frame, `window.__w.delivery` for tests) and linked in `index.html`.
- How it plays: the "Deliver food" button (top right, under Character; shown with Game on or while playing) or O on the bike starts a shift and puts you on the motorbike. An order comes in: a warm beam and ring mark the food place, an arrow panel at the top shows the food, the place, the distance and the time left. Ride into the ring under 30 km/h ("Too fast" says so otherwise): an insulated box appears on the rear rack (`player.cargo`) and a lime beam marks the drop-off. Hand it over in time for up to three stars and a tip in đồng; the next order comes 3 s later. "Stop delivering", O or leaving the game ends the shift with a total.
- Places, all on the Thủ Thiêm side so no route finding is needed: food from the market food truck, the grill under the white umbrella (OM), the riverside café deck and the kiosk by the Riverstage park; drop-offs at the Opera Residence, the Galleria Residence, the planning exhibition centre, the old village temple, SKY LED, the pickleball courts, the lotus pond garden and the deer meadow. Each ring is moved to the nearest open ground at order time (`player.spotNear`, shared with where you start; at most 3 m off in the full city). The time allowed is 25 s plus the straight-line way at about 10 m/s with 35% added.
- No delivery app's name or colours are used (the box is a plain orange insulated box). The box is drawn from memory of Saigon delivery boxes, not checked against photos.
- Checked: quick preview (a full order: too fast, picked up, delivered with ★★★ +32.000 ₫, next order, leaving ends it, 0 errors) and the full city in day (button shown with Game on, the order, the pickup by the Riverstage kiosk, delivery to the lotus pond garden ★★★ +34.000 ₫, the next order, night light, Esc ends the shift; 0 errors). The "Loading people" note moves to the bottom while delivering so it does not cover the panel.
- Still weak: the arrow points in a straight line, not along the roads; the beams are hidden behind roofs and canopies close up; no sound; no customer at the door; District 1 drop-offs (across the bridge) are not in yet.

## 2026-12-19: Bike sound, lights, front wheel, crash fall
- New `src/city/sound.js`, all Web Audio made in code (no sound files): a buzzy single-cylinder engine (many harmonics, a low-pass that opens with the throttle, a gate at the firing rate so it putters at idle) whose pitch follows the throttle and speed (26 Hz idle, about 64 Hz at 36 km/h); the scooter horn on H (two close square tones, band-passed); a low thump when you hit something; delivery chimes (new order, picked up, delivered, late); and a car horn for the traffic (used next). Sound wakes on the first key or click (browser rule). M mutes, remembered. Hint text in `main.js` lists H and M.
- `src/city/player.js`: the front wheel turns with the bars (up to 24° at walking pace, about 5° at speed); the Vespa's tail lamp material (cloned per bike) burns 3× under the brakes and brighter at night; after dark a soft pool of headlamp light lies on the road ahead (additive decal, follows `MOOD.uNight`); a hit over about 32 km/h puts the bike and the rider down on their side (in 0.3 s), with a thump and a hard camera shake, and up again after 1.6 s.
- Checked in the quick preview (day, and night by setting `MOOD.uNight`): engine running, 26 → 64 Hz with throttle, horn on while H held, engine fades when you leave; the night pool shows; at 72 km/h into the test wall the bike went down and was up again 1.5 s later; 0 errors. Sound itself was not listened to (headless): the levels and pitches are from the numbers only.

## 2026-12-19: Traffic stops for you, mini-map and road route, District 1 deliveries, customer at the door
- Reference: real game patterns (round mini-map turned to the camera, a route line, the arrow following the road); the map itself is the project's OpenStreetMap data (`public/data/bason.json`). No new files downloaded, no new dependencies.
- New `src/city/you.js`: where you are while playing (written by `player.js` each frame), read by the traffic.
- `src/city/life.js` (`traffic()`): a car, bus, truck or motorbike with you just ahead in its lane (within its nose + 7 m, its half-width + 1.1 m to the side, 2.5 m in height) slows to a stop; the ones behind a stopped one queue up; after 1.2 s it honks (`carHorn` in `sound.js`). Each vehicle keeps `lag`, how far it has fallen behind its timetable, so it carries on from where it stopped. The time step is the real one (up to 3 s), so a stopped vehicle stays put even at a low frame rate. People walking were already solid (`player.js` collects them as movers).
- New `src/city/minimap.js`: the way by road (the map's roads joined where they share a point, plus the Ba Son bridge deck and its District 1 ramps tied to the nearest road at both ends; A*, 1–4 ms) and the round mini-map (water, parks, buildings, roads, bridge, drawn once at 1.25 m a pixel; on screen 196 px, 160 m around you, turned so the camera's view is up, 15 times a second; your arrow, a north mark, the stop as a dot or on the rim, the way as a line). `far.js` exports `mapBounds()`. CSS in `delivery.css`; shown only while playing.
- `src/city/delivery.js`: the arrow now aims about 30 m on along the road and the distance is by road; a new way is found if you leave it by 25 m. Every stop sits on the nearest street in front of the place (within 45 m), so the bike can always reach it (the café pickup was among the deck's tables). About one order in three (never two in a row) goes over the bridge to District 1: Mê Linh Square, the Hilton Saigon, the ferry walk on Bạch Đằng, Pier 3, the Bạch Đằng landing; time and pay follow the road length. The beams have a faint copy drawn over everything, so they show behind roofs. A customer (a copy of one of the other loaded characters, standing still) waits 3 m from the ring toward the door and goes with the next order.
- `src/city/player.js`: `customer()` (SkeletonUtils clone, one at a time, no animation cost), `guest` for tests.
- Checked in the full city (day, headless, about 0.2 fps here): the mini-map shows while playing and hides after Esc; ways from the market food truck to all five District 1 stops cross the bridge (1.8–2.3 km, found in 1–5 ms) and to the Opera Residence stays on Thủ Thiêm (0.5 km); a full District 1 order: picked up Bánh mì at the food truck (now on the street, 31 m in front of it), rode to the Hilton Saigon, delivered, +63.000 ₫; a car stopped 7.9 m short of the tourist standing in its lane and stayed stopped for 35 s, then drove on once he left; 0 errors. In the quick preview: the customer (here Santa) waits in the ring facing the bike; the food box shows behind the dog.
- Still weak: queueing behind a stopped car and the honk were not measured (headless, no sound); the way follows the map's road lines, so it can cut along footways and ignores one-way streets; a District 1 order is long (about 5 minutes); the customer stands in one still pose (no wave); the Bạch Đằng landing stop sits 45 m from the landing itself (nearest street).

## 2026-12-19: Delivery polish: District 1 food places, street-first routes, customer hands over
- `src/city/delivery.js`: two food places in District 1 at the Bạch Đằng waterbus station (the tea house by the wharf, the teal café joined to the hall, from `bachdang.js`; generic names, no brand). A new order starts at a food place on your bank of the river, so it never begins across the bridge; about one in three then crosses to the other bank (both ways now). After the hand-over the customer walks about 3 m toward the door, or away from the bike, and fades out.
- `src/city/player.js`: the customer turns to face you as you ride up (within 30 m); `customerLeave()` blends the stand into the walk clip, walks and fades it over 3 s (its own cloned materials, disposed after).
- `src/city/minimap.js`: footways count 1.8 times their length, so the way keeps to streets where it can; the route line has a dark edge so it reads on any ground; the stop dot sends out a fading ring.
- `src/city/sound.js`: counts car horns (`soundState().honks`) for tests.
- `src/city/life.js`: a car looks ahead by the full distance it could go in the step (not its slowed speed), so a car waiting behind a stopped one can no longer jump past it on a long frame. `delivery.css`: the order messages are smaller and sit just under the order panel, so they no longer cover the beam and the road ahead.
- Checked in the full city (headless, about 0.15 fps): the front car stopped 7 m short of the tourist and the car behind waited 16.7 m back, both for 45 s, with the car horn sounding (13 honks counted), and both drove on once he left; an order started at the teal café in District 1 (76 m away), crossed to the lotus pond garden and paid 79.000 ₫, and the customer walked off and was gone in 3 s; at night the pickup beam, the headlamp pool and the map's pulse show, and the new-order message sits under the panel; 0 errors. In the quick preview the customer turned to the bike, walked 2.9 m and faded out by 3 s.
- Still weak: no one-way streets in the map data, so the way can go against them; the customer has no wave or hand-over gesture (the character files have only stand, walk and ride); the horn is not listened to (headless).

## 2026-12-19: One-way streets, the customer waves and takes the box, sounds checked
- `src/city/minimap.js`: one-way carriageways for the way by road. The map data has no one-way tags, but a divided road comes as two lines whose points run the way the traffic goes: on 824 main-road pieces the opposite line lies 5–35 m to the left (traffic on the right, as in Vietnam), on only 10 to the right. So a main-road piece with such a twin on its left is one-way in the order of its points; going against it costs five times its length (still possible as a last resort, never a dead end). `oneWays` gives the count for tests.
- `src/city/player.js`: the customer waves (right arm posed in code over the stand clip: the arm aimed up and out, the forearm swinging; every character has RightArm / RightForeArm / RightHand bones) while you are within 25 m; at the hand-over it turns to you and reaches toward the bike (0.45 s), the box leaves the rack and appears in its hands, it holds it in front and walks off toward the door, fading by 3.8 s. One walking off is left to finish when the next order comes. With no street in front of the place it waits 2.5 m past the ring's middle, on the far side, so the bike does not stop on top of it (`delivery.js`).
- `src/city/sound.js`: the car horn is louder (0.22, was 0.12); test hooks `soundLevel()` (loudness now) and `soundRecord()`.
- Checked in the quick preview: loudness of each sound: engine idle 0.025, throttle 0.049 (63 Hz), scooter horn 0.059, engine off 0.0004, car horn 0.017, chimes 0.014–0.041; a 13 s recording (`tmp/run/game-sounds.m4a`, not in git) has sound (mean −30 dB, peak −13 dB). The customer waved, reached, took the box (the rack box went at 0.45 s) and was gone by 4 s; 0 errors.
- `src/city/delivery.js`: the beam thins out as you ride up (full from 22 m, faint by 6 m; the see-through copy goes too), so the customer and the shop behind it show. Preview: 0.48 at 30 m, 0.20 at 12 m, 0.09 at 8 m; 0 errors.
- Checked in the full city at **Evening**: 887 one-way pieces found; the way by road now differs by direction (Mê Linh → Pier 3 459 m, back 432 m; Hilton → ferry walk 304 m, back 350 m), and stays the same where no one-way applies (food truck ↔ Opera 507 m both ways). A District 1 order (coffee and cakes to the ferry walk) was picked up and delivered, the customer stood by the drop-off; 0 errors.
- Still weak: in the city picture the customer was hidden behind the beam and the "Picked up" note (hence the beam fade, checked only in the preview); the one-way guess can miss single-line one-way streets; the horn has been measured and recorded, not heard by a person.

## 2026-12-19: Real one-way streets; the customer in clear view
- One-way streets now come from OpenStreetMap's own tags, not a guess: `scripts/make-map.py` marks a road `one: 1` when it is `oneway=yes` or a roundabout, unless it is open to motorbikes both ways (`oneway:motorcycle=no`). The flag was added to the 482 matching roads of `public/data/bason.json` with nothing else in the file changed (checked: identical apart from the flags; the full re-export was not used because its river ring differs from the saved one). `src/city/minimap.js` drops the twin-line guess and reads `r.one`; going the wrong way still costs five times its length (last resort only).
- `src/city/delivery.css`: the "New order / Picked up / Delivered" note moved to the left, under the key hints, so it never covers the beam, the customer or the road ahead.
- Checked in the full city at **Evening**: 482 one-way streets; Hilton → ferry walk 304 m, back 474 m; Mê Linh ↔ Pier 3 433 / 432 m; food truck ↔ Opera 507 m both ways. A delivery to Mê Linh Square: the customer stands in the faded beam, clearly waving (`tmp/run/f15-1-evening-wave.png`), the note sits at the left; delivered; 0 errors.
- Still weak: the horn has been measured and recorded, not heard by a person here; traffic cars do not follow one-way streets (they keep their own lanes).

- Follow-up, same day: Evening light checked (deck at 3, 50 and 95%, both ends, middle, ramp): clean, 0 console errors. The last two leftovers (a 0.9 m bush on the Thủ Thiêm landing, a crown grazing the deck edge at a box corner) are now removed too: the pass takes things from 0.5 m and tests full box corners. 194 removed in all; the measured check lists only the spiral staircase. Not re-photographed after this last change.

## 2026-12-19 Graphics setting: Auto / Full / Light
- Why: on some computers the frame rate drops. Done the way big games do it: presets, auto-detect on start, dynamic resolution, and a player override that is remembered. The mock-up was approved by the user first.
- `src/city/quality.js` (new): a Graphics row at the top of the ? panel (Auto / Full / Light, the frame rate, one line on what Auto chose) and a short notice when Auto turns Light on. The choice is saved in localStorage (`district1-graphics`).
  - **Full** is the city as before: composer pixel ratio min(dpr, 2), sun shadow map 4096 refreshed every 2nd frame, river mirror 1024, grass blades round the camera, small far things hidden under about 3.5 px.
  - **Light**: resolution 80% on a 1× screen (1× on a 2× one), shadow map 2048 refreshed every 4th frame, river mirror 512, no grass blades round the camera, small things hidden under about 5.5 px. Every place, vehicle and person stays.
  - **Auto**: the first guess comes from the loading-screen device check (`window.__device` in `index.html`). Software GL starts in Light at 65%; under 4 GB of memory or under 4 cores starts in Light. In the city it reads the frame rate every 2 s on the real clock (not the game's capped step), and never while the loading screen is up. Under 24 fps it lowers the resolution 0.15 at a time (dynamic resolution); only when that is not enough it turns Light on. After 6 s over 50 fps it steps back up, and leaves Light over 58 fps.
- Wiring: `main.js` (setupQuality after the city is built; shadow refresh and the small-thing limit read from it; resize goes through it); `look.js` `effects.resize(w, h, pixelRatio)`; styles in `hud.css`.
- Bugs found and fixed in testing: the frame-rate reading never filled on a slow machine (capped step); the notice expired while the loading screen was still up; Light did not lower the resolution on a 1× screen.
- Checked: headless, software GL, 1600×900, Evening.
  - Auto picked Light at 65% with the notice after loading.
  - Full: 4096 / 1024 / 100%. Light: 2048 / 512 / 80%. Back to Auto. Each saved.
  - The panel matches the mock-up. 0 console errors.
- Not checked: the frame-rate gain. Software GL runs at about 1 fps in every mode, so it has to be measured on a real computer. Crowd and traffic density are not part of Light yet.
- Hardening, same day:
  - A browser that blocks storage no longer stops the game; the choice just isn't remembered there.
  - In Light the hidden grass is no longer updated every frame.
- Final test (two loads, the second after a reload):
  - Full equals the original settings: renderer and composer at the old pixel ratio, shadow map 4096 every 2nd frame, mirror 1024, small-thing limit 0.0025.
  - Full is remembered after reload.
  - Light and Auto switch correctly.
  - 0 console errors. The Full picture looks as before.

### 2026-12-19 Performance check: Full vs Light (headless, software GL, 1600x900, Day)
Measured per frame after the graphics setting was merged with main (traffic stops, mini-map).
| View | Mode | Pixels | Draw calls | Triangles | Frame time (software GL) |
| --- | --- | --- | --- | --- | --- |
| drone | Full | 1600x900 | 3126 | 26.6 M | 5547 ms |
| drone | Light | 1280x720 | 3101 | 24.6 M | 3768 ms (-32%) |
| opera | Full | 1600x900 | 1992 | 18.7 M | 4192 ms |
| opera | Light | 1280x720 | 1891 | 17.2 M | 3366 ms (-20%) |
- Light draws 36% fewer pixels and has lighter shadows; the screenshots look almost the same as Full. 0 console errors.
- Still weak: the triangle count (17-27 million a frame, shadows and the river mirror included) hardly drops in Light. On a weak graphics chip that is the next wall. Next step: `npm run profile -- --view=drone` and cut the top costs in Light (far copies, fewer shadow casters, shorter mirror range).
- Software GL frame times are only relative; real fps must be read on a real computer (? panel).

### 2026-12-20 Performance guideline (docs/PERFORMANCE.md)
- New `docs/PERFORMANCE.md`: the two owner rules (main area within about 600 m of Ba Son bridge keeps full quality in every mode, only far things may be simplified; desktop only, no phone version), what Full / Light / Auto change, allowed and forbidden speed tools, how to measure, targets, and a pre-merge checklist. Linked from `CLAUDE.md` (Read first, item 4).
- Measured for it (headless, drone view, Full, 0 errors): 25.2 M triangles in visible meshes; 52% within 250 m of the bridge, 36% at 250-600 m, 12% beyond 600 m; 12.9 M inside the camera view; 11.3 M in shadow-casting meshes.
- Still weak: far-only savings can reach at most the 12% beyond 600 m plus far shadows; most cost is inside the main area. Camera-distance far copies would keep the main area full whenever the camera is in it. Not built yet.

## 2026-12-20 Main-area traffic and people restored; Auto no longer lowers Full

- Owner rule: nothing that lowers quality in the main area (within about 600 m of the Ba Son bridge deck); only far things may be cut. See `docs/PERFORMANCE.md`.
- `life.js`: restored the counts that the 2026-12-15 "Lighter" cut (entry 77) had reduced, all on the bridge or in the Thu Thiem park beside it: bridge bikes 76 -> 110, bridge Grab bikes 12 -> 18, bridge dog bikes 8 -> 12, bridge cars 10/8/6/3/3 -> 14/12/8/4/4 (sedan/SUV/taxi/bus/truck), park walkers 40 -> 56, people round each tent 6 -> 9, market pairs 15 -> 22, riverside watchers 40% -> 55%.
- Not changed: the District 1 waterfront routes keep half the traffic (the owner asked for that on 2026-12-19, it is not a speed cut); trees and posts cleared from the bridge deck (a bug fix); vehicle triangle trims of 2026-12-17 (notes say same shapes, only hidden segments; not re-checked); people-file pose trimming (no visible change); hiding meshes under about 3.5 px in far views (far only).
- `quality.js`: Auto no longer lowers the resolution step by step while in Full. Under 24 fps it switches to Light, and only inside Light may it lower the resolution further. Full and Auto's full state keep full quality.
- Checked: `vite build` passes, Graphics buttons work, no console errors. Not measured: real fps (browser pane hidden); the restored counts add load again (about a third more vehicles and people on the bridge and park).

## 2026-12-20 Loose models compressed; traffic bikes are Vespas; size and speed review

- `public/_headers`: the eight loose models in /models (avatar_player, cyborg, dog, hiker, nghe, santa, statue, vespa; 12.1 MB) get the same JSON content-type trick as people_small and nature, so Cloudflare compresses them (about 7.2 MB, measured with brotli q9). Takes effect on the live site after a deploy.
- `life.js`: `bike = vespa()` (vespa.js, the code-built Vespa the player shows before the Blender file loads) instead of `motorbike()`. 6,464 triangles against 6,268 per bike, same parts format (tinted shell, trim, head and tail lamps), same origin so riders sit as before. Traffic, parked and dog bikes. Checked: build passes; two close-ups on the bridge in day (riders on the saddle, colours vary). Not checked: evening and night, parked bikes close up.
- Measured, no code change: yesterday's work did not add draw calls or triangles (drone view, same camera: about 3.3k calls, 28M triangles before and after). CPU is the limit (main thread near 100%): three.js draw-call setup, not game code. The river mirror is about 36% of draw calls (1,280 of 3,534) and is left untouched by the owner's decision. Sun shadow area is 52 m wide (198 of 2,296 casters inside), so far-only shadow cuts would gain nothing.
- Cause of the "heavy" look on the owner's PC: the portable Chrome (`KZ_Config.exe` launcher) runs with `--disable-gpu`, so the game saw no graphics card, Auto picked Light, and WebGL ran on software (WARP). Fixed per browser, not in code. Desktop shortcut "Chrome (GPU on) - District 1" opens a separate profile with the card on.
- Size: public is 85 MB (models 65.5, textures 16.9, font 1.8). Open options, not done: JPEG re-encode (about 8 MB), subset of NotoSerifDisplay.ttf, vespa.glb and dog.glb load at start even with Game off.
- Not used: blen3d "Vespa" (CC0, 151k triangles, download needs its add-on and a captcha) and Blendkit "Customized Vespa" (512k polygons, needs an account). Both far too heavy for traffic.

## 2026-12-20: Game mode tidied, character select cards, delivery as a phone app
Research (game UI): character select screens should show who each one is at a glance, keep cards readable but not
huge, and make the confirm obvious (Smash Bros. Ultimate critique, Unity and Toptal game UI guides); delivery games run
orders through an in-game phone or job board: a push notification, the order's route, pay and timer, then accept
(GTA's phone, GrubDash Driver, Death Stranding's order list, Crazy Taxi's fare timer, the CityWide Delivery post-mortem
that regretted not building a phone app). Sources are listed in the chat reply.
- Game mode hides the tour: the view list, the caption, Back and Next view (`hud.css`), and the view keys do nothing
  there (`main.js`), so the letters and numbers are game keys.
- `src/city/charselect.js` + `charselect.css` (new): the old "Character: X" button is replaced by a chip (portrait, name, C)
  that opens a row of four cards, each with a portrait drawn once from the character's own 3D model (standing pose, three
  lights, 3/4 view, off screen into a render target), its name, a tag and one line. 1–4 or ← → pick (it goes on at once,
  so you see it in the city), Enter or Esc close. The keys are caught first while the cards are open (← → do not swing the
  camera, Esc does not leave the game). `player.js` gives the select screen `characters` (list, current, choose, load).
- `src/city/delivery.js` + `delivery.css`: the Deliver button is gone. The delivery app (a made-up "Hẻm Express", hẻm being
  Saigon's alleys) sits on a phone at the bottom right, tucked with its header showing, and slides up when it needs you.
  Offline: Go online. Online: a radar while an order is on its way; an order rings in with a 15 s timer: food, pick-up and
  drop-off with distances, the pay "up to", the time, sometimes a tag (Rush: less time, ×1.5 pay; Big tipper: +10.000 ₫;
  Fragile: soup, the bonus goes if you crash). Accept (Enter) or Skip (Backspace). On the way: a three-step tracker, the
  stop with live distance and time, the customer's name and note. After the hand-over: stars, pay, the customer's thanks,
  and a streak (on-time deliveries in a row add 2.000 ₫ each to the tip). A bar fills toward the day's goal (150.000 ₫).
  Going offline shows the shift's sum. O opens or tucks the phone. The top panel keeps the arrow, distance and time.
- Checked in the quick preview: offline, order in (a Rush order), accept, pick-up, hand-over (3 stars, +35.000 ₫), all
  four phone screens look right; 0 errors.
- Checked in the full city (Day): Game on hides the view list, caption, Back and Next (all measured hidden), the chip and
  the tucked phone show; C opened the cards and all four portraits drew; 3 then Enter put on the Cyborg (chip updated,
  still playing, still in Game); an order rang in on the phone (Bánh mì to the planning exhibition centre), Enter took it,
  pick-up and hand-over done (+35.000 ₫); 0 errors. Fixed after: the empty top panel showed while an order rang (now only
  on the way), and the raised phone overlapped the round map (the map fades while the phone is up).
- Still weak: not checked at Evening or Night; the phone ring uses the existing chimes (no new sound); the rating screen
  was seen in the preview only; the dog on the rack hides the food box from behind.

## D2 side main area — active polish pass

### Purple picnic by the lawn (user bike screenshot)
- picnic.js: at (134.5,309) put the rounded mat base at lawn y=0, top 0.03. Shared picnic mats now 4.2 x 3.6 with wider seats and grouped drinks. people.js: straighten the hanging lower leg on shirted ground poses. hud.css: hide sightseeing caption in active play.
- Checked purple picnic via direct scene renders at low, eye and overhead angles, day/sunset/night and three surface samples. No console errors. Placement 10/10, spacing 8/10, poses 7/10 (hands still stiff). Browser composites blank in final headless run, so postprocessing and HUD unverified. Other lawns not inspected.

### Picnic poses and white flashes during movement
- Based on the bike screenshot and follow-up. people.js adjusts arms, palms, knees and heels on both ground pose detail levels. bank.js, picnic.js, decor.js adjust mat ground contact, spacing and planting. tallposts.js brings the streetlight plane down at the purple lawn.
- lens.js limits pre-bloom HDR to 8. Reproduced white frames with bloom on, eliminated with bloom off and then with bounded input and bloom enabled. Final normal renderer test over 80 moving frames near two lawns showed zero white frames, WebGL errors or console errors. Vite build passed.
- Measured 28 mat centers and sampled screenshots across the three styles, including day, sunset and night at purple. Contact 9/10, poses 8/10, vegetation 7/10. Some flowers still overlap a white mat near (217,68). Ground poses still share a backward lean. No full city drive test.

### Main area and white mat follow-up
- Shared bank.outsidePicnics across nature, decor and the close grass carpet via main.js. Aligned adjacent mats, varied seated torso lean with matching accessory transforms in people.js. Checked overhead and night at (217,68) at 1280x720. Clear mat, nearby shrubs can obscure side view, mild night glow remains. Build passed. Separate 60-frame D1 waterfront camera sweep showed no white frames or WebGL errors. Not a full driving audit.
- Main polish zone per docs/PERFORMANCE.md is about 600 m from the deck. Suggested inspection starts on District 1 approach, crosses Ba Son and finishes at SKY LED via the park.

### D2 side main area — first outdoor fixes
- far.js excludes false dead ends at the D2 landing. treefix.js clears thin lamp lenses attached to removed poles. bank.js, nature.js, carpet.js and main.js keep loose ground cover off the roadside paving. tallposts.js lowers the light pools overlapping the picnic park.
- Vite compilation passed. 1280 x 720 captures and ray tests confirmed clear lanes, removal of the floating lens and ground-level light on the white mat. No browser console errors during checks. Buildings and D1 deferred. Still to inspect in detail: D-Joy grounds, Waterbus access, temple and sunflower paths, SKY LED waterfront and end-to-end gameplay collisions.

## 2026-12-20: Delivery sounds and play-screen feedback
Research: game "juice" is a small action with a big, well-timed response; frequent actions get quiet, short sounds and
important moments cut through; failure sounds stay neutral, not harsh (Designing Sound, Audiokinetic UI audio, SFX Engine
UI sound guide, Game Developer "feedback"). Waypoints show the distance and sit on the target on screen, or on the edge
with an arrow when it is off screen or behind (Halo's nav points, WoW's navigation marker, Unity and Unreal waypoint tools).
- Back, Next view, the view list and the caption are hidden whenever you play, also on the bike with Game off (`hud.css`).
  The key help at the top left fades after 12 s (`main.js`).
- `src/city/sound.js`: `sfx(kind)`, all made in code: a phone ringtone with a buzz (order in), a tap (phone buttons, O),
  a swoosh (phone up), a rising pop (accept), a soft fall (skip, cancel), a rustle and bell (pick-up), a till "ka-ching"
  with coins (paid), a bell per star as it lands, a quick climb (streak), clock ticks in the last 5 s of an offer and the
  last 10 s of a delivery (higher in the last 3), a low double blip (too fast to stop), two soft falling notes (late), a
  fanfare (day's goal), chimes for going online and offline.
- `src/city/delivery.js` + `.css`: a marker over the stop (a pin with a bag or a house, "Pick up" / "Drop off" and the
  distance), pinned to the screen's edge with an arrow when the stop is off screen or behind; it fades when you are close.
  "Picked up" and "★★★ +36.000 ₫ (Streak ×2)" pop up in the upper middle, rise and fade; the screen's edge glows orange on
  pick-up and lime on delivery. The top panel has a time bar along its bottom and turns red and pulses under 15 s.
- Checked in the quick preview: every sound plays (loudness measured; the till, the ring and the goal loudest, the taps
  quietest), recorded to `tmp/run/delivery-sounds.m4a` (not in git); the marker on screen, on the edge with its arrow, the
  two pop-ups and the glows; 0 errors.
- Checked in the full city (Day): sightseeing shows Back, Next, the list and the caption; on the bike with Game off and
  with Game on all four are hidden (measured); the marker showed over the pick-up; a delivery paid +35.000 ₫ with the pop
  "★★★ +35.000 ₫" and the phone's rating screen; 0 errors. Fixed after: the marker could slide up behind the top panel
  (it now keeps below it, clear of the phone and the dock; rechecked in the preview).
- Still weak: the sounds were measured and recorded here, not heard by a person; not checked at Evening or Night.

## 2026-12-20: Minn's walk fixed (root motion)
- The problem: `public/models/avatar_player.glb`'s walk clip carries the hips 1.59 m forward per step cycle (root motion;
  the other three characters walk in place, 0.01 m). In the game Minn slid up to 1.6 m ahead of where he was and snapped
  back 1.5 m in one frame about twice a second, and his standing pose sat 0.43 m ahead, so he lurched 1 m when he stopped.
- `src/city/player.js` (`inPlace`, run when a character loads): takes the drift out of the walk's hip track (the bob and
  the sway stay), puts the standing pose on the walk's middle, and paces his steps to his own stride (1.59 m per cycle)
  so his feet match the ground. Files that already walk in place are left as they are. No Blender needed; the file is
  unchanged. The customer at the door, who uses the same clips, walks off properly too.
- Checked in the quick preview, hips measured against the player's position every frame: before, a 1.56 m range with a
  1.5 m jump each cycle and 1.06 m when stopping; after, a 0.04 m range, no jumps, 0.01 m when stopping. Side-view frames
  before and after compared. The Tourist, Cyborg and Santa measured unchanged; 0 errors.
- Still weak: Minn's standing pose is a mid-step frame from his file (feet apart); not checked in the full city.

### 2026-12-20 Delivery: the dog sits sideways on a shift
- Owner's request: in delivery mode the dog behind the rider should sit side-on.
- `src/city/player.js`: new `player.delivering` switch. Out riding the dog still faces back down the road; on a delivery shift it turns a quarter round (eased, about half a second) and sits sideways looking out to the rider's right (the kerb side), clear of the box on the rack. The dog group now uses rotation order XZY so its lean and pitch stay in the bike's frame whichever way it faces (riding lean unchanged).
- `src/city/delivery.js`: begin() sets `player.delivering = true`, end() sets it false.
- Checked (headless, Day, riverside bike start): riding = dog faces back as before; delivering with the box on = dog side-on, between rider and box, no overlap; Stop delivering turns it back. 0 console errors. Screenshots in tmp/dog/.
- Not checked: Evening and Night, the dog's sway while riding fast (headless runs too slowly), and no reference photos looked at for this pose change.

## 78. Bike sinking into paving, Space jump (2026-12-20)
- **Sinking:** `player.js` `meshGrid` left out every merged city mesh over 20,000 triangles, and wide ones over 8,000, so roads, pavements and plazas made of them gave a floor of y 0 under the wheels while the paving is at 0.2 to 0.4 m: the bike sank into it. Their upward-facing triangles up to 0.42 m high are now copied into small per-16 m-cell floor meshes (`flatFloors`), which are cheap to ray-cast and never walls. Checked: 329 random low-ground points in the main area, the ground height the player reads against a full-scene ray: no point where the player read lower than the real surface. Not checked: a long ride over the whole map, the frame rate cost on a slow PC, sunset and night.
- **Jump:** Space jumps on foot (about 0.7 m) and on the bike (higher the faster it goes, up to about 1.1 m). In the air kerbs, benches and bollards pass under you, the nose follows the climb, a hard landing shakes the camera. Test hooks: `__w.player.jump()`, `.lift`, `.groundAt(x, z)`. Checked: lift rose to 0.76 m in the browser; not checked: landing on a higher surface, jumping off the bridge edge, jumping while in a delivery ring.
- **Not done yet:** a simpler order phone (`delivery.js`, `delivery.css`), a more detailed bike model, and the "blocked on plain grass" report (not reproduced, cause not found).

## 2026-12-20: Standing pose: feet together (all four riders)
- Problem: every character file's `stand` clip is one frame cut from mid-stride (measured: feet 0.65-0.73 m apart front to back), so Minn, the Tourist, Cyborg and Santa all stood still in a frozen step.
- Fix (`src/city/player.js`, new `calmStand`, run at load after `inPlace`): the standing pose is rebuilt from each file's own walk. Each leg comes from its own mid-stance moment (that foot is the lower one and right under the hips: flat, leg straight), the hips and upper body from halfway between the two (arms hang at the sides), each thigh keeps its angle to the ground, then each leg is turned out at the hip so its foot is right under the hip joint, the foot kept flat. The files are not changed. The character cards use the same pose.
- Checked in a lab page (`tmp/stand-lab2.html`, not part of the app), day light: feet front-to-back gap 0.65-0.73 m to 0.00 m; side gap now the hip width (Tourist 0.21, Minn 0.19, Cyborg 0.23, Santa 0.21 m; Minn's was 0.13 before, and only 0.075 m before the turn-out step); the standing pose's lowest point is within 1 cm of the walk's (so walking does not float or sink). Minn's walk re-measured in the preview: unchanged (range 0.04 m, no jumps, stopping 0.01 m). 0 errors. Not checked in the full city.
- Still weak: the Tourist, Cyborg and Santa have one ankle 1.5-2 cm higher than the other when standing (heel just lifting at mid-stance); in the pictures both feet still meet the ground.

## 2026-12-20: Bike and walker boxed in by plain grass (user report, "can't go forward in the grass")
- Reference: none needed (a collision bug, not a look change). The user's screenshot showed the bike at 0 km/h in tall park grass beside the brick ruins plot (`RUIN`, x 196-228, z 28-56).
- Cause (`src/city/player.js`, `meshGrid`): every instanced mesh that is opaque, knee-high and under 1.2 m wide becomes a solid "post" circle. Grass tufts are instances of `grassMaterial`, a `ShaderMaterial` with no `alphaTest` or `transparent` flag, so the "see-through, walk through" test (`soft`) did not catch them. About 3,500 tufts (0.5 m radius, 0.8-1.1 m tall) became poles; the bike (middle circle 0.45 m plus two wheel circles) was boxed in by them. Only bank.js's 13,000 park tufts were missing from the `ignore` list; carpet.js and others were already ignored by group.
- Fix: `soft()` now also treats `grassMaterial` (and a clone sharing its uniforms, as `centralpark.js` makes) as walk-through. Imports `grassMaterial` from `plants.js` (no import cycle). Bushes (`leafMaterial` shrubs) are still solid on purpose.
- Checked: posts the player sees across x 176-250, z 8-80 fell from 754 to 165 (all the r 0.5 m grass posts gone; thin poles and real bushes stay). Rode the bike with W held in the ruins plot in the browser pane: 31 m, up to 56 km/h, one wall bump. `npm run check -- --views=drone,opera --lights=day --port=5173`: build ok, 0 console errors (headless fps 1 and 11, slow as usual). Not checked: sunset and night, other views, a long ride across the whole park, and the user's exact stuck spot (not known).
- Still weak: the ruins plot walls (0.2-2.6 m brick, 25-40% of segments missing) and the rubble field are solid for the bike by design; the walls can still trap a bike in a corner, and the rescue (`rescue()`) only fires when no clear spot is around.

### 2026-12-20 Owner's call: the Avatar needs no helmet
- The missing helmet on the Avatar (the owner's own character) is not a weak spot: no helmet is wanted. Do not add one or list it as open again.

### 2026-12-20 Lists 2 and 3 (delivery and game feel)
- Evening and Night checked (headless, 1100 x 650): the delivery phone app (offer card, Accept/Skip, ONLINE pill) reads clearly in both; the PICK UP panel, marker and mini-map route are clear; the dog sits sideways on a shift; headlamp and lit railing fine. Not heard: the sounds (needs a person).
- One-way streets: no change needed. Checked the traffic routes against the map's one-way tags: the three District 1 waterfront routes each drive one carriageway the legal way (southbound 1182 m, city-bound 1107 m, bridge-bound 843 m); the bridge deck and the Thủ Thiêm park street are two-way.
- `delivery.js`: an order over the bridge now goes only to the two drop-offs nearest by road. Measured road lengths: from Thủ Thiêm food places to Mê Linh Square / the Hilton 1.8-2.5 km (was up to 3.1 km to the Bạch Đằng landing); from Bạch Đằng to the Opera Residence / pickleball courts 1.4-1.7 km (was up to 2.7 km to the Galleria).
- People solid: already true since 2026-12-19 (Crowd walkers); checked by walking into a person standing still: stopped 0.58 m from them.
- `player.js`: the camera no longer goes through buildings or hand-built walls. Each frame the line from your head to the camera is checked against the building footprints (far.js SOLID) and the nearby hand-built meshes; the camera comes in to 35 cm in front of what is in the way (never nearer than 0.8 m) and eases back out when clear; your zoom and angle are kept. Checked: aimed 5 m into a District 1 building, the camera came in 4.2 m and stayed outside it. Glass (see-through) and the big merged city pieces are not checked.
- Not done: a real standing pose. Tried straightening the legs and arms in code while standing; it worked at first, but the change built up frame on frame (three.js only rewrites a bone when its clip value changes) and bent the character over, so it was taken out before pushing. Fix known: put each touched bone back to its clip value before adjusting.
- The Avatar needs no helmet (owner's call).

## 2026-12-20: Traffic and parked bikes had no wheels (user report, "some bike wheel missing")
- Reference: none needed (a missing part, not a look change); the wheel is the existing `thin()` wheel from `motorbike()` in `vehicles.js`.
- Cause: `vespa()` (`vespa.js`) is the body only; the Play bike adds its own turning wheels (`motorbikeWheel()`), but `life.js` used `vespa()` alone for every traffic, dog-carrying and parked bike (bridge deck, street, waterfront, parked rows), so those Vespas rolled and stood on the road with no wheels under them. Seen in the browser: a parked white and a maroon Vespa, bodies over bare paving.
- Fix: `vehicles.js` new `motorbikeWheelPair()` (both wheels merged into one still part, tyre, chrome rim, hub, six spokes, about 1,500 triangles); `life.js` `bike = [...vespa(), motorbikeWheelPair()]`, so traffic, the dog bikes and `parkedBikes()` (which loops over the parts, with its far copy) all get them. The Play bike is unchanged. The wheels do not turn on traffic bikes.
- Checked: build ok; parked Vespas at (150, 0.1, 203.5) in the browser, Day: tyres, chrome rims and spokes show under both bikes. `npm run check -- --views=drone,opera --lights=day --port=5173 --wait=8`: 0 console errors (headless 3 and 7 fps). Not checked: moving traffic bikes close up (the pane runs too slowly to hold the camera on one), sunset and night, frame-rate cost on a real window (about 1,500 more triangles on each of roughly 300 bikes, instanced, with the existing far copies).
- Still weak: other bikes (Grab bike, `grabbike.js`; the Play bike's `vespa.glb`) were not checked for missing parts.

## 2026-12-20: Walker sunk to the knees in the Thủ Thiêm footway (user report, Minn "sinking in the platform")
- Reference: none needed (a collision / ground-height bug). The user's screenshot: Minn on the sunflower-park footway beside the SKY LED road, legs cut off below the knee.
- Measured first: on level road Minn's lowest vertex is exactly at the ground (0.08 vs 0.08), so the model and `c.floor` are right; the ground read was wrong.
- Cause (`src/city/player.js`, `meshGrid`): the long footway slabs (one spans x 30-516, z 237-715, top 0.46 m; another 3,516 triangles, 0.3-0.5 m) are "wide" meshes, so they go through `flatFloors`, which kept only faces up to `FLOOR_TOP = 0.42`. At 0.46 they were thrown away: neither floor nor wall, so the player read the road (0.09-0.31 m) and stood 0.15-0.35 m inside the paving. A scan of x -10..100, z 395..520 (399 points, game ground height against a ray through the real surface) found 25 points off by more than 6 cm.
- Fix: `FLOOR_TOP` 0.42 -> 0.52. Then the step onto the 0.46 m footway from lawn at 0.00 m was 0.01 m over `STEP_UP` (0.45), i.e. a wall, and standing on it counted as "on the bridge" (`me.floor >= STEP_UP`), so `STEP_UP` 0.45 -> 0.5.
- Checked (browser pane, Game on, Minn): the same scan now finds 4 bad points of 399 in the sunflower park (all 0.8-1.0 m merged planters or low walls, blocked as walls on purpose), 0 of 216 in west Thủ Thiêm (x -70..10, z 520..640), 2 of 319 on the District 1 bank (a 7 cm difference and a 0.89 m wall). Walked Minn from the lawn (74, 397.5) east: ground 0 -> 0.13 -> 0.2 -> 0.46, lowest foot vertex 0.468 against ground 0.46 (on the paving, not in it); the screenshot shows both shoes and the full legs. `npm run check -- --views=drone,opera --lights=day --port=5173 --wait=8`: 0 console errors (headless 13 and 25 fps).
- Not checked: other districts beyond those three areas (the District 1 bank only sparsely), sunset and night, riding the bike over the footway, and benches or low walls between 0.45 and 0.5 m now being climbable (they were not before).
- Still weak: the sunflower plants (a few hundred, 1-1.8 m tall, in the strip between the road and the footway) and the planted shrubs are solid for the walker and bike, so the field cannot be walked through; grass was freed earlier today, flowers and sunflowers were not. Open question for the owner.

## 2026-12-20 D2 waterfront outdoor pass
- Shared rotated footprints in picnicLayout.js for planting and bike clearance. Staggered seated palms and torso turns in people.js. centralpark.js aligns visitors to the field surface and filters jittered planting off crossings. far.js moves fringe trees inland after seeding. Based on existing scene geometry and rendered captures. No new assets.
- See docs/CHECKLIST_D2_OUTDOORS.md for scope and numbers. Build passed, 57 captures over three passes, zero console errors. Six short rides, 342 static surface points, 331 pier samples, 66 blanket checks. Main SKY LED promenade went from three obstructing trunks to zero.
- Open: isolated FPS retest (garden, street, stage), continuous ride, close planting near pier and stage. Buildings and D1 excluded.

## 2026-12-20 D2 road and tree follow-up
- User screenshot near the sunflower park. Four lamps aligned to the station crossed road 579. tallposts.js and main.js now use the road centre and paved verge at y 0.46. Four bases measured 1.30 m beyond asphalt. roadlight.js checks the painted bank road too. centralpark.js computes sapling clearance at final z. Three additional lamp and three tree encroachments cleared.
- Five tracks across three roads, 2500 samples. The eastern bank road ends at the Galleria hedge near (340,157), outside the through route. Left its frontage intact. Two automated runs covered 420 m each on way 579 without falling. Day, sunset, night road captures had no console errors.
- streets.js reduces paving depth bias and sets roots at pit soil height. plants.js extends D2 distant park tree bases below ground. Build passed and the in-app day park view loaded. The exact distant tree in the second comment could not be identified. Night and ride tests predate this last tree adjustment.

## D2 scooter contact follow-up

Checked the Ba Son approach and adjacent road joins at 10,625 centre and lane positions. At 38 positions, the surface beneath a tyre was more than 2.5 cm above the surface beneath the scooter centre. At low speed, each tyre now samples its own support so the bike can settle across a seam or kerb. The bank traffic also follows the asphalt ribbon at the station bend.

The build passed. Twelve stationary tyre checks passed on level asphalt, seams and kerbs in both directions. The outdoor route review covers the two-way river-road ride, D-Joy, the waterbus approach, Riverstage and temple paths, sunflower crossings, picnic areas and the SKY LED promenade. Performance in heavier views remains a separate check.

The sunset browser check reported zero console errors. All four tested stops cleared the sampled pavement. On the two road joins and the level road, the measured gaps were 5–7 mm. At a sharp kerb transition, the front tyre's lowest point was over the lower road while the front axle sample was over the kerb. The exact camera and road position from the report could not be recovered.

## D2 closeout

A scripted ride covered 788 m from the Galleria approach to the SKY LED waterfront without a crash or reset. The successful run followed the centre of the road. Two lane-following attempts stalled with traffic held in place by the test. This verifies a continuous route through the scene. It leaves driving with live traffic and off-path corners unverified.

The 1280 × 720 headless Edge session reported zero console errors. It measured 1.4 FPS in the garden, 11.9 FPS on the main street, 18.4 FPS at Riverstage, and 22.5 FPS at SKY LED. The garden was sampled first after the ride. These measurements identify views to profile on the desktop and do not measure the visible game session.

No route blocker was found for the D2 outdoor pass. Desktop performance and the previously noted tree and sharp-kerb checks remain follow-ups.

## 2026-12-20: Play Vespa rebuilt in Blender (user: "make Vespa look more good with Blender")
- Reference: Wikimedia Commons photos of a Vespa Primavera, looked at in the browser pane from four angles: front three-quarter, two rear three-quarters (08-2024 Vespa Primavera, Alter-Markt Potsdam) and a studio side profile (Vespa Primavera 1.jpg). Real size from the category page: 1.86 m long, 1.34 m wheelbase.
- What the photos showed that the old model lacked: a broad flat-faced leg shield with a chrome strip down each edge, a chunky wrap-over front mudguard, a deep teardrop rear body tapering to a flat-backed tail with a high rounded-rectangle lamp, the engine cover and a slotted silver heat shield showing under the body, a chrome grab rail looping round the back of the seat, the plate on a low black mudguard.
- Changed: `scripts/blender/vespa.py` rewritten (same material names, so the game's tint and tail glow still work), `public/models/vespa.glb` re-exported (0.96 MB, about 19,800 polygons, was about 10,500). Blender 4.2.23 LTS now lives at `C:\dev\blender-4.2\blender-4.2.23-windows-x64\blender.exe` (not in the repo; zip checksum matched blender.org's). Run: `blender -b --python scripts/blender/vespa.py -- public/models/vespa.glb [preview_folder]`.
- Fitted, not copied: the game wheels are 0.305 m against a real Primavera's 0.217 m, and the handlebar (z 0.52), seat top (about 0.98) and dog seat are fixed, so the shield leans forward more than the real one and the body has a Boolean wheel arch cut so it can sit deep over the big wheel.
- Checked: Blender previews from side, front, rear, two three-quarters and top; in the game (browser pane) with Minn riding and the dog on the seat, Day, side and front-left views (rider fits, hands on the bar, dog clear of the new rail), and Night briefly. `npm run check -- --views=drone --lights=day,night --port=5173`: 0 console errors (headless 4 and 2 fps while the pane rendered at the same time, so not a clean frame-rate figure).
- Not checked: the tail lamp glow at night up close (the dog hides it from behind), sunset, a long ride, the frame rate in a real window, other characters (Cyborg, Santa, Tourist) on the new shield and seat.
- Still weak: only the ridden bike uses the GLB. Traffic, dog and parked bikes still use the older code-built `src/city/vespa.js`, so they do not have the new shape. The seat is a plain pillow with no two-tone panel, and the paint has no logo (no brand lettering on purpose).

## 2026-12-20: Compass and key hints removed, delivery phone simplified (user: "remove that compass line and shortcut guide", "polish the mobile delivery UI, more similar, nothing unneeded")
- Reference: real driver-app screens looked at in the browser pane: a Grab driver-app case study (home with "Yesterday" earnings and a big Go online button, order request card with pick up / drop off / fare and Ignore + Accept, job card with call/message and Cancel), and a ShopeeFood driver app guide (dark order card with route start and end, fare, and a wide Accept bar). Only two real apps were compared, and only the layout idea was used. No logos, colours or names copied; the in-game app is still the made-up "Hẻm Express". Guess: how closely it matches a real app's spacing and type.
- Removed: the N/E/S/W heading strip (`#heading`, `updateHeading`) from `actions.js`, `actions.css`, `main.js`; the "1-4 or arrows pick, Enter ride, Esc close" footer on the character sheet (`charselect.js`, `charselect.css`; the keys still work).
- Phone (`delivery.js`, `delivery.css`): taken out the goal progress bar, the footer with the O key and hint line, the Enter/Backspace key badges on the buttons, the hero illustration, the stats row, the round countdown ring and the serif headings. Now one flat sans-serif look with a single orange accent and a lime primary button: a Today card (earnings, orders, rating) with Go online; a quiet radar while waiting; an offer card (dish, two-dot route, fare) with Skip and a wide Accept that drains as the time runs out; a three-step progress bar and job card on the way; stars and cash when delivered. Earnings sit in the header while online and turn lime at the day's goal. Keys O, Enter and Backspace still work.
- Checked: `npm run check -- --views=drone,street --lights=day,night --port=5173 --wait=8`: build ok, 0 console errors. In the pane (Day): phone offline, waiting, offer (countdown on the button works), on the way (live distance and time update); the delivered card was shown only by putting its markup into the phone, not by finishing a real order. Compass gone with Game on; character sheet had no footer while fading in.
- Not checked: sunset, night close-up of the phone, a full real delivery to the rated screen, the 1.0 fps garden view, no Grab/ShopeeFood side-by-side at the same size.
- Still weak: the radar is simple and there are no call/message icons (not added on purpose). The top-left controls hint line and the help popover still list keys.

## 2026-12-20: Ridden Vespa polish, second pass (user: "find what is left and polish the Vespa I ride")
- Reference: the same Vespa Primavera photos as the first pass (Wikimedia Commons, front three-quarter, two rear three-quarters, side profile), compared with fresh Blender renders from six angles.
- What was weak: a thin goose-neck head with the lamp on a pod, a narrow leg shield, a bare dark engine disc on the left where the real one has a closed body panel, and a plain seat.
- Changed (`scripts/blender/vespa.py`, `public/models/vespa.glb`, about 20,400 polygons, 0.98 MB): wider, flatter leg shield (half-width up to 0.295 m); fuller handlebar cowl (0.2 m) and a bigger lamp (0.135 m housing, chrome ring); a smooth paint-coloured left engine-cover bulge with a chrome ring in place of the black disc; chrome piping low on each side of the seat; shield vent slots moved out to the new surface. Tried and dropped: a boxy side cover and a chrome strip on top of the cowl (it floated like a wire).
- Kept: bar (z 0.52), seat height, wheel places and the eight material names the game keys on.
- Checked: Blender renders side, front, rear, two three-quarters and top; in the game, the model loads with all eight materials and no new console errors; `npm run check -- --views=drone,street --lights=day,night`.
- Not checked: a close in-game look (the bike spawned inside a hedge), sunset, other riders (Cyborg, Santa, Tourist) on the wider shield.
- Still weak: the front fork and mudguard do not turn with the wheel (the rider's hands are fixed to the grips), and the seat has no two-tone panel.

## 2026-12-20: Ridden Vespa: the front fork and fender steer with the wheel (user: "make the front fork and fender turn with the wheel")
- Changed: `scripts/blender/vespa.py` builds the front mudguard, its badge, the fork, spring, hub, brake disc and caliper into a `Steer` node (an empty on the front axle's upright, z 0.65), joined by material into SteerPaint, SteerChrome and SteerTrim under it; `public/models/vespa.glb` re-exported. `src/city/player.js` finds `Steer` when the model loads and gives it the front wheel's `rotation.y` every frame (and 0 when you get off). The handlebar, cowl and lamp stay still, so the rider's hands stay on the grips.
- Checked: the GLB node list (Steer at z 0.65, its three meshes offset back to their old places); in the game with D held, Steer turned 0.24 rad and eased back after release, and at full lock it read 0.42, the same as the front wheel, about the same pivot (x 0, z 0.65). `npm run check -- --views=drone,street --lights=day,night`: 0 console errors.
- Not checked: a clean in-game picture of the turned front (the riding camera kept reframing); sunset; other riders.
- Still weak: on a real Vespa the bars and lamp turn too; here they stay, because the rider's hands are fixed to the grips.

## 2026-12-20: Higher bike jump with a "woo-hoo!"
- Asked: Space on the bike should jump a little higher and shout "woo-hoo".
- `src/city/player.js`: the bike's take-off speed is now 6.1 m/s plus up to 2.0 m/s with speed (was 5.3 + 1.7). Measured in the preview: standing still 0.95 m high, 0.63 s in the air (was about 0.75 m); at 45 km/h 1.61 m, 0.82 s (was about 1.2 m). Jumping on foot is unchanged (0.72 m).
- `src/city/sound.js`: new `cheer(pitch)`, made in code like the other sounds (no sound file): a buzzy voice through three vowel resonances ("oo" as shouted), "woo" scooping up, a breath for the "h", a higher, longer "hoo" with vibrato, about 1 s. Each rider has a voice: Santa lowest (0.78), Cyborg 0.9, Tourist 1, Minn 1.06, plus a small random change each jump. Loudness evened out across the four (peak RMS 0.055-0.068, just above the order ring's 0.046). Only on the bike, not on foot.
- Checked in the preview (`tmp/player-preview.html?bridge`): a real Space jump on the bike plays it; 0 errors. Recording: `tmp/run/woohoo.m4a` (not in git). Nobody has heard it here (no speakers); a synthesized voice may sound more cartoon than human.

## 2026-12-20: The jump "woo-hoo" made more human (user: "make the woo-hoo sound more human")
- Reference: Klatt's formant synthesiser (cascade resonators, Rosenberg glottal pulse) and Peterson & Barney vowel formants (/u/ about 300, 870, 2240 Hz for a man), raised for shouting. From known references, not a new web search; no sound file used.
- Changed `src/city/sound.js`: `cheer(pitch)` now plays a voice made sample by sample (`woohooSamples`): glottal puffs with jitter (0.9%), shimmer (7%), slow drift and late vibrato; breath all through and an "h" of breath through the same mouth; five resonators for the mouth, scaled a little with each rider's voice; the loudest 50 ms brought to the same level for every rider; a small room echo. Three takes per rider, made on the first jump (about 20 ms), one picked at random with a ±3% speed change.
- Checked: a spectrogram of the take (rising "woo", breathy "h" gap, higher "HOO" with vibrato, breathy tail); no NaN for all four riders; highs 23-30 dB under the lows (a dark, shouted "oo"); in the game a real Space jump started the 1.15 s clip in a running audio context, no console errors.
- Not checked: nobody has listened to it here (no speakers). A synthesised voice can still sound slightly artificial; a recorded "woo-hoo" would be the next step (needs a sound file: ask before downloading).

## 2026-12-20: District 1 outdoor route pass (bike and walk tests)
- Owner: District 2 done, go to District 1; chose "outdoor route" first. Full checklist: `docs/CHECKLIST_D1_OUTDOORS.md`.
- Tested in the full city with the real Play code and a test autopilot (traffic and people hidden): Tôn Đức Thắng both carriageways by bike (1131 m + 1173 m: no stop, bump, fall or rescue), the riverside footway, inner footway, statue loop, Mê Linh path, statue link and park loop on foot (2.4 km). Ground every 1 m along all routes: no holes, no sunk ground, steps only at kerbs and the statue plaza.
- Fixes: `player.js` walker steps round thin posts (8 stops to 1 on the riverside walk; the stops were lamp posts, signs and footway trees on the mapped line, all in sensible places, checked in pictures); `bachdang.js` kerb-side hedge at Bến Bạch Đằng park now in edged turf beds (day, sunset, night pictures). 0 console errors.
- Still weak / next: building fronts (Hilton, Tôn Đức Thắng row), side streets, desktop fps.
## 2026-12-20: Jumps higher again (user: "make the jump more higher")
- Changed `src/city/player.js` `hop()`: bike take-off speed 7.8 m/s plus up to 2.3 m/s with speed (was 6.1 + 2.0); on foot 6.5 m/s (was 5.4). Gravity (19 m/s²) unchanged, so the jump also lasts longer.
- Heights from the same step-by-step arc the game uses (at 60 fps): bike standing still 1.54 m, 0.82 s in the air (was 0.93 m); bike at full speed 2.60 m, 1.05 s (was 1.66 m); on foot 1.06 m, 0.68 s (was 0.72 m). At a low frame rate (0.1 s steps) the jumps come out about 0.3 m lower.
- Checked: `vite build` passes. A headless in-game measurement was tried in the cloud container but the software renderer was far too slow to finish; not checked in the browser, and not looked at.
- Weak/open: higher jumps let you land on taller things (low walls, planters, car roofs) more often; landing still shakes the camera, capped as before.

## 2026-12-20: Open bike and game checks finished in the cloud; ?view=bike start fixed
- `scripts/check.mjs`: runs on Linux (the cloud container) too: Playwright's Chromium, no sandbox, software WebGL (SwiftShader). Very slow there (under 1 fps), but screenshots and console errors work.
- `src/city/main.js`: opening `?view=bike` used to end the loading warm-up off the bike (the warm-up went back to the view before the bike). It now goes back to the bike (or on foot in Game). Checked: the rider leaves the bike during warm-up and is back on it after (`player.active` and `riding` true).
- Checked in the game (cloud, headless Chromium, software WebGL), all with 0 console errors:
  - A full delivery at Night: offer card (Bánh mì, Fragile tag, Accept 15 s), pickup, drop and the Delivered screen (3 stars, +51.000 ₫, the customer's thank-you). All readable at night.
  - Santa and Cyborg on the new Vespa in Day; Cyborg riding and steering at Sunset (the front wheel turns with the bars). Night parked view.
- Not checked: Minn and Tourist on the bike (their shots caught the loading screen); the jump in motion; the look of the higher jump.
- Weak/open: the Delivered screen leaves an empty band under the thank-you, and its status line repeats the pay (+51.000 ₫). Not changed, because the owner asked for nothing extra on the phone.

## 2026-12-20: Jump over cars; a plain way to start playing; Full / Light switch outside the ? panel
- Asked: "jump is good if we can pass a normal car"; "the phone order, people don't know how to start playing, make it more distinct"; "add guidance with good game practice"; "separate Light and Full, only two modes, switch outside".
- `src/city/player.js`: traffic no longer blocks or shoves you while your wheels are above its roof (`feet() > roof`). Measured vehicle heights in the game: scooters 1.31-1.36 m, sedan 1.51, taxi 1.75, SUV 1.82, buses 2.71-3.95. From the jump arc: you clear a car side-on from about 35 km/h, end to end from about 50 km/h. Parked cars were already passable from above (they are scenery, checked by the ray at knee and chest height above your feet).
- `src/city/delivery.js` + `delivery.css`:
  - Offline, the phone's always-visible strip now has a lime, gently pulsing **Start delivery (O)** button.
  - O now starts the shift at once when offline (before, it only raised the phone, and a second click on Go online was needed). Online, O still shows or hides the phone.
  - A first-ride guide, like the key prompts in driving games: one prompt at a time at the bottom middle, each gone as soon as you do it: W A D to ride (moves on after a short ride or 8 real seconds) → O to start → looking for an order → Enter to take it → ride to the orange marker and slow down → ride to the green marker. It ends after the first delivery, and is then never shown again (localStorage `district1.coached`). "Skip guide" ends it at once. The order marker keeps clear of it.
  - The app name stays on one line.
- `src/city/quality.js` + `hud.css`: the graphics setting is now a two-way **Full · Light** switch in the top-right corner beside ? and the eye. Auto is removed, and nothing switches by itself. Before the player picks, the first visit guesses (Light on a computer without a graphics card or with little memory, and says so once). `docs/PERFORMANCE.md` updated to match.
- Checked in the game (cloud, headless Chromium, software WebGL, Day): every guide step in order with a real order (O started it, Enter took it, pickup and drop, then the guide hid itself and saved); the switch sits in the corner and saves the choice; `npm run check` drone/night: 0 console errors. Before the change, this machine picked Light by itself (no graphics card).
- Not checked: actually jumping over a moving car in the game (worked out from the arc and the measured roof heights only); the switch at narrow window widths; Full clicked on a real graphics card.
- Woo-hoo recording: not added. Freesound and OpenGameArt are blocked from the cloud machine, and Freesound needs a sign-in to download. No CC0 "woo-hoo" was found on sources reachable from here.

## 2026-12-20: District 1 side streets and footways (bike and walk tests)
- Owner: District 1 outdoor work, not buildings. Full table: `docs/CHECKLIST_D1_OUTDOORS.md` (new section).
- Tested in the full city (day) with the real Play code and the test autopilot: 116 bike rides (9880 m) on service roads and residential streets, 34 walks (2381 m) on footways and pedestrian ways, x -560..-120, z -300..1060. 134 clean, 0 console errors. The 16 others were each looked at in two pictures.
- Fixed in `src/city/bachdang.js`: the two box cars on the Bạch Đằng station forecourt, standing across the mapped footway, are now the real sedan and SUV models (`cars.js`) parked nose-in between the fan palms, off the footway; the south flower totem moved 2.2 m east onto the grass (its plinth was half on the footway). Re-test: way 944 end to end, no stop, no step; 874, 939, 941 still clean. Looked at in day and night (`tmp/run/d1fix-grid.png`, not in git).
- Right as they are: café tables, benches, planters, hedge rings round a fountain garden that parking aisles are drawn through, pier and jetty footways that start in the water.
- Open (buildings, left out on the owner's word): six spots where a building stands on a mapped service road, an alley or a footway loop.
- No real brand names added. Not checked: evening light, moving traffic, desktop fps.

## 2026-12-20: Drone / Walk / Bike / River dock shown with Game off too
- Asked: where are the four modes (walk, drone…)? The owner chose to always show them.
- `src/city/hud.css`: removed the 2026-12-19 rules that hid the dock and dropped the place keys when Game is off.
- Checked (cloud, headless Chromium, Day): Drone and Walk with Game off show the dock bottom left under the place keys, with no overlap; 0 console errors.

## 2026-12-20: District 1 scene tidy (scene-tidy skill) and evening light
- Owner: "remaining things, continue, use skills" (District 1 outdoors, not buildings). Skill: `1-scene-tidy`. Table: `docs/CHECKLIST_D1_OUTDOORS.md` (new section).
- Scans over x -560..-120, z -300..1060 in the full city: road cover (4,376 points), things standing on roads and footways, tree spacing and duplicates, floating or sunk props. The ray scan from `references/scans.md` was far too slow here (over 20 minutes without finishing in software WebGL), so the same checks were run with a 1 m grid over every triangle of the solid meshes (6 seconds).
- Result: no new outdoor error. Hits were bridge deck and canopies, Hàm Nghi's planted median, verge planting, shop-front bays of buildings, awnings, and parked motorbikes on a raised lot (looked at: wheels on the ground). The earlier fixes of this pass (real parked cars and the totem off the station footway) stay.
- Found while sorting: trees switched off in `treefix.js` (scale 0 matrices) read back as full-size trees at their group's centre, because `Matrix4.decompose` gives scale 1 when the matrix has no volume. Not a scene error (they are invisible); noted in the skill's `references/scans.md` so scans skip them.
- Evening (sunset) light, 10 District 1 views (d1walk, d1bank, d1north, melinhcrossing, wharfgate, everyhalf, ferrywalk, harbourstreet, quayfront, kimngan): looks right, 0 console errors.
- Not checked: moving traffic with the rider (traffic stands still in the headless test), desktop fps, `npm run check` (no code changed in this pass). Open: six spots where a building stands on a mapped road or path (buildings left out on the owner's word).

## 2026-12-20: Ride and walk through sunflowers, low shrubs and flower clumps
- Asked: fix what remains. These plants used to stop you like posts.
- `src/city/player.js` `posts()`: sunflower instances (`sunflowerMaterial`) are never obstacles. Shrubs and flower clumps on the shared `leafMaterial` are obstacles only from 1.4 m tall up, so tall clipped hedges still block.
- Checked in the game (cloud, headless Chromium): 1,966 sunflower instances sampled, none left as an obstacle; 0 errors. The shrub rule uses the same path but was not counted separately (the test could not tell the leaf material apart). Not ridden through by eye.
- Also checked (same day, cloud, Day): Minn and the Tourist ride the new Vespa properly (seated, hands to the grips, dog behind), 0 errors. The old "lane-following stalled" note was about a test autopilot, not a game bug: riding among live traffic is untested, not broken.

## 2026-12-20: District 1 open outdoor items closed (benches, station shrubs, statue parts)
- Skill: 1-scene-tidy (scans plus pictures). Reference: the earlier scan notes in `docs/CHECKLIST_STATUE.md` and `docs/CHECKLIST_D1_OUTDOORS.md`; no new photos (nothing new was built).
- Statue: the floating sets beside the statue are the wreaths, urns and shrubs on the stepped pedestal (ray down: 0.01 to 0.11 m). Fine.
- Station: the low shrubs on map service road 874 stand on grass beside the built bollard path. Fine.
- Benches: the "249 benches" were tour-bus seats (moving, left out of collision on purpose). No bench problem.
- Fixed in `src/city/player.js`: thin props turned at an angle (lamps with arms, barriers) were measured with their map-aligned box and blocked nothing; now measured along their own sides. Low long props block along their full length; tall ones keep one circle at the pole.
- Checked: full city, day: the 7 affected walk routes match the earlier result (1 known tree stop), 0 errors. Not checked: the long-side rule on a real District 1 prop (the only ones are on the bridge ramp, where props do not collide), District 2 routes, sunset and night (no visual change).
- Still weak: props on raised decks (bridge ramp, platforms) never collide.

## 2026-12-20 · D2 lamp-post light on the ground (night pass)
- **Reference:** text searches only on how street-lamp, bollard and floodlight pools fall on asphalt, paving and grass. Image hosts are blocked from this cloud session, so no photos were opened. The pool shapes are partly guesses from general street-light optics.
- **Changed:**
  - `glow.js`: `lightPools()` now draws three instanced layers.
    - A "lift" layer brightens the ground under it (multiplied, ground × (1+g), compressed, scaled down for big radii), so grass reads lit green instead of milky.
    - A thin warm additive layer, which keeps the old road sheen.
    - The halos.
    - A per-pool `aK` (from lamp height) sets how tight each pool is.
  - `tallposts.js`:
    - Floodlight mast pools are thrown toward the plaza centre they aim at.
    - Bollard pools go from power 0.32 to 0.75.
    - Each cobra-head lamp gets a tight core pool under its head (r up to 9 m, power 0.22). Before this, its 26 m pool spread too thin to see.
    - Twin poles share one core so it doesn't blow out.
  - `roadlight.js`: a small pool (r 8) at the foot of every street-lamp pole, so footpaths and verges are no longer dark.
  - `stage.js`: the big plaza wash goes from power 0.3 to 0.2, so the lamps' own pools give the square rhythm.
- **Checked:** night shots of street, stage, djoy, walk, lawn, park, expo, cafe and temple, plus a high overview. Also ran `npm run check -- --views=street,expo --lights=night`, with no console errors.
- **Still weak:**
  - The expo walk is still fairly dim at the far lamps.
  - Day and sunset were not re-shot. The pools only show at night, but the halo and sheen layers were not re-checked there.
  - D1 lamps are next.

## 2026-12-20: D2 lamp light on the ground, second night pass (owner: "lamp post light not good look on ground")
- Skill: 1-hifi-polish (Part B, night). Reference: text search on how street-light pools and road glints look at night ([PetaPixel: street lights in night photography](https://petapixel.com/2021/07/26/how-to-use-street-lights-to-improve-your-night-street-photography), [Wikipedia: LED street light](https://en.wikipedia.com/wiki/LED_street_light)). Image hosts are blocked here, so no photos were opened; shapes follow general street-light optics (a long band down the road, faint glint on dry asphalt).
- What looked wrong (night shots of walk, street, lawn, park, expo, stage, plus two eye-height shots): from eye height the road glint was a short bright streak that foreshortened into white puffs floating on the asphalt; road pools were round spots with dark gaps; flood-mast pools on the plaza and the stage steps burned the pale paving white.
- Changed:
  - `glow.js` `lightPools()`: spots can now be turned (`ry`) and stretched (`stretch: [along, across]`). The road glint is a faint long streak that starts soft, grows toward the viewer and fades along its length. The hot centre whitens less (0.3 → 0.15). The ground lift is eased harder (g/(1+0.6g), wide pools scaled by 12/r, min 0.22), so pale stone under several lamps stays stone-coloured.
  - `roadlight.js`: road pools are 1.45 × longer along the road and 0.8 × across, turned with the road, power 0.32 → 0.3, falloff 1.9 → 1.6, glint 0.55 → 0.2. The pool at each pole's foot is softer (r 9, power 0.22, falloff 1.5).
  - `tallposts.js`: flood-mast pools 0.3 → 0.2; cobra-head cores 0.22 → 0.18, falloff 2.0 → 1.6.
- Checked: night, before and after, same 8 cameras: the white puffs are gone, road light reads as soft bands, the plaza and stage steps stay stone-coloured with the lamp rhythm visible. 0 console errors. Day shot of the D-Joy plaza: no change (the pools only show at night).
- Found, not changed: the round green patches on the D-Joy paving are moss patches in the paving (they show by day and with the lamp light off), not lamp light.
- Still weak: at eye height the road under the park-road lamps is now fairly even, with little sign of each lamp; sunset was not re-shot; D1 lamps use the same shader and were not re-shot.

## 2026-12-20: D2 lamp pass, remaining items (road rhythm, sunset, D-Joy green discs)
- `roadlight.js`: road pools falloff 1.6 → 2.0 and power 0.3 → 0.34, so each lamp's brighter middle shows along the road (1.6 read as one even wash). Under the Ba Son bridge the road stays darker on purpose: no road lamps are placed under the deck.
- Sunset re-shot (walk, eye-height road, street, stage): the pools and glints do not show at sunset, as intended. No change needed.
- D-Joy paving green discs (seen round the lamps at night, also there by day and with the lamp light off): `bank.js` painted 900 "weeds near the edges" ovals (0.4 to 1.4 m) into the ground picture. The ground shader (`grainGround`) reads any green as lawn, so each oval became a flat round lawn disc on the stone. Removed; the random draws are kept so everything placed after them stays where it was. The 3D grass tufts in the joints stay.
- Checked: full city, night and day, D-Joy eye-height camera before and after: the discs are gone, the paving is clean; 0 console errors. Not checked: the rest of the D-Joy lot from the drone view.

## 2026-12-20: District 1 area check (night, flicker, look scores), outdoor only
- Skill: `1-area-qa`, then small fixes (`1-scene-tidy`, `1-hifi-polish`). No building changes (the owner's call).
- Night pictures of 14 District 1 views; flicker scan of the D1 area (upward faces only: 53 pairs) with mesh names; day pictures of each candidate from 30 m and 300 m.
- Fixed: `src/city/main.js` `d1walk` view stood inside the speed ferry terminal (dark ceiling): moved to (-306, 1.7, 770) beside it. `src/city/bachdang.js`: the station-gate lawn was exactly level with the forecourt paving (flicker over about 28 m²), now 3 cm proud; the three wharf tents got a valance skirt, grey hem and finial (a guess, no photo reachable; text search only: https://en.wikipedia.org/wiki/B%E1%BA%A1ch_%C4%90%E1%BA%B1ng_Quay).
- Checked: full city, day and night, 0 console errors. Scores and the full list in `docs/CHECKLIST_D1_OUTDOORS.md`.
- Still weak: station wharf deck and wharf gate promenade score 5 (plain, like the real places); Marina and south-promenade inlays 5 to 10 mm apart could shimmer from far drone heights (none seen).

## 2026-12-21: Beauty pass on two plain District 1 places (outdoor, no buildings)
- Skill: `1-hifi-polish` (Part B beauty first, Part C planting). Reference: the code's own Street View notes for both decks; web text search only (image hosts are blocked here): https://en.wikipedia.org/wiki/B%E1%BA%A1ch_%C4%90%E1%BA%B1ng_Quay. Layout kept: entrances, tents, planters, benches and lamps stay where they were.
- `src/city/kit.js`: new shared `festoon(cables, bulbs, a, b, sag, step)` (string of bulbs between two points).
- `src/city/bachdang.js` (`wharf`, the Bạch Đằng station deck): warm string lights from tent peak to tent peak, to the flag poles and out to the river lamps (6 strings); magenta bougainvillea and white blooms round the three flag planters; three frangipani in pale stone bowls along the land side (x -21.5, z -10/-2/6, clear of the gate and the hall); a soft warm light pool under the tents at night.
- `src/city/tdtrow.js` (the wharf deck off Tôn Đức Thắng, view `wharfgate`): four strings of bulbs across the deck from each landward lamp to its river twin; two frangipani in stone bowls on the terracotta fields (z 84.5 and 133, clear of the entrance at z 120); brass in-ground lights along the three river lines in the dark stone, glowing at night.
- Made prettier than real: the strings, the frangipani and the in-ground lights are added (not on Street View). Frangipani reuse `shadeTree` with cream-and-yellow flowers, a stand-in shape.
- Checked: full city, day, sunset and night, eye height and from above, 0 console errors. Both places 5 → 6. Not measured: desktop fps (a few thousand triangles added).
- Still weak: the wharf gate's foreground is still a wide plain paved entrance; the frangipani shape is a generic small tree.

## 2026-12-21: Wharf gate rebuilt as a bougainvillea arch entrance (view `wharfgate`, the deck's landward entrance)
- Skill: `1-hifi-polish` (Part B beauty first, Part C planting). Where it is: wharf B ("cầu bến B, C – Ba Son"), the deck on the river side of Tôn Đức Thắng opposite The Landmark, just south of the Lotte hotel (about 10.7777 N, 106.7073 E).
- References (photos opened and looked at, used as reference only):
  - Thanh Niên, 21 Feb 2026, wharves B and C reopening for Tết: https://thanhnien.vn/can-canh-2-cau-cang-tren-song-sai-gon-mo-cua-dip-tet-thanh-diem-check-in-moi-185260221124645263.htm (grey running-bond pavers in mixed tones, a terracotta field, silver tube rail on bowed fin posts, black triple-globe lamps, small white planters).
  - Tuổi Trẻ, 5 Nov 2026, renovation and two planned footbridges: https://tuoitre.vn/ngam-phoi-canh-hai-cau-di-bo-qua-duong-ton-duc-thang-cung-canh-quan-cau-ben-bach-dang-100261105110951721.htm (deck on dark piles, dark rail, glass pavilions; the footbridges are not built yet, so none were added).
  - Google Maps satellite and a Street View photosphere (Apr 2024): the deck position, the riverside fence, verge and big trees.
  - Google Images, bougainvillea arch gates (Hoa Giấy Đẹp "Vòm Cổng Hoa Giấy C01", Hata Landscape, two afamily.vn photos): round steel hoop 2.6 to 3.2 m, woody stems from a planter at each foot, mostly magenta with some white and pale pink, dense at the crown and draping, thin at the feet.
- Changed:
  - `src/city/plants.js`: new exported `climber(path, seed, leafColors, bloomColors)`: two woody stems wind up each side of a curve (`tube`), leaf sprays all along it (a little shaded, light -0.12), bloom sprays that thicken toward the crown, and loose sprays hanging from the top. Returns the usual `{ trunk, foliage, material, blooms }` for `plant()`.
  - `src/city/riverwalk.js`: the fence gap at the wharf entrance widened from t 18.2–21.2 to 17.4–22.0 (posts and rails skip it). The old plain 3.1 m grey ramp slab was removed; the entrance is now built in tdtrow.js.
  - `src/city/tdtrow.js`, wharf deck:
    - Paving canvas painted brick by brick on the shader's 0.44 × 0.22 running-bond grid, so colour and joints line up (grey mix of 8 tones like the photo; one more terracotta and one more dark tone).
    - Slab material is `surfaced(glowAtNight(...), 'paver')`: real joints near the camera, warm light-pool map at night.
    - The two landward planters moved to the gate (z 120 ± 5.2) and now carry red flowers; every planter got a pale coping ring.
  - `src/city/tdtrow.js`, the gate itself (local frame, axis z = 120):
    - A sloped paver ramp from the walk (0.34) up to the deck (0.51) between two granite kerbs.
    - Two planter-piers at z 120 ± 1.85: plinth, reveal line, coping, magenta and white flowers.
    - Two iron hoops 0.4 m apart, radius 1.85 m, crown at 3.4 m, with rungs every 0.4 m.
    - The bougainvillea vine (`climber`, magenta, cerise, white and pale pink on deep greens).
    - About 50 tiny warm bulbs along the hoops, and a lantern with a brass band hanging from the crown.
    - Verge beds each side of the ramp: soil, granite edging, shrubs, white flower drifts, low green along the kerb.
    - A 2.8 m terracotta herringbone runner, 15 m into the deck, with granite edge strips and an end band, plus a warm light pool at the gate at night.
- Made prettier than real (guesses, not seen on the real deck): the arch, vine, piers, verge beds, fairy lights, lantern and herringbone runner. The real entrance is a plain opening in the rail. Its position was kept; the real gate's form is unknown.
- Checked:
  - `npm run check` on all 11 main views in day, sunset and night (33 shots), 0 console errors. Run against a frozen `vite preview` build, because files being edited elsewhere (delivery, hud, main, player) kept reloading the shared dev server.
  - `wharfgate`, `wharfwalk` and `wharf` in day, sunset and night, before (`tmp/before-wharfgate/`) and after.
  - Five close cameras in day and night: side, deck side, three-quarter, pier, ramp joint.
  - Cost at `wharfgate` day: 5,384 → 5,428 draws, 33.49M → 33.60M tris, headless fps 12 → 11 to 12 (noise). Drone views unchanged.
- Scores (scorecard, `wharfgate` view against the photos and the arch references): placement 7, silhouette 8, proportion 7, construction 7, materials 6, colour 7, lighting 7, life 6, integration 7, beauty 8, performance 8. Overall 6 → 7.
- Still weak:
  - In close-up direct sun the vine and verge-shrub leaves still read a little lime (the shared leaf shader brightens greens).
  - The piers are plain painted render with no stone texture.
  - The herringbone runner ends in the plain deck paving.
  - No people stand at the gate in the view.
  - Real desktop fps was not measured.

## 2026-12-21: Bike phone mount rebuilt (claw cradle, stand, spring motion) and jumping the bridge median
- Owner's request: the phone UI with its bike stand looked cheap; better game UI and better motion. Owner's screenshot: on the Ba Son bridge deck the jump could not clear the concrete median ("these kinds of blocking things").
- References (photos opened large, reference only):
  - Google Images "bike phone stand" (the owner's link). Opened large:
    - Lamicall handlebar holder (fado.vn listing): rubber corner hooks over the top corners, cups under the bottom ones, a rubber-lined bar clamp.
    - Outdoor Gear Lab's "best bike phone mounts" test photo: three phones seen from the rider's seat, each on a short stem above the bar.
  - Google Images "giá đỡ điện thoại xe máy shipper grab". Opened large: the Motowolf aluminium holder (bogia.vn): black anodised CNC arms, knurled knobs, a ball joint on a mirror-stem arm. Orange and silver aluminium versions are common in the results.
- Changed:
  - New `src/city/phonemount.js`:
    - **Mount (`mountMarkup`):** inline SVG of four corner claws (gunmetal aluminium arm hugging each corner, rubber grips on the black glass border, a rubber liner, a screw; mirrored per corner by coordinates so the light stays top left). Under the phone: a ball joint in its socket, a knurled lock ring with a thin status light in the phone's phase colour (`--lamp`), a stem, a two-bolt bar clamp with rubber shims, and a short bar that fades out at both ends.
    - **Motion (`mountMotion`):** springs that overshoot a little. Bank with the lean (±4.5°), tip back pulling away and forward braking (±3.5°), slide outward in a turn (±6 px), float up in a jump, kick down on landing and on kerbs. Road buzz grows with speed (a few tenths of a pixel), a 0.5 s vibration when an order rings, and the glass sheen slides with the tilt. It holds still under the pointer and calms to 30% while the phone is open.
    - **Reduced motion:** this computer's system setting asks for it (prefers-reduced-motion: reduce, probably Windows "Show animations" off), which kept Codex's mount completely still. Now it keeps half the tilt and sway, without road buzz or vibration.
  - `src/city/delivery.js`: uses the new mount: markup, a glare layer on the screen, `mount.update(dt, raised)` every frame, `mount.buzz()` when an order rings. The old `updateMount` was removed.
  - `src/city/delivery.css`:
    - **Phone body:** satin metal frame lit from the top left, side keys, 5 px black glass border, home bar, glass sheen, status dot in the phase colour in place of the dark badge. `user-select: none` (dragging to look round used to select the phone's text, the blue highlight in the owner's screenshot).
    - **Mounted layout:** 300 px wide open or tucked (the stand stays centred), sitting 100 px up, so the bar clears the map credit, with a springy open animation. The old jaw and bracket rules were replaced; the coach and order-panel rules from that block were kept.
  - `src/city/phone-bracket.svg`: deleted (replaced by the inline mount).
  - `src/city/player.js`:
    - **Median:** the main deck's concrete median (0.86 m, `MEDIAN_TOP`) was a wall at any height. Now it only blocks below its top: a jump carries you over it, and coming down on top of it holds you up there (`perched`) until you ride off or jump again.
    - **Test hooks:** `place(x, z, ry)` and `perched`.
- Checked:
  - **Phone, headless Edge at 1280 × 800:** riding with the phone mounted in day (full motion), sunset (full) and night (reduced). Shots in `tmp/phone/` and `tmp/motion/`; motion logs in `tmp/motion/*.json`.
  - **Motion measured:** pulling away, pitch −3.5°; turning, sway to −6.7 px and roll −4.9°; jump, y −5 to +7 px; braking, pitch up to 4°; an order ringing, a short shake. In reduced mode the shake and buzz are gone and tilt is halved.
  - **Median test on the deck:** riding into it stops 1.3 m from its centre; jumping at riding speed lands on the far side; a jump from a crawl lands short beside it.
  - **Full `npm run check`:** all 11 views in day, sunset and night (33 shots), 0 console errors, and 0 console errors in every scripted run.
- Made up, not from the photos: the status light on the lock ring, and the bar fading out at its ends.
- Still weak:
  - **The bar is only suggested:** the third-person camera means a full handlebar would cross the screen.
  - **Perching is rare and untested in play:** only a slow, well-timed jump lands on the median top.
  - **Other fences:** jumpable where the jump clears them. Where a railing guards the river or a bridge edge it still stops you, on purpose.
  - **Not checked:** hover and click on the moving phone in a real window, and real desktop fps.

## 2026-12-21: Headlight beam, jumps on the bridge ramps, the dog barks on a jump
- Owner's report: the bike's light on the road looked bad (a pale box in front of the bike in their screenshot); at the start of the bridge Space did not jump; replace the "woo-hoo" jump voice with something nicer, "just dog bark or something".
- References: Google Images "scooter headlight beam on road at night", opened large:
  - EagleLights' "Motorcycle headlight beam bounce" photo: a warm pool on asphalt, brightest a few metres out, soft sides, dim right under the bars.
  - Brightstar's E-Mark e-scooter passing/driving beam comparison: a wide fan with a soft far edge.
  - A Reddit photo of a scooter's light on a dark road: narrow at the wheel, widening ahead.
- Changed:
  - `src/city/player.js`:
    - **Headlight:** the beam texture is computed per pixel. The old one was a radial gradient that never reached zero at the edges, so it read as a rectangle. Now it's a fan opening from the front wheel, dim under the lamp, brightest 7 to 12 m out, with a soft cut-off about 17 m ahead, 4 m longer on the kerb (right) side. Warm halogen white; the patch is 11 × 25 m.
    - **Headlight brightness:** 0.3 at night; at sunset (night 0.3) only a trace, so the beam no longer shows as a pale shape in daylight-ish light. It tilts with the road's slope and thins out the higher the bike jumps. (At full strength it bloomed into a halo behind the rider, because the chase camera looks straight down the beam.)
    - **Jumps on slopes:** in the air, ground rising under the bike counted as a landing even on the way up. On the climb up either bridge ramp the slope "landed" every jump in the frame it took off, so Space did nothing from the deck end to the flat top (about 220 m each side). Now rising ground only lifts you with it; only coming down lands you. The same fix applies to slopes on foot.
    - **Bark on a jump:** a riding jump calls `bark()` in place of the rider's `cheer()`, and the dog bobs up and shakes its head for 0.3 s. The per-rider `VOICE` pitches were removed.
  - `src/city/sound.js`:
    - The "woo-hoo" voice (`WOO`, `woohooSamples`, `cheer`) is replaced by `barkSamples`/`bark()`, a big dog's bark made in code with the same formant method: rough voice pulses around 250 to 480 Hz (jitter, shimmer, every other pulse weaker), a breath burst at the start, wide low resonances, the voices' room echo.
    - Six takes, four single "woof"s and two "woof-woof"s, made on the first jump, with slight random speed.
- Checked:
  - **Jumps, headless Edge on a frozen build:** a jump tried every 0.45 s while riding up both ends of the bridge, in both lanes. Before the fix: no jump at all on either climb, from about 7 m to 220 m in. After: jumps of 1.5 to 2.5 m all the way up. The only misses are just after the test bike, ridden blind, crashed into traffic (a crash blocks jumping for a moment, on purpose). Standing jumps at the top were already fine.
  - **Headlight:** shots on the bridge deck at night (full view and a 2× close-up) and at sunset, chase camera.
  - **Bark:** takes generated in Node (0.23 s and 0.5 s, no bad samples, same loudness as the old voice); two saved as `tmp/bark/*.wav`. Not heard in game here (headless, muted).
  - **Full `npm run check`:** started, then stopped part-way (the owner asked to ship). The build passes; the scripted tests above showed no console errors.
- Still weak:
  - **The bark is synthesised:** close to a big dog, but not a recording; a recorded CC0 bark would sound more real (needs the owner's OK to download).
  - **The beam is a light decal on the ground:** it doesn't light cars, kerbs or people it passes (a real spot light would, at a frame-rate cost).
  - **Not checked:** the beam on a city street outside the bridge.
- Deployed (2026-12-21): commit 9564beb pushed to GitHub main, then `npx vite build` and `npx wrangler pages deploy dist --project-name saigon-riverside` (wrangler 4.176.0 from the npx cache, signed in by the owner): https://953a6379.saigon-riverside.pages.dev, main address https://saigon-riverside.pages.dev. Checked: the main address serves the new script file, which contains the bark and not the old "woo-hoo". Not opened in a browser.

## 2026-12-21 (later): The bike's jump sound
- Owner asked for "the best suitable sound" for the bike jump.
- Reference (guess, no download): how jumps sound on scooters and dirt bikes in riding clips and games: the engine flares as the back wheel spins free in the air, wind while in the air, a dull tyre thud and a fork clunk on landing, the engine bogging for a moment as the tyre bites.
- Changed:
  - `src/city/sound.js`: `engineSound(on, throttle, speed, air)` flares about 38 % higher (brighter, a little louder) while airborne. New `jumpSound(airTime, speed)` (the forks unloading, a tyre scuff, two overlapping wind sweeps as long as the jump) and `landSound(strength)` (120 Hz thud, rubber slap, fork clunk, metal clack, a rattle on hard landings, the engine dipping to 45 % for a moment).
  - `src/city/player.js`: a riding jump plays `jumpSound`; landing on the bike plays `landSound` (on foot it is still the old knock). The dog barks on about every other jump, never two running (every jump got tiring).
- Checked:
  - Offline render of two jumps in headless Chromium (OfflineAudioContext): peak 0.20, no bad samples; the spectrogram shows the flare, the wind, the thud and the dip at the right times.
  - In game (bridge, night), the player stepped by hand: five jumps, the engine rises from about 69 to 100 Hz in the air and settles after landing; no console errors.
  - `npm run check` for bridge, street and drone in day, sunset and night (see the commit).
- Still weak: all synthesised; not heard on real speakers here (the cloud machine has none).

## 2026-12-21: The bike no longer spins or sticks at fences
- Owner's report: hitting a fence on the bike, it spins and gets stuck.
- Causes found (frame traces in headless Chromium, the player stepped by hand):
  - After a head-on hit the nose turned 20 degrees left or right by the clock (`Math.sin(t * 7)`), and the "glide along it" test found a gap on alternating sides, so the bike rocked left-right-left at the fence and stayed there.
  - The turn ran even when the crash was skipped (a rebound already under way), so backing into something during the rebound turned the bike on every blocked frame: a spin in place.
  - Scraping along a wall lost 3 % speed on every small physics step, which held the bike to a 7 km/h crawl with its nose in the fence.
- Changed (`src/city/player.js`, ride): `crash()` reports whether it happened, and only then does the nose turn; blocked during a rebound just stops the bike. The turn side is chosen at the first hit (the move's gap, or a 1.5 m look to each side with `opens()`) and kept for 2 s; it turns to the first heading open for 1.5 m, in 25-degree steps up to 100 degrees (all the way round after a fall), eased in over about half a second (`swing`), not snapped. Scraping along a wall turns the nose to follow it and costs speed per second by the scrape angle.
- Checked: 44 rides from a grid of starts across the map, W held, no steering, 12 s each. Pinned within 3 m for over 4 s: 9 before, 1 after (4.2 s or less in most runs, which includes the 1.6 s fall after a hard crash); worst 9.6 s before. Heading change per frame now at most 0.21 rad (was a 0.35 rad flip back and forth). Jumps, jump sounds, no console errors.
- Still weak: the test rides blind; traffic changes each run, so the numbers move a little. Not tried by hand in a real window.

## 2026-12-21: Bridge lamp light on the deck, no more hard cut
- Owner's report: the bridge lamp posts' light on the ground "looks cut".
- Found (screenshots at road level on the ramp, rays from the camera, the pools switched off and on):
  - Each lamp's pool was a flat disc at the lamp's height. On the ramps (about 7 % grade) its uphill half sank under the asphalt and ended in a straight line.
  - Each pool was 13 m in radius, fading only in its last 6 m, with lamps 32 m apart: a dark gap between lamps, and from a rider's low eye the short fade read as a hard edge.
- Changed:
  - `src/city/glow.js` `lightPools`: optional per-spot `bend: [slope, curvature]` bends a pool along its own axis to lie on a sloping, curving road (a finer plane only when bent); optional `fade` (where the edge fade starts, default 0.55 as before), so other lamps are unchanged.
  - `src/city/bridge.js`: each lamp's slope and curvature measured from the deck 13 m either side; pools 22 m in radius, fading from 12 % of it, power 0.42 (was 0.3): one continuous warm glow, brighter under each lamp.
- Checked: pool height against the deck by ray, 8 lamps at -20 to +20 m along: 0.19 to 0.21 m above everywhere (as designed). Night shots before and after at road level on the ramp, on the flat top, and from above (`tmp/lamp/`). `npm run check` bridge, street, bird at sunset and night (see the commit).
- Still weak: the light is a decal: where it meets the median wall it only lights the wall's lower edge.

## 2026-12-21: No repair patches on the bridge deck
- Owner's report (their screenshot of the bridge at night): a straight line where the lamp light seems to stop, across the lanes.
- Found: not the lamp light. Rays from the camera hit one asphalt mesh with the light pools 0.2 m above it all along, and the strip shows with the pools switched off. It is a pale "older" repair patch from `roadSurface` (square-edged, 1.32 times lighter), spanning the lanes; at night it read as light cut off.
- Changed: `src/city/roadwear.js` `roadSurface` takes `patches` (default true, so streets keep theirs); `src/city/bridge.js` asphalt and ramp surface pass `patches: false` (the Ba Son bridge opened in 2022: a new deck).
- Checked: the owner's view at night, before and after (`tmp/lamp/bridge-band-before-after.png`), and the east ramp. Build passes.
- Still there, on purpose: a thin joint line across the deck where the asphalt meets an expansion joint (a real bridge has these).

## 2026-12-21: District 1 lamp light check; softer repair patches everywhere
- Owner asked to check District 1 for the same "light cut off" problem as on the bridge.
- Scan (headless, night): every light pool on the District 1 side (x -560 to -120, z -300 to 1060), 578 of them; the ground measured by ray at 8 points in each pool's bright part (big ground meshes only). 65 had something higher than the pool nearby: pools on the river by the quay wall (the wall is higher, correctly), pools passing under the bridge's District 1 ramp (hidden under it), and pools by raised planters and steps. No pool on a slope like the bridge ramps had been (the District 1 streets are flat).
- Changed: `src/city/roadwear.js`: the older grey repair patches on every street are 1.14 times the road's tone (was 1.32) with the edge eased over 0.3 m (was hard): at night the pale, square-edged ones read as lamp light cut off in a straight line, as on the bridge. The fresh black patches and the dark seal outline are unchanged.
- Checked: night shots at the District 1 promenade (d1walk), lawns by the river wall (d1bank), Pier 3 (d1north), the street beside the ramp wall and the riverside road (`tmp/lamp/district1-night-5-places.png`): no cut lines. `npm run check` d1walk, street, bridge in day and night (see the commit).
- Still weak: the scan cannot tell a visible cut from a hidden one, so only the five places above were looked at by eye.

## 2026-12-21 (later): Street lamp pools run into each other; milder black patches
- Owner's screenshots (District 1 streets at night): "many light cutoff".
- Found: the street lamps' pools (`roadlight.js`) had the bridge's old fault: the fade in the last 45 % of the pool, squeezed into a line across the lanes from a rider's eye, and pools only just meeting at 34 m apart.
- Changed: `src/city/roadlight.js`: road pools 1.9 x 0.95 of their radius (was 1.45 x 0.8), fade from 15 % (`fade: 0.15`), power 0.38 (was 0.34); foot pools `fade: 0.2`. `src/city/roadwear.js`: fresh black repair patches 0.76 of the road's tone (was 0.6), which read as hard shadows.
- Checked: the street beside the bridge ramp wall and the riverside road at night, before and after (`tmp/lamp/district1-streets-before-after.png`). Build passes; no console errors in the shots.
- Not run: the full `npm run check` after this last change.

## 2026-12-21: reflective glass on The Opera Residence and the Metropole towers
- Reference: web search (BM Windows facade pages, VIR, Vietcetera, The Investor). The Opera Residence has blue unitized glass, about 20% reflective, with staggered panes that make the walls ripple. The Hallmark has blue glass cladding. The METT has aluminium fins. I couldn't look at photos in this cloud session (no browser pane), so the tint and how mirror-like the glass looks are guesses.
- Cause: the glass was a tinted metal (metalness 0.55 over a dark blue map), so its reflection came out dark blue and almost the same as the tint. With the scene's env intensity (0.38 by day), the sky barely showed.
- Changes:
  - `materials.js` new `coatedGlass()`: MeshPhysicalMaterial, metalness 0, ior 2.333 with specularColor about 2.6 to 3.1, so F0 is about 0.45 with a slight blue (reflective low-e glass), plus Fresnel.
  - `residence.js` `glazing()` uses it; pane roughness 0.02 to 0.09.
  - `metropole.js` `curtainWall()` uses it, with weaker reflection on the podium glass; pane roughness 0.02 to 0.08, and a new per-pane tilt normal map from a hash (no extra random() calls).
  - `look.js`: a skyline ring in the env scene, so reflections show a blue-grey city line at the horizon, with lit windows after dark.
- Checked: screenshots of the Opera from below, the Hallmark from the street and the wide Metropole view, in day, sunset and night (tmp/glass/). Test boxes confirmed that plain F0 0.16 glass reads as a dark hole. npm run check on opera, drone and bridge × 3 lights.
- Still weak: reflections show only the sky and the skyline ring, not the real buildings next door (that needs a per-building probe, costly). The mullions catch the coating too, so they read a bit light by day. Shop glass in the Opera podium uses the same coating.
- Follow-up, same day (user asked to check the D2 side in mirror style, day and night):
  - Found a three.js rule: for materials without their own envMap, it sets envMapIntensity to scene.environmentIntensity and ignores the material's value (WebGLRenderer, near line 2749). So every envMapIntensity in this project that relies on scene.environment has no effect.
  - The mirror glass now carries its own map: `paint.js` MIRRORS registry, `coatedGlass({ mirror })` registers, and `look.js` builds a second PMREM (sky + skyline ring + ground hemisphere) on every mood change and sets envMapIntensity = mirror × mood.env.
  - The ground hemisphere (dark land fading to haze at the horizon) means a tower seen from above mirrors land, not pale sky.
  - The skyline ring is taller, drawn after the sky (renderOrder 1, writes depth). Before, it rendered as a thin black line, which made the black patches on the Opera's lower floors.
  - Checked: chrome test balls (tmp/glass/mirror-reflection-test-balls.png); 4 D2 views (river skyline, drone over the Metropole, Hallmark from the street, Opera close) in day, sunset and night (tmp/glass/d2-mirror-day-sunset-night.png), no errors; all 19 mirror materials have the map.
  - Still weak: the Hallmark's light-grey fins cover most of the glass from high angles. The shared scene env is unchanged, so other buildings' glass still can't be tuned with envMapIntensity.


## 2026-12-21 (later): D2 glass QA (1-area-qa), mirror glass on the rest of the D2 glass buildings
- Checklist: docs/CHECKLIST_D2_GLASS.md (scope, per-building glass score, later list).
- Changes:
  - `galleria.js`: towerWall uses coatedGlass with a specularColorMap, so only the panes are mirrored and slabs stay concrete. This wall is also The Crest's. The baseWall upper floors are coated; the shop fronts stay clear.
  - `exhibition.js`: the dark cleft and lobby glass uses coatedGlass.
  - Cafés (Highlands, KATINAT, LĀR) and the garden glass roof are left clear, because the real ones are see-through.
- Checked: galleria (wide and eye height), expo and the Crest area in day, sunset and night (tmp/glass/d2-galleria-expo-crest-day-sunset-night.png). 41 of 41 mirror materials have their map. npm run check on opera, galleria, expo and drone × 3 lights passed with no console errors.
- Still weak: no close shot of The Crest; the Exhibition Center's silver wings are very bright at night (their own metal); far towers and District 1 towers are not mirror style yet.

## 2026-12-22: mirror glass on the District 1 towers, and the D2 leftovers
- Changes:
  - `marina.js` `glassMaterial()` (the shared curtain wall: Marina IFC towers, Nexus, Le Meridien, Waterfront, Vietcombank, Hilton, Lotte's dark glass, The Landmark, the far skyline's glass towers) is now built on `coatedGlass`.
  - Its shader sets `frameMask` from the mullion and spandrel pattern, then raises roughness (0.55) and cuts the specular (×0.12) on the frames, so only the panes mirror. The painted fake-sky mix is cut from 0.22 + 0.5·fresnel to 0.06 + 0.12·fresnel, because the real reflection now comes from the mirror map. Cache key renamed to `curtain-wall-mirror`.
- Checked:
  - Marina towers from the river, Nexus from the street, Vietcombank from below, The Crest up close, Exhibition Center; day, sunset and night (tmp/glass/d1-mirror-day-sunset-night.png). 61 of 61 mirror materials have their map, no errors.
  - npm run check on drone, rampview, melinhfront and pierfront × 3 lights.
- Still weak:
  - The Marina LED facade shows a faint star at sunset (its LED wall, not the glass).
  - Vietcombank reads pale silver from below.
  - The Exhibition Center's silver wings are bright under the night fill light. That's their own metal and was left alone.

## 2026-12-22 (later): Saigon Marina IFC mirror glass (1-hifi-polish + 1-area-qa)
- Reference: web search only (VnExpress, BM Windows, Skyscraper Center, the Saigon Marina IFC leasing page): 55 floors, about 240 m, double-layer low-E glass, a square facade with sky-garden levels, louvres on floors 54 and 55. The photo pages are blocked by this session's network, so the glass tint is a guess.
- Fix in `marina.js` `glassMaterial()`: the mask now also mattes every face that isn't blue vertical glass (step(b - r, 0.07)) and every flat top. The Marina's merged mesh holds cream slabs, planters, fins and crowns along with the glass, and these had picked up the mirror coating.
- Checked: four Marina views (from across the river, eye height on the plaza, drone, podium close) in day, sunset and night (tmp/glass/marina-mirror-day-sunset-night.png); npm run check on bridge, rampview and wharf × 3 lights passed, no console errors. Checklist: docs/CHECKLIST_D1_MARINA.md.
- Still weak: no real photos compared; the LED skin shows faintly at sunset by design; no neighbouring towers in the reflections.

## 2026-12-22 (later): D1 glass QA, Hilton and the Mê Linh buildings get mirror glass
- Reference: web search text (Wikipedia/e-architect for Vietcombank Tower; BM Windows for Hilton's triple low-E and Nexus's Viracon unitized façade). Photo pages are blocked here.
- Changes:
  - `circletowers.js` (Hilton), `melinhhotels.js` (The Myst, Grand Saigon) and `melinhsquare.js` (Melinh Point, Renaissance): `lightWindows(std({ metalness 0.6x }))` becomes `lightWindows(coatedGlass({ vertexColors, roughness 0.05, color 0xd2d8de, mirror 1.6 }))`.
  - `marina.js` glassMaterial: the "is glass" mask is now a ratio (b > 1.4 r) so dark navy glass passes.
- Checked: Mê Linh square from the statue, Hilton close, Melinh crossing, the square from above, Vietcombank front; day, sunset and night (tmp/glass/d1-melinh-mirror-day-sunset-night.png). 66 of 66 mirror materials have their map, no errors. Checklist: docs/CHECKLIST_D1_GLASS.md.
- Still weak: no real photos; The Myst and Grand Saigon not looked at closely; The Landmark is a plain block; facades.js shopfront glass is still the old material.

## 2026-12-22 (later): D2 polish leftovers, then D1 hotels and street windows
- D2:
  - `metropole.js` Hallmark fins 0xa9bac4 → 0x7d8f9b, so they no longer wash the tower pale from above.
  - `exhibition.js`: the silver skin goes into MIRRORS (strength 1.5, metalness 0.82) so it mirrors the sky; the night uplight wash is 1.0 → 0.6.
  - The cafés were re-shot in day, sunset and night and stay clear glass.
- D1:
  - `facades.js` street window glass goes into MIRRORS (strength 2.0, roughness 0.06, metalness 0.45).
  - Close-ups of The Myst and Grand Saigon in day, sunset and night.
- Checked: tmp/glass/d2-polish-expo-hallmark-cafes.png, expo-night-before-after.png, d1-hotels-streets-day-sunset-night.png; npm run check on expo, galleria, melinhfront and redroad × 3 lights.
- Still weak: The Myst's arch glass shows the night window grid as big squares; The Landmark is a plain block; no real photos compared.

## 2026-12-22 (later): Marina step 1 of D1, QA and glass tidy (1-area-qa + 1-hifi-polish)
- Reference: the photo notes already in marina.js (TwoG aerial and night photo: near-black glass, pale fins) and the earlier web search. Real photos could not be opened (photo sites blocked; the user declined allowing them).
- Looked at six Marina places in day, sunset and night; a number scan of the site found nothing sunk or floating that's wrong.
- Changed `marina.js`: apartment slab glass 0x4a6e98 → 0x2f4560; `glassMaterial()` adds `darkGlass` (0.3 to 1.0 by base.b) to the specular, so near-black glass is a softer mirror than bright office glass.
- Checked: tmp/glass/marina-qa-6-views-day-sunset-night.png, marina-apartment-glass-before-after.png; npm run check on bridge, rampview, wharf and drone × 3 lights.
- Still weak: no real photo compared; the glass doesn't reflect the neighbouring towers.

## 2026-12-22 (later): delivery phone without a brand name
- The user asked for a minimal header. `delivery.js`: the "Hẻm Express" name is removed, so the status line ("Food delivery", "New order", "Pick up"…) with its lamp dot is the header title. `delivery.css`: `.line` 12 px → 15 px, no top margin.
- Checked: the phone header screenshot (tmp/glass/phone-header-minimal.png), no page errors. Not checked: the mounted phone during a live order.

## 2026-12-22 (later): smaller delivery phone
- User: make the phone a little smaller, and better. `delivery.css`: `#phone` gets `scale:.86` (origin bottom right; mounted, it scales round the bar clamp, so the stand stays under it). The smallest labels (10 to 11 px) are now 12 px, so they stay readable after scaling.
- Checked: on the bike stand, tucked and open, before and after (tmp/glass/phone-smaller-before-after.png); the stand stays centred under the phone; no page errors. Not checked: a live order on a real screen, and the hover and click targets by hand.

## 2026-12-22 (later): clearer Cancel order button
- User: the cancel button is hard to see. It was a "ghost small" button: no background, grey 12 px text. `delivery.js`: it's now `button.cancel` with an × icon and a ⌫ key hint. `delivery.css`: a soft red tint with a red outline and light red 13 px text; the key hint shows only while the phone is open (Backspace cancels only then).
- Checked: a live pickup order, phone tucked and open (tmp/glass/phone-cancel-button.png); no page errors.

## 2026-12-22 (later): go offline in one click
- User: going offline meant opening the phone every time. `delivery.js`: a normal full-width "Go offline" button (power icon, Shift O hint) sits under the earnings bar, tucked or open; Shift+O does the same from the keyboard. The old Go offline button in the waiting screen is gone. `delivery.css`: a light glass button that turns red on hover, shown on a shift but hidden on the offer card. (A first try with a small round power key was too hard to see, the user said.)
- Checked: a live pickup order; the power key shows tucked and open, a click goes offline and hides it, and Shift+O goes offline; no page errors (tmp/glass/phone-offline-button.png).

## 2026-12-22 (later): District 1 scene tidy, second pass (1-scene-tidy)
- Scope: the whole D1 side, x -560..-40, z -330..1060 (Marina, Mê Linh, Bạch Đằng, Tôn Đức Thắng, the south blocks), after today's glass, phone and wharf gate work.
- Scans (fast 1 m triangle grid, as noted in the skill): floating and sunk instanced props, tree-sized instances closer than 2.4 m, tree-sized instances inside a mapped road.
- Hits looked at from above or at eye height (tmp/glass/d1-tidy-scan-hits.png), all fine:
  - the "floating" grass and trees at 5 to 15 m are on the small river island and on raised decks;
  - the "sunk" flowers at Mê Linh square stand in raised beds;
  - the trees "on roads" are the planted median at z about 1023, kerb trees within the map's guessed road width, and trees by Le Méridien and The Waterfront on the pavement;
  - the "close tree" pairs at x -500..-541 are building bays, not trees.
- Result: no new untidy error, so no code changed. The earlier open item stays: six spots where a building stands on a mapped road or path (buildings left out on the owner's word).
- Not checked: moving traffic, people walking into props, desktop fps.

## 2026-12-22 (later): D1 arched shop glass (Melinh Point, Grand Saigon, Renaissance)
- Seen in the D1 glass shots: the big arched windows at street level drew the night room grid (`lightWindows`, cells 2.5 to 3 m) as lit squares floating inside the arch, already from sunset.
- `melinhsquare.js` (`melinhPoint`, `renaissance`, `frontage`) and `melinhhotels.js` (`grandSaigon`): arch glass goes to its own `arched` list and mesh: mirror `coatedGlass` with an even warm `glowAtNight` (0xffc878, 0.3), no room grid. The lit shop panels behind the arches are a dark warm interior colour (0x8c7a62, was 0xffd39a) so by day they read as interiors, not beige boards; their night glow is unchanged (emissive).
- Checked: the three buildings at eye height in day, sunset and night, before and after (tmp/glass/d1-arches-before-after-day-sunset-night.png, d1-arch-interiors-day-before-after.png); npm run check on melinhfront and melinhcrossing × 3 lights.

## 2026-12-22 (later): City tour gets a District 1 group
- User: the tour list only had District 2 places; find nice District 1 view spots in the main area and add them.
- Looked at 12 District 1 camera spots by day and picked seven: Saigon Marina (new view `marina`, from over the river), the flower arch gate (`wharfgate`), Mê Linh Square (`melinhfront`), Bạch Đằng Park (`parkfront`), the ferry promenade (`d1walk`), District 1 from the river (new view `d1skyline`, over the Bạch Đằng landing) and Pier 3 (`d1north`).
- `index.html`: the tour list now has three headed groups, Overview, District 1 · Bến Nghé and Thủ Thiêm · District 2; the D1 stops carry a "D1" badge (no hotkeys: the free letters are game keys). `main.js`: the two new VIEWS go at the end so the number keys don't move; STORIES titles for the new stops, and warmer words for Mê Linh Square and Bạch Đằng Park. `hud.css`: group headings across both columns.
- Checked: the menu open (groups and badges), clicking a D1 stop flies there and the bar reads "D1 skyline 13 / 39"; Marina at sunset; no page errors (tmp/glass/tour-menu-d1.png); npm run check on marina, d1skyline and wharfgate × 3 lights.

## 2026-12-22 (later): The Landmark's plain sides
- The Landmark (2-4 Tôn Đức Thắng, `tdtrow.js` `southRow()`) had a detailed front, but its two ends and back were the bare blue-grey core box, the "plain block" in the D1 glass checklist. Added round the core: a slab edge on every floor, a glass band between (the row's lit-window material), and piers at the corners and about every 8 m, the same frame as the front.
- Checked: both street corners and from above, by day before and after and by night (tmp/glass/landmark-sides-before-after.png); npm run check on rampview and redroad × 3 lights.
- Still weak: the roof is still a plain parapet; at night every window of the row is lit evenly (the row's style).

## Phone holder polish
- Used the user's bike screenshot for placement and RAM Quick-Grip RAM-B-149Z-PD3U for rubber ball and socket construction. Kept the existing four claws and adapted the base as a compact split clamp.
- src/city/phonemount.js adds a socket lip, tapered collar, recessed hex bolts and a shaped lower jaw. Reduced grain strength from .5 to .22 after inspecting the speckled surface at 2x. src/city/delivery.css adjusts the hardware for sunset and night.
- Checked the isolated holder at 2x and bike view at 774 × 805 in Light mode at day, sunset and night. Build passed. Placement and integration 9/10 (258px phone, controls clear), silhouette, proportion and construction 8 (socket visibly seats the ball), materials, colour and lighting 8 (distinct steel highlights and matte rubber), beauty 8 (uncluttered outline). The bar still fades at both ends. No FPS comparison or moving ride test.

### Holder follow-up
- Compared the finish with the RAM Quick-Grip product photo. In phonemount.js and delivery.css, replaced the fading bar with a continuous 23px curved tube, widened the rubber pads to 13 × 20 and softened reflections after spotting bands at 2x.
- Day and sunset at 1280 × 720, night at 774 × 805, build passed. Integration 9/10 (bar reaches the bottom), materials 8/10 (matte pads, satin tube). Still a screen overlay with fixed reflections.

### Three.js holder
- Google Images GUB P10 and RAM Quick-Grip references. Replaced SVG artwork with mount3d.js, a phone-local WebGL scene with four padded jaws, a ball joint, fluted knob, clamp and bent tube. delivery.js, delivery.css and phonemount.js retain the interactive screen and spring motion.
- The city sun and hemisphere lights drive standard materials. A procedural reflection map turns with bike heading. Reflections do not include individual buildings. Separate WebGL context, no FPS benchmark.
- Build and diff checks passed. Checked 774×805 day/sunset/night, riding turn and Start delivery through offer state. Isolated resize from 258 to 458px kept the grips aligned. Construction 9 (separate jaws, fasteners and collar), materials and lighting 8 (warm edge at sunset, steel readable at night), integration 9 (buttons clear).

### 3D handset and delivery HUD
- handset.js and mount3d.js use a bevelled extrusion, gasket, side keys, lens and glass shader with a depth-only opening for native HTML controls. Reflections approximate the sky and skyline using heading, lean, pitch and city light colours. No live scene capture.
- phonemount.js keeps the phone on foot. delivery.css and delivery.js give the guide extra clearance and move obscured waypoints and their distance labels inward.
- Verified 774×805 Light day, sunset and night, riding turn, Start delivery, Accept, header toggle and dismount. Confirmed the previously clipped pickup label now fits beside the phone. Build passed. Integration 9/10 (live click targets), materials 8/10 (subtle rim and glass), lighting 8/10 (sky changes, no exact building reflections). FPS and physical touch devices untested.

### Game UI closeout
- Checked the revised shopping bag and house icons, start, accept, expand and cancel. Cancel returned to the waiting state.
- delivery.css fixes the collapsed phone-width route banner, map and phone overlap, landscape order placement and loading text over the dock. Small screens suppress redundant hints and short landscape panels scroll to Cancel.
- Tested saved live DOM states (idle, offer, pickup and expanded route) at 1280×720, 774×805, 390×844, 320×640 and 844×390. No remaining detected control overlaps in those 20 checks. WebGL was tested separately in the live game. Production build and diff checks passed. No physical touchscreen test or FPS benchmark.

### District 1 • Saigon Marina IFC
- References and limits in docs/CHECKLIST_D1_MARINA.md. In src/city/main.js the Marina tour moves back over the river so the crown and water fit. In src/city/marina.js the tower keeps its footprint and 238 m roof datum. Nine decks span 34 m, all nine with narrow warm edge lights. Recessed decks and planting use the same offsets. Added an 8.2 m louver screen, dark reveal, vertical lighting, bronze door frames, glass, canopy and a paved link to the fountain. The animated red Vietnam display stays fully lit throughout the night.
- Checked 15 frames in Light mode at 960×680, plus the National Day transition. No browser errors reported. Production build and git diff --check passed. Screenshots in tmp/marina. No FPS baseline or Full mode comparison.
- Visual scores out of 10: placement 8 (unchanged site), silhouette 9 (whole crown visible), proportion 8 (shorter cap), construction 8 (fins and stepped slabs), materials 7 (doors still dark), colour 8 and lighting 8 (cool shaft and warm edges), life 8 (fountain and fireworks), integration 8 (approach connects), beauty 8 (bridge and river frame the tower). Performance unscored.
- Extended the Vietnam display to the roofline and kept it lit throughout the night. Added recessed reflective glazing and denser planting to the sky gardens using the supplied reference.
- Grounded the bridge-side glass skirt and separated the lawn from the gravel garden. Captured the sky gardens, plaza, Ba Son approach, tour, river, crown and ground views in daylight and at night. Production build and diff checks passed.

### District 1 • Marina tower base, stage sound towers, fountain and lawn (2026-12-23)
- Why: Min saw an untidy ground, a sound box beside the stage hanging in the air, and low-quality water and lawn in front of the Marina, and asked for water that reflects like the river.
- References (looked at, not used as textures): saigonoffice.com.vn aerial, mia.vn river-front podium photo, baodautu.vn street view, maisonoffice.vn and NAI interior photos. Names shown: Marina Central, Saigon Marina IFC.
- `src/city/marina.js`, stage: the line arrays hang from lattice towers with ballast, stays and chains, the box stacks stand on the paving, and the LED columns are clear of the stage.
- `src/city/marina.js`, ground: mown striped lawn with grass tufts, paths that meet, the pavilion, beds and trees moved off the stage forecourt.
- `src/city/marina.js`, fountain: the outer pool is a real mirror with the river's waves. Soft moving splashes replace flat white rings.
- `src/city/marina.js`, tower: near-black glass, five deep cream planted terraces, a double-height lit lobby with gold arches, a roof plant room in place of the helipad, MARINA CENTRAL letters, and a glass entrance whose frame follows the slope.
- `src/city/riverWaves.js`: `reflectingPond` takes a mirror strength (the park ponds keep 1). `src/city/water.js`: the river averages its reflection where waves squeeze it, so tower fins no longer break into scribbled lines. `src/city/treefix.js`: six city trees inside the podium switched off.
- Guesses: fountain position and jets, lobby layout, terrace and plant room sizes.
- Still weak: the fountain mirror costs a second render within 48 m, faint speckle remains round the lobby arches, and the entrance paving looks blue in shade.
- Checked: Marina stage, plaza, fountain and tour views in day, sunset and night; lobby, sound boxes and tower base in day and night. `npm run check` passed: build, 11 views in three lights, no console errors. Headless speed 8 to 22 fps (bird lowest). Marina views by day, before and after: stage 18.9 to 14.5, plaza 15.1 to 16.4, tour 15.2 to 13.2 fps; the Mac was busy, so these are rough. Not checked in a real window.

### Delivery stops never inside a building (2026-12-23)
- Min: do not mark a delivery point in a house or building you cannot enter.
- Cause: with no street within 45 m, `delivery.js` put the ring on the place itself, and mapped service roads run under some blocks. 7 of 19 stops were bad: the Riverstage kiosk, Opera Residence, Galleria and exhibition centre (inside or under the building), the pickleball courts (inside the fence), the lotus dome and the meadow (in the pond).
- `src/city/delivery.js`: those 7 have a tested `stop` outside. A place with neither a street nor a `stop` now gives no order.
- Checked in the running game: all 19 rings have open sky and no wall within 3 m. The bike rode to all 7 moved stops (the last 100 m for the kiosk, lotus garden and meadow). One full delivery was played with the rider moved into each ring. The other 12 rings are on streets and were not ridden to.
- Weak: the Opera Residence and Galleria rings are 55 to 61 m from the middle of the building, on the street side.

## 2026-12-22: Marina tower with fewer lines, real mirror glass on both banks, moving river, mown lawn
Asked: too many lines on the Marina building; every District 2 building and the Marina should have mirror glass; better water and lawn; the water should move.
- **References** (Bing Images, looked at in the browser pane): Saigon Marina IFC, The Hallmark and The METT, The Galleria. The real Marina and Hallmark glass is dark blue-grey, with many fine fins. Fewer fins on ours is the owner's choice, not the real count. The Galleria's real base has thin copper frames.
- **Marina towers** (`marina.js`): `glassMaterial(calm, quiet)`; `quiet` is only for the Marina: 3 m panes, no drawn mullions, a hairline at each floor, full mirror strength. Lead tower fins 21 to 7 a side, crown louvres 40 to 12, apartment fins about half as many and slimmer, ledges every 12 floors.
- **Mirror glass** (`look.js` `mirrorCity`, called at the end of the warm-up in `main.js`): every `MIRRORS` material now reflects a real picture of the city, taken from one spot on each bank (the District 2 park, the river by the Marina), once per change of light, not per frame. The river is a plain blue sheet in it. Moving things are frozen in it.
- **District 2 panes** (`residence.js`, `galleria.js`, `metropole.js`): blinds and curtains only a hint, more even tones, less pane tilt, darker backing, mirror 2.1 to 2.4. Cafés and shop fronts stay clear.
- **River** (`riverWaves.js`, `water.js`): the ripple drift is about 2.4 times faster, wind wavelets travel across it, and the caustics move faster.
- **Lawn** (`plants.js` `lawnPatch`, `carpet.js`, `marina.js` `marinaLawn`): short fine blades round the camera, kept off paths, beds and steps. A map footway that crossed the lawn is gone (`far.js`). Granite panels and a hedge on the terrace wall, toned granite blocks on the quay wall.
- **Checked**: `npm run check`, 11 views in day, sunset and night, no console errors. Own captures of the Marina quay, lawn, tower and District 2 in all three lights. Old and new code run in turn, twice, by day: about the same fps (face 24/25, quay 21/26, quay low 20/20, District 2 river view 12/11, Galleria 17/19, tour 17/15). The Mac was busy, so single readings swing by several fps. Not measured in a normal browser window.
- **Still weak**: the reflections are taken from one spot, so they are not exact for each building; from the drone, District 2 glass mirrors the ground and looks darker; The METT is the dullest.

## 2026-12-22: broken background buildings removed
Asked (with a tour screenshot of the Marina): remove the broken building behind the tower, and any others like it.
- **Scan**: all 397 generic map blocks were tested by geometry against the hand-built places, each other and the roads. 369 are left.
- **Removed, 5 that ran into something** (`CLASH` in `far.js`, middle of block x, z): three in the Marina apartment towers (-236,-314), (-138,-426), (-108,-485); one with its corner on a street and inside its neighbours (-436,-194); one behind the Tôn Đức Thắng front (-383,686).
- **Removed, 23 doubled blocks** (`doubled` in `far.js`): the map lists some buildings whole and again in parts, and the two copies flickered. Real towers on a podium stay, set in from the podium's walls.
- `facades.js` skips a block marked `gone`. Some other generic blocks changed window style, because the random order moved.
- **Checked**: rescan; own pictures of the Marina from behind (day, sunset, night), the District 1 riverfront and west blocks (day); `npm run check` in day, sunset and night.
- **Left on purpose**: (-355,659) overlaps the hotel beside it by a little, hidden inside the wall. A few blocks still stand over small service roads, and some stand at the edge of the road under the flyover.

## 2026-12-22: Ctrl no longer moves the camera
Asked: Ctrl moves the camera, turn it off. The hold-Ctrl spin is gone, a Ctrl drag no longer slides the view (`main.js`), and the on-screen key hint is updated (`index.html`). Tested with real key and mouse events in the Drone view: Ctrl alone, Ctrl click and Ctrl drag; plain, Shift and right drag still work. Not tested in Game mode.

## 2026-12-22: real mirror glass at the Riverstage, and the last plain District 2 panes
Asked: is the Marina's glass effect on District 2 too, not only the colour? Not noticed at Thủ Thiêm Riverstage.
- **Cause**: a list of every glass material showed the Riverstage hall and pavilion, and the small side windows and podium necks in `metropole.js`, still had plain tinted glass.
- **Reference**: photo search thumbnails of the real hall (about eight angles): dark reflecting glass at the ground floor, silver aluminium panels and bands above.
- **Riverstage** (`stage.js`): `coatedGlass` in 1.3 m panes, each a little off true (`glazing`); the metal fins and bands reflect too (`mirrored` in `materials.js`). A third reflection picture is taken on the plaza at eye level, 1024 px a side (`main.js`, `size` in `look.js`); the cafés and the exhibition centre use it as well.
- **Cafés** (Highlands, Katinat, LÁR): faint reflections; you can still see in.
- **metropole.js**: side windows and necks now use `coatedGlass`.
- **Checked**: own pictures in day, sunset and night; `npm run check` in all lights, no console errors, stage view 14 to 17 fps headless.
- **Weak**: reflections are still pictures, so people and boats do not move in them, and they do not shift exactly with the viewer. From high up District 2 glass shows the ground, so it looks darker or green.

## 2026-12-22 · Marina: roof lounge, the road beside it, the riverside park
**References:** Google Maps satellite (10.7811, 106.7077): one road hugging the flyover's river side, a verge, trees and footway before the plaza. 24h.com.vn street photo of Tôn Đức Thắng (strap-leaf lilies massed along the kerb). Mực Tím / Tuổi Trẻ photo of the riverside park (white oval planters with a timber seat ring). mia.vn aerial for the lounge roof and fins. Photos were reference only.
**Changed**
- `marinaRoof.js` (new): the box on the podium roof is a rooftop lounge (roof and fins from the aerial; bar, sofas and deck are guesses). About 106,000 triangles, no far copy yet.
- `marinaRoad.js` (new): map roads 865, 979, 1069, 216, 884 (part) and the drive 1789 were drawn 18 m wide on top of each other, over the plaza, trees and lamps. Now smooth carriageways of their real width with granite kerbs, a footway with a tactile line, lane paint, a planted island. `far.js` skips those pieces (`marinaRoadDrawn`) and the loose footways 959, 961, 1269, 2015, 2020 there. `straightenMarinaRoads` gives the map users (lamps, small map, delivery route) the new centre lines. Lane counts and island planting are estimates.
- `roadlight.js`: lamps stand at the real kerb (`marinaRoadHalf`). `marina.js`: the lamp on the asphalt is gone, striped lawn, one smooth path (`PARK_WAY`), trees kept off path and road by rule (`onParkPath`, `onMarinaRoad`), two planter seats (positions guessed), bench legs turned with their seats.
**Still weak:** the grass inside the towers' drive is plain meadow; the Marina apartment podiums are plain dark boxes.
**Checked:** own pictures of the road, park and lounge in day, sunset and night (the planters and lilies in day and night only). `npm run check`: 33 views, no console errors. Its speeds were low (0 to 15 fps headless) while the Mac was very busy (load average up to 65), so they say nothing about this change; the plaza view from above read 19.5 fps with the first version of the road and 18.0 at the end. Not checked: riding the delivery route along the new road, speed in a normal browser window.

## 2026-12-23: Marina stage front cleared (trees and white plate)
- User: a white plate showed under the Marina stage front, and trees covered the stage; remove them.
- Trees: the young riverside trees in front of the stage (marina.js quay row, now only where |z| > 20, with their fairy lights) and seven city trees standing in front of the LED wall (added to `SPOTS` in treefix.js) are gone. The edge trees beside the side columns stay.
- White plate: the LED edge along the stage front used the shared pale strip material, so by day it read as a white plate. It is now its own mesh, dark by day and lit blue at night. The deck rim and the front step are dark too (marina.js).
- Checked: before/after at eye height, from the river and the drone (tmp/glass/marina-stage-*.png); npm run check on marina and wharf in day, sunset and night.
- Still weak: no real photo compared.

## 2026-12-22: Marina tower at its real proportions, a garden court behind it, the river corner finished
Asked: is the Marina too high; merge the cloud push; finish the tower, the ground round it and the riverfront (not the other buildings).
- **References** (seen in the browser pane): skyscrapercenter.com (240 m, 55 floors); Masterise's standard floor of 1,843 m2 (search result text), about 43 m a side; Bing Images: markettimes.vn river panorama, saigonoffice.com.vn bridge view, a thuongtruong24h.vn render, vietcetera.com photo of the Grand Marina plaza, the Lake Tower entrance. Google Maps satellite stayed black in the pane, so the ground plan is not checked against it.
- **Cloud merge**: 387bd1d (stage front cleared). Two overlaps, both sides kept: `SPOTS` in `treefix.js` and this log.
- **Tower** (`marina.js`): plant roof 240 m, crane 244 m (was 247 and 251). The shaft is 43 x 41 m (was 36 x 36), stretched by `SHAFT`; it comes down to the ground at the back, with a lit garden door. Glass skirt, letters, LED skin, sky gardens and roof lounge refitted.
- **Garden court** (`marinaCourt.js`, new): replaces bare meadow behind the tower. Boarded deck with three lotus-leaf timber canopies (from the photo), granite walks, striped lawn, an oval garden path, a round flower bed in the drive, a hedge and trees along the north edge. The layout is a guess.
- **River corner**: lawn, path, bank hedge and a round lookout with a curved bench where the river bends. The old Ba Son brick house has windows on its three blank sides (their design follows its front, a guess). The quay light strip is stone grey by day (it read as a pale blue plate).
- **Tidied**: map footways 2016 and 2017 are gone (2017 ran through the tower), and seven trees inside the glass skirt, under the terraces or on the new walk (`treefix.js`). `carpet.js` grows the mown grass on the new lawn.
- **Checked**: own pictures of the court (day, sunset, night), drive garden (day, sunset), quay and river corner (day, night), lookout (day). `npm run check` on marina, drone and river in all three lights: no console errors. Marina view 9 to 14 fps headless, about 15.8M triangles by day (14.1M before the work). Speed in a normal browser window was not measured.
- **Left on purpose** (other buildings): the apartment towers' blank podiums, the plain white houses north of the garden, the meadow beyond the hedge.

## 2026-12-22: Marina stage: the floating stone steps made solid, stage rebuilt
Asked: a hole under the white plate in front of the stage; polish the stage.
- **The hole**: the four pale steps were 34 cm plates, each set 2.2 m further back, so on the river side the top one hung out with nothing below it. Each now stands on a solid block with a coursed granite back, a coping and two planters (`stepBacks()` in the new `marinaStage.js`).
- **Other gaps closed**: daylight between the LED wall and the deck, a slot between the deck and its front step, and two truss stays that ended in mid-air.
- **Stage** (reference seen in the browser pane, Bing Images: Dreamstime "Outdoor concert stage with LED screens"): round moving-head lamps in the roof and along the screen's foot, black side drapes, pleated skirt, deck joints, side stairs, framed subs with two cones, a braced frame on the screen's back. The drum kit, amplifiers, microphones and planters are my own additions.
- **Screen picture** redrawn: the words no longer lie over the fireworks and the tower. Quay benches are slatted timber on iron frames (they were two solid slabs).
- **Checked**: own pictures from the river (day, sunset, night), front, deck, back and steps (day). `npm run check` on marina and drone in three lights: no console errors, Marina 11 to 14 fps headless, 15.7M triangles by day (no increase).
- **Still weak**: at night the blue LED edge of the deck shows as dashes between the subs.

## 2026-12-22: Under the bridge (District 1 side), Le Méridien rebuilt, The Nexus and The Waterfront polished
Asked: publish the Marina work, then polish under the bridge, the Le Méridien tower and the building on each side.
- **Published**: the Marina and stage work (commit 65e84ed) is live on saigon-riverside.pages.dev. The work below is not published yet.
- **References** (seen in the browser pane): Le Méridien: catholicjourneys.com (river view, day), 5real.vn (entrance, day), TripAdvisor and Marriott (night, dusk), Skyscraper Center (dusk). Neighbours: maisonoffice.vn aerial and Nexus street photos (Bing Images). Under the bridge: Bing Images, Ton Duc Thang under the ramp and planted flyover islands in Hanoi. No photo of this exact island was found.
- **Under the bridge** (`underBridge.js`, new): the bare island and the long verge have granite edging, runs of flowers, spider lilies, slab paths, two round courts with a lotus bowl and benches, low lights, climbers and uplights on the piers, and hazard bands on the piers beside traffic. The layout is a design, not the real one. One tree that grew into a pier is off (`treefix.js`).
- **Le Méridien** (`lemeridien.js`, new; replaces the block in `nexus.js`): teal mirror glass in a dark pane grid, the long white terrace slot with a blue light line, roof letters at the north end, service wing with ribbon windows, double-height entrance with silver columns, travertine walls, white glass canopy on tapered beams and struts, lobby, sign wall. Guesses: the drive, the lobby furniture, the gardens beside and behind, the ground floor of the sides and back.
- **The Nexus**: calmer steel-blue glass, slimmer dark-blue fins, stone bays with shop glazing on three sides that were blank walls. **The Waterfront**: an open white colonnade on the roof (it was a solid block), pale base instead of navy strips.
- **Tidied**: street lamps of lanes that are not drawn no longer stand in the hotel's gardens (`roadlight.js`).
- **Checked**: own pictures: entrance, river view and island court in day, sunset and night; side and rear gardens, verge and Waterfront crown by day only. `npm run check` on marina and drone in three lights: no console errors, marina 11 to 15 fps and drone 9 to 12 fps headless. Marina by day 17.5M triangles (15.7M before), drone 29.1M (about the same). Not measured in a normal window.
- **Still weak**: climbers on the piers are thin; the hotel forecourt has no cars or people; a strip of plain grass remains between the north garden and the Waterfront.

## 2026-12-23 Hilton Saigon rebuilt from photos; Marina road ride tested
- **References**: gensler.com/projects/hilton-saigon (square side by day, river side at dusk), booking.com (entrance by day and night), headforpoints.com (canopy and drive), lebowlighting.com (whole tower at night), saigoneer.com (rendering). OSM ring 297 for the plot.
- **Hilton** (`hilton.js`, new; the old `hilton()` in `circletowers.js` is gone): a wide glass base of eight floors on the mapped outline, a slimmer tower of 24 floors whose back stops four floors lower, a white blade at every floor with a bend that slides along the long face, two planted balconies cut into the base, a roof garden, an open crown of white blades with the name, a white soffit rising along the front, a thin canopy with glass panels, a lit lobby with a timber screen, doors, planter boxes and flags. Blue light lines along the blades at night. Real brand name used: Hilton (crown and canopy).
- **Reflections** (`main.js`, `mirrorCity`): a fourth reflection picture, taken over Mê Linh Square, so the towers round it mirror the river and the far bank. They used the Riverstage picture and showed its sign backwards.
- **Guesses**: lobby inside, back of the tower, roof plant, exact floor heights. The real hotel has its own drive with a hedge in front of the doors; here the mapped loop road is too close, so there is only the pavement.
- **Marina road**: three bike rides (north past the Marina, round the drive, southbound) all arrived without getting stuck.
- **Checked (Hilton)**: own pictures of the whole tower in day, sunset and night, the entrance by day and night, crown, balconies, doors and back by day. `npm run check` on a clean copy of the last commit plus only `hilton.js`, `circletowers.js` and `main.js` (other files were being edited at the time): 33 pictures, no console errors. The hotel is 40k triangles in 29 meshes; with it filling the screen 9.3 fps, hidden 10.5 (busy Mac, headless). On a quiet Mac before the rebuild: Marina 24, stage 24, drone 16 fps. On foot you reach the front along the pavement; the doors do not open.
- **Still weak (Hilton)**: no drive, cars or doormen at the entrance; the lobby wall is plain between the slats.

## 2026-12-23: The Nexus front rebuilt; leftovers at Le Méridien, The Waterfront and under the bridge finished
- **References** (Bing Images, seen in the browser pane): The Nexus: galaxyoffice.vn (day, from the road), vnstar (entrance), leafoffice (corners), maisonoffice.vn. Creepers: ivy-clad flyover piers (dreamstime, gettyimages) and creeping fig walls.
- **The Nexus** (`nexusFront.js`, new; replaces the old lobby front and "Nexus Square" in `nexus.js`): stepped dark canopy with timber slats, beige granite columns, clear glass with a furnished lobby, drop-off lane, two front gardens with the corten sign wall and the steel ring, striped footway to the kerb with benches and lamps. The bare lawn and the asphalt stub in front are gone. Towers: mirror glass in a fine pane grid with pairs of dark fins (it was a painted texture).
- **Le Méridien**: three waiting cars, staff, guests and walkers (`forecourtLife.js`, new, also serves The Nexus; called from `life.js`); the grass strip beside The Waterfront is a paved passage with stone pots.
- **The Waterfront** (`nexus.js`): canopies, steps, planters, rail and paving are mitred round the curve, so the gaps between the pieces are closed.
- **Under the bridge** (`underBridge.js`): dense creeping fig on the three planted piers (6,400 small leaves each over a dark mat); lights that stood on the carriageway are gone; smaller pier footings.
- **Checked**: own pictures of the Nexus front, hotel drive, creepers and aerial in day, sunset and night; Waterfront corner by day and night; passage by day. `npm run check` marina and drone in three lights: no console errors; marina 17.1M and drone 28.4M triangles by day (about the same as before); 10 to 11 and 7 fps headless on a busy Mac, not measured in a normal window.
- **Guesses**: lobby furniture, the lane, where the ring stands, the passage.
- **Still weak**: big trees on Lotte's lawn hide part of the Nexus's south side.

## 2026-12-23 River front from the bridge to The Nexus
- **References**: Bing Images, park photos of Bến Bạch Đằng (Dân Trí aerial, phunuvietnam.vn, two walk-level views by day and night): dark green twin bell lamps, low lit posts, pale stone paths, open lawn by the rail; public landing piers for the jetty's boards, rail and lamps. The jetty's T outline is from the satellite view noted earlier.
- **River walk** (`riverwalk.js`): the path, trees, lamps and benches now run on north under the ramp to the corner of the river wall and join the sandstone path of the bridge garden (they stopped dead in the grass at (-175, 38)). Flowers in one-colour runs and spider lilies along both edges from z 218 north, textured lawn, slatted benches with backs facing the water instead of boxes, tapered street-light masts instead of box poles, globe lamps that glow at night with light pools, a white edge line on the road, coping out to the wall face.
- **Jetty** (`riverJetty.js`, new; the old slab in `nexus.js` is gone): boarded deck with stone edges, piles with crossheads, steel rail, lit gate piers at an opening in the balustrade, twin bell lamps, flower troughs, two shelters with benches, bollards, fenders, a life ring, a warm line under the edge.
- **Ramp wall** (`bridge.js`): the solid low ends of the ramps are cast concrete panels with pilasters and a stone foot; they were a flat red sheet.
- **People** (`forecourtLife.js`): six walkers on the river walk, one on the jetty, two at its end.
- **Guesses**: everything standing on the jetty, the planting, the ramp wall's panel pattern (no close photo of this stretch was found).
- **Checked**: `npm run check` for marina, wharf, melinhfront, redroad and drone in day, sunset and night: no console errors, 17 to 34 fps (drone 14 to 17) in headless Chrome. Close views of the walk in all three lights, the jetty in all three, the ramp wall and wall corner by day. Two checks must not run at once: `scripts/check.mjs` always uses browser port 9339, so they mix up.
- **Still weak**: the wide road under the ramp has only an edge line; the jetty's shelter ceilings are dim at night.

## 2026-12-23 Lotte Hotel Saigon rebuilt; the road and river side from The Nexus to Lotte
- **References**: Bing Images: TripAdvisor daytime front with the horse (warm cream slab, end bays stepping down as shoulders, framed windows on bracketed sills, top loggia, pink podium, "LOTTE HOTELS & RESORTS" on the portico, trimmed trees in blue pots), guestreservations.com dusk front (lit roof sign, palms both sides, fountain lawn), vntrip.vn gate (stone posts, iron railings).
- **Tower and wing** (`lotteParts.js`, new): shoulders, floor bands, framed windows (about 4 in 10 lit at night), loggia, cornice, corner blocks. Bronze roof letters by day, white at night.
- **Front** (`lotte.js`): two prancing bronze horses instead of the lions, wedge-cut stone ring and a drive laid through to the road (it stopped in the grass), open lawn, leafy hedges instead of green boxes, folded flags, iron railings, planted terrace, downlights, bronze-framed glass with doors. `lotteLawn()` keeps long grass blades off the drive and beds (`carpet.js`).
- **Beside it**: Riverside Office Center's blank end wall has windows and floor bands (`tdtrow.js`); new bus stop (`busStop.js`) in place of four boxes set across the pavement; lane dashes on the road beside the ramp (`riverwalk.js`); brighter jetty shelter ceilings (`riverJetty.js`); two cars and people at Lotte (`forecourtLife.js`).
- **Guesses**: bus stop design, the office's end windows, Lotte's back and ends, flag colours, entrance doors.
- **Checked**: `npm run check` marina, wharf, redroad, drone in day, sunset and night: no console errors, 13 to 30 fps headless; drone 29.7M triangles by day (28.4M in the Nexus entry). Close views: hotel far view and portico in three lights, front by day and night, horse by day and sunset, gate by day, bus stop by day and night, jetty shelter at night.
- **Still weak**: the paved ground behind and north of Lotte is plain; the pool garden still has some simple shapes (umbrellas, planter balls); a street tree stands close in front of the hotel at eye height; a lamp post stands right by the bus stop.

## 2026-12-23 Lotte pool garden, its water and the fountain rebuilt
- **References**: Bing Images: vir.com.vn "Lotte Hotel Saigon launches urban oasis" (day, from above), TripAdvisor dusk photo, two more aerials in the results. One big oval pool, curved steps lit along the edges, dark granite and pale rings, zigzag grey-and-white paving, sandy curved planters, feathery palms, teak loungers with cream cushions, white umbrellas (some furled), a small round pool, dark steel pergolas.
- **Built** (`lottePool.js`, new; the four overlapping circles, cabanas and floats in `lotte.js` are gone): `clearWater()` (tiled floor bent by ripples, moving sun net, depth, sky at low angles, lit from inside at night), the oval and round pools set into the terrace, planters, loungers, a bar with shelves and lamps under a pergola, and `lotteFountain()` (turned bowls, falling sheets, 16 arching jets).
- **Guesses**: sizes, the bar, where the planters stand, flowers. In the real garden the pool lies nearer the hotel's low wing.
- **Checked**: `npm run check` marina, wharf, redroad, drone in three lights: no console errors, 13 to 25 fps headless, drone 29.6M triangles by day (no more than before). Close views: pool by day and night, fountain in three lights, bar by day and night. The pool itself was not looked at close up at sunset.
- **Still weak**: the paved ground outside the pool hedge is plain; no swimmers; the water does not mirror the hotel.

## 2026-12-23: walking round the Lotte and Opera Residence pools, jumping the bridge fences, a livelier dog
- **Reference**: Opera Residence pool deck photos on Bing Images (Alamy, "The Opera Residence, Ho Chi Minh City", July 2024; Adobe Stock 909454114): dark timber deck, veined grey stone rim with a strip of dark pebbles, white moulded loungers in the shallow end, frangipani in stone planters, dark pavilions with woven armchairs.
- **Lotte pool** (`lotte.js`, `lottePool.js`): the road fence and hedge had no opening. A garden gate (local z 98.4 to 101) with stone piers, open iron leaves and a slab path now leads in from the footway. The water itself still stops you (`userData.poolRings`).
- **Opera pool deck** (`residence.js`, `player.js`): it is 21 m up and had no floor for the player. `OPERA_ROOF` gives it a floor, edges and obstacles. A lift ("SKY POOL") on the west pavement and one on the deck carry you up and down. The bike is not allowed up there. Motorbikes moved off the lift doors; grass no longer grows through the paving (`operaPaved`, used by `carpet.js` and `bank.js`).
- **Opera pool look**: veined rim, pebble strip, darker timber, white loungers in the water, woven armchairs, white and yellow frangipani, proper umbrellas (`parasol.js`) and palms from `plants.js`.
- **Bridge fences** (`player.js`, `planVault`): jump while facing a fence and you go over and down to the ground, on foot or on the bike. Over the river, or where there is no clear landing spot, it stays an ordinary jump.
- **Dog** (`dogMoves.js`, new): the model has no bones, so head, ears and tail move in the vertex shader. It looks about, sniffs, tilts its head, wags, and looks for you when the bike is parked.
- **Tested by playing**: 8 real jumps landed (both sides of the main bridge at both ends and of the ramp on foot; one main bridge and one ramp jump on the bike). Of the 60 spots tried on each side of the main bridge, all but the 19 over the river can be jumped, bar one. The lift was walked to and ridden both ways. The gate was walked through.
- **Guesses**: the lift houses and the Lotte gate are my own additions; so is the exact furniture layout.
- **Weak**: the narrow north arm of the Opera deck cannot be reached; the dog's tail is partly hidden by the rider's backpack.
- **Checked**: `npm run check` for opera, marina, wharf and drone in day, sunset and night: no console errors, 2 to 13 fps in headless Chrome with the Mac under heavy load. Timed against the last commit one after the other at sunset: opera 9.6 / 8.6 now, 11.7 / 7.9 before; drone 6.1 / 6.6 now, 6.3 / 6.1 before, so no measurable slowdown. Drone 29.8M triangles by day (29.6M before). Close pictures of the Opera pool, both lifts and the Lotte gate; the dog by day only.

## 2026-12-23 (later): the Opera Residence court and street fronts, the dog's hop
- **References**: level 1 floor plan (chothuemetropolethuthiem.com, seen on Bing Images), Google satellite at 10.7775, 106.7124, a drone photo on congly.com.vn, street photos (infocanho.com, thuthiemproperty.com, the-metropole.vn).
- **What was wrong**: our base was one solid block with a court on its roof at 17 m, and I had first put the sign wall and main door on road N12. The real base is a U with a street-level court between the towers, open to road D6.
- **Court** (`residence.js`, `operaFront.js`): paved drive looping round an oval island, the wavy sign wall "THE OPERA" over a dark pool facing D6, a lobby with a timber canopy under each tower, lawns and trees toward the river, a covered way through to the river side. The old roof court is gone.
- **Street sides**: tan fin band, glass bays and angled balconies, a bronze canopy, shops you can see into, stone planters, cafe tables on N12. The pavement lift to the pool moved 13 m along to make room for the covered way.
- **Tidied**: map roads 1636 and 1637 no longer drawn over the new paving (`far.js`); three trees in the drive and one in the way in are off (`treefix.js`). Doormen, guests and three cars are in `forecourtLife.js`.
- **Dog** (`player.js`): hops up and lands back on the seat when the bike jumps, and now and then when the bike is slow or still.
- **Checked**: court, way in and street fronts in day, sunset and night; walked through from D6 to the river side; lift up and down; six frames of the hop, landing back at seat height. `npm run check` for opera, marina, wharf and drone in three lights: no console errors, 16 to 29 fps in headless Chrome.
- **Guesses**: sizes of the court (about 36 by 51 m), its planting, lobby and shop fittings, shop names (generic), the covered way's width.
- **Weak**: the wall beside the way in from D6 has a plain white panel; the grey base roof round the towers is plain.

## 2026-12-23 (night): recorded sounds; the river side of the Opera Residence
- **Sounds** (`soundscape.js`, `public/sounds`, 1.4 MB): Min asked for real recordings and approved three CC0 downloads from OpenGameArt (82 MB, only short clips kept; see `public/sounds/CREDITS.txt`). Footsteps on stone and on grass (`carpet.isGrass`), quicker when running, two on landing; the dog barks on every jump of the bike (at most once in 1.4 s), the made-in-code bark stays as a fallback; a quiet bed of wind in trees, river and night crickets follows where you are. Only while playing; M mutes all of it.
- **Not in the pack**: daytime birds.
- **River side** (`operaRiver.js`, new): references are photos posted in 2026 on batdongsan.com.vn, metropolethuthiem.net, cityrise.vn and land24h.com.vn through Google Images (TikTok wants a sign-in to search, so not used). A dark ribbed gateway "THE OPERA" with a bronze ceiling at the covered way, a planted island in its mouth, long stone planters with timber seats, granite bands, two cafe terraces, and the wall under the pool in tiles, fins and planting in place of a blank dark band. Uprights between the bays are pale now and the balcony rails have pale posts (`operaFront.js`). Fewer parked motorbikes.
- **Checked**: river side in day, sunset and night; walk through the gateway and the lift both ways; sound levels measured in the running game (beds, steps on both grounds, bark, engine). `npm run check` for opera, marina, wharf and drone in three lights: no console errors, 9 to 29 fps in headless Chrome. Nobody has listened to the mix yet.
- **Guesses**: where the gateway stands (matched to the passage on the level 1 plan), the terraces, planters and seats, the pool wall's cladding.
- **Weak**: the dry field south-west of the pavement is plain; no daytime birds.
- Testing note: with the dev server running, import `sound.js` by the exact URL the page loaded (it can carry `?t=`), or you measure a second, silent copy.

## 2026-12-23 (late): daytime birds, the garden by the courts, the Opera roof and entrance screens
- **Birds** (`public/sounds/birds.m4a`, 0.3 MB; `soundscape.js`): 40 s from "Park ambiences" by Thimras (OpenGameArt, CC0, 86 MB download, Min asked for it), rumble filtered out. By day near green; fades to the crickets at night.
- **Garden** (`operaGarden.js`, new): the dry field between the river pavement and the D-Joy courts is a garden: a round granite court with a raised shade tree and a ring bench, slab paths to the pavement, the courts' fence and road N12, flower and lily belts, six white-flowering trees, benches, low lamps; a paved walk along the fence and under the parked bikes. Tree benches from photos on Bing Images; the layout is my own.
- **Roof** (`operaRoof`): planter with hedge and flowers inside the parapet, a pale walk, a timber pergola with seats and two bowl trees on each bare end (after photos of podium roof gardens).
- **Entrance**: slatted timber screens over the four blank white walls where the court opens to road D6.
- **Checked**: garden and entrance screens in day, sunset (garden only) and night; roof by day and night, and from the pool side at sunset; birdsong and footsteps measured while playing in the garden. `npm run check` for opera, marina, wharf and drone in three lights: no console errors, 7 to 19 fps in headless Chrome on a Mac short of memory (opera/sunset stalled at 0 once, 12 fps when run again alone).
- **Weak**: nobody has listened to the birds yet; the roof tiles close to the towers are still a simple checkerboard of decks and planters.
- Testing note: this Mac has 8 GB; run one headless Chrome at a time, two lose their graphics context and give white pictures.

## 2026-12-23: riverside park past the D-Joy courts (path, sunflower plaza, tree seats, food tables)
- **References**: aerial photo of the Thủ Thiêm riverside park (tausaigon.com.vn, through Bing Images): pale winding path, round sunflower plaza with a raised red disc. YouTube still of the Thủ Thiêm food street: low red plastic tables and stools.
- **Changed**: `riverPark.js` (new): paved footpath with granite borders, 8.6 m sunflower tile plaza with flower ring and edge lights, five tree seats in granite roses on the paved lot, `foodTable()`. `layout.js`: `FOOTWAY`, the walk line bent inland at the notch in the river wall (WALK ran into the railing); `life.js` walkers and `bank.js` bins follow it. `bank.js`, `carpet.js`, `corner.js`, `sandwork.js`: planting kept off the path and plaza, grass tufts removed from the open paving.
- **Checked**: `npm run check` opera, marina, wharf, drone in three lights: no console errors, 5 to 15 fps headless with the Mac busy, drone 30.6M triangles by day. Then the path end and bins were changed and only drone and opera by day were run again. Close views: plaza, path and lot in three lights; tree seats, tables and path end by day. Play mode: whole path walked, only moving people in the way.
- **My own design**: positions of the plaza and tree seats, tile colours, path pattern.
- **Weak**: the paved lot is still one plain stone pattern between the tree seats; the umbrella cloths are plain colours.

## 2026-12-23: ruin garden in front of the Glass House
- **Looked at** (day, eye height): OM tent, Sunday Game hall, light arches, market stalls, south island, station side, road under the bridge, the ruins plot. The ruins plot was clearly the weakest (loose floating blocks and wood-striped "bricks").
- **References**: Google Maps satellite (a real roofless ruin with debris stands on this plot); ruin-garden photos on Bing Images (Pinterest); old Saigon cement-tile floors (cementtile.vn).
- **Changed**: `ruinGarden.js` (new): brick walls with broken stepped tops, arches with keystones, plaster patches, two cement-tile rooms, lotus bowl, benches, flowers, uplights, paved way from the footpath to the dome. `bank.js`: old blocks and cones removed (random draws kept so nothing else moved), planting kept off the way. `carpet.js`: lawn inside the walls.
- **Checked**: `npm run check` garden, opera, wharf, drone in three lights: no console errors, 5 to 17 fps headless. The garden adds 0.11M triangles; the `garden` view is 53M by day and was about 50M in earlier notes. Play mode: way through to the dome and into both tiled rooms is clear.
- **My own design**: room plan, tile pattern, planting, lotus bowl.
- **Weak**: a tall park lamp stands just beside the entrance view; the plaster is one flat colour; the Glass House view is still the heaviest in the world.

## 2026-12-23: Glass House night lights on the frame; the bouncy-castle court becomes a playground
- **Asked**: the Glass House lights at night looked as if they hung in space; more detail for the playground in front of the Opera Residence.
- **Glass House** (`tallposts.js`, `glasshouse.js`): the violet ring hung 1.7 m under the rim, the pink ring about 2 m under the roof, and the white ball hovered over the crown. All three removed. Now slim warm lines run under every heavy rib, a violet line is tucked under the rim, and a small steel lantern sits on the crown. They are built with the frame, from the same `roofY`, so they cannot drift off it.
- **Play court** (`playCourt.js`, new; `playground.js`, `forecourtLife.js`): poured rubber floor in flowing colours with a sun and hopscotch, three spring riders (buffalo calf, carp, duckling), stepping domes, two parasols, shoe rack, balloon seller, coloured discs leading in, bulbs on a wire, pale planters with fuller flowers, children and parents.
- **References**: Bing Images result pages for poured rubber playground floors and Vietnamese outdoor play areas (looked at as thumbnails, no photo of this exact court found).
- **My own design**: the floor pattern, the riders and the layout. The removed play fort and swings were not brought back.
- **Looked at**: court in day, sunset, night; dome at sunset and night. Walk test: entrance, riders side and hopscotch open (one standing parent blocks a line).
- **Weak**: the rest of the plaza paving is still plain; the riders do not rock.
- **Checked**: `npm run check` for funpark, garden, opera, drone in day, sunset, night: no console errors, 6-20 fps headless. Garden view 57M triangles by day (53M in the ruin garden check just before; cause not traced), drone 30.8M.

## 2026-12-23: past the Lotte hotel: The Landmark, the 4B office, the museum behind its garden, pavement and river walk
- **References**: The Landmark photos on Savills, MeOffice, VnStay, Secovn; the museum on VinWonders and other Bing Images results (thumbnails); Google Maps satellite for the plan. Google Images asked for a robot check, so Bing was used.
- **Wrong before**: The Landmark had horizontal gold rails (the real one has one tall gold fin on the south end wall); an invented white office stood between it and the museum; the museum stood at the pavement.
- **Changed**: `landmark.js` (new: `riversideOffice`, `landmark`, `museum`, `sunflowers`); `tdtrow.js` (old blocks and the invented office removed, paved footway, tree pits, bus stop); `riverwalk.js` (big shade trees and flower runs opposite); `forecourtLife.js` (people, four cars in the bays).
- **Tidy scan**: see `docs/CHECKLIST_D1_LANDMARK_MUSEUM.md`.
- **My own design**: backs, garden beds, interiors, shop words (Vesper and Eximbank are real names from the photos), the palms.
- **Real brand names used**: The Landmark, Eximbank, Vesper.

## 2026-12-23: the old barracks, 3T Cà Phê Trứng and the river walk opposite
- **References**: Google Maps listing for the place (1A Tôn Đức Thắng); photos on hcm360.net and Bing Images of the café front by day and night, which also show the yellow building; Google satellite for the red roofs. No close photo of the end wing.
- **Changed**: `barracks.js` (new: `barracks`, `eggCafe`) replaces the flat end wing, gallery block and window block in `tdtrow.js`; the perimeter wall stops at the café; anchor and lotus roundels redrawn; bike-share board moved; `riverwalk.js` flowers and big trees carried on to the bike park, one paved bay; `treefix.js` 3 trees; `forecourtLife.js` guests; office and Landmark planters moved out of the walking line.
- **My own design**: the end wing's windows, the star pavilion's shape, the café's interior, menu board, the paved bay.
- **Real name used**: 3T Cà Phê Trứng.
- **Still weak**: the barracks yard behind the wall is plain paving; a lamp mast stands in the museum gate.
- **Checked**: `npm run check` wharf, wharfgate, marina, drone in day, sunset, night: no console errors, 9 to 23 fps headless, drone 31.3M triangles (31.4M before this part). After that the gate sign and the walkers' paths changed: wharf by day only, no errors. Walk test: museum pavement, café front, gate and river walk clear; the pavement past the café was clear in three runs and stopped once in the fourth, most likely by a passer-by.

## 2026-12-23: from under the bridge to the red café, the weak spots left
- **References**: photos of Metrang Coffee at 1A Công trường Mê Linh (toplist.vn, in Bing Images: dark board, white letters, red ring, hanging vines, low red and yellow stools); the earlier Street View notes for the cream block and the red café. No photo of the red café turned up, nor of the back of the Lotte hotel.
- **Changed**: `cornerCafes.js` (new: `creamBlock`, `redCafe`, `barracksYard`) replaces the flat blocks in `tdtrow.js`: 0.5 m deep arched openings with mirror glass, clear shop glass with a furnished room behind; `lotteGarden.js` (new: garden, back front, delivery bay); `lotteParts.js` tower windows now mirror glass; `barracks.js` windows on the backs; `nexus.js` pavement paved with tree pits, the plain posts that doubled the street lamps removed; `roadlight.js` the lamp mast in the museum gate moved 7.4 m up the road; `tdtrow.js` ramp to the square paved, KHAI HOAN LAND boards turned and seated on the cornice, a utility cabinet moved off the walking line; `forecourtLife.js` café guests.
- **My own design**: the red café's windows, room, terrace and its plain CÀ PHÊ board; both shop interiors; the garden, windows and delivery bay behind Lotte; the barracks yard.
- **Real names on signs**: Metrang Coffee, Kim Ngân, itel, GS25, HYOSUNG, KHAI HOAN LAND, Lotte.
- **Checked**: `npm run check` wharf, wharfgate, marina, drone in day, sunset, night: no console errors, 4 to 16 fps headless with the Mac very busy (load 50 to 64), drone 31.56M triangles by day (31.3M before). New places by eye: red café and the Lotte garden in all three lights; Metrang, Lotte front and the bus stop by day and night; the yard, backs and paving by day. Walk tests clear. The ramp paving was lifted 9 mm after the full check and scanned again.
- **Still weak**: shop tables indoors have no people; the wide paving beyond the Lotte garden and round the red café is one plain pattern.

## 2026-12-24: District 2 side, under the bridge and the back of the game hall and the OM kitchen
Looked at 15 spots by day between the riverside road, the Ba Son bridge and the D-Joy courts. The weak ones: a bare sheet of gravel under the deck, the blank green back and end of the Sunday Game hall, the blank back of the OM kitchen and its plain round room, loose flowers and bushes growing straight out of the paving, one plain pattern over the whole square.
- **Reference**: Bing Images: rail-viaduct courts on aptasiapacific.com.au (blue court, diagonal colour over the floor and up the piers, long timber benches), Underpass Park Toronto, OM Nướng photos. No photo of this exact ground showed a court.
- **New `src/city/deckYard.js`**: basketball court between the two rows of piers, slanted colour bands over the floor and up the four legs, two arched hoops, two 15 m benches, table tennis, exercise bars and rings, chess tables, lamps; paved strip, motorbike park with bays at the low end; kerbed beds on both sides; stone tree pits; pale bands with diamonds over the square (`plazaBands`); pixel-art mural on the hall (`hallMural`).
- **Rules changed**: `bank.js` keeps the belt's flowers and bushes only where `plantable()`; `sandwork.js` puts no stones, leaves or weeds on the yard (`onDeckYard`); `carpet.js` asks `deckLawn()`.
- **`omnuong.js`**: kitchen windows with striped awnings, trellis with climbers, wall lamps and a door on the back; the round room rebuilt with timber slats, windows, a striped awning and a "CÀ PHÊ · TRÀ · NƯỚC ÉP" band; pot plants are real leaves. `playCourt.js`: the spring riders rock.
- **My own design**: the court, the pattern, the mural, the beds, the motorbike park.
- **Checked**: `npm run check` street, djoy, opera, drone x day, sunset, night: no console errors, 8-16 fps headless, drone day 32.09-32.34M triangles (31.56M before this round, about +2%). Scan round the yard: road cover 0, sunk 0, flicker 0. Walked eight routes through the yard in the game: clear, except where a player stands on the court. Yard and mural seen in all three lights, the round coffee room and motorbike park by day and night, the kitchen back by day only. The rocking of the spring riders was not watched.
- **Still weak**: the players on the court stand still; parked motorbikes show lit headlights at night (shared model); the Starbucks corner of The Waterfront, the Renaissance and Hilton fronts in District 1 are the next weak places in the checklists.

## 2026-12-24: District 2 river front finished (buildings facing the river, and the small things left)
- **Asked**: polish only the river-front buildings, find everything weak, finish District 2. The METT stands behind the front row, so it was looked at up close and left as it is.
- **References** (Bing Images, looked at in the browser pane, none downloaded): City Planning Exhibition Center site photos on cafeland.vn (Aug 2025: pale ribbed silver panels in long courses, a dense metal mesh on the garden side that wraps the river end on a slant, floors showing in the triangular cleft); Starbucks Waterbus Thủ Thiêm (gold scale band, glass below); The METT on saigonoffice.com.vn and maisonoffice.vn.
- **Looked at by day**: waterbus station, Starbucks, Phúc Long, Highlands, Katinat, LĀR, Riverstage, the temple, Exhibition Center, SKY LED, Galleria, Opera Residence.
- **Exhibition Center** (`exhibition.js`): silver panels instead of dark blue, metal mesh instead of the open diagonal lattice with loose bushes, bronze floor edges in the river cleft with a warm line at night, stone floor under the wings (the lawn ran into the glass), name wall in a flower bed with nothing in front of it, benches. A strip of cleft glass that hung below the lifted edge is gone.
- **Waterbus station**: Starbucks' road side was a bare brown wall, now timber battens, a window onto the bar, two lit plant panels, the name and planted troughs (`starbucks.js`); Phúc Long's back has a service door, wall lamps and planted troughs (`phuclong.js`); the kerb planters have flowers and a timber seat (`pier.js`).
- **Riverstage plaza** (`stage.js`): loose white squares that read as litter are now small stone setts laid in rows.
- **Flowers** (`centralpark.js`): pale yellow and white clumps burned out in the sun; deeper colours.
- **Small things**: five children run and pass a basketball under the bridge (`deckYard.js`); parked motorbikes have their lamps off everywhere (`parking.js`); the spring animals were watched rocking.
- **My own design**: Starbucks' road side, Phúc Long's back, the Exhibition Center's benches and flower bed, the mosaic pattern.
- **Checked**: `npm run check` for expo, pier, stage and drone in day, sunset and night: no console errors, 2-14 fps headless with the Mac busy (drone day 31.27M tris, was 32.12M). Five straight walking lines tested with rays: clear, except one hit near a café table on the plaza. Exhibition Center and the station's road side seen in all three lights; plaza paving day and night; basketball day only; parked bikes night only.
- **Still weak**: the Exhibition Center reads greyer than the real one when its river side is in shade; the children walk rather than run; frame rate in a normal window was not measured.

## 2026-12-24 (2): District 2 river front, last weak spots
- **Found** by looking at nine river-front places at night (they had only been seen by day): the village temple was nearly black, the Opera Residence balconies burned out to white, the paving between the lotus beds and LĀR was empty. Highlands, Katinat, LĀR, Riverstage and SKY LED looked good. The Galleria shot was blocked by a tree, so it was not judged at night.
- **Temple** (`temple.js`): the buildings are floodlit after dark, each part in its own colour, fading towards the ridge.
- **Opera Residence** (`residence.js`): `glazing()` has a `glow` setting; the balcony rooms are softer and warmer.
- **Paving by LĀR** (`riverPark.js`, `STAGE_SEATS`): two shade trees with round timber benches in stone rings.
- **Exhibition Center** (`exhibition.js`): a little lift by day so the shaded river side stays pale silver.
- **Children** (`deckYard.js`): they jog now: faster, longer strides, leaning in, a small bounce.
- **My own design**: the two tree benches and the temple's floodlighting (no new photos were looked up for this round).

## 2026-12-24 (3): the grounds round the Tôn Đức Thắng Museum, and The Landmark's entrance tidied
- **Asked** (user screenshot): untidy tree and lamp post at The Landmark's entrance, too much empty space beside the building; check the map.
- **References** (looked at, none downloaded): Google satellite view of the block (a drive from Tôn Đức Thắng along the museum's south side and round behind, lawns, hedges and big trees between it and the old barracks, a planted strip on The Landmark's side); VnStay photos of The Landmark on Bing Images (low stone wall and lawn by the pavement, stone portico); museum photos on Bing Images.
- **Errors found by the scan**: a street tree and an 11 m lamp mast 3 m apart in front of the portico; a strip of grass between the kerb and the road.
- **Rules changed**: `treeAt()` in `tdtrow.js` (no street tree in front of the portico, the museum gate or the drive); the mast moved 10 m up the road (`roadlight.js`); a granite gutter and kerb close the grass strip, with a dropped kerb at the drive.
- **New** (`museumYard.js`): the drive with stone kerbs, five lawns with flowers and hedges, nine big trees, a paved bay with a lotus bowl and two benches, a low wall with rails and gate piers, six globe lamps. Grass blades through `museumYardLawn` (`carpet.js`).
- **My own design**: the lotus bowl, benches, flowers, lamps, exact outlines, and where the drive ends at the square by the red café (in reality it loops round the forecourt).
- **Glass glare at night** (`materials.js`, `coatedGlass`): the sun's or moon's glint (direct 0.8) and the brightest mirror reflections (1.3) are capped; they burst into white flares on the Galleria and other towers at night.
- **Checked**: `npm run check` for wharf, redroad, galleria and drone in day, sunset and night before the glass change: no console errors, 12-26 fps headless. Ten walking lines tested with rays: clear (the end of one is The Landmark's glass door, one brushes the sunflower planter). Flicker scan of the block: 0. Grounds seen in day, sunset and night.
- **Still weak**: the wide paving behind the museum, between the small shop house and the tower, is plain; the towers behind are simple boxes.
- **Checked again after the glass change**: marina, galleria, redroad and drone in day, sunset and night: no console errors, 14-28 fps headless, drone day 32.15M triangles. Looked at the Marina (three lights) and the Galleria by day. To look at later: a bright white light low in the sky left of the Marina tower at night (moon or lamp, not traced).

## 2026-12-24 (4): District 2, the ground round the Riverstage (1-area-qa, 1-scene-tidy, 1-hifi-polish)
- **Found from the air and at eye height**: six stone planters mostly bare soil; empty paving south of them; the SKY LED car park was sand with dots of bushes and no cars; flat green discs painted on the sculpture lawn; its edging flowers were never drawn (their instances were made before the list was filled).
- **References**: the earlier satellite note (car park lined with rows of trees) and Bing Images of raised planters with tropical planting and timber seat edges (thumbnails only). Google satellite did not load today, so the layout was not compared again.
- **New** (`stageGarden.js`, called from `carPark` in `stage.js`): planters filled with lilies, shrubs, flowers, palms and a timber seat edge; a round lotus court with four benches; an asphalt car park with kerbed tree rows, bays, parked cars and a drive in from the street; a garden with a stone path south of the bays. Grass blades through `stageLawn` (`carpet.js`).
- **My own design**: all of the planting, the lotus court, the bay layout, the drive's position and the garden path.
- **Checked**: `npm run check` for stage, expo, opera, drone in day, sunset and night: no console errors. **The stage view ran at 0-1 fps** (solved in (6) below) right after loading (17M triangles, the others 6-19 fps); the stage day picture was taken before the camera arrived. Not yet traced; the many new planting shapes in `stageGarden.js` being simplified at load is a guess. Fix before publishing.

## 2026-12-24 (5): sounds for choosing a character, and a play-through of the game
- **New** (`sound.js` `sfx`, called from `charselect.js`): cards sliding in and out, a tick from card to card, and one sound per rider: camera shutter (Tourist), plucked chord (Minn), servo and blips (Cyborg), sleigh bells (Santa). All made in code, no downloads. M mutes them.
- **Checked** with scripts in headless Chrome: each sound measured playing (nobody has listened to them yet), all four riders on foot and on the bike, walk, jump, ride, bike jump, horn, mute, one whole delivery (order, shop, customer, pay), Esc leaves; no errors.

## 2026-12-23 (6): slow first view, the block behind the museum, plain blocks behind the river front
- **Slow stage view, cause**: it was the first view measured, while the city was still being put together (stalls until about 40 s). The Riverstage planting was not to blame (same speed with it hidden). `far.js keepClear` tested every point against every road and building: roads now sorted into 40 m squares, buildings have boxes; `d1streets.js` skips far streets. Same answers, `buildFar` 29.8 s -> 7.3 s in the profile (headless, busy Mac). `scripts/check.mjs` now waits for 3 calm seconds before the first view.
- **False gaps by the museum** (owner's screenshot): the map has no heights, and random ones had made 74-79 m glass towers on the museum's own plot and a low block to the south. Reference: Google satellite view, 10.77765, 106.7069. New `museumBlock.js`: back building with brown flat roof, blue-roofed market hall, red-roofed block, narrow houses packed to Thi Sach and across it. Own design: every narrow house. Our museum still stands about 18 m nearer the road than on the map.
- **Glass style on the river front only** (owner's rule): `RIVER_FRONT = 170` m in `far.js`; mapped blocks further back get the plain painted front, dim windows at night (`lightWindows(..., 'far')`). Hand-built landmarks keep their glass. No clear speed gain was measured.
- **Checked**: `npm run check` stage, wharf, redroad, drone in three lights: no errors, 9-17 fps; stage 16/14/13. After the balcony rails and dimmer windows: redroad and stage by day, redroad and drone at sunset and night.
- **Weak**: wide plain paving round the new houses; not walked in the game.

## 2026-12-24: District 2 final pass, roofs of The Galleria and the lawn by The METT
- **Why**: a last look at the District 2 side. The Galleria's roofs (seen from the bridge and drone) were one dark checkerboard with equal boxes; the lawn between The METT, The Crest and the street behind The Galleria was plain grass with trees grown into each other. The "bare Galleria courtyard" noted before was a false alarm: that camera stood inside the building.
- **References**: aerial photos of The Galleria (infocanho.com, thuduc.iwater.vn, via Bing Images): pale paved roofs, cream lift rooms stepping up. Google satellite view did not load (black).
- **Changed**: `src/city/galleriaRoof.js` (new: stepped lift rooms with louvres, planted beds in rows, timber decks with slatted shades), `galleria.js` (pale roof paving, uses it), `src/city/metroGarden.js` (new: round court, lotus bowl, three benches, paths, beds, six spaced trees), `metropole.js` (street trees at least 8.5 m apart on that lawn, none on the paths), `carpet.js` (grass blades keep off the court).
- **Own design**: the roof beds and decks, the whole garden.
- **Checked**: `npm run check` marina, opera, stage, drone in day, sunset, night: no console errors, 10 to 14 fps headless with the Mac busy. Garden looked at in all three lights, roof by day and night.
- **Still weak**: the garden is a little dark at night; backs of buildings away from the river stay simple (out of scope: river front only).
- GitHub push works again through GitHub Desktop (a link to its sign-in helper was missing).

## 2026-12-24 (2): District 1, Starbucks corner, Renaissance front, Hilton arrival, people in the cafes, and a position check
- **References** (Bing Images): Starbucks Vietnam's photos of the Waterfront shop; galacenter.com.vn and vexploretravel.com (Renaissance); chudu24.com (Hilton). Positions: Google Maps satellite and pins, OSM outlines in `public/data/bason.json`.
- **New**: `waterfrontCafe.js` (clear curved shop in the tower's own round corner, white canopy, green slats, counter, black umbrellas, planter wall; name only, no logo; called from `nexus.js` `waterfront()`, pieces `CAFE`), `renaissance.js` (moved out of `melinhsquare.js` and rebuilt: three-tier granite base, medallion and name, lit entrance, curved bay, stepped top, hedge, fence, lanterns).
- **Changed**: `hilton.js` (short arrival drive, clipped hedges), `cornerCafes.js` (tiled terrace round the red cafe), `forecourtLife.js` (guests and baristas in Starbucks, Metrang and the red cafe; staff at the Hilton and Renaissance; a taxi), `roadlight.js` (the lamp in front of Starbucks 12 m up the road), `marina.js` (old steps inside the tower wall no longer drawn).
- **Own design**: Starbucks room layout, planter flowers, the Renaissance lobby, river side and exact sizes, the Hilton drive, the red cafe's tiled terrace.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in three lights: no console errors, 9-20 fps headless. All four places looked at close up by day and night, not at sunset. Eight walking routes in the game: seven clear, one ended at a hotel guest.
- **Position check** (building centres, ours against the OSM outline; Google's pins for the Hilton, Renaissance and The Nexus agree with OSM). Good, within about 5 m: The Waterfront, Hilton, Renaissance (two base corners about 3 m outside its plot), Melinh Point. **Wrong**: The Nexus about 32 m too far north, Le Meridien about 26 m, Lotte about 25 m, The Landmark and office about 10 m or more (they stand across the side street north of them), museum about 9 m and barracks about 15 m too close to the river road. Not moved: the row's gardens, pavements, bus stops, lamps and people hang on the same frames, so it is one larger job. Overlay pictures: `tmp/placement-north.png`, `tmp/placement-south.png` (blue = real outline).

## 2026-12-24 (3): District 1 buildings moved to their mapped places
- **Reference**: OSM outlines and roads in `public/data/bason.json` (Google's pin for The Nexus agrees with them). No new photos were studied for this round.
- **New**: `d1Frames.js` (one place for the position and turn of Le Meridien, The Nexus, Lotte and the row; everything tied to them reads it), `sideStreets.js` (footways, trees and benches on Ngo Van Nam street, the lane between Le Meridien and The Nexus, footways on the side street south of Lotte).
- **Moved**: Le Meridien 24 m, The Nexus 32 m and Lotte 11 m down the road, with their gardens, paving, people and cars. The Tôn Đức Thắng Museum 12.5 m and the yellow barracks 6 m further from the road; the museum's front garden and the barracks' lawn grew to fill it. The Landmark was already inside its plot.
- **Cut to fit**: Lotte's made-up north garden, its lower north shoulder and the grass verge south of the pool gate are gone (a lane runs there now); the pool bar moved 6 m north; Every Half Coffee moved 4.6 m to Lotte's south corner; the office beside The Landmark is 26 m long (was 37 m), so the side street is open; the lawn behind the barracks is gone. Bus stop now stands north of Le Meridien's drive.
- **Left over, measured on building centres**: along the road Le Meridien 3.7 m, The Nexus 0.3 m, Lotte 2.6 m. Across the road they stand further back than the map: Le Meridien about 16 m, The Nexus 9 m, Lotte 15 m, because our front gardens and drives are deeper than the real ones. Museum and barracks compared on the overlay only.
- **Own design**: paving, tree pits, benches and planted strip of the side streets, the bus stop's place, the lane at Lotte.
- **Looked at**: overlay map, day pictures of every moved block, night pictures of Ngo Van Nam, the Nexus lane, Lotte and the museum row. 12 walking routes: none closed; a bench and a flower pot stopped two straight lines (pots tucked in after that).
- **After the move**: `tdtrow.js` (Every Half Coffee: windows, striped canopies and planters on its two side walls, my own design), `sideStreets.js` (round flower bed on the corner by The Waterfront, paving at the mouth of the side street). The white light beside the Marina tower at night is the fireworks show, not a fault.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in three lights: no console errors, 5 to 10 fps headless with the Mac very busy (two readings of 0 and 1 fps came back at 9 and 5 when run again alone). Ngo Van Nam, the hotel front, the museum looked at by day, sunset and night (hotel front not at night).
- **Still weak**: the blocks stand deeper from the road than on the map (numbers above); two corners of the Renaissance are about 3 m outside its plot; wide plain paving behind the hotels.

## 2026-12-24 (4): Lotte nearer the road, trees behind the hotels
- **Changed**: `d1Frames.js`, `lotte.js` (Lotte 6 m nearer the road: the strip of lawn outside its fence is not on the map and is gone, the footway now runs along the fence), `forecourtLife.js` (its walkers), `nexus.js` (block limits).
- **New**: `hotelBack.js` (35 shade trees every 12 m in stone-edged beds with flowers, some with a bench, on the bare paving behind the three hotels; spots worked out from the map, clear of buildings and roads). My own design.
- **Left over**: Lotte now about 9 m further back than its mapped outline (building centres), Le Meridien about 16 m, The Nexus about 9 m; the last two reach the kerb with their drives and canopies. The Renaissance's plot is a slanted shape, so a square tower always stands out of it by 2 to 4 m at some corners: left as it is.
- **Lamps**: every third bed of `hotelBack.js` has a garden lamp, added after the full check.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in three lights: no console errors, 6 to 9 fps by day, 1 to 9 at sunset, 0 at night with the Mac overloaded (load 30 to 60). Night again after the lamps (not redroad): 2, 4 and 8 fps, no errors; earlier the same day marina and melinhfront gave 15 and 17 at night with about the same triangles. Night speed should be measured again on a quiet Mac. An earlier run with 0 draws was blank (two browsers at once) and does not count. Eight short walks round Lotte and the square: none closed. The square looked at by day and night, not at sunset.

## 2026-12-24 (5): Le Meridien and The Nexus nearer the road
- **Reference**: map outlines and road lines (public/data/bason.json): both hotels have a drop-off drive close behind the footway; Le Meridien's canopy line lies 35 m and its wall 33 m from the frame's middle, The Nexus's front wall 25 to 28 m.
- **Changed**: `d1Frames.js` (MER 12 m and NEXUS 4 m nearer the road; new MER_ST and NEXUS_ST keep the streets, the lane and the bus stop where they were), `lemeridien.js` (narrow sign bed instead of the wide island, shorter forecourt, three street trees in stone rims, rear garden widened over the freed 12 m), `nexusFront.js` (narrower lane, beds and footway, smaller plinth under the ring), `sideStreets.js`, `nexus.js`, `forecourtLife.js`.
- **Now**: Le Meridien's canopy edge within about 1 m of the map, its glass about 6 m behind the mapped wall; The Nexus's lobby glass 2 to 5 m behind. Lotte still about 9 m back (building centres).
- **Checked**: `npm run check` marina, melinhfront, redroad, drone in three lights: no console errors. 13 walking routes round both hotels clear (stepped by the walking rules; the same test does stop at three walls). Both fronts looked at by day and night, not at sunset after the move. The square behind the hotels looked at at sunset.
- **Night speed**: measured apart after loading: marina 11 to 13 fps at night, 9 by day; drone at night 8. The 0 fps readings (marina sunset and night, drone night in the full check) are short stalls that did not come back; cause not found.
- **Own design**: the sign bed, street trees and rear garden.

## 2026-12-24 (6): Lotte's front on the map line; sunset looks; Renaissance left
- **Reference**: map outline (public/data/bason.json) in Lotte's frame: tower front x -3.5, canopy edge x 13.7. The "9 m too far back" noted before compared building centres; our tower is 34 m deep, the mapped one 23 m, so the front itself was only 3.5 to 5 m back.
- **Changed**: `lotte.js` (tower, podium and portico 4.5 m nearer the road; fountain ring 2.4 m nearer; hedges, flags, palms and pots cleared from the ring), `lotteParts.js` (the pool wing stays where it was; windows on the newly bare end wall), `lotteGarden.js` (back garden moves with the tower), `forecourtLife.js` (cars, staff, guests).
- **Now**: tower front and canopy edge each within about 1 m of the map line.
- **Checked**: `npm run check` redroad, melinhfront, marina, drone in three lights: no console errors, 11 to 28 fps, no stalls this time. 10 walking routes at Lotte clear, and the test stops at the podium wall. Lotte looked at by day, sunset and night; Le Meridien and The Nexus fronts at sunset.
- **Left**: along the road our canopy is about 22 m north of the mapped one (z 70 against 92), because the pool garden stands there. Renaissance: the river side of its plot slants about 23 degrees, a square tower cannot fit; it stands clear of the road.

## 2026-12-24 (7): the blocks round the statue square
- **Reference**: Google satellite and street map of Công trường Mê Linh (packed low houses behind the Hilton and across Mạc Thị Bưởi, no lawn in the streets), map outlines laid over a true plan of our city.
- **Positions**: Hilton, Melinh Point, Hotel Grand Saigon and the statue stand on their mapped plots. Vietcombank Tower turned to the statue, one back corner about 6 m outside; the Renaissance about 3 m outside at one corner. No landmark was moved.
- **Changed**: `museumBlock.js` (second part 'square': rows of narrow houses set out along Mạc Thị Bưởi, Đồng Khởi, Hồ Huấn Nghiệp and Phan Văn Đạt, plus the mapped corner beside Vietcombank), `d1streets.js` (paving, kerbs and lane lines carried south to beyond the Majestic and west to x -700; it was grass), `far.js`.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in three lights: no console errors, 14 to 26 fps. 12 walking routes clear, a walk into a house stops. Streets looked at by day, Đồng Khởi at night.
- **Own design**: the houses (sizes, colours, shops).
- **Weak**: shop fronts are plain and dark at night; the wide paving round Hotel Grand Saigon and behind Vietcombank is bare; the far blocks past Đông Du are simple boxes with open paving.

## 2026-12-24 (8): bridge to statue finished, the harbour front, the bike jump over the bridge fence
- **Reference**: Bến Bạch Đằng waterbus station photos on Bing Images (jackfruitadventure.com aerial, saigon-scene.com, bachhoaxanh.com): pale paved wharf, round planters with flags, white tents.
- **Bike jump** (`player.js`, `besideFence`): the vault needed the nose pointing at the fence, but riding into a fence turns the bike along it or knocks it back. A jump close to the fence now turns to that side by itself. Ridden with the keys: main bridge 10 of 10 over land; ramp 18 of 22 over (misses: top left where the main deck is alongside, and three tries on the left side at the lower end). The river part still keeps you on.
- **Harbour front** (`bachdang.js`, `player.js`): the wharf platform counted as river, so nobody could walk on it: opened. Stone border, diamonds, three planters with timber seats. The lawns' grass picture never showed (no uv): now `grainGround`.
- **Statue lawn** (`cornerGarden`): long flower beds along the slanting kerb, benches; three trees that stood on the road moved to the lawn.
- **Shops** (`museumBlock.js`): lit windows with goods, doors, awnings, plain-word signs. **Hotel Grand Saigon** (`melinhhotels.js`, `hotelBack.js`): glazed doors in the arches, planters. The two cream hotels (`circletowers.js`): windows on the blank ends, lit at night. Tree beds on the bare paving. **Ramp piers** (`bridge.js`): hazard bands. **River road** (`riverwalk.js`): the green strip between kerb and asphalt filled.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in three lights: no console errors, 12 to 18 fps (before the last small change to the wharf floor; melinhfront by day again after it). 9 walking routes and the wharf clear; planters and edge stop you.
- **Own design**: shop fronts and names, statue lawn beds, wharf seats and paving pattern, tree beds, planters.
- **Weak**: the paving south-west of Đồng Khởi is still plain; some shop fronts are closed shutters; far blocks are simple boxes.

## 2026-12-24 (9): final pass, under the bridge to the Renaissance hotel and its river front
- **Looked at by day**: under the bridge, Le Méridien, The Nexus, Lotte, The Landmark, museum, barracks, red coffee shop, Renaissance (front, road side), Bạch Đằng park, river walk in three places. Night: flower tower, Renaissance, shops, park.
- **Flower towers** (`flowerTotem.js`, new; used in `bachdang.js` and `bdpark.js`): the user found them weak (balls for petals, green box). Rebuilt: smooth blue ribbon, white band with gold lines, slatted gold ring, open double blossoms with stamens, fan of rods, planted stone foot. Reference: the shape was already from Street View; blossoms, ring and planted foot follow Tết street decorations in HCMC (baomoi.com, tuoitre.vn on Bing Images). No close photo of this tower was found.
- **Shops** (`facades.js`): black panes under the yellow and blue blocks beside the Renaissance (and every such shop near the camera) now show four painted interiors, with a door, and glow at night.
- **Small**: leafy plants for the crude green cones in the café terrace boxes (`bachdang.js`); a pair of bins under a roof for the green box in the park (`bdpark.js`).
- **Checked**: melinhfront, redroad, marina, drone in three lights: no console errors, 13 to 24 fps, drone about 32.4M triangles (as before). Routes walked: park entrance, tower and bins, park river walk, gate lawn, wharf, river walk from Lotte to the statue lawn.
- **Own design**: tower details, shop interiors.
- **Weak**: far blocks are simple boxes; Renaissance has a corner about 3 m outside its plot; shop interiors are painted pictures, four kinds repeated.

## 2026-12-24 (10): vehicles, riders and the dogs rebuilt (user: "make better our cars and vehicle and human")
- **Reference**: Bing Images result pages (Saigon Vinasun/Toyota Vios taxis, compact electric SUVs at Saigon street corners, the lime and black electric city buses). Thumbnails only, seen in the results page; no single photo was opened large. No maker's badge or name is used. The lorry is from general knowledge.
- **New** `carbody.js`: `skin()` wraps one welded wall round the plan outline (true wheel arches, lamps, grilles and door gaps laid on it as patches), `glasshouse()` builds the cabin.
- **Changed**: `cars.js` (sedan, SUV, wheels with rim, disc and split spokes; about 20,000 triangles, was 25,000), `vehicles.js` (city bus with roof housings, two doors, lit saloon with seats and passengers' shapes at night; lorry cab), `vespa.js` (slim headset, flared bars), `people.js` (`gripHands()`: riders lean in, hands close on the grips; thinner helmet peak, rim, slots), `dog.js` and `dogMoves.js` (the traffic dogs use the same retriever model as yours, and move), `life.js`.
- **Traffic**: vehicles with different speeds shared lanes on the bridge and drove through each other. Each lane now has one speed (`deckLane`), and `keepApart()` spaces the bikes. Scan in the game: 407 vehicles, 0 touching, three times over 12 s.
- **Checked**: `npm run check` melinhfront, redroad, marina, drone in day, sunset and night: no console errors, 12-23 fps headless, drone 33.3-33.7M triangles (32.2-32.9M before), melinhfront about 17.9M (16.1M before). Far copies measured: cars 4,200-4,400 triangles, bus 3,800, lorry 3,300. Close-ups in the city: sedan and SUV day, bus day and night, Vespa rider day and sunset, taxi sunset, sedan and SUV night, Grab bike and dog bike day. The lorry was seen close only on the studio page. Play mode: riding a few metres on the bike works.
- **Own design**: car, bus and lorry details; the shapes in the bus windows; the dogs' coat colours.
- **Still weak**: car windows are dark, with no driver or seats; the red sightseeing bus and the food truck were not changed; people on foot are the same models as before; the dogs in traffic all move their heads in time with each other.

## 2026-12-24 (11): Vietcombank Tower and the ground behind and beside it, pets on the bikes, see-through vehicle glass
- **Reference**: Google satellite (2026) at the square, compared with the stored OSM outlines in a plan picture; Bing Images for Vietcombank Tower, Hilton Saigon from the air, Annam Gourmet on Hai Bà Trưng, and dogs on Saigon motorbikes (big dogs sitting close behind the rider, many with a helmet). Photo pages were seen as result pictures, not opened one by one.
- **Wrong before**: Vietcombank Tower turned about 5 degrees too far, one back corner 6-7 m outside its plot; three loose houses behind it where the real tower has planting; a row of houses beside the Hilton where the hotel's lower back wing stands; the lot across Hai Bà Trưng empty behind a hoarding (Street View 2024) where the 2026 satellite shows a wide low building; an 8-storey block from the old map data in that same lot.
- **Changed**: `circletowers.js` (VCB x -431, z 476, turn 1.10 rad; tapered back wing; shorter forecourt; `inVcbFront` keeps street trees off the drive), new `squareBack.js` (Hilton back wing, corner court, tower garden), `melinhsite.js` (rewritten: market building with metal roof, small park; the hoarding yard is gone), `museumBlock.js` (houses keep clear of the wing), `far.js`, `d1streets.js`.
- **Pets**: `dog.js` (`dogGear`: helmet, chin strap, harness with handle; bigger, closer to the rider; seat cushion), `dogMoves.js` (four minds, so traffic dogs move differently; what they wear moves with them), `life.js`, `player.js` (your dog too).
- **Vehicles**: new `cabinglass.js` (seats, wheel and driver seen through dark glass, worked out per pixel, no extra triangles), used by cars, taxis, SUVs, the lorry, the food truck and the sightseeing bus.
- **Renaissance hotel** (`renaissance.js`, `circletowers.js`): the satellite view shows a long tower whose wide face runs along Tôn Đức Thắng; ours was turned about 22 degrees away from the road. Now turn 1.5 rad at (-351.5, 627.2), 33 x 20 m, with a lower wing on the Ngô Đức Kế side filling the wedge plot, and a pool terrace on the wing's roof. Own design: the wing's height, its windows and the pool terrace (the real pool is on the north end of the roof).
- **Melinh Point** (`melinhsquare.js`): its corner stood on the edge of Ngô Đức Kế. Now (-403, 610), turn 2.42, 0.92 of its old width, inside its plot within a few metres. Painted shops behind the glass replace blank beige boards, leafy planters replace smooth balls, no street tree before the doors. It could be walked through: `towerWalls()` now lists the walls of the Renaissance, Melinh Point and Vietcombank Tower.
- **Harbour**: palm trunks (`plants.js oilPalm`) have leaf-base stubs instead of square chips; the clipped hedge has leaves on top instead of balls (`bachdang.js`). A green sliver between two paving areas closed (`d1streets.js`).
- **Looked at**: Renaissance, Melinh Point and Vietcombank in day, sunset and night; the statue square and harbour by day and night; market, Hilton wing and park by day and night (park also sunset). Walked: hotel pavements, doors, crossing, river path, statue lawn, wharf; the walls stop you.
- **Still weak**: Hilton back wing and market fronts are plain; shop pictures repeat; Melinh Point's south corner and one Renaissance cornice reach a little over their plots.
- **Melinh Point front, second pass** (`melinhsquare.js`, `circletowers.js`): matched to photos on propertyplus.vn (straight front), odinland.com and guland.vn (corners), meoffice.vn (evening), found with Bing Images. Now an open arcade 4 m deep on brown granite piers, a recessed entrance with canopy, screen wall and stairs, smooth terracotta panels in the side arches, hanging signs in black frames, a pale clock face, mauve and beige granite, black planters in pairs. The long sides have a row of four cream arches over shops (they were tall glass arches). `PIERS` are solid and the arcade can be walked into. Own design: the shops behind the glass, their names on the long sides (CÀ PHÊ, NHÀ SÁCH, HOA TƯƠI), the picture on the screen. Seen day, sunset, night.
- **Final look at the other fronts and the harbour walk** (no new reference photos opened for these fixes): The Myst had a blank low house standing before its doors, now kept clear (`museumBlock.js`); The Myst, Hotel Grand Saigon and Vietcombank Tower had blank boards or black panes behind their doors, now painted lit interiors (`melinhhotels.js`, `circletowers.js`, sharing `shopPane` from `melinhsquare.js`); Grand Saigon's name board no longer crosses its windows, and loose panes above its arches are gone. Night: the Hilton letters were blown out (`hilton.js`, 1.3 to 0.55); pink and over-bright windows on Vietcombank, The Myst and Grand Saigon are now warm only.
- **Harbour** (`bachdang.js`): the stone path from the crossing used to end in the lawn, it now runs to the white arcade; the café's dark north wall is a framed, lit window with a flower box; the motorbike park sign has words on both sides.
- **Walked**: gate path to the arcade, café end, The Myst, Vietcombank pavement and up to the doors, Grand Saigon front: open.
- **Own design**: those interiors, the path's line and the café end.
- **Full check**: melinhfront, redroad, marina, drone in day, sunset and night: no console errors, 4-13 fps headless with the Mac very busy, 18-21M triangles (drone 33-34M). The drone at sunset gave 0 fps and 40M once; run again alone: 8 fps, 32.6M.

## 2026-12-24 (12) River road south of the Renaissance: four buildings on their plots, the Majestic park, the foot of Nguyễn Huệ
**References (looked at in the browser):** the user's massing picture of Mê Linh square (Homedy): our order and positions match; it shows an older two-slab Vietcombank, the built tower is the straight one, so nothing was changed. Google satellite 2026 (pins tell which name stands on which plot). Majestic: thevendry.com, majesticsaigon.com. Riverside Hotel: app.vntrip.vn, booking.com. RuNam corner: tphcm.chinhphu.vn, runamdor.com.vn. Liberty Central: app.starinnsuitesandretreat.com, bevivu.com, agoda.com. Nguyễn Huệ: toptphochiminhaz.com, vienmaytinh.com, vietnamevisa.com.
**Before:** two identical cream bars ("Grand" and "Majestic") stood at an angle across their plots; blue generic glass blocks stood where Liberty Central and the Riverside Hotel are; the park and the walking street were bare paving.
**Changed:**
- `cornerHotels.js` (new): Hotel Majestic (ring 130), RuNam corner block (129), Riverside Hotel (126), Liberty Central (1003), each on its mapped ring; walls solid for the player (`cornerWalls`), generic blocks skipped (`inCornerRow`). `colonial()` removed from `circletowers.js`.
- `nguyenHue.js` (new): the park behind the Majestic (outline from the satellite; replaces `majesticPark` in `bachdang.js`) and the walking street from the river to Ngô Đức Kế: stone pattern, 12 raised flower beds, seats, lamps, round flower island.
- `roadlight.js`: a lamp stood in the Riverside Hotel's canopy, moved 5.5 m. `circletowers.js inMelinhDoors`: no street trees under the two hotel canopies. `forecourtLife.js`: walkers, people on seats, doormen. `carpet.js`: grass blades in the park.
**Mistake corrected on the way:** the Riverside Hotel was first built on the corner plot; the satellite pin shows it one plot north, the corner is the RuNam block.
**Checked:** day, sunset and night photos of the Majestic; day and night of the row and the walking street; park at sunset; walk routes along the river road pavement, both sides of Đồng Khởi, the Majestic front, the walking street and the park.
**My own design:** the Đồng Khởi sides, court walls, Majestic roof terrace, shop interiors, bed layout, stone pattern, lotus bowls. **Real names on signs:** Hotel Majestic, Riverside Hotel, RuNam, Liberty Central.
**Still weak:** flat roofs of the Majestic and the RuNam block; the walking street further inland than Ngô Đức Kế is bare; blue generic blocks behind the park; the south end of the river road towards Hàm Nghi not looked at closely yet.

## 2026-12-24 (13) River road from Nguyễn Huệ to Hàm Nghi, and Nguyễn Huệ inland
**References looked at:** Google satellite (Hàm Nghi, Nguyễn Huệ); Customs House photos on tienphong.vn and hanoidep.vn; IFC One Saigon on meoffice.vn, saigonoffice.com.vn, odinland.com, thuviennhadat; metro entrance on giaoducthudo and jamlos; Nguyễn Huệ on sacotravel.com and dienmaycholon.com.
**What was wrong:** the frontage was generic blue glass blocks; two apartment blocks stood in the middle of the walking street (map outlines 228 and 229 are the metro entrances); Nguyễn Huệ inland was bare paving; the ground round 34 Tôn Đức Thắng was grass.
**Changed**
- `src/city/harbourCorner.js` (new): Customs House (ring 241), office tower (676), white and green tower (538), IFC One Saigon (215/1040, 192 m to the roof), nine low blocks on mapped plots, forecourt beds, trees and benches. Walls and skipped map blocks through `harbourWalls` / `inHarbourCorner` in circletowers.js.
- `src/city/nguyenHue.js`: promenade carried on to a = 50 in stretches between the crossings, tree row along each kerb, `metroEntrances()`, `streetShops()` (shop fronts on the plain blocks facing Nguyễn Huệ and Đồng Khởi, called from far.js).
- `cornerHotels.js`: helpers exported, empty shop list guarded. `d1streets.js`: paving round IFC. `forecourtLife.js`: walkers and sitters.
**Traps:** `lightWindows(glassMaterial())` draws nothing at all: glassMaterial already lights its rooms, use it alone.
**Own design:** the low blocks, all shop names, bed layouts, office tower backs, metro entrance size.
**Still weak:** apartment blocks above the shops are plain; Hàm Nghi further west is plain; IFC is stiffer than the real round tower because the mapped plan is a rounded triangle.

## 2026-12-24 (14) Hàm Nghi to Hồ Tùng Mậu, upper floors above the shops, a rounder IFC
**Area limit:** District 1 river side from under Ba Son bridge to Hàm Nghi, ending at the Hồ Tùng Mậu crossing and the shophouses just past it.
**References looked at:** Google satellite 2026 (two rows of trees on Hàm Nghi, Như Lan pin at the Hồ Tùng Mậu corner); street photos in Bing Images from maisonoffice.vn, laodong.vn and a street photo of Như Lan (red board, red awnings, parasols).
**Changed**
- `src/city/hamNghi.js` (new): planted strip between the through lanes and the north side lane, parked bikes, Như Lan parasols, tables and stools. `harbourJunction.js`: the bare kerb and one lane line on that side removed.
- `src/city/harbourCorner.js`: Như Lan corner block and seven shophouses (`MID` rows), IFC tower above the podium drawn on a rounder plan (`ROUND`); the podium keeps the mapped plan.
- `src/city/upperFronts.js` (new), called from `streetShops` in `nguyenHue.js`: real upper floors on the mapped blocks facing Nguyễn Huệ, Đồng Khởi, Hàm Nghi, Hải Triều and Hồ Tùng Mậu.
- `d1streets.js`: paving instead of grass south of Hàm Nghi. `forecourtLife.js`: guests at Như Lan, walkers on Hải Triều and by the shophouses.
**Checked:** new places by day, sunset and night (south side by day only); nine walk routes clear.
**Own design:** the Như Lan building above its awnings, the shophouses, all wall colours and balconies, flowers in the strip.
**Still weak:** plain end walls on the south side; Hàm Nghi is empty west of the shophouses; painted shop rooms repeat; flat roofs; Hilton back wing and market front.

**Full check:** melinhfront, redroad, marina, drone in day, sunset, night: no console errors, 7 to 16 fps headless, drone 33.1 to 34.5M triangles.

## 2026-12-24 (15) Bitexco clear again: Treasury and Times Square on their real plots; night check of District 1
**What was wrong:** the two 145 m slabs in front of Bitexco were Times Square on the wrong plot (map ring 541). That plot is the City Treasury, a low building. Found by the user.
**References looked at:** Google satellite and pins; Treasury photos on thanhnien.vn and hochiminhcity.eregulations.org; Times Square on maisonoffice.vn, cbrevietnam.com, saigonoffice.com.vn, propertyplus.vn.
**Changed**
- `src/city/treasury.js` (new): `treasury()` on ring 541 (44 m deep, map 49 m, to leave a lane beside Bitexco's entrance), `timesSquare()` on ring 54 (158 m, V cut, dark base, gold shell). `circletowers.js`: slabs and the unused `tower()` removed, walls and skips updated. `far.js`: ring 196 on Hai Trieu lowered to 5 floors.
- Plain spots: `upperFronts.js` end walls (floor lines, shutters, shop shutters, doors); `squareBack.js` Hilton back wing (timber screens, planted ledges); `melinhsite.js` market awnings; `cornerHotels.js roofDress()` / `hotelRoofs()` on the Majestic, RuNam and Times Square base; `melinhsquare.js` four painted shops instead of two.
- Night: `look.js` leaves the fireworks out of the glass reflections (a burst frozen in the picture stayed on Vietcombank and the Majestic as a white flare); `marina.js glassMaterial` had lost the limit on the moon's glint; `plants.js` leaves are deeper after dark, not lime.
**Own design:** Treasury sides and courts, Times Square's depth and Dong Khoi side, end wall shutters, roof furniture, Hilton back wing. Floors of ring 196 are a guess.
**Still weak:** four painted shops still repeat along a long street; Times Square's tower has no close detail above the base.

**Full check:** melinhfront, redroad, marina, drone in day, sunset, night: no console errors, 6 to 14 fps headless (busy Mac), drone 33.5 to 34.3M triangles. Lane behind the Treasury and its front walked, both clear.

## 2026-12-24 (16): the river islet and its two guardian lions
**Asked:** check and polish the island in the middle of the river, and its statues. (The islet is not a real place; it frames the postcard view.)
**References (looked at, not copied):** Bing Images pages for Vietnamese stone nghê (thaiduy.com, Yên Bái Stone, Đức Toàn) and marble guardian lions (Linh Ứng pagoda, Đà Nẵng; Long Khánh). Seen: ears not horns, heavy frowning brow, open mouth with fangs, snail curls in rows over the whole mane, toes, scrolls on shoulder and haunch, belly folds, collar with a bell, lotus or scroll plinth.
**Lions (`tools/nghe.py`, `public/models/nghe.glb`, 34.6k triangles each, was 21.2k):** re-sculpted in Blender with the points above; soft fold shadows stored in the vertex colours.
**Island (`src/city/postcard.js`):** `walkway()` cut stone slabs on grit with pebbles from the landing to the pavilion (`built()` keeps grass and flowers off); lotus-petal plinths; stone garden lanterns with a round window instead of the Japanese type; five low lamps; the stick trees replaced by city shade trees and frangipani; calmer greens and bark; lions lit from below at night.
`src/pond/environment.js`: `tree(dens, small)` can leave out the small trees; the pond itself is unchanged.
**Own design:** path line, lantern, plinth, planting, lighting.
**Still weak:** the smooth green boulders, the big tree's flat leaves close up, the plain lawn in the middle.
**Checked:** postcard, melinhfront, marina, drone in day, sunset, night: no console errors, 6 to 16 fps headless (busy Mac), drone 33.2 to 34.3M triangles (33.5 to 34.3M before). Island close-ups seen in all three lights.

## 2026-12-24 (17): the District 1 skyline from across the river, at night, matched to photos
**Asked:** remaining weak things in D1 and its river front, and the night view from the Thủ Thiêm side to match the real buildings.
**References looked at:** Pexels "Vibrant Night Skyline of Ho Chi Minh City", Alamy (28 Dec 2025, with Ba Son bridge), dreamstime (Vietcombank crown close up, front and corner), maisonoffice.vn, a TikTok night view of Vietcombank Tower, laodong.vn and infocanho.com (Marina side), meoffice.vn (Le Méridien at dusk), tragodi.com (Lotte at night). Reference only.
**What was wrong:** every glass tower had the same scattered dots of light; Vietcombank's crown was centred with a spire in the middle; Bitexco ended in an even cone; the Hilton glowed blue; Lotte and the river-road fronts were unlit; the night river was bright teal.
**Changed**
- `paint.js`: `floorLight()` (runs of lit offices floor by floor plus a line of light at every slab; colours and amounts per tower) and `floodlit()` (a pale wall lit from its foot). `marina.js` `glassMaterial(calm, quiet, runs)`.
- `circletowers.js`: Vietcombank's steps now fall away to the back, mast at the front edge, white-washed steps, gold front bays on the top two, lit central strip. Bitexco's crown is cut by one slanting plane from about 150 m to the tip, edges lit, helipad turned down-river; the mall keeps its line. Sunwah: office runs.
- `hilton.js` gold line per floor, warm rooms. `treasury.js` Times Square gold uprights and teal office runs. `lotteParts.js`, `cornerHotels.js`, `renaissance.js` floodlit walls. `lemeridien.js` warm office runs. `nexus.js` white lines up the corners and bays (not over the flag screen).
- `water.js`: the river is deep ink after dark and mirrors the city more; day and sunset unchanged.
- `bachdang.js`: light pools on the wharf opposite the statue. `postcard.js`, `pond/environment.js`: the island's boulders have split faces instead of smooth balls. `streets.js`: no pavement tree inside a mapped building.
**Own design / guesses:** which offices are lit, exact step depths and the angle of Bitexco's cut (judged from photos, not measured).
**Still weak:** two street trees and a lamp stand unseen inside the hollow Customs House (source not found); painted shop interiors repeat; the island's big tree has flat leaves close up; the blocks behind the river front still use simple window lights.
**Checked:** skyline from four river cameras at night, three at sunset, one by day; Bitexco and Vietcombank crowns by day and night. melinhfront, redroad, marina, drone in day, sunset, night: no console errors, 2 to 11 fps headless on a busy Mac (the 2 was drone at sunset, run again alone afterwards), drone 33.5 to 34.4M triangles (33.5 to 34.3M before).

## 2026-12-24 (18): District 1 weak spots: shop rooms, far window lights, island leaves, hidden trees, Majestic park walls, corner roofs
**Reference:** no new photos this round; the changes repair earlier work built from the photos named in the entries above.
**Changed**
- `melinhsquare.js` `shopMaterial()`: twelve painted rooms (4 x 3) instead of four; new are a bakery, restaurant, flower shop, bookshop, lamp shop, gallery, barber and tea room. `facades.js` uses the same twelve for ordinary shops, four per city tile (same number of draws).
- `paint.js` `lightWindows` 'far': each room has its own lamp colour and brightness, some curtains half drawn, a lit stairwell now and then. `facades.js` glass: warm lamps only, the white ones flared.
- `pond/environment.js` `leaves(..., deep)`: folded sprays shaded by the way they face, light through the leaf; the small trees keep the old leaves.
- `treefix.js`: thirteen street trees inside buildings (two in the Customs House) and one planted twice are switched off. `circletowers.js`: a tree by Vietcombank stood on the road, moved to the pavement.
- `cornerHotels.js` `backs()`: the plain walls on the Majestic park have shutters, arched ground-floor windows, doors and corner stones. `harbourCorner.js`: roofs of the low blocks have pavers, planters, plant and a stepped top floor with windows; soil beds with flowers round seven street trees.
**Own design:** all of the above rooms, walls, roofs and beds.
**Checked:** tree and post scan of the river front (Ba Son bridge to Hàm Nghi); nothing is left at the two Customs House spots or on the road by Vietcombank. Looked along the whole front from above by day, and at the Majestic park in day, sunset and night. Seven walking routes: six clear; the seventh was drawn through the park's planting and stopped there, the real path beside it is clear. melinhfront, redroad, marina, drone in three lights: no console errors, 6 to 13 fps headless on a busy Mac; melinhfront at night read 0 fps once and 10 when run alone. Drone 33.3 to 34.8M triangles (33.5 to 34.4 before).
**Still weak:** the Majestic's upper walls to the park are plain between the windows; roof planters are simple round bushes; the old trees elsewhere keep the flat leaves.

## 2026-12-24 (19): District 1 river front at eye height: Majestic back walls, leafy planters, tree beds, lawn layering
**Reference:** no new photos; faults found by walking the front at eye height (north half at sunset, south half at night) and from ray tests.
**Changed**
- `cornerHotels.js`: new `tuft()` (a leafy plant called like `box()`, about 30 triangles) replaces the green blocks and balls in the planters of RuNam, the Majestic terrace, the low blocks and the roofs. `backs()`: pilasters, a cornice, wall lamps and climbing bougainvillea. The blank brown panels among the RuNam shops are house doors.
- `streets.js` / `far.js`: the older street trees of District 1 on paving stand in square soil beds turned to the street (`treePits`), as the newer ones did.
- `far.js`: the mapped lawns drew behind the city paving when seen from the pavement (same height, weaker offset); they now draw in front. This shows the lawn beside the Majestic park again, so five of the seven flower beds of entry 18 were taken out (`harbourCorner.js`).
- `forecourtLife.js`: the Riverside Hotel doorman stood on the road; he and the one at Liberty Central stand by their doors.
**Own design:** the climbers, pilasters, doors and planting.
**Checked:** the front at eye height, north half at sunset and night, south half at sunset and night, by day from the check pictures and close-ups of what changed. Walks: park paving, park to court and both sides of the lamp post at the Riverside Hotel are clear (a straight line along that pavement runs into the lamp). melinhfront, redroad, marina, drone in three lights: no console errors, 9 to 18 fps headless; drone 33.4 to 34.3M triangles (33.3 to 34.8 before).
**Still weak:** Lotte's entrance is about 22 m north of the real one; the low blocks between the Majestic and Hàm Nghi are not from photos; the small grass triangle by the Customs House is plain.

## 2026-12-24 (20): District 1 front buildings scored and the weakest rebuilt; gold floodlights at night
**Reference (looked at on Bing Images):** hanoidep.vn (Customs House with the blue tower and the teal one behind), dtex.vn (Renaissance from the river), benthanhgroup.com and booking.com (Renaissance and Lotte at night), bevivu.com and libertycentralsaigon.com (Liberty Central). Every front building was photographed from the river by day and scored; these were the lowest.
**Changed**
- `harbourCorner.js`: `office()` rebuilt: cream corner piers that stand above the roof, strips of blue glass, a grey frame like an upturned U round a deep glass band, small white ledges, a round emblem (no real crest), a raked louvre screen and mast; light lines at night. The teal tower uses the same parts in white. `tiledRoof()`: courses of clay tiles and ridge tiles on the Customs House.
- `renaissance.js`: wide three-pane teal windows between cream bands (`PITCH`, `ROOM`), a row of small square windows, a sloping crest with the R on both long sides; warmer cream.
- `cornerHotels.js`: Liberty Central's blank side walls are white panels with joints, a strip of landing windows and a lit edge.
- `facades.js`: the plain blue glass blocks get one of four dresses (`DRESS`, `dressFront`): white fins, a stone grid, bronze piers with planted ledges, or pale slabs. The bright blue low house is a soft grey-blue.
- Night: the flood lights of Lotte, the Renaissance, the Majestic row and the Customs House are gold instead of salmon; The Landmark's frame is lit.
**Own design:** the four dresses, the panel joints, the light lines, the back and top of the office towers.

## 2026-12-24 (21): Melinh Point on its whole plot, the friendship ring and ASEAN flags, roofs from Liberty Central to the Majestic
**Reference:** the owner's Street View (April 2026) of Melinh Point's front and side and of the flag row; Google pin 10.771807, 106.7065754; satellite view; photos on tuoitre.vn, nguoiquansat.vn, vietnamtourism.gov.vn, thoibaonganhang.vn (the ring); OSM building 124 (Melinh Point).
**Changed**
- `melinhsquare.js` / `circletowers.js`: Melinh Point was a 29 m square block with blank paving before and behind it. It now fills its mapped plot (about 49 m deep): the front stands nearer the square, five arches along each side, a lower rear wing with a roof garden back to Hotel Grand Saigon, a detailed tower roof. `MELINH` holds the sizes; the walls for the player follow. The name board is silver-grey as in the photo; motorbikes stand along the side.
- `friendship.js` (new): the bronze ring (one band with a half turn, a coloured star at its foot) on a steel disc with city plates and water lines; eleven waving flags on a red granite plinth in the order of the photo. Called from `bachdang.js`; the ring's round terrace is kept free of grass (`carpet.js`), trees, two planters and lamps.
- `bachdang.js`: the plaza of Pier 3 was hidden by the park lawn seen from a distance (a side effect of entry 19); it now draws in front (`OVER_LAWN`).
- `cornerHotels.js`: the Riverside Hotel's flat red slab is a hipped roof of clay tiles; the blank boxes on two roofs are stair houses with doors, louvres and tanks (`stairHouse`).
**Own design:** Melinh Point's rear wing, roof garden and side shops; the round terrace and its lights; which cities the plates name; the hedge and flowers by the flags. The ring stands about 7 m north of the pin, so the way to Pier 3 stays open.
**Checked:** melinhfront, redroad, marina, drone in day, sunset and night: no console errors, 12 to 22 fps headless; drone 33.96 to 34.70M triangles. Close up: Melinh Point's front by day and night, side, lane and back by day; the ring in three lights; the flags by day and night; Liberty Central to the Majestic by day and partly at sunset. Walks round Melinh Point, the ring and the flags are clear; one line on the road side of the flags ran into a lamp post, both sides of it are clear. The shop names on Melinh Point were matched to their rooms after the full check (one more look by day).
**Still weak:** the gangway of Pier 3 cannot be walked; Melinh Point's plinth is a plain rectangle, the real plot narrows at the front.

## 2026-12-24 (22): night view of the south edge, new fireworks, Pier 3 gangway
Asked: finish the remaining things, the night view at the edge buildings and opposite the flags; then (Street View picture of IFC One Saigon, Bitexco, the Customs tower) make these towers, what stands behind and the fireworks more beautiful than real.
References: the user's Street View picture (Apr 2026) and link; Bing Images: IFC One Saigon at night (pexels.com, canhohcmcaocap.com), Customs tower and flags (istockphoto.com, 24h.com.vn, thanhnien.vn), New Year fireworks over the river (ltctravel.vn).
- `towerlight.js` (new): four colours drifting slowly up a tower. IFC One Saigon gold, rose, violet, teal; Bitexco's floor lines ice, azure, violet, with a warm spiral seam and rings under the helipad.
- `fireworks.js` (new, replaces the old dots in `marina.js`): stars with tails drawn on the graphics card; peony, golden willow, ring, palm; salvos in matching colours. Sites: Marina barges and roof, two river sites by Bạch Đằng, one behind Bitexco (`circletowers.js`). There are no barge models at the two new river sites.
- IFC base: lit cafés and lobby, lit louvres. Office towers behind the Customs House: gold piers. Mid blocks, far blocks, `facades.js` and `upperFronts.js` walls: warm street light after dark (`floodlit`; its shader no longer declares `uNight` twice).
- Pier 3 gangway walkable down to the pontoon (`layout.js`). Melinh Point widens towards the back (`melinhWide`). Smooth park path (`bachdang.js`).
Own design: the light colours, the fireworks, the cafés. The real IFC One Saigon is unfinished in the April 2026 picture; ours is shown complete.
Looked at: night (river, street, Bitexco, Marina), day (street, lobby, flags, Melinh Point), sunset (river, lobby). Walk test: 7 routes clear, repeated at the end. Full check (melinhfront, redroad, marina, drone x 3 lights): no console errors, 9 to 21 fps headless.
Fixed on the way: the far blocks' walls had vanished (floating roofs) when `floodlit` was put over `lightWindows`: `uNight` was declared twice.
Weak: Bitexco reads more white than coloured from far away.

## 2026-12-24 (23): firework barges, Bitexco's colours, the speed ferry terminal
Asked: do the remaining things. Reference: my earlier barge photos (TurboSquid, Dredge Brokers, Flickr mortar racks) and the user's Street View of the terminal (Jun 2024); no new photos looked up.
- `barges.js` (new): the launch barge moved out of `marina.js`; two more at (-150, 900) and (-170, 1010), under the Bạch Đằng show (`circletowers.js`).
- Bitexco: floor lines 0.4 to 0.75 m high, deeper azure, blue, violet and teal, so the colour reads from Thủ Thiêm.
- `bachdang.js` `speedTerminal`: river windows, ticket windows and counter bays show lit rooms (`shopPane`) instead of blank or black panels; timber slats and an eave light on the river side; both ends of the hall closed with a lit window.
- `layout.js` `pierFloor`: the passage through the terminal, its gangway and pontoon are walkable.
Own design: the rooms, slats and closed ends of the terminal.
- `bdpark.js`: a guest stood in the middle of the terminal doorway and blocked it; moved to the ticket counter.
Checked: full check (melinhfront, redroad, marina, drone x 3 lights) no console errors, 10 to 20 fps headless; terminal looked at by day and night, not close up at sunset; walks: promenade, in through the terminal to the pontoon, and back.
Weak: the terminal's passage walls are plain; Lotte's entrance is still about 22 m north of the real one.

## 2026-12-24 (24): Lotte on its real entrance, the Hải Triều corner from photos, the ferry terminal's passage
References: OSM outlines and service roads (bason.json) put in Lotte's own frame; Google satellite; Lotte front photos (lottesaigon.com, the hotel's Facebook page) and pool photos (agoda.com) through Bing Images; Hải Triều street photos on batdongsan.com.vn, cchouse.vn, nhatrungtam.com.
- **Lotte** (`lotteCourt.js` new; `lotte.js`, `lotteParts.js`, `lotteGarden.js`, `lottePool.js`, `hotelBack.js`, `forecourtLife.js`): tower, podium and back front moved 22 m down the road (local z 70 -> 92). The wing is 10.6 m wide instead of 30 m. The front follows the map: drive in from the road at local z 74.6, under the portico, out to the south side street; crescent pool; open lawn; flagpoles at the south end; low north pavilion. The swimming pool garden, unchanged in design, turned a quarter and stands behind the hotel; the round fountain has a small court beside it. `lotteLawn` moved to `lotteCourt.js`. The four invented lawns behind the hotel are gone, and the tree beds inside the pool garden.
- **Hải Triều corner** (`haiTrieu.js` new; `harbourCorner.js`): two matching blocks replaced by a red Thai-style corner house, a pale grey six-floor block, twelve narrow houses and one yard block, on the same mapped outlines.
- **Ferry terminal passage** (`bachdang.js`): timber slats, a rail, two benches, a river-line picture and a sea picture.
Own design: jets in the crescent, the pavilion's windows, the fountain court, the narrow houses' order, colours and words, the two pictures.
Still weak: the other low blocks between Nguyễn Huệ and Hàm Nghi are still my own design; plain side walls show above the lower narrow houses.
Checked: melinhfront, redroad, marina, drone in day, sunset, night: no console errors, 11-21 fps headless. Twelve walks clear; on Lotte's pavement a street tree stands in the middle, both sides pass.

## 2026-12-24 (25): real towers at Nguyễn Huệ, Hotel Grand Saigon rebuilt, District 1 and 2 weak-3D round
**References (looked at in the browser, nothing downloaded):** Harbour View Tower and 19-25 Nguyễn Huệ (maisonoffice.vn, officesaigon.vn, galaxyoffice.vn, meoffice.vn, thanhnien.vn), Vinatex Tower (Google Maps pin 10.7729102, 106.7052853), Hotel Grand Saigon (booking.com, historichotelsthenandnow.com, pexels.com, famoushotels.org, hotelgrandsaigon.com), Starbucks Waterbus (cafef.vn, kenh14.vn, caubason.com), Google satellite.
**Changed**
- `hueTowers.js` (new): Harbour View Tower (OSM 240), the green glass no. 19-25 (155), the white block (206), Vinatex Tower (181 + 182). They replace four of my own repeated blocks in `harbourCorner.js` MID. TEAL (538) is 36 m, not 62 m: the photo it came from shows no. 19-25; its real height is a guess.
- `haiTrieu.js`: the corner of Nguyễn Huệ belongs to Harbour View Tower, so the red house now stands first in the row (its plot is a guess) and the pale grey block is gone. Side walls above lower neighbours have windows, shutters, floor lines, a pipe and a climbing plant.
- `grandSaigon.js` (new): Hotel Grand Saigon on its whole plot (OSM 127): white 1930 wing, domed corner tower, marquee, tiled roof, new wing. It was a sand-coloured box (look score 4). The old version is out of `melinhhotels.js`, its planters out of `hotelBack.js`.
- `cornerHotels.js`: the RuNam building's west wall was skipped by `backs()`, now dressed.
- `starbucks.js`: clear mirrored glass, brass foot, a working bar (machines, cakes, tills, pendants), staff and guests, real shrubs in the planters.
- `highlands.js`: a full satin bow instead of rings of tube; softer sign by day. `lar.js`, `stage.js`: roof letters no longer burn out by day. `exhibition.js`: name wall raised above its flowers. `decor.js`: the temple's two blue jars are turned, glazed and planted.
**Known:** shop pieces of the neighbouring block stand inside Vinatex's solid back wall (not visible).
**Still weak:** see docs/CHECKLIST_D1_D2_WEAK3D.md.
**Checked:** `npm run check` on melinhfront, redroad, marina and drone in day, sunset and night: no console errors, 15 to 22 fps headless (melinhfront/day showed 0 fps in the full run and 18 fps when run alone). Walk tests: clear round Hotel Grand Saigon, Vinatex, Harbour View Tower, Hải Triều and the white block; test lines through a tree or a lamp stop, the pavement beside them is clear. Close-up photos: Grand, Starbucks in three lights; new towers and the bow by day and night; RuNam wall, Exhibition wall and jars by day only.

## 2026-12-24 (night): the unpushed work, rebuilt from the live site
- Why: the last round was made on a shared PC that was shut down before a push. Only the published build on Cloudflare had it.
- How: the live bundle was compared with a build of `95fe89d`, piece by piece, and every changed or new piece was written back into the source.
- Result: a build of this source matches the live one in all 3,829 top-level pieces and in every loose statement (names ignored, numbers rounded to 9 places). The page HTML matches too. The styles match except that the four `#light-auto` rules sit a few lines later in `hud.css`.
- New files: `chatter.js` (people nearby talk), `lightCycle.js` (the A button: day, evening, night by themselves), `speedometer.js`, `helmet.js`, `flagQuay.js`, `hamNghiTowers.js`, `skin.css` (new phone, dial and tour button look), `foodbag.svg`.
- Changed: phone and order panel (`delivery.js`), helmets, hands on the handlebar and a start spot clear of trees (`player.js`), street Vespa model (`vespa.js`), visors and talking people (`people.js`, `life.js`), bike park (`deckYard.js`), metro garden people, lotus lanterns (`wildlife.js`), Hàm Nghi towers in `harbourCorner.js`, bus windows, water, glass and sounds.
- Not the originals: comments, file names of the new files and many short variable names in them (`e`, `t`, `n`) are mine or the bundler's. Tidy them when a file is next worked on.
- Checked: `npm run check` on drone, street, bridge, meadow, harbourfront, hamnghi, pierthree, wharf, stage and opera in day, sunset and night: no console errors. Also a delivery started on the bike: offer, pickup, end of shift, no page errors.
- Open: in the cloud machine (no graphics card) the far glass towers draw solid black, even by day. The published site and `95fe89d` do the same there, so the rebuild did not cause it. Look at it on a real graphics card.
- Not checked: the sounds, the 2-minute light change happening by itself, people's talk bubbles, frame rate.

## 2026-12-24: City tour: 11 new stops, and a best light for every stop
- User: explore good viewpoints, decide day or night for each, add them to the list.
- Every one of the 39 old stops was pictured in day, sunset and night and compared side by side; 24 new camera spots were tried and 11 kept. No outside reference: this is a choice of cameras in our own world.
- **Best light** (`BEST` in `main.js`): 25 stops by day, 14 at sunset, 11 at night. Choosing a stop, pressing its key, Next or Back flies there and brings in that light; the A button's two minutes start again. A small sun, setting sun or moon in the list shows it (`skin.css`). Not in Game mode. `?view=`, `?light=` and `__w.view` do not change the light.
- **New group "Best moments":** Golden hour, Rooftop view, Fireworks, Bridge lights, Cable fan, River island. **District 1:** Statue, Nguyễn Huệ, Flag quay, Friendship ring, Stone lions.
- **Next** now follows the list (it used to walk through every camera name, listed or not).
- `parkfront` (Bạch Đằng Park) was a flat look down at the lawn; now it looks along the quay wall to the city.
- Files: `index.html`, `src/city/main.js`, `src/city/skin.css`.
- Checked: the 11 new stops and parkfront in day, sunset and night (`npm run check`: no console errors; 0-1 fps, this machine has no graphics card). The list, a click, Next, Back and a number key each brought the right view and light. Weak: the frame rate and the far glass towers (black on this machine only?) still need a look on a real PC.

## 2026-12-25: delivery phone redesigned, sports yard finished, garden lamps
- **Phone (owner's request: clearer contrast and order, lighter type, fewer colours, simpler sections, better progress bar).** References: three pictures from the owner: a yellow, navy and blue food poster, a white order app with one solid button, a white app with plain big headings and grey cards.
- New `src/city/phone.css` holds the whole phone skin (loaded last); its rules are gone from `skin.css`. One yellow, navy text, one blue (buttons and progress), white and light grey, red only for late and cancel. The colour no longer changes with each step. Weights 400, 500, 600 only.
- `delivery.js`: each screen has one big thing (distance, pay, earnings). An order shows one line with a shop and a house on it that fills as you ride (first half to the food, second half to the customer) in place of the three step bars. The shift goal is one thin line and is hidden while an order is open. Go offline and Cancel are two quiet buttons at the bottom. The rush, tip and fragile tags are one pale yellow note. The food's name stands over the place.
- **Sports yard (`deckYard.js`):** two table tennis games with bats, a moving ball and players who step to it; people at the chess tables with chessmen; bags and bottles, a ball rack, a water point, bins; the grey ends of the floor are coloured. My own design; colour ideas from painted courts on sprocketmuralworks.org and blankwalls.com.
- **The METT garden (`metroGarden.js`):** eleven low lamps along the paths and court. Kept small on purpose: it is in the second row from the river.
- The teal office on Hàm Nghi is no longer open: `hamNghiTowers.js` replaced it.
- **Checked:** a real order played in the test browser: finding, new order, pick up, deliver, delivered, shift complete, tucked. Yard by day and night, garden by night.

## 2026-12-25 (night): light changes slowly, warmer city at night, white boats, garden island, landing
- **Day, evening and night now melt into each other (`look.js`, `main.js`).** The sky, sun, fog, shadows, bloom and reflections all move together: the sun sinks, the sky goes orange, violet, then blue. The black wash over the screen (`#fade`) is gone. 6 seconds with a button, 20 seconds when it changes by itself (still 2 minutes in each light). `setMood()` stays instant for page load and checks; `fadeTo(name, seconds)` does the slow change.
- Reflections are redrawn one side every second frame during a change; small things are left out of them. Measured on a busy Mac: 69 ms a frame at rest, 80 to 93 ms while changing, with about four frames of up to 0.4 s each time.
- Windows switch on one by one between sunset and night (`paint.js`), office floors too.
- **Night:** deeper blue base, warm street lamps with visible light on the road (`glow.js`, `roadlight.js`), a warm glow over the horizon, far windows melt into soft light, no more white dots.
- Night faults fixed: burnt white ground by the river café (three pools on one spot: `tallposts.js`, `pierlight.js`), the bún bò truck had no light of its own (`vehicles.js`).
- **White river boats (`cruiseBoat.js`, new):** the old one was boxes with a folded bow (look score 3). Now a flared hull with a navy band, glazed saloon with set tables, open upper deck, rails, mast with strings of bulbs. Photos seen: thuyensaigon.vn, tnktravel.com, saigonexperiences.com, zenotravel.vn (Bing Images). No operator name.
- **Garden island (`riverIsland.js`, new):** bare ground showed through a gap between the two halves of the river road by IFC One Saigon. My own design.
- **Timber landing (`landing.js`, new):** benches, planters, telescopes, life rings, bulbs, people. My own design.
- **Highlands Coffee:** clear glass, patterned tile floor, chairs, rattan lamps, readable menu, chalk board. The room is my own design.
- **Looked at:** 60 tour views by day, 36 by night. **Walked:** sports yard, landing, café door, river path by the flagpole: clear.
- **Nguyễn Huệ and Hàm Nghi after dark (`walkLights.js`, new):** a dry fountain set flush in the walking street (white jets by day, violet and pink at night) and fairy lights up the street trees. Photos seen: mumonthemove.com, chiamhuiy.com, vietnambuyingagent.com (Bing Images). Fairy lights also on the footway from Eximbank to the coffee street (`tdtrow.js`).
- **Sunset (`look.js`, `water.js`):** blue comes lower in the high sky over gold and rose; the river turns deep teal and violet with gold reflections (it stayed daytime turquoise). Photos seen: vietnam.vn, istockphoto.com, vietnambeauty (Bing Images).
- **IFC One Saigon forecourt (`harbourCorner.js`):** round stone pattern with a flowering tree and seat, bush bowls, café tables under parasols with guests, soft light. My own design.
- **Eximbank office (`landmark.js`):** the blank wall on the side lane has tall windows, stone courses, wall lamps, flower boxes. My own design. The canopy light is no longer burnt white.
- **Empty square beside Nguyễn Huệ, across from the Treasury (`museumBlock.js`, part 'hue'):** filled with rows of narrow shophouses; the satellite view shows houses there, the map has no outlines. Sizes, colours and shops are guesses.
- A thin strip of grass between the river road and the kerb by Eximbank is closed (`tdtrow.js`).
- **Walked:** office lane, coffee street footway, IFC forecourt, island crossing, both fountains (middle and outer paths): clear. Benches stand 2.9 m from the fountain's middle line; pass on either side.
- **Still weak:** a big light change still has a few frames of up to 0.4 s; the far city blocks outside the area are simple; the middle of the IFC forecourt is plain paving; the shophouses' side walls are plain.
- **Full check:** melinhfront, redroad, marina, drone in day, sunset and night: no console errors, 12 to 21 fps in headless Chrome. The pavement on the new street by Bitexco is clear near the kerb.
- **State:** committed and published on 2026-12-25 with the phone, sports yard and METT garden.
- **Joined with the cloud session's city tour (commit ba2523c):** its 11 stops and best lights work with the slow light change (tested: Fireworks, Statue, Nguyễn Huệ). Its phone colours in `skin.css` were not kept: the phone now lives in `phone.css`. Checked citylights, nguyenhue, flagquay, drone in three lights: no console errors.

## 2026-12-25 (morning): ready to share: smooth start, street bikes, last weak spots (committed and published 2026-12-25)
- **Freezes after loading are gone.** Each people model brings one 2048 px picture; sending it to the graphics card in one piece froze the game 0.2 to 0.3 s, about once a second for the first half minute (this was the "stutter in the light change"). New `softUpload.js` sends it in eight strips, four a frame, same sharpness (`people.js`, `main.js`). Longest frame standing still is now 136 to 146 ms in the test browser; during a light change 198 to 225 ms.
- **Two new street bikes** (`streetbikes.js`): a slim modern scooter and a step-through with leg shields, wire wheels and a chrome silencer, shaped from maker's side photos on Bing Images (Honda Vision 2024, Honda Wave Alpha 2024; no names or badges on ours). Traffic and parked rows now mix them with the Vespas, a third each (`traffic()` in life.js and `parkedBikes()` in parking.js take several kinds; empty batches are hidden and cost no draw call). Same rider position as the Vespa.
- **Cars** (`cars.js`): headlamp line and grille no longer ragged, boot lid lines, a dark niche for the number plate with a chrome bar (compared with Hyundai Accent 2024 photos), the SUV's roof wing sits on the roof, darker alloy wheels.
- **Lamp light** lay 0.3 m above the plaza and the riverside road and stained wheels and shoes: lowered to the ground (`tallposts.js`, `roadlight.js`).
- **Statue tour stop** moved up to 7.5 m in front, so a bus cannot fill the picture (`main.js`).
- **Plaza planters** (`classPlanters` in life.js) are planted full; they were bare soil. **IFC corner** (`harbourCorner.js`): a pale path from the crossing to the tree ring, two flower beds, trees and benches (my own design).
- **Sharing:** `public/share.jpg` (our golden-hour view), `public/icon.svg`, description and link-preview tags in `index.html`. Phones still get the "made for desktop computers" note.
- **Bridge wall** (`bridge.js`): its foot stopped 3 cm above the road, a bright slit with the river showing through along the whole deck; it now goes into the deck. The deck's lamp light hung 0.2 m up and tinted the tyres: now 0.08 m.
- **Side stands** are folded on moving bikes (`mixed(vespa, true)`), down on parked ones; the bike you ride has it folded too.
- **Measured:** wheels of all 32 traffic lists touch their road within 0.09 m (most within 0.02). Walks clear: IFC corner (path, along the kerb, to the shops) and both sides of the plaza bed.
- **Checked:** full check (melinhfront, redroad, marina, drone x 3 lights) no console errors, 12 to 18 fps headless; after the bridge and stand fixes, redroad and drone again in three lights: no console errors, 9 to 11 fps with the Mac busier, draw calls and triangles level or lower than an hour before.
- **Not looked at:** the new bikes close up at sunset; the IFC corner at sunset; the link preview in a real chat app (needs the live site).
- **Left on purpose:** one corner of the Renaissance and one of Vietcombank 3 to 6 m outside their plots; the far city is simple blocks.
- **Seen:** all tour stops in their best light (the aerobics dancers arrive a few seconds after you do on a first visit), the new bikes in the studio and in the parked row by day and night.

## 2026-12-25: final round before release, bridge, D1, D2 and the game (committed and published 2026-12-25)
Asked: one last check of D1, D2 and the Ba Son bridge, weak 3D made good, and the game play checked. 22 eye-height views by day (bridge 6, D1 8, D2 8), then the game played from the plain link with real clicks and keys: first minute, one whole order (pick up, hand over, paid), Esc.
**Game**
- `player.js`: a new player started in tall grass facing a tree, because the game began wherever the opening camera pointed. `FIRST` holds three hand-picked starts (Thủ Thiêm riverside road facing the bridge tower, the statue crossing, the ferry promenade), used when you come down from a high view; a spot with a vehicle within 8 m is moved along the road.
- `player.js`: running into the back of someone going your way is now a bump, not a fall (`struck` in `hitTraffic`, used in `crash`). Head-on and wall crashes are unchanged.
- `delivery.js`: a new player's first order is the nearest food place, the shortest drop on the same bank, and 1.7 times the time.
- `player.js`: the food box hung 9 cm over the grab rail and half of it over nothing. Rebuilt as a strapped bag-box on a chrome tray with two stays.
- One help box at a time (`#playkeys` hides while `#coach` shows); the people note no longer counts and is hidden in play.
**3D**
- `bdpark.js roadSigns()`: the steel frame over Tôn Đức Thắng carried nothing. Now two direction panels (Cầu Ba Son, Mê Linh), a car lane, a motorbike lane and a 50 disc. Layout from Tuổi Trẻ street photos; the exact signs on this frame are my own guess.
- `bachdang.js leafHedge()/hedgeTop()`: leaf picture laid by size on every face, loose leaves along the tops (the tops were flat green slabs).
- `treefix.js`: two palms that grew out of the same spot as a shade tree by the river road are off.
- `djoy.js netting()`: fine sharp cords (it was a blurred plaid up close).
**Correction:** the Renaissance is within about 1 m of its plot (measured again), not 3 to 6 m. One Vietcombank corner is still outside; left on purpose.
**Checked:** the changed places in day, sunset and night; build clean. Full check (melinhfront, redroad, marina, drone x 3 lights): no console errors, 12 to 22 fps in headless Chrome. All three start spots ridden for 2.5 s holding W.
**Not checked:** a whole order ridden by hand (the test placed the bike in the rings), the sounds, speed in a real window, the net's far view at sunset.
**Ideas not built:** a day's-end score card to share, a photo button, two or three bridge or landmark rides, a lighter first load.

## 2026-12-25 (later): cash, star and start motion, and a riding test of the whole city (committed and published 2026-12-25)
Asked: correct the "five stars" sentence, no new features, only motion for the cash and the stars/start, then test the riding all over the city and fix it.
- **Sentence:** "Still hot! Three stars from me." (three is the most you can get).
- **Motion (`delivery.js`, `delivery.css`, `player.js`):** the pay counts up, coins fly from the pop to the phone, the earnings line and bar climb after them (`cashIn`, `count`); the stars land one by one on their notes (`starsLive`); coming down from a high view the camera drops in behind you over 1.7 s (`introT`, `dropIn`). All off with the system's reduced motion setting.
- **Guide fault fixed (`minimap.js route()/snap()`):** the way was tied to the nearest road POINT, up to 50 m apart, often on a footpath that leads nowhere: a ring 35 m ahead was offered as 960 m with the arrow backwards. It now starts and ends at the nearest place along a road, counts footways as farther, uses only the roads that hang together, and tells the bridge deck from the road under it by height. 156 ways between 13 places: all found; the longest detours are real river crossings.
- **Start (`player.js FIRST`):** the Thủ Thiêm start is now past the sightseeing bus that stands at its stop (you rode into it), and with traffic on the spot it takes the one with the most room, never the tall grass again.
- **Orders:** the food truck's ring moved to clear road ahead of the bus; a first order is picked ahead of you and handed over at a kerb (the pickleball ring among trees caused falls).
- **Small windows:** the rider button no longer lies under the guide.
**Tests:** an automatic rider steered with the game's own keys. About 10 km of roads in both districts and over the bridge both ways: every trip arrived; its falls were against vehicles, which stand still in that test. 71 wild rides on the deck and ramps (3.7 km): no drops, never stuck. All 19 delivery stops can be ridden away from. The game started from all 76 camera views: you can always move off (the garden pavilion is narrow, but you can walk out). One whole first order in real time through moving traffic: 59 s, no falls, 3 stars, paid.
**Full check:** melinhfront, redroad, marina, drone x 3 lights: see the result in tmp/check/report.json, 10 to 15 fps headless with the Mac busier than in the morning, draw calls and triangles level.
**Not tested:** sounds (cannot be heard here), smoothness in a real window, the feel of the steering by hand.


## 2026-12-25 (evening): bridge gradient, food stalls, a new bánh mì truck, three weak places (committed and published 2026-12-25)
Asked: the gradient colours of the owner's bridge photo; look over D1, D2 and the bridge for what is not beautiful yet; polish the bánh mì and food stalls; then make the bánh mì truck completely different.
- **Ba Son bridge at night (`bridge.js SHOW`, `gradientGlow`):** four gradients by height, the first after the owner's photo (ice blue at the head, pink, orange at the foot, violet cables); 16 s each, 9 s fades; the light on the water follows.
- **New bánh mì truck (`xeLam.js`, replaces `foodTruck` in vehicles.js):** a xe lam (old Lambro three-wheeler). Form from photos on vietnamnet.vn, xebabanh.net, innovsb.com and vsveicolispeciali.com (Bing Images): round nose, one hooded front wheel, pod lamps, low bed. My own: teal and cream paint, the lifted wings, kitchen, glass bread case, the big bánh mì on the roof, the easel. No maker's name.
- **Street food (`foodStreet.js`, `bank.js market()`, `life.js`):** printed stall fronts and lit name signs, two real push carts, woven lamps, pennants, soft steam, woven trays of herbs, chillies, limes and shallots instead of blobs; stall keepers wear leaf hats (one had a black suit and sunglasses).
- **City Planning Exhibition Center at night (`exhibition.js`, new `washAtNight` in paint.js):** walls washed rose to violet, a line of gold light up the entrance. Only day photos were found, so the night light is my own design.
- **Hàm Nghi, behind IFC One Saigon (`pocketGardens.js`, `STREETS` in nguyenHue.js):** the blank west block has shops, awnings and balconies; the bare paving is a small square with a flowering tree, ring seat, beds and café tables (my own design).
- **Ferry forecourt (`pocketGardens.js`, `carpet.js`):** grass blades grew out of the granite because the map's green covers it; now clean paving and two flower beds behind the real barriers.
**Checked:** every place above in day, sunset and night. Rides past the carts, square and forecourt: 23 of 24 clear (the one that stopped is the seller's side of a cart).
**Full check:** melinhfront, redroad, marina, drone x 3 lights: no console errors. Day and sunset 9 to 17 fps headless; redroad and drone at night 6 to 7, measured twice while macOS's own chronod used two cores, so not a fair number. Draw calls and triangles level with the morning (drone by day 4467 draws, 35.7 M). Rides round the new truck: 17 of 18 clear.
**Not checked:** speed in a real window at night, the sounds. **Still simple:** the far city outside the area, one Vietcombank corner 3 to 6 m outside its plot (left on purpose), a tuft of grass on the paving in front of the truck.

## 2026-12-24: River: no more black squares, and a tour film
- Found while filming: now and then one broken pixel (not a number) in the river's mirror picture spread into small black squares on the water. `src/city/water.js` now takes the clean water beside it instead. No outside reference: a bug fix, the look is unchanged.
- Film: a 16:9 tour, day to sunset to night, drawn frame by frame from the game's own Full graphics at 1920×1080, 24 frames a second. The music is written in code; river, birds, trees, night and bark are the CC0 sounds already in `public/sounds`. The film is not part of the repo.
- In the film only: the mirror glass uses the plain sky reflection, because the cloud machine (no graphics card) draws the mirror maps black. The game code is not changed for this.
- Checked: `npm run check` on bridge and harbourfront in day, sunset and night: no console errors. The film: all 1,615 frames scanned for black or broken pictures (none). Not checked: the sound on real speakers.

## 2026-12-25 (night): today's VinFast cars and Saigon's real street bikes, modelled in Blender (committed and published 2026-12-25)
Asked: better, realistic vehicles like the VinFast models on 3dmodels.org ("not 1960, current"); then the motorbikes closer to the real ones; no people inside cars unless they look like our real city people.
- **How:** `tools/carkit.py` (new) builds a body as a distance function in Blender (OpenVDB mesh, exact paint and window cuts, thinned, true normals) and writes a small GLB. `tools/vf3.py`, `tools/vf8.py`, `tools/bikes.py` are the models. Run: `Blender -b --factory-startup --python tools/vf3.py -- public/models/vf3.glb`. Nothing was downloaded; photos were only looked at.
- **Cars (`vinfast.js`, `life.js`, `forecourtLife.js`):** a small one after the VF 3 (3.19 m, white roof, black arches) and an SUV after the VF 8 (4.75 m). Every second sedan is a VF 3 and every second SUV a VF 8, in their own paint colours; five parked ones. Seats and a steering wheel only behind the glass. Photos: shop.vinfastauto.com, mmkauto.vn, arenaev.com, ewingvinfastofplano.com, zigwheels.ae, autopro.com.vn.
- **Bikes (`streetbikes.js`, rewritten):** a slim scooter after the Honda Vision and a step-through after the Honda Wave Alpha replace the code-built ones everywhere (traffic and parked). Seat and grips stay where the riders need them, so they are about 13% bigger than real. Photos: xemayhungthinh.vn, en.engear.tv, motosaigon.vn, baomoi.com. No brand names on the bikes.
- **Fault fixed:** the row of parked cars south of the Landmark stood 24 cm down in the road (`forecourtLife.js BAY`).
- **Model names on plates:** VF 3 and VF 8, with a V-shaped mark on nose and tail.
- **Far copies (`kit.js lighterGeometry`):** models with hard edges are now welded before they are simplified (`userData.split`), so a far car or bike costs about 3,000 triangles; points whose sides cancel get a direction.
- **Black glass found and fixed (`look.js takeSide`):** a passing vehicle could throw one glint too bright for the reflection picture and turn every glass tower on that bank black. Traffic and parked rows (`userData.noStill`) are left out of those still pictures.
**Full check:** melinhfront, redroad, marina, drone x 3 lights: no console errors, 10 to 20 fps headless; triangles level or lower (drone by day 35.8 M as before). Cars and bikes seen close by day and sunset, cars also at night; glass checked after changing day to sunset to night in one session.
**Not checked:** the new bikes close up at night, the cars on the bridge close up, speed in a real window. **Not changed:** the bike you ride, the Grab bikes, taxis, buses. **Guess:** the VF 8's cabin rear and both dashboards.

## 2026-12-25 (night, 2): face masks and chin straps that fit, clean shirts (committed and published 2026-12-25)
Asked: make the masks on people's faces tidy; look for unreal errors like that.
- **Masks (`facemask.js`, new; `people.js`):** one cup for everybody let noses, lips and chins poke through, with stiff sticks for ear loops. Each model's face is now measured when it arrives and the cloth is cut to it: over the nose bridge, under the chin, three folds, a hem, soft loops to the ears (none where long hair covers them). About 1,450 triangles each. Photos: motoxemay.com, giadinh.suckhoedoisong.vn, istockphoto.com, pexels.com (Bing Images).
- **Helmet straps (`facemask.js chinStrap`, `helmet.js`):** lay across the women's mouths; now under each chin, children too.
- **Shirts (`tools/clean-shirts.py`; md2, md5):** dark red patches left from recolouring looked like blood on the white and green jackets.
**Checked:** all 28 adult models and the child riders in a studio, three-quarter and side; riders in the city by day. Full check (melinhfront, redroad, marina, drone x 3 lights): 8 to 16 fps headless, about 60 more draw calls, triangles level. **Not checked:** masks close up at sunset and night; the strap on the character you play (its own code). An "empty helmet" in one test picture was the camera standing closer than its 1 m limit, not a fault.

## 2026-12-25 (night, 3): four friends singing karaoke on the wharf, and the wharf can be walked on (committed and published 2026-12-25)
Asked: add a group like the first four seconds of a TikTok (@gtavihightlights, video 7711451129573346593) with our picnic people, and its sound when you come close.
- **Reference (watched at 0.1, 1.5, 2.8 and 4 s, nothing taken from it):** a stone river walk with a rail and palms; four men cross-legged on a bright blue mat, one in grey singing into a black microphone beside a tall speaker with two red-ringed woofers, one in a dark top eating with chopsticks; noodle bowls, a bun basket, fried rolls, sauces, a carton of bottles, brown and green bottles, cans, a few empties.
- **Where:** the north end of the paved wharf opposite The Landmark, by the rail, the river and the Ba Son bridge behind.
- **People (`scripts/make-people.py`, kr1 to kr4 in `people_small`, about 0.7 MB each, fetched within 150 m):** new cross-legged poses made from our own Rocketbox models: `sing`, `eat`, `toast`, `lounge`, with closed hands. New script options: `out=`, `legs`, `crop` (short hair), `plain`, `all_red`. Bare chests, as in the video, were tried and looked like a doll: everyone is dressed.
- **Things (`src/city/karaoke.js`, new):** mat, bowls with noodles and herbs, basket of rolls, bottles, carton, sandals, microphone, chopsticks, can, a camping lantern, a wheeled speaker whose red rings pulse. The men sway in time and what they hold moves with them.
- **Wharf (`player.js decksAt`):** the whole wharf counted as river, so nobody could walk on it. It is now ground, with its ramp from the river walk; the rails and the river still stop you, and you go round the friends (`inKaraoke`).
- **Sound (`soundscape.js karaokeSong`, `public/sounds/karaoke1.m4a`, `karaoke2.m4a`, 75 KB together):** cut from "karaoke.mp3" by odo-ada (Freesound 148941, CC0, downloaded with the owner's OK): two sung phrases of 4.0 and 4.4 s, low rumble filtered out, sung in turn with a rest of 2.5 to 4.5 s. Full within 3 m of the mat, gone by 22 m, off when Play ends. The video's own audio is not used (somebody else's). CC0 covers the recording; the song sung in it may have its own owner. Tested by level (0 at 60 m, 0.2 at 10 m, 0.5 beside the mat), not by ear.
**Checked:** the group in day, sunset and night; walks in by the gate, to the group, past it, along the river side and out: clear; into the men, the river and the rail: stopped. **Not checked:** riding the bike on the wharf.
**My own design:** the lantern, the carton, the exact spot.
**Full check:** wharf, wharfwalk, melinhfront, drone x 3 lights: no console errors, 13 to 23 fps headless.

## 2026-12-25 (night, 4): menu tidy in narrow windows (committed and published 2026-12-25)
- **City tour button (`skin.css`):** under 830 px wide the map picture lay on the words; it is now smaller and beside them. Under 640 px (no picture) the words start at the left edge.
- **"People are on their way" (`actions.css`):** under 750 px two rules cancelled each other and the message jumped onto the light buttons; it now sits below them.
**Checked:** measured for overlaps at 12 sizes from 390 to 1440 px wide: none, no errors; looked at 600, 740 and 1440 px. Not looked at: the menu while riding in a narrow window.

## 2026-12-25 (night, 5): City tour: 18 better viewpoints
Asked: check the tour menu list, look at every viewpoint, set better ones.
- **How:** all 50 stops pictured in their own best light and compared; about 65 new camera spots tried, the last ones with the title and buttons showing (the big title covers the bottom right, so the subject belongs left or in the middle). No outside reference: a choice of cameras in our own world.
- **Changed (`VIEWS` in `main.js`, three in `life.js`):** Drone (the opening view: whole bridge, the District 1 towers and both banks; it was half empty meadow; off the menu since the GitHub version, still the first view), Riverside, Mê Linh Square, Nguyễn Huệ, D1 skyline (tower tops were cut off), Flag quay, Friendship ring, Food truck, Cat and birds, Garden, Tour bus, Pier, Café (now shows the lit bridge), Katinat, Lār, Animals, Opera Residence (tops were cut off), Galleria.
- **Merged 2026-12-26 onto GitHub 057e832:** Bird and the best light for each stop are gone there, so my Bird camera and light setting were dropped.
- **Words:** the food truck still told of bún bò Huế from an orange truck; now bánh mì from the teal xe lam. Nguyễn Huệ now looks up the street from the river end.
- **Mode button:** Nguyễn Huệ counts as Sky and Flag quay as River.
- **Kept:** 31 stops. The Rooftop view was tried from the pool deck, but a plant hides the bridge there.
- **Checked:** each changed stop clicked in the real menu at 1440 x 810: right name, number and light, no errors.

## 2026-12-26 Kim Ngân: no trees in front, the empty ground and the wrong slabs behind it
**Asked:** remove the trees in front of Kim Ngân; nothing wrong or blank behind the row (an exact copy is not needed). Skills: 1-hifi-polish, 1-scene-tidy, 1-area-qa.
**Looked at:** Google satellite (Dec 2026) at 10.77655,106.7063 / 10.7774,106.7040 / 10.7797,106.7037; Bing photos of Thi Sách street (big shade trees, shops, flickr) and an aerial from the Tôn Đức Thắng side (5real.vn): low packed blocks behind the river road.
**Changed:**
- `tdtrow.js` `treeAt`: no tree at z 277 and 290, so their pits, fairy lights and light pools went too.
- `museumBlock.js` `THI`: five narrow houses with shops along Thi Sách, behind Kim Ngân.
- new `thiSach.js`: a garden yard behind the old barracks (lawn, flower beds, slab path, bench, lamps; it lies beside the museum's drive, not on it), a planted strip behind the houses, and a row of street trees on Thi Sách.
- `far.js` `LOW`: mapped low buildings had random heights of 38 to 96 m (Park Hyatt Saigon stood 85 m tall). They now have heights estimated from the satellite view, 13 to 42 m.
**My own design:** the yard, the houses' fronts, the tree spots. The heights are estimates.
**Checked:** kimngan, redroad, drone in day, sunset and night: no console errors, 12 to 19 fps in headless Chrome. The row seen from the river in all three lights. Walking: Thi Sách, the yard and Kim Ngân's front are clear; riding down Thi Sách and past Kim Ngân is clear; a new house stops you. After the full check only the yard wall was shortened, one lamp moved: looked at by day.
The first yard lay on the museum drive and was moved beside it: the yard, strip and houses were then looked at close up at night.
**State:** committed and published on 2026-12-26.
## 2026-12-25 (delivery phone): no blue ring on the title, shapes behind the numbers (committed on fix/phone-header-outline, not pushed)
- **Blue ring (`phone.css`):** the browser's keyboard ring went round the whole "New order" bar. It is off for the title bar only; with the keyboard on it, its arrow turns solid white instead. The other phone buttons keep their ring.
- **Background (owner: "too simple"; `phone-shapes.svg`, new, used in `phone.css`):** flat cut-paper shapes in place of plain yellow: a sun of three discs and three river waves, yellows only. My own design, no outside reference.
**Checked in the browser pane (1024 x 768):** finding orders, new order, pick up (open and tucked), deliver, delivered, shift complete; the red "time left" colour by hand; no console errors. New order also at 1280 x 720. **Not checked:** wider than 1280, narrow windows, the late screen.
**Full check:** drone, street x 3 lights: no console errors, 17 to 25 fps headless. On Windows, `npm run check` stops with EPERM while the dev server runs (it cannot delete `tmp/check/build` at once); this run used a copy of the script that retries the delete. The script itself is not changed.

## 2026-12-25 (delivery phone, 2): a table of food behind the numbers (committed on fix/phone-header-outline, not pushed)
- **Owner: the sun and waves of the entry above "not look good at all".** References, three pictures from the owner: a yellow and blue food poster, a food delivery home page, a fast food poster: flat food seen from above, one hard shadow, cut by the edges. Style only, nothing copied. A Ba Son bridge drawing was tried first and was too plain.
- **New drawings, our own (`phone-food.svg`, `phone-lime.svg`; `phone-shapes.svg` is gone):** iced milk coffee, bánh mì and a phở bowl on a blue cloth, looking out from behind the white sheet; a lime slice, a leaf and a chilli ring by the title.
- **`phone.css`:** `--food` puts the table at the sheet's top edge on each screen; about 50 px more yellow above the sheet makes room for it (22 px on the small phone); Go offline on the small phone is solid white. Windows under 640 px high keep the old spacing and only the lime.
**Checked (headless, 1280 x 800):** start and pick up small; start, finding, new order, pick up, deliver, delivered, shift complete open; start, new order and pick up at 1280 x 620: no console errors. **Not checked:** the late screen, narrow windows.
**Full check:** drone, street x 3 lights: no console errors, 16 to 21 fps headless (with another headless window open).

## 2026-12-25: Swan lake: the water no longer disappears from high up
- Found while filming: from far above, part of the swan lake was covered by grass. Two lawn areas of the map lie under the lake and are drawn a little in front (polygon offset, against flicker), which from far off was more than the 9 cm the water stands above them. No outside reference: a bug fix, the look is unchanged.
- `shapes.js flatPolygons` can now cut holes; `far.js` leaves the lake's shape out of the lawn; the lake's edge is defined once, in `layout.js` (`WILD_POND`, `wildPondRim`), and `wildlife.js` uses it.
- Checked by numbers: the lawn lost exactly the lake's area (2 x 260.9 m²), no grass left at the lake's centre, the lawn beside it unchanged; the build passes. Not checked yet: pictures from high up.

## 2026-12-25 (2): calm sky pool, the tour keeps the current light, Bird removed, Postcard is now Island
Asked by the owner. No outside reference needed (settings and names only).
- **Opera Residence pool (`residence.js`, `main.js`, `riverWaves.js`):** the mouse no longer stirs the water; its own gentle waves stay. The river still answers the mouse.
- **City tour (`main.js`, `skin.css`):** a stop keeps the light that is on (auto light or the one chosen). It used to switch to its own; that table and the small sun and moon icons are gone.
- **Stops (`index.html`, `main.js`):** "Bird" removed (49 stops, number keys moved up: 3 Riverside ... 9 Garden); "Postcard" is now "Island" (the view's code name is still `postcard`). `scripts/check.mjs` checks `postcard` in place of `bird`.
- **Swan lake (the note above):** now also looked at from four angles above and at the water's edge, by day: the whole lake shows.
**Checked:** the build only. **Not checked:** on screen (pool under the mouse, tour list, Island), `npm run check`.
**Open:** the owner says the Start delivery button overlaps the illustration (desktop); not found yet, move the button down. Desktop only: no phone layout work.

### 2026-12-25: the Island tour stop comes in over the wooden path
- **Asked:** the Island stop should come from the wooden path and the island tree to the bridge view.
- **Changed:** `postcard.js` (`way`: a camera path over the timber landing, between the two lions, round the bending tree, 11 s, ending at the same view as before); `main.js` (`WAYS`: a view may have a path; `fly` follows it; a new view or Game on now ends the flight that is still running).
- **Checked:** clicked in a real-speed browser in day, sunset and night; Next, a mouse drag and Game on each stop it half way; `npm run check` on postcard and islet in all three lights.
- **Not changed:** the River island stop. A deep link (`?view=postcard`) still opens at the end view, without the move.

## 2026-12-25 (3): the Grab driver holds the phone properly
Asked by the owner (screenshot): the hand and phone at the ear looked wrong.
- **What was wrong:** the phone box cut through the palm, the fingers stood out straight in front of it, and the elbow was folded to 26 degrees, more than an arm can, which crushed the sleeve.
- **Now (`public/models/people_small/grab1.glb`, pose "call", near and far copies):** a rounded phone (149 x 72 x 8.5 mm, camera island) leans from the ear to the mouth with its top just under the helmet edge; the palm lies behind it, the fingers reach over its front edge, the thumb runs along the back edge, the elbow opens to 42 degrees. Only the left arm moved.
- **How:** new `scripts/call-pose.mjs` sets the arm and each finger on the original skeleton without Blender (it finds the hold by measuring the fingers against the phone). `people.js`: new address for the model (`grab1: '?v=2'`). It is used by the waiting driver (view `grab`) and every fifth moving Grab bike.
- **Checked:** a close-up test page from six sides, near and far copies; `npm run check` view `grab` in day, sunset and night, no console errors (at night a passing taxi hid the bike, only heads and phone seen).
- **Reference:** measured on the model (ear, cheek, helmet edge, finger lengths). Two web searches found no photo of a helmeted rider on the phone that could be opened here, so the grip follows how a phone is normally held. **Still weak:** the fingers are fairly straight; he does not move while he talks.

## 2026-12-26 (2): GitHub version brought in, ground pictures now WebP
Asked: update `main`, and make the ground pictures lighter if the look stays the same.
- **Merge:** this Mac is at GitHub 057e832, with the 18 tour viewpoints and the Kim Ngân work on top, both uncommitted. No clashes.
- **Pictures (`public/textures`, `textures.js`, `centralpark.js`, preloads in `index.html`):** 19 ground, stone and bark pictures from JPG to WebP at the same 1024 px: colour and roughness at quality 90, bump maps at 95 (at 82 the bump maps lost too much). 16.4 MB is now 7.3 MB; the whole build 104 MB is now 93 MB.
- **Originals:** the 21 JPGs are in `assets-src/textures-jpg`. Two of them (`*_ao_1k`) were never loaded by the city, so they are no longer published.
- **New file names,** so visitors who have the old pictures stored get the new ones.
- **Compared:** same camera with time stopped, JPG, WebP, JPG again: road, crossing, pavement, river wall, plaza, park, garden, lawn, by day and at sunset. Average difference under 0.6 of 255 steps; nothing visible in enlarged close-ups.
- **Checked:** 23 views (the 18 changed ones, kimngan, redroad, d1wall, stage, postcard) in day, sunset and night: no console errors, all 69 pictures looked at. Run on a frozen copy, because another session was editing the tour bus (`tourbus.js`, `tourbusArt.js`); that bus work is not covered. Its frame rates are not usable: two tests ran at once.
- **Still weak:** cat and birds dull at night; Katinat's sign glares at sunset; a lamp post in the middle of the cafe view; the food truck is now seen from behind, so its round front is hidden; garden is the heaviest view (about 87M triangles, 5 fps in headless Chrome).

## 2026-12-26 (3): the red two-storey sightseeing bus rebuilt
**Asked:** make the two-storey bus the best it can be; search online; use the skills.
**Photos looked at (reference only):** KKday (pure side view), vietbalotour.com (three-quarter), mia.vn (front three-quarter), halotravel.vn, and a night picture of the city tour (LED board, violet deck light).
**Before:** flat sides with a picture, black closed windows, oval lamps, no opening on the top deck. **Now** (`tourbus.js`, art in the new `tourbusArt.js`):
- Shell as a curved surface (`skin`, `face`, `side`): bowed nose and tail that run round into the sides, real cut openings with wall thickness, wheelbase 6.4 m.
- Top deck: raked clear screen with a dark frame, red pillar, open slot under the red rail with posts, red seats with head pads and grab bars, stair well with rails.
- Lower deck: see-through tinted glass over blue seats, yellow poles, driver's seat, wheel and dash (no people in it), black band with five panes, two-leaf door on the kerb side.
- Front: name band, LED board, slanted lamps, grille, black corners with a light line, yellow plate that says CITY TOUR, wipers, drooping mirrors. Back: window, louvres, lamp clusters. Steel coach wheels.
- Art: bronze drum, Bến Thành market, lotus, city towers round the front wheel, slanted HOPON-HOPOFF flash. Phone number and web address left off.
- Night: warm light below, violet line above, LED board lit.
- `life.js`: the halted bus stood half on the pavement (lane 4.9, now 4.45). Traffic now swings out round it and back (`street.halted`); a passing bike cleared it by 0.46 m, measured for 14 s.
**Size:** 51,000 triangles before, 63,000 now, four buses.
**Guesses:** the inside, the stair, the rear lamps. **Same as before:** seats, floor height and guide spot, so the riders fit.
**Checked:** `npm run check` bus, street, bridge x day, sunset, night: no console errors, 9-16 fps headless with the Mac busy (12 day, 9 night in the bus view). Riders and guide sit and stand right on the new deck. Compared by eye with the photos in the studio, front, side, back, door, deck.
**Still weak:** the lower deck is a little dim and blue at night (the photos show it warmer); Bến Thành market is a simple flat drawing.

## 2026-12-26 (4): Four weak spots from the tour check
Asked: fix what was still weak.
- **Food truck (`main.js`, `life.js`):** the camera now looks at the round nose, the counter and the table; the two people who stood in front moved 3 m back, behind the camera.
- **Café (`life.js`):** the camera stands past the lamp post that was in the middle: deck, lights, whole bridge and the towers.
- **Katinat (`katinat.js`):** paint and glow of the name and the roof rings are lower by day and at sunset, so the letters read; the glow at night is close to what it was.
- **Cat and birds (`details.js`):** a small caged bulkhead lamp on the wall, after photos of real ones (long rounded cast frame, ribbed glass, one long bar and two cross bars, side lugs). After dark it lights the wall, the ground, the cat and the birds through their own materials (`byLamp`); there is no real light, so no cost elsewhere. That a lamp hangs here is my own idea.
- **Garden speed: tried and taken out again.** The pond and river mirrors took turns, each every 2nd frame (31% fewer draw calls, but only 3.7 -> 3.9 to 4.8 fps). That refreshes reflections less often near the camera, which `docs/PERFORMANCE.md` does not allow in Full, and the owner wants no loss of quality. `garden.js`, `water.js` and `riverWaves.js` are unchanged.
- **Checked:** close, cafe, katinat, detail, garden, tulips, pavilion, drone, meadow, pier, bus in day, sunset and night: no console errors, all 33 pictures looked at. The bus is the version of the other session as it was at 10:19.
- **Checked again without the garden change:** close, cafe, katinat, detail, garden, drone, bus, kimngan in day, sunset and night: no console errors, all 24 pictures looked at (the food truck at night was pictured too early, before its small parts came back; a repeat was right).
- **Still weak:** the garden is the heaviest view (three drawings of the city per frame).
**State:** committed and published on 2026-12-26.


## 2026-12-26 (5): A few people fewer in crowded corners, and a test of lighter people files
Asked: try a lighter copy of one person side by side, and "reduce a little people count in unneeded place".
- **People count (`quietSpots.js` new, `people.js` build):** 66 of 1,479 left out (42 who stood about, 24 at full tables), all at least 60 m from every tour camera that looks their way: market, stage plaza, food tables, pier café, Bạch Đằng wharf, a few District 1 corners. Riders, walkers, sellers, staff, children and the shows are untouched, no model lost its last person, and nobody else moved. This is the owner's own ask, so it overrides "never fewer people in the main area" in `docs/PERFORMANCE.md` for these spots only.
- **Lighter person, tested on one first:** f11 repacked with light directions at 10 bits and positions at 14 bits: 1.97 -> 1.58 MB. Old and new rendered side by side (standing, face, sitting, walking, far copy): average difference under 0.1 of 255, largest shape change about 0.05 mm, light angle 0.23 degrees; not visible. The same for all 47 would be 52.8 -> 44.2 MB.
- **Checked:** `npm run check` drone, street, close, stage, kimngan, quay, djoy, pier in day, sunset and night: no console errors, all 24 pictures looked at.
- **Still weak:** fewer people hardly changes size or speed; the far copy of f11 has a dark mark under the nose (it was there before).
- **Then all 47 (`public/models/people_small`, `scripts/pack-people.mjs` new, `PACKED` address in `people.js`):** 52.8 -> 44.2 MB, whole site 93.5 -> 84.9 MB. Every pose, near and far copy, rendered old and new (1,308 pairs): worst average difference 0.038 of 255. The old files are in git (commit 9fef62b).
- **Checked with the lighter files:** aerobics, bus, grab, cafe, highlands, djoy, lawn, taxi in day, sunset and night: no console errors, all 24 pictures looked at.
- **Seen, not changed:** kid1 and kid6 have a dark patch on the neck and doubled eyebrows close up (older than this work).
**State:** committed and published on 2026-12-26.

## 2026-12-26 (6): Every flag in the city is moving cloth

**Asked:** some flags look solid; check them all and make them better.
**Reference (Bing Images, opened in the browser pane):** the Thủ Ngữ mast (TTXVN and two aerial photos), the Vietnamese flag close up on a pole (alamy.com, vecteezy.com), festival flags "cờ ngũ sắc" (four photos), hotel flag rows (dreamstime.com). Seen: the pole side is straight, folds start at the top corner and run slantwise, deeper towards the free end; the free end hangs lower; the sun shines through; festival flags have a square heart, coloured frames and a flame-like red edge on three sides.
**Found:** flat boxes at the Bạch Đằng wharf (3), the temple (11) and the cruise boat; flat or frozen sheets at the Landmark, Hilton, State Treasury, Vietcombank, Lotte, exhibition hall, ticket hall, river taxis and Thủ Ngữ (stretched to 3:1); stiff pennants at the castle, playground, market plaza and ticket hall. Only the eleven ASEAN flags moved.
**Changed:** `cloth.js` (new): `flag()`, `drop()` (pennant on a string), `flagMesh()`, one material and one drawn picture sheet. The shader bends the cloth and works out its light from the real fold, the shadow moves too, sun comes through the fabric, and at night each flag shows its own colours. All flags on land fly the same way (`WIND`), boat flags stream aft. Used in `bachdang.js`, `circletowers.js`, `cruiseBoat.js`, `exhibition.js`, `friendship.js`, `hilton.js`, `landmark.js`, `lotteParts.js`, `playground.js`, `bank.js`, `temple.js`, `treasury.js`, `waterbus.js`; `pennant()` left `foodStreet.js`. Vietnamese flags are 2:3 with the right star. About 30,000 triangles for all flags together.
**Guesses:** the plain wharf, Hilton and Lotte colours (Hilton's middle flag and Lotte's first are now the national flag), the exhibition hall's blue flag, the five festival colour sets.
**Checked:** `scripts/check.mjs` on flagquay, ring, d1north, wharf, expo, temple, taxi, melinhfront, marina, pierthree, drone in day, sunset and night: no console errors, 33 pictures looked at. Close up by day: every place with flags, old and new from the same spots for nine of them; at sunset and night: the ASEAN row, temple, wharf, ticket hall. Three pictures in a row show the cloth moving. After that check only the Hilton flags were made shorter (their ends touched the next pole) and looked at again by day.
**Weak:** the cruise boat's staff leans, so the flag's lower corner stands a little off it; trees hide part of the temple and Lotte flags; frame rate was not compared with the old version.

## 2026-12-30: The Space bar jump in the guides

**Asked:** say in the guide that the Space bar jumps, and put it live.
- **First-ride guide (`delivery.js`, `delivery.css`, `player.js`):** a new step after "Hold W to ride": a wide Space key and "Press the Space bar to jump". It goes as soon as you jump (`player.hops`), or after 10 s, and is left out if you have jumped already. The walking step names Space too.
- **Help panel, the ? button (`actions.js`):** a new "Jump" line.
- **Checked:** the guide played through in headless Chrome with real key presses (walk, bike, ride, jump, then "Press O"), in order; the jump step over the real street by day; the ? panel; `npm run check` street in day, sunset and night: no console errors.
- **Not checked:** other window sizes; frame rate on a real computer. The far towers are black in the cloud pictures (no graphics card there), as before.
**State:** committed 2026-12-30.
