// Tall street lamps like the big white lamps in the night photos: a pole with a bending arm and a bright LED head,
// each throwing a wide pool of warm white light. They line the main road, ring the Exhibition Center and the temple
// grounds, and a shorter kind lights the park path. Poles stand by day too (dark steel); the light only shows after dark.
import * as THREE from 'three';
import { box, cyl, merge, mesh } from './kit.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { ROAD, PARK_PATH, LOT, TENTS, CASTLE, SUNDAY, PADS, PLAY, underBridge, inStage, inLot, inDjoy, inCrescent } from './layout.js';

const EXPO = [[225, 426], [216, 465], [293, 482], [301, 442]];
const TEMPLE = [[80, 449], [184, 455], [178, 512], [76, 512]];

export function tallPosts() {
  const group = new THREE.Group();
  const dark = [], heads = [], spots = [];
  // a post at (x, z) whose arm leans toward the unit vector (nx, nz), h metres tall
  const post = (x, z, nx, nz, h = 9, reach = 26) => {
    const arm = h * 0.155, r = h / 9;
    dark.push(cyl(0.1 * r, 0.17 * r, h, 0x2a2e33, x, h / 2, z, 8), cyl(0.26, 0.26, 0.4, 0x2a2e33, x, 0.2, z, 8), box(0.14, 0.14, arm, 0x2a2e33, x + nx * arm / 2, h + 0.05, z + nz * arm / 2, Math.atan2(nx, nz)));
    heads.push(box(0.9 * r, 0.14, 0.45 * r, 0xffffff, x + nx * arm, h - 0.08, z + nz * arm, Math.atan2(nx, nz)));
    spots.push({ x: x + nx * h * 0.55, y: 0.35, z: z + nz * h * 0.55, r: reach, hy: h - 0.2, halo: 0.27 * h, dx: -nx * arm, dz: -nz * arm });
  };
  // main road: both sides in turn, every 38 m
  let carry = 0, side = 1;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = carry; d < len; d += 38) {
      const s = side; side = -side;
      const x = ax + dx * d - dz * 8.5 * s, z = az + dz * d + dx * 8.5 * s;
      if (underBridge(x, z, 24) || inStage(x, z)) continue;
      post(x, z, dz * s, -dx * s);
    }
    carry = (carry + Math.ceil((len - carry) / 38) * 38) - len;
  }
  // round a quad of ground: posts every 30 m just outside its edge, their lamps leaning in
  const ring = (quad, out, step, h = 9, reach = 26) => {
    const cx = quad.reduce((a, p) => a + p[0], 0) / quad.length, cz = quad.reduce((a, p) => a + p[1], 0) / quad.length;
    for (let i = 0; i < quad.length; i++) {
      const [ax, az] = quad[i], [bx, bz] = quad[(i + 1) % quad.length], len = Math.hypot(bx - ax, bz - az);
      for (let d = step / 2; d < len; d += step) {
        const x = ax + (bx - ax) * (d / len), z = az + (bz - az) * (d / len), l = Math.hypot(cx - x, cz - z);
        const nx = (cx - x) / l, nz = (cz - z) / l;
        post(x - nx * out, z - nz * out, nx, nz, h, reach);
      }
    }
  };
  ring(EXPO, 9, 30);
  ring(TEMPLE, -6, 30, 8, 24);
  // the park path: shorter posts, a little warmer, every 30 m on alternating sides
  carry = 0; side = 1;
  for (let i = 0; i < PARK_PATH.length - 1; i++) {
    const [ax, az] = PARK_PATH[i], [bx, bz] = PARK_PATH[i + 1];
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = carry; d < len; d += 30) {
      const s = side; side = -side;
      post(ax + dx * d - dz * 3.5 * s, az + dz * d + dx * 3.5 * s, dz * s, -dx * s, 5.5, 15);
    }
    carry = (carry + Math.ceil((len - carry) / 30) * 30) - len;
  }
  // the big open lot in front of the Opera (fair ground, courts, rides, stalls): 10 m floodlight posts on a 28 m grid,
  // kept off the tents, castle, courts, play area and the Sunday Game hall, their lamps leaning toward the middle
  const clear = (x, z) => inLot(x, z, 4) && !inDjoy(x, z) && !inCrescent(x, z, 3) && !underBridge(x, z, 22)
    && !TENTS.some((t) => Math.hypot(x - t.x, z - t.z) < t.r + 4)
    && Math.hypot(x - CASTLE.x, z - CASTLE.z) > CASTLE.r + 4
    && Math.hypot(x - SUNDAY.x, z - SUNDAY.z) > 24
    && !PADS.some((p) => Math.hypot(x - p.x, z - p.z) < 22)
    && !(Math.abs(x - PLAY.x) < PLAY.hx + 5 && Math.abs(z - PLAY.z) < PLAY.hz + 5);
  const mx = LOT.reduce((a, p) => a + p[0], 0) / LOT.length, mz = LOT.reduce((a, p) => a + p[1], 0) / LOT.length;
  for (let x = 120; x < 275; x += 28) for (let z = 130; z < 305; z += 28) {
    const px = x + ((z / 28) % 2 ? 14 : 0);
    if (!clear(px, z)) continue;
    const l = Math.hypot(mx - px, mz - z) || 1;
    post(px, z, (mx - px) / l, (mz - z) / l, 10, 30);
  }
  if (!dark.length) return group;
  group.add(mesh(merge(dark)));
  group.add(new THREE.Mesh(merge(heads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.4 }), 0xfff2d8, 3.2)));
  group.add(lightPools(spots, { power: 0.62, color: 0xfff0d8 }));
  return group;
}
