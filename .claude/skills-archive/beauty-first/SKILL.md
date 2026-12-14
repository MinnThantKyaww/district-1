---
name: beauty-first
description: Aesthetic pass that makes a place prettier than the real one while staying recognisable. Apply to every new or changed thing in the Saigon 3D world (buildings, streets, water, parks, plazas, props, people, lights), during the build and again before saying it is done. The user's standing wish: "adding aesthetic more than reality".
---

# Beauty first: recognisable, then more beautiful than real

Reference photos decide **what and where** (place, silhouette, layout, names, signature details). This skill decides **how it looks**. Where the real thing is dull, stained, cluttered or grey, show its best day.

## Keep true (never "improve" these)
- Position, size, orientation and silhouette of real buildings, roads and landmarks.
- Names and Vietnamese diacritics on signs. No invented brands, no phone numbers or websites.
- `docs/ART_DIRECTION.md`: stylised realism, not low-poly, no AI slop, no Chinese-style motifs.

## Make more beautiful (do these on every generation)
| Subject | Real | Show instead |
| --- | --- | --- |
| Water | flat, murky, still | clear jade-to-teal, floor pattern bent by ripples, mirror reflection, glints, low fountain jets, lamps under water at night (`poolwater.js` is the worked example) |
| Green | patchy, dusty | full leafy shapes, never a smooth ball or a box; clipped hedges with leaves; flower masses, one colour per bed (coral, white, yellow, magenta) |
| Stone and paving | stained, one tone | warm granite, visible joints, a pale coping or border line, two tones in a pattern |
| Walls and facades | grime, air-con clutter | clean, with rhythm; one accent colour repeated two or three times |
| Metal and carving | dull brown | warm copper or bronze that catches light |
| Night | dark patches, mixed lamps | warm lit edges, under-water and uplights, soft glow on signs; nothing important left black |
| Empty ground | bare | something with a purpose: planting, seats, people, a pattern. Not random dots |

## The pass (in order)
1. **Primitives out.** Any bare sphere, box or cylinder a visitor can see up close gets real shape, edge or leaves.
2. **One hero, clear frame.** Each view has one thing the eye goes to first. Nothing large and plain in front of it.
3. **Colour.** Warm stone against cool water and sky; one flower or brand accent; no neon green, no muddy olive.
4. **Layers.** Foreground, subject, background all have something.
5. **Light and motion.** Check day, sunset and night. Add one quiet moving thing where it helps (water, wind, jets).
6. **Postcard test.** Screenshot at eye height and from the drone. Would the user post it? If not, fix the weakest part and shoot again.

## Cost rules (beauty must not make it lag)
- Instance repeats, merge static parts, `farCopy` heavy models, `mergeGeometries([])` guard.
- Small hedge shrubs do not cast shadows; a dark core casts one for them.
- A mirror (`Reflector`) is a second render: draw it only near the camera, every other frame, one per area.
- Measure fps before and after at the same camera.

## Report
Say what was made more beautiful than real, so the user knows where it differs from the photo. Log it in `PROGRESS.md`.
