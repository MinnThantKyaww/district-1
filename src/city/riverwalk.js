// The riverside promenade between Ton Duc Thang's east carriageway and the river wall, from the Street View photo:
// from the water inward: a green metal balustrade, a grass edge, a wide grey paved footpath with drain grates, a strip of grass with young
// trees and shrubs, and a dark grey kerb against the road. It follows the map's river bank, from the Lotte reach southward.
import * as THREE from 'three';
import { box, merge, mesh } from './kit.js';
import { plant, youngTree, shrub, leafMaterial } from './plants.js';
import { instances } from './kit.js';

const BANK = [[-276, 398], [-260, 342], [-251, 309], [-243, 280], [-226, 218], [-222, 207], [-205, 146], [-202, 135], [-181, 59], [-175, 38]];
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

// true on the promenade corridor (water edge to the road kerb), so other planting keeps off it
export function inRiverWalk(x, z) {
  for (let i = 0; i < BANK.length - 1; i++) {
    const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t;
    if (Math.hypot(x - px, z - pz) < 10 && x - px < 1.5) return true;
  }
  return false;
}

export function riverWalk() {
  const g = new THREE.Group();
  const grass = [], path = [], kerb = [], rail = [], grate = [], pole = [], trees = [], tufts = [];
  let run = 0;
  for (let i = 0; i < BANK.length - 1; i++) {
    const [ax, az] = BANK[i], [bx, bz] = BANK[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const nx = uz, nz = -ux, ang = Math.atan2(dx, dz);                       // nx < 0: points inland (west)
    const at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
    const strip = (list, w, h, y, color, o, ext = 0.3) => { const [x, z] = at(len / 2, o); list.push(box(w, h, len + ext, color, x, y, z, ang)); };
    strip(grass, 1.1, 0.4, 0.12, 0x6fa23c, 1.05);          // grass edge behind the balustrade
    strip(path, 3.2, 0.44, 0.12, 0xb9b5aa, 3.2);           // the grey paved footpath
    strip(grass, 3.3, 0.4, 0.12, 0x78aa44, 6.4);           // grass strip with the young trees
    strip(kerb, 0.4, 0.52, 0.16, 0x5a5d61, 8.25);          // dark grey kerb against the road
    strip(grate, 0.5, 0.02, 0.345, 0x6a6a68, 3.2, 0);      // drain grate run down the footpath
    for (let t = 1.2; t < len; t += 2.4) { const [x, z] = at(t, 3.2); path.push(box(3.2, 0.012, 0.05, 0x9b978c, x, 0.346, z, ang)); }   // paving joints
    for (let t = 0.6; t < len - 0.4; t += 2.2) {                                                                                           // balustrade: posts, two rails, fine balusters
      const [x, z] = at(t, 0.25); rail.push(box(0.14, 1.1, 0.14, 0x6f8a80, x, 0.9, z, ang));
      for (let k = 1; k < 8; k++) { const [bx2, bz2] = at(t + k * 0.27, 0.25); rail.push(box(0.04, 0.8, 0.04, 0x7d968c, bx2, 0.75, bz2, ang)); }
    }
    { const [x, z] = at(len / 2, 0.25); rail.push(box(0.1, 0.1, len, 0x6f8a80, x, 1.4, z, ang), box(0.06, 0.06, len, 0x6f8a80, x, 0.5, z, ang)); }
    for (let t = 3; t < len - 1; t += 9) { const [x, z] = at(t + (run % 3), 6.3); trees.push({ x, y: 0.32, z, ry: run + t, s: 0.85 + ((Math.round(run + t) % 4) * 0.05) }); }
    for (let t = 6; t < len - 1; t += 7) { const [x, z] = at(t, 7.2); tufts.push({ x, y: 0.32, z, ry: run + t, s: 0.55 }); }
    for (let t = 20; t < len - 6; t += 70) { const [x, z] = at(t, 7.6); pole.push(box(0.18, 9, 0.18, 0x8d939a, x, 4.8, z, ang), box(2.2, 0.3, 0.5, 0xdfe5e8, x, 9.4, z, ang)); }
    run += len;
  }
  g.add(mesh(merge(grass), std()), mesh(merge(path), std({ roughness: 0.9 })), mesh(merge(kerb), std()), mesh(merge(grate), std()), mesh(merge(rail), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(pole), std({ roughness: 0.5, metalness: 0.4 })));
  g.add(plant(youngTree(73), trees), instances(shrub(77, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false));
  return g;
}
