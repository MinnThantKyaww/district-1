// The south end of Ton Duc Thang at Me Linh square: the tall cream block with the Me Trang coffee shop at its foot, and the red corner cafe.
// Cream block from the user's Street View (Jun 2024) and photos of the cafe on toplist.vn / Bing Images: tall dark arched glazing between cream
// piers, a dark fascia with white METRANG COFFEE letters and the red ring, green vines hanging over the shop windows, low red and yellow plastic
// stools on the pavement. Red cafe from the older Street View notes (two red floors, a big ribbon bow, a dark gold-lined board): no photo of it
// was found now, so its windows, interior and roof terrace are my own design and the board only says CA PHE.
// Frame of tdtrow.js: +x to the river, +z south; OX = the building line. Real name used: Metrang Coffee.
import * as THREE from 'three';
import { box, cyl, ball, rod, paint, merge, mesh, instances, rng, v3 } from './kit.js';
import { soft, orb } from './shape3d.js';
import { kitOf, finish, sheet, std } from './landmark.js';
import { mirrored } from './materials.js';
import { lightPools } from './glow.js';
import { shrub, flowerClump, leafMaterial, plant, climber, shadeTree } from './plants.js';
import { turf, coping, beds } from './underBridge.js';

const OX = -30, H90 = Math.PI / 2;
const clear = () => mirrored(new THREE.MeshPhysicalMaterial({ color: 0xdcebec, roughness: 0.03, transparent: true, opacity: 0.11, depthWrite: false, specularIntensity: 1, ior: 1.9 }), 1.5);
// a face of a building: local x along it, y up, z outward
const face = (P, ang, cx, cz) => { const M = new THREE.Matrix4().makeRotationY(ang).setPosition(cx, 0, cz); return (b, ...gs) => gs.forEach((g) => (Array.isArray(b) ? b : P[b]).push(g.applyMatrix4(M))); };

// a wall 0.5 m thick with n tall arched openings, glass set deep behind it in floors, slim mullions and a moulded trim round every arch
function archWall(add, r, L, y0, y1, n, w, base, spring, fl, wall, trim, tint, frame) {
  const s = new THREE.Shape([[0, 0], [L, 0], [L, y1 - y0], [0, y1 - y0]].map((p) => new THREE.Vector2(...p))), p = L / n, R = w / 2;
  for (let i = 0; i < n; i++) { const c = p * (i + 0.5), q = new THREE.Path(); q.moveTo(c - R, base); q.lineTo(c + R, base); q.lineTo(c + R, spring); q.absarc(c, spring, R, 0, Math.PI, false); q.lineTo(c - R, base); s.holes.push(q);
    const u = c - L / 2, top = spring + R, k = Math.max(1, Math.round((top - base) / fl)), f = (top - base) / k;
    add('stone', paint(new THREE.TorusGeometry(R + 0.13, 0.11, 6, 26, Math.PI).translate(u, y0 + spring, 0.02), trim), soft(0.34, 0.5, 0.3, 0.04, trim, u, y0 + top + 0.16, 0.1), box(w + 0.6, 0.16, 0.4, trim, u, y0 + base - 0.06, 0.1)); for (const e of [-1, 1]) add('stone', box(0.2, spring - base, 0.14, trim, u + e * (R + 0.13), y0 + (base + spring) / 2, 0.04));
    for (let j = 0; j < k; j++) { const y = y0 + base + f * j, sp = k > 1 ? 0.62 : 0; for (const e of [-1, 1]) add(r() < 0.24 ? 'lit' : 'glass', box(R - 0.05, f - sp, 0.06, tint[Math.floor(r() * tint.length)], u + e * R / 2, y + sp + (f - sp) / 2, -0.36));
      if (sp) add('dark', box(w, sp, 0.1, 0x2c3a44, u, y + sp / 2, -0.35)), add('metal', box(w, 0.07, 0.14, frame, u, y + sp, -0.3)); if (k > 1) add('metal', box(w, 0.05, 0.1, frame, u, y + sp + (f - sp) * 0.7, -0.3)); if (r() < 0.3) add('blind', box(R - 0.1, f * 0.3, 0.02, 0xefe6d2, u - R / 2, y + f * 0.84, -0.32)); }
    for (const e of [-1, 0, 1]) add('metal', box(e ? 0.09 : 0.07, top - base, 0.14, frame, u + e * (R - 0.04), y0 + (base + top) / 2, -0.29)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 18 }); g.deleteAttribute('uv'); add('stone', paint(g.translate(-L / 2, y0, -0.5), wall));
}
// a shopfront: clear glass between slim frames, a pair of doors, and the lit room behind it
function shopfront(add, pane, L, y0, y1, n, door, col) {
  const w = L / n; for (let i = 0; i < n; i++) { const u = -L / 2 + w * (i + 0.5); add(pane, box(w - 0.08, y1 - y0, 0.03, 0xffffff, u, (y0 + y1) / 2, -0.12));
    if (i === door) { for (const e of [-0.12, 0.12]) add('metal', rod(v3(u + e, y0 + 0.8, 0), v3(u + e, y0 + 1.9, 0), 0.025, 0.025, 0xd2a659, 8)); add('metal', box(0.07, y1 - y0, 0.1, col, u, (y0 + y1) / 2, -0.1)); } else add('metal', box(w, 0.42, 0.14, col, u, y0 + 0.21, -0.1)); }
  for (let i = 0; i <= n; i++) add('metal', box(0.11, y1 - y0, 0.16, col, -L / 2 + w * i, (y0 + y1) / 2, -0.1)); for (const y of [y0, y1 - 0.62, y1]) add('metal', box(L, 0.09, 0.16, col, 0, y, -0.1));
}
function room(add, r, L, D, y0, y1, { wall, wood, open = false }) {
  const zc = -0.3 - D / 2, h = y1 - y0; add('stone', box(L, 0.08, D, 0xb79a78, 0, y0, zc)); for (let i = 1; i < L / 1.2; i++) add('dark', box(0.02, 0.085, D, 0x8d7355, -L / 2 + i * 1.2, y0 + 0.012, zc));
  add('blind', box(L, 0.1, D, 0xf3ead8, 0, y1 + 0.1, zc), box(L, h, 0.12, wall, 0, y0 + h / 2, -0.3 - D)); for (const e of open ? [-1] : [-1, 1]) add('blind', box(0.12, h, D, wall, e * (L / 2 - 0.06), y0 + h / 2, zc));
  // counter, back shelves with jars, menu boards, a coffee machine
  const cx = -L * 0.14, cl = L * 0.5; add('dark', box(cl, 1.02, 0.7, wood, cx, y0 + 0.55, 1.5 - D)); add('stone', box(cl + 0.16, 0.07, 0.84, 0xeee7da, cx, y0 + 1.09, 1.5 - D)); for (let i = 0; i < cl / 0.24; i++) add('dark', box(0.05, 0.86, 0.04, 0x8a6040, cx - cl / 2 + 0.12 + i * 0.24, y0 + 0.55, 1.87 - D));
  add('metal', soft(0.9, 0.5, 0.5, 0.06, 0xc9cdd0, cx + cl * 0.28, y0 + 1.38, 1.45 - D)); for (const y of [1.55, 2.05]) { add('dark', box(cl, 0.05, 0.32, wood, cx, y0 + y, -0.1 - D)); for (let i = 0; i < cl / 0.3; i++) if (r() < 0.8) add('stone', cyl(0.07, 0.07, 0.15 + r() * 0.1, [0xd8482f, 0xf0e2c0, 0x5d7f4a, 0xc78c3c, 0x6b4630][Math.floor(r() * 5)], cx - cl / 2 + 0.2 + i * 0.3, y0 + y + 0.13, -0.1 - D, 10)); }
  for (let i = 0; i < 3; i++) add('warm', box(cl / 3 - 0.14, 0.46, 0.05, 0xfff0d2, cx + (i - 1) * cl / 3, y0 + 2.72, -0.2 - D));
  for (let i = 0; i < Math.floor(L / 1.7); i++) { const u = -L / 2 + 1 + i * 1.7; add('metal', rod(v3(u, y1, -1.7), v3(u, y1 - 0.62, -1.7), 0.012, 0.012, 0x2a2622, 4)); add('dark', cyl(0.05, 0.2, 0.16, 0x3a2c22, u, y1 - 0.68, -1.7, 14)); add('warm', ball(0.1, 0xfff0cc, u, y1 - 0.79, -1.7, 1)); }
  for (let i = 0; i < Math.floor(L / 2.6); i++) { const u = -L / 2 + 1.5 + i * 2.6; add('dark', cyl(0.36, 0.36, 0.05, 0x8a6040, u, y0 + 0.75, -1.45, 20), cyl(0.04, 0.05, 0.72, 0x2a2622, u, y0 + 0.38, -1.45, 8)); for (const e of [-1, 1]) add('dark', soft(0.4, 0.06, 0.4, 0.02, 0x6d4a32, u + e * 0.68, y0 + 0.46, -1.45), soft(0.05, 0.42, 0.38, 0.02, 0x6d4a32, u + e * 0.88, y0 + 0.72, -1.45), cyl(0.03, 0.03, 0.42, 0x2a2622, u + e * 0.68, y0 + 0.24, -1.45, 6)); }
}
function stool(P, x, y, z, c, h = 0.3) { P.stone.push(soft(0.3, 0.035, 0.3, 0.015, c, x, y + h, z)); for (const a of [-1, 1]) for (const b of [-1, 1]) P.stone.push(rod(v3(x + a * 0.15, y, z + b * 0.15), v3(x + a * 0.11, y + h, z + b * 0.11), 0.02, 0.02, c, 5)); for (const a of [-1, 1]) P.stone.push(box(0.24, 0.03, 0.02, c, x, y + h * 0.45, z + a * 0.13)); }

export function creamBlock(G) {
  const P = kitOf(), r = rng(1948), A = 274, B = 294, C = 284, D = 14, H = 27, GF = 4.6, W = 0xece5d2, T = 0xf8f2e2, tint = [0x7f9fae, 0x7595a6, 0x8aa8b5], pane = [], cx = OX - D / 2;
  P.stone.push(box(D - 1.7, H - GF, B - A - 1.7, 0x3a464e, cx, (H + GF) / 2, C), box(D - 0.6, 0.5, B - A - 0.6, W, cx, GF - 0.05, C), box(D, 0.4, B - A, 0xbdb6a6, cx, H - 0.1, C), box(D - 5.4, GF, B - A - 0.6, 0x8d8578, cx - 2.4, GF / 2, C));
  const F = [[face(P, H90, OX, C), 20, 5, GF], [face(P, -H90, OX - D, C), 20, 5, GF], [face(P, 0, cx, B), D, 3, 8.2], [face(P, Math.PI, cx, A), D, 3, 15.6]];
  for (const [add, L, n, y0] of F) { const h = H - y0, p = L / n; archWall(add, r, L, y0, H, n, 2.3, 0.7, h - 3.6, 3.2, W, T, tint, 0xd3d6d4);
    for (let i = 0; i <= n; i++) { const u = Math.max(-L / 2 + 0.3, Math.min(L / 2 - 0.3, -L / 2 + p * i)); add('stone', box(0.72, h, 0.36, T, u, y0 + h / 2, 0.16), box(0.92, 0.5, 0.5, T, u, y0 + 0.3, 0.2), box(0.92, 0.35, 0.5, T, u, H - 0.9, 0.2)); }
    add('stone', box(L + 0.7, 0.35, 0.8, T, 0, H - 0.45, 0.3), box(L + 1.0, 0.3, 1.1, T, 0, H + 0.1, 0.4), box(L + 0.3, 0.3, 0.6, T, 0, y0 + 0.05, 0.24)); for (let u = -L / 2 + 0.3; u < L / 2; u += 0.7) add('stone', box(0.3, 0.26, 0.42, T, u, H - 0.72, 0.42)); }
  // the back: the convenience shop, dark frames and lit glass under its own board
  { const add = F[1][0]; for (let i = 0; i < 6; i++) add('lit', box(3.0, 3.1, 0.06, 0x9fb6ba, -8.1 + i * 3.24, 1.9, -0.2)); for (let i = 0; i <= 6; i++) add('metal', box(0.12, 3.3, 0.16, 0x2b3136, -9.72 + i * 3.24, 1.9, -0.12)); add('stone', box(20, 1.0, 0.4, W, 0, 4.1, -0.1), box(20, 0.34, 0.5, 0x9b9488, 0, 0.17, -0.1)); add('metal', box(20, 0.1, 1.3, 0x3a4146, 0, 3.55, 0.55)); }
  // the coffee shop on the street
  { const add = F[0][0], S = 18.6, k = 0x2b2622; add('stone', box(20, 0.3, 1.0, 0x9b9488, 0, 0.15, 0)); for (const e of [-1, 1]) add('dark', box(0.7, GF - 0.3, 0.6, 0x4a3a2e, e * 9.65, GF / 2, -0.2)); shopfront(add, pane, S, 0.32, 3.42, 7, 3, k); room(add, r, S, 4.4, 0.3, 3.7, { wall: 0xd8b48a, wood: 0x6a4630 });
    add('dark', box(20.1, 1.15, 0.36, 0x3b2f27, 0, 4.02, 0.08), box(20.3, 0.1, 0.62, 0x231c18, 0, 4.62, 0.18), box(20.2, 0.08, 0.5, 0x231c18, 0, 3.44, 0.14)); for (let i = 0; i < 50; i++) add('dark', box(0.03, 1.08, 0.02, 0x2a211b, -9.8 + i * 0.4, 4.02, 0.27)); add('warm', box(18, 0.04, 0.05, 0xfff0d0, 0, 3.39, 0.34)); }
  const sign = sheet(9.6, 1.0, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; const x = h * 0.62; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, h / 2, h * 0.46, 0, 7); c.fill(); c.strokeStyle = '#d3232c'; c.lineWidth = h * 0.09; c.beginPath(); c.arc(x, h / 2, h * 0.36, 0.5, 5.8); c.stroke(); c.fillStyle = '#d3232c'; c.font = `900 ${h * 0.4}px Arial, sans-serif`; c.fillText('M', x, h * 0.53); c.fillStyle = '#fff'; c.font = `900 ${h * 0.74}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`; c.fillText('METRANG COFFEE', w * 0.555, h * 0.54); }, 0.5); sign.position.set(OX + 0.3, 4.03, C); G.add(sign);
  // vines: grown along the board and hanging in uneven strands over the windows, open at the door
  const vine = (a, b, seed) => { const v = [], q = rng(seed); for (let z = a, i = 0; z <= b; z += 0.34, i++) v.push(v3(OX + 0.46 + (i % 3) * 0.06, i % 2 ? 3.42 - q.range(0.35, 1.05) : 3.5, z)); G.add(plant(climber(v, seed, [0x3d7a2c, 0x4f9135, 0x67a644], [0x8fc24c, 0x79b03f]), [{ x: 0, y: 0, z: 0 }], false)); }; vine(274.6, 282.4, 811); vine(285.6, 293.4, 812);
  // clipped green troughs under the windows, then the low stools and tray tables
  const hedge = [], fl = []; for (const [a, b] of [[274.9, 282.0], [286.0, 293.1]]) { P.dark.push(box(0.6, 0.5, b - a, 0x4a3a2e, OX + 0.95, 0.27, (a + b) / 2)); P.stone.push(box(0.68, 0.06, b - a + 0.08, 0x6a5444, OX + 0.95, 0.54, (a + b) / 2)); for (let z = a + 0.25; z < b; z += 0.42) { hedge.push({ x: OX + 0.95, y: 0.48, z, s: 0.62 + r() * 0.16, ry: z * 3 }); if (r() < 0.45) fl.push({ x: OX + 1.12, y: 0.6, z, s: 0.55, ry: z }); } }
  for (const [z, k] of [[276, 0], [278.4, 1], [280.8, 2], [287.2, 3], [289.6, 4], [292, 5]]) { stool(P, OX + 2.1, 0.03, z, 0xf2c417, 0.36); P.stone.push(cyl(0.2, 0.2, 0.02, 0xd9dde0, OX + 2.1, 0.42, z, 16)); for (const e of [-0.09, 0.09]) P.frame.push(cyl(0.035, 0.028, 0.1, 0xfffaf2, OX + 2.1 + e, 0.48, z, 8)); [[-0.62, 0.1], [0.62, -0.1], [0.05, 0.68]].forEach(([dx, dz], i) => stool(P, OX + 2.1 + dx, 0.03, z + dz, (i + k) % 3 ? 0xd8262b : 0xf2c417)); }
  G.add(instances(shrub(71, [0x3f7f2e, 0x579a3b]), leafMaterial, hedge, false), instances(flowerClump(72, 0xffffff), leafMaterial, fl, false), mesh(merge(pane), clear(), false), lightPools([277, 281, 287, 291].map((z) => ({ x: OX + 2.2, y: 0.05, z, r: 4, hy: 2.6, halo: 0.01 })), { power: 0.8, color: 0xffd09a }));
  finish(G, P, 1.35);
}

export function redCafe(G) {
  const P = kitOf(), r = rng(306), Z0 = 294.1, Z1 = 306, S = Z1 - Z0, C = (Z0 + Z1) / 2, H = 7.7, GF = 4.15, RD = 0xb92f28, RD2 = 0x8f211d, T = 0xf6ead2, K = 0x241d1a, D = 12, cx = OX - D / 2, pane = [], tint = [0x86a3ad, 0x7a98a4];
  const front = face(P, H90, OX, C), south = face(P, 0, cx, Z1), back = face(P, -H90, OX - D, C);
  P.stone.push(box(D + 0.7, 0.3, S + 0.5, 0xa89f90, cx, 0.15, C), box(D - 1.4, H - GF, S - 1.2, 0x4a2a26, cx, (H + GF) / 2, C), box(D - 0.2, 0.3, S - 0.2, 0xd9cfbc, cx, H - 0.1, C), box(2.6, GF, S - 0.3, 0x6b3a30, OX - D + 1.4, GF / 2, C), box(D, GF, 0.3, RD, cx, GF / 2, Z0 + 0.15));
  for (const [add, L, n] of [[front, S, 4], [south, D, 4], [back, S, 4]]) { archWall(add, r, L, GF, H, n, 1.55, 0.75, 1.95, 9, RD, T, tint, 0x3a2a24);
    add('stone', box(L + 0.5, 0.26, 0.6, T, 0, H - 0.2, 0.2), box(L + 0.9, 0.22, 0.95, T, 0, H + 0.06, 0.32), box(L + 0.2, 0.2, 0.42, T, 0, GF + 0.12, 0.16)); for (let u = -L / 2 + 0.25; u < L / 2; u += 0.5) add('stone', box(0.2, 0.2, 0.34, T, u, H - 0.42, 0.2));
    for (let i = 0; i <= n; i++) add('stone', soft(0.42, H - GF - 0.4, 0.2, 0.03, RD2, Math.max(-L / 2 + 0.21, Math.min(L / 2 - 0.21, -L / 2 + L / n * i)), (H + GF) / 2, 0.06));
    for (let i = 0; i < n; i++) { const u = -L / 2 + L / n * (i + 0.5); add('dark', soft(1.9, 0.3, 0.36, 0.03, 0x4a2f22, u, GF + 0.56, 0.32)); }
    // the parapet: turned balusters between red piers
    add('stone', box(L, 0.12, 0.24, T, 0, H + 1.0, 0)); for (let i = 0; i < L / 0.34; i++) add('stone', cyl(0.05, 0.085, 0.72, T, -L / 2 + 0.17 + i * 0.34, H + 0.56, 0, 7)); for (let i = 0; i <= n; i++) add('stone', box(0.44, 1.05, 0.44, RD, -L / 2 + L / n * i, H + 0.6, 0), box(0.56, 0.12, 0.56, T, -L / 2 + L / n * i, H + 1.16, 0)); }
  // the street floor on two sides: clear glass between red panelled piers, the board above; one room behind both
  for (const [add, L, door] of [[front, S, 1], [south, D - 2.8, 9]]) { const o = add === south ? 1.4 : 0, inner = L - 0.9, sh = (b, ...g) => add(b, ...g.map((q) => q.translate(o, 0, 0))); shopfront(sh, pane, inner, 0.32, 3.2, 4, door, K);
    for (const e of [-1, 1]) sh('stone', soft(0.5, 3.1, 0.5, 0.04, RD, e * (L / 2 - 0.22), 1.75, -0.1), box(0.3, 1.9, 0.06, RD2, e * (L / 2 - 0.22), 1.9, 0.16), box(0.6, 0.4, 0.62, 0x9d9484, e * (L / 2 - 0.22), 0.5, -0.08)); }
  south('stone', box(2.9, GF, 0.4, RD, -D / 2 + 1.4, GF / 2, -0.2)); for (const y of [1.3, 2.8]) south('stone', box(2.1, 1.1, 0.05, RD2, -D / 2 + 1.4, y, 0.02)); back('stone', box(S, GF, 0.4, RD, 0, GF / 2, -0.2)); for (let i = 0; i < 4; i++) back('stone', box(2.1, 2.6, 0.05, RD2, -S / 2 + S / 4 * (i + 0.5), 2.0, 0.02));
  for (const [add, L] of [[front, S], [south, D], [back, S]]) { add('dark', box(L + 0.2, 0.9, 0.34, K, 0, 3.68, 0.1)); for (const y of [3.27, 4.09]) add('metal', box(L + 0.24, 0.05, 0.38, 0xd8ab4a, 0, y, 0.11)); }
  room(front, r, S - 0.5, 8.6, 0.3, 3.35, { wall: 0xe6c79a, wood: 0x6a3a2a, open: true });
  // the terrace: a floor of patterned cement tiles under the outside tables, with a stone edge (my own design; the paving here was one plain pattern)
  { const list = [], TILE = 0.6, tones = [0xe9dcc3, 0xb5543f, 0x4f6f6a]; for (const [x0, x1, z0, z1] of [[OX + 0.55, OX + 4.75, 294.4, 311.2], [OX - 11.45, OX + 0.55, 306.4, 311.2]]) {
    const nx = Math.round((x1 - x0) / TILE), nz = Math.round((z1 - z0) / TILE), a = (x1 - x0) / nx, b = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + a * (i + 0.5), z = z0 + b * (j + 0.5), d = (i + j) % 2; list.push(paint(new THREE.PlaneGeometry(a - 0.015, b - 0.015).rotateX(-H90).translate(x, 0.06, z), tones[d ? 0 : (i % 4 === j % 4 ? 2 : 1)])); if (d) list.push(paint(new THREE.CircleGeometry(0.13, 4).rotateX(-H90).translate(x, 0.064, z), 0xb5543f)); } }
    for (const [w, d, x, z] of [[0.16, 16.96, OX + 4.83, 302.8], [16.36, 0.16, OX - 3.35, 311.28], [0.16, 4.8, OX - 11.53, 308.8], [4.36, 0.16, OX + 2.65, 294.32]]) list.push(box(w, 0.08, d, 0x8f877a, x, 0.04, z));
    G.add(mesh(merge(list.map((q) => { const f = q.index ? q.toNonIndexed() : q; f.deleteAttribute('uv'); return f; })), std({ roughness: 0.6 }), false)); }
  const draw = (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f0c767'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${h * 0.74}px Georgia, "Times New Roman", serif`; c.fillText('CÀ PHÊ', w / 2, h * 0.54); c.fillRect(w * 0.06, h * 0.49, w * 0.16, h * 0.04); c.fillRect(w * 0.78, h * 0.49, w * 0.16, h * 0.04); };
  const a = sheet(5.4, 0.8, 768, draw, 0.75), b = sheet(5.4, 0.8, 768, draw, 0.75); a.position.set(OX + 0.3, 3.7, C); b.rotation.y = -H90; b.position.set(cx + 0.6, 3.7, Z1 + 0.3); G.add(a, b);
  // flower boxes, roof terrace planting, wall lanterns
  const green = [], pink = [], white = []; const boxes = (n, L, at) => { for (let i = 0; i < n; i++) for (let k = -3; k <= 3; k++) { const [x, z] = at(-L / 2 + L / n * (i + 0.5) + k * 0.26); (k % 2 ? green : pink).push({ x, y: GF + 0.66, z, s: k % 2 ? 0.5 : 0.75, ry: k * 2 + i }); } }; boxes(4, S, (u) => [OX + 0.34, C - u]); boxes(4, D, (u) => [cx + u, Z1 + 0.34]);
  for (let i = 0; i < 9; i++) { green.push({ x: OX - 0.8, y: H + 0.4, z: Z0 + 0.8 + i * 1.3, s: 1.0 + r() * 0.3, ry: i }, { x: OX - 1.6 - i * 1.2, y: H + 0.4, z: Z1 - 0.8, s: 1.0 + r() * 0.3, ry: i * 2 }); if (i % 2) white.push({ x: OX - 0.75, y: H + 0.7, z: Z0 + 0.8 + i * 1.3, s: 1, ry: i }); } P.dark.push(box(0.7, 0.45, S - 1, 0x4a2f22, OX - 0.8, H + 0.27, C), box(D - 1.8, 0.45, 0.7, 0x4a2f22, cx - 0.4, H + 0.27, Z1 - 0.8));
  for (const z of [Z0 + 0.25, Z1 - 0.25]) { P.metal.push(cyl(0.11, 0.07, 0.07, K, OX + 0.36, 2.94, z, 6), cyl(0.03, 0.12, 0.12, K, OX + 0.36, 3.3 - 0.02, z, 6)); P.warm.push(cyl(0.09, 0.06, 0.26, 0xffe6b0, OX + 0.36, 3.1, z, 6)); }
  // the ribbon bow over the front: two folded loops, a knot and two tails with cut ends
  const ribbon = (pts, hole, depth, m) => { const s = new THREE.Shape(pts); if (hole) s.holes.push(new THREE.Path(hole)); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 4 }); g.deleteAttribute('uv'); return paint(g.translate(0, 0, -depth / 2).applyMatrix4(m), 0xd8322b); };
  const loop = (k, n = 34) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return new THREE.Vector2(1.35 + Math.cos(t) * 1.35 * k, Math.sin(t) * (0.42 + 0.34 * (1 + Math.cos(t)) / 2) * k + 0.12 * (1 + Math.cos(t))); }), BY = H + 2.0, base = new THREE.Matrix4().makeRotationY(H90).setPosition(OX + 0.15, BY, C);
  for (const e of [0, Math.PI]) P.frame.push(ribbon(loop(1), loop(0.78), 0.75, base.clone().multiply(new THREE.Matrix4().makeRotationY(e)).multiply(new THREE.Matrix4().makeRotationZ(0.14)))); P.frame.push(paint(soft(0.95, 0.72, 0.66, 0.16, 0xc4271f, OX + 0.15, BY + 0.04, C), 0xc4271f));
  for (const e of [-1, 1]) P.frame.push(ribbon([[0, 0], [0.62, 0.05], [1.45, -1.55], [0.98, -1.42], [0.72, -1.78]].map(([x, y]) => new THREE.Vector2(x * e, y)), null, 0.08, base.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.15, 0.42))));
  // tables outside, front and corner, under two cream umbrellas
  for (const [x, z] of [[-27.4, 297.2], [-27.4, 300.4], [-27.4, 303.6], [-33.4, 308.6], [-37.4, 308.6]]) { P.stone.push(cyl(0.38, 0.38, 0.05, 0xf1ebdf, x, 0.76, z, 24), cyl(0.27, 0.3, 0.05, K, x, 0.06, z, 18)); P.metal.push(cyl(0.035, 0.035, 0.7, K, x, 0.4, z, 8)); for (const e of [-0.12, 0.12]) P.frame.push(cyl(0.05, 0.035, 0.08, 0xffffff, x + e, 0.82, z + e, 10));
    for (const e of [-1, 1]) { const q = z + e * 0.82; P.stone.push(soft(0.46, 0.06, 0.44, 0.02, 0xb98a55, x, 0.46, q), soft(0.44, 0.4, 0.05, 0.02, 0xb98a55, x, 0.74, q + e * 0.22)); for (const i of [-1, 1]) for (const j of [-1, 1]) P.stone.push(rod(v3(x + i * 0.2, 0.03, q + j * 0.18), v3(x + i * 0.18, 0.46, q + j * 0.16), 0.02, 0.02, 0x8f6236, 5)); } }
  for (const [x, z] of [[-27.4, 298.8], [-27.4, 302.0], [-35.4, 308.6]]) { P.metal.push(cyl(0.035, 0.035, 2.7, 0xb08a5a, x, 1.4, z, 10)); P.stone.push(cyl(0.3, 0.34, 0.12, 0x7d766b, x, 0.08, z, 18)); const g = new THREE.ConeGeometry(1.45, 0.62, 8, 1, true); g.deleteAttribute('uv'); const u = g.clone().scale(0.97, 0.94, 0.97); u.index && u.setIndex([...u.index.array].reverse()); u.computeVertexNormals(); P.frame.push(paint(g.translate(x, 2.78, z), 0xf7edd8), paint(u.translate(x, 2.76, z), 0xe4d6ba)); P.frame.push(ball(0.06, 0xb08a5a, x, 3.13, z, 1)); for (let i = 0; i < 8; i++) { const t = (i + 0.5) / 8 * Math.PI * 2; P.frame.push(box(1.08, 0.16, 0.02, i % 2 ? 0xc9302a : 0xf7edd8, 0, 0, 0).rotateY(-t + H90).translate(x + Math.cos(t) * 1.335, 2.4, z + Math.sin(t) * 1.335)); } }
  for (const [x, z] of [[-28.6, 295.2], [-28.6, 305.4], [-31.2, 307.6], [-41.0, 307.6]]) { P.stone.push(cyl(0.46, 0.34, 0.7, 0xe9dfca, x, 0.38, z, 26), cyl(0.5, 0.5, 0.08, 0xf6eedc, x, 0.74, z, 26), cyl(0.42, 0.42, 0.03, 0x4a3524, x, 0.78, z, 20)); green.push({ x, y: 0.7, z, s: 1.05, ry: x }); for (let i = 0; i < 5; i++) pink.push({ x: x + Math.cos(i * 1.26) * 0.28, y: 0.76, z: z + Math.sin(i * 1.26) * 0.28, s: 0.7, ry: i }); }
  G.add(instances(shrub(73, [0x3f7f2e, 0x579a3b]), leafMaterial, green), instances(flowerClump(74, 0xe8559b), leafMaterial, pink, false), instances(flowerClump(75, 0xffffff), leafMaterial, white, false), mesh(merge(pane), clear(), false), plant(shadeTree(91, [0xd83a8c, 0xea62a8]), [{ x: -25.2, y: 0.02, z: 309.6, ry: 1, s: 0.86 }]),
    lightPools([[-28, 297.4], [-28, 302.6], [-34, 308], [-38.5, 308]].map(([x, z]) => ({ x, y: 0.05, z, r: 4, hy: 2.6, halo: 0.01 })), { power: 0.8, color: 0xffc48a })); finish(G, P, 1.35);
}

// the strip between the barracks and their street wall: a lawn with a stone edge, flower beds and three small flowering trees
export function barracksYard(G) {
  const kerb = []; for (const [i, q] of [[[-34.9, 216.8], [-34.9, 241.2], [-24.7, 241.2], [-24.7, 216.8]], [[-34.9, 252.8], [-34.9, 259.6], [-26.8, 259.6], [-26.8, 252.8]]].entries()) { G.add(turf(q, 0.12, 0x5f9038)); coping(q, 0.11, kerb); G.add(beds(q, 0.12, { seed: 51 + i })); } G.add(mesh(merge(kerb), std({ roughness: 0.85 })));
  G.add(plant(shadeTree(93, [0xf6e9a8, 0xffffff, 0x5a9a3a]), [220.5, 229, 237.5].map((z, i) => ({ x: -30, y: 0.1, z, ry: i * 2, s: 0.72 }))));
}
