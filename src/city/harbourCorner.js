// The river road from Nguyễn Huệ to Hàm Nghi, on the mapped plots (OSM rings named below); these were plain blue glass blocks.
//   Customs House, 2 Hàm Nghi (ring 241): photos on tienphong.vn and hanoidep.vn: three floors in yellow and cream, a row of arches with iron
//   gates, tall shuttered windows, a loggia with balustrades on top, an orange tiled hip roof.
//   The office tower behind it (ring 676): the same photos: cream corner piers, grey fins, blue glass.
//   IFC One Saigon, 34 Tôn Đức Thắng (rings 215 and 1040): photos on meoffice.vn, saigonoffice.com.vn, odinland.com and thuviennhadat: a round tower,
//   flat towards Hàm Nghi, wrapped in a net of triangular metal scales over glass, with two dark plant floors; about 195 m tall.
//   The low blocks between Nguyễn Huệ, Hải Triều and the Majestic park (rings 206, 155, 240, 1009, 540, 1008, 181, 182): mapped plots; the towers and
//   houses at the river end of Nguyễn Huệ are built from photos (hueTowers.js, haiTrieu.js), the others are my own design.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, rod, v3, merge, mesh, paint, rng, inside, instances, farCopy } from './kit.js';
import { parasol } from './parasol.js';
import { fairyLights, treeSpots } from './walkLights.js';
import { glowAtNight, floodlit, lightWindows } from './paint.js';
import { glassMaterial } from './marina.js';
import { towerLight } from './towerlight.js';
import { lightPools } from './glow.js';
import { shopPane, shopMaterial } from './melinhsquare.js';
import { arch } from './melinhhotels.js';
import { surfaced } from './textures.js';
import { shadeTree, plant, shrub, flowerClump, leafMaterial } from './plants.js';
import { hamNghi, NHU_LAN } from './hamNghi.js';
import { SLAB, EMPIRE, hamNghiSlab, hamNghiEmpire } from './hamNghiTowers.js';
import { haiTrieu, HAI_TRIEU } from './haiTrieu.js';
import { hueTowers, HUE_PLOTS } from './hueTowers.js';
import { turf, coping, beds, bench, CORAL, WHITE, GOLD, MAGENTA } from './underBridge.js';
import { front, solid, kit, clean, board, stand, roofDress, roofMeshes, tuft } from './cornerHotels.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: THREE.DoubleSide, ...o });
const edges = (ring) => ring.map((a, i) => front(a, ring[(i + 1) % ring.length]));   // every ring here runs so that a front looks outwards

const CUSTOMS = [[-377, 944], [-379, 995], [-415, 994], [-414, 978], [-396, 978], [-395, 943]];
const OFFICE = [[-414.5, 946], [-415.5, 977], [-433.5, 977], [-432, 945.5]];
const IFC = (() => { const c = new THREE.CatmullRomCurve3([[-467, 1069], [-438, 1070], [-409, 1071], [-402.8, 1079], [-404, 1096], [-413, 1110], [-429, 1116.5], [-445, 1116], [-460, 1108], [-470, 1093], [-472, 1077]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); return c.getSpacedPoints(72).slice(0, 72).map((p) => [p.x, p.z]); })();
const MID = [
  { q: [[-446, 910], [-433, 922], [-440, 930], [-453, 930], [-452, 912]], n: 5, c: 0xf4f0e6, a: 0xb5803a },
];
MID.push({ q: [[-442, 952.5], [-442.5, 993], [-465, 992], [-464, 951.5]], n: 4, c: 0xe9ebe6, a: 0x2f6b62 }, { q: [[-441, 937], [-441, 948], [-500, 946], [-500, 935]], n: 6, c: 0xe3e6dc, a: 0x35607a });
for (const m of MID) if (m.q.reduce((s, p, i) => { const b = m.q[(i + 1) % m.q.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) < 0) m.q.reverse();
MID.push({ q: [...NHU_LAN], n: 5, c: 0xf5ead2, a: 0xc0392b });
[[5.6, 4, 0xf3ead4, 0x35607a], [4.8, 3, 0xe9c9a6, 0x3f7358], [6.2, 5, 0xd5e0da, 0x9c4a38], [5, 4, 0xf4f0e6, 0xb5803a], [5.4, 3, 0xeed79a, 0x54586a], [6, 5, 0xd9c3b0, 0x2f6b62], [5.2, 4, 0xcfd9df, 0x9c3b30]].reduce((x, [w, n, c, a]) => { const z = (u) => 982.4 + (u + 620) * 0.075; MID.push({ q: [[x - w, z(x - w) - 15], [x, z(x) - 15], [x, z(x)], [x - w, z(x - w)]], n, c, a, row: true }); return x - w - 0.03; }, -620.1);   // a row of shophouses west of Như Lan; the map has no outlines here, the satellite view shows small roofs
export const harbourWalls = () => [CUSTOMS, OFFICE, SLAB, EMPIRE, IFC, ...HAI_TRIEU, ...HUE_PLOTS, ...MID.map((m) => m.q)];
export const inHarbourCorner = (x, z) => [[-396, 969], [-424, 967], [-437, 1093], [-434, 1091], [-436, 1084], [-411, 928], [-431, 907], [-449, 889], [-443, 920], [-459, 921], [-479, 911], [-423, 793.5], [-437.5, 783], [-452, 963], [-453, 972], [-479, 976], [-485, 972], [-496, 983], [-470, 942]].some(([a, b]) => Math.hypot(x - a, z - b) < 3.5);

// a hipped roof over a rectangle: long side L along local z
function hip(w, L, h, x, y, z, ry, color) {
  const a = w / 2, b = L / 2, r = Math.max(b - a, 0.1), P = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [0, h, -r], [0, h, r]], v = [];
  for (const f of [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [3, 5, 4], [3, 4, 0]]) for (const k of f) v.push(...P[k]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return paint(g.rotateY(ry).translate(x, y, z), color);
}

function customs() {
  const g = new THREE.Group(), K = kit(), WALL = 0xeccb8c, TRIM = 0xfaf3df, IRON = 0x3a423f, SHUT = 0x9aa3a5, r = rng(2), H = 15.4;
  K.stone.push(solid(CUSTOMS, 0, H, WALL));
  for (const F of edges(CUSTOMS)) {
    const n = Math.round((F.L - 1.6) / 3.7), w = (F.L - 1.6) / n;
    K.stone.push(F.band(0, 0.8, 0.2, 0, F.L, 0xb7a684), F.band(5.3, 0.3, 0.3, 0, F.L, TRIM), F.band(5.85, 0.16, 0.16, 0, F.L, TRIM), F.band(10.35, 0.26, 0.26, 0, F.L, TRIM), F.band(H - 0.75, 0.4, 0.4, 0, F.L, TRIM), F.band(H - 0.3, 0.34, 0.95, 0, F.L, TRIM));
    K.glow.push(F.band(5.2, 0.07, 0.22, 0, F.L, 0xffe2ae), F.band(H - 0.85, 0.07, 0.3, 0, F.L, 0xffe2ae));
    for (let i = 0; i <= n; i++) { const s = 0.8 + i * w; K.add(F, s, [box(0.75, H - 0.7, 0.34, WALL, 0, H / 2, 0.1), box(0.95, 0.55, 0.5, TRIM, 0, 10.0, 0.14), box(0.95, 0.4, 0.5, TRIM, 0, H - 1.1, 0.14), ...[1.3, 2.1, 2.9, 3.7, 4.5].map((y) => box(0.78, 0.07, 0.36, 0xd9b26f, 0, y, 0.1))]); }
    for (let i = 0; i < n; i++) {
      const s = 0.8 + (i + 0.5) * w;
      K.room.push(clean(F.put(s, arch(1.9, 3.9, 0.05, 0x4a4438, 0, 0.3, 0.02))));
      K.add(F, s, [arch(2.0, 3.95, 0.34, TRIM, 0, 0.3, 0.05, 0.3)]);
      K.add(F, s, [-0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78].map((u) => box(0.05, 3.5, 0.05, IRON, u, 2.0, 0.12)).concat([box(1.9, 0.07, 0.07, IRON, 0, 2.7, 0.12), box(1.9, 0.07, 0.07, IRON, 0, 0.6, 0.12)]), K.iron);
      (r() < 0.4 ? K.room : K.pane).push(clean(F.put(s, box(1.6, 3.0, 0.06, 0x5c564a, 0, 8.0, 0.04)))); const up = 0.9 + r() * 1.4;
      K.add(F, s, [box(1.6, up, 0.1, SHUT, 0, 9.5 - up / 2, 0.1), box(1.9, 0.16, 0.36, TRIM, 0, 6.42, 0.14), box(0.16, 3.1, 0.2, TRIM, -0.88, 8.0, 0.08), box(0.16, 3.1, 0.2, TRIM, 0.88, 8.0, 0.08), box(1.95, 0.2, 0.24, TRIM, 0, 9.6, 0.1)]);
      (r() < 0.4 ? K.room : K.pane).push(clean(F.put(s, arch(1.7, 3.1, 0.05, 0x5c564a, 0, 10.9, 0.03))));
      K.add(F, s, [arch(1.8, 3.15, 0.22, TRIM, 0, 10.9, 0.05, 0.22), box(1.8, 0.14, 0.24, TRIM, 0, 11.95, 0.2), box(1.8, 0.12, 0.24, TRIM, 0, 10.95, 0.2), ...[-0.6, -0.3, 0, 0.3, 0.6].map((u) => box(0.12, 0.85, 0.12, TRIM, u, 11.45, 0.22)), box(1.6, 0.8, 0.08, SHUT, 0, 13.1, 0.08)]);
    }
  }
  // the entrance on the river road: two leaves of iron, a cream hood; a flag over it
  const roofs = [...tiledRoof(20, 53.2, 5.4, -386.9, H, 969, 0.03), ...tiledRoof(18, 38, 5.4, -396.6, H, 986.2, Math.PI / 2 + 0.02)];
  g.add(mesh(mergeGeometries(roofs.map((q) => { q = clean(q); return q.index ? q.toNonIndexed() : q; })), std({ roughness: 0.9 })));
  g.add(...K.meshes(0xffffff, 0.16)); return g;
}

// rows of clay tiles over a hipped roof: shallow courses up each slope, fat ridge tiles, a cream gutter
export function tiledRoof(w, L, h, x, y, z, ry) {
  const parts = [hip(w, L, h, x, y, z, ry, 0xb9582f)], a = w / 2, b = L / 2, r = Math.max(b - a, 0.1), tones = [0xc06238, 0xba5c34, 0xc5693d, 0xb85a33], q = rng(L * 7 + w);
  const put = (g) => clean(g.rotateY(ry).translate(x, y, z)), N = Math.round(Math.hypot(a, h) / 0.52);
  for (let i = 0; i < N; i++) {
    const k = i / N, lift = k * h + 0.1, half = a * (1 - k), long = b - (b - r) * k, tilt = Math.atan2(h, a), tiltE = Math.atan2(h, b - r);
    for (const s of [-1, 1]) {
      for (let c = 0; c < 6; c++) parts.push(put(box(0.5, 0.13, long / 3 - 0.02, tones[Math.floor(q() * 4)], s * (half - 0.16), lift, -long + (c + 0.5) * long / 3, 0, 0, -s * tilt * 0.78)));
      if (half > 0.5) for (let c = 0; c < 2; c++) parts.push(put(box(half - 0.02, 0.13, 0.5, tones[Math.floor(q() * 4)], (c - 0.5) * half, lift, s * (long - 0.16), 0, s * tiltE * 0.78, 0)));
    }
  }
  const up = new THREE.Vector3(0, 1, 0), ridge = (A, B) => { const d = B.clone().sub(A), g = new THREE.CylinderGeometry(0.24, 0.24, d.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2 + 0.12, (A.z + B.z) / 2); parts.push(put(paint(g, 0xd98a5c))); };
  const V = (X, Y, Z) => new THREE.Vector3(X, Y, Z);
  ridge(V(0, h, -r), V(0, h, r)); for (const s of [-1, 1]) for (const e of [-1, 1]) ridge(V(s * a, 0, e * b), V(0, h, e * r));
  return parts;
}

// A bank or office tower as in the photos: cream piers up the corners that stand above the roof, strips of blue glass beside them, and in the
// middle of each long face a grey frame, like an upturned U, round a deep band of darker glass. Little white ledges tick up the frame.
function office(RING, H, { pier, frame, glass, deep, emblem, crown }) {
  const g = new THREE.Group(), K = kit(), panes = [], cx = RING.reduce((s, p) => s + p[0], 0) / RING.length, cz = RING.reduce((s, p) => s + p[1], 0) / RING.length, FL = 3.6, Y = 11;
  const inner = (k) => RING.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
  K.stone.push(solid(RING, 0, Y, pier), solid(inner(0.93), Y, H, frame), solid(inner(0.9), H, H + 0.4, 0xcfcabd), solid(inner(0.5), H, H + 5, frame), solid(inner(0.54), H + 5, H + 5.4, pier));
  for (const F of edges(RING)) {
    const L = F.L, long = L > 25, c = L / 2, P = long ? 3 : 2.2, mid = long ? L * 0.24 : 0, fr = long ? 2.7 : 0, bay = Math.max(2, Math.round((L - 2 * P) / 1.45));
    K.stone.push(F.band(10.6, 0.6, 0.4, 0, L, 0xf3e7cd), F.band(4.6, 0.3, 0.25, 0, L, 0xf3e7cd));
    for (const s of [P / 2, L - P / 2]) { K.add(F, s, [box(P, H - Y + (long ? 4.5 : 3), 1.6, pier, 0, (H + Y) / 2 + (long ? 2.25 : 1.5), -0.6), box(P + 0.3, 0.35, 1.9, 0xfaf1dc, 0, H + (long ? 4.6 : 3.1), -0.6)]); for (let y = Y + FL; y < H + 2; y += FL) K.add(F, s, [box(P + 0.02, 0.06, 1.64, 0xb9a988, 0, y, -0.6)]); }
    panes.push(clean(F.put(c, box(L - 2 * P, H - Y - 2, 0.3, glass, 0, (H + Y) / 2 - 1, -0.55))));
    // mullions and floor lines over the glass
    for (let i = 0; i <= bay; i++) { const u = -(L - 2 * P) / 2 + (i * (L - 2 * P)) / bay; if (!long || Math.abs(u) < mid - 0.2 || Math.abs(u) > mid + fr) K.add(F, c + u, [box(0.09, H - Y - 2, 0.16, 0xc8d4dc, 0, (H + Y) / 2 - 1, long && Math.abs(u) < mid ? 0.05 : -0.36)], K.iron); }
    for (let y = Y + FL; y < H - 2; y += FL) K.add(F, c, [box(L - 2 * P, 0.42, 0.14, deep, 0, y, -0.38), box(L - 2 * P, 0.07, 0.2, 0xc8d4dc, 0, y + 0.24, -0.36)], K.iron);
    K.add(F, c, [box(L - 2 * P, 2.2, 0.8, frame, 0, H - 0.9, -0.4), box(L - 2 * P + 0.4, 0.3, 1.1, 0xfaf1dc, 0, H + 0.3, -0.4)]);
    if (long) {
      for (const s of [-1, 1]) K.add(F, c + s * (mid + fr / 2), [box(fr, H - Y - 1, 1.5, frame, 0, (H + Y) / 2 - 0.5, -0.1)]);
      K.add(F, c, [box(2 * (mid + fr), 6.4, 1.5, frame, 0, H - 4.2, -0.1), box(2 * (mid + fr) + 0.3, 0.3, 1.8, 0xeef0ee, 0, H - 0.9, -0.1)]);
      panes.push(clean(F.put(c, box(2 * mid, H - Y - 8, 0.3, deep, 0, (H + Y) / 2 - 4, -0.14))));
      for (let y = Y + FL * 0.7; y < H - 8; y += FL) for (const s of [-1, 1]) { K.add(F, c + s * (mid + 0.45), [box(0.9, 0.16, 0.5, 0xf5f4ee, 0, y, 0.8)]); K.add(F, c + s * (mid + fr - 0.45), [box(0.9, 0.16, 0.5, 0xf5f4ee, 0, y, 0.8)]); }
      K.glow.push(clean(F.put(c - mid - fr - 0.12, box(0.55, H - Y - 4, 0.3, 0xffe2b0, 0, (H + Y) / 2, 0.82))), clean(F.put(c + mid + fr + 0.12, box(0.55, H - Y - 4, 0.3, 0xffe2b0, 0, (H + Y) / 2, 0.82))), clean(F.put(c, box(2 * mid, 0.55, 0.3, 0xffe2b0, 0, H - 7.5, 0.82))));
      if (emblem) K.add(F, c, [new THREE.CylinderGeometry(1.5, 1.5, 0.2, 28).rotateX(Math.PI / 2).translate(0, H - 4, 0.72), new THREE.TorusGeometry(1.5, 0.16, 8, 32).translate(0, H - 4, 0.82)].map((q, i) => paint(q, i ? 0xe2b04a : 0x2f66a8)));
    }
    const m = Math.floor(L / 3.4); for (let i = 0; i < m; i++) { const s = ((i + 0.5) * L) / m; K.shop.push(F.put(s, shopPane(2.6, 3.2, 0, 2.2, 0.08, i * 5 + 1))); K.window(F, s, 7.6, 2.2, 3.2); if (i) K.add(F, (i * L) / m, [box(0.5, 10.3, 0.3, 0xf3e7cd, 0, 5.2, 0.12)]); }
  }
  // the roof: a raked screen of white louvres, cooling plant, a rail and a mast
  const F = edges(RING).find((f) => f.L > 25), T = (list, into) => K.add(F, F.L / 2, list, into);
  if (crown) for (let i = 0; i < 9; i++) T([box(7.5, 0.16, 0.7, 0xf2f3ee, 1.5, H + 5.6 + i * 0.5, -8 + i * 0.42, 0, 0.5)]); 
  T([-6, -2, 2].map((u) => box(2.6, 1.8, 2.6, 0xc9cdcb, u, H + 1.4, -13.5)).concat([new THREE.CylinderGeometry(0.08, 0.14, 9, 8).translate(5, H + 9.6, -9)].map((q) => paint(q, 0xd9dddc))));
  g.add(mesh(mergeGeometries(panes.map((q) => (q.index ? q.toNonIndexed() : q))), glassMaterial(true, true)), ...K.meshes(0xffffff, 0.15, 60, 0.62)); return g;
}

function ifc() {
  const g = new THREE.Group(), n = IFC.length, cx = -437, cz = 1092, H = 192, P = 24, dark = [], stone = [], scale = [], glow = [], slab = [];
  // the tower above the podium is rounder than the plot, as in the photos
  const mx = IFC.reduce((s, p) => s + p[0], 0) / n, mz = IFC.reduce((s, p) => s + p[1], 0) / n, R0 = IFC.reduce((s, p) => s + Math.hypot(p[0] - mx, p[1] - mz), 0) / n;
  const ROUND = IFC.map(([x, z]) => { const d = Math.hypot(x - mx, z - mz), k = (d * 0.35 + R0 * 0.63) / d; return [mx + (x - mx) * k, mz + (z - mz) * k]; });
  let plan = ROUND;
  const at = (k, m) => { const a = plan[(k - 1 + n) % n], b = plan[(k + 1) % n], p = plan[k % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [p[0] + dz / L * m, p[1] - dx / L * m]; };
  const ring = (m) => IFC.map((_, k) => at(k, m));
  const glass = [solid(ring(-1.9), P, H, 0x8fb2c4)], base = []; plan = IFC; base.push(solid(ring(-0.8), 7.2, P, 0x8fa9b5)); dark.push(solid(ring(-0.9), 0, 7.2, 0x3a3f42)); plan = ROUND;
  // two plant floors and the crown stand back and stay dark
  for (const y of [70, 131]) dark.push(solid(ring(-1.7), y, y + 4.4, 0x2c343a));
  // the net: one scale per bay and floor pair, its tip pulled out from the glass; the sides catch the light differently as the wall turns
  const rows = Math.floor((H + 7 - P) / 4.15), v = (k, y, m) => { const q = k % 1 ? at(Math.floor(k), m).map((c, i) => (c + at(Math.floor(k) + 1, m)[i]) / 2) : at(((k % n) + n) % n, m); return [q[0], y, q[1]]; };
  const tri = (list, a, b, c, col) => { const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); f.computeVertexNormals(); list.push(paint(f, col)); };
  for (let j = 0; j < rows; j++) {
    const y0 = P + j * 4.15, y1 = y0 + 4.0; if ((y0 > 68 && y0 < 74) || (y0 > 129 && y0 < 135)) continue;
    for (let i = 0; i < n; i++) {
      const k = (i + (j % 2 ? 0.5 : 0) + n) % n, L = v((k + n - 0.5) % n, y0, -1.2), R = v((k + 0.5) % n, y0, -1.2), T = v(k, y1, -1.2), O = v(k, y0 + 1.1, -0.35);
      tri(scale, L, O, T, 0xd9c9a4); tri(scale, O, R, T, 0xb59f74); tri(scale, L, R, O, 0x8d7a56);
    }
  }
  glow.push(solid(ring(-0.4), H + 6.6, H + 6.9, 0xffe0a0)); dark.push(solid(ring(-6), H, H + 4, 0x3a4248)); plan = IFC;
  // the lower floors: thin louvres round the drum, a tall glass lobby under a ring canopy
  for (let y = 9.5; y < P - 0.5; y += 1.45) slab.push(solid(ring(0.0), y, y + 0.22, 0xcdbf9c));
  slab.push(solid(ring(0.35), P - 0.5, P + 0.3, 0xe5dabd), solid(ring(3.0), 7.2, 7.9, 0xe9e2cf)); glow.push(solid(ring(2.7), 7.12, 7.2, 0xffe6b0));
  // the ground floor: a lit lobby and cafés behind clear glass, slim mullions, a rail at door height, two pairs of doors
  const lobby = [], ROOMS = [5, 1, 9, 4, 5, 8, 11, 5];
  for (let k = 0; k < n; k++) {
    const F = front(at(k, -0.8), at(k + 1, -0.8)), w = F.L, put = (list, c, ...a) => list.push(clean(F.put(w / 2, box(...a.slice(0, 3), c, ...a.slice(3)))));
    lobby.push(F.put(w / 2, shopPane(w - 0.1, 5.4, 0, 3.2, 0.06, ROOMS[Math.floor(k / 2) % 8])));
    put(stone, 0x4a4f52, 0.09, 6.6, 0.22, -w / 2, 3.6, 0.16); put(stone, 0x4a4f52, w, 0.09, 0.2, 0, 2.95, 0.16); put(stone, 0xb3a78c, w + 0.1, 0.5, 0.3, 0, 0.25, 0.14); put(stone, 0xe0d6bd, w + 0.1, 1.2, 0.2, 0, 6.5, 0.12);
    if (k === 20 || k === 21) { put(stone, 0xc9a457, 0.05, 1.2, 0.08, -0.12, 1.5, 0.34); put(stone, 0xc9a457, 0.05, 1.2, 0.08, 0.12, 1.5, 0.34); put(stone, 0x4a4f52, 0.07, 2.7, 0.2, 0, 1.6, 0.18); }
  }
  for (let k = 0; k < n; k += 2) { const [x, z] = at(k, -0.2); stone.push(clean(box(0.5, 7.2, 0.5, 0xd9ccb0, x, 3.6, z))); }
  const flat = (l) => mergeGeometries(l.map((p) => (p.index ? p.toNonIndexed() : p)));
  g.add(mesh(flat(glass), glassMaterial(true, true)), mesh(flat(scale), towerLight(std({ roughness: 0.38, metalness: 0.45 }), { x: mx, z: mz, low: P, high: H, colours: [[1, 0.58, 0.16], [1, 0.2, 0.26], [0.42, 0.22, 1], [0.06, 0.72, 0.68]], k: 0.62 })), mesh(flat(slab), floodlit(std({ roughness: 0.5 }), 0xffcf8c, 0.5, 30, 0.6)),
    mesh(flat(base), lightWindows(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.5, envMapIntensity: 1.3 }), 3.2, 4.35, true)), new THREE.Mesh(mergeGeometries(lobby), shopMaterial()), mesh(flat(stone), std()), mesh(flat(dark), std({ roughness: 0.6 })), mesh(flat(glow), glowAtNight(std({ roughness: 0.5 }), 0xffcf80, 0.9), false));
  const F = front(IFC[17], IFC[24]); const b = board(['IFC ONE SAIGON'], 9, 1.0, '#fff3d0', '#3a4248'); g.add(stand(F, F.L / 2, b, 8.6, 3.2));
  return g;
}

function midBlocks() {
  const g = new THREE.Group(), K = kit(), r = rng(88), TRIM = 0xf6f0e2, FL = 3.4, roofs = { st: [], gr: [], dk: [] };
  for (const { q, n, c, a, row } of MID) {
    const H = 4.2 + (n - 1) * FL, cx = q.reduce((s, p) => s + p[0], 0) / q.length, cz = q.reduce((s, p) => s + p[1], 0) / q.length, sh = (k) => q.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
    K.stone.push(solid(q, 0, H, c), solid(sh(0.62), H, H + 3, c), solid(sh(0.66), H + 3, H + 3.3, 0xcfc6b4));
    if (!row) { const top = sh(0.66); roofDress(sh(0.96), H, (x, z) => !inside(top, x, z), n * 7 + 3, roofs); roofDress(sh(0.64), H + 3.3, () => true, n * 11 + 5, roofs); edges(sh(0.62)).forEach((F) => { for (let s = 1.8; s < F.L - 1.2; s += 2.6) K.window(F, s, H + 1.5, 1.5, 1.7); }); }
    edges(q).forEach((F, e) => {
      if (F.L < 3 || (row && Math.abs(F.at(1).nz) < 0.7)) return;
      const m = Math.max(1, Math.round(F.L / 3.7)), w = F.L / m, deep = row ? F.at(1).nz > 0 : e % 2 === 0;
      K.stone.push(F.band(3.9, 0.35, 0.3, 0, F.L, TRIM), F.band(H - 0.2, 0.4, 0.6, 0, F.L, TRIM), F.sweep([[0.05, H], [0.05, H + 1], [-0.25, H + 1], [-0.25, H]], 0, F.L, c));
      if (deep) for (let f = 1; f < n; f++) K.stone.push(F.band(4.2 + (f - 1) * FL - 0.1, 0.2, 1.1, 0.3, F.L - 0.3, TRIM));
      for (let i = 0; i < m; i++) {
        const s = (i + 0.5) * w;
        K.shop.push(F.put(s, shopPane(w - 0.7, 3.0, 0, 1.7, 0.1, i * 5 + e))); K.add(F, s, [box(w - 0.6, 0.55, 0.22, a, 0, 3.55, 0.12), box(0.08, 3, 0.1, 0x3a3026, 0.4, 1.7, 0.14), box(w - 0.5, 0.07, 1.3, i % 3 ? a : 0xf2ead8, 0, 3.05, 0.75, 0, 0.3)]); K.add(F, s - w / 2, [box(0.45, H, 0.3, c, 0, H / 2, 0.08)]);
        for (let f = 1; f < n; f++) {
          const y = 4.2 + (f - 1) * FL + 1.6; K.window(F, s, y, Math.min(2.1, w - 1), deep ? 2.3 : 1.6);
          if (deep) { K.add(F, s, [box(w - 0.25, 0.06, 0.06, 0x3c4340, 0, y - 0.55, 1.02), ...Array.from({ length: 7 }, (_, k) => box(0.035, 0.85, 0.035, 0x3c4340, (k - 3) * (w - 0.4) / 6.2, y - 1.0, 1.02))], K.iron); if (r() < 0.35) K.add(F, s, [box(1.2, 0.3, 0.35, 0xa86a48, 0.3, y - 1.3, 0.8), ...[-0.35, 0, 0.35].map((u) => tuft(0.52, 0.55, 0.48, r() < 0.5 ? 0x4d7a35 : 0x6a9440, u + 0.3, y - 1.0, 0.8, 0.7, 0.5))]); }
          else K.add(F, s, [box(2.3, 0.12, 0.3, TRIM, 0, y - 0.9, 0.12)]);
        }
      }
    });
  }
  g.add(...K.meshes(0xffffff, 0.13, 18, 0.4)); roofMeshes(roofs, g); return g;
}

// flower beds with trees and seats before the round tower and the Customs House (my own layout)
const off = (k, m) => { const n = IFC.length, a = IFC[(k - 1 + n) % n], b = IFC[(k + 1) % n], p = IFC[k % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [p[0] + dz / L * m, p[1] - dx / L * m]; };
const CAFE = [2, 6, 10, 15, 26, 30, 34, 39];
// guests at those tables: [x, z, facing] for forecourtLife.js
export const ifcSeats = () => CAFE.flatMap((k) => [-1, 1].map((s) => { const [x, z] = off(k, 4.5), [p, q] = off(k + s, 4.5), L = Math.hypot(p - x, q - z), u = (p - x) / L, v = (q - z) / L; return [x + u * 0.68, z + v * 0.68, Math.atan2(-u, -v)]; }));
function forecourt() {
  const g = new THREE.Group(), stone = [], wood = [], metal = [], trees = [], r = rng(71), tones = [[CORAL, WHITE], [GOLD, WHITE], [MAGENTA, WHITE], [GOLD, CORAL]];
  const bed = (q, i) => { g.add(turf(q, 0.3), beds(q, 0.32, { seed: 720 + i, colours: tones[i % 4], belt: 1, drift: 0.2 })); coping(q, 0.03, stone, { w: 0.3, h: 0.36 }); };
  [[1, 7], [9, 16], [25, 31], [33, 40]].forEach(([a, b], i) => {
    const inner = [], outer = []; for (let k = a; k <= b; k++) { inner.push(off(k, 7.6)); outer.push(off(k, 10.6)); }
    bed([...inner, ...outer.reverse()], i);
    for (const k of [a + 1, b - 1]) { const [x, z] = off(k, 9.1); trees.push({ x, z, ry: r() * 6, s: r.range(0.75, 0.9) }); }
    const m = Math.round((a + b) / 2), [x, z] = off(m, 6.6), [p, q] = off(m, 0); bench(x, 0.05, z, Math.atan2(p - x, q - z), wood, metal, 2.4);
  });
  for (let i = 0; i < 3; i++) { const z = 953 + i * 14; bed([[-373.4, z], [-371.2, z], [-371.5, z + 9.5], [-373.7, z + 9.5]], i + 4); bench(-374.6, 0.05, z + 4.7, -Math.PI / 2, wood, metal, 2.2); }
  // the open corner in front of the doors: a round stone pattern, a flowering tree in a raised ring with a timber seat, clipped bushes in bowls
  const [cx, cz] = off(20, 11.5), ring = (R0, R1, n, tones, y) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, m = (R0 + R1) / 2; stone.push(box(R1 - R0, 0.05, m * Math.PI * 2 / n + 0.02, tones[i % tones.length], cx + Math.cos(a) * m, y, cz + Math.sin(a) * m, -a)); } };
  ring(2.3, 3.6, 40, [0xe4dccb, 0xd6cab5], 0.07); ring(3.6, 3.95, 48, [0x8f5a48, 0x9b6450], 0.074); ring(3.95, 5.4, 56, [0xd9cfbd, 0xc9bda8, 0xe4dccb], 0.07); ring(5.4, 5.7, 64, [0x8f5a48, 0x9b6450], 0.074);
  ring(1.35, 1.6, 36, [0xbfb5a4], 0.3); for (let i = 0; i < 36; i++) { const a = (i + 0.5) / 36 * Math.PI * 2; stone.push(box(0.26, 0.42, 0.28, 0xcfc5b3, cx + Math.cos(a) * 1.48, 0.24, cz + Math.sin(a) * 1.48, -a)); wood.push(box(0.52, 0.06, 0.29, i % 2 ? 0xa87545 : 0x9a6a3c, cx + Math.cos(a) * 1.68, 0.48, cz + Math.sin(a) * 1.68, -a)); if (i % 6 === 0) metal.push(box(0.06, 0.42, 0.08, 0x34383c, cx + Math.cos(a) * 1.85, 0.24, cz + Math.sin(a) * 1.85, -a)); }
  const soil = new THREE.CylinderGeometry(1.4, 1.4, 0.4, 32).translate(cx, 0.22, cz), bush = [], bloom = [], fairy = []; g.add(mesh(paint(soil, 0x4a3a2a), std()));
  for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2; bloom.push({ x: cx + Math.cos(a) * 1.05, y: 0.42, z: cz + Math.sin(a) * 1.05, ry: a * 3, s: 0.8 }); }
  g.add(plant(shadeTree(844, [0x4a9a22, 0x6aa828], [0xe8559b, 0xf07ab0]), [{ x: cx, y: 0.35, z: cz, s: 0.85, ry: 1 }], false)); treeSpots(fairy, cx, cz, 0.85, 0, r, 0.35); g.add(fairyLights(fairy));
  for (const [k, m] of [[17.5, 9], [23.5, 9], [18.2, 16.5], [22.8, 16.5]]) { const [x, z] = off(Math.round(k), m); stone.push(cyl(0.62, 0.42, 0.62, 0xe2dacb, x, 0.34, z, 28), cyl(0.68, 0.66, 0.08, 0xefe8da, x, 0.66, z, 28)); for (let i = 0; i < 7; i++) bush.push({ x: x + (i ? Math.cos(i) * 0.26 : 0), y: 0.6 + (i ? 0 : 0.2), z: z + (i ? Math.sin(i) * 0.26 : 0), s: 0.72, ry: i }); }
  g.add(farCopy(instances(shrub(845, [0x3d7a2c, 0x5a9a3a]), leafMaterial, bush, false)), farCopy(instances(flowerClump(846, MAGENTA), leafMaterial, bloom, false)));
  // the corner by the crossing: two long flower beds along the kerbs keep people off the road, a path of pale stone with red lines leads from the
  // crossing to the ring (my own design; the mapped corner is open paving)
  const sweep = (pts, w) => { const L = [], R = [], c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => v3(x, 0, z))); for (let i = 0; i <= 14; i++) { const p = c.getPointAt(i / 14), t = c.getTangentAt(i / 14), h = w * (0.55 + 0.45 * Math.sin(Math.PI * i / 14)); L.push([p.x - t.z * h, p.z + t.x * h]); R.push([p.x + t.z * h, p.z - t.x * h]); } return [...L, ...R.reverse()]; };
  bed(sweep([[-424, 1051.3], [-412, 1051.7], [-400.5, 1052.1]], 0.95), 11); bed(sweep([[-385.2, 1064.2], [-386.8, 1070.5], [-389.6, 1077.5]], 1.5), 12);
  for (const [x, z] of [[-418.5, 1051.5], [-403.5, 1052], [-386.7, 1070.2]]) trees.push({ x, z, ry: r() * 6, s: r.range(0.72, 0.85) });
  bench(-399.5, 0.05, 1060.6, Math.PI / 2 + 0.25, wood, metal, 2.4); bench(-392.5, 0.05, 1058.8, Math.PI / 2 + 0.25, wood, metal, 2.4); bench(-389.6, 0.05, 1069.6, Math.PI - 0.25, wood, metal, 2.4);
  { const A = v3(-378.6, 0, 1050.6), B = v3(cx + 5.7, 0, cz), d = B.clone().sub(A), L = d.length(), ry = Math.atan2(d.x, d.z), nx = d.z / L, nz = -d.x / L; for (let i = 0; i < Math.floor(L / 0.62); i++) { const k = (i + 0.5) * 0.62 / L; for (let j = -2; j <= 2; j++) stone.push(box(0.6, 0.05, 0.6, [0xe4dccb, 0xd6cab5, 0xddd3c0][(i * 2 + j + 9) % 3], A.x + d.x * k + nx * j * 0.62, 0.062, A.z + d.z * k + nz * j * 0.62, ry)); for (const s of [-1.68, 1.68]) stone.push(box(0.2, 0.05, 0.62, i % 2 ? 0x8f5a48 : 0x9b6450, A.x + d.x * k + nx * s, 0.066, A.z + d.z * k + nz * s, ry)); } }
  // café tables under parasols between the shops and the beds
  CAFE.forEach((k, i) => { const [x, z] = off(k, 4.5), tone = [0xf3ead6, 0x2f6b62, 0xc9583a][i % 3]; metal.push(...parasol(x, 0.03, z, tone, { r: 1.45 })); wood.push(cyl(0.42, 0.42, 0.045, 0xe9dcc4, x, 0.75, z, 24)); metal.push(cyl(0.24, 0.27, 0.03, 0x34383c, x, 0.05, z, 18), cyl(0.05, 0.04, 0.1, 0xffffff, x + 0.18, 0.82, z + 0.05, 12), cyl(0.05, 0.04, 0.1, 0xffffff, x - 0.16, 0.82, z - 0.1, 12));
    for (const s of [-1, 1]) { const [p, q] = off(k + s, 4.5), L = Math.hypot(p - x, q - z), u = (p - x) / L * 0.72, v = (q - z) / L * 0.72, a = -Math.atan2(v, u); wood.push(box(0.44, 0.05, 0.44, 0xb07a45, x + u, 0.46, z + v, a), box(0.05, 0.42, 0.44, 0xb07a45, x + u * 1.3, 0.72, z + v * 1.3, a)); for (const e of [-0.18, 0.18]) for (const f of [-0.18, 0.18]) metal.push(rod(v3(x + u + e, 0.45, z + v + f), v3(x + u + e * 1.15, 0.03, z + v + f * 1.15), 0.014, 0.012, 0x34383c, 5)); } });
  g.add(lightPools([{ x: cx, y: 0.09, z: cz, r: 9, halo: 0 }, ...CAFE.map((k) => { const [x, z] = off(k, 4.5); return { x, y: 0.06, z, r: 4.2, halo: 0 }; }), ...[17, 23].map((k) => { const [x, z] = off(k, 13); return { x, y: 0.06, z, r: 7, halo: 0 }; }), { x: -398, y: 0.09, z: 1053, r: 13, halo: 0 }, { x: -385, y: 0.09, z: 1054, r: 11, halo: 0 }], { power: 1.25, color: 0xffc98a }));
  // flower beds round the street trees between the shops and the Majestic park: they stood straight in the paving
  [[-419.6, 823.4], [-398.5, 790.9]].forEach(([x, z], i) => {
    const c = Math.cos(0.73), s = Math.sin(0.73); bed([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]), i + 8);
  });
  g.add(plant(shadeTree(99, [0x4a9a22, 0x6aa828]), trees, false), mesh(mergeGeometries(stone.map((p) => (p.index ? p.toNonIndexed() : p))), surfaced(std())), mesh(merge(wood), std({ roughness: 0.65 })), mesh(merge(metal), std({ roughness: 0.45, metalness: 0.4 })));
  return g;
}

function nhuLan() {   // 50 Hàm Nghi: cream walls, red awnings, a red lettered board on both streets (street photo seen through Bing Images)
  const g = new THREE.Group(), q = NHU_LAN;
  for (const F of edges(q)) { const o = F.at(F.L / 2); if (o.nz < 0.5 && o.nx < 0.5) continue; const w = Math.min(11, F.L * 0.6); g.add(stand(F, F.L / 2, board(['NHƯ LAN'], w, 1.5, '#fff6e2', '#c0301f'), 5.0, 1.42)); }
  return g;
}

export function harbourCorner() { const g = new THREE.Group(); g.name = 'harbourCorner'; g.add(customs(), office(OFFICE, 82, { pier: 0xefc7a0, frame: 0xa9b0b6, glass: 0x4f86c6, deep: 0x2c5290, emblem: true, crown: true }), hamNghiSlab(), hamNghiEmpire(), ifc(), midBlocks(), haiTrieu(), hueTowers(), forecourt(), nhuLan(), hamNghi()); return g; }
