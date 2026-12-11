---
name: glasshouse-recipe
description: The method that makes the Glass House (the glass dome and its garden, src/city/glasshouse.js and src/city/garden.js) the best-looking place in the Saigon world, written down so lawns, parks, verges, flower beds, tree groups and plazas elsewhere can be raised to the same look without losing frame rate. Use when a green or planted area looks flat, sparse, neon, "like a carpet" or low-fidelity, or when asked to make a place look like the glass house.
---

# Glass House recipe

The Glass House looks real because of seven things together. Missing any one makes a place look like a game map.
Read `src/city/glasshouse.js` (53 lines) and `src/city/garden.js` once before using this; together they are the worked example.

## The pieces inside the Glass House (copy these, not just the idea)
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

## 0. A built frame around the planting
- The dome (`glasshouse.js`): a fine square grid of slim bars bent over the curve, a few heavy ribs, small braces, clear panes and a ring of columns, sides open. Pale steel (0xe9eee6, metalness 0.45), not grey boxes.
- It does three jobs: it frames the sky into a pattern, it gives scale (you can count the bars), and it puts something man-made and precise next to the soft, wild planting. That contrast is much of the look.
- Elsewhere, the same job is done by pergolas, shade sails, the bridge deck overhead, canopies, arcades and railings: a fine, repeated, well-made structure in front of or above the planting. Fine bars (5-8 cm), real joints, many repeats: one InstancedMesh or one merged mesh.

## 1. Real shapes, not pictures
- Every leaf is a small folded 3D leaf (`leafShape`) and every grass blade a curved, tapering strip (`grassTuft` in plants.js), drawn thousands of times with `InstancedMesh`.
- Trunks are ridged, tapering limbs along curved paths (`limb`), with roots, a lean and an odd branch. Never a cylinder with a ball on top.
- Scanned Poly Haven plants (`nature.js`: grass_medium_01, fern_02, flower_gazania, shrub_01, rock_moss_set_01, island_tree_02) mix in for realism.

## 2. Ground with shape and colour
- Ground is never one flat colour: moss and grass greens mixed by noise, worn soil, wet dark edges by water, sand along paths (`land()`).
- Gentle lumps and rises (`height()`), stones sunk into it, flagstones, fallen petals on paths.
- Greens stay in the garden's range: deep moss 0x4d6b22 to sunny 0x78992c, never pure neon.

## 3. Layers, no bare floor
Front to back: tall blades and ferns, flower drifts (clusters of one colour, 30-150 heads), low shrubs, bushes, trees. Planting gathers in drifts with open space between, not an even sprinkle.

## 4. Light that feels warm and alive
- Leaves glow when the sun is behind them (`through` in the foliage shader) and are dappled.
- The garden light turns golden (`golden` in main.js / look.js).
- Air has life: pollen, butterflies, light shafts, fish (`pollen`, `butterflies`, `sunShafts`).

## 5. Motion
Wind on blades and leaves from the shared `windTime`; patch shaders that move vertices must also move their shadow (customDepthMaterial).

## 6. Detail only where the camera can see it
The garden is small and seen close, so it can be dense. Everywhere else:
- Dense blades only near the camera (`src/city/carpet.js`: a grass field that follows the camera and fades out by 30 m).
- Heavy repeated models get `farCopy` / `lighterGeometry` (kit.js).
- Far away, the ground shader carries the look: colour patches, mowing stripes, dry patches, darker hollows (`grainGround` in textures.js).
- Check the drone view triangle count with `npm run profile -- --view=drone` before and after.

## Checklist for a place
1. Ground: patches, soil, edges, no single neon green.
2. Blades near camera, flower drifts, shrubs, trees with character.
3. Light and life: glow through leaves, one moving thing.
4. Screenshots day/sunset/night at eye height and from the drone view; triangles and fps compared with before.
5. Log in PROGRESS.md.

Art rules still apply (docs/ART_DIRECTION.md): Vietnamese planting (frangipani, bougainvillea, tamarind, rain trees, lotus), no Chinese-style motifs.
