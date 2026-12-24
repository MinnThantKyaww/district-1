// Renaissance Riverside Hotel Saigon, rebuilt from photos: galacenter.com.vn (the end on the square, street level), vexploretravel.com (from
// the river). Seen there: a rose-granite base that steps back twice under deep cornices, carved lattice panels, the round "R" medallion over
// the hotel's name, a dark lit entrance under a planted ledge; above it a cream tower with a tight grid of green-blue windows, a curved bay
// down the middle of the end face standing on a stepped corbel, a stepped top with the R on it; a clipped hedge, a low iron fence and
// white lantern posts along the pavement. Guesses: exact sizes, the wing's height, its roof terrace, the river side of the base, the lobby's inside, the back.
// Local frame: the end with the entrance faces +x, the river side +z.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';

import { box, cyl, merge, mesh, canvasTexture, instances, rng } from './kit.js';
import { glowAtNight, lightWindows, boostAtNight, floodlit } from './paint.js';
import { lightPools } from './glow.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';
import { clean, std, onFaces, sign } from './melinhsquare.js';
import { prism, sides } from './squareBack.js';

// the wing on the Ngô Đức Kế side, in the hotel's frame, and the whole hotel's outline in the world (for walking)
const WING = [[15, -9.6], [14, -11.6], [-14.2, -23.1], [-14.2, -9.6]];
export const hotelRing = ({ x, z, ry }) => { const c = Math.cos(ry), s = Math.sin(ry); return [[17.9, 11.4], [17.9, -11.4], [15.4, -13.2], [-15.6, -24.9], [-15.6, -11.4], [-17.9, -11.4], [-17.9, 11.4]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); };

// The satellite view (2026) shows a long tower whose wide face runs along Tôn Đức Thắng, a narrow end on the square and a wing behind that
// widens to the south along Ngô Đức Kế: the plot is a wedge. S: how far the front moved out when the tower got its real length.
const W = 33, D = 20, S = W / 2 - 16.5, G1 = 6.2, G2 = 12.2, BASE = 17.6, TOP = 77.5, FL = 3.3;
const CREAM = 0xf0dfc4, SHADE = 0xdcc6a4, ROSE = 0xcb8a72, DEEP = 0xad6f59, PINK = 0xdca58c, BRONZE = 0x4d3a30, PANE = 0x3f9496;
// one room: a wide window in three panes with slim bronze bars, standing in a shallow cream frame over a sill
const PITCH = 3.72, ROOM = 2.9;

function medallion(r) {
  const g = new THREE.Group(), face = (glowOnly) => canvasTexture(512, 512, (c) => {
    c.fillStyle = glowOnly ? '#000' : '#8f5846'; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = glowOnly ? '#000' : '#d9a78e'; c.lineWidth = 16; c.beginPath(); c.arc(256, 256, 214, 0, 7); c.stroke();
    c.fillStyle = '#f6f1e6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 330px Georgia, "Times New Roman", serif'; c.fillText('R', 258, 268);
  }, { repeat: false });
  const mat = glowAtNight(new THREE.MeshStandardMaterial({ map: face(false), roughness: 0.5 }), 0xdfeaff, 1.4); mat.emissiveMap = face(true);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat); disc.position.z = 0.36; g.add(disc);
  g.add(mesh(merge([cyl(r * 1.02, r * 1.02, 0.34, DEEP, 0, 0, 0.17, 40, Math.PI / 2, 0), new THREE.TorusGeometry(r * 1.06, r * 0.1, 10, 44).translate(0, 0, 0.3)].map((p, i) => clean(i ? tint(p, PINK) : p))), std({ roughness: 0.55 })));
  return g;
}
function tint(geo, hex) { const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; }

export function renaissance({ x, z }, ry) {
  const g = new THREE.Group(), rose = [], cream = [], glass = [], shop = [], metal = [], warm = [], wood = [], lamp = [], clear = [], shrubs = [], blooms = [], pool = [], r = rng(626);
  // ---- the base: three tiers, each under a deep cornice ----
  rose.push(box(W - 0.8, G1, D + 3, ROSE, -1.9, G1 / 2, 0), box(3.8, G1, D / 2 - 4.6, ROSE, 16.1 + S, G1 / 2, -(D / 4 + 3.8)), box(3.8, G1, D / 2 - 4.6, ROSE, 16.1 + S, G1 / 2, D / 4 + 3.8), box(W + 3.5, 0.75, D + 3.5, DEEP, 0, 0.02, 0));
  rose.push(box(W + 5.4, 0.5, D + 5.4, PINK, 0, G1 + 0.25, 0), box(W + 6, 0.55, D + 6, ROSE, 0, G1 + 0.75, 0), box(W + 4, 0.3, D + 4, DEEP, 0, G1 - 0.15, 0));
  rose.push(box(W + 2.3, G2 - G1, D + 2.3, ROSE, 0, (G1 + G2) / 2 + 0.4, 0), box(W + 3.3, 0.45, D + 3.3, PINK, 0, G2 + 0.45, 0), box(W + 2.8, 0.25, D + 2.8, DEEP, 0, G2 + 0.12, 0));
  rose.push(box(W + 1.4, BASE - G2, D + 1.4, ROSE, 0, (G2 + BASE) / 2, 0), box(W + 2.6, 0.4, D + 2.6, PINK, 0, BASE - 0.5, 0), box(W + 3.2, 0.5, D + 3.2, ROSE, 0, BASE, 0), box(W + 3.6, 0.22, D + 3.6, PINK, 0, BASE + 0.35, 0));
  // ---- the tower and its stepped top ----
  cream.push(box(W, TOP - BASE, D, CREAM, 0, (BASE + TOP) / 2, 0), box(W + 1, 0.9, D + 1, SHADE, 0, BASE + 1, 0));
  cream.push(box(W + 1.4, 0.8, D + 1.4, SHADE, 0, TOP - 1.4, 0), box(W + 0.7, 1.7, D + 0.7, CREAM, 0, TOP, 0), box(W * 0.74, 2.2, D + 0.3, CREAM, 0, TOP + 1.9, 0), box(W + 0.3, 2.2, D * 0.74, CREAM, 0, TOP + 1.9, 0), box(W * 0.44, 5.4, D + 0.5, CREAM, 0, TOP + 3.4, 0), box(W + 0.5, 5.4, D * 0.46, CREAM, 0, TOP + 3.4, 0), box(W * 0.46, 0.5, D + 1, SHADE, 0, TOP + 6.2, 0), box(W + 1, 0.5, D * 0.48, SHADE, 0, TOP + 6.2, 0), box(W - 12, 4.4, D - 12, SHADE, 0, TOP + 6.6, 0));
  for (const s of [-1, 1]) { const crest = new THREE.Shape([[-W / 2 - 0.3, 0], [W / 2 + 0.3, 0], [W / 2 + 0.3, 1.6], [2, 6.4], [-W * 0.18, 7.4], [-W * 0.18, 5.4], [-W / 2 - 0.3, 2.4]].map(([a, b]) => new THREE.Vector2(a, b))); cream.push(tint(new THREE.ExtrudeGeometry(crest, { depth: 0.9, bevelEnabled: false }).translate(0, TOP + 0.6, s > 0 ? D / 2 - 0.35 : -D / 2 - 0.55), CREAM)); warm.push(box(W * 0.5, 0.12, 0.12, 0xffd9a0, 0, TOP + 0.7, s * (D / 2 + 0.75))); }
  onFaces([rose, cream, glass, shop, metal, warm], W, D, ([ro, cr, gl, sh, me, wa], wide, half, k) => {
    const o1 = half + 1.5, o2 = half + 1.15, o3 = half + 0.7, front = k === 1, bays = Math.round(wide / 5.4), pitch = (wide + 1) / bays;
    for (const [o, y0, y1, w] of [[o1, 1.4, G1 - 0.5, wide + 3], [o2, G1 + 1.6, G2 - 0.3, wide + 2.3], [o3, G2 + 1.2, BASE - 0.9, wide + 1.4]]) for (let y = y0; y < y1; y += 1.2) if (!(front && o === o1)) ro.push(box(w - 0.1, 0.045, 0.03, DEEP, 0, y, o + 0.005));   // the joints between the granite courses
    const window = (u, y, w, h, o, n, list) => {
      ro.push(box(w + 0.6, h + 0.6, 0.14, PINK, u, y, o + 0.05)); list.push(box(w, h, 0.1, PANE, u, y, o + 0.1));
      for (let i = 0; i <= n; i++) me.push(box(0.09, h, 0.1, BRONZE, u - w / 2 + (w * i) / n, y, o + 0.17)); for (const e of [-0.5, 0.18, 0.5]) me.push(box(w, 0.09, 0.1, BRONZE, u, y + e * h, o + 0.17));
    };
    const lattice = (u, y, w, h, o) => {
      ro.push(box(w + 0.7, h + 0.7, 0.16, PINK, u, y, o + 0.05)); me.push(box(w, h, 0.06, 0x2e2420, u, y, o + 0.12));
      for (let i = 0; i <= 6; i++) me.push(box(0.07, h, 0.08, 0x7a5a45, u - w / 2 + (w * i) / 6, y, o + 0.18)); for (let i = 0; i <= 6; i++) me.push(box(w, 0.07, 0.08, 0x7a5a45, u, y - h / 2 + (h * i) / 6, o + 0.18));
      me.push(new THREE.TorusGeometry(Math.min(w, h) * 0.3, 0.06, 6, 24).translate(u, y, o + 0.24)); tint(me.at(-1), 0xa07a58);
    };
    if (front) {
      window(0, 9.4, 7.4, 3, o2, 5, sh); for (const s of [-1, 1]) { window(s * 8.1, 9.4, 2.6, 3, o2, 2, sh); lattice(s * 7.6, 14.6, 2.7, 2.7, o3); window(s * 8.9, 3.3, 2.9, 3.6, o1, 2, sh); for (const u of [6.4, 11]) ro.push(box(1, G1 - 1, 0.35, DEEP, s * u, G1 / 2 + 0.2, o1 + 0.1)); for (const u of [5.4, 10.5]) ro.push(box(0.9, G2 - G1 - 1.2, 0.3, DEEP, s * u, 9.6, o2 + 0.1)); }
    } else for (let i = 0; i < bays; i++) {
      const u = -(wide + 1) / 2 + (i + 0.5) * pitch, end = i === 0 || i === bays - 1;
      window(u, 3.3, 3.3, 3.8, o1, 3, sh); window(u, 9.4, 2.9, 3, o2, 2, sh); end ? lattice(u, 14.6, 2.4, 2.4, o3) : window(u, 14.6, 2.6, 2.5, o3, 2, gl);
      if (i) ro.push(box(0.9, G1 - 1, 0.3, DEEP, u - pitch / 2, G1 / 2 + 0.2, o1 + 0.08), box(0.8, G2 - G1 - 1.2, 0.26, DEEP, u - pitch / 2, 9.6, o2 + 0.08));
    }
    // the tower: small windows in pairs, sills, and slim piers; on the entrance end the middle is a curved bay
    const bayHalf = front ? 6.6 : 0;
    const nW = Math.floor((wide - 1.6) / PITCH), last = BASE + 3 + FL * Math.floor((TOP - 9 - BASE) / FL);
    for (let y = BASE + 3; y <= last; y += FL) {
      cr.push(box(wide - 0.4, 0.75, 0.34, CREAM, 0, y - 1.52, half + 0.06), box(wide - 0.4, 0.12, 0.44, SHADE, 0, y - 1.1, half + 0.1));
      for (let i = 0; i < nW; i++) { const u = (i - (nW - 1) / 2) * PITCH; if (Math.abs(u) < bayHalf + 1.5 && front) continue; gl.push(box(ROOM, 2, 0.14, PANE, u, y, half + 0.02)); for (const e of [-0.72, 0.72]) me.push(box(0.07, 2, 0.08, BRONZE, u + e, y, half + 0.12)); me.push(box(ROOM, 0.06, 0.08, BRONZE, u, y + 0.45, half + 0.12)); cr.push(box(PITCH - ROOM, 2.1, 0.3, CREAM, u + PITCH / 2, y, half + 0.08)); }
    }
    // the plain band under the crest with its row of small dark square windows
    for (let i = 0; i < nW; i++) { const u = (i - (nW - 1) / 2) * PITCH; if (!front || Math.abs(u) > bayHalf + 1.2) { gl.push(box(1.25, 1.25, 0.14, 0x2c5a5e, u, last + FL + 0.5, half + 0.02)); cr.push(box(1.7, 0.16, 0.26, SHADE, u, last + FL - 0.3, half + 0.08), box(1.7, 0.16, 0.26, SHADE, u, last + FL + 1.3, half + 0.08)); } }
    for (const u of [-wide / 2 + 0.4, -wide / 5, wide / 5, wide / 2 - 0.4]) if (Math.abs(u) > bayHalf) cr.push(box(0.6, TOP - BASE - 1.6, 0.4, CREAM, u, (BASE + TOP) / 2, half + 0.16));
    if (front) {
      const Y0 = BASE + 4.6, Y1 = TOP - 2.6, tube = (list, rr, y0, y1, c) => list.push(cyl(rr, rr, y1 - y0, c, 0, 0, 0, 36).scale(1, 1, 0.5).translate(0, (y0 + y1) / 2, half));
      tube(cr, 6, Y0, Y1, CREAM); tube(cr, 6.4, Y1, Y1 + 0.7, SHADE); tube(cr, 4.6, Y1 + 0.7, Y1 + 1.6, CREAM);
      [[6.5, 0, 0.7], [5.9, -0.8, 0], [5, -1.7, -0.8], [3.9, -2.6, -1.7]].forEach(([rr, a, b], i) => tube(cr, rr, Y0 + a, Y0 + b, i % 2 ? CREAM : SHADE));
      for (let y = BASE + 3 + FL * 2; y < Y1 - 1; y += FL) { tube(gl, 6.05, y - 1, y + 1, PANE); tube(cr, 6.14, y - 1.2, y - 1.02, SHADE); }
      for (let a = -78; a <= 78; a += 19.5) { const t = a * Math.PI / 180; cr.push(box(0.3, Y1 - Y0, 0.3, CREAM, 6.06 * Math.sin(t), (Y0 + Y1) / 2, half + 3.03 * Math.cos(t))); }
    }
    wa.push(box(wide + 2.8, 0.1, 0.1, 0xffd9a0, 0, BASE + 0.52, half + 1.5), box(wide + 4.8, 0.09, 0.1, 0xffd9a0, 0, G1 - 0.34, half + 2.2));
  });
  // ---- the wing behind: the same rose base and cream tower, two floors lower, with a pool terrace on its roof ----
  {
    const top = TOP - FL * 2, grow = (k) => WING.map(([a, b]) => [a + (a > 0 ? 0 : -k), b < -10 ? b - k : b]);
    rose.push(prism(grow(1.5), 0, G1, ROSE), prism(grow(2.6), G1, 0.95, PINK), prism(grow(1.1), G1 + 0.9, G2 - G1, ROSE), prism(grow(1.8), G2 + 0.2, 0.5, PINK), prism(grow(0.7), G2 + 0.6, BASE - G2 - 0.6, ROSE), prism(grow(1.6), BASE - 0.2, 0.5, PINK));
    cream.push(prism(WING, BASE, top - BASE, CREAM), prism(grow(0.7), top - 1.6, 0.8, SHADE));
    sides(WING, ({ L, nz, put }) => {
      if (nz > 0.8 || L < 6) return;   // the side against the tower and the short nib
      const n = Math.floor((L - 1.6) / PITCH), o = (L - (n - 1) * PITCH) / 2, m = Math.round(L / 5.4);
      for (let y = BASE + 3; y < top - 3; y += FL) { put(cream, L - 0.4, 0.75, 0.3, CREAM, L / 2, y - 1.52, 0.06); put(cream, L - 0.4, 0.12, 0.4, SHADE, L / 2, y - 1.1, 0.1); for (let k = 0; k < n; k++) { put(glass, ROOM, 2, 0.14, PANE, o + k * PITCH, y, 0.04); for (const e of [-0.72, 0.72]) put(metal, 0.07, 2, 0.08, BRONZE, o + k * PITCH + e, y, 0.13); } }
      for (let k = 0; k <= 4; k++) put(cream, 0.6, top - BASE - 1.6, 0.4, CREAM, 0.4 + (k / 4) * (L - 0.8), (BASE + top) / 2, 0.16);
      for (let k = 0; k < m; k++) {
        const u = (k + 0.5) * (L / m);
        for (const [y, w, hh, off] of [[3.3, 3.2, 3.8, 1.5], [9.4, 2.8, 3, 1.1], [14.9, 2.5, 2.4, 0.7]]) { put(rose, w + 0.6, hh + 0.6, 0.14, PINK, u, y, off + 0.05); put(shop, w, hh, 0.1, PANE, u, y, off + 0.1); for (const e of [-0.5, 0, 0.5]) put(metal, 0.09, hh, 0.1, BRONZE, u + e * w, y, off + 0.17); put(metal, w, 0.09, 0.1, BRONZE, u, y + 0.18 * hh, off + 0.17); }
        if (k) put(rose, 0.9, G1 - 1, 0.3, DEEP, k * (L / m), G1 / 2 + 0.2, 1.6);
      }
      put(cream, L, 1.1, 0.25, CREAM, L / 2, top + 0.5, -0.15); put(metal, L, 0.06, 0.06, 0xdfe4e6, L / 2, top + 1.35, -0.15);
    });
    cream.push(box(16, 0.12, 9, 0xd8cdb8, -5.4, top + 0.06, -14.2)); cream.push(box(9.4, 0.4, 4.6, 0xf4efe4, -8.4, top + 0.3, -16)); pool.push(box(8.6, 0.06, 3.8, 0x35b6c4, -8.4, top + 0.5, -16));
    for (const a of [-11, -8, -5, -2]) { wood.push(box(0.7, 0.3, 1.9, 0xb98a58, a, top + 0.3, -11.9)); cream.push(cyl(0.03, 0.03, 2.3, 0xf4efe4, a + 1.4, top + 1.2, -11.9, 6), cyl(0.06, 1.3, 0.5, 0xf6f2ea, a + 1.4, top + 2.4, -11.9, 8)); }
    for (let a = -13; a < 12; a += 0.7) shrubs.push({ x: a, y: top + 0.4, z: -10.5, ry: r() * 6, s: r.range(0.6, 0.8) });
  }
  // ---- the entrance: a deep lit porch, bronze and glass doors, the lobby behind ----
  const LX = 14.25 + S;
  rose.push(box(4.2, 0.3, 12.4, 0xcbb9a4, 16.2 + S, 0.32, 0), box(1.2, 0.16, 12.8, 0xbba793, 18.8 + S, 0.22, 0));
  wood.push(box(0.12, G1 - 1, 12.2, 0xa8743f, LX, G1 / 2 + 0.2, 0)); for (let k = 0; k < 30; k++) wood.push(box(0.1, G1 - 1, 0.12, 0x7a4e2b, LX + 0.1, G1 / 2 + 0.2, -5.9 + k * 0.407));
  warm.push(box(3.6, 0.1, 12, 0xffe3b4, 16 + S, G1 - 0.36, 0)); wood.push(box(0.7, 1.05, 3.4, 0x5a3a24, 14.95 + S, 1, 2.7), box(0.85, 0.07, 3.6, 0xeee7da, 14.95 + S, 1.55, 2.7));
  for (let k = 0; k <= 8; k++) metal.push(box(0.14, G1 - 0.9, 0.12, 0x8a6a44, 16.7 + S, G1 / 2 + 0.1, -6 + k * 1.5)); for (const y of [0.55, 3.2, G1 - 0.45]) metal.push(box(0.14, 0.12, 12, 0x8a6a44, 16.7 + S, y, 0));
  clear.push(box(0.04, G1 - 1, 12, 0xffffff, 16.7 + S, G1 / 2 + 0.1, 0)); for (const q of [-1.7, -1.3, 1.3, 1.7]) metal.push(cyl(0.035, 0.035, 1.5, 0xd9ac62, 16.85 + S, 1.6, q, 8));
  for (const q of [-3.6, 0, 3.6]) { metal.push(cyl(0.015, 0.015, 1, 0x8a6a44, 15.6 + S, G1 - 0.9, q, 5)); lamp.push(cyl(0.34, 0.24, 0.5, 0xffe4b4, 15.6 + S, G1 - 1.6, q, 16)); }
  for (const q of [-7.2, 7.2]) { metal.push(box(0.2, 0.9, 0.3, BRONZE, 18.3 + S, 3.5, q)); lamp.push(box(0.16, 0.6, 0.22, 0xffe0a8, 18.42 + S, 3.5, q)); }
  const word = sign('RENAISSANCE', 6.2, 0.95, '#f3e8d6', 0, 0, 0), word2 = sign('RIVERSIDE HOTEL SAIGON', 9.6, 0.8, '#f3e8d6', 0, 0, 0), hang = (o, X, y, Z, t) => { o.position.set(X, y, Z); o.rotation.y = t; g.add(o); };
  const F = W / 2 + 0.78; hang(word, F, 14.7, 0, Math.PI / 2); hang(word2, F, 13.75, 0, Math.PI / 2); hang(medallion(1.75), W / 2 + 1.5, 17.5, 0, Math.PI / 2);
  hang(medallion(2.1), -1.4, TOP + 4.2, D / 2 + 0.62, 0); hang(medallion(1.9), W / 2 + 0.26, TOP + 3.4, 0, Math.PI / 2); hang(medallion(2.1), -1.4, TOP + 4.2, -D / 2 - 0.62, Math.PI);
  // planting on the ledge over the entrance and along the river side
  for (let q = -D / 2 - 1; q <= D / 2 + 1; q += 0.62) (r() < 0.2 ? blooms : shrubs).push({ x: 18.6 + S, y: G1 + 0.98, z: q, ry: r() * 6, s: r.range(0.5, 0.75) });
  for (let q = -W / 2 - 0.5; q <= W / 2 + 0.5; q += 0.62) (r() < 0.2 ? blooms : shrubs).push({ x: q, y: G1 + 0.98, z: D / 2 + 2, ry: r() * 6, s: r.range(0.5, 0.75) });
  // ---- the forecourt: hedges, a low iron fence and white lantern posts either side of the way in ----
  for (const [a, b] of [[-8.6, -4.2], [3.4, 10.6]]) {
    rose.push(box(1.5, 0.34, b - a, 0xcfc4b2, 23.2 + S, 0.19, (a + b) / 2)); for (let q = a + 0.4; q < b - 0.2; q += 0.42) for (const e of [-0.32, 0.32]) shrubs.push({ x: 23.2 + S + e, y: 0.3, z: q, ry: r() * 6, s: r.range(0.72, 0.86) });
    for (let q = a; q <= b + 0.01; q += 0.2) metal.push(box(0.035, 1.05, 0.035, 0x23262a, 22.2 + S, 0.55, q)); for (const y of [0.3, 1.05]) metal.push(box(0.05, 0.05, b - a, 0x23262a, 22.2 + S, y, (a + b) / 2));
  }
  for (const q of [-9.1, -3.7, 2.9, 11.1]) { cream.push(box(0.7, 0.3, 0.7, 0xf3efe6, 22.6 + S, 0.16, q), box(0.42, 2, 0.42, 0xf3efe6, 22.6 + S, 1.25, q), box(0.7, 0.14, 0.7, 0xf3efe6, 22.6 + S, 2.3, q), cyl(0.06, 0.52, 0.36, 0xf3efe6, 22.6 + S, 3.06, q, 4, 0, 0)); lamp.push(box(0.34, 0.5, 0.34, 0xffe8c0, 22.6 + S, 2.63, q)); }
  const mirror = () => coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 }), one = (list, mat, cast = true) => g.add(mesh(merge(list.map(clean)), mat, cast));
  one(rose, floodlit(std({ roughness: 0.6 }), 0xffc98c, 0.55, 12, 0.25)); one(cream, floodlit(std({ roughness: 0.66 }), 0xffd488, 0.6, 26, 0.5)); one(metal, std({ roughness: 0.45, metalness: 0.35 })); one(wood, boostAtNight(std({ emissive: 0xffa860, roughness: 0.6 }), 0.03, 0.26));
  one(glass, lightWindows(mirror(), PITCH, FL, true)); one(shop, glowAtNight(mirror(), 0xffc878, 0.35)); one(clear, std({ transparent: true, opacity: 0.16, roughness: 0.04, depthWrite: false }), false);
  one(warm, boostAtNight(std({ emissive: 0xffc98a, roughness: 0.7 }), 0.35, 1), false); one(lamp, glowAtNight(std({ roughness: 0.4 }), 0xffd898, 2.4), false);
  g.add(instances(shrub(627, [0x1f5a22, 0x2a6a28, 0x34752c]), leafMaterial, shrubs, false), instances(flowerClump(628, 0xf0587a), leafMaterial, blooms, false));
  g.add(lightPools([{ x: 20.4 + S, y: 0.1, z: 0, r: 6.5, halo: 0 }], { power: 0.7, color: 0xffd9a0 }));
  one(pool, glowAtNight(std({ roughness: 0.08, metalness: 0.1 }), 0x58d8e6, 0.5), false);
  g.position.set(x, 0, z); g.rotation.y = ry;

  return g;
}
