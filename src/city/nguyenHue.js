// The foot of Nguyễn Huệ walking street and the park behind Hotel Majestic. Both were bare paving.
// Photos seen on toptphochiminhaz.com, vienmaytinh.com, vietnamevisa.com and nomadotravel.app: a wide pale stone promenade between two one-way
// streets, a tree row along each kerb, long flower beds, a rounded flower island at the river end; the lotus fountain stands further up in reality.
// The bed layout, the stone pattern and the lotus bowls here are my own design. The park's outline follows the 2026 satellite view.
import * as THREE from 'three';
import { box, cyl, merge, mesh, rng, inside, instances, farCopy } from './kit.js';
import { surfaced } from './textures.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, bench, slabPath, lotusBowl, CORAL, WHITE, GOLD, MAGENTA } from './underBridge.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

const lawn = (ring, y) => { const m = turf(ring, y); Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); return m; };   // wins over the paving under it from far away too
// ---- the park behind the Majestic
export const MAJ_PARK = [[-360, 841], [-362.5, 867.5], [-376, 855.5], [-397, 836.5], [-408.5, 825.5], [-400, 804], [-387, 801], [-385, 838]];
const O = [-393.5, 820.5], Y = 0.13, PATHS = [[[-388.5, 826], [-380, 844], [-368, 847.5], [-357, 846]], [[-392.6, 814], [-392, 806], [-393.5, 797]], [[-398.5, 826.5], [-402, 832], [-406, 837]]];
const near = (x, z) => Math.min(Math.hypot(x - O[0], z - O[1]) - 6.4, ...PATHS.map((p) => { let d = 99; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t)); } return d - 1.0; }));
export const inMajPark = (x, z) => x < -355 && x > -410 && z > 799 && z < 870 && inside(MAJ_PARK, x, z);
export const majLawn = (x, z) => (inMajPark(x, z) ? (near(x, z) < 0.4 ? false : Y + 0.01) : null);   // for carpet.js: where blades may stand

export function majesticPark() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], r = rng(611); g.name = 'majesticPark';
  g.add(lawn(MAJ_PARK, Y), beds(MAJ_PARK, Y + 0.02, { seed: 612, free: (x, z) => near(x, z) > 0.7, colours: [MAGENTA, WHITE, CORAL], belt: 1.6, drift: 0.14 }));
  coping(MAJ_PARK, 0.03, stone, { w: 0.24 });
  for (const [r0, r1, k, tones] of [[2.4, 3.9, 36, [0xe2d9c8, 0xd2c7b3]], [3.93, 4.4, 44, [0x8f5a48, 0x9b6450]], [4.43, 6.2, 56, [0xd8cdb9, 0xc6baa5]]]) for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.08, m * Math.PI * 2 / k - 0.03, tones[i % 2], O[0] + Math.cos(a) * m, Y + 0.08, O[1] + Math.sin(a) * m, -a));
  }
  g.add(lotusBowl(O[0], Y + 0.06, O[1], 1.9));
  for (const a of [-0.3, 2.9, 3.9]) bench(O[0] + Math.cos(a) * 5.3, Y + 0.09, O[1] + Math.sin(a) * 5.3, Math.PI - a, wood, metal);
  PATHS.forEach((p, i) => slabPath(p, Y + 0.08, stone, { w: 2, seed: 613 + i }));
  g.add(plant(shadeTree(99, [0x4a9a22, 0x6aa828]), [[-366.5, 860.5], [-375.5, 852], [-388.5, 839.5], [-404, 822], [-399.5, 809.5], [-386.5, 812], [-365.5, 842.6]].map(([x, z]) => ({ x, z, ry: r() * 6, s: r.range(0.85, 1.0) })), false));
  g.add(mesh(merge(stone), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), lightPools([{ x: O[0], y: Y + 0.12, z: O[1], r: 8, halo: 0 }, { x: -372, y: Y + 0.12, z: 847, r: 6, halo: 0 }]));
  return g;
}

// ---- the walking street: a runs from the river inland, b across it (0 is the middle; the kerbs are at about 13 m)
const T = [-0.7297, -0.6838], N = [0.6838, -0.7297], MID = -914.6, L = (a, b) => [a * T[0] + (MID + b) * N[0], a * T[1] + (MID + b) * N[1]], RY = Math.atan2(T[0], T[1]);
const A0 = -318, A1 = -184;   // the round island by the river, and the last stones before Ngô Đức Kế
export const walkSpot = L;   // for the people in forecourtLife.js
export const inWalkStreet = (x, z) => { const a = x * T[0] + z * T[1], b = x * N[0] + z * N[1] - MID; return a > A0 - 9 && a < A1 && Math.abs(b) < 9; };

export function walkStreet() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], posts = [], globes = [], pools = [], soil = [], r = rng(633); g.name = 'walkStreet';
  const put = (list, w, h, d, c, a, y, b, turn = 0) => { const [x, z] = L(a, b); list.push(box(w, h, d, c, x, y, z, RY + turn)); };
  // floor: pale panels between darker cross bands, a diamond in every second one
  for (let a = A0 + 10, i = 0; a < A1; a += 6, i++) {
    for (const b of [-2.15, 2.15]) put(stone, 4.24, 0.06, 5.4, [0xd9cfbd, 0xcfc4b0][(i + (b > 0 ? 1 : 0)) % 2], a + 3, 0.05, b);
    put(stone, 8.6, 0.064, 0.5, 0x8d7466, a, 0.052, 0);
    if (i % 2) { put(stone, 2.6, 0.07, 2.6, 0xa9705a, a + 3, 0.056, 0, Math.PI / 4); put(stone, 1.7, 0.076, 1.7, 0xe8dfcf, a + 3, 0.06, 0, Math.PI / 4); }
  }
  // long raised beds on both sides, one colour each, with a clipped green spine; a seat faces the middle at every bed
  const bloom = { coral: [], gold: [], white: [], pink: [] }, names = ['gold', 'coral', 'white', 'pink'], green = [];
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const a = A0 + 20 + i * 20.5, b = s * 6.6, len = 14, tone = names[(i + (s > 0 ? 2 : 0)) % 4];
    put(soil, 2.4, 0.4, len, 0x4a3a2a, a, 0.24, b);
    for (const e of [-1, 1]) { put(stone, 0.28, 0.46, len + 0.56, 0xbfb5a4, a, 0.25, b + e * 1.3); put(stone, 0.36, 0.06, len + 0.64, 0xe2d9c9, a, 0.5, b + e * 1.3); put(stone, 2.4, 0.46, 0.28, 0xbfb5a4, a + e * (len / 2 + 0.14), 0.25, b); put(stone, 2.6, 0.06, 0.36, 0xe2d9c9, a + e * (len / 2 + 0.14), 0.5, b); }
    for (let k = -6.6; k <= 6.6; k += 0.52) {
      const p = (o, h) => { const [x, z] = L(a + k + r.range(-0.1, 0.1), b + o); return { x, y: 0.42, z, ry: r() * 6.3, s: h }; };
      green.push(p(0, r.range(0.42, 0.55)));
      for (const o of [-0.9, -0.5, 0.5, 0.9]) bloom[tone].push(p(o, r.range(0.62, 0.82)));
    }
    const [bx, bz] = L(a, s * 4.55); bench(bx, 0.07, bz, Math.atan2(s * N[1], -s * N[0]), wood, metal, 2.4);
    const [lx, lz] = L(a + 10.25, s * 6.6);   // a slim lamp in every gap
    posts.push(cyl(0.05, 0.08, 4.2, 0x2b3330, lx, 2.1, lz, 10), cyl(0.16, 0.2, 0.3, 0x2b3330, lx, 0.15, lz, 12), cyl(0.03, 0.12, 0.2, 0x2b3330, lx, 4.62, lz, 10)); globes.push(cyl(0.17, 0.13, 0.4, 0xfff1d6, lx, 4.35, lz, 14)); pools.push({ x: lx, y: 0.1, z: lz, r: 7, halo: 0.35, hy: 4.3 });
  }
  // the round flower island by the river, a big lotus bowl in its middle
  const C = L(A0, 0), disc = (R) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R]; });
  const from = (x, z) => Math.hypot(x - C[0], z - C[1]);
  g.add(lawn(disc(8.4), 0.13), beds(disc(8.4), 0.12, { seed: 634, free: (x, z) => from(x, z) > 3.6, colours: [GOLD, CORAL], rim: 2.6, belt: 1.2, run: 13 }));
  coping(disc(8.5), 0.02, stone, { w: 0.34 });
  for (let i = 0; i < 40; i++) { const a = (i + 0.5) / 40 * Math.PI * 2; stone.push(box(1.0, 0.08, 0.44, i % 2 ? 0xd8cdb9 : 0xc6baa5, C[0] + Math.cos(a) * 3.05, 0.13, C[1] + Math.sin(a) * 3.05, -a)); }
  g.add(lotusBowl(C[0], 0.12, C[1], 2.6)); pools.push({ x: C[0], y: 0.18, z: C[1], r: 9, halo: 0 });
  const leaf = (geo, list) => farCopy(instances(geo, leafMaterial, list, false));
  g.add(leaf(shrub(635, [0x2f6d24, 0x4a8c30]), green), ...names.map((k, i) => leaf(flowerClump(636 + i, { gold: GOLD, coral: CORAL, white: WHITE, pink: 0xe8559b }[k]), bloom[k])));
  g.add(mesh(merge(stone), MAT.stone()), mesh(merge(soil), std()), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), mesh(merge(posts), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(globes), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2), false), lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
