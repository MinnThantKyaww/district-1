// The river road from Nguyễn Huệ to Hàm Nghi, on the mapped plots (OSM rings named below); these were plain blue glass blocks.
//   Customs House, 2 Hàm Nghi (ring 241): photos on tienphong.vn and hanoidep.vn: three floors in yellow and cream, a row of arches with iron
//   gates, tall shuttered windows, a loggia with balustrades on top, an orange tiled hip roof.
//   The office tower behind it (ring 676): the same photos: cream corner piers, grey fins, blue glass.
//   IFC One Saigon, 34 Tôn Đức Thắng (rings 215 and 1040): photos on meoffice.vn, saigonoffice.com.vn, odinland.com and thuviennhadat: a round tower,
//   flat towards Hàm Nghi, wrapped in a net of triangular metal scales over glass, with two dark plant floors; about 195 m tall.
//   The low blocks between Nguyễn Huệ, Hải Triều and the Majestic park (rings 206, 155, 240, 1009, 540, 1008, 181, 182): mapped plots, but no photo
//   found; floors, colours and shops are my own design.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, merge, mesh, paint, rng, inside } from './kit.js';
import { glowAtNight } from './paint.js';
import { glassMaterial } from './marina.js';
import { shopPane } from './melinhsquare.js';
import { arch } from './melinhhotels.js';
import { surfaced } from './textures.js';
import { shadeTree, plant } from './plants.js';
import { hamNghi, NHU_LAN } from './hamNghi.js';
import { turf, coping, beds, bench, CORAL, WHITE, GOLD, MAGENTA } from './underBridge.js';
import { front, solid, kit, clean, board, stand, roofDress, roofMeshes } from './cornerHotels.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: THREE.DoubleSide, ...o });
const edges = (ring) => ring.map((a, i) => front(a, ring[(i + 1) % ring.length]));   // every ring here runs so that a front looks outwards

const CUSTOMS = [[-377, 944], [-379, 995], [-415, 994], [-414, 978], [-396, 978], [-395, 943]];
const OFFICE = [[-414.5, 946], [-415.5, 977], [-433.5, 977], [-432, 945.5]];
const IFC = (() => { const c = new THREE.CatmullRomCurve3([[-467, 1069], [-438, 1070], [-409, 1071], [-402.8, 1079], [-404, 1096], [-413, 1110], [-429, 1116.5], [-445, 1116], [-460, 1108], [-470, 1093], [-472, 1077]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); return c.getSpacedPoints(72).slice(0, 72).map((p) => [p.x, p.z]); })();
const MID = [
  { q: [[-412, 910], [-387, 934], [-398, 946], [-434, 945], [-434, 933]], n: 7, c: 0xf1e6cf, a: 0x2f6b62 },
  { q: [[-430, 893], [-417, 905], [-433, 922], [-446, 910], [-441, 905]], n: 6, c: 0xdce5dd, a: 0x9c4a38 },
  { q: [[-450, 874], [-430, 893], [-441, 905], [-458, 901], [-468, 892]], n: 8, c: 0xead3ae, a: 0x35607a },
  { q: [[-446, 910], [-433, 922], [-440, 930], [-453, 930], [-452, 912]], n: 5, c: 0xf4f0e6, a: 0xb5803a },
  { q: [[-468, 892], [-458, 901], [-465, 912], [-465, 929], [-499, 928]], n: 6, c: 0xd3dde2, a: 0x7a4a3a },
  { q: [[-402, 786], [-427, 815], [-444, 800], [-421, 774], [-419, 772]], n: 8, c: 0xf3ead6, a: 0x3f7358 },
  { q: [[-421, 774], [-444, 800], [-454, 792], [-451, 789], [-436, 772], [-431, 766]], n: 7, c: 0xe6cdb2, a: 0x54586a },
];
MID.push({ q: [[-487, 959], [-481, 960], [-473, 960], [-470, 964], [-471, 992], [-488, 992]].reverse(), n: 9, c: 0xf1e4cc, a: 0x9c4a38 }, { q: [[-441, 937], [-441, 948], [-500, 946], [-500, 935]], n: 6, c: 0xe3e6dc, a: 0x35607a });
for (const m of MID) if (m.q.reduce((s, p, i) => { const b = m.q[(i + 1) % m.q.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) < 0) m.q.reverse();
MID.push({ q: [...NHU_LAN], n: 5, c: 0xf5ead2, a: 0xc0392b });
[[5.6, 4, 0xf3ead4, 0x35607a], [4.8, 3, 0xe9c9a6, 0x3f7358], [6.2, 5, 0xd5e0da, 0x9c4a38], [5, 4, 0xf4f0e6, 0xb5803a], [5.4, 3, 0xeed79a, 0x54586a], [6, 5, 0xd9c3b0, 0x2f6b62], [5.2, 4, 0xcfd9df, 0x9c3b30]].reduce((x, [w, n, c, a]) => { const z = (u) => 982.4 + (u + 620) * 0.075; MID.push({ q: [[x - w, z(x - w) - 15], [x, z(x) - 15], [x, z(x)], [x - w, z(x - w)]], n, c, a, row: true }); return x - w - 0.03; }, -620.1);   // a row of shophouses west of Như Lan; the map has no outlines here, the satellite view shows small roofs
const TEAL = [[-442, 952.5], [-442.5, 993], [-465, 992], [-464, 951.5]];   // ring 538: the white and green glass tower beside the blue one in the same photos
export const harbourWalls = () => [CUSTOMS, OFFICE, TEAL, IFC, ...MID.map((m) => m.q)];
export const inHarbourCorner = (x, z) => [[-396, 969], [-424, 967], [-437, 1093], [-434, 1091], [-436, 1084], [-411, 928], [-431, 907], [-449, 889], [-443, 920], [-459, 921], [-479, 911], [-423, 793.5], [-437.5, 783], [-452, 963], [-453, 972], [-479, 976], [-485, 972], [-470, 942]].some(([a, b]) => Math.hypot(x - a, z - b) < 3.5);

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
  const roofs = [hip(20, 53.2, 5.4, -386.9, H, 969, 0.03, 0xc8683a), hip(18, 38, 5.4, -396.6, H, 986.2, Math.PI / 2 + 0.02, 0xc8683a)];
  const tiles = std({ roughness: 0.9 }); g.add(mesh(mergeGeometries(roofs), tiles));
  g.add(...K.meshes(0xffffff, 0.16)); return g;
}

function office(OFFICE, H, CREAM, GREY, GLASS) {
  const g = new THREE.Group(), K = kit(), glass = [], cx = OFFICE.reduce((s, p) => s + p[0], 0) / OFFICE.length, cz = OFFICE.reduce((s, p) => s + p[1], 0) / OFFICE.length;
  K.stone.push(solid(OFFICE, 0, 11, CREAM), solid(OFFICE.map(([x, z]) => [cx + (x - cx) * 0.72, cz + (z - cz) * 0.72]), H, H + 6.5, CREAM));
  glass.push(solid(OFFICE.map(([x, z]) => [cx + (x - cx) * 0.95, cz + (z - cz) * 0.95]), 11, H, GLASS));
  for (const F of edges(OFFICE)) {
    K.stone.push(F.band(10.7, 0.5, 0.35, 0, F.L, 0xf3e7cd), F.band(H - 0.4, 1.2, 0.3, 0, F.L, CREAM), F.band(4.6, 0.3, 0.2, 0, F.L, 0xf3e7cd));
    const n = Math.max(2, Math.round((F.L - 5) / 5));
    K.add(F, 1.35, [box(2.7, H - 10, 1.3, CREAM, 0, H / 2 + 5, -0.4)]); K.add(F, F.L - 1.35, [box(2.7, H - 10, 1.3, CREAM, 0, H / 2 + 5, -0.4)]);
    for (let i = 1; i < n; i++) K.add(F, 2.7 + i * (F.L - 5.4) / n, [box(1.1, H - 11, 0.9, GREY, 0, H / 2 + 5.5, -0.2)]);
    for (let i = 0; i < Math.floor(F.L / 3.4); i++) { const s = (i + 0.5) * F.L / Math.floor(F.L / 3.4); K.shop.push(F.put(s, shopPane(2.6, 3.2, 0, 2.2, 0.08, i * 5 + 1))); K.window(F, s, 7.6, 2.2, 3.2); }
  }
  g.add(mesh(mergeGeometries(glass.map((p) => p.index ? p.toNonIndexed() : p)), glassMaterial(true, true)), ...K.meshes(0xffffff, 0.06)); return g;
}

function ifc() {
  const g = new THREE.Group(), n = IFC.length, cx = -437, cz = 1092, H = 192, P = 24, dark = [], stone = [], scale = [], glow = [], slab = [];
  // the tower above the podium is rounder than the plot, as in the photos
  const mx = IFC.reduce((s, p) => s + p[0], 0) / n, mz = IFC.reduce((s, p) => s + p[1], 0) / n, R0 = IFC.reduce((s, p) => s + Math.hypot(p[0] - mx, p[1] - mz), 0) / n;
  const ROUND = IFC.map(([x, z]) => { const d = Math.hypot(x - mx, z - mz), k = (d * 0.35 + R0 * 0.63) / d; return [mx + (x - mx) * k, mz + (z - mz) * k]; });
  let plan = ROUND;
  const at = (k, m) => { const a = plan[(k - 1 + n) % n], b = plan[(k + 1) % n], p = plan[k % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [p[0] + dz / L * m, p[1] - dx / L * m]; };
  const ring = (m) => IFC.map((_, k) => at(k, m));
  const glass = [solid(ring(-1.9), P, H, 0x8fb2c4)]; plan = IFC; glass.push(solid(ring(-0.8), 0, P, 0x7d98a6)); plan = ROUND;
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
  for (let k = 0; k < n; k += 2) { const [x, z] = at(k, -0.2); stone.push(clean(box(0.5, 7.2, 0.5, 0xd9ccb0, x, 3.6, z))); }
  const flat = (l) => mergeGeometries(l.map((p) => (p.index ? p.toNonIndexed() : p)));
  g.add(mesh(flat(glass), glassMaterial(true, true)), mesh(flat(scale), glowAtNight(std({ roughness: 0.38, metalness: 0.45 }), 0xffb858, 0.34)), mesh(flat(slab), std({ roughness: 0.5 })), mesh(flat(stone), std()), mesh(flat(dark), std({ roughness: 0.6 })), mesh(flat(glow), glowAtNight(std({ roughness: 0.5 }), 0xffcf80, 0.9), false));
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
          if (deep) { K.add(F, s, [box(w - 0.25, 0.06, 0.06, 0x3c4340, 0, y - 0.55, 1.02), ...Array.from({ length: 7 }, (_, k) => box(0.035, 0.85, 0.035, 0x3c4340, (k - 3) * (w - 0.4) / 6.2, y - 1.0, 1.02))], K.iron); if (r() < 0.35) K.add(F, s, [box(1.2, 0.3, 0.35, 0xa86a48, 0.3, y - 1.3, 0.8), ...[-0.35, 0, 0.35].map((u) => box(0.4, 0.4, 0.35, r() < 0.5 ? 0x4d7a35 : 0x6a9440, u + 0.3, y - 1.0, 0.8, 0.7, 0.5))]); }
          else K.add(F, s, [box(2.3, 0.12, 0.3, TRIM, 0, y - 0.9, 0.12)]);
        }
      }
    });
  }
  g.add(...K.meshes(0xffffff, 0.06)); roofMeshes(roofs, g); return g;
}

// flower beds with trees and seats before the round tower and the Customs House (my own layout)
const off = (k, m) => { const n = IFC.length, a = IFC[(k - 1 + n) % n], b = IFC[(k + 1) % n], p = IFC[k % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return [p[0] + dz / L * m, p[1] - dx / L * m]; };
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
  // flower beds round the street trees between the shops and the Majestic park: they stood straight in the paving
  [[-409.9, 830.9], [-403.7, 800.4], [-412.7, 819.9], [-419.3, 814.7], [-419.6, 823.4], [-398.5, 790.9], [-400.2, 833.9]].forEach(([x, z], i) => {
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

export function harbourCorner() { const g = new THREE.Group(); g.name = 'harbourCorner'; g.add(customs(), office(OFFICE, 82, 0xe6cda3, 0xaab4be, 0x4f86c6), office(TEAL, 62, 0xf1efe6, 0xe4e6e0, 0x3f8f98), ifc(), midBlocks(), forecourt(), nhuLan(), hamNghi()); return g; }
