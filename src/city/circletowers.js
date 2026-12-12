// Công trường Mê Linh and the towers around it, from the Street View photos at "1 Công trường Mê Linh" and "2 Tôn Đức Thắng":
//   Vietcombank Tower (5 Công trường Mê Linh, about 206 m): a tapering glass shaft that steps in as it rises, a stone podium, a crown that
//   narrows to a pyramid and a long mast; OSM puts it at world (-431, 475) and its mapped footprint is the wedge x -464..-403, z 449..500.
//   Hilton Saigon (11 Công trường Mê Linh, OSM (-414, 547)): a glass slab with stepped terraces and a pale crown.
//   The Trần Hưng Đạo statue in the oval park: a tall terracotta pedestal over a granite base inside a round pool, the figure facing the river.
// None of the brand lettering is built.  Heights are judged from the photos (the tower from its published 206 m).
import * as THREE from 'three';
import { box, cyl, ball, rod, v3, merge, mesh, instances, rng, paint, canvasTexture } from './kit.js';
import { shrub, shadeTree, plant, leafMaterial, youngTree, flowerClump, grassTuft, grassMaterial } from './plants.js';
import { glassMaterial } from './marina.js';
import { glowAtNight } from './paint.js';

export const VCB = { x: -438, z: 474, ry: 0.78 };
export const HILTON = { x: -415, z: 546, ry: 0.35 };
export const STATUE = { x: -327, z: 520 };   // the statue stands on the flat river-side edge of a half-round plaza (satellite): radius ~45 m, opening west
export const BITEXCO = { x: -551, z: 900 };      // Bitexco Financial Tower, 2 Hải Triều: OSM footprint x -589..-513, z 861..939
// the other buildings round the square, from OSM names and positions (Overpass) and the mapped footprints' orientation
const OTHERS = {
  renaissance: { x: -356, z: 626, ry: 1.11 },     // Khách sạn Renaissance Riverside Sài Gòn, 21 floors
  melinh: { x: -398, z: 607, ry: -2.46 },         // Mê Linh Point
  grand: { x: -371, z: 722, ry: -0.74 },          // Grand Hotel (1930 colonial)
  majestic: { x: -386, z: 781, ry: -0.73 },       // Majestic Hotel (1925 colonial)
  times: { x: -515, z: 670, ry: -2.33 },          // Times Square, about 165 m
};
// mapped footprints those buildings replace (skip rule used by far.js)
export const inCircleTowers = (x, z) => Math.hypot(x - BITEXCO.x, z - BITEXCO.z) < 52 || Object.values(OTHERS).some((o) => Math.hypot(x - o.x, z - o.z) < 30) || Math.hypot(x - VCB.x, z - VCB.z) < 42 || Math.hypot(x - HILTON.x, z - HILTON.z) < 28 || (Math.hypot(x - STATUE.x, z - STATUE.z) < 47 && x < STATUE.x + 8);
export const inMeLinh = (x, z) => Math.hypot(x - STATUE.x, z - STATUE.z) < 47 && x < STATUE.x + 6;

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
// a square frustum: side width `w0` at the bottom, `w1` at the top
const frustum = (w0, w1, h, color, y) => cyl((w1 * Math.SQRT1_2), (w0 * Math.SQRT1_2), h, color, 0, y + h / 2, 0, 4, 0, 0, Math.PI / 4);

function vietcombank() {
  const g = new THREE.Group();
  const glass = [], shaft = [], stone = [], steel = [], lights = [];
  // Street View: the real shaft is pale champagne-silver glass with light fins, much lighter than the dark podium glass
  const GL = 0xd6dde4, GL2 = 0xc4cfda, STONE = 0xd5c9b0, WHITE = 0xe9e6dc;
  // podium: five storeys, pale stone piers and bands with dark glass between, an entrance canopy
  const PW = 46, PH = 22;
  glass.push(box(PW - 1.2, PH, PW - 1.2, 0x4c6a84, 0, PH / 2, 0));
  for (const s of [-1, 1]) for (let k = -4; k <= 4; k++) { stone.push(box(1.2, PH, 1.0, STONE, k * (PW - 2) / 8, PH / 2, s * (PW / 2 - 0.2)), box(1.0, PH, 1.2, STONE, s * (PW / 2 - 0.2), PH / 2, k * (PW - 2) / 8)); }
  for (let y = 5; y <= PH; y += 4.4) stone.push(box(PW + 0.6, 0.5, PW + 0.6, WHITE, 0, y, 0));
  stone.push(box(PW + 1.2, 1.0, PW + 1.2, WHITE, 0, PH + 0.3, 0), box(18, 0.5, 8, WHITE, 0, 6.2, PW / 2 + 3), ...[-7, 7].map((x) => box(0.5, 6.2, 0.5, WHITE, x, 3.1, PW / 2 + 6.5)));
  // shaft: one long taper (as the street photo shows, a pale ribbed prism narrowing evenly), cut into short tiers with hairline ledges,
  // every face covered in fine vertical fins
  const TIERS = 8, Y0 = PH + 1, Y1 = 150, W0 = 36, W1 = 25.5;
  for (let t = 0; t < TIERS; t++) {
    const y0 = Y0 + (Y1 - Y0) * t / TIERS, y1 = Y0 + (Y1 - Y0) * (t + 1) / TIERS;
    const w0 = W0 + (W1 - W0) * t / TIERS, w1 = W0 + (W1 - W0) * (t + 1) / TIERS;
    shaft.push(frustum(w0, w1, y1 - y0, t % 2 ? GL2 : GL, y0));
    stone.push(box(w0 + 0.5, 0.35, w0 + 0.5, WHITE, 0, y0 + 0.17, 0));
    const wm = (w0 + w1) / 2, n = Math.round(wm / 2.3);
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI / 2, ca = Math.cos(ang), sa = Math.sin(ang);
      for (let k = 0; k <= n; k++) {
        const f = -wm / 2 + k * wm / n, edge = k === 0 || k === n;
        const px = f, pz = wm / 2 + 0.12;
        steel.push(box(edge ? 0.7 : 0.22, y1 - y0, edge ? 0.7 : 0.3, edge ? 0xe2d8c2 : 0xf2efe6, px * ca + pz * sa, (y0 + y1) / 2, -px * sa + pz * ca, ang));
      }
    }
  }
  // crown: stepped narrowing in pale stone, then a tall blade fin with a sloped top and the mast
  [[150, 155.5, 25.5, 22], [155.5, 161, 22, 18.5], [161, 166.5, 18.5, 15], [166.5, 172, 15, 11.5]].forEach(([y0, y1, w0, w1]) => {
    shaft.push(frustum(w0, w1, y1 - y0, GL, y0));
    stone.push(box(w0 + 0.5, 0.5, w0 + 0.5, WHITE, 0, y0 + 0.25, 0));
  });
  stone.push(box(11.8, 0.5, 11.8, WHITE, 0, 172.2, 0));
  const blade = box(2.6, 19, 10, WHITE, 0, 182, 0); blade.translate(0, 0, 0);
  stone.push(blade, box(2.8, 1.2, 10.4, 0xcfd3d6, 0, 191.6, 0), box(1.6, 0.8, 6, 0xcfd3d6, 0, 192.4, -1.5), box(0.5, 1.2, 4.2, 0xdad8d0, 0, 192.9, -2.4, 0, 0, 0), cyl(0.12, 0.5, 14, 0xcfd3d6, 0, 199.2, 0, 8));
  for (let y = 173; y < 190; y += 2.4) lights.push(box(0.1, 0.12, 9.4, 0xfff0d0, 1.34, y, 0), box(0.1, 0.12, 9.4, 0xfff0d0, -1.34, y, 0));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(0, 206, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(shaft.map(clean)), std({ roughness: 0.5, metalness: 0.12 })), mesh(merge(stone.map(clean)), std({ roughness: 0.65 })), mesh(merge(steel.map(clean)), std({ roughness: 0.5 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.4)), beacon);
  g.position.set(VCB.x, 0, VCB.z);
  g.rotation.y = VCB.ry;
  return g;
}

function hilton() {
  const g = new THREE.Group();
  const glass = [], stone = [];
  const GL = 0x1f3448, GL2 = 0x28405a, SLAB = 0xaab5bf;
  // Hilton Saigon, as the street photo shows it: a dark blue-grey glass slab whose every floor edge carries a pale projecting slab,
  // the floors stepping sideways in staggered groups so the long faces read as a stack of shifted terraces, and at the top a deep crown
  // of horizontal louvres wider than the shaft.
  const W = 40, D = 21, P = 20, FL = 3.6, TOP = 140;
  glass.push(box(W + 1.5, P - 3, D + 1.5, 0x2c3d4a, 0, P / 2 + 1, 0));
  for (let y = 4; y < P; y += 4) stone.push(box(W + 2.4, 0.4, D + 2.4, 0xe6dfcf, 0, y, 0));
  stone.push(box(W + 3, 1.2, D + 3, 0xe6dfcf, 0, P + 0.2, 0));
  let group = 0;
  for (let y = P + 1; y < TOP - 0.1; y += FL * 4, group++) {
    const h = Math.min(FL * 4, TOP - y), off = (group % 3 - 1) * 1.1, wd = W - (group > 4 ? 2 : 0) - (group > 6 ? 2 : 0);
    glass.push(box(wd, h, D, group % 2 ? GL2 : GL, off, y + h / 2, 0));
    for (let f = 0; f < 4; f++) { const yy = y + (f + 1) * FL - 0.1; if (yy < TOP) stone.push(box(wd + 1.2, 0.16, D + 1.2, SLAB, off, yy, 0)); }
    for (const sx of [-1, 1]) stone.push(box(0.4, h, D + 0.6, 0x5d6b78, off + sx * wd / 2, y + h / 2, 0));
  }
  // the crown: eight deep louvre fins, wider than the shaft, and a lit pale cap
  for (let k = 0; k < 8; k++) stone.push(box(W + 4.2, 0.45, D + 4.2, 0xe3e6e8, 0, TOP + 0.5 + k * 1.5, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) stone.push(box(0.5, 12, 0.5, 0xe3e6e8, sx * (W / 2 + 1.9), TOP + 6, sz * (D / 2 + 1.9)));
  stone.push(box(W + 4.6, 0.9, D + 4.6, 0xf0f2f2, 0, TOP + 12.5, 0), box(W - 12, 2.4, D - 6, 0xcfd3d6, 0, TOP + 14, 0));
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.6 })));
  g.position.set(HILTON.x, 0, HILTON.z);
  g.rotation.y = HILTON.ry;
  return g;
}

// the oval park's centre: round pool, granite base, terracotta pedestal, bronze figure facing east (the river)
function statue() {
  const g = new THREE.Group();
  const st = [], dark = [], bronze = [], hedge = [], urns = [], bushes = [], flowers = [];
  const GRAN = 0x4b4a47, TAN = 0xc9a876, TAN2 = 0xd9c39a, CAP = 0xcdbf9f, RED = 0x7a3b2e;
  // the square: pale brick paving, then two stepped stone-clad terraces with clipped hedge boxes, gaps on the four axes for paths
  // satellite: a HALF-round plaza, radius about 45 m, flat edge on the river side where the statue stands, opening west: concentric arcs of green and pale terraces
  // round a teal stepped pool, radial paved paths, planting beds on the outer ring
  // Street View (Mar 2026 and Jun 2024) at the Trần Hưng Đạo statue: the square is paved in pale rose-grey bricks, a brick axis runs from the road to
  // the statue between two parterres, each a sandstone-coped low wall with a dark rubble face, a clipped hedge box round a lawn, and cream bowls
  // on piers holding round clipped shrubs; cream granite columns, black lamp posts with a flat disc head; conical topiary and a hedge ring on the road side;
  // the statue stands in a shallow round pool with a salmon wall and pink granite coping, on a stepped round dais reached by a brick causeway
  const arc = (r, h, y, color) => { const geo = new THREE.CylinderGeometry(r, r, h, 72, 1, false, Math.PI, Math.PI); geo.translate(0, y, 0); return paint(geo, color); };
  const COPE = 0xd2b48a, RUB = 0x5a5550, CREAM = 0xdcd0b8, HEDGE = 0x2f5f2a, LAWN = 0x6fa23a;
  const wall = (x0, z0, x1, z1) => {   // a low sandstone wall with a rubble face, between two points
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = Math.atan2(-dz, dx), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    st.push(box(len, 0.14, 0.9, COPE, cx, 0.62, cz, ry)); dark.push(box(len, 0.5, 0.7, RUB, cx, 0.3, cz, ry));
  };
  const bowl = (x, z) => {   // a cream bowl on a pier with a clipped round shrub
    st.push(box(0.6, 0.55, 0.6, CREAM, x, 0.9, z), cyl(0.75, 0.3, 0.45, CREAM, x, 1.42, z, 14), cyl(0.77, 0.77, 0.07, 0xc9bda3, x, 1.66, z, 14));
    topiary.push({ x, y: 1.55, z, s: 1.0 });
  };
  const topiary = [], cones = [];
  // two parterres each side of the axis (the avenue runs along -x, 6 m wide); a lawn inside, a hedge box inside the wall
  for (const sz of [-1, 1]) for (const [xa, xb] of [[-17, -29], [-31.5, -40]]) for (const [za, zb] of [[4.2, 15.5], [19, 30]]) {
    const z0 = sz * za, z1 = sz * zb;
    wall(xa, z0, xb, z0); wall(xa, z1, xb, z1); wall(xa, z0, xa, z1); wall(xb, z0, xb, z1);
    hedge.push(box(Math.abs(xb - xa) - 1.6, 0.05, 9.7, LAWN, (xa + xb) / 2, 0.17, (z0 + z1) / 2, 0));
    for (const side of [z0 + sz * 1.3, z1 - sz * 1.3]) hedge.push(box(Math.abs(xb - xa) - 2.4, 0.9, 0.9, HEDGE, (xa + xb) / 2, 0.55, side));
    for (const xe of [xa + (xb < xa ? -1.3 : 1.3), xb - (xb < xa ? -1.3 : 1.3)]) hedge.push(box(0.9, 0.9, 6.6, HEDGE, xe, 0.55, (z0 + z1) / 2));
    for (let t = 0; t <= 3; t++) bowl(xa + (xb - xa) * (t / 3), z0 + sz * 0.1);
    for (let t = 0; t <= 3; t++) bowl(xa + (xb - xa) * (t / 3), z1 - sz * 0.1);
  }
  // cream granite columns with two dark bands, black lamp posts with a flat disc head
  for (const sz of [-1, 1]) for (const x of [-16, -30.5]) { const z = sz * 3.4; st.push(cyl(0.4, 0.45, 3.2, CREAM, x, 1.8, z, 14), cyl(0.5, 0.5, 0.18, 0xc9bda3, x, 3.5, z, 14), cyl(0.46, 0.46, 0.12, 0xb59a6c, x, 1.0, z, 14), cyl(0.46, 0.46, 0.12, 0xb59a6c, x, 2.4, z, 14)); }
  for (const sz of [-1, 1]) for (const x of [-12, -23.5, -35]) { const z = sz * 3.5 - sz * 0.0; dark.push(cyl(0.07, 0.11, 4.6, 0x24282d, x, 2.3, z, 10), cyl(0.5, 0.5, 0.1, 0x24282d, x, 4.7, z, 16), cyl(0.12, 0.12, 0.2, 0x24282d, x, 4.5, z, 8)); st.push(cyl(0.42, 0.42, 0.05, 0xfff3cf, x, 4.62, z, 16)); }
  // hedge ring on the road side (the satellite shows the curve), conical topiary at its inner edge and in two flower beds
  for (let k = -9; k <= 9; k++) { const a = k * 0.17, r = 42.2; bushes.push({ x: -Math.cos(a) * r, y: 0.04, z: Math.sin(a) * r, s: 0.7, ry: k }); if (k % 2) cones.push({ x: -Math.cos(a) * 38.5, z: Math.sin(a) * 38.5 }); }
  for (const c of cones) hedge.push(cyl(0.05, 0.85, 2.3, 0x2c6a2a, c.x, 1.25, c.z, 10));
  for (let k = -12; k <= 12; k++) { const a = k * 0.125; if (Math.abs(k) < 2) continue; hedge.push(box(5.6, 0.55, 1.6, k % 3 ? 0x3d7a2e : 0x4a8a34, -Math.cos(a) * 44, 0.3, Math.sin(a) * 44, Math.atan2(-Math.cos(a), Math.sin(a)) + Math.PI / 2)); }
  // the pool: salmon wall, pink granite coping, olive water, a brick causeway on the axis
  const poolWall = new THREE.Mesh(new THREE.CylinderGeometry(17.5, 17.5, 0.5, 64, 1, true, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc98a6a, roughness: 0.85, side: THREE.DoubleSide }));
  poolWall.position.y = 0.25;
  const poolCope = new THREE.Mesh(new THREE.RingGeometry(17.0, 18.3, 64, 1, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd8b49a, roughness: 0.7 }));
  poolCope.rotation.x = -Math.PI / 2; poolCope.position.y = 0.52;
  const poolWater = new THREE.Mesh(new THREE.CircleGeometry(17.1, 64, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x7fa58c, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.88 }));
  poolWater.rotation.x = -Math.PI / 2; poolWater.position.y = 0.38;
  const poolFloor = new THREE.Mesh(new THREE.CircleGeometry(17.1, 64, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a7d5c, roughness: 1 }));
  poolFloor.rotation.x = -Math.PI / 2; poolFloor.position.y = 0.07;
  g.add(poolWall, poolCope, poolWater, poolFloor);
  st.push(box(10.5, 0.14, 0.9, COPE, -13.5, 0.62, 3.2), box(10.5, 0.14, 0.9, COPE, -13.5, 0.62, -3.2));
  const paving = new THREE.MeshStandardMaterial({ roughness: 0.92, map: canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#9c8478'; c.fillRect(0, 0, w, h);
    const rr = rng(5);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const o = (y % 2) * 16, tone = 150 + Math.floor(rr() * 40);
      c.fillStyle = `rgb(${tone + 22},${tone - 10},${tone - 22})`; c.fillRect(x * 32 + o + 1, y * 16 + 1, 30, 14);
    }
  }) });
  paving.map.repeat.set(45, 45);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(45, 72, Math.PI / 2, Math.PI), paving);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.12;
  g.add(floor);
  const cause = new THREE.Mesh(new THREE.BoxGeometry(11, 0.5, 6), paving);
  cause.position.set(-13.5, 0.27, 0); g.add(cause);
  // a round stepped dais (six treads), the granite plinth, the tall sandstone shaft with two recessed red panels a face, joint lines every course, a banded cap
  for (let k = 0; k < 6; k++) dark.push(cyl(9.0 - k * 0.55, 9.0 - k * 0.55 + 0.05, 0.25, k % 2 ? 0xb9a88a : 0xcbb79a, 0, 0.13 + k * 0.25, 0, 40));
  dark.push(box(6.2, 2.1, 6.2, GRAN, 0, 2.55, 0));
  for (let y = 4.9; y < 11.3; y += 0.95) st.push(box(4.46, 0.05, 4.46, 0xa88c5e, 0, y, 0));
  // the offerings at the west face: a bronze incense burner on three legs with yellow and purple chrysanthemums, orchids in vases, cycad and aloe in glazed pots
  {
    const bz = 0x6b5632;
    bronze.push(cyl(0.5, 0.35, 0.7, bz, -4.2, 2.0, 0, 14), cyl(0.58, 0.58, 0.07, bz, -4.2, 2.4, 0, 14), ...[0, 2.1, 4.2].map((a) => cyl(0.07, 0.04, 0.5, bz, -4.2 + Math.cos(a) * 0.3, 1.65, Math.sin(a) * 0.3, 6)));
    for (const z of [-1.1, 1.1]) { st.push(cyl(0.13, 0.17, 0.7, 0x6a3f33, -4.2, 1.85, z, 8)); flowers.push({ x: -4.2, y: 2.3, z, s: 0.34, c: z < 0 ? 0xe9c43a : 0xb58ac8 }); }
    for (const z of [-2.0, 2.0]) { st.push(cyl(0.2, 0.15, 0.65, 0xeeeeee, -4.6, 1.82, z, 8)); flowers.push({ x: -4.6, y: 2.3, z, s: 0.36, c: z < 0 ? 0xf0e4f4 : 0xd9a6d6 }); }
    for (const z of [-3.4, 3.4]) { st.push(cyl(0.7, 0.42, 0.55, 0x8e9fb6, -4.4, 1.78, z, 12), cyl(0.12, 0.16, 0.8, 0x4a3b2c, -4.4, 2.4, z, 8)); for (let q = 0; q < 8; q++) { const a = q * 0.785; bronze.push(rod(v3(-4.4, 2.8, z), v3(-4.4 + Math.cos(a) * 1.0, 2.9 + (q % 2) * 0.25, z + Math.sin(a) * 1.0), 0.07, 0.015, 0x2f6a2e, 4)); } }
    for (const z of [-5.2, 5.2]) { st.push(cyl(0.45, 0.4, 0.6, 0xcfcfc8, -4.6, 1.8, z, 8)); flowers.push({ x: -4.6, y: 2.3, z, s: 0.5, c: 0xc8a62a }); }
  }
  st.push(box(5.4, 0.4, 5.4, TAN2, 0, 3.8, 0), box(4.4, 7.6, 4.4, TAN, 0, 7.7, 0), box(4.9, 2.8, 4.9, 0xc99a45, 0, 12.9, 0), box(5.1, 0.25, 5.1, 0xb08a5a, 0, 11.45, 0), box(5.0, 0.5, 5.0, TAN2, 0, 14.3, 0), box(5.4, 0.35, 5.4, 0xb08a5a, 0, 14.75, 0));
  // two bronze relief panels on every face (Street View: framed, red-brown, crowded with small figures, banners and spears), about 1.7 x 2.4 m
  const relief = canvasTexture(256, 384, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a523d'); gr.addColorStop(1, '#6f3d2e'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const rr = rng(31);
    for (let k = 0; k < 34; k++) {
      const x = 20 + rr() * 216, y = 50 + rr() * 300, s = 0.7 + rr() * 0.9;
      c.fillStyle = rr() < 0.5 ? '#b27853' : '#9a6244'; c.beginPath(); c.ellipse(x, y - 24 * s, 7 * s, 8 * s, 0, 0, 6.3); c.fill();
      c.fillRect(x - 8 * s, y - 15 * s, 16 * s, 34 * s); c.fillStyle = '#5a2f23'; c.fillRect(x - 9 * s, y + 18 * s, 18 * s, 4 * s);
      if (rr() < 0.4) { c.strokeStyle = '#c2906a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x + 10 * s, y + 30 * s); c.lineTo(x + 18 * s, y - 60 * s); c.stroke(); }
    }
    c.strokeStyle = '#4a2218'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
  }, { repeat: false });
  const reliefMat = new THREE.MeshStandardMaterial({ map: relief, roughness: 0.55, metalness: 0.35 });
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    for (const o of [-1.05, 1.05]) {
      const px = c * 2.23 - s * o, pz = s * 2.23 + c * o;
      st.push(box(Math.abs(c) > 0.5 ? 0.08 : 1.95, 2.65, Math.abs(c) > 0.5 ? 1.95 : 0.08, 0xb08a5a, c * 2.2 - s * o, 7.0, s * 2.2 + c * o));
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.4), reliefMat); pl.rotation.y = Math.atan2(c, s); pl.position.set(c * 2.255 - s * o, 7.0, s * 2.255 + c * o); g.add(pl);
    }
  }
  const lettering = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, map: canvasTexture(512, 256, (c, w, h) => { c.fillStyle = '#f4f1e8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Arial, sans-serif'; c.fillText('ĐỨC THÁNH', w / 2, h * 0.28); c.font = '700 58px Arial, sans-serif'; c.fillText('TRẦN HƯNG ĐẠO', w / 2, h * 0.64); }, { repeat: false }) });
  for (let f = 0; f < 4; f++) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.25), lettering); pl.rotation.y = -f * Math.PI / 2 + Math.PI / 2; pl.position.set(Math.cos(f * Math.PI / 2) * 2.47, 12.9, Math.sin(f * Math.PI / 2) * 2.47); g.add(pl); }
  // the figure (about 5.6 m) after the photos: a long layered coat over armour, wide stance, the right arm thrust out over the river (+x) with a pointing finger,
  // the left hand on the hilt of a sheathed sword at the hip, a pointed helmet with ear flaps, a long beard, tall boots
  const B = 0x4f4430, B2 = 0x65563c, B3 = 0x3d3324, HI = 0x8a7650, y0 = 15.1;
  bronze.push(cyl(1.95, 2.05, 0.3, B3, 0, y0 + 0.15, 0, 24));                                                                                                  // base slab
  const limb = (a, b, r0, r1, col, seg = 10) => bronze.push(rod(a, b, r0, r1, col, seg), ball(r1, col, b.x, b.y, b.z, 1));
  // legs: the front leg (right, toward the river) straight, the rear leg bent; boots with cuffs and rounded toes
  limb(v3(0.35, y0 + 2.4, -0.5), v3(0.75, y0 + 1.3, -0.52), 0.34, 0.26, B2); limb(v3(0.75, y0 + 1.3, -0.52), v3(1.05, y0 + 0.5, -0.5), 0.27, 0.24, B3);
  limb(v3(-0.2, y0 + 2.4, 0.5), v3(-0.45, y0 + 1.4, 0.55), 0.33, 0.26, B2); limb(v3(-0.45, y0 + 1.4, 0.55), v3(-0.95, y0 + 0.5, 0.55), 0.27, 0.24, B3);
  for (const [x, z, d] of [[1.05, -0.5, 1], [-0.95, 0.55, 1]]) bronze.push(cyl(0.3, 0.27, 0.35, B3, x, y0 + 0.75, z, 12), rod(v3(x, y0 + 0.3, z), v3(x + 0.7 * d, y0 + 0.24, z), 0.25, 0.2, B3, 10), ball(0.21, B3, x + 0.75, y0 + 0.24, z, 1));
  // the coat: a flared skirt with pleats and a hem band, a front panel, split tails behind
  bronze.push(cyl(0.74, 1.12, 1.9, B2, 0, y0 + 2.45, 0, 20), cyl(1.14, 1.16, 0.16, B3, 0, y0 + 1.55, 0, 20));
  for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6; bronze.push(rod(v3(Math.cos(a) * 0.86, y0 + 3.3, Math.sin(a) * 0.86), v3(Math.cos(a) * 1.14, y0 + 1.6, Math.sin(a) * 1.14), 0.04, 0.05, B3, 4)); }
  bronze.push(box(0.12, 1.7, 0.7, HI, 1.3, y0 + 2.45, 0, 0, 0, -0.28), box(0.25, 2.3, 1.5, B3, -1.15, y0 + 2.45, 0, 0, 0, 0.2));
  // armour: a layered cuirass, a belt with a round clasp, a gorget, three-tier shoulder guards
  bronze.push(cyl(0.74, 0.7, 1.55, B, 0, y0 + 3.75, 0, 20), cyl(0.76, 0.76, 0.17, B3, 0, y0 + 3.0, 0, 20), cyl(0.26, 0.26, 0.07, HI, 0.86, y0 + 3.0, 0, 14, 0, 0, Math.PI / 2), cyl(0.62, 0.8, 0.3, HI, 0, y0 + 4.55, 0, 18));
  for (let t = 0; t < 4; t++) bronze.push(cyl(0.9 - t * 0.02, 0.9, 0.12, t % 2 ? HI : B2, 0, y0 + 3.25 + t * 0.34, 0, 20));
  bronze.push(ball(0.3, HI, 0.82, y0 + 3.85, 0, 1), ball(0.24, HI, 0.82, y0 + 4.2, 0.3, 1), ball(0.24, HI, 0.82, y0 + 4.2, -0.3, 1));                              // chest studs
  for (const sz of [-1, 1]) for (let t = 0; t < 3; t++) bronze.push(ball(0.55 - t * 0.04, t % 2 ? B : HI, 0, y0 + 4.35 - t * 0.2, sz * (1.0 + t * 0.12), 1, 1.1, 0.5, 1.2));
  // head: face, nose and brow, a long pointed beard, the helmet with rim, ear flaps, a spike and a short plume
  bronze.push(ball(0.38, B2, 0.1, y0 + 5.0, 0, 2, 1, 1.12, 0.95), ball(0.09, B2, 0.45, y0 + 4.97, 0, 1), box(0.1, 0.07, 0.5, B3, 0.4, y0 + 5.14, 0),
    cyl(0.02, 0.26, 0.85, B3, 0.4, y0 + 4.5, 0, 10, 0, 0, 0.18), cyl(0.5, 0.52, 0.17, HI, 0.1, y0 + 5.27, 0, 18), cyl(0.04, 0.42, 0.7, B, 0.1, y0 + 5.65, 0, 18), cyl(0.02, 0.05, 0.3, HI, 0.1, y0 + 6.15, 0, 8),
    box(0.1, 0.6, 0.36, B3, 0.04, y0 + 4.85, 0.46, 0, 0, 0.12), box(0.1, 0.6, 0.36, B3, 0.04, y0 + 4.85, -0.46, 0, 0, -0.12), box(0.1, 0.5, 0.3, HI, -0.4, y0 + 5.45, 0, 0, 0, 0.3));
  // right arm: a wide bell sleeve, the forearm out over the river, the hand with the first finger pointing
  limb(v3(0, y0 + 4.3, -1.0), v3(0.9, y0 + 4.4, -1.5), 0.3, 0.26, B2); bronze.push(rod(v3(0.9, y0 + 4.4, -1.5), v3(2.2, y0 + 4.6, -1.68), 0.24, 0.17, B, 10), cyl(0.17, 0.34, 0.55, HI, 2.0, y0 + 4.57, -1.66, 14, 0, 0, -1.4));
  bronze.push(ball(0.2, B2, 2.45, y0 + 4.63, -1.7, 1, 1.2, 0.9, 0.9), rod(v3(2.5, y0 + 4.66, -1.7), v3(3.2, y0 + 4.74, -1.72), 0.05, 0.035, B2, 6), rod(v3(2.5, y0 + 4.6, -1.66), v3(2.8, y0 + 4.55, -1.64), 0.045, 0.04, B2, 6));
  // left arm bent to the sword: the hand grips a hilt with a wrapped grip, a guard and a round pommel; the scabbard runs down and back
  limb(v3(0, y0 + 4.3, 1.0), v3(0.2, y0 + 3.3, 1.45), 0.28, 0.23, B2); limb(v3(0.2, y0 + 3.3, 1.45), v3(0.62, y0 + 2.95, 0.8), 0.23, 0.18, B, 8); bronze.push(ball(0.2, B2, 0.66, y0 + 2.93, 0.75, 1));
  bronze.push(rod(v3(0.6, y0 + 3.4, 0.7), v3(0.62, y0 + 2.85, 0.76), 0.07, 0.07, B3, 8), box(0.1, 0.1, 0.6, HI, 0.62, y0 + 2.8, 0.74), ball(0.08, HI, 0.6, y0 + 3.5, 0.7, 1),
    rod(v3(0.62, y0 + 2.75, 0.76), v3(-1.7, y0 + 0.75, 1.35), 0.1, 0.085, 0x6a6a55, 8), cyl(0.12, 0.12, 0.16, HI, 0.2, y0 + 2.45, 0.88, 10, 0, 0, 0.7), cyl(0.12, 0.12, 0.16, HI, -0.9, y0 + 1.6, 1.1, 10, 0, 0, 0.7), ball(0.11, HI, -1.7, y0 + 0.75, 1.35, 1));
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.75 })), mesh(merge(dark.map(clean)), std({ roughness: 0.9 })), mesh(merge(hedge.map(clean)), std({ roughness: 1 })), mesh(merge(bronze.map(clean)), std({ roughness: 0.45, metalness: 0.45 })));
  g.add(instances(shrub(77, [0x3f8a2a, 0x58a522]), leafMaterial, bushes));
  // Glass House layers: mown tufts and flower drifts on the lawns and in the beds, young trees held by steel tripods (Street View), no bare floor
  {
    const pr = rng(88), tufts = [], reds = [], pinks = [], oranges = [], trees = [], stakes = [];
    for (const sz of [-1, 1]) for (const [xa, xb] of [[-17, -29], [-31.5, -40]]) {
      const x0 = Math.min(xa, xb) + 1.6, x1 = Math.max(xa, xb) - 1.6, z0 = sz * 4.2 + sz * 2.2, z1 = sz * 15.5 - sz * 2.2;
      for (let k = 0; k < 46; k++) tufts.push({ x: x0 + pr() * (x1 - x0), y: 0.18, z: Math.min(z0, z1) + pr() * Math.abs(z1 - z0), ry: pr() * 6.3, s: 0.5 + pr() * 0.4 });
      trees.push({ x: (xa + xb) / 2 + (pr() - 0.5) * 2, z: (z0 + z1) / 2, s: 0.7, ry: pr() * 6 });
    }
    for (const t of trees) for (let q = 0; q < 3; q++) { const a = q * 2.09 + 0.4; stakes.push(rod(v3(t.x + Math.cos(a) * 1.0, 0.2, t.z + Math.sin(a) * 1.0), v3(t.x + Math.cos(a) * 0.12, 2.9, t.z + Math.sin(a) * 0.12), 0.035, 0.03, 0x8e959a, 6)); }
    for (const t of trees) stakes.push(cyl(0.34, 0.34, 0.05, 0x8e959a, t.x, 1.6, t.z, 12));
    // the road-side flower beds: red, pink and orange drifts in front of the hedge ring and at the two bed boxes
    for (let k = -11; k <= 11; k++) { if (Math.abs(k) < 2) continue; const a = k * 0.125 + (pr() - 0.5) * 0.04, r = 41 + pr() * 1.2; (k % 3 === 0 ? pinks : k % 3 ? reds : oranges).push({ x: -Math.cos(a) * r, y: 0.2, z: Math.sin(a) * r, ry: pr() * 6, s: 0.9 + pr() * 0.4 }); }
    g.add(instances(grassTuft(51), grassMaterial, tufts, false));
    [[0xe8506a, reds], [0xff9ac0, pinks], [0xf59a2f, oranges]].forEach(([c, arr], i) => { if (arr.length) g.add(instances(flowerClump(71 + i, c), leafMaterial, arr, false)); });
    g.add(plant(youngTree(63), trees));
    if (stakes.length) g.add(mesh(merge(stakes.map(clean)), std({ roughness: 0.4, metalness: 0.6 })));
  }
  // round clipped shrubs in the bowls, and the flower heads of the offerings
  const ballGeo = paint(new THREE.SphereGeometry(0.5, 14, 10), 0xffffff);
  g.add(instances(paint(new THREE.SphereGeometry(0.78, 14, 10), 0x3c7d2c), std({ roughness: 0.95 }), topiary.map((t) => ({ x: t.x, y: t.y + 0.5, z: t.z, s: 0.85, sy: 0.95 }))));
  const fl = flowers.map((f) => ({ x: f.x, y: f.y, z: f.z, s: f.s, color: f.c }));
  if (fl.length) g.add(instances(ballGeo, std({ roughness: 0.8 }), fl));
  g.position.set(STATUE.x, 0.14, STATUE.z);
  return g;
}

// a modern hotel or office tower: stone podium, glass shaft in a wall colour, bands, corner posts, a stepped crown
function tower({ x, z, ry }, { w, d, h, wall, glass: gc, band, podium = 12, crown = 6, post }) {
  const g = new THREE.Group();
  const gl = [], st = [];
  st.push(box(w + 3, podium, d + 3, band, 0, podium / 2, 0), box(w + 3.6, 0.8, d + 3.6, 0xf1ece0, 0, podium + 0.2, 0));
  for (let a = -w / 2 - 1; a <= w / 2 + 1; a += 4.2) for (const sz of [-1, 1]) st.push(box(1.0, podium, 1.0, 0xe9e1d0, a, podium / 2, sz * (d / 2 + 1.5)));
  gl.push(box(w + 1.6, podium - 3, d + 1.6, 0x3a4a52, 0, podium / 2 + 1, 0));
  // podium fronts: a glazed ground-floor shopfront under a projecting canopy, a string course, then an upper glazed band between the pilasters
  const face = [[0, 1, w + 2.6, 0.1], [0, -1, w + 2.6, 0.1], [1, 0, 0.1, d + 2.6], [-1, 0, 0.1, d + 2.6]];
  for (const [fx, fz, sx, sz] of face) {
    const px = fx * (w / 2 + 1.55), pz = fz * (d / 2 + 1.55);
    gl.push(box(sx, 4.0, sz, 0x3a4a52, px, 2.6, pz), box(sx, 3.4, sz, 0x4a6676, px, 8.5, pz));
  }
  st.push(box(w + 4.8, 0.28, d + 4.8, 0xd8d0be, 0, 4.9, 0), box(w + 3.8, 0.45, d + 3.8, 0xf1ece0, 0, 6.5, 0), box(w + 3.8, 0.35, d + 3.8, 0xf1ece0, 0, 10.6, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(0.9, 4.8, 0.9, 0xe9e1d0, sx * (w / 2 + 1.5), 2.4, sz * (d / 2 + 1.5)));
  gl.push(box(w, h - podium, d, wall, 0, podium + (h - podium) / 2, 0));
  for (let y = podium + 9; y < h - 4; y += 9) st.push(box(w + 0.5, 0.5, d + 0.5, band, 0, y, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) st.push(box(1.1, h - podium, 1.1, post ?? band, sx * (w / 2), podium + (h - podium) / 2, sz * (d / 2)));
  // dark glass strips up the middle of each long face, like the photo's glazed bands
  for (const sz of [-1, 1]) gl.push(box(w * 0.26, h - podium - 6, 0.25, gc, 0, podium + (h - podium) / 2, sz * (d / 2 + 0.1)));
  for (const sx of [-1, 1]) gl.push(box(0.25, h - podium - 6, d * 0.26, gc, sx * (w / 2 + 0.1), podium + (h - podium) / 2, 0));
  st.push(box(w + 1.2, 1.2, d + 1.2, band, 0, h + 0.1, 0), box(w - 4, crown * 0.6, d - 4, wall, 0, h + 0.7 + crown * 0.3, 0), box(w - 7, crown * 0.4, d - 7, band, 0, h + 0.7 + crown * 0.8, 0), cyl(0.15, 0.3, 12, 0xcfd3d6, 0, h + crown + 6.5, 0, 6));
  g.add(mesh(merge(gl.map(clean)), glassMaterial()), mesh(merge(st.map(clean)), std({ roughness: 0.7 })));
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// a colonial hotel: a long cream block of five-to-seven floors with arched window rows, balcony bands, a cornice, a red-tile hip roof and a central tower
function colonial({ x, z, ry }, { w, d, floors, wall = 0xe9d8a8, roof = 0xb5522e }) {
  const g = new THREE.Group();
  const gl = [], st = [], F = 4.4, h = floors * F;
  st.push(box(w, h, d, wall, 0, h / 2, 0));
  for (let y = F; y < h; y += F) st.push(box(w + 0.6, 0.3, d + 0.6, 0xf3ead2, 0, y, 0));
  // tall windows with white frames and arched heads, one per bay per floor on both long faces, shuttered on the end faces
  const bays = Math.round(w / 4.4), pitch = w / bays;
  for (let f = 0; f < floors; f++) {
    const y = f * F + (f === 0 ? 2.5 : 2.3), wh = f === 0 ? 3.4 : 2.7;
    for (let i = 0; i < bays; i++) for (const sz of [-1, 1]) {
      const wx = -w / 2 + (i + 0.5) * pitch, wz = sz * (d / 2 + 0.06);
      st.push(box(1.9, wh + 0.5, 0.08, 0xf6eed8, wx, y, wz), box(1.5, wh, 0.1, 0x2b3a44, wx, y, wz + sz * 0.03), cyl(0.95, 0.95, 0.1, 0x2b3a44, wx, y + wh / 2, wz + sz * 0.03, 14, Math.PI / 2, 0, 0), box(0.06, wh, 0.12, 0xf6eed8, wx, y, wz + sz * 0.05));
      if (f > 0) st.push(box(2.1, 0.12, 0.5, 0xf6eed8, wx, y - wh / 2 - 0.2, wz + sz * 0.2));
    }
  }
  for (let i = 0; i <= Math.round(w / 4.4); i++) for (const sz of [-1, 1]) st.push(box(0.8, h, 0.7, 0xf3ead2, -w / 2 + i * (w / Math.round(w / 4.4)), h / 2, sz * (d / 2 + 0.1)));
  for (let y = 2 * F; y < h; y += 2 * F) for (const sz of [-1, 1]) st.push(box(w + 1.2, 0.2, 1.4, 0xf3ead2, 0, y - 1.4, sz * (d / 2 + 0.6)), box(w + 1.2, 0.9, 0.12, 0xf3ead2, 0, y - 0.8, sz * (d / 2 + 1.2)));
  st.push(box(w + 1.6, 1.0, d + 1.6, 0xf6eed8, 0, h + 0.1, 0), box(w + 2.4, 0.5, d + 2.4, 0xd8c48a, 0, h - 0.3, 0));
  // hip roof, a gabled central tower with a small dome
  st.push(cyl(0.01, 1, 1, roof, 0, 0, 0, 4));   // placeholder keeps merge happy if the roof is skipped
  const RH = 4.5, rf = cyl(Math.max(0.1, d * 0.12), (d + 1.2) * 0.72, RH, roof, 0, h + 1 + RH / 2, 0, 4, 0, 0, Math.PI / 4);
  rf.scale(w / d * 0.75 + 0.55, 1, 1);
  st.push(rf, box(11, 6, d + 3, wall, 0, h + 3, 0), box(12, 0.8, d + 3.8, 0xf6eed8, 0, h + 6.2, 0), cyl(0.2, 3.4, 4, roof, 0, h + 8.4, 0, 8), ball(0.8, 0xd8c48a, 0, h + 10.8, 0, 2));
  g.add(mesh(merge(st.map(clean)), std({ roughness: 0.75 })));
  void gl;
  g.position.set(x, 0, z); g.rotation.y = ry;
  return g;
}

// Bitexco Financial Tower: 262 m, 68 floors, a glass lotus bud that swells then narrows to a slim lantern, with the helipad disc cantilevered
// from the 50th floor on three braces, a stone-and-glass podium with a sloped glass entrance, and pale ribs curving up the glass
function bitexco() {
  const g = new THREE.Group();
  const glass = [], stone = [], steel = [], lights = [];
  const GL = 0x2f5072, PALE = 0xdfe6ea, DARK = 0x16222f;
  // body: a round dark-glass bud that swells then tapers to the stem under the helipad (about y 188)
  const prof = [[20, 9], [22, 30], [22.6, 64], [21.4, 104], [18.8, 144], [15.6, 170], [12.6, 188]];
  const R = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][1]) return prof[i][0] + (prof[i + 1][0] - prof[i][0]) * Math.max(0, y - prof[i][1]) / (prof[i + 1][1] - prof[i][1]); return 12.6; };
  glass.push(paint(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56), GL));
  // the petal: above the stem only the back half continues, a leaning blade that narrows to a sharp tip, closed by a flat slanted front face
  const NY = 22, NA = 14, A0 = Math.PI * 0.56, A1 = Math.PI * 1.44, YB = 150, YT = 262, pos = [];
  const bp = (i, j) => { const t = j / NY, y = YB + (YT - YB) * t, r = (R(y) + 0.5) * (1 - 0.9 * Math.pow(t, 1.8)) + 0.2, a = A0 + (A1 - A0) * i / NA, cx = -4.5 * t * t; return [cx + Math.cos(a) * r, y, Math.sin(a) * r]; };
  const bl = [];
  const quad = (p, q, r2, s) => bl.push(...p, ...q, ...r2, ...q, ...s, ...r2);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NA; i++) quad(bp(i, j), bp(i + 1, j), bp(i, j + 1), bp(i + 1, j + 1));
    quad(bp(0, j), bp(NA, j), bp(0, j + 1), bp(NA, j + 1));
  }
  const bladeG = new THREE.BufferGeometry(); bladeG.setAttribute('position', new THREE.Float32BufferAttribute(bl, 3)); bladeG.computeVertexNormals();
  glass.push(paint(bladeG, 0x5d8fbd));
  // the spiral seam: a dark groove winding up from low on the left to the stem, with a pale lip beside it
  let prev = null;
  for (let k = 0; k <= 40; k++) {
    const t = k / 40, y = 40 + 140 * t, a = Math.PI * (1.15 - 1.5 * Math.pow(t, 0.8)), r = R(y) + 0.35, p = v3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (prev) { steel.push(rod(prev, p, 0.34, 0.34, DARK, 5)); } prev = p;
  }
  // fine horizontal fins every few metres, like the real ribbed curtain wall
  for (let y = 14; y < 188; y += 3.6) stone.push(cyl(R(y) + 0.18, R(y) + 0.18, 0.14, 0x8fb0c8, 0, y, 0, 48));
  // (the blade is a smooth half-shell; no round fins above the stem)
  // podium: grey metal-panel mall with a dark glass band and a sloped glass entrance on the river side
  stone.push(box(52, 9, 40, 0xb9bfc4, 0, 4.5, 0), box(53, 0.8, 41, 0xdde1e4, 0, 9.2, 0), box(14, 6, 0.3, 0x3a4652, 24, 12, 0));
  glass.push(box(52.4, 4.6, 40.4, 0x2c3b48, 0, 3.4, 0));
  const wedge = box(14, 0.5, 18, 0x9fc4d4, 0, 0, 0); wedge.rotateZ(0.5).translate(30, 5.4, 0);
  glass.push(wedge);
  for (const z of [-8, 0, 8]) steel.push(rod(v3(24, 0, z), v3(35, 8, z), 0.3, 0.25, PALE, 6));
  // the mall's angular upper roof: a dark glass prism with a tilted louvred metal canopy leaning over it, as in the street photo
  glass.push(box(11, 7, 12, 0x2c3b48, 21, 13.2, -12));
  const canopy = box(15, 0.5, 15, 0x59646e, 0, 0, 0); canopy.rotateZ(-0.26).translate(22, 17.8, -12); stone.push(canopy);
  for (let k = -6; k <= 6; k++) { const f = box(0.14, 0.14, 14.6, 0x8d98a2, 0, 0, 0); f.rotateZ(-0.26).translate(22 + k * 1.15, 18.15 - k * 0.3, -12); steel.push(f); }
  glass.push(box(11, 6, 12, 0x2c3b48, 21, 12.2, 12)); const c2 = box(15, 0.5, 15, 0x59646e, 0, 0, 0); c2.rotateZ(0.2).translate(21, 16.4, 12); stone.push(c2);
  // the helipad: a wide round disc cantilevered from the stem at about 190 m, with a flared underside, a yellow ring and an H
  const HY = 190, HX = 17;
  stone.push(cyl(11.6, 11.6, 0.55, 0xdfe3e5, HX, HY, 0, 40), cyl(11.9, 11.9, 0.3, 0x8d959c, HX, HY - 0.35, 0, 40), cyl(9.2, 9.2, 0.06, 0xf2c230, HX, HY + 0.31, 0, 40), cyl(8.7, 8.7, 0.08, 0xdfe3e5, HX, HY + 0.33, 0, 40), cyl(12.2, 4.0, 5.2, 0xc9d0d5, HX - 1.5, HY - 3.0, 0, 28));
  stone.push(box(0.8, 0.05, 5.6, 0xf2f2ee, HX - 1.4, HY + 0.4, 0), box(0.8, 0.05, 5.6, 0xf2f2ee, HX + 1.4, HY + 0.4, 0), box(0.6, 0.05, 2.8, 0xf2f2ee, HX, HY + 0.41, 0, Math.PI / 2));
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; lights.push(box(0.4, 0.2, 0.4, 0xfff0d0, HX + Math.cos(a) * 11.2, HY + 0.4, Math.sin(a) * 11.2)); }
  steel.push(cyl(0.1, 0.1, 5, 0xcfd3d6, HX + 10, HY + 2.5, 3, 6), box(0.05, 0.9, 1.4, 0xd8352b, HX + 10, HY + 4.6, 3.8));
  steel.push(cyl(0.12, 0.45, 12, 0xcfd3d6, -4.5, 268, 0, 8));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xff3b30 }), 0xff2a20, 2.6));
  beacon.position.set(-4.5, 274.6, 0);
  g.add(mesh(merge(glass.map(clean)), glassMaterial()), mesh(merge(stone.map(clean)), std({ roughness: 0.55, metalness: 0.2 })), mesh(merge(steel.map(clean)), std({ roughness: 0.4, metalness: 0.2 })), new THREE.Mesh(merge(lights.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffe2a8, 1.6)), beacon);
  g.position.set(BITEXCO.x, 0, BITEXCO.z);
  g.rotation.y = 0.2;
  return g;
}

export function circleTowers() {
  const g = new THREE.Group();
  g.add(vietcombank(), hilton(), statue(), bitexco());
  g.add(tower(OTHERS.renaissance, { w: 33, d: 26, h: 80, wall: 0xd9b9a0, glass: 0x4a6676, band: 0xe8d8c4, podium: 12 }));
  g.add(tower(OTHERS.melinh, { w: 34, d: 34, h: 104, wall: 0x8a3b2f, glass: 0x4f8a8c, band: 0xc9b9a4, podium: 14, crown: 10, post: 0x6e2c22 }));
  g.add(tower(OTHERS.times, { w: 38, d: 30, h: 165, wall: 0x6a7f92, glass: 0x34526a, band: 0xd8dde0, podium: 16, crown: 12 }));
  g.add(colonial(OTHERS.grand, { w: 56, d: 15, floors: 7, wall: 0xe6d6ac }));
  g.add(colonial(OTHERS.majestic, { w: 52, d: 15, floors: 7, wall: 0xf0e2b8, roof: 0xa84a2a }));
  return g;
}
