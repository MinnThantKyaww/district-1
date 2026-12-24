// The ground behind the Lotte hotel (it was bare paving against a blank wall): a formal garden of four lawns round a lotus bowl, a glazed back
// front with a door and canopy, and a delivery bay where the side road meets the building. My own design: no photo of this side was found.
// Lotte's own frame (lotte.js): the tower's back wall is at x = -41 here (the group then moves 4.5 m with the tower), z 47.3 to 92.7; +x to the river.
import * as THREE from 'three';
import { box, cyl, rod, merge, mesh, v3 } from './kit.js';
import { soft } from './shape3d.js';
import { kitOf, finish, std } from './landmark.js';
import { turf, coping, beds, bench, lotusBowl } from './underBridge.js';
import { hedges, pottedTrees } from './lotteParts.js';
import { shadeTree, palm, plant } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';

const X = -41, C = 75, T = 0xfff3df, PINK = 0xd2a592;

export function lotteGarden() {
  const G = new THREE.Group(), P = kitOf(), kerb = [], wood = [], iron = [], heads = [], pools = [];
  // ---- the back front: a pink stone plinth, pilasters, tall windows in two lights, a wide door under a glass and bronze canopy ----
  P.stone.push(box(0.3, 1.0, 45.6, PINK, X - 0.1, 0.5, 70)); P.frame.push(box(0.36, 0.14, 45.7, T, X - 0.12, 1.06, 70), box(0.5, 0.3, 45.8, T, X - 0.15, 7.6, 70));
  for (let i = 0; i < 9; i++) { const z = 57 + i * 4, door = i === 4 || i === 5, y0 = 1.5, h = 5.2; P.frame.push(soft(0.34, 6.4, 0.7, 0.04, T, X - 0.12, 4.3, z - 2), box(0.44, 0.4, 0.95, T, X - 0.14, 7.25, z - 2));
    if (door) continue; P.frame.push(box(0.14, h + 0.5, 2.7, T, X - 0.05, y0 + h / 2, z), box(0.4, 0.18, 3.0, T, X - 0.16, y0 - 0.28, z)); (i % 3 === 1 ? P.lit : P.glass).push(box(0.08, h, 2.2, 0x6f8f98, X - 0.12, y0 + h / 2, z));
    for (const q of [-1.1, 0, 1.1]) P.metal.push(box(0.12, h, 0.07, 0x7d6248, X - 0.16, y0 + h / 2, z + q)); for (const y of [y0, y0 + 3.3, y0 + h]) P.metal.push(box(0.12, 0.07, 2.2, 0x7d6248, X - 0.16, y, z)); }
  P.frame.push(soft(0.34, 6.4, 0.7, 0.04, T, X - 0.12, 4.3, 91));
  { P.lit.push(box(0.1, 5.8, 6.6, 0x8a9a94, X - 0.18, 3.1, C)); for (let i = 0; i <= 6; i++) P.metal.push(box(0.18, 5.8, i === 3 ? 0.12 : 0.08, 0x7d6248, X - 0.24, 3.1, C - 3.3 + i * 1.1)); for (const y of [0.2, 2.9, 6]) P.metal.push(box(0.18, 0.1, 6.6, 0x7d6248, X - 0.24, y, C)); for (const e of [-0.16, 0.16]) P.metal.push(rod(v3(X - 0.42, 0.9, C + e), v3(X - 0.42, 2.1, C + e), 0.03, 0.03, 0xd8b46a, 8));
    P.stone.push(box(4.4, 0.24, 9.4, 0xe2d6c4, X - 2.2, 0.12, C), box(5.0, 0.12, 10, 0xcfc0aa, X - 2.5, 0.06, C)); P.metal.push(box(4.2, 0.28, 8.6, 0x7d6248, X - 2.1, 3.5, C)); P.warm.push(box(3.7, 0.04, 8.0, 0xffe9c4, X - 2.1, 3.34, C));
    for (const e of [-3.8, 3.8]) P.metal.push(cyl(0.09, 0.09, 3.2, 0x7d6248, X - 3.8, 1.8, C + e, 14), rod(v3(X - 0.2, 5.4, C + e), v3(X - 3.6, 3.65, C + e), 0.035, 0.035, 0x7d6248, 8)); G.add(pottedTrees([[X - 4, C - 5.4], [X - 4, C + 5.4]])); pools.push({ x: X - 3, y: 0.28, z: C, r: 7, hy: 3.2, halo: 0.1 }); }
  // ---- the delivery bay at the end of the side road: two slatted shutters, a flat canopy, rubber buffers and bollards ----
  { const z = 50.2; P.stone.push(box(0.3, 5, 6.6, 0xb9ada0, X - 0.14, 2.5, z)); for (const e of [-1.55, 1.55]) { P.metal.push(box(0.12, 3.5, 2.7, 0x9aa1a5, X - 0.32, 2.05, z + e)); for (let i = 0; i < 22; i++) P.metal.push(box(0.05, 0.05, 2.66, 0x7f868a, X - 0.4, 0.4 + i * 0.158, z + e)); }
    P.metal.push(box(2.6, 0.24, 7, 0x59606a, X - 1.4, 4.3, z)); P.warm.push(box(1.6, 0.04, 5.6, 0xfff0d6, X - 1.4, 4.16, z)); for (const e of [-3.3, 0, 3.3]) P.dark.push(soft(0.3, 0.6, 0.24, 0.04, 0x26282a, X - 0.45, 0.7, z + e)); for (const e of [-3.5, 3.5]) { P.dark.push(cyl(0.09, 0.09, 1, 0xe0b52c, X - 1.4, 0.55, z + e, 12), cyl(0.095, 0.095, 0.16, 0x26282a, X - 1.4, 0.7, z + e, 12)); } pools.push({ x: X - 2, y: 0.36, z, r: 5, hy: 4, halo: 0.05 }); }
  // ---- four lawns round the lotus bowl, their inner corners cut to a circle ----
  const BX = -59, R = 6.2, HW = 1.7, X0 = -76, X1 = -47.5, Z0 = 58, Z1 = 92, trees = [], runs = [], rnd = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const ex = sx < 0 ? X0 : X1, ez = sz < 0 ? Z0 : Z1, a0 = Math.asin(HW / R), q = [[ex, ez], [ex, C + sz * HW]]; for (let i = 0; i <= 8; i++) { const a = a0 + (Math.PI / 2 - 2 * a0) * i / 8; q.push([BX + sx * R * Math.cos(a), C + sz * R * Math.sin(a)]); } q.push([BX + sx * HW, ez]); if (sx * sz > 0) q.reverse();
    G.add(turf(q, 0.13, 0x679a3e)); coping(q, 0.12, kerb); G.add(beds(q, 0.13, { seed: 131 + sx * 2 + sz, drift: 0.24 }));
    const mx = (ex + BX + sx * 3) / 2, mz = (ez + C + sz * 3) / 2; trees.push({ x: mx, y: 0.1, z: mz, ry: mx + mz, s: 0.9 }); runs.push([ex, ez, ex, C + sz * 3, 0.8]);
    const lx = BX + sx * (HW + 0.8), lz = ez - sz * 4; iron.push(cyl(0.13, 0.17, 0.34, 0x2f3a40, lx, 0.3, lz, 12), cyl(0.045, 0.07, 3.2, 0x2f3a40, lx, 1.9, lz, 10), cyl(0.2, 0.1, 0.12, 0x2f3a40, lx, 3.5, lz, 12), cyl(0.05, 0.26, 0.2, 0x2f3a40, lx, 4.02, lz, 12)); heads.push(cyl(0.2, 0.15, 0.38, 0xfff1d0, lx, 3.74, lz, 12)); pools.push({ x: lx, y: 0.3, z: lz, r: 7, hy: 3.7, halo: 0.25 }); }
  G.add(lotusBowl(BX, 0.04, C, 1.9)); pools.push({ x: BX, y: 0.06, z: C, r: 7, hy: 1.4, halo: 0.05 });
  for (const a of [0.79, 2.36, 3.93, 5.5]) bench(BX + Math.cos(a) * 4.9, 0.03, C + Math.sin(a) * 4.9, -a, wood, iron, 2.0);
  for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * Math.PI * 2; rnd.push(box(1.35, 0.03, 0.5, i % 2 ? 0xe6dccb : 0xb98f7c, 0, 0, 0).rotateY(-a + Math.PI / 2).translate(BX + Math.cos(a) * 5.75, 0.045, C + Math.sin(a) * 5.75)); }
  G.add(hedges(runs, 47), plant(shadeTree(94, [0x4a9a20, 0x5aa824]), trees), plant(palm(17), [[-44.4, 62], [-44.4, 68], [-44.4, 82], [-44.4, 88]].map(([x, z]) => ({ x, y: 0, z, ry: z, s: 0.8 }))),
    mesh(merge(kerb), std({ roughness: 0.85 })), mesh(merge(rnd), std({ roughness: 0.85 }), false), mesh(merge(wood), std({ roughness: 0.7 })), mesh(merge(iron), std({ roughness: 0.45, metalness: 0.5 })), mesh(merge(heads), glowAtNight(std({ roughness: 0.5 }), 0xfff1d0, 2.4)), lightPools(pools, { power: 0.55, color: 0xffd9a0 }));
  G.position.x = 4.5; finish(G, P, 1.4); return G;
}
