// The block behind the Ton Duc Thang Museum. The map has its footprints but no heights, and the generic code had made two glass towers of
// 74-79 m out of low plots, with bare paving between them. On the Google satellite view (December 2026) the block is packed: the museum's
// own back building with a flat brown roof, a market hall with a wide blue metal roof against it, a red-roofed block to the south, and
// narrow houses side by side out to Thi Sách street. Plots of those four: the map. The narrow houses (sizes, fronts, colours): my own design.
// Local frame of tdtrow.js (x to the river, z down the road).
import { ROW } from './d1Frames.js';
import * as THREE from 'three';
import { box, cyl, merge, mesh, inside, instances, rng, paint, canvasTexture } from './kit.js';
import { shrub, leafMaterial } from './plants.js';
import { HILTON_BACK, CORNER } from './squareBack.js';
import { glowAtNight } from './paint.js';

const C = Math.cos(ROW.ry), S = Math.sin(ROW.ry);
const local = (X, Z) => [(X - ROW.x) * C - (Z - ROW.z) * S, (X - ROW.x) * S + (Z - ROW.z) * C];
const world = ([x, z]) => [ROW.x + x * C + z * S, ROW.z - x * S + z * C];
// the ground the houses may use: off the streets by a footway, off the museum's drive
const NORTH = [[-57, 127], [-104, 127], [-112, 131.5], [-200, 86], [-200, 160.9], [-130.5, 199.5], [-119, 209.5], [-104, 204], [-57, 204]];
const SOUTHB = [[-62, 207], [-119, 209.5], [-103, 231.2], [-64, 285.6], [-62, 285.6]];
const WEST = [[-146.2, 211.4], [-160.5, 243], [-200, 225], [-200, 182]];   // across Thi Sách street
const FRONT = [[-50, 151], [-64.4, 151], [-64.4, 190], [-50, 190]], MUSEUM = [[-64.2, 160], [-87, 160.8], [-87, 189.6], [-64.2, 188.6]], HALL = [[-101.6, 146.2], [-84.2, 155.7], [-95.6, 176.4], [-113, 166.9]];
const RED = [[-98.6, 236], [-78.4, 222.3], [-60.8, 248.2], [-81, 261.8]], SMALL = [[-60.7, 208.2], [-60.5, 218.7], [-74.2, 228.2], [-79.2, 221]];
const PLOTS = [FRONT, MUSEUM, HALL, RED, SMALL];   // FRONT: the museum itself (landmark.js)
// ---- the blocks west of the statue square: between Mạc Thị Bưởi, Đồng Khởi, Hồ Huấn Nghiệp and the Hilton, and across Mạc Thị Bưởi as far as
// Đông Du (satellite: packed with narrow low houses; there were loose blocks on bare paving). Street lines from the map, world metres. ----
const lane = (...q) => q.map(([x, z]) => local(x, z));
const SQ_A = lane([-565, 565], [-529, 599], [-488, 637], [-449, 607], [-435, 596], [-420, 585], [-420, 513], [-435, 512], [-510, 506]), SQ_C = lane([-435, 426], [-565, 565], [-608, 525], [-578, 491], [-567, 479], [-525, 431], [-510, 414], [-482, 383]);
// the south side of Đồng Khởi as far as the mapped blocks, and the corner beside Vietcombank Tower
const SQ_D = lane([-565, 565], [-529, 599], [-488, 637], [-540, 700], [-632, 636]), SQ_T = lane([-510, 506], [-462, 455], [-447, 511]);
const SQ_KEEP = [[lane(...HILTON_BACK), 2.2], [lane(...CORNER), 1.5], [lane([-451, 455], [-462.5, 480], [-457, 500], [-415, 500]), 2.5], [lane(...[[-568.9, 656.5], [-567.1, 658.1], [-576.9, 669.3], [-593.7, 654.7], [-597.2, 651.5], [-587.3, 640.5], [-583.9, 643.5], [-581.1, 645.9], [-569.7, 633.2], [-559.2, 642.5], [-557.6, 644.0]]), 2.5], [lane(...[[-530.9, 616.1], [-567.0, 655.8], [-565.3, 657.3], [-575.7, 668.7], [-563.4, 679.8], [-516.9, 628.6]]), 2.5], [lane(...[[-562.5, 679.8], [-529.8, 709.6], [-500.3, 680.1], [-496.2, 683.9], [-492.9, 687.0], [-471.9, 666.2], [-513.5, 628.0]]), 2.5], [lane([-421, 523], [-411, 523], [-403, 559], [-418, 570], [-428, 547]), 2.5], [lane([-449.8, 571], [-435.4, 587], [-447, 597], [-460.6, 580]), 3], [lane([-434.9, 587.5], [-448.7, 570.4], [-434.7, 559.1], [-420.9, 576.2]), 1], [lane([-449, 607], [-474, 585], [-472, 578]), 4.5], [lane([-524, 521], [-481, 559]), 4.5]];   // the Hilton, The Myst and the ground before its doors (a blank house stood there), two alleys
// the block between Nguyễn Huệ and Hồ Tùng Mậu, across from the Treasury: the map has only two outlines here, the satellite view shows it packed with houses
const HUE = lane([-556.7, 766.7], [-516.6, 804.3], [-611, 900], [-636, 851], [-660, 801], [-669, 780], [-621.9, 786.9], [-602, 805.8], [-565.1, 768.9]);
SQ_KEEP.push([lane([-536, 802], [-529, 808], [-538, 817], [-544, 811]), 0.8]);
// the ground between Thi Sách street and the back of the old barracks: bare paving before. Small houses stand along the street here on the satellite view
const THI = [[-100.4, 250], [-45.6, 240], [-45.6, 327], [-46, 327]];
SQ_KEEP.push([RED, 1.4]);
// far.js: the generic building standing here is left out
export function inMuseumBlock(X, Z) {
  if (X > -615 && X < -415 && Z > 380 && Z < 640) { const [x, z] = local(X, Z); return inside(SQ_A, x, z) || inside(SQ_C, x, z) || inside(SQ_T, x, z); }
  if (X < -500 || X > -270 || Z < 150 || Z > 440) return false;
  const [x, z] = local(X, Z);
  return inside(NORTH, x, z) || inside(SOUTHB, x, z) || inside(WEST, x, z) || Math.hypot(x + 72, z - 260) < 9;
}

const sets = {};   // the houses of each part: [x, z, w, d, angle, floors]
function layOut(part) {
  if (sets[part]) return sets[part];
  const rows = (sets[part] = []), r = rng(part === 'square' ? 733 : part === 'hue' ? 905 : 417), taken = [];
  const near = (q, x, z, m) => inside(q, x, z) || q.some(([ax, az], i) => { const [bx, bz] = q[(i + 1) % q.length], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < m; });
  // rows side by side along a street (direction a), back to back in pairs with a lane between pairs
  const fill = (zone, ox, oz, a, reach) => {
    const ux = Math.cos(a), uz = Math.sin(a), nx = -uz, nz = ux;
    for (let row = 0, v = -reach; v < reach; row++) {
      const d = r.range(10.5, 12.5);
      for (let u = -reach; u < reach;) {
        const w = r.range(4.6, 7.6), x = ox + ux * (u + w / 2) + nx * (v + d / 2), z = oz + uz * (u + w / 2) + nz * (v + d / 2), pts = [];
        for (const p of [-0.5, -0.17, 0.17, 0.5]) for (const q of [-0.5, -0.25, 0, 0.25, 0.5]) pts.push([x + ux * w * p + nx * d * q, z + uz * w * p + nz * d * q]);
        const ok = pts.every(([px, pz]) => inside(zone, px, pz) && !PLOTS.some((q) => near(q, px, pz, 1.6)) && !taken.some((t) => inside(t, px, pz)));
        if (ok) { rows.push([x, z, w, d, Math.atan2(-uz, ux) + (row % 2 ? 0 : Math.PI), 2 + Math.floor(r() * 3.4)]); taken.push([pts[0], pts[4], pts[19], pts[15]]); u += w + 0.02; }
        else u += 0.8;
        if (ok && r() < 0.1) u += 2.2;   // an alley
      }
      v += d + (row % 2 ? 3.2 : 0.3);
    }
  };
  // rows that start at a street line and face it: from a to b, `deep` rows going in to the left-hand side
  const along = (zone, [ax, az], [bx, bz], deep) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
    for (let row = 0, v = 7.6; row < deep; row++) {
      const d = r.range(10.5, 12.5);
      for (let u = 0; u < L;) {
        const w = r.range(4.4, 7.2), x = ax + ux * (u + w / 2) + nx * (v + d / 2), z = az + uz * (u + w / 2) + nz * (v + d / 2), pts = [];
        for (const p of [-0.5, -0.17, 0.17, 0.5]) for (const q of [-0.5, -0.25, 0, 0.25, 0.5]) pts.push([x + ux * w * p + nx * d * q, z + uz * w * p + nz * d * q]);
        const ok = pts.every(([px, pz]) => inside(zone, px, pz) && !zone.some((p0, i) => near([p0, zone[(i + 1) % zone.length]], px, pz, 7.4)) && !SQ_KEEP.some(([q, m]) => near(q, px, pz, m)) && !taken.some((t) => inside(t, px, pz))) && !taken.some((t) => t.some(([tx, tz]) => Math.abs((tx - x) * ux + (tz - z) * uz) < w / 2 - 0.05 && Math.abs((tx - x) * nx + (tz - z) * nz) < d / 2 - 0.05));
        if (ok) { rows.push([x, z, w, d, Math.atan2(-uz, ux) + (row % 2 ? 0 : Math.PI), 2 + Math.floor(r() * 3.6)]); taken.push([pts[0], pts[4], pts[19], pts[15]]); u += w + 0.02 + (r() < 0.06 ? 2 : 0); } else u += 0.7;
      }
      v += d + (row % 2 ? 3 : 0.3);
    }
  };
  if (part === 'square') {
    along(SQ_A, SQ_A[1], SQ_A[0], 1); along(SQ_A, SQ_A[2], SQ_A[1], 1);   // on Đồng Khởi
    along(SQ_A, SQ_A[5], SQ_A[2], 1);                                       // on Hồ Huấn Nghiệp
    along(SQ_A, SQ_A[0], SQ_A[8], 9); along(SQ_A, SQ_A[8], SQ_A[6], 1); along(SQ_C, SQ_C[0], SQ_C[1], 5);
    along(SQ_D, SQ_D[0], SQ_D[1], 4); along(SQ_D, SQ_D[1], SQ_D[2], 4);
    return rows;
  }
  if (part === 'hue') { along(HUE, HUE[0], HUE[1], 1); along(HUE, HUE[1], HUE[2], 6); along(HUE, HUE[2], HUE[3], 1); along(HUE, HUE[3], HUE[4], 1); return rows; }
  fill(NORTH, -130.5, 199.5, 0.506, 110);   // along Thi Sách's northern arm
  fill(SOUTHB, -103, 231.2, 0.951, 90);     // along the street that runs down to the square
  fill(WEST, -146.2, 211.4, 0.506, 70);
  along(THI, [-62, 303.7], [-91, 263], 1);
  return rows;
}
const corners = ([x, z, w, d, a]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + Math.cos(a) * w / 2 * p + Math.sin(a) * d / 2 * q, z - Math.sin(a) * w / 2 * p + Math.cos(a) * d / 2 * q]);
// what the player may not walk through (far.js SOLID), in world metres
export const thiSachHouses = () => layOut('museum').slice(-12).filter(([x, z]) => x > -90 && z > 258).map(corners);   // thiSach.js
export const museumBlockRings = () => [...PLOTS, ...layOut('museum').map(corners), ...layOut('square').map(corners), ...layOut('hue').map(corners)].map((q) => q.map(world));

const SIGNS = ['CÀ PHÊ', 'TẠP HÓA', 'PHỞ', 'NHÀ SÁCH', 'BÁNH MÌ', 'MAY ĐO', 'HOA TƯƠI', 'TRÀ', 'CƠM TẤM', 'QUÀ LƯU NIỆM'];
export function museumBlock(part = 'museum') {
  const boards = [], pots = [];
  const g = new THREE.Group(); g.name = part + 'Block';
  g.position.set(ROW.x, 0, ROW.z); g.rotation.y = ROW.ry;
  const wall = [], trim = [], roof = [], pane = [], lit = [], tanks = [], r = rng(92);
  const prism = (q, y0, h, c) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(q.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), c);
  // one part of a building, placed in its own frame (x along the front, z out of the front)
  const put = (list, b, w, h, d, c, x, y, z) => list.push(box(w, h, d, c, b.x + Math.cos(b.a) * x + Math.sin(b.a) * z, y, b.z - Math.sin(b.a) * x + Math.cos(b.a) * z, b.a));
  // windows along a wall: a pale surround, a pane set in it, a sill
  const windows = (b, W, z, floors, ground, step, tall = 1.5) => {
    const n = Math.max(1, Math.floor(W / step));
    for (let f = ground; f < floors; f++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * W / n - W / 2, y = f * 3.3 + 1.75, w = Math.min(1.5, W / n - 0.7), k = Math.sign(z);
      put(trim, b, w + 0.24, tall + 0.24, 0.1, 0xf1ece0, x, y, z + k * 0.03); put(r() < 0.3 ? lit : pane, b, w, tall, 0.06, 0x3b505c, x, y, z + k * 0.08); put(trim, b, w + 0.4, 0.09, 0.3, 0xd6cfbf, x, y - tall / 2 - 0.12, z + k * 0.12);
    }
  };
  const side = (q, i) => { const [ax, az] = q[i], [bx, bz] = q[(i + 1) % q.length]; return { x: (ax + bx) / 2, z: (az + bz) / 2, a: Math.atan2(-(bz - az), bx - ax), w: Math.hypot(bx - ax, bz - az) }; };
  const out = (q, s) => (inside(q, s.x + Math.sin(s.a) * 0.4, s.z + Math.cos(s.a) * 0.4) ? -1 : 1);
  const block = (q, floors, c, step) => { const h = floors * 3.3; wall.push(prism(q, 0, h, c)); trim.push(prism(grow(q, 0.22), h - 0.1, 0.5, 0xe9e2d2), prism(grow(q, 0.1), 0, 0.7, 0x9a9285)); q.forEach((_, i) => { const s = side(q, i); if (s.w > 3) windows(s, s.w - 1.4, out(q, s) * 0.02, floors, 0, step); }); return h; };
  const grow = (q, m) => { const cx = q.reduce((s, p) => s + p[0], 0) / q.length, cz = q.reduce((s, p) => s + p[1], 0) / q.length; return q.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * m, z + (z - cz) / d * m]; }); };
  // a hipped or gabled roof over a four-cornered plan: eaves at y, ridge h above, along its longer side
  const pitched = (plan, y, h, c, hip) => {
    const q = grow(plan, 0.7), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), [A, B, D, E] = len(q[0], q[1]) + len(q[2], q[3]) > len(q[1], q[2]) + len(q[3], q[0]) ? q : [q[1], q[2], q[3], q[0]];
    let P = mid(E, A), Q = mid(B, D); if (hip) { const t = hip / len(P, Q), p = P; P = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]; Q = [Q[0] + (p[0] - Q[0]) * t, Q[1] + (p[1] - Q[1]) * t]; }
    const v = [], a = (p, yy = y) => [p[0], yy, p[1]], tri = (...t) => { const [p0, p1, p2] = t.map((p) => new THREE.Vector3(...p)); const up = p1.clone().sub(p0).cross(p2.clone().sub(p0)).y >= 0; for (const p of up ? t : [t[0], t[2], t[1]]) v.push(...p); };
    const p = a(P, y + h), s = a(Q, y + h);
    tri(a(A), a(B), s); tri(a(A), s, p); tri(a(D), a(E), p); tri(a(D), p, s); tri(a(E), a(A), p); tri(a(B), a(D), s);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); roof.push(paint(geo, c)); trim.push(prism(q, y - 0.16, 0.16, 0xe4ddcd));
    const L = len(P, Q); roof.push(box(L, 0.18, 0.34, c, (P[0] + Q[0]) / 2, y + h + 0.03, (P[1] + Q[1]) / 2, Math.atan2(-(Q[1] - P[1]), Q[0] - P[0])));
  };
  if (part === 'museum') {
  // ---- the museum's back building: white, three floors, a flat brown roof with its pale plant house ----
  { const h = block(MUSEUM, 3, 0xf2eee4, 3.4); roof.push(prism(grow(MUSEUM, -0.6), h, 0.44, 0x9c7a66)); wall.push(box(8, 2.6, 7, 0xeeeae0, -72, h + 1.6, 174, 0), box(3.4, 1.3, 2.2, 0xc4c8c8, -80, h + 1, 167, 0), box(3.4, 1.3, 2.2, 0xc4c8c8, -80, h + 1, 171, 0)); trim.push(box(8.5, 0.2, 7.5, 0xcfc8b8, -70, h + 3, 174, 0)); }
  // ---- the market hall: pale walls with a high band of windows, a wide blue metal roof with standing seams ----
  { wall.push(prism(HALL, 0, 7.4, 0xe6e2d6)); trim.push(prism(grow(HALL, 0.12), 0, 1, 0x8b8f90)); HALL.forEach((_, i) => { const s = side(HALL, i); windows(s, s.w - 1.6, out(HALL, s) * 0.02, 2, 1, 2.6, 1.3); });
    pitched(HALL, 7.5, 3.1, 0x4f6f9c, 0); }
  // ---- the red-roofed block and the small house beside it ----
  pitched(RED, block(RED, 3, 0xf0dcae, 3.3) + 0.4, 4.2, 0xb4583c, 7); { const h = block(SMALL, 3, 0xdfe6df, 3); roof.push(prism(grow(SMALL, -0.4), h, 0.44, 0xa9a598)); tanks.push({ x: -69, y: h + 0.44, z: 218.6 }); }
  }
  // ---- the narrow houses: shop or gate at street level, windows and a balcony above, a flat or tiled roof ----
  const WALLS = [0xf3ead4, 0xe9d3b0, 0xd5e0da, 0xf4f0e6, 0xd9c3b0, 0xcfd9df, 0xeed79a, 0xe7e2d6], SHOPS = [0x9c3b30, 0x35607a, 0x3f7358, 0xc08a34, 0x54586a];
  for (const [x, z, w, d, a, floors] of layOut(part)) {
    const b = { x, z, a }, h = floors * 3.3, c = r.pick(WALLS), F = d / 2;
    put(wall, b, w - 0.04, h, d, c, 0, h / 2, 0);
    if (r() < 0.62) {   // an open shop: a lit window with goods on shelves, a glazed door, timber frame, a lettered board, a striped awning, a plant pot
      const col = r.pick(SHOPS), sw = w - 1, door = 1.05, side = r() < 0.5 ? 1 : -1, ww = sw - door - 0.12, wx = -side * (door + 0.12) / 2, dx = side * (sw - door) / 2;
      put(lit, b, ww, 1.75, 0.06, 0xd9c7a2, wx, 1.55, F); put(lit, b, door - 0.1, 2.2, 0.06, 0xc9b48d, dx, 1.2, F);
      put(trim, b, ww, 0.62, 0.16, col, wx, 0.35, F + 0.04); put(trim, b, ww, 0.07, 0.2, 0xe9e1d0, wx, 0.68, F + 0.07);
      for (const o of [-ww / 2, 0, ww / 2]) put(trim, b, 0.08, 1.8, 0.12, 0x4a3a2c, wx + o, 1.56, F + 0.05);
      for (const o of [-door / 2, door / 2]) put(trim, b, 0.08, 2.3, 0.12, 0x4a3a2c, dx + o, 1.2, F + 0.05);
      put(trim, b, sw, 0.1, 0.14, 0x4a3a2c, 0, 2.42, F + 0.05); put(trim, b, 0.04, 0.4, 0.05, 0xd8b56a, dx - side * 0.38, 1.15, F + 0.09);
      for (const sy of [1.05, 1.55]) { put(trim, b, ww - 0.2, 0.03, 0.03, 0x6b5238, wx, sy, F + 0.045); for (let o = -ww / 2 + 0.3; o < ww / 2 - 0.2; o += 0.3) put(trim, b, 0.17, r.range(0.16, 0.34), 0.03, r.pick([0xb5452f, 0x3f7358, 0xd9a441, 0x35607a, 0xece3cf, 0x8a5a3a]), wx + o, sy + 0.16, F + 0.045); }
      put(trim, b, w - 0.5, 0.56, 0.12, col, 0, 2.88, F + 0.06); boards.push({ b, w: Math.min(w - 0.9, 3.6), z: F + 0.125, k: Math.floor(r() * SIGNS.length) });
      const n = Math.round((w - 0.4) / 0.42), pw = (w - 0.4) / n;
      for (let k = 0; k < n; k++) { const q = box(pw, 0.035, 1.15, k % 2 ? 0xf3ecdd : col).rotateX(0.3); q.translate((k + 0.5 - n / 2) * pw, 2.42, F + 0.6); trim.push(q.rotateY(b.a).translate(b.x, 0, b.z)); }
      if (r() < 0.7) { const px = -side * (w / 2 - 0.45), wp = [b.x + Math.cos(b.a) * px + Math.sin(b.a) * (F + 0.4), b.z - Math.sin(b.a) * px + Math.cos(b.a) * (F + 0.4)]; trim.push(cyl(0.24, 0.17, 0.42, 0xa65b3c, wp[0], 0.21, wp[1], 12)); pots.push({ x: wp[0], y: 0.36, z: wp[1], ry: r() * 6, s: 0.34 }); }
    }
    else { put(trim, b, w - 1.2, 2.4, 0.08, 0x7d8a8c, 0, 1.25, F + 0.02); for (let k = 0; k < 5; k++) put(trim, b, w - 1.2, 0.04, 0.05, 0x5f6b6d, 0, 0.45 + k * 0.42, F + 0.07); }
    windows(b, w - 0.5, F, floors, 1, 2.3, 1.8); windows(b, w - 0.5, -F, floors, 0, 2.6, 1.2);
    for (const s of [-1, 1]) {   // an end wall that stands free, on a street or a lane: windows and a painted base there too
      const ex = x + Math.cos(a) * s * (w / 2 + 0.9), ez = z - Math.sin(a) * s * (w / 2 + 0.9);
      if (layOut(part).some((o) => o[0] !== x && inside(corners(o), ex, ez))) continue;
      const e = { x: x + Math.cos(a) * s * w / 2, z: z - Math.sin(a) * s * w / 2, a: a + s * Math.PI / 2 };
      windows(e, d - 2, 0.02, floors, 1, 3.4, 1.4); put(trim, e, d, 0.9, 0.08, 0x9a9285, 0, 0.45, 0.02); put(trim, e, d, 0.16, 0.12, 0xe2dbca, 0, 3.3, 0.02);
    }
    if (r() < 0.6) for (let f = 1; f < floors; f++) { put(trim, b, w - 0.5, 0.14, 0.95, 0xe9e3d5, 0, f * 3.3 + 0.03, F + 0.47); put(trim, b, w - 0.6, 0.06, 0.05, 0x4c5356, 0, f * 3.3 + 0.95, F + 0.9); put(trim, b, w - 0.6, 0.04, 0.04, 0x4c5356, 0, f * 3.3 + 0.52, F + 0.9); const n = Math.ceil((w - 0.6) / 0.9); for (let k = 0; k <= n; k++) put(trim, b, 0.045, 0.88, 0.045, 0x4c5356, (k / n - 0.5) * (w - 0.64), f * 3.3 + 0.53, F + 0.9); for (const s of [-1, 1]) put(trim, b, 0.045, 0.06, 0.88, 0x4c5356, s * (w - 0.64) / 2, f * 3.3 + 0.95, F + 0.46); }
    if (r() < 0.34) pitched(corners([x, z, w - 1.4, d - 1.4, a]), h, 1.7, r.pick([0xa9553a, 0xb9664a, 0x8f9a9c]), 0);
    else { for (const s of [-1, 1]) { put(trim, b, w - 0.04, 0.8, 0.16, 0xe2dbca, 0, h + 0.4, s * (F - 0.08)); put(trim, b, 0.16, 0.8, d - 0.3, 0xe2dbca, s * (w / 2 - 0.1), h + 0.4, 0); }
      put(roof, b, w - 0.4, 0.12, d - 0.4, r.pick([0xb3ada0, 0x9f9c93, 0xa88774]), 0, h + 0.06, 0); put(wall, b, 2.4, 2.4, 2.8, c, w * 0.16, h + 1.2, -d * 0.24); put(trim, b, 2.8, 0.14, 3.2, 0xb7b0a2, w * 0.16, h + 2.45, -d * 0.24);
      if (r() < 0.7) tanks.push({ x: x + Math.sin(a) * d * 0.2, y: h + 0.1, z: z + Math.cos(a) * d * 0.2, ry: a + 0.4 }); }
  }
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  if (pots.length) g.add(instances(shrub(735, [0x3f8a2a, 0x5a9c34]), leafMaterial, pots, false));
  if (boards.length) {   // one picture holds all the shop names (plain words, no brands)
    const map = canvasTexture(512, 64 * SIGNS.length, (c, W) => SIGNS.forEach((s, i) => { c.clearRect(0, i * 64, W, 64); c.fillStyle = '#fff6df'; c.font = '700 44px "Be Vietnam Pro", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, W / 2, i * 64 + 34, W - 20); }), { repeat: false });
    const geo = boards.map(({ b, w, z, k }) => { const p = new THREE.PlaneGeometry(w, w / 8), uv = p.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - (k + 1 - uv.getY(i)) / SIGNS.length); return p.translate(0, 2.88, z).rotateY(b.a).translate(b.x, 0, b.z); });
    g.add(mesh(merge(geo), glowAtNight(new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.6 }), 0xfff0cc, 0.5), false));
  }
  const parts = [[wall, std({ roughness: 0.9 }), true], [trim, std({ roughness: 0.8 }), false], [roof, std({ roughness: 0.75, side: THREE.DoubleSide }), true], [pane, std({ roughness: 0.35 }), false], [lit, glowAtNight(std({ roughness: 0.35 }), 0xffc98a, 0.55), false]];
  for (const [list, m, cast] of parts) if (list.length) g.add(mesh(merge(list), m, cast));
  const tank = merge([cyl(0.55, 0.55, 1.4, 0xdfe5ea, 0, 1.3, 0, 14, 0, Math.PI / 2), ...[-0.5, 0.5].flatMap((x) => [-0.35, 0.35].map((z) => box(0.06, 0.95, 0.06, 0x7a828a, x, 0.47, z)))]);
  if (tanks.length) g.add(instances(tank, std({ roughness: 0.35, metalness: 0.6 }), tanks, false));
  return g;
}
