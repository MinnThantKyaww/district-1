// The lawn between The METT, The Crest and the street behind The Galleria: it was plain grass with trees grown into each other.
// My own design (no photo of this ground found): a round court with a lotus bowl and benches, stone paths to both towers' pavements,
// flower beds and shade trees set apart from each other. World coordinates.
import * as THREE from 'three';
import { box, merge, mesh, rng, inside } from './kit.js';
import { surfaced } from './textures.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, bench, slabPath, lotusBowl, CORAL, WHITE, GOLD } from './underBridge.js';
import { shadeTree, plant } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
export const METRO_LAWN = [[482, 131.5], [496, 135], [493.5, 147], [487, 157], [482, 167], [478, 171], [465.5, 164], [469, 155], [475, 143]];
const O = [480, 152.5], Y = 0.06, PATHS = [[[485.6, 147.4], [489.5, 142], [496, 136.5], [503, 130.8]], [[482.6, 159.6], [484.4, 162.4], [488.4, 163.4]]];
const near = (x, z) => Math.min(Math.hypot(x - O[0], z - O[1]) - 6.6, ...PATHS.map((p) => { let d = 99; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], t = Math.min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = Math.min(d, Math.hypot(x - a - (c - a) * t, z - b - (e - b) * t)); } return d - 1; }));
export const inMetroGarden = (x, z, pad = 0.6) => inside(METRO_LAWN, x, z) || near(x, z) < pad;
// for carpet.js: where blades may stand
export const metroLawn = (x, z) => (x < 462 || x > 506 || z < 126 || z > 174 ? null : near(x, z) < 0.4 ? false : inside(METRO_LAWN, x, z) ? Y + 0.01 : null);

export function metroGarden() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], r = rng(515);
  g.name = 'metroGarden';
  g.add(turf(METRO_LAWN, Y), beds(METRO_LAWN, Y + 0.02, { seed: 516, free: (x, z) => near(x, z) > 0.7, colours: [CORAL, WHITE, GOLD], belt: 1.7, drift: 0.14 }));
  coping(METRO_LAWN, -0.04, stone, { w: 0.24 });   // low, so the path's slabs lie over it
  for (const [r0, r1, k, tones] of [[2.4, 3.9, 36, [0xe2d9c8, 0xd2c7b3]], [3.93, 4.4, 44, [0x8f5a48, 0x9b6450]], [4.43, 6.4, 56, [0xd8cdb9, 0xc6baa5]]]) for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * Math.PI * 2, m = (r0 + r1) / 2;
    stone.push(box(r1 - r0, 0.08, m * Math.PI * 2 / k - 0.03, tones[i % 2], O[0] + Math.cos(a) * m, Y + 0.05, O[1] + Math.sin(a) * m, -a));
  }
  g.add(lotusBowl(O[0], Y + 0.06, O[1], 1.9));
  for (const a of [2.2, 3.4, 4.6]) bench(O[0] + Math.cos(a) * 5.5, Y + 0.09, O[1] + Math.sin(a) * 5.5, Math.PI - a, wood, metal);
  PATHS.forEach((p, i) => slabPath(p, Y + 0.05, stone, { w: 1.7, seed: 517 + i }));
  g.add(plant(shadeTree(98, [0x4a9a22, 0x6aa828]), [[470.8, 161.5], [471.5, 152.3], [478.5, 142.2], [486, 135.5], [491.5, 150], [476.6, 167.2]].map(([x, z]) => ({ x, z, ry: r() * 6, s: r.range(0.85, 1.0) })), false));
  g.add(mesh(merge(stone), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })), lightPools([{ x: O[0], y: Y + 0.12, z: O[1], r: 8, halo: 0 }]));
  return g;
}
