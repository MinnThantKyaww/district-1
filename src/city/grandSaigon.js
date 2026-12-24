// Hotel Grand Saigon, 8 Đồng Khởi, on its mapped plot (OSM way 127). Photos on booking.com, historichotelsthenandnow.com, pexels.com, famoushotels.org
// and hotelgrandsaigon.com (through Bing Images, 2026-12-24) show: the white 1930 hotel of four floors, with a round corner tower that rises over the
// roof under a white dome and spire; a wide white marquee with GRAND on it round the corner; bays with stone balconies on brackets, grey-blue sills,
// red tiles behind the parapet, clipped trees in white pots and flags; and the tall white new wing behind, about 20 floors, with its own round bay.
// The mapped plot has a small cut corner at Đồng Khởi / Ngô Đức Kế, where the dome stands. My own design: where the two wings meet, the back
// walls, the roofs and the rooms behind the glass. Heights are counted from the photos.
import * as THREE from 'three';
import { box, cyl, mesh, merge, paint } from './kit.js';
import { front, solid, kit, clean, board, stand, tuft, roofDress, roofMeshes } from './cornerHotels.js';
import { turnOut, edges, shrink } from './hueTowers.js';
import { shopPane } from './melinhsquare.js';
import { arch } from './melinhhotels.js';

const W = [-466.2, 641.1], N = [-429.3, 611.1], E = [-396.1, 637.9], S = [-420.2, 679.4], P1 = [-446.9, 657.2], P2 = [-410, 626.7];
export const GRAND_PLOTS = [turnOut([W, N, P2, P1]), turnOut([P1, P2, E, [-403.9, 657], [-417.1, 677.5], [-418.5, 678.5], S])];
const WHITE = 0xf6f3ec, TRIM = 0xffffff, SHADE = 0xd9d6ce, BLUE = 0x8fa3b0, C = [-417.9, 675.7], R = 4.7;
// the round tower as a front: s runs along its wall, starting on the side that faces into the building
const drum = (r) => ({ L: 2 * Math.PI * r, at(s) { const a = s / r - 2.2, nx = Math.cos(a), nz = Math.sin(a); return { x: C[0] + nx * r, z: C[1] + nz * r, nx, nz, ry: Math.atan2(nx, nz) }; }, put(s, g) { const o = this.at(s); return g.rotateY(o.ry).translate(o.x, 0, o.z); } });
const lathe = (pts, color) => clean(paint(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48).translate(C[0], 0, C[1]), color));
// a stone balcony: slab on two brackets, urn balusters, a thick rail
const balcony = (K, F, s, y, w, d = 1) => K.add(F, s, [box(w, 0.2, d, TRIM, 0, y, d / 2), box(w + 0.1, 0.14, 0.2, TRIM, 0, y + 0.95, d - 0.08), ...[-1, 1].flatMap((e) => [box(0.24, 0.6, d * 0.8, WHITE, e * (w / 2 - 0.3), y - 0.38, d * 0.4), box(0.2, 0.95, 0.2, TRIM, e * (w / 2 - 0.1), y + 0.5, d - 0.1), box(0.1, 0.14, d, TRIM, e * (w / 2 - 0.05), y + 0.95, d / 2)]), ...Array.from({ length: Math.floor(w / 0.3) - 1 }, (_, i) => cyl(0.05, 0.075, 0.78, TRIM, (i + 1) * 0.3 - w / 2, y + 0.5, d - 0.1, 6))]);

export function grandSaigon() {
  const g = new THREE.Group(), K = kit(), roofs = { st: [], gr: [], dk: [] }; g.name = 'grandSaigon';
  const [tower, old] = GRAND_PLOTS, Y = 5.2, FL = 3.7, H = Y + 3 * FL + 0.6;
  // ---- the 1930 hotel ----
  K.stone.push(solid(shrink(old, 0.25), 0, H, WHITE));
  { // red tiles rising behind the parapet to a flat middle
    const lo = shrink(old, 1.1), hi = shrink(old, 6.5), pos = [], ribs = [];
    lo.forEach((a, i) => { const j = (i + 1) % lo.length, b = lo[j], c = hi[j], d = hi[i]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 3) { pos.push(...[a, b, c].flatMap((p, k) => [p[0], k === 2 ? H + 3.1 : H + 0.2, p[1]])); return; }
      const v = (p, y) => [p[0], y, p[1]]; pos.push(...v(a, H + 0.2), ...v(b, H + 0.2), ...v(c, H + 3.1), ...v(a, H + 0.2), ...v(c, H + 3.1), ...v(d, H + 3.1));
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.55); for (let k = 0; k <= n; k++) { const t = k / n, p = new THREE.Vector3(a[0] + (b[0] - a[0]) * t, H + 0.24, a[1] + (b[1] - a[1]) * t), q = new THREE.Vector3(d[0] + (c[0] - d[0]) * t, H + 3.14, d[1] + (c[1] - d[1]) * t), l = p.distanceTo(q); ribs.push(clean(paint(new THREE.CylinderGeometry(0.09, 0.09, l, 5, 1, true).rotateX(Math.PI / 2).lookAt(q.clone().sub(p)).translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), k % 3 ? 0xb75a3a : 0xc56a46))); } });
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.computeVertexNormals(); K.stone.push(clean(paint(f, 0xa84f33)), ...ribs, solid(hi, H + 2.9, H + 3.2, 0xcfc9bd)); roofDress(hi, H + 3.2, () => true, 127, roofs);
  }
  const near = (F, s) => { const o = F.at(s); return Math.hypot(o.x - C[0], o.z - C[1]) < R + 1.2; };
  for (const F of edges(old)) {
    if (F.L < 3) continue; const o = F.at(F.L / 2), back = o.nx < -0.3 && o.nz < 0; if (Math.abs(o.nx + 0.78) < 0.3 && o.nz < -0.3) continue;   // the wall shared with the new wing
    const m = Math.max(1, Math.round(F.L / 3.5)), w = F.L / m;
    K.stone.push(F.band(0, 0.7, 0.14, 0, F.L, SHADE), F.band(Y - 0.35, 0.35, 0.3, 0, F.L, TRIM), F.sweep([[0, H - 0.5], [0.35, H - 0.4], [0.7, H - 0.1], [0.7, H + 0.15], [0, H + 0.2]], 0, F.L, TRIM), F.band(H + 0.15, 0.95, 0.12, 0, F.L, WHITE), F.band(H + 1.1, 0.16, 0.24, 0, F.L, TRIM));
    for (let i = 0; i <= m; i++) { const s = Math.min(F.L - 0.25, Math.max(0.25, i * w)); if (near(F, s)) continue; K.add(F, s, [box(0.5, H - Y, 0.22, TRIM, 0, (H + Y) / 2, 0.06), box(0.62, 1.25, 0.36, TRIM, 0, H + 0.75, 0.06), box(0.56, 0.4, 0.4, SHADE, 0, H - 0.8, 0.16)]); }
    for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; if (near(F, s)) continue;
      K.stone.push(clean(F.put(s, arch(w - 1.2, 3.9, 0.16, TRIM, 0, 0.25, 0.02, 0.24)))); K.glow.push(clean(F.put(s, box(w - 1.6, 0.06, 0.2, 0xffe2b0, 0, 4.55, 0.1)))); K.shop.push(F.put(s, shopPane(w - 1.35, 2.7, 0, 1.6, 0.06, back ? 1 : [5, 11, 9, 5, 8, 6][i % 6]))); K.room.push(clean(F.put(s, box(w - 1.7, 0.75, 0.06, 0x3a4a52, 0, 3.35, 0.05)))); K.add(F, s, [box(w - 1.3, 0.1, 0.14, 0x5a4030, 0, 2.95, 0.1), box(0.08, 2.7, 0.14, 0x5a4030, 0, 1.6, 0.1)]);
      const bay = i % 4 === 1;   // every fourth bay stands forward, with balconies on brackets
      if (bay) K.add(F, s, [box(w - 0.6, FL * 2 + 0.6, 0.7, WHITE, 0, Y + FL + 1.6, 0.35), box(w - 0.3, 0.26, 0.95, TRIM, 0, Y + 2 * FL + 2.1, 0.42), box(w - 0.4, 0.8, 0.4, TRIM, 0, H + 1.4, 0.1), box(w * 0.5, 0.5, 0.36, TRIM, 0, H + 2.0, 0.1)]);
      for (let f = 0; f < 3; f++) { const y = Y + f * FL + 1.95, out = bay && f < 2 ? 0.7 : 0, k = f === 2 ? 1.5 : 2.2; for (const u of w > 2.6 ? [-0.62, 0.62] : [0]) K.window(F, s + u, y, 0.95, k, out); K.add(F, s, [box(2.5, 0.16, 0.36, BLUE, 0, y - k / 2 - 0.12, out + 0.18), box(2.5, 0.2, 0.3, TRIM, 0, y + k / 2 + 0.16, out + 0.15), box(2.3, 0.5, 0.06, 0xe9ecee, 0, y - k / 2 - 0.5, out + 0.04)]); if (bay && f < 2) balcony(K, F, s, Y + f * FL + 0.55, w - 0.5, 1.7); else if (f === 1) balcony(K, F, s, Y + f * FL + 0.55, 2.5, 0.75); } }
    if (back) continue;
    // a thin flat awning all along the street, as in the photos, with planting on its edge
    K.stone.push(F.sweep([[0, Y - 0.9], [2.1, Y - 0.75], [2.1, Y - 0.45], [0, Y - 0.35]], 0, F.L, TRIM)); K.glow.push(clean(F.sweep([[1.9, Y - 0.78], [2.0, Y - 0.78]], 0.4, F.L - 0.4, 0xffe2b0)));
    for (let s = 0.8, i = 0; s < F.L - 0.6; s += 0.62, i++) if (i % 9 < 6 && !near(F, s)) K.add(F, s, [tuft(0.75, 0.5, 0.45, i % 5 === 2 ? 0xe85a4a : i % 2 ? 0x4d7a35 : 0x6a9440, 0, Y - 0.35, 1.7, i * 2)]);
    for (let i = 0; i < m; i += 2) { const s = i * w + 0.02; if (s < 1 || near(F, s)) continue; pot(K, F, s, 1.2); }
  }
  // ---- the round corner tower, its dome and the GRAND marquee ----
  { const F = drum(R), T = H + 5.4, w = F.L / 10;
    K.stone.push(lathe([[R, 0], [R, T], [R - 0.3, T]], WHITE), lathe([[R + 0.12, 0], [R + 0.12, 0.7], [R, 0.75]], SHADE)); for (const [y, o] of [[Y - 0.3, 0.3], [Y + FL, 0.2], [Y + 2 * FL, 0.2], [H, 0.7], [T - 1.3, 0.25], [T, 0.75]]) K.stone.push(lathe([[R, y - 0.45], [R + o * 0.5, y - 0.3], [R + o, y], [R + o, y + 0.22], [R, y + 0.26]], TRIM));
    for (let i = 0; i < 10; i++) { const s = (i + 0.5) * w; K.add(F, i * w, [box(0.42, T - Y - 1.5, 0.2, TRIM, 0, (T + Y) / 2 - 0.8, 0.05)]);
      K.stone.push(clean(F.put(s, arch(w - 0.9, 3.9, 0.16, TRIM, 0, 0.25, 0.02, 0.22)))); K.shop.push(F.put(s, shopPane(w - 1.0, 2.7, 0, 1.6, 0.08, 9)));
      for (let f = 0; f < 4; f++) { const y = Y + f * FL + 1.95 + (f === 3 ? 0.6 : 0); K.window(F, s, y, 1.25, f === 3 ? 1.7 : 2.3); K.add(F, s, [box(1.6, 0.16, 0.3, BLUE, 0, y - (f === 3 ? 0.97 : 1.27), 0.14)]); }
      K.room.push(clean(F.put(s, cyl(0.42, 0.42, 0.1, 0x3a4a52, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(0, T - 0.75, 0.04)))); }
    for (const y of [Y + FL, Y + 2 * FL]) { K.stone.push(lathe([[R, y - 0.1], [R + 1.0, y], [R + 1.0, y + 0.18], [R, y + 0.18]], TRIM), lathe([[R + 0.82, y + 1.0], [R + 1.02, y + 1.0], [R + 1.02, y + 1.14], [R + 0.82, y + 1.14]], TRIM)); for (let i = 0; i < 90; i++) K.add(F, i / 90 * F.L, [cyl(0.05, 0.075, 0.84, TRIM, 0, y + 0.6, 0.92, 6)]); }
    const D = 4.1, dome = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI / 2; dome.push([D * Math.cos(t) * (1 + 0.05 * Math.sin(t * 2)) + 0.25 * (i / 14), T + 1.4 + Math.sin(t) * 5.6]); }
    K.stone.push(lathe([[D + 0.1, T], [D + 0.1, T + 1.1], [D + 0.35, T + 1.2], [D + 0.35, T + 1.4], [D, T + 1.42]], TRIM), lathe(dome, WHITE), lathe([[0.95, T + 6.7], [1.0, T + 7.0], [0.6, T + 7.3], [0.55, T + 8.2], [0.75, T + 8.35], [0.3, T + 8.8], [0.14, T + 10.4], [0.02, T + 12]], TRIM));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = new THREE.CatmullRomCurve3(dome.map(([r, y]) => new THREE.Vector3(C[0] + Math.cos(a) * (r + 0.02), y, C[1] + Math.sin(a) * (r + 0.02)))); K.stone.push(clean(paint(new THREE.TubeGeometry(c, 16, 0.09, 5), TRIM))); K.room.push(clean(paint(new THREE.SphereGeometry(0.3, 10, 8).scale(1, 1.3, 0.35).rotateY(Math.PI / 2 - a - 0.262).translate(C[0] + Math.cos(a + 0.262) * (D + 0.05), T + 2.6, C[1] + Math.sin(a + 0.262) * (D + 0.05)), 0x3a4a52))); }
    // the marquee
    K.stone.push(lathe([[R, Y - 1.2], [R + 3.2, Y - 1.05], [R + 3.3, Y - 0.2], [R + 3.0, Y], [R, Y + 0.25]], TRIM)); K.glow.push(lathe([[R + 2.7, Y - 1.1], [R + 2.95, Y - 1.09]], 0xffe2b0)); K.iron.push(lathe([[R + 3.32, Y - 0.3], [R + 3.36, Y - 0.24], [R + 3.32, Y - 0.18]], 0xc8a040));
    const mid = [0.15, 0.989], so = { x: C[0] + mid[0] * (R + 3.45), z: C[1] + mid[1] * (R + 3.45) }, b = board(['GRAND', 'HOTEL SAIGON'], 6.2, 2.5, '#a87a1e', '#ffffff', true); b.position.set(so.x, Y + 0.05, so.z); b.rotation.y = Math.atan2(mid[0], mid[1]); g.add(b); K.stone.push(clean(box(6.1, 0.9, 0.16, TRIM, 0, Y - 0.72, -0.1).rotateY(b.rotation.y).translate(so.x, 0, so.z)));
    for (const [d, col] of [[-0.42, 0x2d5aa0], [0, 0xd02a2a], [0.42, 0xe3b23a]]) { const a = Math.atan2(mid[1], mid[0]) + d, x = C[0] + Math.cos(a) * (R + 1.1), z = C[1] + Math.sin(a) * (R + 1.1), ry = Math.PI / 2 - a, y = Y + FL + 1; K.iron.push(clean(cyl(0.035, 0.035, 3.2, 0xd8d8d8, 0, 0, 0, 6).rotateX(0.75).rotateY(ry).translate(x, y + 0.9, z))); const f = new THREE.PlaneGeometry(1.5, 1.0, 10, 1), p = f.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4) * 0.1); f.rotateZ(Math.PI / 2).rotateY(Math.PI / 2 - 0.25).translate(0, -0.55, 0.75); f.computeVertexNormals(); K.stone.push(clean(paint(f, col).rotateY(ry).translate(x, y + 1.6, z)), ...(col === 0xd02a2a ? [-1, 1].map((e) => clean(paint(new THREE.CircleGeometry(0.22, 5), 0xffd23a).rotateY(Math.PI / 2 - 0.25).translate(e * 0.13, -0.5, 0.75).rotateY(ry).translate(x, y + 1.6, z))) : [])); }
  }
  // ---- the new wing ----
  { const TH = 68, B = 9.6, fl = 3.25, n = Math.floor((TH - B - 1.5) / fl), top = shrink(tower, 2.2); K.stone.push(solid(shrink(tower, 0.2), 0, TH, WHITE), solid(top, TH, TH + 3.6, WHITE)); roofDress(top, TH + 3.6, () => true, 128, roofs);
    for (const F of edges(tower)) { const o = F.at(F.L / 2), hid = o.nx > 0.5 && o.nz > 0.5 || (o.nx > 0.3 && o.nz > 0.3), m = Math.max(1, Math.round(F.L / 3.05)), w = F.L / m, from = hid ? 4 : 0;
      K.stone.push(F.band(TH - 0.4, 0.5, 0.6, 0, F.L, TRIM), F.band(TH + 0.1, 0.9, 0.1, 0, F.L, WHITE), F.band(TH - fl * 2 - 0.6, 0.35, 0.35, 0, F.L, TRIM), F.sweep([[0.05, TH + 3.2], [0.05, TH + 3.6]], 0, 0.01, TRIM)); if (!hid) K.stone.push(F.band(B - 0.7, 0.6, 0.5, 0, F.L, TRIM), F.band(0, 0.8, 0.14, 0, F.L, SHADE));
      for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; for (let f = from; f < n; f++) { const y = B + f * fl + 1.6; K.window(F, s, y, 1.25, 1.75); K.add(F, s, [box(1.6, 0.12, 0.26, BLUE, 0, y - 0.97, 0.12)]); } if (i) K.add(F, i * w, [box(0.3, TH - (hid ? B + 4 * fl : B) - 7, 0.16, TRIM, 0, (TH + (hid ? B + 4 * fl : B) - 7) / 2, 0.04)]); if (i % 3 === 1) balcony(K, F, s, B + (n - 2) * fl + 0.55, w - 0.3, 0.9);
        if (!hid) { K.shop.push(F.put(s, shopPane(w - 0.5, 3.6, 0, 2.1, 0.08, [9, 5, 11, 8][i % 4]))); K.window(F, s, 6.5, w - 0.7, 3.2); K.add(F, s, [box(0.08, 3.6, 0.12, 0xc8a040, 0, 2.1, 0.12)]); K.add(F, i * w + 0.02, [box(0.5, B, 0.4, TRIM, 0, B / 2, 0.05)]); if (i % 2) pot(K, F, i * w, 1.2); } } }
    const F = edges(tower).find((f) => { const o = f.at(f.L / 2); return o.nx < -0.4 && o.nz > 0.4; });   // the entrance on Đồng Khởi: a deep canopy and gold letters
    K.add(F, F.L / 2, [box(11, 0.5, 3.4, TRIM, 0, 4.7, 1.7), box(11.2, 0.12, 3.6, 0xc8a040, 0, 4.42, 1.75), ...[-4.8, 4.8].map((u) => cyl(0.32, 0.36, 4.4, TRIM, u, 2.2, 2.9, 20))]); K.glow.push(clean(F.put(F.L / 2, box(9.6, 0.06, 2.6, 0xffe2b0, 0, 4.34, 1.7)))); g.add(stand(F, F.L / 2, board(['HOTEL GRAND SAIGON'], 9.6, 0.95, '#a87a1e', '#ffffff'), 5.45, 0.42)); }
  g.add(...K.meshes(0xffffff, 0.2, 40, 0.55)); roofMeshes(roofs, g); return g;
}
// a clipped tree in a white pot
function pot(K, F, s, out) {
  K.add(F, s, [box(0.8, 0.62, 0.8, TRIM, 0, 0.32, out), box(0.9, 0.1, 0.9, SHADE, 0, 0.64, out), cyl(0.05, 0.07, 1.0, 0x6a4a32, 0, 1.1, out, 7), ...[[0.95, 0.85], [0.75, 1.3], [0.5, 1.72]].flatMap(([r, y], k) => [0, 1, 2, 3].map((i) => tuft(r, r * 0.75, r * 0.7, (i + k) % 2 ? 0x3f6f2c : 0x5b8a38, Math.cos(i * 1.57 + k) * r * 0.2, y, out + Math.sin(i * 1.57 + k) * r * 0.2, i * 1.3 + k)))]);
}
