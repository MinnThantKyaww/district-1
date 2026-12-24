// The two buildings beside Bitexco that used to be mixed up (corrected 2026-12-24):
//   City Treasury, 37 Nguyễn Huệ (map ring 541): low, two storeys, cream walls, arched windows, a gabled entrance with a fan window and a flat dark
//   canopy, red tile roofs round two courts. Photos on thanhnien.vn and hochiminhcity.eregulations.org; the courts from the Google satellite view.
//   Saigon Times Square, 22-36 Nguyễn Huệ (map ring 54): one teal glass tower on a dark base, a deep V cut in each street front, thin fins, a gold
//   shell over the door. Photos on maisonoffice.vn, cbrevietnam.com, saigonoffice.com.vn.
// The Treasury is 5 m shallower than its map outline (49 m), so there is a lane beside Bitexco's sloped glass entrance.
// Guesses: the sides and courts of the Treasury, the tower's depth and its Đồng Khởi side.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, merge, mesh, paint, canvasTexture } from './kit.js';
import { glassMaterial } from './marina.js';
import { shopPane } from './melinhsquare.js';
import { arch } from './melinhhotels.js';
import { front, solid, kit, clean, board, stand, roofDress } from './cornerHotels.js';
import { turf, bench } from './underBridge.js';
import { shadeTree, plant } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const TREASURY = [[-514.2, 819.1], [-467.4, 861.5], [-496.9, 894.1], [-543.7, 851.7]];
const TIMES = [[-514, 628], [-472, 666], [-493, 687], [-496, 684], [-500, 680], [-530, 710], [-562, 680]];
export const treasuryWalls = () => [TREASURY, TIMES];
export const inTreasury = (x, z) => [[-508, 858.5], [-517, 669]].some(([a, b]) => Math.hypot(x - a, z - b) < 5);
const edges = (q) => q.map((a, i) => front(a, q[(i + 1) % q.length]));

// a hipped tile roof, long side along local z
function hip(w, L, h, x, y, z, ry, color) {
  const a = w / 2, b = L / 2, r = Math.max(b - a, 0.1), P = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [0, h, -r], [0, h, r]], v = [];
  for (const f of [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [3, 5, 4], [3, 4, 0]]) for (const k of f) v.push(...P[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return paint(g.rotateY(ry).translate(x, y, z), color);
}

export function treasury() {
  const g = new THREE.Group(), K = kit(), WALL = 0xf0dfae, TRIM = 0xfbf6e6, SLATE = 0x7f949d, H = 11.6; g.name = 'treasury';
  const [n, e] = TREASURY, U = Math.hypot(e[0] - n[0], e[1] - n[1]), ux = (e[0] - n[0]) / U, uz = (e[1] - n[1]) / U, V = 44;   // u along Nguyễn Huệ, v away from it
  const at = (u, v) => [n[0] + ux * u - uz * v, n[1] + uz * u + ux * v], ru = Math.atan2(ux, uz), rv = Math.atan2(-uz, ux), W = 13, roofs = [];
  // five wings round two courts
  const wings = [[U / 2, W / 2, W, U, ru], [U / 2, V - W / 2, W, U, ru], [W / 2, V / 2, W, V, rv], [U - W / 2, V / 2, W, V, rv], [U / 2, V / 2, 11, V, rv]];
  wings.forEach(([u, v, w, L, ry], i) => {
    const [x, z] = at(u, v), dx = i < 2 ? L / 2 : w / 2, dv = i < 2 ? w / 2 : L / 2;
    K.stone.push(solid([[-dx, -dv], [dx, -dv], [dx, dv], [-dx, dv]].map(([a, b]) => at(u + a, v + b)), 0, H, WALL));
    roofs.push(hip(w + 1.3, L + 1.3, 4.6 + i * 0.01, x, H + 0.25, z, ry, [0xb8573a, 0xb05236, 0xbd5d3e, 0xb45539, 0xb65a3c][i]));
  });
  const faces = [...edges([[0, 0], [U, 0], [U, V], [0, V]].map(([u, v]) => at(u, v)))];
  // the walls that look into the two courts
  for (const u0 of [W, U / 2 + 5.5]) { const u1 = u0 === W ? U / 2 - 5.5 : U - W, q = [[u0, W], [u0, V - W], [u1, V - W], [u1, W]].map(([u, v]) => at(u, v)); faces.push(...edges(q)); g.add(turf([...q], 0.16, 0x5b8a3a)); bench(...(([x, z]) => [x, 0.16, z])(at((u0 + u1) / 2, W + 3)), ru, K.stone, K.iron, 2.2); }
  faces.forEach((F, i) => {
    const m = Math.round((F.L - 1.2) / 3.75), w = (F.L - 1.2) / m, C = i === 0 ? F.L / 2 : -99;
    K.stone.push(F.band(0, 0.9, 0.2, 0, F.L, 0xc9b98e), F.band(6.0, 0.34, 0.3, 0, F.L, TRIM), F.band(6.45, 0.14, 0.16, 0, F.L, TRIM), F.band(H - 1.0, 0.24, 0.24, 0, F.L, TRIM), F.band(H - 0.35, 0.5, 0.8, 0, F.L, TRIM));
    if (i < 4) K.glow.push(F.band(5.92, 0.06, 0.24, 0, F.L, 0xffe2ae), F.band(H - 1.08, 0.06, 0.24, 0, F.L, 0xffe2ae));
    for (let k = 0; k <= m; k++) { const s = 0.6 + k * w; if (Math.abs(s - C) < 8) continue; K.add(F, s, [box(0.62, H - 1, 0.3, WALL, 0, H / 2, 0.08), box(0.82, 0.4, 0.44, TRIM, 0, H - 1.3, 0.12), box(0.3, 1.1, 0.4, TRIM, 0, H - 0.9, 0.3)]); }
    for (let k = 0; k < m; k++) {
      const s = 0.6 + (k + 0.5) * w; if (Math.abs(s - C) < 8) continue;
      K.window(F, s, 3.15, 2.1, 3.7, 0, true);
      K.add(F, s, [arch(2.1, 3.7, 0.3, TRIM, 0, 1.3, 0.05, 0.28), box(0.4, 0.6, 0.42, TRIM, 0, 5.2, 0.12), box(2.5, 0.16, 0.36, TRIM, 0, 1.24, 0.14), box(0.07, 2.4, 0.1, SLATE, -0.5, 2.6, 0.1), box(0.07, 2.4, 0.1, SLATE, 0.5, 2.6, 0.1)]);
      K.window(F, s, 8.35, 1.5, 2.5);
      K.add(F, s, [box(0.62, 2.4, 0.12, SLATE, -1.12, 8.35, 0.08), box(0.62, 2.4, 0.12, SLATE, 1.12, 8.35, 0.08), box(2.0, 0.2, 0.32, TRIM, 0, 9.75, 0.12), box(1.9, 0.14, 0.32, TRIM, 0, 7.0, 0.12)]);
    }
  });
  // the entrance: a taller bay that steps forward, a curved gable, a fan window over a flat dark canopy, three dark timber doors, flags
  const F = faces[0], C = F.L / 2, D = 1.3, dark = [], add = (l, into) => K.add(F, C, l, into);
  add([box(15, 14.2, 2.4, WALL, 0, 7.1, D - 1.2), box(15.6, 0.45, 2.9, TRIM, 0, 14.3, D - 1.1), box(15.3, 0.3, 2.6, TRIM, 0, 11.6, D - 1.15)]);
  { const s = new THREE.Shape(); s.moveTo(-7.2, 0); s.quadraticCurveTo(-6.4, 1.9, -4.4, 2.0); s.lineTo(0, 4.7); s.lineTo(4.4, 2.0); s.quadraticCurveTo(6.4, 1.9, 7.2, 0); s.lineTo(-7.2, 0);
    add([paint(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }).translate(0, 14.5, D - 1), WALL)]);
    for (const k of [-1, 1]) add([box(5.4, 0.36, 1.7, TRIM, k * 2.25, 18.1, D - 0.4, 0, 0, -k * 0.55)]);
    add([cyl(0.9, 0.9, 0.16, TRIM, 0, 16.6, D + 0.25, 24, Math.PI / 2), box(0.12, 5, 0.12, 0xd9dcdc, 0, 21.4, D - 0.4)]); }
  for (const u of [-6.6, -4.9, 4.9, 6.6]) add([box(0.75, 13.2, 0.4, TRIM, u, 6.9, D + 0.1), box(1.0, 0.6, 0.6, TRIM, u, 13.4, D + 0.15), box(1.0, 0.8, 0.6, 0xc9b98e, u, 0.4, D + 0.15)]);
  K.room.push(clean(F.put(C, arch(7.6, 5.2, 0.06, 0x54626a, 0, 7.4, D + 0.03))));
  add([arch(7.6, 5.2, 0.4, TRIM, 0, 7.4, D + 0.04, 0.5), ...[-2.4, -1.2, 0, 1.2, 2.4].map((u) => box(0.1, 4.9 - Math.abs(u) * 0.5, 0.14, SLATE, u, 9.7 - Math.abs(u) * 0.2, D + 0.1)), box(7.4, 0.14, 0.16, SLATE, 0, 8.9, D + 0.1)]);
  for (const u of [-3, 0, 3]) { add([box(2.3, 4.3, 0.12, 0x3f2f22, u, 2.6, D + 0.06), box(0.08, 4.2, 0.16, 0xb58a4a, u, 2.6, D + 0.1), box(2.6, 0.18, 0.24, TRIM, u, 4.85, D + 0.12)]); for (const k of [-0.58, 0.58]) K.glow.push(clean(F.put(C, box(0.6, 1.2, 0.05, 0xffdfa0, u + k, 3.6, D + 0.14)))); }
  dark.push(...[box(13.4, 0.5, 5.6, 0x47555b, 0, 6.35, D + 2.8, 0, -0.03), box(13.7, 0.2, 5.9, 0x5e6e74, 0, 6.65, D + 2.85, 0, -0.03), ...[-5.6, 5.6].map((u) => box(0.1, 0.1, 6, 0x3a4448, u, 8.4, D + 2.6, 0, 0.62))].map((o) => clean(F.put(C, o))));
  K.glow.push(clean(F.put(C, box(12.4, 0.05, 4.6, 0xffeccb, 0, 6.0, D + 2.7))));
  for (let k = 0; k < 3; k++) add([box(12.6 - k, 0.16, 2.6 - k * 0.7, 0xb9ae98, 0, 0.1 + k * 0.15, D + 1.3 - k * 0.3)]);
  g.add(stand(F, C, board(['KHO BẠC NHÀ NƯỚC'], 9.5, 0.8, '#f7e6b0', '#8f2a22'), 5.5, D + 0.22));
  const flag = canvasTexture(192, 128, (c) => { c.fillStyle = '#d4251c'; c.fillRect(0, 0, 192, 128); c.fillStyle = '#ffd91a'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 15 : 38; c.lineTo(96 + Math.cos(a) * q, 64 + Math.sin(a) * q); } c.fill(); }, { repeat: false });
  { const p = new THREE.PlaneGeometry(2.7, 1.8, 8, 1), P = p.attributes.position; for (let k = 0; k < P.count; k++) P.setZ(k, Math.sin((P.getX(k) + 1.35) * 2.2) * 0.16); p.computeVertexNormals(); g.add(stand(F, C - 1.4, new THREE.Mesh(p, new THREE.MeshStandardMaterial({ map: flag, side: THREE.DoubleSide, roughness: 0.8 })), 22.9, D - 0.4)); }
  for (const u of [-9.4, 9.4]) K.add(F, C + u, [box(1.1, 0.9, 1.1, 0x6f7a74, 0, 0.45, 1.7), cyl(0.05, 0.62, 2.6, 0x3d6b32, 0, 2.1, 1.7, 9)]);
  // chimneys of the old roofs, ridge caps
  for (const [u, v] of [[14, 6.5], [U - 14, 6.5], [U / 2, V - 6.5]]) { const [x, z] = at(u, v); K.stone.push(clean(box(1.3, 2.4, 1.3, WALL, x, H + 5, z, ru)), clean(box(1.7, 0.25, 1.7, TRIM, x, H + 6.3, z, ru))); }
  g.add(mesh(mergeGeometries(roofs), std({ roughness: 0.9 })), mesh(merge(dark), std({ roughness: 0.4, metalness: 0.4 })), ...K.meshes(0xffffff, 0.2));
  g.add(plant(shadeTree(824, [0x427433, 0x82aa42]), [[(W + U / 2 - 5.5) / 2, V / 2], [(U / 2 + 5.5 + U - W) / 2, V / 2]].map(([u, v], k) => { const [x, z] = at(u, v); return { x, y: 0.16, z, ry: k * 2, s: 0.95 }; })));
  return g;
}

export function timesSquare() {
  const g = new THREE.Group(), K = kit(), P = 31, H = 158, TEAL = 0x5f9a98, DARK = 0x353d42, glass = [], fin = []; g.name = 'timesSquare';
  const a = [0.741, 0.671], b = [-0.671, 0.741], C = [-519.5, 667], at = ([u, v]) => [C[0] + a[0] * u + b[0] * v, C[1] + a[1] * u + b[1] * v];
  // the dark base with long glass strips, shops at the pavement on both streets
  K.stone.push(solid(TIMES, 0, P, DARK));
  for (const F of edges(TIMES)) {
    if (F.L < 6) continue;
    const street = Math.abs(F.at(1).nx * b[0] + F.at(1).nz * b[1]) > 0.8, m = Math.max(1, Math.round(F.L / 4.6)), w = F.L / m;
    for (let f = 0; f < 6; f++) { const y = 7.4 + f * 3.95; glass.push(F.band(y, 2.5, 0.12, 0.8, F.L - 0.8, TEAL)); fin.push(F.band(y - 0.45, 0.35, 0.3, 0, F.L, 0x596369)); }
    K.glow.push(F.band(6.2, 0.08, 0.34, 0, F.L, 0xffe2ae));
    for (let k = 0; k < m; k++) { const s = (k + 0.5) * w; if (street) K.shop.push(F.put(s, shopPane(w - 0.7, 4.4, 0, 2.7, 0.12, k * 5 + 2))); K.add(F, s, [box(0.12, 23.6, 0.3, 0x6d777c, w / 2, 18.6, 0.12), box(0.6, 5.6, 0.5, 0x4a5358, w / 2, 2.8, 0.12), box(w, 0.5, 0.3, 0x4a5358, 0, 0.25, 0.12)]); }
  }
  // the tower: two halves with a V between them on each street
  const half = (s) => [[0, -11], [s * 8, -21], [s * 18.5, -19], [s * 18.5, 19], [s * 8, 21], [0, 11]];
  for (const [s, top] of [[1, H], [-1, H - 5]]) {
    let q = half(s).map(at); const A = q.reduce((t, p, i) => { const n = q[(i + 1) % 6]; return t + p[0] * n[1] - n[0] * p[1]; }, 0); if (A < 0) q = q.reverse();
    glass.push(solid(q, P, top, TEAL)); K.stone.push(solid(q.map(([x, z]) => [C[0] + (x - C[0]) * 0.72, C[1] + (z - C[1]) * 0.72]), top, top + 3.4, 0x59666a));
    for (const F of edges(q)) {
      const mid = F.at(F.L / 2), v = (mid.x - C[0]) * a[0] + (mid.z - C[1]) * a[1]; if (Math.abs(v) < 0.5) continue;   // the wall between the halves
      const n = Math.max(2, Math.round(F.L / 2.3));
      for (let k = 0; k <= n; k++) fin.push(clean(F.put(k * F.L / n, box(0.16, top - P + 3, 0.42, k % 4 ? 0x86aeac : 0xd3dedd, 0, (top + P + 3) / 2, 0.14))));
      for (let y = P + 4; y < top; y += 4) fin.push(F.band(y, 0.16, 0.08, 0, F.L, 0x7fa3a2));
      for (let y = P + 32; y < top; y += 32) fin.push(F.band(y, 0.7, 0.2, 0, F.L, 0x4f6a6c));
      K.glow.push(F.band(top + 0.1, 0.3, 0.2, 0, F.L, 0xffe0a0));
      for (let k = 0; k <= n; k += 4) K.glow.push(clean(F.put(k * F.L / n, box(0.2, top - P, 0.1, 0xffd488, 0, (top + P) / 2, 0.42))));   // gold lines up the corners and piers at night
    }
  }
  K.stone.push(solid(TIMES.map(([x, z]) => [C[0] + (x - C[0]) * 0.97, C[1] + (z - C[1]) * 0.97]), P, P + 0.3, 0xb9b2a4));
  g.add(roofDress(TIMES, P + 0.3, (x, z) => { const u = (x - C[0]) * a[0] + (z - C[1]) * a[1], v = (x - C[0]) * b[0] + (z - C[1]) * b[1]; return Math.abs(u) > 20 || Math.abs(v) > 22.5; }, 61));
  // the gold shell over the door on Nguyễn Huệ
  const F = front([-530, 710], [-562, 680]), M = F.L / 2, gold = [];
  for (let k = 0; k < 11; k++) for (let j = 0; j < 5; j++) { const p = (k + 0.5) / 11 * Math.PI, t = (j + 0.5) / 5 * Math.PI / 2, R = 4.3; gold.push(clean(F.put(M, box(0.98 * (0.35 + 0.65 * Math.cos(t)), 1.45, 0.1, (k + j) % 2 ? 0xd9ab4c : 0xe8c46e, 0, 0, 0).rotateX(-Math.PI / 2 + 0).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(Math.cos(p) * Math.cos(t), Math.sin(p) * Math.cos(t), Math.sin(t)), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))).translate(Math.cos(p) * Math.cos(t) * R, 5.2 + Math.sin(p) * Math.cos(t) * R, 0.2 + Math.sin(t) * R * 0.8)))); }
  K.glow.push(clean(F.put(M, box(7.6, 0.1, 3.0, 0xffe0a0, 0, 5.1, 1.8)))); K.stone.push(clean(F.put(M, box(8.8, 0.35, 3.6, 0x22282b, 0, 5.3, 1.9))));
  g.add(new THREE.Mesh(mergeGeometries(glass.map((p) => p.index ? p.toNonIndexed() : p)), glassMaterial(true, true, { tall: 4, line: [0.6, 1, 0.9], k: 0.12, rooms: 0.55, lit: 0.36, cool: 0.7, from: 31 })), mesh(merge(fin), std({ roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide })), mesh(merge(gold), std({ roughness: 0.28, metalness: 0.75, side: THREE.DoubleSide })), ...K.meshes(0xffffff, 0.03));
  return g;
}
