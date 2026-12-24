// The side streets that opened up when Le Meridien, The Nexus and Lotte went back to their mapped places (2026-12-24): Ngo Van Nam street between
// The Waterfront and Le Meridien, the service lane between Le Meridien and The Nexus, and the side street south of Lotte. The map gives the lines;
// the paving, tree pits, planted strip and benches are my own design. Frames: d1Frames.js (+x to the river, +z down the road).
import * as THREE from 'three';
import { box, cyl, merge, mesh, instances } from './kit.js';
import { MAT } from './materials.js';
import { surfaced } from './textures.js';
import { turf, coping, beds, bench } from './underBridge.js';
import { plant, youngTree, shrub, leafMaterial } from './plants.js';
import { MER_ST as MER, NEXUS_ST as NEXUS, ROW } from './d1Frames.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
const at = (f) => { const g = new THREE.Group(); g.position.set(f.x, 0, f.z); g.rotation.y = f.ry; return g; };
const paved = (g, poly, y, kerb, color = 0xcdbfa9) => { const p = turf(poly, y, color); p.material = surfaced(std({ roughness: 0.86 }), 'paver'); g.add(p); coping(poly, y, kerb, { w: 0.34 }); };

export function sideStreets() {
  const G = new THREE.Group(); G.name = 'sideStreets';
  { // ---- Ngo Van Nam: a paved footway on both sides, street trees in square pits, two benches facing the hotel garden ----
    const g = at(MER), kerb = [], soil = [], wood = [], iron = [], trees = [], mid = (x) => -57.8 + (x + 38.3) * 0.138;   // the street's middle line
    paved(g, [[-36, mid(-36) + 3.8], [47.4, mid(47.4) + 3.8], [46.4, -31.4], [43.6, -33.2], [45.6, -36.2], [34, -37.8], [1.4, -42.6], [-26, -46.5], [-36, -47.9]], 0.32, kerb);
    paved(g, [[1.6, mid(1.6) - 3.8], [37, mid(37) - 3.8], [35.4, -55], [32.9, -56.1], [1.4, -60.8]], 0.32, kerb);
    // the kerb strip before the hotel's own footway, and the corner by The Waterfront, both a step lower
    paved(g, [[46.9, -21], [48, -21], [51.2, 35], [46.9, 35]], 0.27, kerb); paved(g, [[37.2, mid(37.2) - 3.8], [47.4, mid(47.4) - 3.8], [44, -54.6], [40, -57.4], [35.6, -55.2]], 0.27, kerb);
    for (const x of [-29, -16, -3, 5, 21, 35]) { const z = mid(x) + 5.3; trees.push({ x, y: 0.33, z, ry: x, s: 0.95 + (Math.abs(x) % 4) * 0.05 }); soil.push(box(1.5, 0.03, 1.5, 0x4a4036, x, 0.34, z, -0.138)); for (const e of [-0.8, 0.8]) kerb.push(box(1.76, 0.1, 0.14, 0xb9b0a0, x, 0.36, z + e, -0.138), box(0.14, 0.1, 1.76, 0xb9b0a0, x + e, 0.36, z, -0.138)); }
    // a round flower bed with a stone rim fills the paved corner by The Waterfront
    { const X = 41, Z = -54.1, ring = Array.from({ length: 24 }, (_, i) => [X + Math.cos(i * Math.PI / 12) * 1.7, Z + Math.sin(i * Math.PI / 12) * 1.7]); g.add(turf(ring, 0.6, 0x5f9038), beds(ring, 0.6, { seed: 71, rim: 0.5, belt: 1.2, drift: 0.5 })); coping(ring, 0.6, kerb, { w: 0.36 }); kerb.push(cyl(1.72, 1.8, 0.4, 0xcfc7b8, X, 0.42, Z, 32)); }
    for (const x of [-9.5, 15.5]) bench(x, 0.33, mid(x) + 5.4, -Math.PI / 2 - 0.138, wood, iron);
    g.add(mesh(merge(kerb), MAT.stone()), mesh(merge(soil), std({ roughness: 1 }), false), mesh(merge(wood), MAT.agedWood()), mesh(merge(iron), std({ roughness: 0.45, metalness: 0.5 })), plant(youngTree(631), trees));
    G.add(g);
  }
  { // ---- the lane between Le Meridien and The Nexus: asphalt, stone kerbs, a clipped hedge and flowers along the Nexus side ----
    const g = at(NEXUS), kerb = [], hedge = [], strip = [[-24, -23.1], [35.6, -23.1], [35.6, -21.4], [-24, -21.4]], lane = turf([[-30, -28.2], [42.4, -28.2], [42.4, -23.4], [-30, -23.4]], 0.14, 0x5d5f62);
    lane.material = MAT.concrete(); paved(g, [[35.8, -23.2], [40, -23.2], [40, -21], [35.8, -21]], 0.3, kerb); g.add(lane, turf(strip, 0.26, 0x5f9038), beds(strip, 0.26, { seed: 64, rim: 0.5, belt: 1.2, drift: 0.2 })); coping(strip, 0.27, kerb);
    kerb.push(box(66.4, 0.34, 1.0, 0xcdbfa9, 3.2, 0.17, -28.7)); for (let x = -26; x < 38; x += 4) kerb.push(box(1.6, 0.02, 0.1, 0xe9e6de, x, 0.152, -25.8));
    for (let x = -23.4; x < 35; x += 0.6) hedge.push({ x, y: 0.26, z: -21.9, ry: x * 3, s: 0.62 });
    g.add(mesh(merge(kerb), MAT.stone()), instances(shrub(632, [0x2f6d24, 0x3f7f2c]), leafMaterial, hedge, false)); G.add(g);
  }
  { // ---- south of Lotte: narrow footways along the cafe and the office ----
    const g = at(ROW), kerb = [];
    paved(g, [[-46.6, 62.9], [-21.2, 62.9], [-21.2, 65.3], [-46.6, 65.3]], 0.34, kerb); paved(g, [[-33, 56.7], [-21.2, 56.7], [-21.2, 58.3], [-33, 58.3]], 0.34, kerb);
    paved(g, [[-21.1, 62.9], [-14.9, 62.9], [-14.9, 65], [-21.1, 65]], 0.3, kerb); paved(g, [[-16.8, 44.8], [-14.9, 44.8], [-14.9, 58.3], [-16.8, 58.3]], 0.3, kerb);   // the kerb strip at the mouth of the street
    g.add(mesh(merge(kerb), MAT.stone())); G.add(g);
  }
  return G;
}
