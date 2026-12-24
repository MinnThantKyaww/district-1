// The riverside promenade between Ton Duc Thang's east carriageway and the river wall, from the Street View photo:
// from the water inward: a green metal balustrade, a grass edge, a wide grey paved footpath with drain grates, a strip of grass with young
// trees and shrubs, and a dark grey kerb against the road. It follows the map's river bank, from the Lotte reach southward.
import * as THREE from 'three';
import { box, cyl, ball, paint, merge, mesh } from './kit.js';
import { plant, shadeTree, youngTree, shrub, leafMaterial } from './plants.js';
import { instances, farCopy } from './kit.js';
import { grain3d, grainGround } from './textures.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { flowerClump } from './plants.js';
import { lily } from './marinaRoad.js';
import { bench, CORAL, WHITE, MAGENTA } from './underBridge.js';
import { inBachDang } from './bachdang.js';

export const BANK = [[-327, 1010], [-324, 980], [-316, 946], [-313, 927], [-311, 893], [-305, 869], [-300, 846], [-296, 813], [-294, 802], [-281, 719], [-278, 690], [-272, 647], [-271, 636], [-278, 627], [-278, 578], [-253, 577], [-254, 554], [-244, 500], [-244, 470], [-247, 458], [-278, 441], [-276, 420], [-276, 398], [-260, 342], [-251, 309], [-243, 280], [-226, 218], [-222, 207], [-205, 146], [-202, 135], [-181, 59], [-175, 38]];
const NORTH = [[-172, 31], [-170, 21], [-153, -36]];   // on under the bridge ramp to the corner of the river wall
const WALK = [...BANK, ...NORTH];
const JETTY = [49.0, 52.6];   // the opening for riverJetty.js, along the segment from (-202, 135) to (-181, 59)
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

// the peninsula south of the old promenade end: the map's tan block stood here, but the street view shows an open grass bank with a floating restaurant
export const inBankSouth = (x, z) => x > -300 && x < -234 && z > 438 && z < 540;

// true on the promenade corridor (water edge to the road kerb), so other planting keeps off it
export function inRiverWalk(x, z) {
  if (inBankSouth(x, z)) return true;
  for (let i = 0; i < WALK.length - 1; i++) {
    const [ax, az] = WALK[i], [bx, bz] = WALK[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), px = ax + dx * t, pz = az + dz * t;
    if (Math.hypot(x - px, z - pz) < 10 && x - px < 1.5) return true;
  }
  return false;
}

export function riverWalk() {
  const g = new THREE.Group();
  const plinth = [], grass = [], path = [], kerb = [], rail = [], grate = [], pole = [], old = [], trees = [], tufts = [], lamp = [], lampG = [];
  let run = 0, prev = null;
  const blooms = [[], [], []], lilies = [], pools = [], seat = [], legs = [], line = [];
  // the whole walk carries on north under the bridge ramp to the corner (2026-12-23: the path used to stop dead in the grass at (-175, 38)); past the corner only the balustrade
  // Stop at the actual plaza ends. Endpoint tests previously dropped the
  // entire 83 m bank segment beside Pier 2, including the walk south of it.
  const quay = BANK.flatMap(([x, z]) => z === 802 ? [[x, z], [-289, 771]] : [[x, z]]);
  const LINE = [...quay, ...NORTH, [-123, -36], [-106, -87]];
  for (let i = 0; i < LINE.length - 1; i++) {
    const north = i >= quay.length - 1 + NORTH.length || (LINE[i][1] <= 980 && LINE[i+1][1] >= 927); // mast plaza provides the full paving
    const [ax, az] = LINE[i], [bx, bz] = LINE[i + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const midZ = (az + bz) / 2;
    const pierZone = midZ > 660 && midZ < 927;
    if (pierZone ? ((midZ > 719 && midZ < 771) || midZ > 893) :
        inBachDang((ax + bx) / 2, (az + bz) / 2) || inBachDang(ax, az) || inBachDang(bx, bz)) { run += len; prev = null; continue; }   // the stations build their own quays
    // the walk used to turn along the bank here and stop dead in the grass (user: no road here, close it): that last diagonal keeps its balustrade on the bank but has no path, verge, trees, lamps or benches
    const fenceOnly = (ax === -247 && az === 458 && bx === -278 && bz === 441), keep = !fenceOnly && !north;   // the walk stops at the bike-park promenade: no turning path round the lawn's north corner
    const nx = uz, nz = -ux, ang = Math.atan2(dx, dz);                       // nx < 0: points inland (west)
    const at = (t, o) => [ax + ux * t + nx * o, az + uz * t + nz * o];
    const connectsPark = az === 690 && bz === 647;
    const opening = z => connectsPark && z > 649.55 && z < 654.65;
    const strip = (list, width, height, y, color, offset, extension = .3) => {
      if (fenceOnly || (north && list !== plinth)) return;
      // The park entry ramp crosses the inland verge and its kerb.
      const spans = connectsPark && (list === kerb || (list === grass && offset > 6))
        ? [[0,(654.6-az-nz*offset)/uz],[(649.6-az-nz*offset)/uz,len]]
        : [[0,len]];
      for (const [start,end] of spans) {
        const [x,z] = at((start+end)/2,offset);
        list.push(box(width,height,end-start+extension,color,x,y,z,ang));
      }
    };
    // Street View: road | shrubs and trees on grass | grey slab footpath with a tactile strip | a wide grass verge | grey-blue steel fence on a low plinth | water
    strip(grass, 2.6, 0.4, 0.12, 0x78a846, 1.8);           // the wide grass verge between the fence and the footpath
    strip(path, 3.2, 0.44, 0.12, 0xa7a9a6, 4.7);           // grey granite slab footpath
    strip(grass, 1.9, 0.4, 0.12, 0x6fa23c, 7.2);           // grass bank with shrubs and trees beside the road
    strip(kerb, 0.4, 0.52, 0.16, 0x5a5d61, 8.25);
    if (az < 440) strip(kerb, 5, 0.2, 0.19, 0x55565a, 10.9);   // under the road's edge: the bare green ground showed between the kerb and the asphalt
    if (keep && az <= 135) for (let d = 1.5; d < len - 2; d += 6) { const [x, z] = at(d + 1.4, 12.6); line.push(box(0.13, 0.02, 2.8, 0xe8e6de, x, 0.312, z, ang)); }   // lane dashes on the road beside the ramp
    strip(plinth, 0.6, 0.5, 0.17, 0xc4bfb4, 0.25);         // the low granite plinth under the fence
    if (i >= quay.length && i < quay.length + 3) { const [x, z] = at(len / 2, -0.5); plinth.push(box(1.1, 0.3, len + 0.3, 0xc4bfb4, x, 0.2, z, ang)); }   // coping out to the wall's face, where bare grass showed outside the balustrade
    strip(grate, 0.55, 0.02, 0.345, 0xb2a574, 4.7, 0);     // the yellow-brown tactile strip down the middle of the path
    if (keep) for (let t = 0.2; t < len; t += 0.36) { const [x, z] = at(t, 4.7); grate.push(box(0.5, 0.025, 0.07, 0x7a6f4a, x, 0.352, z, ang)); }   // its raised ribs
    if (keep) for (let t = 1.2; t < len; t += 1.8) { const [x, z] = at(t, 4.7); path.push(box(3.2, 0.012, 0.05, 0x8d908c, x, 0.346, z, ang)); }   // slab joints across
    if (keep && az <= 135) { const [x, z] = at(len / 2, 9.0); line.push(box(0.15, 0.02, len + 0.2, 0xe8e6de, x, 0.312, z, ang)); }   // the road's white edge line
    if (bx === -153 && bz === -36) {   // the last slabs, across to the sandstone path of the garden under the bridge
      const [x, z] = at(len + 1.45, 4.7); path.push(box(3.2, 0.44, 3.1, 0xa7a9a6, x, 0.12, z, ang)); for (const o of [2.98, 6.42]) { const [X, Z] = at(len + 1.45, o); kerb.push(box(0.24, 0.5, 3.1, 0xa9a498, X, 0.13, Z, ang)); }
    }
    // The fence stops for the wharf gate (t 17.4 to 22.0, centred on the deck's entrance axis): the gate itself, with its planter piers,
    // bougainvillea arch and the ramp up to the deck, is built with the deck in tdtrow.js.
    const wharf = ax === -243 && az === 280 && bx === -226 && bz === 218;
    const jetty = ax === -202 && az === 135;
    const gate = (t) => (wharf && t > 17.4 && t < 22.0) || (jetty && t > JETTY[0] && t < JETTY[1]);
    const byGate = (t) => jetty && t > JETTY[0] - 2.4 && t < JETTY[1] + 2.4;
    if (jetty) { const m = (JETTY[0] + JETTY[1]) / 2, [x, z] = at(m, 1.55); path.push(box(3.3, 0.34, JETTY[1] - JETTY[0], 0xcfc8ba, x, 0.27, z, ang)); for (const e of JETTY) { const [X, Z] = at(e, 1.9); kerb.push(box(2.5, 0.36, 0.18, 0xa9a498, X, 0.29, Z, ang)); } }
    // opposite the old barracks: a small paved bay on the river side, a bench each side of a bowl of flowers
    const bay = keep && az > 345 && az <= 460 && len > 26 ? 27 : -99;
    if (bay > 0) { const [x, z] = at(bay, 1.85); path.push(box(2.55, 0.36, 8.2, 0xd6cebf, x, 0.165, z, ang)); for (const q of [-2.6, 2.6]) { const [X, Z] = at(bay + q, 2.0); bench(X, 0.345, Z, Math.atan2(nz, -nx), seat, legs, 2.2); }
      const [X, Z] = at(bay, 1.9); kerb.push(cyl(0.72, 0.5, 0.55, 0xcabfa9, X, 0.6, Z, 28), cyl(0.78, 0.78, 0.08, 0xe6dcc8, X, 0.88, Z, 28), cyl(0.68, 0.68, 0.03, 0x4a3524, X, 0.92, Z, 24)); for (let k = 0; k < 9; k++) blooms[k % 2 ? 1 : 2].push({ x: X + Math.cos(k * 0.7) * (k ? 0.45 : 0), y: 0.9, z: Z + Math.sin(k * 0.7) * (k ? 0.45 : 0), ry: k, s: 0.75 }); }
    const R = fenceOnly ? [] : rail;
    if (fenceOnly) {   // the closed end of the bank: a plain black steel fence, like the bike park's, instead of the grey scalloped balustrade
      for (let t = 0; t <= len; t += 2.0) { const [x, z] = at(Math.min(t, len), 0.25); pole.push(box(0.07, 1.25, 0.07, 0x23272a, x, 0.75, z, ang)); }
      const [mx, mz] = at(len / 2, 0.25); for (const y of [0.45, 0.85, 1.22]) pole.push(box(0.04, 0.04, len, 0x2f3438, mx, y + 0.12, mz, ang)); pole.push(box(0.07, 0.04, len, 0x23272a, mx, 1.4, mz, ang));
    }
    for (let t = 0.2; t < len - 0.2; t += 3.0) {                                                                                            // fence: square posts with pyramid caps
      if (gate(t)) continue;
      const [x, z] = at(t, 0.25); R.push(box(0.2, 1.3, 0.2, 0x7d8f95, x, 0.95, z, ang), box(0.28, 0.1, 0.28, 0x8a9ca2, x, 1.65, z, ang), cyl(0.01, 0.15, 0.2, 0x8a9ca2, x, 1.78, z, 4, 0, 0, ang + Math.PI / 4));
    }
    for (let t = 0.2; t < len - 0.2; t += 0.22) { const [x, z] = at(t, 0.25); if (!gate(t) && Math.abs((t - 0.2) % 3.0) > 0.12) R.push(box(0.045, 0.85, 0.045, 0x7d8f95, x, 0.9, z, ang)); }   // close balusters
    for (let t = 0.2; t < len - 0.5; t += 0.44) { const [x, z] = at(t + 0.22, 0.25); if (!gate(t + 0.22)) { const g2 = new THREE.TorusGeometry(0.22, 0.02, 5, 10, Math.PI); g2.rotateY(Math.PI / 2); g2.rotateY(ang); g2.translate(x, 1.05, z); R.push(paint(g2, 0x7d8f95)); } }   // the scalloped arches under the top rail
    for (const [start, end] of wharf ? [[0, 17.4], [22.0, len]] : jetty ? [[0, JETTY[0]], [JETTY[1], len]] : [[0, len]]) {
      const [x, z] = at((start + end) / 2, 0.25);
      R.push(box(0.1, 0.1, end - start, 0x7d8f95, x, 1.4, z, ang),
        box(0.07, 0.07, end - start, 0x7d8f95, x, 0.58, z, ang));
    }
    if (keep) for (let t = 3; t < len - 1; t += 9) { const [x, z] = at(t + (run % 3), 7.4); if (opening(z)) continue; if (z > 215 && z < 425) { if (Math.round((t - 3) / 9) % 2 === 0 && !byGate(t)) old.push({ x, y: 0.32, z, ry: run + t, s: 0.98 + ((Math.round(run + t) % 4) * 0.05) }); continue; } trees.push({ x, y: 0.32, z, ry: run + t, s: 0.85 + ((Math.round(run + t) % 4) * 0.05) }); }   // opposite The Landmark the real bank has big old shade trees (satellite), wider apart
    if (keep) for (let t = 14; t < len - 6; t += 38) {   // slatted hardwood bench on cast legs at the path edge, facing the water, on its own stone pad
      const u = byGate(t) ? t + 7 : t, [x, z] = at(u, 2.7), [X, Z] = at(u, 2.75);
      path.push(box(1.3, 0.3, 2.8, 0xbfb9ad, X, 0.195, Z, ang)); bench(x, 0.345, z, Math.atan2(nz, -nx), seat, legs, 2.2);
    }
    // near the Marina and The Nexus: flowers in long runs of one colour along the road kerb, spider lilies between the trees, and a broken ribbon by the balustrade
    if (keep && az <= 460) for (let t = 0.6; t < len - 0.4; t += 0.46) {
      const s = run + t, k = Math.floor(s / 13) % 3, jig = Math.sin(s * 7.3), spot = (o, dt = 0) => { const [x, z] = at(t + dt, o); return { x, y: 0.3, z, ry: s * 2.4, s: 0.7 + 0.12 * jig }; };
      if (opening(at(t, 7.4)[1])) continue;
      blooms[k].push(spot(7.5 + jig * 0.05), spot(7.14 + jig * 0.06, 0.2));
      if (Math.floor(s / 4.5) % 2 && Math.round(t / 0.46) % 2) lilies.push({ ...spot(6.7), s: 0.95 + 0.15 * jig });
      if (s % 26 < 15 && !byGate(t) && Math.abs(t - bay) > 4.4) blooms[(k + 1) % 3].push(spot(0.9 + jig * 0.06), spot(1.28 + 0.1 * jig, 0.2));
    }
    if (keep && az > 460) for (let t = 6; t < len - 1; t += 7) { const [x, z] = at(t, 6.9); if (opening(z)) continue; tufts.push({ x, y: 0.32, z, ry: run + t, s: 0.85 }); }
    if (keep) for (let t = 20; t < len - 6; t += 70) { const [x, z] = at(t, 7.6); const [X, Z] = at(t, 6.2), [hx, hz] = at(t, 5.6);   // a tapered street-light mast with one slim arm over the path
      pole.push(cyl(0.16, 0.2, 0.7, 0x7e858b, x, 0.65, z, 12), cyl(0.06, 0.12, 8.6, 0x8d939a, x, 4.9, z, 12), box(1.7, 0.08, 0.08, 0x8d939a, X + (x - X) * 0.4, 9.16, Z + (z - Z) * 0.4, ang), box(0.95, 0.1, 0.3, 0xc9d0d4, hx, 9.16, hz, ang)); lampG.push(box(0.7, 0.03, 0.22, 0xfff2d8, hx, 9.1, hz, ang)); }
    if (keep) for (let t = 8; t < len - 2; t += 28) { const [x, z] = at(t, 6.0); if (az <= 460) pools.push({ x, y: 0.36, z, r: 5.6, halo: 0.6, hy: 3.9 });                                                                    // dark green double-globe lamp posts
      lamp.push(cyl(0.1, 0.14, 4.2, 0x2e4a3a, x, 2.4, z, 8), cyl(0.2, 0.2, 0.3, 0x2e4a3a, x, 0.45, z, 8), box(0.9, 0.08, 0.08, 0x2e4a3a, x, 4.35, z, ang + Math.PI / 2));
      for (const o of [-0.45, 0.45]) { const [gx, gz] = [x + Math.cos(ang) * o, z - Math.sin(ang) * o]; lampG.push(ball(0.24, 0xfff2d0, gx, 4.2, gz, 1), cyl(0.26, 0.04, 0.22, 0x2e4a3a, gx, 4.5, gz, 8)); } }
    // fill the wedge where this segment turns away from the last one: for every strip, a quad joining the previous segment's end edge to this segment's start edge at the shared vertex
    if (prev && !fenceOnly && !north && Math.abs(prev.ux * uz - prev.uz * ux) > 0.02) {
      const joint = (list, w, y, color, o) => {
        const P = [[prev.nx, prev.nz, o - w / 2], [prev.nx, prev.nz, o + w / 2], [nx, nz, o + w / 2], [nx, nz, o - w / 2]].map(([qx, qz, d]) => [ax + qx * d, y, az + qz * d]);
        const g2 = new THREE.BufferGeometry();
        g2.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
        g2.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
        g2.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
        g2.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);
        list.push(paint(g2, color));
      };
      joint(grass, 2.6, 0.322, 0x78a846, 1.8); joint(path, 3.2, 0.342, 0xa7a9a6, 4.7); joint(grass, 1.9, 0.322, 0x6fa23c, 7.2); joint(kerb, 0.4, 0.422, 0x5a5d61, 8.25); joint(plinth, 0.6, 0.422, 0x8f8a80, 0.25); joint(grate, 0.55, 0.347, 0xb2a574, 4.7);
    }
    prev = { ux, uz, nx, nz };
    run += len;
  }
  // the floating restaurant that stood here was removed at the user's request
  if (plinth.length) g.add(mesh(merge(plinth), grain3d(std({ roughness: 0.8 }), 'granite_wall', 1.6, 0.85)));
  g.add(mesh(merge(grass), grainGround(std({ roughness: 1 }))), mesh(merge(path), std({ roughness: 0.9 })), mesh(merge(kerb), std()), mesh(merge(grate), std()), mesh(merge(rail), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(pole), std({ roughness: 0.5, metalness: 0.4 })));
  g.add(mesh(merge(lamp), std({ roughness: 0.6, metalness: 0.3 })), mesh(merge(lampG), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2))); g.add(plant(shadeTree(74, [0x3f7f28, 0x4f9030]), old), plant(youngTree(73), trees), instances(shrub(77, [0x4f8c3a, 0x5f9f45, 0x6aab4e]), leafMaterial, tufts, false));
  g.add(mesh(merge(line), std({ roughness: 0.85 }), false));
  g.add(mesh(merge(seat), std({ roughness: 0.7 })), mesh(merge(legs), std({ roughness: 0.5, metalness: 0.4 })), lightPools(pools, { power: 1.3, color: 0xffd9a0 }));
  [CORAL, WHITE, MAGENTA].forEach((c, i) => { if (blooms[i].length) g.add(farCopy(instances(flowerClump(740 + i, c), leafMaterial, blooms[i], false))); });
  if (lilies.length) g.add(farCopy(instances(lily(745), std({ roughness: 0.7, side: THREE.DoubleSide }), lilies, false)));
  return g;
}
