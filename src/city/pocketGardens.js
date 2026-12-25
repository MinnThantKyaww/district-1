// Two small places that were bare ground (2026-12-25), both my own planting design:
//   1. the forecourt of the Bach Dang ferry hall: the map's green polygon covers its paving, so blades of grass grew out of the granite. Two long
//      flower beds now stand behind the white crowd barriers (the barriers and cones are real, Street View March 2026); the paving is clean.
//   2. the open paving on Ham Nghi between the west-end block and IFC One Saigon: a shaded square with a ring seat round a flowering tree,
//      two long beds along the kerb, benches and three cafe tables in front of the shops.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, rod, v3, merge, mesh, paint, rng, inside, instances, farCopy } from './kit.js';
import { turf, coping, beds, bench, edgeDist, CORAL, WHITE, GOLD, MAGENTA } from './underBridge.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';
import { fairyLights, treeSpots } from './walkLights.js';
import { lightPools } from './glow.js';
import { surfaced } from './textures.js';
import { parasol } from './parasol.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
const BED_Y = 0.3;
// behind the barriers, either side of the pale path that crosses the forecourt
const FORE = [[[-295.2, 540.6], [-292.8, 540.6], [-292.8, 547.4], [-295.2, 549.6]], [[-295.2, 554.6], [-292.8, 552.4], [-292.8, 557.6], [-295.2, 559]]];
// for carpet.js: height of the mown lawn, false for paving, null for not this place
export const pocketLawn = (x, z) => (x < -297 || x > -279 || z < 538.6 || z > 567 ? null : FORE.some((b) => inside(b, x, z) && edgeDist(b, x, z) > 0.3) ? BED_Y + 0.01 : false);

const C = [-478.5, 1064.5];   // the middle of the square
const along = ([ax, az], [bx, bz], t) => [ax + (bx - ax) * t, az + (bz - az) * t];
const FACE = [[-491.1, 1064.8], [-484.6, 1078.1]], OUT = [0.898, -0.439];   // the shop fronts behind it, and the way they look
const TABLES = [0.12, 0.62, 1.12].map((t) => { const [x, z] = along(...FACE, t); return [x + OUT[0] * 3.6, z + OUT[1] * 3.6]; });
const BENCHES = [[-484.6, 1056.4, C], [-472.8, 1056.2, C], [-470.9, 1068.2, C]];
// people sitting here: [x, z, facing] for forecourtLife.js
export const pocketSeats = () => [
  ...TABLES.flatMap(([x, z], i) => [-1, 1].filter((s) => i !== 1 || s > 0).map((s) => [x - OUT[1] * 0.72 * s, z + OUT[0] * 0.72 * s, Math.atan2(OUT[1] * s, -OUT[0] * s)])),
  ...BENCHES.slice(0, 2).map(([x, z, [p, q]]) => [x, z, Math.atan2(p - x, q - z)]),
];

export function pocketGardens() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], trees = [], fairy = [], bush = [], bloom = [], r = rng(1225); g.name = 'pocketGardens';
  const bed = (q, seed, colours, foot, o = {}) => { g.add(turf(q, BED_Y), beds(q, BED_Y + 0.02, { seed, colours, belt: 0.9, drift: 0.2, ...o })); coping(q, foot + 0.24, stone, { w: 0.24, foot }); };
  FORE.forEach((q, i) => bed(q, 1230 + i, [CORAL, WHITE, GOLD], 0.04, { run: 7 }));

  // ---- the square on Ham Nghi ----
  const [cx, cz] = C;
  const ring = (R0, R1, n, tones, y) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, m = (R0 + R1) / 2; stone.push(box(R1 - R0, 0.05, m * Math.PI * 2 / n + 0.02, tones[i % tones.length], cx + Math.cos(a) * m, y, cz + Math.sin(a) * m, -a)); } };
  ring(1.9, 3.2, 36, [0xe4dccb, 0xd6cab5], 0.03); ring(3.2, 3.5, 44, [0x8f5a48, 0x9b6450], 0.034); ring(3.5, 4.9, 52, [0xd9cfbd, 0xc9bda8, 0xe4dccb], 0.03); ring(4.9, 5.15, 60, [0x8f5a48, 0x9b6450], 0.034);
  for (let i = 0; i < 40; i++) {
    const a = (i + 0.5) / 40 * Math.PI * 2, px = Math.cos(a), pz = Math.sin(a);
    stone.push(box(0.26, 0.42, 0.28, 0xcfc5b3, cx + px * 1.6, 0.22, cz + pz * 1.6, -a)); wood.push(box(0.54, 0.06, 0.27, i % 2 ? 0xa87545 : 0x9a6a3c, cx + px * 1.84, 0.46, cz + pz * 1.84, -a));
    if (i % 5 === 0) metal.push(box(0.06, 0.42, 0.08, 0x34383c, cx + px * 2.02, 0.22, cz + pz * 2.02, -a));
  }
  g.add(mesh(paint(new THREE.CylinderGeometry(1.5, 1.5, 0.4, 36).translate(cx, 0.2, cz), 0x4a3a2a), std()));
  for (let i = 0; i < 17; i++) { const a = i / 17 * Math.PI * 2; bloom.push({ x: cx + Math.cos(a) * 1.15, y: 0.4, z: cz + Math.sin(a) * 1.15, ry: a * 3, s: 0.8 }); }
  g.add(plant(shadeTree(846, [0x4a9a22, 0x6aa828], [0xf0b93a, 0xf6d05a]), [{ x: cx, y: 0.33, z: cz, s: 0.9, ry: 2 }], false)); treeSpots(fairy, cx, cz, 0.9, 0, r, 0.33);

  // two beds along the kerb with a way in between them, a third beside the round tower
  const sweep = (pts, w) => { const L = [], R = [], c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => v3(x, 0, z))); for (let i = 0; i <= 12; i++) { const p = c.getPointAt(i / 12), t = c.getTangentAt(i / 12), h = w * (0.55 + 0.45 * Math.sin(Math.PI * i / 12)); L.push([p.x - t.z * h, p.z + t.x * h]); R.push([p.x + t.z * h, p.z - t.x * h]); } return [...L, ...R.reverse()]; };
  bed(sweep([[-491, 1053.1], [-486, 1053.5], [-481, 1053.8]], 1), 1240, [GOLD, WHITE], 0); bed(sweep([[-476, 1053.9], [-471.5, 1054.1], [-467, 1054.4]], 1), 1241, [MAGENTA, WHITE], 0);
  for (const [x, z] of [[-488.8, 1053.3], [-483.2, 1053.7], [-473.8, 1054], [-469.2, 1054.2]]) { const s = r.range(0.72, 0.84); trees.push({ x, z, ry: r() * 6, s }); treeSpots(fairy, x, z, s, 0, r, 0); }
  // the way in: pale slabs with a red line each side, from the kerb to the ring
  for (let i = 0; i < 11; i++) { const z = 1050.6 + i * 0.8; for (let j = -1; j <= 1; j++) stone.push(box(0.78, 0.05, 0.78, [0xe4dccb, 0xd6cab5, 0xddd3c0][(i * 2 + j + 3) % 3], cx + j * 0.8, 0.028, z)); for (const s of [-1.33, 1.33]) stone.push(box(0.2, 0.05, 0.8, i % 2 ? 0x8f5a48 : 0x9b6450, cx + s, 0.028, z)); }
  for (const [x, z, [p, q]] of BENCHES) bench(x, 0.02, z, Math.atan2(z - q, p - x), wood, metal, 2.2);
  // clipped bushes in pale bowls at the corners of the ring
  for (const a of [0.35, 2.4, 3.6, 5.2]) { const x = cx + Math.cos(a) * 5.9, z = cz + Math.sin(a) * 5.9; stone.push(cyl(0.6, 0.4, 0.6, 0xe2dacb, x, 0.31, z, 28), cyl(0.66, 0.64, 0.08, 0xefe8da, x, 0.62, z, 28)); for (let i = 0; i < 7; i++) bush.push({ x: x + (i ? Math.cos(i) * 0.25 : 0), y: 0.56 + (i ? 0 : 0.2), z: z + (i ? Math.sin(i) * 0.25 : 0), s: 0.7, ry: i }); }
  // cafe tables under parasols in front of the shops
  TABLES.forEach(([x, z], i) => {
    metal.push(...parasol(x, 0.02, z, [0xc9583a, 0xf3ead6, 0x2f6b62][i], { r: 1.4 })); wood.push(cyl(0.42, 0.42, 0.045, 0xe9dcc4, x, 0.74, z, 24)); metal.push(cyl(0.24, 0.27, 0.03, 0x34383c, x, 0.04, z, 18), cyl(0.05, 0.04, 0.1, 0xffffff, x + 0.18, 0.81, z + 0.05, 12), cyl(0.05, 0.04, 0.1, 0xffffff, x - 0.16, 0.81, z - 0.1, 12));
    for (const s of [-1, 1]) { const u = -OUT[1] * 0.72 * s, v = OUT[0] * 0.72 * s, a = -Math.atan2(v, u); wood.push(box(0.44, 0.05, 0.44, 0xb07a45, x + u, 0.45, z + v, a), box(0.05, 0.42, 0.44, 0xb07a45, x + u * 1.3, 0.71, z + v * 1.3, a)); for (const e of [-0.18, 0.18]) for (const f of [-0.18, 0.18]) metal.push(rod(v3(x + u + e, 0.44, z + v + f), v3(x + u + e * 1.15, 0.02, z + v + f * 1.15), 0.014, 0.012, 0x34383c, 5)); }
  });

  const flat = (l) => mergeGeometries(l.map((p) => (p.index ? p.toNonIndexed() : p)));
  g.add(farCopy(instances(shrub(847, [0x3d7a2c, 0x5a9a3a]), leafMaterial, bush, false)), farCopy(instances(flowerClump(848, CORAL), leafMaterial, bloom, false)), fairyLights(fairy));
  g.add(plant(shadeTree(99, [0x4a9a22, 0x6aa828]), trees, false), mesh(flat(stone), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })));
  g.add(lightPools([{ x: cx, y: 0.07, z: cz, r: 9, halo: 0 }, ...TABLES.map(([x, z]) => ({ x, y: 0.05, z, r: 4, halo: 0 })), { x: -486, y: 0.05, z: 1057, r: 7, halo: 0 }, { x: -471, y: 0.05, z: 1058, r: 7, halo: 0 }], { power: 1.2, color: 0xffc98a }));
  return g;
}
