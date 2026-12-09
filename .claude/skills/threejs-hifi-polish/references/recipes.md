# Recipes (Three.js r16x+, no extra dependencies)

## Geometry
- **Curved glass corner:** an open quarter cylinder, `new THREE.CylinderGeometry(r, r, h, 28, 1, true, Math.PI, Math.PI / 2)`, covers the (-x,-z) quadrant. Pair it with a matching arc for the fascia and a thin steel stripe. Shorten the straight panes by `r` so they meet the arc.
- **Rounded-corner slabs:** build a `THREE.Shape` with `absarc` at the curved corner, then `ExtrudeGeometry(...).rotateX(π/2).translate(0, y + h, 0)`. Use it for the plinth, floor, roof and lit ceiling so no square corner pokes out past curved glass (first Phúc Long pass: silhouette 6 → 8). Also skip columns that fall inside the curve.
- **Soft edges:** use a rounded-box helper (here `soft(w,h,d,radius,…)`) for counters, planters, benches and cushions.
- **Mirrored builds:** build in a child group, then set `group.scale.z = -1; group.position.z = 2*cz`. Three.js fixes the face winding itself. Text textures need `map.wrapS = RepeatWrapping; map.repeat.x = -1`.
- **Faceted canopy:** a grid of points with small random height offsets, split into alternating triangles. Use `flatShading: true`, `metalness ≈ 0.9`, `roughness ≈ 0.2`, `side: DoubleSide`.
- **Blade sign:** a steel arm plus stacked thin discs (brand, white ring, brand). Its face sits at right angles to the wall so it reads from along the street.
- **Furled parasol:** a pole plus a slim cone (`cyl(0.04, 0.24, 1.7)`) plus a cap. Open parasol: a flat cone (`cyl(0.03, R, 0.45)`).
- **Single-sided text planes:** facing -x use `rotateY(-π/2)`, facing +x `rotateY(π/2)`, facing +z no rotation, facing -z `rotateY(π)`. This avoids mirrored lettering.

## Procedural canvas textures (512², repeat as needed)
- **Planks:** 16 rows of `hsl(24, 42%, 38–48%)` with dark 2 px gaps, faint grain streaks and one butt joint per row.
- **Pavers:** running bond of 128×64 blocks with ±5% lightness per block, sparse light and dark speckle and grey grout. Repeat 3×3.
- **Wave panel:** pale base with 6–8 sine polylines in a darker tint. Use `metalness ≈ 0.35` so it catches the sun.
- **Signs:** brand-colour fill with centred caps text. Set `emissiveMap` to the same map at intensity about 0.2 so it stays readable in shade.

Set `colorSpace = SRGBColorSpace` on colour maps and `anisotropy = 16`.

## Light
- **LED strip:** a thin box or arc with `emissive 0xffc870`, intensity 1.2–1.8, placed just under the fascia.
- **Warm interior:** pendant orbs (`emissive 0xffd98a`, about 0.7), a light back bar, and glass at `opacity ≈ 0.25` with `depthWrite: false`.
- **Dusk interior that reads from outside:** a lit back wall (emissive about 0.4), a faint warm floor tint (about 0.18), a pale counter and an emissive ceiling. Pendants alone leave the box dark.
- Let the existing bloom do the glow. Do not add point lights per shop; they are expensive and the shadow budget is shared.

## Performance
- Merge all static boxes of a building into one vertex-coloured mesh.
- Use one `InstancedMesh` per repeated prop (table, chair, shrub).
- Guard `merge([])`: skip empty lists.
- Use canvas textures of 512² or less for props and at most 1024² for hero signs.
