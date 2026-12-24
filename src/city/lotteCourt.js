// Lotte Hotel Saigon's front court, as the map and the satellite view have it (Google Maps satellite and OpenStreetMap lines, 2026-12-24; front
// photos on lottesaigon.com and the hotel's Facebook page): a paved drive curves in from the river road to the north end of the portico, runs under
// it and leaves by the side street; a crescent pool with a white rim lies in front of the portico; the rest is one open lawn with king palms along
// the drive, five flagpoles at its south end and a pink stone fence. The swimming pool garden stands behind the hotel (photos on agoda.com).
// My own design: the jets in the crescent, the low north pavilion's windows, the fountain court behind, planting details.
// Lotte's frame (d1Frames.js): +x to the river, +z down the road; portico x 3.6..13.6, z 78..106.
import * as THREE from 'three';
import { LOTTE, toLocal } from './d1Frames.js';
import { MAT } from './materials.js';
import { box, cyl, ball, merge, mesh, instances, v3, inside } from './kit.js';
import { plant, palm, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';
import { glowAtNight } from './paint.js';
import { surfaced } from './textures.js';
import { turf, coping, bench } from './underBridge.js';
import { lottePool, lotteFountain, clearWater, leap, spray } from './lottePool.js';
import { lotteHorses, hedges, flags, pottedTrees, ringPave } from './lotteParts.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const curve = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => v3(x, 0, z)), false, 'centripetal').getSpacedPoints(n).map((p) => [p.x, p.z]);
// the drive's middle line in and out, from the map
const IN = curve([[41.2, 74.6], [36, 74.3], [30.3, 73.9], [26.7, 72.1], [23.4, 69], [19.1, 67.4], [14.5, 68.1], [10.8, 70.7], [8.9, 75.4], [8.6, 79.5]], 44);
const OUT = curve([[8.6, 104.6], [9.5, 109.5], [11.5, 112.6], [14.6, 115.6], [17.1, 119], [18.8, 123.7], [18.9, 131.4]], 34);
const HALF = 2.9;
const offset = (line, d) => line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - (b[1] - a[1]) / l * d, z + (b[0] - a[0]) / l * d]; });
const band = (line, h) => [...offset(line, h), ...offset(line, -h).reverse()];
const near = (line, x, z) => Math.min(...line.map(([a, b]) => Math.hypot(a - x, b - z)));
// the crescent: a circle round (CX, 92) cut by the portico's edge
const CX = 6.55, CZ = 92, R = 14.4, CUT = 14.7, TH = Math.acos((CUT - CX) / R);
const crescent = (r, cut) => { const t = Math.acos((cut - CX) / r); return Array.from({ length: 37 }, (_, i) => { const a = -t + (i / 36) * 2 * t; return [CX + r * Math.cos(a), CZ + r * Math.sin(a)]; }); };
const LAWN = [[-1.6, 47.2], [38, 47.2], [38, 117.6], [23.4, 117.6], [23.4, 130.6], [-12.6, 130.6], [-12.6, 121], [-1.6, 121]];

const inLotte = toLocal(LOTTE);
// for the grass blades near the camera: a mown height on the lawns, false on paving, beds and pools, undefined outside
export function lotteLawn(X, Z) {
  const [x, z] = inLotte(X, Z);
  if (x < -14 || x > 41.5 || z < 47 || z > 131) return undefined;
  if (!inside(LAWN, x, z) || x > 36.1) return false;
  if ((x < 15.2 && z > 74 && z < 109) || (x < 3.6 && z > 56 && z < 121)) return false;
  if (Math.hypot(x - CX, z - CZ) < R + 2 && x > 13) return false;
  return near(IN, x, z) < HALF + 1.5 || near(OUT, x, z) < HALF + 1.5 ? false : 0.16;
}

export function lotteCourt() {
  const L = new THREE.Group(), kerb = [], fn = [], iron = [], runs = [], lamps = [], heads = [], pools = [], bloom = [], cob = [];
  L.add(turf(LAWN, 0.16, 0x679a3e));
  // ---- the drive: warm granite setts between pale kerbs, opened out under the portico ----
  for (const line of [IN, OUT]) {
    const p = turf(band(line, HALF), 0.21, 0xd2c1ab); p.material = surfaced(std({ roughness: 0.86 }), 'paver'); L.add(p);
    for (const s of [-1, 1]) { const e = offset(line, s * (HALF + 0.12)); for (let i = 0; i < e.length - 1; i++) { const [a, b] = [e[i], e[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (a[0] > 40) continue; kerb.push(box(0.24, 0.2, l + 0.06, 0xe6d6c3, (a[0] + b[0]) / 2, 0.24, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]))); } }
  }
  cob.push(box(10.6, 0.1, 30.2, 0x9a8c78, 9, 0.15, 92));
  for (let x = 4.1; x < 14.2; x += 1.2) for (let z = 77.6; z < 106.6; z += 1.2) cob.push(box(1.17, 0.12, 1.17, [0xcdb9a6, 0xc4af9b, 0xd6c4b2][Math.abs(Math.round(x * 5 + z * 3)) % 3], x, 0.17, z));
  // ---- the crescent pool: a white rim, clear water, a row of low arching jets, lamps under water ----
  {
    const water = clearWater(CX, CZ, R, R, 0.36, { deep: 0x1c9dbb, shallow: 0x86e0e2 }), s = new THREE.Shape(crescent(R, CUT).map(([x, z]) => new THREE.Vector2(x - CX, -(z - CZ))));
    water.geometry = new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2); L.add(water);
    const ring = crescent(R + 0.06, CUT - 0.06), rim = []; coping(ring, 0.44, rim, { w: 0.5 }); fn.push(...rim);
    const skirt = crescent(R + 1.0, CUT - 0.2); L.add(turf(skirt, 0.2, 0xe9e1d2));
    const jets = []; for (let i = 0; i < 13; i++) { const a = -TH * 0.86 + (i / 12) * TH * 1.72, c = Math.cos(a), q = Math.sin(a), f = v3(CX + (R - 0.5) * c, 0.4, CZ + (R - 0.5) * q); jets.push(leap(f, v3(Math.max(CUT + 0.7, CX + (R - 3.1) * c), 0.38, CZ + (R - 3.1) * q), 0.95, 0.035)); fn.push(cyl(0.05, 0.08, 0.14, 0xb08a4a, f.x, 0.42, f.z, 8)); }
    L.add(new THREE.Mesh(merge(jets), spray(1)));
    pools.push({ x: 17.8, y: 0.4, z: 85, r: 6, halo: 0.25, hy: 1 }, { x: 18.6, y: 0.4, z: 92, r: 6, halo: 0.25, hy: 1 }, { x: 17.8, y: 0.4, z: 99, r: 6, halo: 0.25, hy: 1 });
    L.userData.poolRings = [crescent(R, CUT)];
    const hug = crescent(R + 2.0, CUT + 1.2); for (let i = 2; i < hug.length - 3; i += 2) runs.push([...hug[i], ...hug[i + 2], 0.7]);      // a low clipped hedge follows the rim
    for (let i = 3; i < hug.length - 3; i += 2) { const [x, z] = hug[i], d = Math.hypot(x - CX, z - CZ); bloom.push({ x: x + (x - CX) / d * 0.75, y: 0.16, z: z + (z - CZ) / d * 0.75, ry: i, s: 0.75 }); }
  }
  // ---- hedges, flowers, lamps and king palms along the drive ----
  const palms = [];
  const along = (line, s, from, to) => { const e = offset(line, s * (HALF + 0.75)), f = offset(line, s * (HALF + 1.5)), g = offset(line, s * (HALF + 2.6)); for (let i = from; i < to; i += 2) { runs.push([...e[i], ...e[Math.min(to, i + 2)], 0.75]); bloom.push({ x: f[i][0], y: 0.16, z: f[i][1], ry: i, s: 0.75 }); if ((i - from) % 6 === 2) palms.push({ x: g[i][0], y: 0.16, z: g[i][1], ry: i * 1.9, s: 0.92 + (i % 3) * 0.06 }); if ((i - from) % 8 === 6) { const [x, z] = f[i]; lamps.push(cyl(0.07, 0.1, 3.4, 0x2f3a40, x, 1.9, z, 8), cyl(0.2, 0.12, 0.3, 0x2f3a40, x, 3.7, z, 8)); heads.push(ball(0.3, 0xfff1d0, x, 4.0, z, 2)); pools.push({ x, y: 0.3, z, r: 5, halo: 0.4, hy: 4 }); } } };
  along(IN, 1, 7, 40); along(IN, -1, 7, 40); along(OUT, 1, 7, 28); along(OUT, -1, 7, 20);
  for (let i = 0; i < 5; i++) palms.push({ x: 33.6 - i * 3.6, y: 0.16, z: 114.6 + (i % 2) * 1.6, ry: i * 2.1, s: 0.95 + (i % 3) * 0.05 }, { x: 34 - i * 4.4, y: 0.16, z: 50.6 + (i % 2) * 1.8, ry: i * 1.7, s: 0.95 });
  for (const p of [[-8.6, 124], [-5, 127.4], [3.6, 124.6], [8, 127.6]]) palms.push({ x: p[0], y: 0.16, z: p[1], ry: p[1], s: 0.9 });
  const clear = palms.filter((p) => near(IN, p.x, p.z) > HALF + 1.9 && near(OUT, p.x, p.z) > HALF + 1.9 && !(p.x < 16.4 && p.z > 75 && p.z < 109) && Math.hypot(p.x - CX, p.z - CZ) > R + 2.8), greens = [0x2c7428, 0x37832e, 0x2a6b26];
  L.add(plant(palm(7, greens), clear.filter((_, i) => i % 2 === 0)), plant(palm(13, greens), clear.filter((_, i) => i % 2 === 1)));
  L.add(plant(shadeTree(95, [0x4a9a20, 0x5aa824]), [[4, 51.6], [22, 58.4], [31, 64]].map(([x, z]) => ({ x, y: 0.16, z, ry: x, s: 0.8 }))));
  L.add(flags([0xb3262f, 0xece8e0, 0x24407a, 0xb3262f, 0xece8e0].map((c, k) => [31.6, 101.6 + k * 2.2, c]))); fn.push(box(1.5, 0.16, 11, 0xd9a893, 31.6, 0.22, 106));
  L.add(lotteHorses([[33.4, 80.6, -Math.PI / 2], [33.4, 67.6, -Math.PI / 2]]), pottedTrees([[14, 78.6], [14, 105.4], [4.6, 76.6], [4.6, 107.4]]));
  pools.push({ x: 33.4, y: 0.3, z: 80.6, r: 4.5, halo: 0.2, hy: 2.4 }, { x: 33.4, y: 0.3, z: 67.6, r: 4.5, halo: 0.2, hy: 2.4 });
  // ---- the pink stone fence with capped piers and brown iron railings, open at the drive (z 71 to 78.2) ----
  for (const [z0, z1] of [[47, 70.8], [78.4, 117.4]]) {
    fn.push(box(0.5, 0.7, z1 - z0, 0xd2a592, 38, 0.38, (z0 + z1) / 2)); runs.push([36.9, z0 + 0.8, 36.9, z1 - 0.8]);
    for (let z = z0 + 0.1; z < z1; z += 0.17) iron.push(box(0.03, 0.95, 0.03, 0x4a3226, 38, 1.2, z)); for (const y of [0.85, 1.55]) iron.push(box(0.05, 0.05, z1 - z0, 0x4a3226, 38, y, (z0 + z1) / 2));
    const n = Math.round((z1 - z0) / 6.5); for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; fn.push(box(1.0, 1.6, 1.0, 0xd2a592, 38, 0.8, z), cyl(0.05, 0.78, 0.7, 0xcf9f8b, 38, 1.95, z, 4)); }
    for (let z = z0 + 2; z < z1 - 1; z += 3.4) bloom.push({ x: 36.1, y: 0.15, z, ry: z, s: 0.8 });
  }
  runs.push([23.2, 117.4, 36.6, 117.4, 1]);
  // ---- the low north pavilion of the podium (the map has the building start here, 12 m before the tower) ----
  {
    const st = [], gl = [], lt = [], X = -15.4, Z = 62.9, W = 23.6, D = 12.6;
    st.push(box(W, 7.2, D, 0xd9a893, X, 3.6, Z), box(W + 0.6, 0.5, D + 0.6, 0xc98f7a, X, 7.4, Z), box(W + 0.2, 0.6, D + 0.2, 0xd2a592, X, 0.3, Z), box(W + 0.24, 0.14, D + 0.24, 0xe9d3c4, X, 5.6, Z));
    const arch = (x, z, side) => { const o = (a, b, c, w, h, col, list) => list.push(side ? box(w, h, c, col, x + a, b, z) : box(c, h, w, col, x, b, z + a)); const e = side ? 1 : -1; o(e * 0.06, 2.7, 0.14, 0, 0, 0, []); const P = (w, h, d, col, y, off = 0) => side ? box(d, h, w, col, x + 0.07, y, z + off) : box(w, h, d, col, x + off, y, z - 0.07); lt.push(P(1.7, 2.9, 0.1, 0x5a6d70, 2.4)); lt.push(side ? cyl(0.85, 0.85, 0.1, 0x5a6d70, x + 0.07, 3.85, z, 20, 0, Math.PI / 2) : cyl(0.85, 0.85, 0.1, 0x5a6d70, x, 3.85, z - 0.07, 20, Math.PI / 2)); st.push(P(2.2, 0.18, 0.34, 0xf0e2d6, 0.86), P(0.08, 3.6, 0.2, 0x5d4636, 2.6), P(1.7, 0.08, 0.2, 0x5d4636, 3.85)); for (const q of [-1.02, 1.02]) st.push(P(0.24, 3.2, 0.26, 0xf0e2d6, 2.4, q)); };
    for (let k = 0; k < 3; k++) arch(X + W / 2, Z - 3.9 + k * 3.9, true); for (let k = 0; k < 6; k++) arch(X - W / 2 + 2.3 + k * 3.8, Z - D / 2, false);
    const hg = new THREE.Group(); hg.position.y = 7.5; hg.add(hedges([[X - W / 2 + 0.7, Z - D / 2 + 0.7, X + W / 2 - 0.7, Z - D / 2 + 0.7, 0.9], [X + W / 2 - 0.7, Z - D / 2 + 0.7, X + W / 2 - 0.7, Z + D / 2, 0.9]], 26)); L.add(hg);
    L.add(mesh(merge(st), glowAtNight(std({ roughness: 0.75 }), 0xffa070, 0.2)), mesh(merge(lt), glowAtNight(std({ roughness: 0.12, metalness: 0.5 }), 0xffc98a, 0.75)));
    for (const z of [58.4, 67]) pools.push({ x: -1.4, y: 0.3, z, r: 5, halo: 0.1, hy: 3 });
  }
  // ---- behind the hotel: the swimming pool garden, and the round fountain in its own small court ----
  {
    const pool = new THREE.Group(); pool.position.set(-172.9, 0, 109.2); pool.rotation.y = Math.PI / 2; pool.add(lottePool()); L.add(pool);
    const fx = -60, fz = 57.6, wood = [], ironB = [], back = [];
    L.add(mesh(merge(ringPave(fx, fz, 6.7, 8.6, 0.06, 48, [0xc8b8a2, 0xbdac95, 0xd0c1ac]).concat(ringPave(fx, fz, 8.63, 10.4, 0.06, 60, [0xbdac95, 0xd0c1ac, 0xc8b8a2]))), std({ roughness: 0.9 })), lotteFountain(fx, fz));
    for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 + 0.24; for (let i = 0; i < 8; i++) { const a = a0 + i / 8 * 1.09, b = a0 + (i + 1) / 8 * 1.09, h = 11.3; back.push([fx + h * Math.cos(a), fz + h * Math.sin(a), fx + h * Math.cos(b), fz + h * Math.sin(b), 0.85]); } const m = a0 + 0.55; bench(fx + 9.7 * Math.cos(m), 0.07, fz + 9.7 * Math.sin(m), -m, wood, ironB, 2.0); pools.push({ x: fx + 9 * Math.cos(m), y: 0.12, z: fz + 9 * Math.sin(m), r: 5, halo: 0.1, hy: 3 }); }
    L.add(hedges(back, 48), mesh(merge(wood), MAT.agedWood()), mesh(merge(ironB), std({ roughness: 0.45, metalness: 0.5 })));
  }
  const flat = (l) => { l.forEach((p, i) => { if (p.index) l[i] = p = p.toNonIndexed(); p.deleteAttribute('uv'); }); return merge(l); };
  L.add(hedges(runs, 21), mesh(flat(kerb), std({ roughness: 0.9 })), mesh(flat(cob), std({ roughness: 0.95 })), mesh(flat(fn), std({ roughness: 0.85 })), mesh(flat(iron), std({ roughness: 0.4, metalness: 0.6 })),
    mesh(flat(lamps), std({ roughness: 0.5, metalness: 0.5 })), mesh(flat(heads), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xfff1d0, 3)),
    instances(flowerClump(43, 0xf3c0cf), leafMaterial, bloom, false), lightPools(pools, { power: 0.5, color: 0xffd9a0 }));
  return L;
}
