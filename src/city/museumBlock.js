// The block behind the Ton Duc Thang Museum. The map has its footprints but no heights, and the generic code had made two glass towers of
// 74-79 m out of low plots, with bare paving between them. On the Google satellite view (December 2026) the block is packed: the museum's
// own back building with a flat brown roof, a market hall with a wide blue metal roof against it, a red-roofed block to the south, and
// narrow houses side by side out to Thi Sách street. Plots of those four: the map. The narrow houses (sizes, fronts, colours): my own design.
// Local frame of tdtrow.js (x to the river, z down the road).
import { ROW } from './d1Frames.js';
import * as THREE from 'three';
import { box, cyl, merge, mesh, inside, instances, rng, paint } from './kit.js';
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
// far.js: the generic building standing here is left out
export function inMuseumBlock(X, Z) {
  if (X < -500 || X > -270 || Z < 150 || Z > 440) return false;
  const [x, z] = local(X, Z);
  return inside(NORTH, x, z) || inside(SOUTHB, x, z) || inside(WEST, x, z) || Math.hypot(x + 72, z - 260) < 9;
}

const rows = [];   // the houses: [x, z, w, d, angle, floors]
function layOut() {
  if (rows.length) return rows;
  const r = rng(417), taken = [];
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
  fill(NORTH, -130.5, 199.5, 0.506, 110);   // along Thi Sách's northern arm
  fill(SOUTHB, -103, 231.2, 0.951, 90);     // along the street that runs down to the square
  fill(WEST, -146.2, 211.4, 0.506, 70);
  return rows;
}
const corners = ([x, z, w, d, a]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [x + Math.cos(a) * w / 2 * p + Math.sin(a) * d / 2 * q, z - Math.sin(a) * w / 2 * p + Math.cos(a) * d / 2 * q]);
// what the player may not walk through (far.js SOLID), in world metres
export const museumBlockRings = () => [...PLOTS, ...layOut().map(corners)].map((q) => q.map(world));

export function museumBlock() {
  const g = new THREE.Group(); g.name = 'museumBlock';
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
  // ---- the museum's back building: white, three floors, a flat brown roof with its pale plant house ----
  { const h = block(MUSEUM, 3, 0xf2eee4, 3.4); roof.push(prism(grow(MUSEUM, -0.6), h, 0.44, 0x9c7a66)); wall.push(box(8, 2.6, 7, 0xeeeae0, -72, h + 1.6, 174, 0), box(3.4, 1.3, 2.2, 0xc4c8c8, -80, h + 1, 167, 0), box(3.4, 1.3, 2.2, 0xc4c8c8, -80, h + 1, 171, 0)); trim.push(box(8.5, 0.2, 7.5, 0xcfc8b8, -70, h + 3, 174, 0)); }
  // ---- the market hall: pale walls with a high band of windows, a wide blue metal roof with standing seams ----
  { wall.push(prism(HALL, 0, 7.4, 0xe6e2d6)); trim.push(prism(grow(HALL, 0.12), 0, 1, 0x8b8f90)); HALL.forEach((_, i) => { const s = side(HALL, i); windows(s, s.w - 1.6, out(HALL, s) * 0.02, 2, 1, 2.6, 1.3); });
    pitched(HALL, 7.5, 3.1, 0x4f6f9c, 0); }
  // ---- the red-roofed block and the small house beside it ----
  pitched(RED, block(RED, 3, 0xf0dcae, 3.3) + 0.4, 4.2, 0xb4583c, 7); { const h = block(SMALL, 3, 0xdfe6df, 3); roof.push(prism(grow(SMALL, -0.4), h, 0.44, 0xa9a598)); tanks.push({ x: -69, y: h + 0.44, z: 218.6 }); }
  // ---- the narrow houses: shop or gate at street level, windows and a balcony above, a flat or tiled roof ----
  const WALLS = [0xf3ead4, 0xe9d3b0, 0xd5e0da, 0xf4f0e6, 0xd9c3b0, 0xcfd9df, 0xeed79a, 0xe7e2d6], SHOPS = [0x9c3b30, 0x35607a, 0x3f7358, 0xc08a34, 0x54586a];
  for (const [x, z, w, d, a, floors] of layOut()) {
    const b = { x, z, a }, h = floors * 3.3, c = r.pick(WALLS), F = d / 2;
    put(wall, b, w - 0.04, h, d, c, 0, h / 2, 0);
    if (r() < 0.55) { put(pane, b, w - 1, 2.3, 0.08, 0x33424a, 0, 1.3, F); put(trim, b, w - 0.5, 0.5, 0.14, r.pick(SHOPS), 0, 2.85, F + 0.06); put(trim, b, w - 0.4, 0.06, 1.1, r.pick(SHOPS), 0, 2.5, F + 0.55); }
    else { put(trim, b, w - 1.2, 2.4, 0.08, 0x7d8a8c, 0, 1.25, F + 0.02); for (let k = 0; k < 5; k++) put(trim, b, w - 1.2, 0.04, 0.05, 0x5f6b6d, 0, 0.45 + k * 0.42, F + 0.07); }
    windows(b, w - 0.5, F, floors, 1, 2.3, 1.8); windows(b, w - 0.5, -F, floors, 0, 2.6, 1.2);
    for (const s of [-1, 1]) {   // an end wall that stands free, on a street or a lane: windows and a painted base there too
      const ex = x + Math.cos(a) * s * (w / 2 + 0.9), ez = z - Math.sin(a) * s * (w / 2 + 0.9);
      if (layOut().some((o) => o[0] !== x && inside(corners(o), ex, ez))) continue;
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
  const parts = [[wall, std({ roughness: 0.9 }), true], [trim, std({ roughness: 0.8 }), false], [roof, std({ roughness: 0.75, side: THREE.DoubleSide }), true], [pane, std({ roughness: 0.35 }), false], [lit, glowAtNight(std({ roughness: 0.35 }), 0xffc98a, 0.55), false]];
  for (const [list, m, cast] of parts) if (list.length) g.add(mesh(merge(list), m, cast));
  const tank = merge([cyl(0.55, 0.55, 1.4, 0xdfe5ea, 0, 1.3, 0, 14, 0, Math.PI / 2), ...[-0.5, 0.5].flatMap((x) => [-0.35, 0.35].map((z) => box(0.06, 0.95, 0.06, 0x7a828a, x, 0.47, z)))]);
  if (tanks.length) g.add(instances(tank, std({ roughness: 0.35, metalness: 0.6 }), tanks, false));
  return g;
}
