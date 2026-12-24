// Hilton Saigon (11 Công trường Mê Linh), rebuilt from photos: gensler.com/projects/hilton-saigon (square side by day, river side at dusk),
// booking.com (entrance by day and by night), headforpoints.com (canopy and drive), lebowlighting.com (whole tower at night).
// Seen there: a wide glass base about ten floors tall filling the plot, a slimmer glass tower on it, a white blade at every floor whose line
// bends across the long face, the bend sliding from floor to floor; planted balconies cut into the top of the base; the back of the tower
// stopping lower than the front; an open crown of white blades with the name on it; a thin white canopy with glass panels, a white soffit
// that rises along the front above it, a tall lit lobby and black planter boxes. After dark a gold line runs along every blade (skyline photos of 2025; an earlier photo showed it blue).
// Guesses: the lobby's inside, the back and the roof plant, the exact floor heights.
// Everything is in world coordinates; the base follows the mapped outline (OSM building ring 297).
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, paint, canvasTexture, instances } from './kit.js';
import { coatedGlass, MAT } from './materials.js';
import { glowAtNight, boostAtNight, floorLight } from './paint.js';
import { lightPools } from './glow.js';
import { plant, youngTree, shrub, leafMaterial } from './plants.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const WHITE = 0xf2f4f4, FRAME = 0x2c3439, GL = 0x7f9fb2, GL2 = 0x8babbd;
// floor heights divide evenly from the ground, so the lit rooms (lightWindows counts from y 0) sit between the blades
const LOBBY = 9, PF = 4.5, BASE = LOBBY + 8 * PF, FL = 3.75, BACK = BASE + 20 * FL, ROOF = BASE + 24 * FL, TOP = 154;

// outlines, clockwise from the north-west: NW, NE, the bend in the long east face, SE, SW, W
const PODIUM = [[-421.4, 522.4], [-410.6, 522.4], [-408.6, 545.5], [-403.6, 558.6], [-417.6, 568.6], [-427.8, 547.2]];
const SHAFT = [[-420.6, 527.4], [-411.6, 527.4], [-409.8, 545], [-406.2, 556.4], [-417.2, 563.2], [-425.6, 546]];
const FRONT = [[-417.6, 527.4], [-411.6, 527.4], [-409.8, 545], [-406.2, 556.4], [-412.6, 560.4], [-418.8, 545.6]];   // above the step at the back

// move every edge of an outline out by d (mitred corners)
function grow(poly, d) {
  const n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], nrm = ([x0, z0], [x1, z1]) => { const L = Math.hypot(x1 - x0, z1 - z0); return [(z1 - z0) / L, -(x1 - x0) / L]; };
    const u = nrm(a, p), v = nrm(p, b), k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k];
  });
}
const shapeOf = (poly) => poly.map(([x, z]) => new THREE.Vector2(x, -z));
function prism(poly, y0, y1, color, hole) {
  const s = new THREE.Shape(shapeOf(poly));
  if (hole) s.holes.push(new THREE.Path(shapeOf(hole)));
  return paint(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), color);
}
// the bend slides along the face and leans in and out from floor to floor, in one slow wave
const bent = (poly, i, amp) => poly.map(([x, z], k) => (k === 2 ? [x - amp * (0.5 + 0.5 * Math.sin(i * 0.42)), z - 3.2 * Math.sin(i * 0.3 + 0.8)] : [x, z]));
const at = ([x0, z0], [x1, z1], t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];

// the hotel's name in upright white serif letters, a few layers thick
function letters(w, layers) {
  const map = canvasTexture(1024, 384, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '600 330px "Times New Roman", Georgia, serif'; c.save(); c.translate(W / 2, 318); c.scale(Math.min(1.3, (W - 40) / c.measureText('Hilton').width), 1); c.fillText('Hilton', 0, 0); c.restore();
  }, { repeat: false });
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, w * 0.375);
  const face = glowAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, alphaTest: 0.45, roughness: 0.5, side: THREE.DoubleSide }), 0xffe9c8, 0.55);
  const side = new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, color: 0xb9c1c6, roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < layers; i++) { const m = new THREE.Mesh(geo, i === layers - 1 ? face : side); m.position.z = i * w * 0.006; g.add(m); }
  return g;
}
// stand something on the face a-b, t along it, facing out by `out` metres
function onFace(o, a, b, t, y, out) {
  const [x, z] = at(a, b, t), L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
  o.position.set(x + nx * out, y, z + nz * out); o.rotation.y = Math.atan2(nx, nz);
  return o;
}

export function hiltonSaigon() {
  const g = new THREE.Group(); g.name = 'hilton';
  const glass = [], low = [], white = [], dark = [], blue = [], stone = [], warm = [], lamp = [], clear = [], frost = [], timber = [], pools = [], shrubs = [];

  const uprights = (poly, y0, y1, step, skip) => poly.forEach((a, i) => {
    if (i === skip) return;
    const b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (let k = 0; k < n; k++) { const [x, z] = at(a, b, k / n); dark.push(box(0.12, y1 - y0, k ? 0.07 : 0.14, FRAME, x, (y0 + y1) / 2, z, ry)); }
  });
  // one floor: glass, uprights, and the white blade over it with its light line
  const floor = (poly, y0, y1, i, reach, step, into) => {
    into.push(prism(poly, y0, y1, i % 2 ? GL : GL2));
    uprights(poly, y0, y1, step);
    blade(poly, y1, reach);
  };
  const blade = (poly, y, reach, hole) => {
    white.push(prism(grow(poly, reach), y - 0.16, y + 0.16, WHITE, hole));
    blue.push(prism(grow(poly, reach + 0.03), y - 0.05, y + 0.06, 0xdfe9f2, grow(poly, reach - 0.1)));
  };

  // ---- the base ----
  const cut = (p) => { const a = at(p[1], p[2], 0.24), b = at(p[1], p[2], 0.8), D = 3.4; return [p[0], p[1], a, [a[0] - D, a[1] + 0.3], [b[0] - D, b[1] + 0.3], b, ...p.slice(2)]; };
  for (let i = 0; i < 8; i++) {
    const p = bent(PODIUM, i + 2, 0.9), y0 = LOBBY + i * PF, y1 = y0 + PF;
    if (i === 5 || i === 6) {                                     // two planted balconies cut into the long face
      const q = cut(p), [a, b] = [q[2], q[5]], ry = Math.atan2(b[0] - a[0], b[1] - a[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), [mx, mz] = at(a, b, 0.5);
      low.push(prism(q, y0, y1, GL)); uprights(q, y0, y1, 2.9); blade(p, y1, 0.75);
      timber.push(box(3.2, 0.06, L - 0.2, 0xa9794c, mx - 1.7, y1 - 0.2, mz, ry));
      warm.push(box(0.06, PF - 0.9, L - 1.2, 0xc09a6a, mx - 3.3, y0 + PF / 2, mz + 0.3, ry));
      for (let k = 0; k <= 8; k++) { const [x, z] = at(a, b, 0.05 + k * 0.9 / 8); dark.push(box(0.12, PF - 0.9, 0.09, FRAME, x - 3.2, y0 + PF / 2, z + 0.3, ry)); }
      dark.push(box(0.12, 0.09, L - 1.2, FRAME, mx - 3.2, y0 + 3, mz + 0.3, ry));
      for (let k = 0; k < 4; k++) { const [x, z] = at(a, b, (k + 0.6) / 4.2); timber.push(cyl(0.42, 0.42, 0.05, 0x8a5f38, x - 1.5, y0 + 0.86, z, 16)); dark.push(cyl(0.04, 0.04, 0.66, FRAME, x - 1.5, y0 + 0.5, z, 8)); for (const d of [-0.95, 0.95]) white.push(box(0.62, 0.3, 0.62, 0xe9e2d4, x - 1.5, y0 + 0.45, z + d), box(0.62, 0.42, 0.12, 0xe9e2d4, x - 1.5, y0 + 0.75, z + d * 1.28)); }
      clear.push(box(0.03, 0.95, L, 0xd8eef0, mx + 0.45, y0 + 0.68, mz, ry)); dark.push(box(0.06, 0.05, L, FRAME, mx + 0.45, y0 + 1.17, mz, ry));
      white.push(box(0.5, 0.45, L - 0.6, 0xe4e6e4, mx, y0 + 0.4, mz, ry));
      for (let k = 0; k < 12; k++) { const [x, z] = at(a, b, (k + 0.7) / 12.4); shrubs.push({ x, y: y0 + 0.55, z, ry: k * 2.1, s: 0.75 + (k % 3) * 0.15 }); }
      for (let k = 0; k < 5; k++) { const [x, z] = at(a, b, (k + 0.5) / 5); lamp.push(cyl(0.1, 0.1, 0.05, 0xfff0d0, x - 1.6, y1 - 0.26, z, 10)); }
    } else floor(p, y0, y1, i, 0.75, 2.9, low);
  }
  // roof garden on the base, round the foot of the tower
  { const rail = grow(PODIUM, 0.1); rail.forEach((a, i) => { const b = rail[(i + 1) % rail.length], [x, z] = at(a, b, 0.5), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]); clear.push(box(0.03, 1, L, 0xd8eef0, x, BASE + 0.7, z, ry)); dark.push(box(0.06, 0.05, L, FRAME, x, BASE + 1.22, z, ry)); });
    timber.push(prism(grow(PODIUM, -0.5), BASE + 0.17, BASE + 0.24, 0xa88560));
    for (const [e, n] of [[0, 9], [3, 13]]) for (let k = 0; k < n; k++) { const p = grow(PODIUM, -1.1), [x, z] = at(p[e], p[e + 1], (k + 0.5) / n); shrubs.push({ x, y: BASE + 0.3, z, ry: k * 1.7, s: 0.75 + (k % 3) * 0.2 }); } }

  // ---- the tower, its back stopping four floors below the front ----
  for (let i = 0; i < 24; i++) { const y0 = BASE + i * FL; floor(bent(y0 < BACK - 0.1 ? SHAFT : FRONT, i + 5, 2.1), y0, y0 + FL, i, 0.7, 3.1, glass); }
  stone.push(prism(grow(SHAFT, -0.4), BACK + 0.16, BACK + 0.24, 0xa9b0b2));
  { const p = grow(SHAFT, -0.8); for (let k = 0; k < 7; k++) { const [x, z] = at(p[4], p[5], (k + 0.5) / 7); shrubs.push({ x, y: BACK + 0.3, z, ry: k, s: 0.8 }); } }

  // ---- the crown: open white blades on slim posts round a set-back sky lounge and the plant room ----
  const N = 9, gap = (TOP - ROOF) / N, inner = grow(FRONT, -2.6);
  glass.push(prism(inner, ROOF + 0.2, ROOF + 5.2, GL)); warm.push(prism(grow(FRONT, -2.5), ROOF + 3.9, ROOF + 4.6, 0xd9a45c)); timber.push(prism(grow(FRONT, -0.6), ROOF + 5.2, ROOF + 5.4, 0xb98a58));
  stone.push(prism(grow(FRONT, -3), ROOF + 5.4, TOP - 0.7, 0x66727a));
  for (let k = 1; k <= N; k++) { const p = bent(FRONT, 28 + k, 2.1); blade(p, ROOF + k * gap, 0.7, grow(p, k === N ? -1.3 : -0.35)); }
  { const p = grow(bent(FRONT, 32, 1.6), -0.3); p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.4)); for (let k = 0; k < n; k++) { const [x, z] = at(a, b, k / n); white.push(box(0.26, TOP - ROOF, 0.26, 0xd5dadc, x, (TOP + ROOF) / 2, z)); } }); }
  const top = bent(FRONT, 36, 2.1);
  g.add(onFace(letters(15, 4), top[1], top[2], 0.5, TOP - 3.0, 0.85));

  // ---- street level: a paved plinth, a tall clear lobby set back under the base ----
  const LOB = grow(PODIUM, -1.1), E = [LOB[1], LOB[2], LOB[3]], FLOOR = 0.42;
  stone.push(prism(grow(PODIUM, 1.4), 0.02, 0.3, 0xb9b2a6), prism(LOB, 0.3, FLOOR, 0xd9d0c1));
  stone.push(prism([[-419.6, 524.4], [-416.4, 524.4], [-414.8, 546], [-411, 562], [-417.4, 566.4], [-425.6, 546.8]], FLOOR, LOBBY, 0x6f6455));   // the solid back of the ground floor
  LOB.forEach((a, i) => {
    const b = LOB[(i + 1) % LOB.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), [x, z] = at(a, b, 0.5), n = Math.round(L / 1.9);
    clear.push(box(0.04, LOBBY - FLOOR, L, 0xcfe4e4, x, (LOBBY + FLOOR) / 2, z, ry));
    for (let k = 0; k <= n; k++) { const [u, w] = at(a, b, k / n); dark.push(box(0.2, LOBBY - FLOOR, 0.08, FRAME, u, (LOBBY + FLOOR) / 2, w, ry)); }
    for (const y of [FLOOR + 0.06, 5.0]) dark.push(box(0.18, 0.12, L, FRAME, x, y, z, ry));
  });
  // inside: a warm timber screen of upright slats, a lit ceiling, pendants, a stone desk
  const W0 = [-415.9, 525], W1 = [-414.3, 546], W2 = [-410.6, 560.6];
  for (const [a, b, n] of [[W0, W1, 40], [W1, W2, 28]]) {
    const ry = Math.atan2(b[0] - a[0], b[1] - a[1]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), [x, z] = at(a, b, 0.5);
    warm.push(box(0.1, LOBBY - 1, L, 0xb98d5c, x - 0.1, (LOBBY + FLOOR) / 2, z, ry));
    for (let k = 0; k < n; k++) { const [u, w] = at(a, b, (k + 0.5) / n); timber.push(box(0.16, LOBBY - 1, 0.14, 0x8a5f38, u + 0.12, (LOBBY + FLOOR) / 2, w, ry)); }
    for (let k = 0; k < 7; k++) { const [u, w] = at(a, b, (k + 0.5) / 7), y = 6.6 + (k % 3) * 0.55; dark.push(cyl(0.012, 0.012, LOBBY - y, 0x8c6a34, u + 2.2, (LOBBY + y) / 2, w, 5)); lamp.push(cyl(0.16, 0.24, 0.5, 0xffe2b0, u + 2.2, y, w, 14)); }
  }
  warm.push(prism(grow(PODIUM, -1.2), LOBBY - 0.3, LOBBY - 0.2, 0xe0cba6));
  stone.push(box(0.9, 1.1, 5, 0x4a4038, -412.6, FLOOR + 0.55, 538, 0.09)); white.push(box(1.05, 0.07, 5.2, WHITE, -412.6, FLOOR + 1.13, 538, 0.09));

  // the white soffit over the entrance: deep and low at the south end, thinning as it climbs to the north
  { const o = grow(PODIUM, 0.95), n = grow(PODIUM, -0.9), pts = [[o[3], n[3], 6.7], [o[2], n[2], 7.9], [o[1], n[1], 8.76]], v = [];
    const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 2; i++) { const [oa, ia, ya] = pts[i], [ob, ib, yb] = pts[i + 1], T = LOBBY + 0.17;
      quad([oa[0], ya, oa[1]], [ob[0], yb, ob[1]], [ob[0], T, ob[1]], [oa[0], T, oa[1]]);                       // front
      quad([ia[0], LOBBY - 0.4, ia[1]], [ib[0], LOBBY - 0.4, ib[1]], [ob[0], yb, ob[1]], [oa[0], ya, oa[1]]); } // underside
    const [oa, ia, ya] = pts[0]; v.push(oa[0], ya, oa[1], oa[0], LOBBY + 0.17, oa[1], ia[0], LOBBY - 0.4, ia[1]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    g.add(mesh(paint(geo, WHITE), std({ roughness: 0.55, side: THREE.DoubleSide })));
  }
  blade(PODIUM, LOBBY, 0.95);

  // the canopy: a thin white edge that follows the bend, ribs, and pale glass panels between them
  { const CY = 5.25, R = 4.7, a = grow(PODIUM, -0.9), o = grow(PODIUM, R), S = at(a[2], a[3], 0.97), M = a[2], T = at(a[2], a[1], 0.62), OS = [o[3][0] - 0.8, o[3][1] - 1.6], OM = o[2], OT = at(o[2], o[1], 0.5);
    for (const [p, q, P, Q, n] of [[S, M, OS, OM, 7], [M, T, OM, OT, 7]]) {
      for (let k = 0; k <= n; k++) { const u = at(p, q, k / n), w = at(P, Q, k / n); white.push(rod(v3(u[0], CY - 0.12, u[1]), v3(w[0], CY + 0.05, w[1]), 0.13, 0.08, WHITE, 6)); }
      for (let k = 0; k < n; k++) { const A = at(p, q, (k + 0.04) / n), B = at(p, q, (k + 0.96) / n), C = at(P, Q, (k + 0.96) / n), D = at(P, Q, (k + 0.04) / n); frost.push(prism([D, A, B, C], CY + 0.1, CY + 0.15, 0xf4f8f8)); const [x, z] = at(at(p, q, (k + 0.5) / n), at(P, Q, (k + 0.5) / n), 0.55); lamp.push(cyl(0.09, 0.09, 0.05, 0xfff0d6, x, CY - 0.02, z, 10)); if (k % 2) pools.push({ x, y: 0.32, z, r: 4, halo: 0, hy: 1 }); }
      const [x, z] = at(P, Q, 0.5), L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), ry = Math.atan2(Q[0] - P[0], Q[1] - P[1]);
      white.push(box(0.3, 0.36, L + 0.25, WHITE, x, CY + 0.1, z, ry)); blue.push(box(0.34, 0.09, L + 0.28, 0xdfe9f2, x, CY + 0.22, z, ry));
    }
    for (const [p, q] of [[S, OS], [T, OT]]) { const [x, z] = at(p, q, 0.5); white.push(box(0.26, 0.34, Math.hypot(q[0] - p[0], q[1] - p[1]), WHITE, x, CY + 0.1, z, Math.atan2(q[0] - p[0], q[1] - p[1]))); }
    g.add(onFace(letters(6.4, 4), OT, OM, 0.74, CY + 1.42, -0.25));
  }
  // doors with brass pulls, planter boxes along the glass, a stone name post, flags
  for (const t of [0.42, 0.72]) { const [x, z] = at(E[1], E[2], t), ry = Math.atan2(E[2][0] - E[1][0], E[2][1] - E[1][1]); const part = (list, w, hh, d, c, y, s, o = 0.1) => list.push(box(w, hh, d, c, x + Math.cos(ry) * o + Math.sin(ry) * s, y, z - Math.sin(ry) * o + Math.cos(ry) * s, ry)); for (const s of [-1.5, 1.5]) part(timber, 0.7, 3.5, 0.34, 0xb07a48, FLOOR + 1.75, s); part(timber, 0.7, 0.36, 3.34, 0xb07a48, FLOOR + 3.5, 0); for (const s of [-1.3, -0.05, 0.05, 1.3]) part(dark, 0.08, 3.2, 0.07, FRAME, FLOOR + 1.65, s, 0.2); dark.push(box(1.5, 0.04, 2.7, 0x3d4246, x + 1.2, 0.32, z, ry)); for (const d of [-0.14, 0.14]) lamp.push(cyl(0.03, 0.03, 1.3, 0xe0b566, x + 0.32, FLOOR + 1.25, z + d, 8)); }
  { const p = grow(PODIUM, -0.35), row = (a, b, t0, t1, n) => { const ry = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < n; k++) { const [x, z] = at(a, b, t0 + (t1 - t0) * k / (n - 1)); dark.push(box(0.6, 0.62, 1.25, 0x25282a, x, 0.6, z, ry)); shrubs.push({ x, y: 0.86, z: z - 0.3, ry: k * 1.3, s: 0.92 }, { x, y: 0.86, z: z + 0.3, ry: k * 2.9, s: 0.86 }); } };
    row(p[1], p[2], 0.06, 0.94, 11); row(p[2], p[3], 0.06, 0.3, 3); row(p[3], p[4], 0.1, 0.9, 8); row(p[0], p[1], 0.1, 0.9, 5); }
  const hedge = [];
  timber.push(box(0.28, 2.2, 1.1, 0xa98a72, -406.6, 1.4, 527.6, 0.1));
  // a short arrival drive under the canopy: pale paving with a stone edge, where a car can wait at the doors
  { const a = [-403.1, 545.8], b = [-399.95, 555.4], n = [0.95, -0.31], q = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d]; stone.push(prism([q(a, -1.4), q(b, -1.4), q(b, 1.4), q(a, 1.4)], 0.02, 0.055, 0xd9cfbd)); for (const e of [-1.5, 1.5]) stone.push(prism([q(a, e - 0.1), q(b, e - 0.1), q(b, e + 0.1), q(a, e + 0.1)], 0.02, 0.09, 0x8d867a)); }
  // clipped hedges along the kerb with the way in between them, as in the photo of the drive (chudu24.com)
  for (const [a, b] of [[[-404.9, 529], [-404.2, 536.5]], [[-404.1, 537.5], [-402.9, 544]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), [x, z] = at(a, b, 0.5); stone.push(box(1.1, 0.3, L, 0xc9c1b1, x, 0.17, z, ry)); for (let d = 0.35; d < L - 0.2; d += 0.42) for (const e of [-0.24, 0.24]) { const [u, w] = at(a, b, d / L); hedge.push({ x: u + e, y: 0.28, z: w, ry: d * 7 + e, s: 0.7 }); } }
  const FLAGS = [0x173a7a, 0xda251d, 0x173a7a];
  FLAGS.forEach((c, k) => { const x = -401.6 - k * 1.2, z = 560.6 + k * 0.9; white.push(cyl(0.04, 0.07, 8.4, 0xdfe3e4, x, 4.4, z, 10), cyl(0.09, 0.09, 0.1, 0xd9b25c, x, 8.65, z, 10)); const f = new THREE.PlaneGeometry(0.75, 2, 4, 6), P = f.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 5 + P.getY(i) * 2) * 0.1); f.computeVertexNormals(); g.add(new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.8 })).translateX(x + 0.42).translateY(7.4).translateZ(z)); });

  // ---- one mesh per material ----
  const one = (list, material, cast = true) => { if (list.length) g.add(mesh(merge(list.map(clean)), material, cast)); };
  const pane = () => coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.7 });
  one(glass, floorLight(pane(), { tall: FL, line: [1, 0.62, 0.22], k: 1.0, rooms: 0.6, lit: 0.3, cool: 0.05 })); one(low, floorLight(pane(), { tall: PF, line: [1, 0.62, 0.22], k: 0.8, rooms: 0.8, lit: 0.45, cool: 0.05 }));   // dark glass, warm rooms
  one(white, std({ roughness: 0.5 })); one(dark, std({ roughness: 0.45, metalness: 0.4 })); one(stone, MAT.stone()); one(timber, std({ roughness: 0.65 }));
  one(warm, boostAtNight(std({ emissive: 0xffc98a, roughness: 0.8 }), 0.16, 0.6), false);
  one(blue, glowAtNight(std({ roughness: 0.4 }), 0xffb04a, 2.2), false);
  one(lamp, glowAtNight(std({ roughness: 0.4 }), 0xffdfa8, 3), false);
  one(frost, boostAtNight(std({ emissive: 0xffe6c4, roughness: 0.35, transparent: true, opacity: 0.88 }), 0.05, 0.3));
  one(clear, std({ transparent: true, opacity: 0.18, roughness: 0.04, metalness: 0.1, depthWrite: false }), false);
  g.add(instances(shrub(811, [0x3f8a32, 0x5a9f3c]), leafMaterial, shrubs, false), instances(shrub(812, [0x1f5a22, 0x2a6a28, 0x34752c]), leafMaterial, hedge, false));
  g.add(plant(youngTree(623), [{ x: -424.6, y: BASE + 0.2, z: 549.5, ry: 1, s: 0.5 }, { x: -419, y: BASE + 0.2, z: 524.8, ry: 3, s: 0.45 }, { x: -412.6, y: BASE + 0.2, z: 524.8, ry: 5, s: 0.45 }]));
  g.add(lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
