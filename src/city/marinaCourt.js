// The ground round the back of the Marina tower: it was patchy meadow with bare soil right up to the walls.
// Seen in photos: vietcetera.com (Grand Marina plaza: a warm boarded deck, big timber canopies shaped like lotus leaves on leaning posts,
// striped lawns cut by pale paths, clipped cypress and hedge rows), the Lake Tower entrance (clipped shrubs, pots of yellow chrysanthemums)
// and an aerial of the same square. Where each piece stands here, and the flower beds in the drive, are guesses.
// Local frame of the lead tower: +x the river, +z the bridge.
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, rng, distToLine } from './kit.js';
import { marinaDrive } from './marinaRoad.js';
import { grainGround } from './textures.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { plant, youngTree, shadeTree, shrub, flowerClump, leafMaterial } from './plants.js';

const AT = { x: -150, z: -225, ry: -0.2403 }, COS = Math.cos(AT.ry), SIN = Math.sin(AT.ry);
const LAWN = 0.12, PAVE = 0.2;
// the lawn, in convex pieces
const PIECES = [
  [[-66, -76], [36.5, -76], [36.5, -41.5], [-66, -41.5]],
  [[-66, -41.5], [20, -41.5], [20, -1], [-66, -1]],
  [[-92, -1], [20, -1], [20, 24], [-92, 24]],
  [[-92, 24], [-39.3, 24], [-39.3, 78], [-50, 72.8], [-92, 48.8]],
  [[36.5, -76], [86.6, -76], [71.8, -49.2], [36.5, -49.2]],        // the corner where the river bends away
];
// paving: [x0, x1, z0, z1]
const DECK = [-60, -31, -33, -3], WALK = [-31, -24.4, -46, 26], BACK = [-24.4, 36.7, -46, -41.6], LINK = [-49, -43, -3, 20.5];
const PAVED = [DECK, WALK, BACK, LINK];
const BED = [-64, 45, 7.4];                                       // the round flower bed inside the drive
const RING = Array.from({ length: 121 }, (_, i) => { const a = i / 120 * Math.PI * 2; return [2 + Math.cos(a) * 25, -60.5 + Math.sin(a) * 8.6]; });   // the oval garden path
const LOOK = [77.2, -66, 3.6];                                    // a round lookout by the water
const SPURS = [[[38.5, -49.5], [38.8, -55], [40.4, -58.6], [43.6, -61.6], [49, -64], [60, -65.4], [69, -65.8], [75, -66]], [[27, -60.5], [34, -61.4], [43.6, -61.6]], [[2, -46], [2, -52]], [[-23, -60.5], [-34, -56], [-39, -45], [-41, -33]]];
const PATH = 1.1;                                                 // half its width

const within = (p, x, z) => { let s = 0; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (c * s < 0) return false; if (c) s = c; } return true; };
const inRect = ([x0, x1, z0, z1], x, z, pad = 0) => x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad;
const toWorld = (x, z) => [AT.x + x * COS + z * SIN, AT.z - x * SIN + z * COS];
let drive = null;
const nearDrive = (x, z, pad) => { drive ??= marinaDrive(); return distToLine(drive, ...toWorld(x, z)) < 2.9 + pad; };
const nearPath = (x, z, pad) => [RING, ...SPURS].some((l) => distToLine(l, x, z) < PATH + pad);
const building = (x, z, pad) => inRect([-25, 26, -40, 21], x, z, pad) || inRect([-99, -66.4, -33, -3], x, z, pad) || (x < -89 + pad && z < 8.5 + pad);
const open = (x, z, pad) => PIECES.some((p) => within(p, x, z)) && !building(x, z, pad) && !PAVED.some((r) => inRect(r, x, z, pad)) && !nearPath(x, z, pad) && Math.hypot(x - LOOK[0], z - LOOK[1]) > LOOK[2] + pad && !nearDrive(x, z, pad);

// for carpet.js: the turf height at a world spot, false on paving or buildings here, null outside this garden
export function courtLawn(wx, wz) {
  const dx = wx - AT.x, dz = wz - AT.z, x = dx * COS - dz * SIN, z = dx * SIN + dz * COS;
  if (x < -92 || x > 88 || z < -77 || z > 78 || (x > 36.5 && x < 71.9 && z > -58.9) || !PIECES.some((p) => within(p, x, z))) return null;
  return open(x, z, 0.12) && Math.hypot(x - BED[0], z - BED[1]) > BED[2] + 0.2 ? LAWN + 0.02 : false;
}

// the part of a convex piece between two z lines
function band(poly, z0, z1) {
  for (const [lim, sign] of [[z0, 1], [z1, -1]]) {
    const out = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], da = (a[1] - lim) * sign, db = (b[1] - lim) * sign;
      if (da >= 0) out.push(a);
      if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, lim]); }
    });
    poly = out;
  }
  return poly;
}

// a lotus-leaf canopy: a ring of notched petals in gold-stained timber, two forked ribs to each petal, dished up toward the rim, on a leaning post
function lotus(timber, steel, glow, x, z, R, H, turn, lean) {
  const petals = 9, hub = v3(x, H, z), tx = Math.cos(turn) * lean, tz = Math.sin(turn) * lean;
  const at = (a, r) => v3(x + Math.cos(a) * r, H + 0.05 + 0.75 * (r / R) ** 2 + (Math.cos(a) * tx + Math.sin(a) * tz) * r * 0.16, z + Math.sin(a) * r);
  const rim = (a) => { const u = ((a - turn) / (Math.PI * 2) * petals % 1 + 1) % 1; return R * (0.8 + 0.2 * Math.pow(Math.sin(u * Math.PI), 0.55) - 0.05 * Math.exp(-(((u - 0.5) / 0.07) ** 2))); };
  const strip = (pts, w, h, color) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const side = v3(d.z, 0, -d.x).normalize(), up = d.clone().cross(side); timber.push(box(w, h, L + w * 0.35, color).applyMatrix4(new THREE.Matrix4().makeBasis(side, up, d).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2))); } };
  const N = petals * 10, loop = (k, w, h, c) => strip(Array.from({ length: N + 1 }, (_, i) => { const a = turn + i / N * Math.PI * 2; return at(a, rim(a) * k); }), w, h, c);
  loop(1, 0.13, 0.26, 0xb98a4a); loop(0.72, 0.08, 0.16, 0xc79a58);
  strip(Array.from({ length: 25 }, (_, i) => at(i / 24 * Math.PI * 2, R * 0.17)), 0.12, 0.24, 0xa97a3e);
  for (let p = 0; p < petals; p++) {
    const a = turn + (p + 0.5) / petals * Math.PI * 2, half = Math.PI / petals, S = (t, da) => at(a + da, rim(a + da) * t);
    strip([at(a, R * 0.17), at(a, R * 0.42)], 0.12, 0.22, 0xb98a4a);
    for (const s of [-1, 1]) {
      strip([at(a, R * 0.42), S(0.7, s * half * 0.3), S(0.99, s * half * 0.45)], 0.09, 0.18, 0xc79a58);
      strip([at(a + s * half, R * 0.17), S(0.55, s * half * 0.95), S(0.98, s * half * 0.98)], 0.09, 0.2, 0xb08244);
    }
  }
  const foot = v3(x - tx * 1.1, PAVE, z - tz * 1.1), mid = v3(x - tx * 0.75, H * 0.55, z - tz * 0.75);
  steel.push(rod(foot, mid, 0.2, 0.17, 0x7a6248, 12), rod(mid, hub, 0.17, 0.12, 0x7a6248, 12), cyl(0.42, 0.46, 0.07, 0x5d5348, foot.x, PAVE + 0.035, foot.z, 20), cyl(0.34, 0.2, 0.3, 0x7a6248, x, H, z, 14));
  for (let k = 0; k < 5; k++) { const a = turn + k / 5 * Math.PI * 2; steel.push(rod(v3(x - tx * 0.3, H * 0.8, z - tz * 0.3), at(a, R * 0.4), 0.06, 0.04, 0x7a6248, 8)); }
  glow.push(cyl(0.3, 0.3, 0.05, 0xffffff, x, H - 0.17, z, 14));
}

export function marinaCourt() {
  const g = new THREE.Group(); g.name = 'marinaCourt';
  g.position.set(AT.x, 0, AT.z); g.rotation.y = AT.ry;
  const r = rng(2026), std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

  // lawn, mown in the same 3 m stripes as the river lawn
  const pos = [], col = [], tone = [new THREE.Color(0x5b8a36), new THREE.Color(0x6b9a40)];
  for (const piece of PIECES) for (let k = Math.floor(-76 / 3); k * 3 < 75; k++) {
    const b = band(piece, k * 3, k * 3 + 3), c = tone[Math.abs(k) % 2];
    for (let i = 2; i < b.length; i++) {
      const [A, B, C] = [b[0], b[i - 1], b[i]], up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]);
      for (const p of up >= 0 ? [A, B, C] : [A, C, B]) { pos.push(p[0], LAWN, p[1]); col.push(c.r, c.g, c.b); }
    }
  }
  const turf = new THREE.BufferGeometry();
  turf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); turf.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  turf.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.add(mesh(turf, grainGround(std({ roughness: 1 })), false));

  // paving. Granite walks in two tones with open joints and a pale border; each area is one bed with slabs on top
  const stone = [], timber = [], steel = [], glow = [];
  const pave = ([x0, x1, z0, z1], along) => {
    stone.push(box(x1 - x0, 0.2, z1 - z0, 0x9b9384, (x0 + x1) / 2, PAVE - 0.12, (z0 + z1) / 2));
    const L = along ? z1 - z0 : x1 - x0, W = along ? x1 - x0 : z1 - z0, n = Math.round(L / 1.8), m = Math.max(2, Math.round(W / 1.5)), a = L / n, b = W / m;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const u = (i + 0.5) * a, v = (j + 0.5) * b, edge = j === 0 || j === m - 1, c = edge ? 0xe6dfcf : i % 4 === 0 ? 0xb9ae9a : (i + j) % 2 ? 0xd6ccb8 : 0xcdc2ad;
      stone.push(along ? box(b - 0.02, 0.03, a - 0.02, c, x0 + v, PAVE - 0.015, z0 + u) : box(a - 0.02, 0.03, b - 0.02, c, x0 + u, PAVE - 0.015, z0 + v));
    }
  };
  pave(WALK, true); pave(BACK, false); pave(LINK, true);
  {   // the court: warm boards in three tones with a stone rim
    const [x0, x1, z0, z1] = DECK, tones = [0xc99f74, 0xbf946a, 0xd2ab82];
    stone.push(box(x1 - x0, 0.2, z1 - z0, 0x6e543c, (x0 + x1) / 2, PAVE - 0.13, (z0 + z1) / 2));
    for (const [w, d, x, z] of [[x1 - x0, 0.6, (x0 + x1) / 2, z0 + 0.3], [x1 - x0, 0.6, (x0 + x1) / 2, z1 - 0.3], [0.6, z1 - z0 - 1.2, x0 + 0.3, (z0 + z1) / 2]]) stone.push(box(w, 0.05, d, 0xe6dfcf, x, PAVE - 0.02, z));
    const rows = Math.round((z1 - z0 - 1.2) / 0.4), w = (z1 - z0 - 1.2) / rows;
    for (let k = 0; k < rows; k++) { const z = z0 + 0.6 + (k + 0.5) * w, cut = x0 + r.range(6, 23); for (const [a, b] of [[x0 + 0.6, cut], [cut, x1]]) timber.push(box(b - a - 0.02, 0.04, w - 0.018, r.pick(tones), (a + b) / 2, PAVE - 0.02, z)); }
  }
  {   // the garden path: short stone lengths with a pale edge line each side
    for (const line of [RING, ...SPURS]) for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3));
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (inRect(DECK, x, z) || inRect(BACK, x, z)) continue; stone.push(box(PATH * 2, 0.08, L / n + 0.12, (Math.floor(i / 3) + k) % 2 ? 0xd8cfbc : 0xcfc5b0, x, PAVE - 0.05 + (i % 2) * 0.004, z, ry)); }
    }
  }

  // three lotus canopies over the court, as in the photo, with round seats under them
  for (const [x, z, R, H, turn, lean] of [[-51.5, -24, 5.4, 5.0, 0.6, 0.9], [-39.5, -20, 4.6, 4.1, 2.6, 0.8], [-50, -11, 4.3, 3.7, 4.4, 0.7]]) {
    lotus(timber, steel, glow, x, z, R, H, turn, lean);
    const fx = x - Math.cos(turn) * lean * 1.1, fz = z - Math.sin(turn) * lean * 1.1;
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI * 2; if (k === 2 || k === 8) continue; timber.push(box(0.55, 0.08, 0.72, 0xa9774a, fx + Math.cos(a) * 1.55, PAVE + 0.46, fz + Math.sin(a) * 1.55, -a)); stone.push(box(0.4, 0.42, 0.6, 0xd9d0bf, fx + Math.cos(a) * 1.55, PAVE + 0.21, fz + Math.sin(a) * 1.55, -a)); }
  }

  // planting
  const hedge = [], tall = [], shade = [], young = [], pots = [], flowers = { coral: [], white: [], yellow: [] };
  const row = (x0, z0, x1, z1, list = hedge, step = 0.62, s = 0.85) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / step); for (let i = 0; i <= n; i++) list.push({ x: x0 + (x1 - x0) * i / n, y: LAWN, z: z0 + (z1 - z0) * i / n, ry: r() * 6.3, s: s * r.range(0.93, 1.07) }); };
  const drift = (list, cx, cz, rx, rz, n, y = LAWN) => { for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()); list.push({ x: cx + Math.cos(a) * rx * d, y, z: cz + Math.sin(a) * rz * d, ry: r() * 6.3, s: r.range(0.6, 0.95) }); } };
  row(-60.7, -33, -60.7, -3); row(-60, -33.8, -43, -33.8); row(-60, -2.2, -50, -2.2); row(-42, -2.2, -32, -2.2);        // round the court
  row(-31.8, -2, -31.8, 21); row(-49.8, -1.5, -49.8, 15); row(-42.2, -1.5, -42.2, 15);
  drift(flowers.coral, -61.9, -18, 0.6, 13, 90); drift(flowers.white, -51, -35.2, 8, 0.6, 60); drift(flowers.yellow, -37, -1, 4.5, 0.5, 40);
  // a double belt along the north edge closes the garden off from the open ground beyond
  for (const [a, b] of [[-65, 12.8], [25.4, 36]]) { row(a, -75, b, -75, hedge, 0.72, 1.25); row(a, -73.9, b, -73.9, tall, 1.0, 1.5); }   // open where the first house stands
  for (let x = -62; x < 36; x += 8.4) if (x < 9 || x > 29) shade.push({ x: x + r.range(-0.8, 0.8), y: LAWN, z: -71.6 + r.range(-0.6, 0.6), ry: r() * 6.3, s: r.range(0.85, 1.05) });
  // the river corner: a hedge along the bank, open at the lookout, trees in a loose line, and flowers beside the path
  row(36, -75, 84.6, -75, hedge, 0.72, 1.25); row(36, -73.9, 83.8, -73.9, tall, 1.0, 1.5);
  row(75, -54, 79.4, -62, hedge, 0.62, 0.8); row(83.4, -69.6, 85.6, -73.4, hedge, 0.62, 0.8);
  for (const [x, z] of [[44, -70.6], [53, -71.2], [62, -70.2], [71, -71.4], [79, -71.8], [52, -60.2], [66, -61.4], [72.4, -58.6]]) shade.push({ x, y: LAWN, z, ry: r() * 6.3, s: r.range(0.85, 1.05) });
  drift(flowers.coral, 57, -67.8, 5, 0.9, 70); drift(flowers.white, 68.5, -68.3, 3.6, 0.8, 50); drift(flowers.yellow, 46, -66.2, 2.6, 1, 40);
  {
    const [lx, lz, R] = LOOK;
    stone.push(cyl(R, R, 0.16, 0xe6dfcf, lx, PAVE - 0.06, lz, 48), cyl(R - 0.35, R - 0.35, 0.02, 0xc4b9a4, lx, PAVE + 0.025, lz, 48), cyl(R - 1.3, R - 1.3, 0.02, 0xdad0bc, lx, PAVE + 0.035, lz, 48), cyl(0.7, 0.7, 0.02, 0xb58a4c, lx, PAVE + 0.045, lz, 32));
    for (let k = -3; k <= 3; k++) { const a = Math.PI - 0.5 + k * 0.2 - 0.62, x = lx + Math.cos(a) * 2.75, z = lz + Math.sin(a) * 2.75; stone.push(box(0.5, 0.42, 0.5, 0xd9d0bf, x, PAVE + 0.21, z, -a)); timber.push(box(0.62, 0.08, 0.57, 0xa9774a, x, PAVE + 0.46, z, -a)); }   // a curved bench that looks over the river
  }
  // the island inside the oval path: one flower colour to a drift, and three trees
  drift(flowers.coral, -9, -60.5, 7, 3.6, 170); drift(flowers.white, 4, -61, 5.5, 4, 150); drift(flowers.yellow, 15, -60, 5.5, 3.2, 120);
  for (const [x, z] of [[-14, -58], [3, -63.5], [17, -57.5]]) shade.push({ x, y: LAWN, z, ry: r() * 6.3, s: 0.95 });
  // loose groups on the lawns
  for (const [x, z] of [[-54, -47], [-60, -54], [-47, -61], [-56, 5], [-61, 0.5], [-37, 9], [-36.5, 17], [-81, 14], [-84, 24], [-77, 8.5], [-52.5, 60], [-45, 56]]) shade.push({ x, y: LAWN, z, ry: r() * 6.3, s: r.range(0.85, 1.05) });
  for (const [x, z] of [[-33.6, -29], [-33.6, -8], [-57.5, -5.5], [-57.5, -30.5]]) { young.push({ x, y: PAVE, z, ry: r() * 6.3, s: 1.05 }); stone.push(box(1.7, 0.02, 1.7, 0xe6dfcf, x, PAVE + 0.005, z)); timber.push(box(1.4, 0.02, 1.4, 0x5a4632, x, PAVE + 0.012, z)); }
  // the round bed in the drive: a stone kerb, a hedge, and rings of white, coral and yellow
  {
    const [bx, bz, R] = BED;
    for (let k = 0; k < 40; k++) { const a = (k + 0.5) / 40 * Math.PI * 2; stone.push(box(0.34, 0.34, R * 2 * Math.PI / 40 - 0.02, k % 2 ? 0xe2dac8 : 0xd8cfbc, bx + Math.cos(a) * R, LAWN + 0.12, bz + Math.sin(a) * R, -a)); }
    for (const [list, d, n, s] of [[hedge, R - 0.65, 66, 0.8], [flowers.white, R - 1.7, 62, 0.95], [flowers.white, R - 2.3, 54, 0.95], [flowers.coral, R - 3.1, 46, 1], [flowers.coral, R - 3.8, 38, 1], [flowers.yellow, R - 4.7, 28, 1], [flowers.yellow, R - 5.4, 20, 1]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + d; list.push({ x: bx + Math.cos(a) * d, y: LAWN + 0.1, z: bz + Math.sin(a) * d, ry: r() * 6.3, s: s * r.range(0.9, 1.1) }); }
    timber.push(cyl(R - 0.2, R - 0.2, 0.1, 0x5a4632, bx, LAWN + 0.05, bz, 48));
    young.push({ x: bx, y: LAWN + 0.1, z: bz, ry: 1, s: 1.35 });
  }
  // clipped pots with yellow flowers by the garden door, as at the Lake Tower entrance
  for (const z of [-9.6, -8.1, 6.1, 7.6]) { stone.push(cyl(0.52, 0.38, 0.75, 0xe9e2d3, -25.7, PAVE + 0.37, z, 20), cyl(0.56, 0.56, 0.08, 0xd9d0bf, -25.7, PAVE + 0.76, z, 20)); pots.push({ x: -25.7, y: PAVE + 0.76, z, ry: r() * 6, s: 1.15 }); drift(flowers.yellow, -25.7, z, 0.45, 0.45, 7, PAVE + 0.72); }
  // hedge and low flowers at the foot of the podium's back wall
  row(-22.5, -40.7, 24, -40.7, hedge, 0.62, 0.8);

  const clear = (list, pad) => list.filter((p) => !nearDrive(p.x, p.z, pad));
  g.add(instances(shrub(931, [0x3f7a2e, 0x4c8a36, 0x356b28]), leafMaterial, [...clear(hedge, 0.4), ...pots], false), instances(shrub(932, [0x35692a, 0x427a32, 0x2f5f26]), leafMaterial, tall));
  for (const [i, [k, color]] of [['coral', 0xf07a5e], ['white', 0xfbf6ea], ['yellow', 0xf2c230]].entries()) g.add(instances(flowerClump(940 + i, color), leafMaterial, flowers[k], false));
  g.add(plant(shadeTree(61, [0x4a9a20, 0x5aa824]), clear(shade, 2)), plant(youngTree(62), young));

  // benches along the walk, bollard lamps and a warm line under each canopy
  for (const z of [-36, -20, 14]) { timber.push(box(0.55, 0.08, 2.4, 0x9c6b41, -30.2, PAVE + 0.45, z), box(0.08, 0.42, 2.4, 0x9c6b41, -30.5, PAVE + 0.75, z, 0, 0, 0.12)); for (const d of [-0.9, 0.9]) steel.push(box(0.5, 0.42, 0.08, 0x33302c, -30.2, PAVE + 0.21, z + d)); }
  const lamps = [[-30.4, -42], [-30.4, -28], [-30.4, 4], [-30.4, 23], [-49.4, 6], [-42.6, 14], [-10, -46.4], [10, -46.4], [28, -46.4], [-23.6, -58.6], [2, -50.4], [28.2, -60.5], [-60, -20], [50, -62.6], [62, -64], [74, -62.6]];
  for (const [x, z] of lamps) { steel.push(cyl(0.07, 0.09, 0.95, 0x33302c, x, LAWN + 0.5, z, 12), cyl(0.12, 0.12, 0.05, 0x33302c, x, LAWN + 1.08, z, 12)); glow.push(cyl(0.085, 0.085, 0.12, 0xffffff, x, LAWN + 1.0, z, 12)); }
  g.add(mesh(merge(stone), std({ roughness: 0.8 })), mesh(merge(timber), std({ roughness: 0.62 })), mesh(merge(steel), std({ roughness: 0.5, metalness: 0.35 })));
  g.add(new THREE.Mesh(merge(glow), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.5 }), 0xffd08a, 2.2)));
  g.add(lightPools([...lamps.map(([x, z]) => ({ x, y: 0.26, z, r: 5, hy: 1.6, halo: 0.25 })), { x: -51.5, y: 0.26, z: -24, r: 8, halo: 0 }, { x: -39.5, y: 0.26, z: -20, r: 7, halo: 0 }, { x: -50, y: 0.26, z: -11, r: 7, halo: 0 }, { x: -26.5, y: 0.26, z: -1, r: 8, halo: 0 }, { x: BED[0], y: 0.5, z: BED[1], r: 10, halo: 0 }], { power: 1.2, color: 0xffd9a0 }));
  return g;
}
