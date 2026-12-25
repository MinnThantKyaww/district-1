// What stands on the timber landing over the river by the Customs House: benches facing the water, planters, two harbour telescopes, life rings and a
// string of bulbs between the lamps. Local frame of the deck (bachdang.js southQuay): x across (river +x), z along, boards at y 0.31. My own design.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, instances, festoon, paint, farCopy } from './kit.js';
import { bench, CORAL, GOLD, MAGENTA } from './underBridge.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';
import { glowAtNight } from './paint.js';
import { lookFor, childLook } from './people.js';

const D = 0.31, SEATS = [-12, -4.6, 4.6, 12];
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
export function landingDeck() {
  const g = new THREE.Group(), wood = [], metal = [], cables = [], bulbs = [], bushes = [], blooms = [[], [], []];
  for (const z of SEATS) bench(-1.85, D, z, 0, wood, metal);
  [-14.3, -6.75, 6.75, 14.3].forEach((z, i) => {   // slatted planters between the benches
    wood.push(box(0.66, 0.5, 1.5, 0x6e4a2c, -2.1, D + 0.27, z)); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) wood.push(box(0.03, 0.085, 1.54, k % 2 ? 0xa87545 : 0x9a6a3c, -2.1 + s * 0.345, D + 0.08 + k * 0.1, z));
    metal.push(box(0.76, 0.05, 1.6, 0x34383c, -2.1, D + 0.54, z));
    for (const k of [-0.45, 0.05, 0.5]) bushes.push({ x: -2.18, y: D + 0.5, z: z + k, s: 0.6, ry: k * 9 + z });
    for (const k of [-0.55, -0.2, 0.18, 0.55]) blooms[i % 3].push({ x: -1.95, y: D + 0.52, z: z + k, s: 0.72, ry: k * 7 });
  });
  for (const z of [-9.4, 9.4]) {   // a harbour telescope on its pillar
    metal.push(cyl(0.2, 0.24, 0.06, 0x24463f, 2.05, D + 0.03, z, 20), cyl(0.055, 0.075, 1.1, 0x2c5a50, 2.05, D + 0.58, z, 14), cyl(0.12, 0.09, 0.14, 0x2c5a50, 2.05, D + 1.16, z, 16));
    const tube = [paint(new THREE.SphereGeometry(0.17, 18, 14).scale(1.35, 1, 0.95), 0x2c5a50), cyl(0.085, 0.075, 0.3, 0xd2a24a, 0.3, 0.02, 0, 18, 0, Math.PI / 2), cyl(0.06, 0.06, 0.08, 0x22282a, -0.25, 0.03, -0.055, 12, 0, Math.PI / 2), cyl(0.06, 0.06, 0.08, 0x22282a, -0.25, 0.03, 0.055, 12, 0, Math.PI / 2)];
    metal.push(...tube.map((p) => p.rotateZ(0.07).translate(2.05, D + 1.36, z)));
  }
  for (const z of [-2.75, 2.75]) {   // life ring on a post either side of the way in
    metal.push(cyl(0.045, 0.05, 1.5, 0xf3f1ea, -2.5, D + 0.75, z, 10), paint(new THREE.TorusGeometry(0.29, 0.075, 10, 26).rotateY(Math.PI / 2).translate(-2.42, D + 1.12, z), 0xf06a2c));
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; metal.push(box(0.17, 0.17, 0.12, 0xffffff, -2.42, D + 1.12 + Math.sin(a) * 0.29, z + Math.cos(a) * 0.29, 0, a)); }
  }
  const tops = [[-18.55, 2.95], [-16, 3.1], [-8, 3.1], [8, 3.1], [16, 3.1], [18.55, 2.95]];
  tops.forEach(([z, y], i) => { if (i) festoon(cables, bulbs, v3(-2.68, tops[i - 1][1], tops[i - 1][0]), v3(-2.68, y, z), Math.min(0.5, (z - tops[i - 1][0]) * 0.035), 0.7); });
  g.add(mesh(merge([...wood, ...metal, ...cables].map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })),
    instances(new THREE.IcosahedronGeometry(0.06, 1), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xffc06a, 3), bulbs, false),
    farCopy(instances(shrub(831, [0x3f8a32, 0x5a9f3c]), leafMaterial, bushes, false)),
    ...[CORAL, GOLD, MAGENTA].map((c, i) => farCopy(instances(flowerClump(832 + i, c), leafMaterial, blooms[i], false))));
  return g;
}
// a few people enjoying the view; `frame` is the deck's place in the world
const FRAME = new THREE.Matrix4().makeRotationY(-0.066).setPosition(-299.1, 0, 1014.2);
export function landingPeople(crowd) {
  let seed = 21900; const calm = { hat: null, backpack: false };
  const put = (look, x, z, ry, y = D) => { const matrix = FRAME.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)), phase = seed++; crowd.add(look, () => ({ matrix, phase })); };
  const sit = (z) => put(lookFor(seed, { pose: 'sit', ...calm }), -1.8, z, Math.PI / 2, D + 0.02);
  sit(-4.95); sit(-4.2); sit(12.3);
  put(lookFor(seed, { pose: 'phone', ...calm }), 1.7, -10.6, Math.PI / 2);
  put(lookFor(seed, { pose: 'stand' }), 1.55, 9.4, Math.PI / 2);
  put(childLook(seed), 1.4, 8.5, 1.2);
  put(lookFor(seed, { pose: 'crossed', ...calm }), 1.7, 2.6, 1.3);
}
