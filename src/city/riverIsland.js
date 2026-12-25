// The planted island between the two halves of the river road beside IFC One Saigon (it was bare ground showing through a gap in the road).
// Red and white kerb, a flower rim, lily drifts, a line of palms with flame-coloured shrubs, warm lights in the beds. The planting is my own design.
import * as THREE from 'three';
import { cyl, box, inside, merge, mesh, instances, farCopy, rng } from './kit.js';
import { MAT } from './materials.js';
import { turf, beds, CORAL, GOLD, MAGENTA } from './underBridge.js';
import { palm, plant, shrub, leafMaterial, shadeTree } from './plants.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';

// the edges of the two carriageways, measured on the road mesh: [z, west x, east x]
const EDGES = [[1067, -365.8, -353.8], [1076, -368, -356], [1088, -371.2, -359.2], [1100, -374.8, -362.8], [1108, -377.6, -365.6], [1116, -382, -368], [1124, -386.4, -370.8], [1132, -392.4, -374], [1136, -396, -376], [1140, -400.4, -380.8], [1144, -404.4, -389.6], [1148, -411.2, -399.2]];
const IN = 0.75, Y = 0.42;
const west = EDGES.map(([z, w]) => [w + IN, z]), east = EDGES.map(([z, , e]) => [e - IN, z]);
const nose = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * i / 6, [w, z] = west[0], e = east[0][0]; return [(w + e) / 2 - Math.cos(a) * (e - w) / 2, z - Math.sin(a) * 2.2]; });
const ISLAND = [...nose, ...east.slice(1), [-413.5, 1149.6], ...west.slice(1).reverse()];
const LAMPS = [[-371.7, 1094.4], [-395, 1136.7], [-395.6, 1144.8], [-373.6, 1126.2], [-364, 1098.2]];
export const islandLawn = (x, z) => (x < -414 || x > -353 || z < 1064 || z > 1150 ? null : inside(ISLAND, x, z) ? Y : null);

export function riverIsland() {
  const g = new THREE.Group(), kerb = [], r = rng(915), pots = [], pools = []; g.name = 'riverIsland';
  let run = 0;   // the painted kerb: 1 m blocks, red and white in turn, following the outline
  ISLAND.forEach(([x, z], i) => {
    const [X, Z] = ISLAND[(i + 1) % ISLAND.length], L = Math.hypot(X - x, Z - z), n = Math.max(1, Math.round(L)), ry = Math.atan2(X - x, Z - z);
    for (let k = 0; k < n; k++, run++) { const t = (k + 0.5) / n; kerb.push(box(0.32, 0.5, L / n + 0.03, run % 2 ? 0xf3eee2 : 0xc2453a, x + (X - x) * t, 0.31, z + (Z - z) * t, ry)); }
  });
  const mid = (z) => { const k = Math.max(1, EDGES.findIndex((e) => e[0] >= z)), a = EDGES[k - 1], b = EDGES[k] ?? a, t = (z - a[0]) / (b[0] - a[0] || 1); return (a[1] + a[2] + (b[1] + b[2] - a[1] - a[2]) * t) / 2; };
  const far = (x, z, d) => LAMPS.every(([a, b]) => Math.hypot(a - x, b - z) > d);
  const palms = [], shade = [];
  for (let z = 1072; z < 1143; z += 7.5) { const x = mid(z); if (far(x, z, 2.6)) (z > 1118 ? shade : palms).push({ x, y: Y - 0.04, z, ry: r() * 6, s: z > 1118 ? 1.05 : r.range(0.78, 0.9) }); }
  // round clipped mounds between the palms, lit from inside the bed after dark
  for (let z = 1075.7; z < 1140; z += 7.5) { const x = mid(z); if (!far(x, z, 1.6)) continue; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; pots.push({ x: x + Math.cos(a) * 0.85, y: Y, z: z + Math.sin(a) * 0.85, s: 0.95, ry: a }); } pots.push({ x, y: Y + 0.3, z, s: 1.25 }); pools.push({ x, y: Y + 0.05, z, r: 6.5, halo: 0 }); }
  const free = (x, z) => far(x, z, 0.7);
  g.add(turf(ISLAND, Y), mesh(merge(kerb), MAT.stone()), beds(ISLAND, Y, { seed: 23, free, colours: [CORAL, GOLD, MAGENTA], rim: 0.9, belt: 1.3, drift: 0.2, run: 9 }),
    farCopy(instances(shrub(826, [0xd9582f, 0x8a9a30, 0xe8893a]), leafMaterial, pots, false)),
    plant(palm(41), palms), plant(shadeTree(842, undefined, [0xff7a2e, 0xf2542a]), shade), lightPools(pools, { power: 0.55, color: 0xffc27a }));
  // little bollard lights along both edges
  const post = [], cap = [];
  for (const side of [west, east]) for (let i = 1; i < side.length - 1; i++) { const [x, z] = side[i], s = side === west ? 0.55 : -0.55; post.push(cyl(0.06, 0.07, 0.6, 0x2b3330, x + s, Y + 0.3, z, 10)); cap.push(cyl(0.075, 0.075, 0.1, 0xfff0d6, x + s, Y + 0.6, z, 10)); }
  g.add(mesh(merge(post)), new THREE.Mesh(merge(cap), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffc27a, 2)));
  return g;
}
