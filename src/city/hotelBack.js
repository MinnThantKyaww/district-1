// The paved ground behind Le Meridien, The Nexus and Lotte: it was one wide bare floor. Shade trees every 12 m in stone-edged beds of low
// green and flowers, some with a bench. My own design (the satellite view shows trees and parking there, not a plan that could be read).
// The spots were worked out from the map: at least 6.5 m from any building and 4.2 m off every mapped road. Frame: LOTTE (d1Frames.js).
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances, rng } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { MAT } from './materials.js';
import { turf, bench } from './underBridge.js';
import { plant, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { LOTTE } from './d1Frames.js';

const HOTELS = [[-120, -24], [-120, 36], [-120, 48], [-120, 120], [-108, 0], [-108, 12], [-108, 24], [-108, 96], [-108, 120], [-96, -60], [-96, 48], [-96, 60], [-96, 84], [-96, 96], [-84, -60], [-84, -48], [-84, -36], [-84, 24], [-84, 48], [-84, 60], [-84, 72], [-84, 84], [-84, 96], [-84, 120], [-72, -60], [-72, 48], [-72, 96], [-72, 108], [-72, 120], [-72, 132], [-60, -36], [-60, 48], [-60, 96], [-60, 108], [-60, 120]];

// the same beds on the bare paving round Hotel Grand Saigon and behind Vietcombank (world metres; at least 7 m off mapped buildings, 5 m off roads)
const SQUARE = [[-464, 630], [-444, 614], [-484, 690], [-472, 678], [-460, 690], [-448, 690], [-440, 738], [-440, 754], [-432, 726], [-420, 718], [-416, 754], [-428, 742], [-544, 398], [-540, 410], [-528, 410], [-524, 390], [-512, 402], [-500, 390], [-556, 430], [-544, 430], [-548, 730], [-544, 754], [-532, 746], [-520, 758]];
export const squareTrees = () => { const g = hotelBack(SQUARE, { x: 0, z: 0, ry: 0 }); g.add(grandPlanters()); return g; };
// stone planters with clipped green and flowers under the arches of Hotel Grand Saigon, open at the doors in the middle of each side
function grandPlanters() {
  const g = new THREE.Group(), stone = [], green = [], bloom = [], r = rng(921); g.position.set(-434, 0, 650); g.rotation.y = 2.454;
  const row = (along, u0, u1, v) => { for (let u = u0; u + 4 <= u1 + 0.01; u += 5.2) {
    const m = u + 2, [x, z] = along ? [m, v] : [v, m]; stone.push(box(along ? 4 : 0.95, 0.5, along ? 0.95 : 4, 0xd6cdbb, x, 0.27, z), box(along ? 4.1 : 1.05, 0.07, along ? 1.05 : 4.1, 0xe9e2d3, x, 0.53, z), box(along ? 3.8 : 0.75, 0.03, along ? 0.75 : 3.8, 0x4a3a2a, x, 0.565, z));
    for (let k = 0; k < 7; k++) { const t = -1.65 + k * 0.55, p = (o) => ({ x: x + (along ? t : o), y: 0.54, z: z + (along ? o : t), ry: r() * 6 }); green.push({ ...p(0), s: 0.36 + r() * 0.06 }); for (const o of [-0.28, 0.28]) bloom.push({ ...p(o), s: 0.5 }); }
  } };
  for (const v of [-14.2, 14.2]) { row(true, -21, -5, v); row(true, 5, 21, v); }
  for (const v of [-26.2, 26.2]) { row(false, -9.6, -4, v); row(false, 5, 9.2, v); }
  g.add(mesh(merge(stone), MAT.stone()), instances(shrub(922, [0x2f6d24, 0x4a8c30]), leafMaterial, green, false), instances(flowerClump(923, 0xef6a50), leafMaterial, bloom, false));
  return g;
}
export function hotelBack(SPOTS = HOTELS, at = LOTTE) {
  const g = new THREE.Group(); g.name = 'hotelBack'; g.position.set(at.x, 0, at.z); g.rotation.y = at.ry;
  const posts = [], globes = [], pools = [], kerb = [], wood = [], iron = [], trees = [], green = [], white = [], pink = [], r = rng(907), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  SPOTS.forEach(([x, z], i) => {
    if (at === LOTTE && x > -86 && x < -38 && z > 44 && z < 126) return;   // the hotel's own pool garden
    const h = 1.9, y = 0.34;
    g.add(turf([[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]], y, 0x55803a));
    for (const e of [-1, 1]) kerb.push(box(h * 2 + 0.36, 0.42, 0.36, 0xd2c9b9, x, 0.21, z + e * h), box(0.36, 0.42, h * 2 - 0.36, 0xd2c9b9, x + e * h, 0.21, z));
    trees.push({ x, y, z, ry: i * 1.7, s: 0.78 + (i % 4) * 0.06 });
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, d = 1.15 + r() * 0.35, p = { x: x + Math.cos(a) * d, y, z: z + Math.sin(a) * d, ry: r() * 6, s: 0.55 + r() * 0.2 }; (k % 3 ? green : i % 2 ? white : pink).push(p); }
    if (i % 3 === 1) {   // a low garden lamp on the corner of every third bed
      const lx = x + h + 0.5, lz = z + h + 0.5;
      posts.push(cyl(0.05, 0.07, 3, 0x2b2f33, lx, 1.5, lz, 8), cyl(0.14, 0.18, 0.25, 0x2b2f33, lx, 0.125, lz, 10)); globes.push(cyl(0.16, 0.12, 0.42, 0xfff1d6, lx, 3.2, lz, 12));
      pools.push({ x: lx, y: 0.06, z: lz, r: 6.5, halo: 0.35, hy: 3.2 });
    }
    if (i % 3 === 0) bench(x + h + 0.75, 0.02, z, 0, wood, iron, 2.0);
  });
  g.add(mesh(merge(posts), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(globes), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2)), lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  g.add(mesh(merge(kerb), MAT.stone()), mesh(merge(wood), MAT.agedWood()), mesh(merge(iron), std({ roughness: 0.45, metalness: 0.5 })), plant(shadeTree(94, [0x4a9a20, 0x5aa824]), trees),
    instances(shrub(908, [0x2f6d24, 0x4a8c30]), leafMaterial, green, false), instances(flowerClump(909, 0xffffff), leafMaterial, white, false), instances(flowerClump(910, 0xe8559b), leafMaterial, pink, false));
  return g;
}
