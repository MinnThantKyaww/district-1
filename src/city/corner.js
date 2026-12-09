// The corner between the riverside walk and the waterbus station (world metres).
// From the satellite view: a concrete river wall that runs straight down to the
// station hall, a grey paved apron beside it with one dense planted island, and,
// further north, the wedge-shaped platform that sticks out into the river with a
// small white shelter and dark trees. The shoreline itself is in bason.json and
// layout.js (EDGE).
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, solid, instances, inside, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, shadeTree, plant, mangrove, leafMaterial } from './plants.js';
import { surfaced } from './textures.js';

const STONE = 0xc9c2b2, GRANITE = 0x7c7a76, WHITE = 0xf1efe8, DARK = 0x2b3138;
const WALL = [[74, 277], [70.5, 295], [66.5, 313]];                    // the river wall south of the notch
const PLAZA = [[74.5, 277], [84, 281.5], [95, 289], [102, 298], [104, 312], [88, 309], [76, 307], [67.8, 308]];
// an irregular island, as in the satellite view, not a neat polygon
const ISLAND = (() => {
  const r = rng(2203);
  return Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * Math.PI * 2, k = 1 + r.range(-0.2, 0.22) + Math.sin(a * 3 + 1) * 0.1;
    return [91 + Math.cos(a) * 11.5 * k, 296.5 + Math.sin(a) * 9 * k];
  });
})();
// the strip between the plaza and the station deck: drawn here as a designed garden so the rough map
// patches underneath (far.js greens and footpaths) no longer show
const GAP = [[66.9, 307.2], [76, 306.4], [88, 308.4], [104.6, 311.4], [105.2, 318.5], [99.8, 325.0], [65.6, 312.6]];
const warm = new THREE.MeshStandardMaterial({ color: 0xffe2a6, emissive: 0xffb54d, emissiveIntensity: 0.9 });

const flat = (ring, y, color, kind) => {
  const geo = new THREE.ShapeGeometry(new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(Math.PI / 2).translate(0, y, 0);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide });
  const out = new THREE.Mesh(geo, kind ? surfaced(m, kind) : m);
  out.receiveShadow = true;
  return out;
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const along = (line, step) => {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const n = Math.max(1, Math.round(Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) / step));
    for (let k = 0; k < n; k++) out.push(lerp(line[i - 1], line[i], k / n));
  }
  out.push(line[line.length - 1]);
  return out;
};
const segment = (a, b, w, h, y, color) => box(w, h, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.05, color, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]));

export function corner() {
  const g = new THREE.Group(), random = rng(4417);
  const parts = [], bulbs = [], trees = [], bushes = [], lows = [], rocks = [], fringe = [];

  // --- the apron: grey paving up to the wall, a granite band along its edge
  g.add(flat(PLAZA, 0.32, 0xb9b3a7, 'paver'));
  for (let i = 0; i < PLAZA.length; i++) {
    const a = PLAZA[i], b = PLAZA[(i + 1) % PLAZA.length];
    if (i === 7) continue; // the wall side has its own coping
    parts.push(segment(a, b, 0.5, 0.1, 0.36, 0xa59f93));
  }

  // --- river wall: concrete coping, a rail with posts, rubble and mangrove at the foot
  const wall = along(WALL, 1.8);
  for (let i = 1; i < WALL.length; i++) {
    parts.push(segment(WALL[i - 1], WALL[i], 0.9, 0.45, 0.2, 0xd7d0c0));
    for (const y of [0.6, 1.2]) parts.push(rod(v3(WALL[i - 1][0] + 0.2, y, WALL[i - 1][1]), v3(WALL[i][0] + 0.2, y, WALL[i][1]), 0.04, 0.04, 0xc9ced2, 6));
  }
  for (const [x, z] of wall) parts.push(box(0.08, 1.25, 0.08, 0xc9ced2, x + 0.2, 0.66, z));
  for (let t = 0; t <= 1.001; t += 1 / 19) {
    const [x, z] = lerp(WALL[0], WALL[2], t);
    for (let k = 0; k < 4; k++) {
      const out = k * 0.55 + random.range(-0.15, 0.15);
      rocks.push(ball(random.range(0.5, 0.95), random.pick([0x7b776d, 0x6b6862, 0x8a857a, 0x5d5a52]), x - out * 0.95 - 0.35, -0.2 - k * 0.55 + random.range(-0.2, 0.1), z + out * 0.3 + random.range(-0.3, 0.3), 0, 1.35, 0.6, 1.0));
    }
    if (random() < 0.55) fringe.push({ x: x - 1.4 + random.range(-0.4, 0.4), y: -1.4, z: z + random.range(-0.6, 0.6), s: random.range(0.4, 0.8), ry: random() * 6 });
  }
  g.add(plant(mangrove(6), fringe));

  // --- one dense planted island in the middle of the apron
  // raised bed: groundcover instead of bare soil, a granite kerb you can sit on (timber tops), a clipped hedge
  // just inside it, then layered shrubs and flowering bushes toward the trees in the middle
  g.add(flat(ISLAND, 0.62, 0x3d6f2c));
  const seatTop = [], flowers = [];
  const cx = ISLAND.reduce((a, p) => a + p[0], 0) / ISLAND.length, cz = ISLAND.reduce((a, p) => a + p[1], 0) / ISLAND.length;
  for (let i = 0; i < ISLAND.length; i++) {
    const a = ISLAND[i], b = ISLAND[(i + 1) % ISLAND.length];
    parts.push(segment(a, b, 0.55, 0.45, 0.43, 0x9a958c));
    if (i % 3 !== 2) seatTop.push(segment(lerp(a, b, 0.08), lerp(a, b, 0.92), 0.42, 0.06, 0.69, 0xa8743f));
  }
  for (const [x, z] of along([...ISLAND, ISLAND[0]], 0.9)) {
    const k = 0.9 - 1.1 / Math.hypot(x - cx, z - cz); // pull inward ~1 m
    const hx = cx + (x - cx) * k, hz = cz + (z - cz) * k;
    bushes.push({ x: hx, y: 0.6, z: hz, s: 0.75, ry: x });
  }
  for (let n = 0, tries = 0; n < 240 && tries < 3000; tries++) {
    const x = 78 + random() * 26, z = 284 + random() * 24;
    if (!inside(ISLAND, x, z)) continue;
    const d = Math.hypot((x - cx) / 11, (z - cz) / 9);
    if (d > 0.82) continue;
    n++;
    if (n % 5 === 0) bushes.push({ x, y: 0.6, z, s: random.range(1.2, 1.9), ry: random() * 6 });
    else lows.push({ x, y: 0.6, z, s: random.range(0.8, 1.3), ry: random() * 6 });
    if (n % 3 === 0 && d > 0.45) for (let k = 0; k < 5; k++) flowers.push(new THREE.IcosahedronGeometry(0.09, 0).translate(x + random.range(-0.35, 0.35), 0.95 + random() * 0.3, z + random.range(-0.35, 0.35)));
  }
  g.add(new THREE.Mesh(merge(seatTop.map((geo) => { geo.deleteAttribute('color'); return geo; })), new THREE.MeshStandardMaterial({ color: 0xa8743f, roughness: 0.6 })));
  g.add(new THREE.Mesh(merge(flowers), new THREE.MeshStandardMaterial({ color: 0xe8508f, roughness: 0.7, flatShading: true })));

  // paving: light granite bands every 3 m across the grey apron, skipping the bed
  for (let x = 72; x <= 104; x += 3) for (let z = 278; z <= 311; z += 1) {
    if (inside(PLAZA, x, z + 0.5) && !inside(ISLAND, x, z + 0.5) && Math.hypot((x - cx) / 12.5, (z + 0.5 - cz) / 10) > 1) parts.push(box(0.35, 0.02, 1.0, 0xd8d2c4, x, 0.335, z + 0.5));
  }
  for (let z = 279; z <= 311; z += 3) for (let x = 68; x <= 104; x += 1) {
    if (inside(PLAZA, x + 0.5, z) && !inside(ISLAND, x + 0.5, z) && Math.hypot((x + 0.5 - cx) / 12.5, (z - cz) / 10) > 1) parts.push(box(1.0, 0.02, 0.35, 0xd8d2c4, x + 0.5, 0.336, z));
  }
  // shade trees in square iron grates along the road edge
  for (const [a, b] of [[PLAZA[0], PLAZA[1]], [PLAZA[1], PLAZA[2]], [PLAZA[2], PLAZA[3]], [PLAZA[3], PLAZA[4]]]) {
    for (const t of [0.5]) {
      const [x, z] = lerp(a, b, t), k = 2.2 / Math.hypot(cx - x, cz - z), tx = x + (cx - x) * k, tz = z + (cz - z) * k;
      parts.push(box(1.6, 0.04, 1.6, 0x3a3d40, tx, 0.34, tz), box(1.2, 0.05, 1.2, 0x4a3524, tx, 0.335, tz));
      trees.push({ x: tx, y: 0.34, z: tz, s: 0.8, ry: tx });
    }
  }
  for (const [x, z, s] of [[84.5, 297, 0.75], [91, 291.5, 0.85], [95.5, 297, 0.7], [89, 301.5, 0.8], [98.5, 292.5, 0.6], [82.5, 291, 0.6]]) trees.push({ x, y: 0.62, z, s, ry: x });

  // --- benches and lamps along the wall
  for (const t of [0.22, 0.52, 0.82]) {
    const [x, z] = lerp(WALL[0], WALL[2], t);
    const bx = x + 3.2, ry = Math.atan2(WALL[2][0] - WALL[0][0], WALL[2][1] - WALL[0][1]);
    parts.push(box(0.5, 0.08, 1.9, 0x9b6a3e, bx, 0.52, z, ry), box(0.08, 0.5, 1.9, 0x9b6a3e, bx + 0.28, 0.82, z, ry), box(0.4, 0.46, 0.1, DARK, bx, 0.28, z - 0.7, ry), box(0.4, 0.46, 0.1, DARK, bx, 0.28, z + 0.7, ry));
  }
  for (const t of [0.1, 0.4, 0.7, 1]) {
    const [x, z] = lerp(WALL[0], WALL[2], t);
    parts.push(cyl(0.07, 0.1, 4.2, DARK, x + 2.2, 2.4, z, 8), box(0.8, 0.08, 0.12, DARK, x + 2.6, 4.45, z));
    bulbs.push(orb(0.2, 0.12, 0.2, 0xfff3cf, x + 2.9, 4.4, z, 12));
  }

  // --- the wedge platform: a small white shelter, dark trees and clipped shrubs
  const [sx, sz] = [75, 246];
  parts.push(box(3.6, 0.35, 3.6, 0xdad4c6, sx, 0.5, sz), soft(3.8, 0.22, 3.8, 0.04, WHITE, sx, 3.2, sz));
  for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) parts.push(box(0.18, 2.6, 0.18, WHITE, sx + dx, 1.85, sz + dz));
  parts.push(box(2.6, 0.16, 0.6, 0x9b6a3e, sx, 0.84, sz - 0.9), box(2.6, 0.16, 0.6, 0x9b6a3e, sx, 0.84, sz + 0.9));
  for (const [x, z, s] of [[69, 236, 0.95], [81, 252, 1.0], [70.5, 224, 0.8], [84, 240, 0.9], [68, 254, 0.7]]) trees.push({ x, y: 0.32, z, s, ry: z });
  for (let i = 0; i < 40; i++) {
    const a = random() * 6.283, r = 3 + random() * 7;
    bushes.push({ x: 79 + Math.cos(a) * r * 0.9, y: 0.32, z: 244 + Math.sin(a) * r, s: random.range(0.8, 1.5), ry: random() * 6 });
  }

  // --- garden strip south of the plaza: one lawn, two paved paths that continue the plaza paving to the
  // station deck, a granite edge, a flowering hedge on the road side, trees, benches and bollard lights
  g.add(flat(GAP, 0.3, 0x5f9a3c, 'soft'));
  for (let i = 0; i < GAP.length; i++) parts.push(segment(GAP[i], GAP[(i + 1) % GAP.length], 0.3, 0.08, 0.32, 0xa59f93));
  const paths = [[[83, 307.6], [82.2, 312], [79.2, 317.6]], [[100.5, 310.8], [100.8, 316], [98.6, 322.6]], [[70.5, 307], [69.4, 312]]];
  for (const line of paths) for (let i = 1; i < line.length; i++) {
    parts.push(segment(line[i - 1], line[i], 2.6, 0.06, 0.32, 0xd3ccbd), segment(line[i - 1], line[i], 2.9, 0.04, 0.315, 0x9a958c));
    for (const [x, z] of along([line[i - 1], line[i]], 1.2)) parts.push(segment([x - 1.2, z], [x + 1.2, z], 0.03, 0.012, 0.352, 0xbdb5a4));
  }
  const hedge = [], blossoms = [];
  for (const [x, z] of along([[104.3, 312.5], [104.8, 318.4], [100.4, 323.8]], 0.7)) {
    hedge.push({ x: x - 0.4, y: 0.3, z, s: 0.7, ry: z });
    for (let k = 0; k < 3; k++) blossoms.push(new THREE.IcosahedronGeometry(0.08, 0).translate(x - 0.4 + random.range(-0.35, 0.35), 0.75 + random() * 0.2, z + random.range(-0.35, 0.35)));
  }
  bushes.push(...hedge);
  for (const [x, z, sc] of [[75.5, 310.5, 0.85], [90, 314.5, 0.95], [93.5, 319.5, 0.75], [86.5, 319, 0.7]]) trees.push({ x, y: 0.3, z, s: sc, ry: x });
  for (const [x, z] of [[72, 312.6], [88.2, 311.4], [95.2, 315.2]]) lows.push({ x, y: 0.3, z, s: 1.1, ry: x }, { x: x + 0.9, y: 0.3, z: z + 0.5, s: 0.9, ry: z });
  for (const [x, z, ry] of [[85.6, 309.9, -0.2], [97.2, 314.6, 0.1]]) parts.push(box(1.9, 0.08, 0.5, 0x9b6a3e, x, 0.75, z, ry), box(1.9, 0.5, 0.08, 0x9b6a3e, x, 1.0, z - 0.26, ry), box(0.1, 0.45, 0.45, DARK, x - 0.8, 0.52, z, ry), box(0.1, 0.45, 0.45, DARK, x + 0.8, 0.52, z, ry));
  for (const line of paths.slice(0, 2)) for (const [x, z] of along(line, 4)) {
    parts.push(cyl(0.09, 0.11, 0.8, DARK, x + 1.6, 0.7, z, 10));
    bulbs.push(cyl(0.085, 0.085, 0.12, 0xfff3cf, x + 1.6, 1.05, z, 10));
  }
  g.add(new THREE.Mesh(merge(blossoms), new THREE.MeshStandardMaterial({ color: 0xf06aa0, roughness: 0.7, flatShading: true })));

  g.add(mesh(merge(parts)), mesh(merge(rocks)), new THREE.Mesh(merge(bulbs), warm));
  g.add(plant(shadeTree(61, [0x2f7a24, 0x4a9a2a]), trees));
  g.add(instances(shrub(41, [0x2f7a24, 0x4a9a2a]), leafMaterial, bushes), instances(shrub(43, [0x3f8f2a, 0x6cb424]), leafMaterial, lows));
  return g;
}
