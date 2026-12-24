// The corner of Nguyễn Huệ and Hải Triều, across from the City Treasury and Bitexco. Two mapped outlines (OSM rings 206 and 155 in part) that were
// two big matching blocks. Street photos seen on batdongsan.com.vn, cchouse.vn and nhatrungtam.com (through Bing Images, 2026-12-24) show:
//   on the corner a dark red Thai-style house, about 7 x 14 m, on a grey stone ground floor: tall yellow-edged arched recesses with glass balconies,
//   long rounded bronze glass panels between them, a red lattice band with gold letters, and small gold gables on the cornice;
//   beside it on Nguyễn Huệ a plain pale grey six-storey block with a grid of windows;
//   along Hải Triều a row of narrow houses, 3 to 6 floors, each its own colour, with bright sign boards, awnings, open balconies and roof frames.
// The order, widths and colours of the narrow houses, the words on their boards and the planting are my own design.
import * as THREE from 'three';
import { box, cyl, merge, mesh, inside, rng } from './kit.js';
import { shopPane } from './melinhsquare.js';
import { arch } from './melinhhotels.js';
import { front, solid, kit, clean, board, stand, tuft, roofDress, roofMeshes } from './cornerHotels.js';

// the mapped outlines, for the walls a walker meets
export const HAI_TRIEU = [[[-450, 874], [-430, 893], [-441, 905], [-458, 901], [-468, 892]], [[-468, 892], [-458, 901], [-465, 912], [-465, 929], [-499, 928]]];
const A = (u, t) => [-450 + 0.725 * u - 0.707 * t, 874 + 0.689 * u + 0.707 * t];                // u along Nguyễn Huệ, t along Hải Triều, from the corner
const B = (s, d) => [-468 - 0.6525 * s + 0.7578 * d, 892 + 0.7578 * s + 0.6525 * d];            // s further along Hải Triều, d into the block
const turnOut = (q) => (q.reduce((s, p, i) => { const b = q[(i + 1) % q.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) < 0 ? [...q].reverse() : q);
const edges = (q) => q.map((a, i) => front(a, q[(i + 1) % q.length]));
const NH = [0.707, -0.707], HT = [-0.74, -0.67], looks = (F, n) => { const o = F.at(F.L / 2); return o.nx * n[0] + o.nz * n[1] > 0.8; };

export function haiTrieu() {
  const g = new THREE.Group(), K = kit(), r = rng(206), TRIM = 0xf6f0e2, roofs = { st: [], gr: [], dk: [] };
  // ---- the red corner house ----
  {
    const q = turnOut([A(0, 0), A(7.2, 0), A(7.2, 14), A(0, 14)]), RED = 0x7d1f26, DK = 0x5c161c, GOLD = 0xd9a93c, BR = 0x6b4a44, H = 18.4;
    K.stone.push(solid(q, 0, 4, 0xb3aca2), solid(q, 4, H, RED));
    for (const F of edges(q)) {
      const nh = looks(F, NH), ht = looks(F, HT); if (!nh && !ht) { for (let y = 6; y < 17; y += 3.4) K.window(F, F.L / 2, y, 1.4, 1.6); continue; }
      const n = nh ? 1 : 2, w = F.L / n;
      K.stone.push(F.band(4, 1.5, 0.5, 0, F.L, DK), F.band(H - 0.5, 0.6, 0.45, 0, F.L, DK), F.band(H - 0.62, 0.14, 0.5, 0, F.L, GOLD), F.band(5.5, 0.12, 0.55, 0, F.L, GOLD), F.band(0, 0.5, 0.12, 0, F.L, 0x7f7a73));
      for (let s = 0.75; s < F.L - 0.6; s += 0.42) K.add(F, s, [box(0.05, 1.7, 0.04, 0xa53a3c, 0, 4.75, 0.53, 0, 0, 0.7), box(0.05, 1.7, 0.04, 0xa53a3c, 0, 4.75, 0.54, 0, 0, -0.7)]);
      for (let i = 0; i < n; i++) {
        const a = i * w + w * 0.66, c = i * w + w * 0.24;                                       // the arched recess, the rounded glass panel
        K.add(F, a, [arch(2.9, 11, 0.5, 0xe2b13c, 0, 6, 0.02, 0.22)]); K.room.push(clean(F.put(a, arch(2.9, 11, 0.05, 0x4b3a34, 0, 6, 0.03))));
        for (let f = 0; f < 3; f++) { const y = 6.1 + f * 3.5; K.add(F, a, [box(2.9, 0.24, 0.62, DK, 0, y, 0.32), box(2.9, 0.06, 0.06, 0xe9e4da, 0, y + 1.1, 0.6)]); K.pane.push(clean(F.put(a, box(2.8, 0.9, 0.04, 0x9fb9c0, 0, y + 0.62, 0.6)))); K.add(F, a, [-0.95, 0, 0.95].map((u) => tuft(0.6, 0.55, 0.42, r() < 0.5 ? 0x4d7a35 : 0x6a9440, u, y + 1.2, 0.3, r() * 6))); }
        K.add(F, c, [box(1.7, 9.4, 0.2, BR, 0, 11.6, 0.12), cyl(0.85, 0.85, 0.2, BR, 0, 16.3, 0.12, 24, Math.PI / 2), cyl(0.85, 0.85, 0.2, BR, 0, 6.9, 0.12, 24, Math.PI / 2)]);
        K.pane.push(clean(F.put(c, box(1.36, 9.4, 0.06, 0x6f5a58, 0, 11.6, 0.24)))); for (let y = 7.6; y < 16; y += 1.6) K.add(F, c, [box(1.36, 0.05, 0.05, 0xb98a80, 0, y, 0.28)]);
        for (const e of [-1, 1]) K.add(F, c + e * 0.55, [box(1.5, 0.16, 0.3, GOLD, 0, H + 0.62, 0.28, 0, 0, -e * 0.95)]); K.add(F, c, [box(0.1, 1.3, 0.12, GOLD, 0, H + 1.7, 0.28)]);   // the small gold gable and its spire
        K.add(F, a, [box(2.3, 2.9, 0.16, 0x4a3324, 0, 1.6, 0.1), box(0.12, 3.1, 0.2, GOLD, -1.2, 1.6, 0.14), box(0.12, 3.1, 0.2, GOLD, 1.2, 1.6, 0.14), box(2.5, 0.14, 0.2, GOLD, 0, 3.15, 0.14)]);
        K.shop.push(F.put(a, shopPane(1.9, 2.6, 0, 1.6, 0.2, 5))); K.shop.push(F.put(c, shopPane(1.8, 1.7, 0, 2.1, 0.1, 5))); K.add(F, c, [box(2.0, 0.12, 0.3, 0x7f7a73, 0, 1.18, 0.1)]);
        K.add(F, (a + c) / 2, [box(0.16, 0.4, 0.2, 0xffe0a0, 0, 2.7, 0.14)], K.glow);
      }
      g.add(stand(F, F.L / 2, board(['NHÀ HÀNG THÁI'], nh ? 4.4 : 6, 0.85, '#f2c65a', '#5c161c'), 4.76, 0.6));
    }
    roofDress(q, H, () => true, 41, roofs);
  }
  // ---- the pale grey block beside it, six floors, a grid of windows between slim fins ----
  {
    const q = turnOut([A(7.2, 0), A(27.6, 0), A(27.9, 15.6), A(13.2, 24.4), A(13.2, 14.1), A(7.2, 14.1)]), H = 4.4 + 5 * 3.5, C = 0xdfdfd9;
    K.stone.push(solid(q, 0, H, C)); roofDress(q, H, () => true, 43, roofs);
    for (const F of edges(q)) {
      const o = F.at(F.L / 2), street = looks(F, NH) || o.nx * 0.725 + o.nz * 0.689 > 0.9, back = o.nz > 0.7 && !street; if (!street && !back) continue;
      const m = Math.max(1, Math.round(F.L / 3.4)), w = F.L / m; K.stone.push(F.sweep([[0.05, H], [0.05, H + 0.9], [-0.25, H + 0.9], [-0.25, H]], 0, F.L, C), F.band(4.0, 0.4, street ? 0.9 : 0.2, 0, F.L, 0xc9c8c1));
      for (let f = 1; f < 6; f++) K.stone.push(F.band(4.4 + f * 3.5 - 0.35, 0.3, 0.42, 0, F.L, 0xcfcfc8));
      for (let i = 0; i <= m; i++) if (street) K.add(F, Math.min(F.L - 0.15, Math.max(0.15, i * w)), [box(0.28, H - 4.2, 0.5, 0xeeeee9, 0, (H + 4.2) / 2, 0.2)]);
      for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; for (let f = 0; f < 5; f++) K.window(F, s, 6.3 + f * 3.5, w - 1.0, 1.9); if (street) { K.shop.push(F.put(s, shopPane(w - 0.6, 3.1, 0, 1.75, 0.1, i * 3 + 2))); K.add(F, s, [box(w - 0.5, 0.6, 0.2, [0x9c3b30, 0x35607a, 0x2f6b62][i % 3], 0, 3.62, 0.14), box(0.08, 3, 0.1, 0x3a3026, 0.4, 1.75, 0.14)]); } }
    }
  }
  // ---- the narrow houses along Hải Triều ----
  const lots = [];
  { let t = 14; for (const [w, n, c, a, k, name] of [[4.0, 4, 0xd8d2c6, 0xb5322c, 5, 'PHỞ BÒ'], [3.7, 3, 0xf0c22e, 0x2f7d52, 5, 'PHỞ GÀ'], [3.8, 5, 0x8f8a84, 0x3b2a22, 11, 'TRÀ & BÁNH']]) { lots.push([A(0, t), A(12.9, t), A(12.9, t + w - 0.03), A(0, t + w - 0.03), w, n, c, a, k, name]); t += w; } }
  { let s = 0; for (const [w, n, c, a, k, name] of [[4.2, 4, 0xf4efe4, 0xc0392b, 4, 'BÁNH MÌ'], [4.0, 6, 0xcfd9df, 0x35607a, 9, 'PHÒNG TRANH'], [4.4, 3, 0xe8b9a0, 0x9c4a38, 5, 'CƠM TẤM'], [4.0, 5, 0xefe6cf, 0x2f6b62, 0, 'CÀ PHÊ'], [4.6, 4, 0xb9cbb4, 0xb5803a, 6, 'HOA TƯƠI'], [4.0, 5, 0xf4f0e6, 0x54586a, 10, 'CẮT TÓC'], [4.2, 3, 0xe9cf8f, 0xb5322c, 5, 'BÚN BÒ HUẾ'], [4.4, 4, 0xdfe3e0, 0x35607a, 7, 'NHÀ SÁCH'], [4.0, 3, 0xe6c4a8, 0x3f7358, 11, 'CHÈ']]) { const d = (x) => Math.min(13, (36.2 - 0.7578 * x) / 0.6525); lots.push([B(s, 0), B(s, d(s)), B(s + w - 0.03, d(s + w)), B(s + w - 0.03, 0), w, n, c, a, k, name]); s += w; } }
  lots.forEach(([p0, p1, p2, p3, w, n, c, a, k, name], j) => {
    const q = turnOut([p0, p1, p2, p3]), FL = 3.3, H = 3.9 + (n - 1) * FL; K.stone.push(solid(q, 0, H, c)); roofDress(q, H, () => true, 50 + j, roofs);
    for (const F of edges(q)) {
      const s = F.L / 2; if (!looks(F, HT)) { if (F.L < 6) for (let f = 1; f < n; f++) K.window(F, s, 3.9 + (f - 1) * FL + 1.7, 1.2, 1.3); continue; }
      K.shop.push(F.put(s, shopPane(F.L - 0.6, 2.8, 0, 1.5, 0.08, k)));
      K.add(F, s, [box(F.L - 0.5, 0.07, 1.6, a, 0, 2.95, 0.85, 0, 0.32), box(F.L - 0.5, 0.26, 0.05, j % 2 ? 0xf6f0e2 : a, 0, 2.6, 1.6), box(0.07, 2.8, 0.1, 0x3a3026, 0.5, 1.5, 0.12)]);
      for (const e of [0.13, F.L - 0.13]) K.add(F, e, [box(0.26, H, 0.24, c, 0, H / 2, 0.08)]);
      g.add(stand(F, s, board([name], F.L - 0.5, 0.95, j % 3 === 1 ? '#7a1f1a' : '#fff6e2', j % 3 === 1 ? '#f4c431' : `#${a.toString(16).padStart(6, '0')}`), 3.68, 0.3));
      for (let f = 1; f < n; f++) {
        const y0 = 3.9 + (f - 1) * FL + (f === 1 ? 0.35 : 0), kind = (j + f) % 3;                  // three kinds of floor: an open balcony, a wide window, two narrow windows
        if (kind === 0) { K.window(F, s, y0 + 1.45, F.L - 1.3, 2.3); K.add(F, s, [box(F.L - 0.2, 0.16, 1.1, TRIM, 0, y0 + 0.1, 0.55), box(F.L - 0.3, 0.06, 0.06, 0x2f3634, 0, y0 + 1.1, 1.04)]); K.add(F, s, Array.from({ length: 9 }, (_, i) => box(0.03, 0.9, 0.03, 0x2f3634, (i - 4) * (F.L - 0.4) / 8, y0 + 0.65, 1.04)), K.iron); K.add(F, s, [-1.1, -0.4, 0.4, 1.1].map((u) => tuft(0.6, 0.6, 0.42, r() < 0.5 ? 0x4d7a35 : 0x6a9440, u, y0 + 0.55, 0.82, r() * 6))); }
        else if (kind === 1) { K.window(F, s, y0 + 1.55, F.L - 1.1, 1.8); K.add(F, s, [box(F.L - 0.6, 0.12, 0.42, TRIM, 0, y0 + 2.62, 0.2), box(F.L - 0.7, 0.12, 0.34, TRIM, 0, y0 + 0.55, 0.16)]); }
        else for (const u of [-0.85, 0.85]) { K.window(F, s + u, y0 + 1.55, 1.0, 1.9); K.add(F, s + u, [box(1.3, 0.12, 0.3, TRIM, 0, y0 + 0.5, 0.14), ...[-0.72, 0.72].map((v) => box(0.36, 1.9, 0.06, a, v, y0 + 1.55, 0.07))]); }
      }
      K.stone.push(F.band(H - 0.15, 0.3, 0.35, 0, F.L, TRIM), F.sweep([[0.05, H], [0.05, H + 0.9], [-0.2, H + 0.9], [-0.2, H]], 0, F.L, c));
      if (j % 3 === 0) { for (const u of [-1, 1]) for (const v of [-0.6, -3.2]) K.add(F, s + u * (F.L / 2 - 0.4), [box(0.1, 2.5, 0.1, 0x4a4038, 0, H + 1.25, v)]); for (let v = 0; v < 8; v++) K.add(F, s, [box(F.L - 0.5, 0.08, 0.07, 0x4a4038, 0, H + 2.5, -0.5 - v * 0.39)]); K.add(F, s, [-1.2, -0.4, 0.4, 1.2].map((u) => tuft(0.7, 0.7, 0.5, 0x5a8a3c, u, H + 1.2, -0.3, r() * 6))); }   // a roof frame with plants
    }
  });
  // ---- the block that closes the yard, on the lane to the river road ----
  {
    const q = turnOut([[-466.2, 912], [-465, 912], [-465, 929], [-480.5, 928.4]]), H = 3.9 + 4 * 3.4, C = 0xe9dcc4; K.stone.push(solid(q, 0, H, C)); roofDress(q, H, () => true, 77, roofs);
    for (const F of edges(q)) { const o = F.at(F.L / 2); if (F.L < 3 || (o.nx < 0.8 && o.nz < 0.8)) continue; const m = Math.round(F.L / 3.6), w = F.L / m; K.stone.push(F.band(3.7, 0.3, 0.3, 0, F.L, TRIM), F.band(H - 0.2, 0.4, 0.5, 0, F.L, TRIM));
      for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; K.shop.push(F.put(s, shopPane(w - 0.7, 2.9, 0, 1.6, 0.1, i * 4 + 3))); K.add(F, s, [box(w - 0.5, 0.07, 1.2, i % 2 ? 0x3f7358 : 0xf2ead8, 0, 3.0, 0.65, 0, 0.3)]); for (let f = 0; f < 4; f++) { K.window(F, s, 5.7 + f * 3.4, 1.5, 1.9); K.add(F, s, [box(1.9, 0.12, 0.3, TRIM, 0, 4.65 + f * 3.4, 0.12), ...[-1, 1].map((v) => box(0.5, 1.9, 0.06, 0x3f7358, v * 1.05, 5.7 + f * 3.4, 0.07))]); } } }
  }
  g.add(...K.meshes(0xffffff, 0.13, 16, 0.4)); roofMeshes(roofs, g); return g;
}
