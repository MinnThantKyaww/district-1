// The riverside promenade between Ton Duc Thang's east carriageway and the river wall, from the Street View photo:
// from the water inward: a green metal balustrade, a grass edge, a wide grey paved footpath with drain grates, a strip of grass with young
// trees and shrubs, and a dark grey kerb against the road. It follows the map's river bank, from the Lotte reach southward.
import * as THREE from 'three';
import { box, cyl, paint, merge, mesh } from './kit.js';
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
    // Street View: road | shrubs and trees on grass | grey slab footpath with a tactile strip | a wide grass verge | grey-blue steel fence on a low plinth | water
    strip(grass, 2.6, 0.4, 0.12, 0x78a846, 1.8);           // the wide grass verge between the fence and the footpath
    strip(path, 3.2, 0.44, 0.12, 0xa7a9a6, 4.7);           // grey granite slab footpath
    strip(grass, 1.9, 0.4, 0.12, 0x6fa23c, 7.2);           // grass bank with shrubs and trees beside the road
    strip(kerb, 0.4, 0.52, 0.16, 0x5a5d61, 8.25);          // dark grey kerb against the road
    strip(path, 0.6, 0.5, 0.17, 0xaaa79c, 0.25);           // the low concrete plinth under the fence
    strip(grate, 0.55, 0.02, 0.345, 0xb2a574, 4.7, 0);     // the yellow-brown tactile strip down the middle of the path
    for (let t = 0.2; t < len; t += 0.36) { const [x, z] = at(t, 4.7); grate.push(box(0.5, 0.025, 0.07, 0x7a6f4a, x, 0.352, z, ang)); }   // its raised ribs
    for (let t = 1.2; t < len; t += 1.8) { const [x, z] = at(t, 4.7); path.push(box(3.2, 0.012, 0.05, 0x8d908c, x, 0.346, z, ang)); }   // slab joints across
    for (let t = 0.2; t < len - 0.2; t += 3.0) {                                                                                            // fence: square posts with pyramid caps
      const [x, z] = at(t, 0.25); rail.push(box(0.2, 1.3, 0.2, 0x7d8f95, x, 0.95, z, ang), box(0.28, 0.1, 0.28, 0x8a9ca2, x, 1.65, z, ang), cyl(0.01, 0.15, 0.2, 0x8a9ca2, x, 1.78, z, 4, 0, 0, ang + Math.PI / 4));
    }
    for (let t = 0.2; t < len - 0.2; t += 0.22) { const [x, z] = at(t, 0.25); if (Math.abs((t - 0.2) % 3.0) > 0.12) rail.push(box(0.045, 0.85, 0.045, 0x7d8f95, x, 0.9, z, ang)); }   // close balusters
    for (let t = 0.2; t < len - 0.5; t += 0.44) { const [x, z] = at(t + 0.22, 0.25); if (Math.abs(((t - 0.2) % 3.0) - 1.5) < 5) { const g2 = new THREE.TorusGeometry(0.22, 0.02, 5, 10, Math.PI); g2.rotateY(Math.PI / 2); g2.rotateY(ang); g2.translate(x, 1.05, z); rail.push(paint(g2, 0x7d8f95)); } }   // the scalloped arches under the top rail
    { const [x, z] = at(len / 2, 0.25); rail.push(box(0.1, 0.1, len, 0x7d8f95, x, 1.4, z, ang), box(0.07, 0.07, len, 0x7d8f95, x, 0.58, z, ang)); }
    for (let t = 3; t < len - 1; t += 9) { const [x, z] = at(t + (run % 3), 7.4); trees.push({ x, y: 0.32, z, ry: run + t, s: 0.85 + ((Math.round(run + t) % 4) * 0.05) }); }
    for (let t = 6; t < len - 1; t += 7) { const [x, z] = at(t, 6.9); tufts.push({ x, y: 0.32, z, ry: run + t, s: 0.85 }); }
    for (let t = 20; t < len - 6; t += 70) { const [x, z] = at(t, 7.6); pole.push(box(0.18, 9, 0.18, 0x8d939a, x, 4.8, z, ang), box(2.2, 0.3, 0.5, 0xdfe5e8, x, 9.4, z, ang)); }
    run += len;
  }
  g.add(mesh(merge(grass), std()), mesh(merge(path), std({ roughness: 0.9 })), mesh(merge(kerb), std()), mesh(merge(grate), std()), mesh(merge(rail), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(pole), std({ roughness: 0.5, metalness: 0.4 })));
  g.add(plant(youngTree(73), trees), instances(shrub(77, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false));
  return g;
}
