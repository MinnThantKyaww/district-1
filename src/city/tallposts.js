// Tall street lamps along the main riverside road, like the big white lamps in the night photos:
// 9 m poles with a bending arm and a bright LED head, each throwing a wide pool of warm white light on the road.
// Poles stand by day too (dark steel); the light only shows after dark.
import * as THREE from 'three';
import { box, cyl, merge, mesh } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { ROAD, underBridge, inStage } from './layout.js';

export function tallPosts() {
  const group = new THREE.Group();
  const dark = [], heads = [], spots = [];
  let carry = 0, side = 1;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = carry; d < len; d += 38) {
      const s = side; side = -side;
      const x = ax + dx * d - dz * 8.5 * s, z = az + dz * d + dx * 8.5 * s;
      if (underBridge(x, z, 24) || inStage(x, z)) continue;
      const arm = 1.4, nx = dz * s, nz = -dx * s; // unit vector from the pole back to the road
      dark.push(cyl(0.1, 0.17, 9, 0x2a2e33, x, 4.5, z, 8), cyl(0.26, 0.26, 0.4, 0x2a2e33, x, 0.2, z, 8), box(0.14, 0.14, arm, 0x2a2e33, x + nx * arm / 2, 9.05, z + nz * arm / 2, Math.atan2(nx, nz)));
      heads.push(box(0.9, 0.14, 0.45, 0xffffff, x + nx * arm, 8.92, z + nz * arm, Math.atan2(nx, nz)));
      spots.push({ x: x + nx * 5, y: 0.35, z: z + nz * 5, r: 26, hy: 8.8, halo: 2.4, dx: -nx * arm, dz: -nz * arm });
    }
    carry = ((carry + Math.ceil((len - carry) / 38) * 38) - len);
  }
  if (!dark.length) return group;
  group.add(mesh(merge(dark)));
  group.add(new THREE.Mesh(merge(heads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.4 }), 0xfff2d8, 3.2)));
  group.add(lightPools(spots, { power: 0.62, color: 0xfff0d8 }));
  return group;
}
