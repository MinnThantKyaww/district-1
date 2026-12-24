// The grounds beside the Ton Duc Thang Museum, which stood as two empty stone yards. On the Google satellite view a drive runs in from
// Ton Duc Thang along the museum's south side and round behind, with lawns, big trees and hedges between it and the old barracks, and a
// planted strip on The Landmark's side. VnStay's photo of The Landmark shows the low stone wall and lawn along the pavement.
// My own design: the lotus bowl and benches, the flowers, the lamps and the exact bed outlines. Local frame of tdtrow.js.
import * as THREE from 'three';
import { box, cyl, ball, paint, merge, mesh, inside, instances, rng } from './kit.js';
import { soft } from './shape3d.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { surfaced } from './textures.js';
import { turf, coping, beds, bench, lotusBowl } from './underBridge.js';
import { shrub, leafMaterial, plant, shadeTree } from './plants.js';

const FX = -21, IN = 198.4, OUT = 203.4;                  // the drive: between z 198.4 and 203.4, then south behind the barracks
const rect = (x0, x1, z0, z1) => [[x1, z0], [x1, z1], [x0, z1], [x0, z0]];
const SOUTH = rect(-51.6, -34.6, 190.8, 196.6), EAST = rect(-33.2, -24.8, 205.2, 210.8), WEST = rect(-48.6, -40.2, 205.2, 210.8), BACK = rect(-50.4, -46, 214.4, 258), NORTH = rect(-52, -34.6, 145.6, 150.6);
const BOWL = [-36.7, 208], LAWNS = [SOUTH, EAST, WEST, BACK, NORTH], ROW = { x: -230, z: 139, ry: -0.253 };
// for carpet.js: grass blades on these lawns
export function museumYardLawn(X, Z) {
  if (X < -345 || X > -270 || Z < 265 || Z > 400) return null;
  const c = Math.cos(ROW.ry), s = Math.sin(ROW.ry), dx = X - ROW.x, dz = Z - ROW.z, x = dx * c - dz * s, z = dx * s + dz * c;
  for (const q of LAWNS) if (inside(q, x, z)) return x < q[0][0] - 0.4 && x > q[2][0] + 0.4 && z > q[0][1] + 0.4 && z < q[1][1] - 0.4 && 0.14;
  return null;
}

export function museumYard(G) {
  const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...o });
  const kerb = [], stone = [], metal = [], dark = [], globe = [], wood = [], legs = [], hedge = [], pools = [], r = rng(1903);
  // ---- the drive: asphalt with a pale stone kerb, a paved ramp up to the footway ----
  { const R = 5, s = new THREE.Shape(), y = 0.085;          // (shape y is -z)
    s.moveTo(FX - 2.4, -IN); s.lineTo(-52 - 0.6, -IN); s.absarc(-52.6, -(IN + R), R, Math.PI / 2, Math.PI, false); s.lineTo(-57.6, -261); s.lineTo(-52.6, -261); s.lineTo(-52.6, -OUT); s.lineTo(FX - 2.4, -OUT);
    G.add(mesh(paint(new THREE.ShapeGeometry(s, 16).rotateX(-Math.PI / 2).translate(0, y, 0), 0x5a5c5f), surfaced(std({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })), false));
    const line = (x0, x1, z) => kerb.push(box(Math.abs(x1 - x0), 0.2, 0.26, 0xc9c1b1, (x0 + x1) / 2, 0.1, z)), side = (x, z0, z1) => kerb.push(box(0.26, 0.2, z1 - z0, 0xc9c1b1, x, 0.1, (z0 + z1) / 2));
    line(FX - 2.4, -52.6, IN - 0.13); line(FX - 2.4, -52.6, OUT + 0.13); side(-52.47, OUT, 261); side(-57.73, IN + R, 261);
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI / 2, x = -52.6 - Math.sin(a) * (R + 0.13), z = IN + R - Math.cos(a) * (R + 0.13); kerb.push(box(0.26, 0.2, 0.92, 0xc9c1b1, x, 0.1, z, Math.PI / 2 + a)); }
    const t = Math.atan(0.36 / 2.5); kerb.push(box(2.54, 0.1, OUT - IN, 0xb9b0a0, FX - 1.2, 0.17, (IN + OUT) / 2, 0, 0, t));
    for (let k = 0; k < 6; k++) kerb.push(box(0.07, 0.105, OUT - IN - 0.4, 0xe4dccb, FX - 0.35 - k * 0.36, 0.292 - k * 0.0518, (IN + OUT) / 2, 0, 0, t));
    kerb.push(box(5.3, 0.2, 0.5, 0xc9c1b1, -55.1, 0.1, 261.1));   // a stone sill where it meets the paved square
  }
  // ---- the lawns: turf, stone edging, flowers round the rim ----
  LAWNS.forEach((q, i) => {
    G.add(turf(q, 0.13, 0x5f9038)); coping(q, 0.12, kerb);
    G.add(beds(q, 0.13, { seed: 71 + i, free: (x, z) => !(q === NORTH && x > -37.6) && !(q === SOUTH && x > -37.6) }));
  });
  const big = [[-29.6, 208, 0.86], [-44, 208, 0.9], [-42.4, 193.8, 0.72], [-49, 193.8, 0.66], [-48.2, 220, 0.8], [-48.2, 233, 0.86], [-48.2, 246, 0.8], [-41.2, 148.2, 0.64], [-48.4, 148.2, 0.7]];
  G.add(plant(shadeTree(95, [0x3f7f28, 0x528f34, 0x68a53c]), big.map(([x, z, s], i) => ({ x, y: 0.12, z, s, ry: i * 1.9 }))));
  // ---- the bay: stone floor, a lotus bowl, two benches ----
  stone.push(box(6.6, 0.12, 5.6, 0xd6cdbc, BOWL[0], 0.14, BOWL[1])); for (const q of [-1, 1]) stone.push(box(6.6, 0.13, 0.3, 0xa9765f, BOWL[0], 0.142, BOWL[1] + q * 2.5), box(0.3, 0.13, 5, 0xa9765f, BOWL[0] + q * 3.15, 0.142, BOWL[1]));
  G.add(mesh(paint(new THREE.PlaneGeometry(6, 4.7).rotateX(-Math.PI / 2), 0xd8cbb4).translate(BOWL[0], 0.215, BOWL[1]), surfaced(std({ roughness: 0.86 }), 'paver'), false));
  G.add(lotusBowl(BOWL[0], 0.216, BOWL[1], 1.25)); bench(BOWL[0] - 2.5, 0.2, BOWL[1], 0, wood, legs); bench(BOWL[0] + 2.5, 0.2, BOWL[1], Math.PI, wood, legs);
  // ---- clipped hedges: along the museum's side walls and the barracks' wall ----
  for (let x = -51.4; x < -38; x += 0.62) hedge.push({ x, y: 0.12, z: 191.4, s: 0.62 + r() * 0.1, ry: r() * 6 }, { x, y: 0.12, z: 150, s: 0.62 + r() * 0.1, ry: r() * 6 });
  for (let z = 215; z < 257.6; z += 0.62) hedge.push({ x: -46.7, y: 0.12, z, s: 0.66 + r() * 0.1, ry: r() * 6 });
  // ---- the street front: the museum's low wall and rails carried on to the barracks, with gate piers at the drive ----
  { const a = OUT + 1.0, b = 210.7, l = b - a, m = (a + b) / 2, X = FX - 0.9;
    stone.push(box(0.42, 0.6, l, 0x8f8a80, X, 0.3, m), box(0.56, 0.1, l + 0.1, 0xeae3d4, X, 0.65, m)); for (let z = a + 0.3; z < b; z += 0.19) metal.push(box(0.028, 0.9, 0.028, 0xf0f1ee, X, 1.15, z));
    metal.push(box(0.05, 0.05, l, 0xf0f1ee, X, 1.6, m), box(0.05, 0.04, l, 0xf0f1ee, X, 0.92, m)); stone.push(box(0.5, 1.75, 0.5, 0xf0ebdf, X, 0.87, b), box(0.64, 0.12, 0.64, 0xfaf6ec, X, 1.8, b));
    for (const z of [IN - 0.6, OUT + 0.6]) { stone.push(soft(0.9, 2.7, 0.9, 0.04, 0xf0ebdf, X, 1.35, z), box(1.15, 0.16, 1.15, 0xfaf6ec, X, 2.78, z)); globe.push(ball(0.24, 0xfff4da, X, 3.1, z, 2)); } }
  // ---- opal-globe lamps like the museum's ----
  for (const [x, z] of [[-27, 204.6], [-41, 204.6], [-51.6, 210], [-51.6, 227], [-51.6, 241], [-45, 144.8]]) {
    dark.push(cyl(0.16, 0.22, 0.45, 0x22302b, x, 0.3, z, 14), cyl(0.05, 0.08, 3.0, 0x22302b, x, 1.9, z, 12), cyl(0.12, 0.08, 0.1, 0x22302b, x, 3.42, z, 12)); globe.push(ball(0.22, 0xfff6e2, x, 3.66, z, 2)); pools.push({ x, z, y: 0.17, r: 5.5, hy: 3.6, halo: 0.6 }); }
  G.add(mesh(merge(kerb), MAT.stone()), mesh(merge(stone), std()), mesh(merge(metal), std({ roughness: 0.4, metalness: 0.4 })), mesh(merge(dark), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(globe), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2), false),
    mesh(merge(wood), MAT.agedWood()), mesh(merge(legs), std({ metalness: 0.5, roughness: 0.5 })), instances(shrub(97, [0x2f6d24, 0x3f7f2c]), leafMaterial, hedge, false), lightPools(pools, { power: 0.6, color: 0xffc98c }));
}
