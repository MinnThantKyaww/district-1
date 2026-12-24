// The four buildings at the river end of Nguyễn Huệ, on their mapped plots (OSM rings 240, 155, 206, 181 + 182). Photos on maisonoffice.vn,
// officesaigon.vn, galaxyoffice.vn, meoffice.vn, thanhnien.vn and voh.com.vn (through Bing Images) and Google's pin for Vinatex, 2026-12-24:
//   Harbour View Tower, no. 35, on the corner of Hải Triều: cream stone with one window a bay, a strip of blue glass up the middle of each long
//   side, a row of tall loggias under a notched top; below, a brown stone band with a ribbon of windows over tall blue glass and brown columns.
//   No. 19-25 beside it: green glass that swells and draws in up its height, white floor lines, a black granite base.
//   The white block towards the Customs House: six floors, deep white parapets, long shaded windows.
//   Vinatex Tower, no. 10, across the street: a wide sheet of teal glass with a tan screen at the top, and a dark blue bay with tan louvres.
// Heights are counted from the photos (about 19, 18, 6 and 14 floors). My own design: the backs, the roofs, the shops of the white block.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, mesh, merge, paint } from './kit.js';
import { glassMaterial } from './marina.js';
import { glowAtNight } from './paint.js';
import { shopPane } from './melinhsquare.js';
import { front, solid, kit, clean, board, stand, tuft, roofDress, roofMeshes } from './cornerHotels.js';

const HV = [[-468, 892], [-450, 874], [-430, 893], [-441, 905], [-452, 895], [-458, 901]], GREEN = [[-417, 905], [-433, 922], [-446, 910], [-441, 905], [-430, 893]];
const WHITE = [[-398, 946], [-434, 945], [-434, 933], [-412, 910], [-387, 934]], VA = [[-402, 786], [-419, 772], [-421, 774], [-444, 800], [-427, 815]], VB = [[-421, 774], [-431, 766], [-436, 772], [-451, 789], [-454, 792], [-444, 800]];
export const HUE_PLOTS = [HV, GREEN, WHITE, VA, VB];
export const turnOut = (q) => (q.reduce((s, p, i) => { const b = q[(i + 1) % q.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0) < 0 ? [...q].reverse() : q);
export const edges = (q) => q.map((a, i) => front(a, q[(i + 1) % q.length]));
export const shrink = (q, d) => { const n = q.length; return q.map((p, i) => { const e = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, m = e(q[(i + n - 1) % n], p), k = e(p, q[(i + 1) % n]), c = 1 + m[0] * k[0] + m[1] * k[1], f = d / Math.max(0.6, c); return [p[0] - (m[0] + k[0]) * f, p[1] - (m[1] + k[1]) * f]; }); };
const dot = (F, x, z) => { const o = F.at(F.L / 2); return o.nx * x + o.nz * z; };

function harbourView(g, roofs) {
  const K = kit(), panes = [], P = turnOut(HV), T = shrink(P, 1.1), C = 0xe8d5b5, BR = 0x7d463a, BL = 0x3f7396, Y = 15.4, FL = 3.35, N = 15, H = Y + FL * N + 4.4;
  K.stone.push(solid(shrink(P, 1.6), 0, Y, 0x4a5a66), solid(P, 10.6, Y, BR), solid(T, Y, H, C), solid(shrink(T, 3), H, H + 3.4, C)); roofDress(T, H, () => true, 240, roofs);
  for (const F of edges(P)) {   // the foot: brown columns before tall blue glass, the brown band with its ribbon of windows
    const m = Math.max(1, Math.round(F.L / 4.6)), w = F.L / m; panes.push(clean(F.put(F.L / 2, box(F.L - 1.2, 10.4, 0.2, BL, 0, 5.4, -1.4))));
    K.stone.push(F.band(10.4, 0.5, 0.5, 0, F.L, 0x94594b), F.band(Y - 0.7, 0.8, 0.5, 0, F.L, 0x94594b)); panes.push(clean(F.put(F.L / 2, box(F.L - 0.8, 2.4, 0.1, 0x35607a, 0, 12.8, 0.06))));
    for (let i = 0; i <= m; i++) { const s = Math.min(F.L - 0.45, Math.max(0.45, i * w)); K.add(F, s, [box(0.9, 10.6, 0.9, 0x8a5044, 0, 5.3, -0.45), box(1.15, 0.7, 1.15, 0x5d3229, 0, 0.35, -0.45)]); }
    for (let s = 1.6; s < F.L - 1; s += 1.5) K.add(F, s, [box(0.14, 2.4, 0.12, 0xb98a78, 0, 12.8, 0.14)]);
    for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; K.add(F, s, [box(w - 0.9, 0.3, 0.3, 0xcfd6da, 0, 4.2, -1.25), box(w - 0.9, 0.3, 0.3, 0xcfd6da, 0, 7.4, -1.25), ...[-1, 0, 1].map((u) => box(0.08, 10.2, 0.14, 0xcfd6da, u * w / 4, 5.4, -1.26))]); K.shop.push(F.put(s, shopPane(w - 1.2, 3.7, 0, 2.1, -1.22, (i * 3 + 7) % 12))); if (i % 2 === 0) K.glow.push(clean(F.put(s, box(w - 1.4, 0.08, 0.5, 0xffe2b0, 0, 10.35, -0.7)))); }
  }
  for (const F of edges(T)) {
    if (F.L < 3) continue; const strip = F.L > 22 ? 4.4 : 0, m = Math.max(1, Math.round((F.L - strip - 0.8) / 2.75)), w = (F.L - strip - 0.8) / m;
    if (strip) { panes.push(clean(F.put(F.L / 2, box(strip, H - Y - 4.6, 0.2, 0x31587c, 0, (H + Y) / 2 - 2.3, 0.12)))); for (const u of [-1.5, 0, 1.5]) K.add(F, F.L / 2 + u, [box(0.08, H - Y - 4.6, 0.12, 0x9fb4c0, 0, (H + Y) / 2 - 2.3, 0.26)], K.iron); }
    for (let i = 0; i < m; i++) { let s = 0.4 + (i + 0.5) * w; if (strip && s > F.L / 2 - strip / 2 - (strip ? 0 : 0) - 0 && i >= m / 2) s += strip;
      for (let f = 0; f < N; f++) { const y = Y + f * FL + 1.85; K.window(F, s, y, 1.65, 1.9); K.add(F, s, [box(2.0, 0.14, 0.34, 0xf6ead0, 0, y - 1.05, 0.15)]); }
      K.room.push(clean(F.put(s, box(w - 0.9, 3.1, 0.08, 0x3a4a52, 0, H - 2.6, 0.05)))); for (const e of [-1, 1]) K.add(F, s + e * w / 2, [box(0.7, 4.4, 0.7, C, 0, H - 2.4, 0.2), box(0.34, H - Y - 4, 0.14, 0xf0e0c4, 0, (H + Y) / 2 - 2, 0.05)]); K.add(F, s, [box(w * 0.55, 1.1, 0.5, C, 0, H + 0.5, 0)]); }
    K.stone.push(F.band(H - 4.7, 0.4, 0.45, 0, F.L, 0xf6ead0), F.band(H - 0.5, 0.5, 0.55, 0, F.L, 0xf6ead0)); for (let f = 1; f < N; f++) K.stone.push(F.band(Y + f * FL - 0.06, 0.12, 0.06, 0, F.L, 0xd0bb98));
  }
  { const F = edges(P).find((f) => dot(f, 0.7, -0.7) > 0.9); g.add(stand(F, F.L / 2, board(['HARBOUR VIEW TOWER'], 11, 0.95, '#f3dfb4', '#7d463a'), 10.0, 0.62)); }
  g.add(mesh(mergeGeometries(panes.map((q) => (q.index ? q.toNonIndexed() : q))), glassMaterial(true, true)), ...K.meshes(0xffffff, 0.16, 46, 0.55));
}

function greenTower(g, roofs) {
  const K = kit(), panes = [], P = turnOut(GREEN), H = 65, Y = 8, FL = 3.35, out = (y) => { const k = (y - Y) / (H - Y); return 0.25 + 1.5 * Math.sin(k * Math.PI * 2 + 0.6) * (1 - k * 0.3) + 0.9; };
  K.stone.push(solid(P, 0, Y, 0x23272b), solid(shrink(P, 0.5), Y, H, 0x5d7f7c)); roofDress(shrink(P, 0.5), H, () => true, 155, roofs); K.stone.push(solid(shrink(P, 4), H, H + 3, 0xd8dcd9));
  for (const F of edges(P)) {
    if (F.L < 4) continue; const street = dot(F, 0.68, -0.73) > 0.9, o = street ? out : () => 0.1, prof = []; for (let y = Y; y <= H + 0.01; y += (H - Y) / 36) prof.push([o(y), y]);
    panes.push(clean(F.sweep(prof, 0.35, F.L - 0.35, street ? 0x4fa596 : 0x6fa9a0)));
    for (let y = Y, i = 0; y < H; y += FL / 2, i++) K.stone.push(F.band(y, i % 2 ? 0.05 : 0.16, o(y) + 0.06, 0.3, F.L - 0.3, i % 2 ? 0xa9cbc4 : 0xe6eeea));
    const m = Math.round(F.L / 1.5); for (let i = 1; i < m; i++) for (let y = Y; y < H - 1; y += FL) K.add(F, i * F.L / m, [box(0.05, FL, 0.06, 0xc4d8d3, 0, y + FL / 2, (o(y) + o(y + FL)) / 2 + 0.03, 0, Math.atan2(o(y + FL) - o(y), FL))], K.iron);
    for (const s of [0.18, F.L - 0.18]) K.stone.push(F.sweep([[-0.3, Y], ...prof.map(([a, y]) => [a + 0.16, y]), [-0.3, H + 1.6]], s - 0.18, s + 0.18, 0xf1f3f0));
    K.stone.push(F.band(H, 0.5, o(H) + 0.3, 0, F.L, 0xf1f3f0), F.band(Y - 0.6, 0.7, o(Y) + 0.3, 0, F.L, 0x15181b));
    const n = Math.max(2, Math.round(F.L / 4.2)), w = F.L / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) * w; K.shop.push(F.put(s, shopPane(w - 0.8, 4.6, 0, 2.6, 0.08, [9, 11, 8, 1][i % 4]))); K.add(F, s, [box(0.08, 4.6, 0.12, 0xb9c3c6, 0, 2.6, 0.12), box(w - 0.7, 0.12, 0.2, 0xb9c3c6, 0, 4.95, 0.12)]); K.glow.push(clean(F.put(s, box(w - 1.2, 0.07, 0.3, 0xffe2b0, 0, 6.9, 0.3)))); }
    if (street) K.add(F, F.L / 2, [box(8, 0.35, 2.6, 0x2f3438, 0, 5.4, 1.3), box(8.2, 0.1, 2.8, 0xc9d0d2, 0, 5.62, 1.3)]);
  }
  g.add(mesh(mergeGeometries(panes.map((q) => (q.index ? q.toNonIndexed() : q))), glassMaterial(true, true)), ...K.meshes(0xffffff, 0.12, 30, 0.35));
}

function whiteBlock(g, roofs) {
  const K = kit(), P = turnOut(WHITE), I = shrink(P, 1.5), W = 0xf3f2ec, FL = 3.5, N = 5, Y = 4.4, H = Y + N * FL;
  K.stone.push(solid(I, 0, H, 0xe4e3dc), solid(shrink(P, 5), H, H + 3.2, W), solid(shrink(P, 4.4), H + 3.2, H + 3.5, 0xdcdad2)); const T = shrink(P, 5); roofDress(I, H, () => true, 206, roofs); roofDress(T, H + 3.5, () => true, 207, roofs);
  for (const F of edges(P)) {
    const m = Math.max(1, Math.round(F.L / 3.7)), w = F.L / m;
    for (let f = 0; f <= N; f++) { const y = Y + f * FL; K.stone.push(F.sweep([[-1.6, y - 0.3], [0, y - 0.3], [0.12, y + 0.85], [-0.08, y + 0.85], [-0.12, y], [-1.6, y]], 0, F.L, W)); if (f < N) { K.pane.push(clean(F.put(F.L / 2, box(F.L - 3.2, 2.1, 0.06, 0x4a6470, 0, y + 1.85, -1.44)))); if (f % 2 === 0) for (let i = 0; i < m; i += 1) if ((i + f) % 3 === 0) K.room.push(clean(F.put((i + 0.5) * w, box(Math.min(w - 0.3, F.L - 3.4), 2.05, 0.06, 0x4a6470, 0, y + 1.85, -1.4)))); } }
    for (let i = 0; i <= m; i++) { const s = Math.min(F.L - 0.2, Math.max(0.2, i * w)); K.add(F, s, [box(0.32, H, 1.5, W, 0, H / 2, -0.75)]); }
    for (let i = 0; i < m; i++) { const s = (i + 0.5) * w; K.shop.push(F.put(s, shopPane(w - 0.5, 3.2, 0, 1.75, -1.3, (i * 5 + 4) % 12))); K.add(F, s, [box(w - 0.4, 0.55, 0.14, [0x2f6b62, 0x9c4a38, 0x35607a][i % 3], 0, 3.72, -0.2), box(0.08, 3.2, 0.1, 0x3a3026, 0.4, 1.75, -1.2)]); for (let f = 1; f < N; f++) { K.add(F, s, [box(0.08, 2.3, 0.1, 0xe9e8e2, 0, Y + f * FL + 1.85, -1.38)]); if ((i * 7 + f * 3) % 4 === 0) K.add(F, s, [-0.9, -0.3, 0.3, 0.9].map((u) => tuft(0.6, 0.6, 0.45, (i + f) % 2 ? 0x4d7a35 : 0x6a9440, u, Y + f * FL + 1.05, -0.28, u * 9))); } }
  }
  g.add(...K.meshes(0xffffff, 0.13, 18, 0.4));
}

function vinatex(g, roofs) {
  const K = kit(), panes = [], H = 54, Y = 9.4, FL = 3.35, A = turnOut(VA), B = turnOut(VB), TAN = 0xcbb58a, ST = [-0.67, 0.74];
  K.stone.push(solid(A, 0, Y, 0x2b2f33), solid(shrink(A, 0.5), Y, H, 0x3f8e8c), solid(shrink(A, 5), H, H + 3, 0xd8dcd9), solid(B, 0, Y, 0x1d2024), solid(shrink(B, 0.6), Y, H + 2, 0x27384a), solid(shrink(B, 3.6), H + 2, H + 4.6, 0xc6cccb)); roofDress(shrink(A, 0.5), H, () => true, 181, roofs); roofDress(shrink(B, 0.6), H + 2, () => true, 182, roofs);
  for (const F of edges(A)) {
    if (F.L < 4) continue; const street = dot(F, ...ST) > 0.9; panes.push(clean(F.put(F.L / 2, box(F.L - 0.7, H - Y - (street ? 7 : 0), 0.2, street ? 0x2fa3a6 : 0x5fa8a4, 0, (H + Y - (street ? 7 : 0)) / 2, 0.02))));
    for (let y = Y; y < H - (street ? 7 : 1); y += FL) K.add(F, F.L / 2, [box(F.L - 0.7, 0.1, 0.1, 0xa9d8d6, 0, y, 0.15), box(F.L - 0.7, 0.05, 0.08, 0x8cc7c6, 0, y + 1.1, 0.15)], K.iron); const m = Math.round(F.L / 1.6); for (let i = 1; i < m; i++) K.add(F, i * F.L / m, [box(0.04, H - Y - (street ? 7 : 0), 0.07, 0x8cc7c6, 0, (H + Y - (street ? 7 : 0)) / 2, 0.14)], K.iron);
    for (const s of [0.3, F.L - 0.3]) K.add(F, s, [box(0.6, H - Y + 1, 0.8, 0xb9cfcf, 0, (H + Y) / 2 + 0.5, 0.05)]);
    if (street) { K.add(F, F.L / 2, [box(F.L - 0.6, 3.8, 0.3, TAN, 0, H - 1.5, 0.05), box(F.L, 0.4, 0.9, 0xb9cfcf, 0, H + 0.6, 0.1), box(F.L, 0.35, 0.9, 0xb9cfcf, 0, H - 6.9, 0.1), box(F.L + 0.2, 0.4, 2.2, 0xb0302b, 0, Y - 0.9, 1.1), box(F.L + 0.3, 0.1, 2.3, 0xe7d9c0, 0, Y - 0.65, 1.1)]); K.add(F, F.L / 2, Array.from({ length: 15 }, (_, i) => box(0.08, 3.8, 0.12, 0xa38f66, (i - 7) * F.L / 15.5, H - 1.5, 0.24))); K.room.push(clean(F.put(F.L / 2, box(F.L - 2, 2.6, 0.1, 0x27404c, 0, H - 5.2, -0.42)))); K.add(F, F.L / 2, [-7, -3.5, 0, 3.5, 7].map((u) => box(0.5, 3.2, 0.5, 0xb9cfcf, u, H - 5.2, -0.1))); }
    const n = Math.max(1, Math.round(F.L / 4)), w = F.L / n; for (let i = 0; i < n; i++) { const s = (i + 0.5) * w; K.shop.push(F.put(s, shopPane(w - 0.8, 4.2, 0, 2.4, 0.08, [5, 11, 9, 4, 7][i % 5]))); K.add(F, s, [box(0.08, 4.2, 0.12, 0xb9c3c6, 0, 2.4, 0.12)]); K.window(F, s, 6.6, w - 1, 2.2); }
  }
  for (const F of edges(B)) {
    if (F.L < 4) continue; const street = dot(F, ...ST) > 0.6; panes.push(clean(F.put(F.L / 2, box(F.L - 0.8, H - Y, 0.2, 0x2f5f94, 0, (H + Y) / 2, 0))));
    for (let y = Y; y < H; y += FL) K.add(F, F.L / 2, [box(F.L - 0.8, 0.09, 0.1, 0x7f9fc0, 0, y, 0.13)], K.iron); for (let s = 1.6; s < F.L - 1; s += 1.6) K.add(F, s, [box(0.05, H - Y, 0.08, 0x7f9fc0, 0, (H + Y) / 2, 0.13)], K.iron);
    for (const s of [0.35, F.L - 0.35]) K.add(F, s, [box(0.7, H - Y + 3, 0.9, 0x2a2e33, 0, (H + Y) / 2 + 1.5, 0)]);
    if (!street) continue;
    for (let y = 15; y < H - 1; y += 0.62) { const w = (F.L - 1.6) * (0.28 + 0.66 * Math.pow(1 - (y - 15) / (H - 16), 1.7)); K.add(F, F.L - 0.8 - w / 2, [box(w, 0.14, 0.5, TAN, 0, y, 0.5, 0, 0.25)]); }   // the fan of louvres, wide at the foot and drawn in towards the top
    for (let i = 0; i < 9; i++) K.add(F, F.L / 2, [box(F.L - 0.6, 0.12, 0.3, TAN, 0, H + 0.6 + i * 0.3, 0.2)]);
    K.shop.push(F.put(F.L / 2, shopPane(F.L - 2.6, 7, 0, 4, 0.1, 9))); K.add(F, F.L / 2, [box(F.L - 2, 0.3, 2.8, 0x1d2024, 0, 7.9, 1.4), ...[-3, -1, 1, 3].map((u) => box(0.1, 7, 0.14, 0xc3cbd0, u, 4, 0.16)), box(F.L - 2.6, 0.12, 0.16, 0xc3cbd0, 0, 3, 0.16)]);
    g.add(stand(F, F.L / 2, board(['VINATEX'], 8, 1.5, '#ffffff', '#24476a'), 12, 0.5));
  }
  g.add(mesh(mergeGeometries(panes.map((q) => (q.index ? q.toNonIndexed() : q))), glassMaterial(true, true)), ...K.meshes(0xffffff, 0.13, 30, 0.35));
}

export function hueTowers() { const g = new THREE.Group(), roofs = { st: [], gr: [], dk: [] }; g.name = 'hueTowers'; harbourView(g, roofs); greenTower(g, roofs); whiteBlock(g, roofs); vinatex(g, roofs); roofMeshes(roofs, g); return g; }
