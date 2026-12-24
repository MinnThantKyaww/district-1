// The ground round the Riverstage that was still bare: six stone planters that were mostly soil, the empty paving south of them, and the
// car park behind the SKY LED screen, which was sand with dots of bushes. On the satellite view (notes in PROGRESS.md) the car park is
// lined with rows of trees. My own design: the planting, the lotus court, the bay layout and the garden south of the bays. World coordinates.
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances, farCopy, rng, inside } from './kit.js';
import { surfaced } from './textures.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, bench, slabPath, lotusBowl, CORAL, WHITE, MAGENTA, GOLD } from './underBridge.js';
import { shadeTree, plant, palm } from './plants.js';
import { sedan, suv } from './cars.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
const BEDS = [], TURN = -0.32;
for (let col = 0; col < 3; col++) for (let row = 0; row < 2; row++) BEDS.push([106 + col * 10.5 - row * 6, 398 + row * 21]);
const bedAt = ([x, z], lx, lz) => [x + lx * Math.cos(TURN) + lz * Math.sin(TURN), z - lx * Math.sin(TURN) + lz * Math.cos(TURN)];

const west = (z) => 244.5 - 0.45 * (z - 357), east = (z) => 303 - 0.3125 * (z - 356);   // clear of the screen's legs, and the lot's far side
const ROWS = [361, 372, 383, 394], Y = 0.32, LAWN = [[west(400.4) + 0.5, 400.4], [east(400.4), 400.4], [east(419) , 419], [217.5, 419], [218.5, 413]];
const PATH = [[262, 400], [259, 405], [250, 410], [243, 414], [240, 419.6]];
const pathAway = (x, z) => { let d = 99; for (let i = 1; i < PATH.length; i++) { const [a, b] = PATH[i - 1], [c, e] = PATH[i], L = (c - a) ** 2 + (e - b) ** 2, t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / L)); d = Math.min(d, Math.hypot(x - a - t * (c - a), z - b - t * (e - b))); } return d; };

// for carpet.js: the height of the lawn where grass blades may stand
export function stageLawn(X, Z) {
  if (X < 130 || X > 300 || Z < 398 || Z > 452) return null;
  if (inside(LAWN, X, Z)) return pathAway(X, Z) > 1.2 && Z > 401 ? 0.34 : false;
  const c = Math.cos(-0.25), s = Math.sin(-0.25), dx = X - 166, dz = Z - 428, u = dx * c + dz * s, v = -dx * s + dz * c, e = (a, b) => (u / a) ** 2 + (v / b) ** 2;   // the sculpture garden in stage.js
  if (e(33.4, 22.4) > 1) return null;
  if (e(22.2, 14) < 1) return 0.39;
  return e(25.8, 17.4) > 1 && Math.abs(v) > 1.9 ? 0.34 : false;
}

export function stageGarden() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], paint = [], lamp = [], pools = [], r = rng(7411), palms = [], trees = [];
  g.name = 'stageGarden';
  // ---- the six planters: full of leaves, one pair of flower colours each, a slender palm or two and a timber seat along the walk ----
  const pairs = [[GOLD, WHITE], [MAGENTA, WHITE], [CORAL, GOLD]];
  BEDS.forEach((b, i) => {
    const poly = [[-4, -8.2], [4, -8.2], [4, 8.2], [-4, 8.2]].map(([x, z]) => bedAt(b, x, z));
    g.add(turf(poly, 0.86, 0x47762c), beds(poly, 0.87, { seed: 740 + i, colours: pairs[(i >> 1) % 3], belt: 1.7, drift: 0.9, step: 0.62, run: 9 }));
    for (const lz of [-3.6, 3.8]) { const [x, z] = bedAt(b, r.range(-0.6, 0.6), lz); (i % 2 ? palms : trees).push({ x, y: 0.8, z, s: i % 2 ? 0.55 + r() * 0.1 : 0.55, ry: r() * 6 }); }
    for (let k = 0; k < 24; k++) { const [x, z] = bedAt(b, 4.28, -5.4 + k * 0.47); wood.push(box(0.62, 0.06, 0.4, k % 2 ? 0xa87545 : 0x9a6a3c, x, 0.86, z, TURN)); }
    const [lx, lz] = bedAt(b, 4.7, 0); pools.push({ x: lx, y: 0.36, z: lz, r: 4.5, halo: 0 });
    for (const q of [-6.8, 6.6]) { const [x, z] = bedAt(b, 5.3, q); stone.push(box(0.26, 0.5, 0.26, 0x34383c, x, 0.55, z, TURN)); lamp.push(box(0.27, 0.12, 0.27, 0xffe2b0, x, 0.74, z, TURN)); }
  });
  // ---- the paving south of them: a round court with a lotus bowl, ring benches, radiating stone bands ----
  const O = [108, 440.6];
  for (const [r0, r1, k, tones] of [[2.6, 4.0, 40, [0xe2d9c8, 0xd2c7b3]], [4.03, 4.5, 44, [0x8f5a48, 0x9b6450]], [4.53, 7.4, 64, [0xd8cdb9, 0xc6baa5]], [7.43, 7.9, 72, [0x77716a, 0x857f77]]]) for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.05, m * Math.PI * 2 / k - 0.03, tones[i % 2], O[0] + Math.cos(a) * m, 0.36, O[1] + Math.sin(a) * m, -a));
  }
  g.add(lotusBowl(O[0], 0.37, O[1], 2.1)); pools.push({ x: O[0], y: 0.42, z: O[1], r: 9, halo: 0 });
  for (const a of [0.35, 1.9, 3.5, 5.05]) bench(O[0] + Math.cos(a) * 6.3, 0.38, O[1] + Math.sin(a) * 6.3, Math.PI - a, wood, metal);
  // ---- the car park: asphalt, kerbed rows of trees between the bays, cars, and a drive in from the street ----
  const slab = (pts, y) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), m = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), n = m.attributes.position.count; m.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [0.115, 0.12, 0.13][i % 3]), 3)); return m; };
  g.add(mesh(slab([[west(357.4), 357.4], [east(357.4), 357.4], [east(399.6), 399.6], [west(399.6), 399.6]], Y), surfaced(std({ roughness: 0.95 })), false));
  // the drive in from the street, across the footway, falling a little to the road
  const D = [286.4, 357.6], way = [0.371, -0.929], inn = (d, q) => [D[0] + way[0] * d - way[1] * q, D[1] + way[1] * d + way[0] * q];
  const LINE = [[-2.4, Y + 0.012], [-0.5, 0.478], [2.7, 0.478], [4.1, 0.326]];   // over the raised footway (0.46) and down to the road (0.31)
  for (let k = 1; k < LINE.length; k++) for (const [q0, q1, pale] of [[-2.5, 2.5], [-2.8, -2.5, 1], [2.5, 2.8, 1]]) {
    const [[d0, y0], [d1, y1]] = [LINE[k - 1], LINE[k]], part = slab([inn(d0, q0), inn(d0, q1), inn(d1, q1), inn(d1, q0)], 0), dp = part.attributes.position, dc = part.attributes.color;
    for (let i = 0; i < dp.count; i++) { const d = (dp.getX(i) - D[0]) * way[0] + (dp.getZ(i) - D[1]) * way[1]; dp.setY(i, y0 + (y1 - y0) * (d - d0) / (d1 - d0)); if (pale) dc.setXYZ(i, 0.58, 0.53, 0.44); }
    g.add(mesh(part, surfaced(std({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), false));
  }
  stone.push(box(east(399.8) - west(399.8), 0.2, 0.3, 0xc9c1b1, (east(399.8) + west(399.8)) / 2, 0.33, 399.8));
  for (const f of [west, east]) for (let z = 358.6; z < 399; z += 2.4) stone.push(box(0.28, 0.2, 2.46, 0xc9c1b1, f(z), 0.33, z, f === west ? -0.423 : -0.303));
  const cars = [[], []], tones = [0xf1efe8, 0x22252b, 0xb7bcc2, 0x8c1f24, 0x2f4f7a, 0xdfe1e2, 0x5a5f66];
  ROWS.forEach((t, k) => {
    const a = west(t + 3) + 6.2, b = east(t + 3) - 6.2, n = Math.floor((b - a) / 2.7), L = n * 2.7, last = k === 3;
    if (last) { stone.push(box(L + 1, 0.2, 0.28, 0xc9c1b1, a + L / 2, 0.34, 393.2)); }
    const strip = [[a - 0.5, t - 0.9], [a + L + 0.5, t - 0.9], [a + L + 0.5, t + 0.9], [a - 0.5, t + 0.9]];
    g.add(turf(strip, 0.45, 0x47762c), beds(strip, 0.46, { seed: 760 + k, colours: [k % 2 ? CORAL : WHITE, GOLD], rim: 0.5, belt: 0.6, drift: 0.2, step: 0.6 }));
    coping(strip, 0.36, stone, { w: 0.22 });
    for (let i = 1.5; i < n; i += 3) { const x = a + i * 2.7; if (Math.hypot(x - 264, t - 394) > 2 && Math.hypot(x - 264, t - 401) > 5) trees.push({ x, y: 0.44, z: t, s: 0.72 + r() * 0.12, ry: r() * 6 }); }
    if (last) return;
    for (let i = 0; i <= n; i++) paint.push(box(0.11, 0.02, 4.7, 0xe9e6dc, a + i * 2.7, Y + 0.012, t + 3.4));
    for (let i = 0; i < n; i++) if (r() < 0.42) cars[r() < 0.5 ? 0 : 1].push({ x: a + (i + 0.5) * 2.7, y: Y + 0.02, z: t + 3.5 + r.range(-0.15, 0.15), ry: r() < 0.7 ? 0 : Math.PI, color: tones[Math.floor(r() * tones.length)] });
    for (let x = a + 6; x < a + L - 4; x += 16) { paint.push(box(1.7, 0.02, 0.14, 0xe9e6dc, x, Y + 0.012, t + 7.9)); for (const q of [-1, 1]) paint.push(box(0.8, 0.02, 0.14, 0xe9e6dc, x + 0.6, Y + 0.012, t + 7.9 + q * 0.24, q * 0.65)); }
  });
  for (const [parts, list] of [[sedan(), cars[0]], [suv(), cars[1]]]) for (const { geo, mat, tinted } of parts) g.add(farCopy(instances(geo, mat, tinted ? list : list.map(({ color, ...p }) => p))));
  // ---- the garden south of the bays, under the big trees that were already there ----
  g.add(turf(LAWN, 0.335), beds(LAWN, 0.35, { seed: 777, free: (x, z) => pathAway(x, z) > 1.6, colours: [CORAL, WHITE, MAGENTA], belt: 1.5, drift: 0.12 }));
  coping(LAWN, 0.24, stone, { w: 0.26 });
  slabPath(PATH, 0.36, stone, { w: 1.7, seed: 71 });
  bench(253.6, 0.36, 411.8, 1.2, wood, metal); bench(246.8, 0.36, 409.4, -1.95, wood, metal);
  pools.push({ x: 250, y: 0.4, z: 410.5, r: 6, halo: 0 });
  g.add(mesh(merge(stone), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), mesh(merge(paint), std({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false));
  g.add(plant(shadeTree(57, [0x4a9a20, 0x62ad24]), trees), plant(palm(7417), palms));
  const l = mesh(merge(lamp), glowAtNight(std(), 0xffc878, 1.6)); l.castShadow = false;
  g.add(l, lightPools(pools, { power: 0.7, color: 0xffd9a0 }));
  return g;
}
