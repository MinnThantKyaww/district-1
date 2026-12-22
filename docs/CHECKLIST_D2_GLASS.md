# Checklist: glass on the Thủ Thiêm (D2) side, 2026-12-21

Scope: the glass of every building on the Thủ Thiêm bank inside the main area (around Ba Son bridge). Question asked: which buildings still lack mirror (reflective) glass, and is it tidy in day, sunset and night.
Out of scope: District 1 buildings, far skyline towers (far.js, allowed to be simpler), shapes and layout of the buildings.

Scores (1 to 10) are for the glass look only, judged from screenshots, not measured.

## Buildings, north to south

| | Building | Glass now | Seen (view, light) | Glass score |
|---|---|---|---|---|
| [x] | The Galleria Residence (towers) | mirror, panes only (slabs stay concrete) | `galleria` + eye height; day, sunset, night | 7 |
| [x] | The Galleria Residence (glass base) | mirror upper floors; shop fronts kept clear | `galleria` eye height; day, sunset, night | 6 |
| [x] | The Hallmark | mirror curtain wall, tilted panes | street + drone; day, sunset, night | 7 |
| [~] | The METT | mirror curtain wall | wide Metropole view; day, sunset, night | 6. Seen only from far |
| [x] | The Crest | mirror panes in its flat walls (same wall as Galleria) | close from the street; day, sunset, night | 6 |
| [x] | Metropole podium glass | weaker mirror | Hallmark street view; day, sunset, night | 6 |
| [x] | The Opera Residence | mirror glass, staggered panes; black patches on low floors fixed | `opera` + close; day, sunset, night | 7 |
| [x] | City Planning Exhibition Center | mirror dark glass in the cleft and lobby | `expo`; day, sunset, night | 6 |
| [x] | Highlands, KATINAT, LĀR (round glass cafés) | left clear on purpose: the real cafés are see-through glass pavilions | each café view: day, sunset, night (2026-12-22) | n/a |
| [x] | Glass roof over the garden | left clear on purpose (open canopy) | not re-shot | n/a |

## Scans and checks
- `npm run check -- --views=opera,galleria,expo,drone` (day, sunset, night): passed, no console errors (fps from headless Chrome).
- All mirror materials received their reflection map (41 of 41) in day, sunset and night.
- Test chrome balls: the reflection shows sky, clouds, a skyline line and land (tmp/glass/mirror-reflection-test-balls.png).
- No flicker, sunk or floating scans were run: this change only touched materials, not geometry.

## Known and left
- Reflections show sky, skyline and land, not the real buildings next door.
- Fixed 2026-12-22: The Hallmark's fins are darker aluminium now (0x7d8f9b), so the tower reads as dark mirror glass from the drone.
- Fixed 2026-12-22: the Exhibition Center's silver skin mirrors the sky (pink at sunset), and its blue night uplight wash is softer (1.0 to 0.6). It's still bright on purpose, as an uplit facade.

## Later
- Done 2026-12-22: the shared tower glass (`glassMaterial` in marina.js) is mirror glass now, so the Marina towers, Nexus, Le Meridien, Waterfront, Vietcombank, Hilton, Lotte's dark glass, The Landmark and the far skyline's glass towers all mirror (61 mirror materials).
- Far towers that use plain window pictures (far.js `facade`) stay matte; they are far away.
- In this three.js version, every other material that uses the shared sky reflection ignores its own envMapIntensity.
