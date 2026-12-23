// The Opera Residence's green edges, my own design (on the satellite this ground was a building site):
// 1. the garden between the river pavement and the D-Joy courts, once a dry field: a round court under a big shade tree with a ring
//    bench (after photos of tree benches on Bing Images), slab paths, belts of flowers and lilies, frangipani, benches, low lamps;
// 2. the podium roof: a hedge-and-flower planter inside the parapet, a pale walk behind it, and a timber pergola at each bare end
//    (after photos of podium roof gardens);
// 3. slatted timber screens over the blank walls at the court's street entrance.
// Local frame of the court: +x road D6, +z road N12.
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances, rng, inside, distToLine, farCopy } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, slabPath, bench, edgeDist } from './underBridge.js';
import { shrub, flowerClump, leafMaterial, shadeTree, plant } from './plants.js';

const C = Math.cos(-0.35), N = Math.sin(-0.35), P = (x, z) => [320 + x * C + z * N, 279 - x * N + z * C];
const Y = 0.13, RY = -0.35, CORAL = 0xf2735c, WHITE = 0xfbf6ea, MAGENTA = 0xd83a86, GOLD = 0xf2c230;
const PLOT = [[-56.1, 19.2], [-57.3, 38], [-58.5, 55.4], [-52.3, 66.7], [-79.4, 66.7], [-79.4, 27.6]].map(([x, z]) => P(x, z));
const HUB = P(-68.6, 44), R = 4.3;
const WAYS = [[[-57.6, 40.5], [-61, 41.2], [-64.6, 42.6]], [[-79.6, 49.5], [-76, 48.4], [-72.2, 46]], [[-66.4, 47.6], [-63.5, 53], [-60, 58.6], [-55.6, 62.4]], [[-68.4, 40], [-69.6, 34], [-68.4, 28.4], [-66.6, 22.6]]].map((l) => l.map(([x, z]) => P(x, z)));
const clear = (x, z, pad = 0) => Math.hypot(x - HUB[0], z - HUB[1]) > R + 0.3 + pad && WAYS.every((l) => distToLine(l, x, z) > 1.15 + pad);
// for carpet.js: turf height, false on paving, null elsewhere
export function operaGardenLawn(x, z) {
  if (Math.abs(x - 243) > 34 || Math.abs(z - 297) > 34 || !inside(PLOT, x, z)) return null;
  return clear(x, z) && edgeDist(PLOT, x, z) > 0.4 ? Y + 0.02 : false;
}

export function operaGarden() {
  const g = new THREE.Group(); g.name = 'operaGarden';
  const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
  const stone = [], wood = [], metal = [], lamp = [], pools = [], r = rng(4021), [hx, hz] = HUB;
  g.add(turf(PLOT, Y)); coping(PLOT, Y, stone);
  g.add(beds(PLOT, Y, { seed: 12, free: (x, z) => clear(x, z, 0.1), colours: [CORAL, WHITE, MAGENTA, WHITE, GOLD], belt: 2.2, drift: 0.34 }));
  WAYS.forEach((w, i) => slabPath(w, Y, stone, { w: 1.9, seed: 20 + i }));
  // the walk along the courts' fence, and the paving the parked bikes stand on
  for (let z = 27.4, k = 0; z < 66.6; z += 1.2, k++) { const [x, wz] = P(-80.35, z); stone.push(box(1.75, 0.1, 1.17, k % 5 === 0 ? 0xa39b8c : k % 2 ? 0xcfc6b5 : 0xc4baa8, x, 0.09, wz, RY)); }
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) { const [x, z] = P(-82 - i * 1.3, 60.5 + j * 1.3); stone.push(box(1.27, 0.06, 1.27, (i + j) % 3 ? 0xc4baa8 : 0xb5ab99, x, 0.03, z, RY)); }

  // ---- the round court: rings of granite, the tree in a raised bed, a ring bench round it ----
  stone.push(cyl(R, R + 0.05, 0.2, 0x8f8778, hx, 0.1, hz, 64));
  for (const [r0, r1, n, tones] of [[2.2, 2.95, 22, [0xd4ccbc, 0xc7bdab]], [2.98, 3.75, 30, [0xb9ae9b, 0xc9bfad]], [3.78, R, 40, [0xe2dbcd, 0xdad2c2]]]) for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2, m = (r0 + r1) / 2; stone.push(box(r1 - r0, 0.04, m * Math.PI * 2 / n - 0.03, tones[i % 2], hx + Math.cos(a) * m, 0.215, hz + Math.sin(a) * m, -a));
  }
  stone.push(cyl(1.42, 1.5, 0.55, 0xcfc6b5, hx, 0.47, hz, 48), cyl(1.3, 1.3, 0.04, 0x4a3b2a, hx, 0.76, hz, 40));
  for (let i = 0; i < 40; i++) {                                                                 // timber slats, laid like spokes, on steel legs
    const a = (i + 0.5) / 40 * Math.PI * 2; if (i % 20 === 4) continue;
    wood.push(box(0.56, 0.06, 0.27, i % 2 ? 0xa87545 : 0x9a6a3c, hx + Math.cos(a) * 1.82, 0.67, hz + Math.sin(a) * 1.82, -a));
    if (i % 4 === 2) metal.push(box(0.4, 0.42, 0.05, 0x34383c, hx + Math.cos(a) * 1.8, 0.43, hz + Math.sin(a) * 1.8, -a));
  }
  const skirt = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return { x: hx + Math.cos(a) * 1.02, y: 0.74, z: hz + Math.sin(a) * 1.02, ry: r() * 6, s: 0.5 + r() * 0.1 }; });
  g.add(instances(flowerClump(4023, WHITE), leafMaterial, skirt, false));
  g.add(plant(shadeTree(4025, [0x3f8a26, 0x5aa032, 0x74b03c], [0xf2735c, 0xe8553c]), [{ x: hx, y: 0.7, z: hz, s: 1.35, ry: 0.8 }], false));
  const trees = [[-75.4, 33.4], [-62.6, 32.6], [-60.6, 48.4], [-75.8, 56.6], [-67.2, 60.4], [-75.2, 40.6]].map(([x, z], i) => { const [a, b] = P(x, z); return { x: a, y: Y, z: b, s: 0.72 + r() * 0.2, ry: i * 1.7 }; });
  g.add(plant(shadeTree(4027, [0x4a9a2a, 0x6fae34], [0xfffaf0, 0xffe08a]), trees, false));

  const seat = (x, z, face) => { const [a, b] = P(x, z); bench(a, 0.13, b, RY + face, wood, metal); stone.push(box(1.5, 0.1, 2.9, 0xc9c1b1, a, 0.09, b, RY + face)); };
  seat(-71.8, 35, 0); seat(-66.9, 51.3, 0.49); seat(-74.6, 51.2, 1.4);
  for (const [x, z] of [[-60.4, 39.4], [-70.7, 36.8], [-67.4, 30], [-66, 24.4], [-77.4, 47.2], [-63.4, 55.8], [-59.4, 61], [-64.7, 47.4], [-72.6, 41.6]]) {
    const [a, b] = P(x, z); metal.push(cyl(0.06, 0.08, 0.78, 0x2b2d30, a, Y + 0.39, b, 10), cyl(0.12, 0.12, 0.04, 0x2b2d30, a, Y + 0.92, b, 12)); lamp.push(cyl(0.075, 0.075, 0.12, 0xfff0d2, a, Y + 0.84, b, 10));
    pools.push({ x: a, y: 0.26, z: b, r: 3.6, halo: 0.2, hy: 1 });
  }
  pools.push({ x: hx, y: 0.27, z: hz, r: 5, halo: 0, hy: 1 });
  g.add(mesh(merge(stone), std()), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })));
  const l = mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffc878, 2)); l.castShadow = false;
  g.add(l, lightPools(pools, { power: 0.8, color: 0xffd9a0 }));
  return g;
}

export const PERGOLAS = [[35.6, 17.5], [37.2, -21]];   // roof ends, court frame; residence.js keeps its roof tiles off them
export const onPergola = (x, z) => { const a = x - 320, b = z - 279, X = a * C - b * N, Z = a * N + b * C; return PERGOLAS.some(([p, q]) => Math.abs(X - p) < 6 && Math.abs(Z - q) < 7); };

export function operaRoof({ sides, at, inset, BASE, taken, ringSlab, floor, paving, flat }) {
  const g = new THREE.Group(), std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o }), r = rng(4051);
  const stone = [], wood = [], soft = [], lamp = [], green = [], tall = [], blooms = [[], []], pools = [];
  const walk = mesh(floor(inset(1.9), BASE + 0.13, [inset(4.3)]), paving, false); g.add(walk);
  // the planter inside the parapet, in lengths with a joint between; left out by the pool deck and where a tower's balconies come close
  for (const s of sides) {
    const n = Math.floor((s.len - 3) / 2.4); if (n < 1) continue; const w = (s.len - 3) / n;
    for (let i = 0; i < n; i++) {
      const d = 1.5 + (i + 0.5) * w, [x, z] = at(s, d, -1.25); if (taken(x, z)) continue;
      stone.push(box(w - 0.04, 0.5, 0.95, 0xcfc6b5, x, BASE + 0.27, z, s.ry), box(w - 0.02, 0.06, 1.03, 0xe2dbcd, x, BASE + 0.54, z, s.ry), box(w - 0.2, 0.03, 0.8, 0x4a3b2a, x, BASE + 0.575, z, s.ry));
      for (let q = -2; q <= 2; q++) { const e = d + q * w / 5, [a, b] = at(s, e, -0.98 + r.range(-0.05, 0.05)), [c, f] = at(s, e + 0.2, -1.5); (i % 5 === 2 ? tall : green).push({ x: a, y: BASE + 0.55, z: b, ry: r() * 6.3, s: i % 5 === 2 ? 0.95 : 0.66 + r() * 0.12 }); blooms[Math.floor(i / 3) % 2].push({ x: c, y: BASE + 0.56, z: f, ry: r() * 6.3, s: 0.5 + r() * 0.12 }); }
      if (i % 3 === 0) { const [a, b] = at(s, d, -1.79); lamp.push(box(0.5, 0.05, 0.04, 0xfff0d2, a, BASE + 0.3, b, s.ry)); pools.push({ x: a, y: BASE + 0.12, z: b, r: 2.4, halo: 0, hy: 0.6 }); }
    }
  }
  // a pergola at each bare end: four square posts, two beams, close rafters, a low table between two cushioned benches
  for (const [px, pz] of PERGOLAS) {
    const put = (list, w, h, d, c, x, y, z) => { const [a, b] = P(px + x, pz + z); list.push(box(w, h, d, c, a, BASE + y, b, RY)); };
    for (let i = 0; i < 26; i++) put(wood, 0.22, 0.06, 9.4, [0xb08256, 0xa5774b, 0xba8d60][i % 3], -3 + i * 0.24, 0.13, 0);
    for (const x of [-2.6, 2.6]) { for (const z of [-4, 0, 4]) { put(wood, 0.2, 2.8, 0.2, 0x8a5f3a, x, 1.55, z); put(stone, 0.34, 0.14, 0.34, 0x55524c, x, 0.2, z); } put(wood, 0.14, 0.26, 9.4, 0x8a5f3a, x, 3.0, 0); }
    for (let z = -4.5; z <= 4.51; z += 0.45) put(wood, 6.5, 0.18, 0.08, 0x9c6e45, 0, 3.2, z);
    for (const x of [-1.7, 1.7]) for (const z of [-2, 2]) { put(wood, 0.85, 0.24, 2.7, 0x8a5f3a, x, 0.32, z); put(soft, 0.8, 0.16, 2.6, 0xf0e8da, x, 0.52, z); put(soft, 0.2, 0.44, 2.6, 0xe6dccb, x + Math.sign(x) * 0.34, 0.78, z); for (const q of [-0.9, 0.85]) put(soft, 0.16, 0.36, 0.4, q > 0 ? 0xc8694a : 0x5f8f8a, x + Math.sign(x) * 0.17, 0.78, z + q); }
    for (const z of [-2, 2]) { put(wood, 0.9, 0.06, 1.3, 0xb98f68, 0, 0.56, z); put(stone, 0.5, 0.36, 0.8, 0x55524c, 0, 0.36, z); }
    for (const z of [-3, 0, 3]) { const [a, b] = P(px, pz + z); lamp.push(cyl(0.13, 0.13, 0.2, 0xfff0d2, a, BASE + 2.72, b, 12)); wood.push(cyl(0.012, 0.012, 0.35, 0x2b2d30, a, BASE + 2.98, b, 5)); pools.push({ x: a, y: BASE + 0.2, z: b, r: 3, halo: 0.2, hy: 2.6 }); }
  }
  // a tree in a round stone bowl beyond each pergola
  const bowls = [[35.6, 26.4], [35.6, 9.6], [37.2, -30], [37.2, -12.8]].map(([x, z]) => P(x, z));
  for (const [a, b] of bowls) { stone.push(cyl(1.15, 0.95, 0.7, 0xcfc6b5, a, BASE + 0.45, b, 32), cyl(1.0, 1.0, 0.04, 0x4a3b2a, a, BASE + 0.81, b, 28)); for (let i = 0; i < 9; i++) blooms[1].push({ x: a + Math.cos(i * 0.7) * 0.75, y: BASE + 0.8, z: b + Math.sin(i * 0.7) * 0.75, ry: i, s: 0.5 }); }
  g.add(plant(shadeTree(4061, [0x4a9a2a, 0x6fae34], [0xfffaf0, 0xffe08a]), bowls.map(([x, z], i) => ({ x, y: BASE + 0.8, z, s: 0.5, ry: i * 1.9 })), false));
  // timber screens over the blank walls either side of the court's street entrance: [side, from its far end?]
  for (const [i, end] of [[3, true], [4, false], [10, true], [11, false]]) {
    const s = sides[i], L = 3.7, d0 = end ? s.len - L - 0.36 : 0.36;
    const add = (list, w, h, t, c, d, y, o) => { const [x, z] = at(s, d, o); list.push(box(w, h, t, c, x, y, z, s.ry)); };
    add(wood, L, 7.5, 0.06, 0x6b4a30, d0 + L / 2, 9.4, 0.42);
    for (let k = 0; k <= 24; k++) add(wood, 0.075, 7.5, 0.13, k % 3 ? 0xa87a4c : 0xb98a5a, d0 + 0.04 + k * (L - 0.08) / 24, 9.4, 0.51);
    for (const y of [5.68, 9.25, 13.1]) add(stone, L + 0.1, 0.16, 0.26, 0xb9b2a5, d0 + L / 2, y, 0.44);
    add(lamp, L, 0.05, 0.05, 0xfff0d2, d0 + L / 2, 5.8, 0.6);
  }
  const leaves = (seed, l, cast) => farCopy(instances(shrub(seed, [0x2f6f2a, 0x3f8a32, 0x5a9f3c]), leafMaterial, l, cast));
  g.add(leaves(4053, green, false), leaves(4055, tall, false), ...blooms.map((b, i) => farCopy(instances(flowerClump(4057 + i, i ? WHITE : MAGENTA), leafMaterial, b, false))));
  g.add(mesh(flat(stone), std()), mesh(flat(wood), std({ roughness: 0.68 })), mesh(flat(soft), std({ roughness: 0.9 })));
  const l = mesh(flat(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffc878, 1.8)); l.castShadow = false;
  g.add(l, lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
