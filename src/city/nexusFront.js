// The road front of The Nexus (3A-3B Ton Duc Thang), rebuilt from photos on Bing Images: galaxyoffice.vn (day, from the road), vnstar (the
// entrance under the canopy), leafoffice (corner views), maisonoffice.vn. Seen there: a deep dark steel canopy in steps, higher and further out over the
// doors, with a timber slat soffit; round columns clad in beige granite; clear glass with a warm lobby; a corten sign wall "THE NEXUS" in a planter
// by the road; a clipped hedge with staked trees; pale granite paving with broad dark stripes at the road; short stone bollards.
// Guesses: the lobby furniture, the drop-off lane and where the steel ring stands.
// Local frame: the same as nexus.js (+x the road and river, +z Lotte, -z Le Meridien).
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, instances, farCopy, canvasTexture, paint } from './kit.js';
import { MAT, mirrored } from './materials.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { plant, youngTree, shrub, leafMaterial } from './plants.js';
import { turf, coping, beds, bench, WHITE, GOLD, CORAL } from './underBridge.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const PAVE = 0.4, FLOOR = 0.56, STONE = 0xd9cdb8, STONE2 = 0xcdbfa7, STEEL = 0x2c3338;
const edge = (z) => 41.1 + z * 0.03;                          // the kerb of Ton Duc Thang
const LANE = [28.4, 33.2], MOUTH = [3.6, 8.8];                // the drop-off lane, and its opening to the road
const BED_A = [[34.2, -19.4], [37.4, -19.4], [37.4, 2.4], [34.2, 2.4]], BED_B = [[34.2, 10], [37.6, 10], [37.6, 19.4], [34.2, 19.4]];

export function nexusFront() {
  const g = new THREE.Group(); g.name = 'nexusFront';
  const slab = [], steel = [], wood = [], stone = [], col = [], clear = [], warm = [], lamp = [], metal = [], corten = [], white = [], art = [], room = [], soffit = [], pools = [], benchMetal = [];

  // ---- paving: pale granite, a darker lane, broad dark stripes on the footway ----
  slab.push(box(24, PAVE - 0.04, 41.6, 0x8a8072, 29.2, (PAVE - 0.04) / 2, -0.6), box(38, PAVE - 0.02, 1.7, 0xbdb5a6, -0.6, (PAVE - 0.02) / 2, -20.65));
  for (let x = 17.9; x < 41.9; x += 1.21) for (let z = -20.9; z < 20; z += 1.21) {
    if (x + 0.6 > edge(z)) continue;
    const lane = (x > LANE[0] && x < LANE[1]) || (z > MOUTH[0] && z < MOUTH[1] && x > LANE[0]), foot = x > 37.6 && !lane, stripe = Math.floor((z + 60) / 2.42) % 2, k = Math.abs(Math.round(x * 5) + Math.round(z * 3)) % 3;
    slab.push(box(1.18, 0.05, 1.18, lane ? [0x9c958b, 0x958e85, 0xa39c92][k] : foot && stripe ? [0x74726e, 0x7b7975, 0x6e6c69][k] : [0xd6cebf, 0xcfc6b6, 0xddd5c7][k], x, PAVE - 0.015, z));
  }
  const SKEW = Math.atan(0.03);                                                    // the road runs a little off the building's line: the border and kerb follow the road
  slab.push(box(1.7, PAVE, 41.4, 0xc9c0b1, edge(-0.6) - 0.8, PAVE / 2, -0.6, SKEW));
  for (let z = -21.2; z < 19.9; z += 1.5) if (z + 0.75 < MOUTH[0] || z + 0.75 > MOUTH[1]) slab.push(box(0.34, 0.5, 1.48, 0xc4bcae, edge(z + 0.75) + 0.1, 0.23, z + 0.75, SKEW));
  slab.push(box(0.6, 0.35, MOUTH[1] - MOUTH[0] + 0.6, 0xa39c92, edge(6) + 0.1, 0.19, 6.2, SKEW));
  for (const x of LANE) for (const [a, b] of x === LANE[0] ? [[-19.6, 19.6]] : [[-19.6, MOUTH[0]], [MOUTH[1], 19.6]]) slab.push(box(0.14, 0.06, b - a, 0xe6dfd1, x, PAVE + 0.005, (a + b) / 2));

  // ---- the lobby: a warm room behind clear glass ----
  const H = 8.4, X = 18.7, B = 11.8, W = 18.6;
  stone.push(box(X - B, 0.2, W * 2, 0xbdb29f, (X + B) / 2, FLOOR - 0.1, 0));
  for (let x = B + 0.6; x < X; x += 1.2) for (let z = -W + 0.6; z < W; z += 1.2) room.push(box(1.17, 0.03, 1.17, (Math.round(x) + Math.round(z)) % 4 ? 0xe2dacb : 0xd5cbb9, x, FLOOR + 0.012, z));
  for (const s of [-1, 1]) room.push(box(X - B, H, 0.4, STONE2, (X + B) / 2, H / 2 + 0.3, s * W));
  warm.push(box(0.2, H - FLOOR, W * 2, 0xc9a777, B, (H + FLOOR) / 2, 0), box(X - B, 0.1, W * 2, 0xe3d3b6, (X + B) / 2, H - 0.05, 0));
  for (let z = -W + 0.4; z < W; z += 0.6) if (Math.abs(z) > 5.4) wood.push(box(0.14, H - FLOOR, 0.16, 0x94683c, B + 0.17, (H + FLOOR) / 2, z));
  for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) room.push(box(0.1, 1.48, 1.48, (i * 3 + k) % 4 ? 0xe8e0d2 : 0xd3c6b0, B + 0.16, FLOOR + 0.8 + k * 1.5, -4.5 + i * 1.5));   // the stone wall behind the desk
  wood.push(box(1, 1.05, 6, 0x6d4a2c, 13.9, FLOOR + 0.55, 0)); white.push(box(1.2, 0.08, 6.2, 0xf3f1ec, 13.9, FLOOR + 1.12, 0));
  for (const z of [-13.4, -10, 10, 13.4]) { art.push(box(0.95, 0.42, 2.1, 0x3f7f86, 14.6, FLOOR + 0.34, z), box(0.24, 0.8, 2.1, 0x35707a, 14.05, FLOOR + 0.55, z)); wood.push(box(0.7, 0.36, 1.1, 0x7a5430, 16, FLOOR + 0.2, z)); }
  for (let i = 0; i < 13; i++) { const z = -15.6 + i * 2.6, y = 5.6 + (i % 3) * 0.55; metal.push(cyl(0.012, 0.012, H - y, 0x8c6a34, 15.4, (H + y) / 2, z, 5)); lamp.push(cyl(0.22, 0.22, 0.34, 0xffe2b0, 15.4, y, z, 16)); }
  clear.push(box(0.04, H - FLOOR, W * 2, 0xcfe4e4, X, (H + FLOOR) / 2, 0));
  for (let z = -W; z <= W + 0.01; z += W / 9) metal.push(box(0.24, H - FLOOR, 0.09, STEEL, X + 0.06, (H + FLOOR) / 2, z));
  for (const y of [FLOOR + 0.06, 3.7, H - 0.1]) metal.push(box(0.2, 0.12, W * 2, STEEL, X + 0.05, y, 0));
  for (const z of [-2.07, 2.07]) {                                                  // two glass doors in dark portals, with long brass pulls
    metal.push(box(1.1, 0.3, 3.5, STEEL, X + 0.3, 3.7, z)); for (const s of [-1, 1]) metal.push(box(1.1, 3.1, 0.14, STEEL, X + 0.3, FLOOR + 1.55, z + s * 1.7), cyl(0.028, 0.028, 1.5, 0xc9a25a, X + 0.5, FLOOR + 1.3, z + s * 0.14, 8), box(0.08, 3, 0.07, 0x3a4146, X + 0.3, FLOOR + 1.5, z + s * 0.05));
  }
  stone.push(box(1.5, FLOOR - PAVE + 0.1, 40, 0xc6bca9, 19.4, (FLOOR + PAVE) / 2 - 0.05, 0));

  // ---- the canopy in steps: long wings, and a higher, deeper middle over the doors ----
  const roof = (x0, x1, z0, z1, y, t) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    steel.push(box(x1 - x0, 0.16, z1 - z0, 0x3b444a, cx, y + t, cz), box(x1 - x0 - 0.7, t - 0.1, z1 - z0 - 0.7, 0x272e33, cx - 0.2, y + t / 2 + 0.03, cz));
    steel.push(box(0.22, t + 0.14, z1 - z0, 0x465159, x1, y + t / 2, cz), box(0.3, 0.07, z1 - z0 + 0.1, 0x8a969d, x1 + 0.02, y + t + 0.1, cz), box(0.3, 0.05, z1 - z0 + 0.1, 0x8a969d, x1 + 0.02, y - 0.04, cz));
    for (const z of [z0, z1]) steel.push(box(x1 - x0, t + 0.14, 0.22, 0x465159, cx, y + t / 2, z), box(x1 - x0, 0.07, 0.3, 0x8a969d, cx, y + t + 0.1, z));
    for (let z = z0 + 0.3; z < z1 - 0.2; z += 0.36) soffit.push(box(x1 - x0 - 0.4, 0.1, 0.13, Math.round(z * 3) % 2 ? 0x9b6b3d : 0x8a5d33, cx, y - 0.02, z));
    for (let z = z0 + 1.6; z < z1 - 1; z += 3) for (let x = x0 + 1.6; x < x1 - 0.8; x += 2.8) lamp.push(cyl(0.12, 0.12, 0.05, 0xfff0d6, x, y - 0.08, z, 12));
    lamp.push(box(0.05, 0.05, z1 - z0 - 0.3, 0xffe3b5, x1 - 0.16, y - 0.05, cz));
  };
  roof(18.6, 26.2, -20, -9.3, 7.9, 0.55); roof(18.6, 26.2, 9.3, 20, 7.9, 0.55); roof(18.6, 32.6, -9.3, 9.3, 8.6, 0.75);
  for (const z of [-17.6, -8.2, 8.2, 17.6]) {                                       // round columns: beige granite drums, a dark shadow gap at head and foot
    const top = Math.abs(z) < 9 ? 8.6 : 7.9, x = Math.abs(z) < 9 ? 26.6 : 23.6;
    for (let k = 0; k < 6; k++) { const h = (top - PAVE - 0.5) / 6; col.push(cyl(0.82, 0.82, h - 0.025, k % 2 ? 0xe3cda6 : 0xd9c298, x, PAVE + 0.25 + (k + 0.5) * h, z, 36)); }
    metal.push(cyl(0.76, 0.76, top - PAVE, 0x4b4e50, x, (top + PAVE) / 2, z, 28), cyl(0.96, 0.98, 0.16, 0x3c4043, x, PAVE + 0.08, z, 32));
    for (const s of [-1, 1]) lamp.push(cyl(0.09, 0.09, 0.03, 0xfff0d2, x, PAVE + 0.04, z + s * 1.25, 12)); pools.push({ x, y: PAVE + 0.05, z, r: 4.6, halo: 0.4, hy: 2.4 });
  }
  pools.push({ x: 23, y: PAVE + 0.05, z: 0, r: 8, halo: 0.3, hy: 4 });

  // ---- the front gardens between the lane and the footway, with the sign wall ----
  const SX = 35.5, SZ = -12, inSign = (x, z) => Math.abs(z - SZ) < 5.4 && x < 36.3, inRing = (x, z) => Math.hypot(x - 35.9, z - 14.7) < 2;
  for (const p of [BED_A, BED_B]) { g.add(turf(p, PAVE + 0.2)); coping(p, PAVE + 0.2, stone); }
  g.add(beds(BED_A, PAVE + 0.2, { seed: 51, free: (x, z) => !inSign(x, z), colours: [WHITE, GOLD], rim: 0.55, belt: 0.9, drift: 0.3 }), beds(BED_B, PAVE + 0.2, { seed: 52, free: (x, z) => !inRing(x, z), colours: [CORAL, WHITE], rim: 0.55, belt: 0.9, drift: 0.3 }));
  const hedge = []; for (let z = 0.2; z > -5.9; z -= 0.52) hedge.push({ x: 35.6, y: PAVE + 0.2, z, ry: z * 5, s: 0.82 + (Math.round(z * 7) % 3) * 0.04 }); for (let z = -16.9; z < -6.9; z += 0.52) hedge.push({ x: 36.35, y: PAVE + 0.16, z, ry: z * 3, s: 0.58 });
  for (let x = 19.6; x < 33.4; x += 0.6) hedge.push({ x, y: PAVE + 0.1, z: 19.1, ry: x * 4, s: 0.9 });
  coping([[19, 18.5], [33.8, 18.5], [33.8, 19.7], [19, 19.7]], PAVE + 0.12, stone); slab.push(box(14.6, 0.1, 1, 0x4a3b2c, 26.4, PAVE + 0.07, 19.1));
  g.add(farCopy(instances(shrub(77, [0x2f6f2a, 0x3f8a32, 0x4f9a3c]), leafMaterial, hedge, false)));
  corten.push(box(0.34, 2.3, 9.8, 0x4a2115, SX - 0.1, PAVE + 1.5, SZ)); for (let k = 0; k < 62; k++) if (Math.abs(k - 30.5) > 11.5) corten.push(box(0.13, 2.2, 0.085, [0xb2502c, 0xa74827, 0xbf5a33][k % 3], SX + 0.13, PAVE + 1.5, SZ - 4.8 + k * 0.1574));
  corten.push(box(0.12, 2.2, 3.55, 0xa64a29, SX + 0.12, PAVE + 1.5, SZ)); steel.push(box(0.52, 0.1, 10, STEEL, SX, PAVE + 2.7, SZ), box(0.52, 0.14, 10, STEEL, SX, PAVE + 0.36, SZ)); for (const s of [-1, 1]) steel.push(box(0.52, 2.4, 0.1, STEEL, SX, PAVE + 1.5, SZ + s * 4.95));
  const name = canvasTexture(1024, 160, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '600 128px "Avenir Next", "Futura", Arial, sans-serif'; c.textBaseline = 'middle'; const t = 'THE NEXUS', gap = 14, L = [...t].reduce((a, q) => a + c.measureText(q).width + gap, 0); let x = (w - L) / 2; for (const q of t) { c.fillText(q, x, h / 2 + 6); x += c.measureText(q).width + gap; } }, { repeat: false });
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), i === 2 ? glowAtNight(new THREE.MeshStandardMaterial({ map: name, emissiveMap: name, alphaTest: 0.45, roughness: 0.5 }), 0xffffff, 1) : new THREE.MeshStandardMaterial({ map: name, color: 0xa0a4a6, alphaTest: 0.45 })); m.rotation.y = Math.PI / 2; m.position.set(SX + 0.2 + i * 0.025, PAVE + 1.62, SZ); g.add(m); }
  for (let k = 0; k < 5; k++) lamp.push(box(0.12, 0.06, 0.4, 0xffe9c4, 36.6, PAVE + 0.3, SZ - 4 + k * 2)); pools.push({ x: 36.6, y: PAVE + 0.25, z: SZ, r: 4.5, halo: 0.4, hy: 1 });

  // the steel ring on a stepped round plinth in the south bed
  const RX = 35.9, RZ = 14.7;
  stone.push(cyl(1.7, 1.75, 0.3, 0x8d8a84, RX, PAVE + 0.3, RZ, 48), cyl(1.25, 1.3, 0.3, 0xb9b1a3, RX, PAVE + 0.58, RZ, 48));
  const ring = paint(new THREE.TorusGeometry(1.95, 0.15, 20, 96).rotateY(Math.PI / 2).translate(RX, PAVE + 2.95, RZ), 0xe4e9ec); g.add(mesh(ring, mirrored(std({ roughness: 0.14, metalness: 0.8 }), 1.3)));
  metal.push(cyl(0.2, 0.32, 0.34, 0xc9d0d4, RX, PAVE + 0.86, RZ, 20)); lamp.push(paint(new THREE.TorusGeometry(1.28, 0.03, 6, 48).rotateX(Math.PI / 2).translate(RX, PAVE + 0.42, RZ), 0xffe2b4)); pools.push({ x: RX, y: PAVE + 0.3, z: RZ, r: 5, halo: 0.45, hy: 2 });
  g.add(plant(youngTree(61), [{ x: 35.8, y: PAVE + 0.15, z: -18.4, ry: 1, s: 0.85 }, { x: 35.8, y: PAVE + 0.15, z: 1.4, ry: 3, s: 0.85 }, { x: 35.9, y: PAVE + 0.15, z: 10.9, ry: 5, s: 0.8 }, { x: 31.4, y: PAVE + 0.1, z: 19.1, ry: 2, s: 0.8 }]));

  // ---- the footway: tree grate, stone bollards at the lane mouth, benches, slim lamps ----
  metal.push(box(1.5, 0.03, 1.5, 0x3c4043, 37.8, PAVE + 0.02, -2.6));
  for (const z of [MOUTH[0] - 0.5, MOUTH[1] + 0.5]) for (let k = 0; k < 3; k++) { const x = 34.6 + k * 2.2; stone.push(cyl(0.17, 0.19, 0.62, 0xd6cdbd, x + (k ? 0.6 : 0), PAVE + 0.31, z, 20), cyl(0.1, 0.17, 0.06, 0xe6dfd1, x + (k ? 0.6 : 0), PAVE + 0.65, z, 20)); }
  for (let k = 0; k < 8; k++) { const z = -8 + k * 2.29; if (Math.abs(z) > 2.6) { metal.push(cyl(0.08, 0.08, 0.85, 0xb9c0c3, 27.9, PAVE + 0.42, z, 14)); lamp.push(cyl(0.082, 0.082, 0.05, 0xffe9c4, 27.9, PAVE + 0.72, z, 14)); } }
  for (const [x, z, ry] of [[38.2, -9, Math.PI], [38.2, -15, Math.PI], [38.5, 14, Math.PI]]) bench(x, PAVE, z, ry + Math.PI, wood, benchMetal);
  for (const z of [-17.4, -5.8, 12]) {
    metal.push(cyl(0.055, 0.085, 5.2, 0x343b40, 40, PAVE + 2.6, z, 12), cyl(0.15, 0.17, 0.16, 0x343b40, 40, PAVE + 0.08, z, 16), box(1.5, 0.08, 0.12, 0x343b40, 39.35, PAVE + 5.2, z)); lamp.push(box(0.9, 0.04, 0.09, 0xfff1d0, 39.1, PAVE + 5.14, z)); pools.push({ x: 39, y: PAVE + 0.04, z, r: 6.5, halo: 0.4, hy: 5 });
  }

  const flat = (l) => merge(l.map((q) => (q.index ? q.toNonIndexed() : q)));
  g.add(mesh(flat(slab), MAT.concrete()), mesh(flat(stone), MAT.concrete()), mesh(flat(col), MAT.stone()), mesh(flat(steel), std({ roughness: 0.4, metalness: 0.55 })), mesh(flat(metal), std({ roughness: 0.35, metalness: 0.65 })), mesh(flat(benchMetal), std({ roughness: 0.4, metalness: 0.7 })), mesh(flat(wood), MAT.agedWood()), mesh(flat(corten), std({ roughness: 0.75, metalness: 0.2 })), mesh(flat(white), std({ roughness: 0.4 })), mesh(flat(art), std({ roughness: 0.8 })));
  g.add(mesh(flat(room), boostAtNight(std({ emissive: 0xffd2a0, roughness: 0.55 }), 0.05, 0.3)), mesh(flat(soffit), boostAtNight(std({ emissive: 0xb0713a, roughness: 0.75 }), 0.06, 0.3)));
  g.add(mesh(flat(warm), boostAtNight(std({ emissive: 0xffc98a, roughness: 0.8 }), 0.18, 0.5), false), mesh(flat(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffdfa8, 3), false));
  g.add(mesh(flat(clear), new THREE.MeshStandardMaterial({ color: 0xd6ecee, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.1, depthWrite: false }), false), lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
