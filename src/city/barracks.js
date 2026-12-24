// The old yellow Ba Son naval barracks on Ton Duc Thang and the egg-coffee cafe 3T at its south end (1A Ton Duc Thang).
// Cafe from photos on hcm360.net and in Bing Images: a one-storey dark timber front standing against the yellow building, carved square panels on
// the fascia, a white hand-lettered name, a row of yellow chrysanthemum pots along the top, red paper lanterns, low folding chairs on the
// pavement, a bougainvillea at the north end. Above it the same photos show the yellow wall with green window frames and, to the north, open
// galleries with white balustrades. Red tile roofs from the Google satellite view. Guesses: the end wing, the pavilion, everything indoors.
// Frame of tdtrow.js: +x to the river, +z south; OX = the building front. Real name used: 3T Ca Phe Trung.
import * as THREE from 'three';
import { box, cyl, ball, rod, paint, merge, mesh, instances, rng, v3 } from './kit.js';
import { soft, orb } from './shape3d.js';
import { kitOf, finish, sheet, std } from './landmark.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { shrub, flowerClump, leafMaterial, plant, shadeTree } from './plants.js';

const FX = -21, OX = FX - 15, Y = 0xf0cb82, Y2 = 0xe9bf72, W = 0xf6eedb, W2 = 0xe6dcc4, G1 = 0x2f6a52, G2 = 0x3d7d62, TILE = 0xb4573c;

// a hip roof with raised tile ribs on the two long slopes
function hip(P, x0, x1, z0, z1, y, h) {
  const m = (x0 + x1) / 2, e = (x1 - x0) / 2, a = z0 + e, b = z1 - e, V = [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [m, y + h, a], [m, y + h, b]], g = new THREE.BufferGeometry(), t = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((i) => V[i]), 3)); g.computeVertexNormals(); g.setIndex(t.map((_, i) => i)); P.stone.push(paint(g, TILE));
  for (let z = z0 + 0.35; z < z1; z += 0.62) { const k = Math.min(1, (z - z0) / e, (z1 - z) / e); for (const s of [-1, 1]) P.stone.push(rod(v3(m + s * e, y + 0.03, z), v3(m + s * e * (1 - k), y + h * k + 0.03, z), 0.07, 0.07, 0xa04a32, 5)); }
  P.stone.push(rod(v3(m, y + h, a), v3(m, y + h, b), 0.16, 0.16, 0xc46a4c, 8)); for (const [i, j] of [[0, 4], [1, 4], [2, 5], [3, 5]]) P.stone.push(rod(v3(...V[i]), v3(...V[j]), 0.13, 0.13, 0xc46a4c, 7));
  P.frame.push(box(x1 - x0 + 0.5, 0.22, z1 - z0 + 0.5, W, m, y - 0.08, (z0 + z1) / 2));
}
// a wall with arched openings, 0.5 thick, its face at x
function arcade(P, x, z0, z1, h, n, w, spring, sill = 0) {
  const s = new THREE.Shape([[0, 0], [z1 - z0, 0], [z1 - z0, h], [0, h]].map((p) => new THREE.Vector2(...p))), p = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const c = p * (i + 0.5), q = new THREE.Path(); q.moveTo(c - w / 2, sill + 0.01); q.lineTo(c + w / 2, sill + 0.01); q.lineTo(c + w / 2, spring); q.absarc(c, spring, w / 2, 0, Math.PI, false); q.lineTo(c - w / 2, sill + 0.01); s.holes.push(q);
    const t = new THREE.TorusGeometry(w / 2 + 0.12, 0.09, 6, 22, Math.PI); t.rotateY(-Math.PI / 2); P.frame.push(paint(t.translate(x + 0.02, spring, z0 + c), W), soft(0.24, 0.42, 0.3, 0.03, W, x + 0.06, spring + w / 2 + 0.14, z0 + c)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 14 }); g.rotateY(-Math.PI / 2); g.translate(x, 0, z0); g.deleteAttribute('uv'); P.stone.push(paint(g, Y));
}
// a green-framed window with louvred shutters folded back, a white surround and a sill; f = the wall plane, facing +x (or -z / +z with ax 'x')
function win(P, r, ax, f, along, y, w, h, shutters = true, n = 1) {
  const b = (l, L, H, D, c, a, yy, o) => l.push(ax === 'z' ? box(D, H, L, c, f + n * o, yy, a) : box(L, H, D, c, a, yy, f + n * o));
  b(P.frame, w + 0.44, h + 0.44, 0.1, W, along, y, 0.02); b(r() < 0.35 ? P.lit : P.glass, w, h, 0.06, 0x54707a, along, y, 0.06); b(P.frame, w + 0.7, 0.13, 0.34, W2, along, y - h / 2 - 0.2, 0.15); b(P.frame, w + 0.6, 0.14, 0.24, W, along, y + h / 2 + 0.26, 0.1);
  for (const q of [-0.5, 0, 0.5]) b(P.dark, 0.08, h, 0.07, G1, along + q * (w - 0.08), y, 0.1); for (const q of [-0.5, 0.18, 0.5]) b(P.dark, w, 0.07, 0.07, G1, along, y + q * (h - 0.07), 0.1);
  if (shutters) for (const s of [-1, 1]) { const a = along + s * (w / 2 + 0.3); b(P.dark, 0.5, h, 0.06, G2, a, y, 0.12); for (let k = 0; k < 9; k++) b(P.dark, 0.38, 0.03, 0.03, G1, a, y - h / 2 + h * (k + 0.5) / 9, 0.165); }
}
function rail(P, x, z0, z1, y) {
  P.frame.push(box(0.26, 0.12, z1 - z0, W, x, y + 0.92, (z0 + z1) / 2), box(0.24, 0.12, z1 - z0, W, x, y + 0.14, (z0 + z1) / 2)); const n = Math.round((z1 - z0) / 0.3); for (let i = 0; i < n; i++) P.frame.push(cyl(0.05, 0.085, 0.68, W, x, y + 0.54, z0 + (z1 - z0) * (i + 0.5) / n, 7));
}

export function barracks(G) {
  const P = kitOf(), r = rng(1886), band = (z0, z1, y, h = 0.3, d = 0.55) => P.frame.push(box(d, h, z1 - z0, W, OX + d / 2 - 0.1, y, (z0 + z1) / 2)), lamps = [];
  // ---- the end wing: two floors of tall arched windows between white pilasters, a red hip roof ----
  { const a = 214, b = 232, D = 14, H = 10.6; P.stone.push(box(D - 0.5, H, b - a, Y, OX - 0.5 - (D - 0.5) / 2, H / 2, (a + b) / 2)); arcade(P, OX, a, b, 5.1, 5, 1.7, 3.1, 0.9);
    const up = []; const Q = { ...P, stone: up, frame: [] }; arcade(Q, OX, a, b, 5.5, 5, 1.6, 3.2, 0.9); for (const g of [...up, ...Q.frame]) g.translate(0, 5.1, 0); P.stone.push(...up); P.frame.push(...Q.frame);
    for (const y of [0, 5.1]) for (let i = 0; i < 5; i++) { const z = a + 3.6 * (i + 0.5); (r() < 0.4 ? P.lit : P.glass).push(box(0.06, 3.4, 1.9, 0x54707a, OX - 0.42, y + 2.5, z)); for (const q of [-0.4, 0, 0.4]) P.dark.push(box(0.07, 3.3, 0.07, G1, OX - 0.36, y + 2.5, z + q * 1.6)); for (const q of [1.9, 3.1]) P.dark.push(box(0.07, 0.07, 1.7, G1, OX - 0.36, y + q, z)); P.frame.push(box(0.4, 0.14, 2.2, W2, OX + 0.12, y + 0.84, z)); }
    for (let i = 0; i <= 5; i++) { const z = Math.min(b - 0.3, Math.max(a + 0.3, a + 3.6 * i)); P.frame.push(box(0.3, H - 0.4, 0.6, W, OX + 0.12, H / 2, z), box(0.42, 0.5, 0.8, W, OX + 0.16, 0.25, z), box(0.42, 0.3, 0.8, W, OX + 0.16, H - 0.7, z)); }
    band(a - 0.2, b, 5.1); band(a - 0.3, b, H - 0.2, 0.5, 0.8); for (let z = a + 0.2; z < b; z += 0.6) P.frame.push(box(0.3, 0.2, 0.26, W, OX + 0.3, H - 0.55, z));
    for (const y of [2.6, 7.6]) for (const x of [OX - 3, OX - 7, OX - 11]) win(P, r, 'x', a, x, y, 1.3, 2.2, true, -1); P.frame.push(box(D, 0.3, 0.4, W, OX - D / 2, 5.1, a - 0.1), box(D, 0.5, 0.6, W, OX - D / 2, H - 0.2, a - 0.15)); hip(P, OX - D - 0.4, OX + 0.7, a - 0.7, b + 0.2, H + 0.2, 3.6); }
  // ---- the gallery block: an arcade below, three floors of open galleries 2.4 m deep, the pavilion with the gold star over the gate ----
  { const a = 232, b = 262, D = 13, n = 9, p = (b - a) / n, F = 3.9, H = 15.6, bk = OX - 2.4; P.stone.push(box(D - 2.4, H, b - a, Y2, bk - (D - 2.4) / 2, H / 2, (a + b) / 2)); arcade(P, OX, a, b, F, n, 2.3, 2.45);
    for (let k = 1; k <= 4; k++) { P.frame.push(box(2.9, 0.3, b - a, W2, OX - 1.05, k * F - 0.05, (a + b) / 2)); band(a, b, k * F, 0.42, 0.5); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const z = a + p * (i + 0.5), y = k * F; // the back wall: a pair of green louvred doors and a window by turns
      if ((i + k) % 2) win(P, r, 'z', bk, z, y + 2.0, 1.2, 1.7); else { P.frame.push(box(0.1, 2.9, 1.9, W, bk + 0.04, y + 1.55, z)); for (const s of [-1, 1]) { P.dark.push(box(0.1, 2.6, 0.74, G2, bk + 0.1, y + 1.45, z + s * 0.39)); for (let q = 0; q < 10; q++) P.dark.push(box(0.04, 0.04, 0.56, G1, bk + 0.17, y + 0.4 + q * 0.22, z + s * 0.39)); } }
      P.warm.push(ball(0.15, 0xfff0d0, OX - 1.2, y + 3.45, z, 1)); if (k) rail(P, OX - 0.05, a + p * i + 0.28, a + p * (i + 1) - 0.28, y + 0.12); }
    for (let i = 0; i <= n; i++) { const z = Math.min(b - 0.3, Math.max(a + 0.3, a + p * i)); P.stone.push(box(0.56, H - F, 0.56, Y, OX - 0.1, (H + F) / 2, z)); for (let k = 1; k < 4; k++) P.frame.push(box(0.7, 0.24, 0.7, W, OX - 0.1, (k + 1) * F - 0.38, z), box(0.68, 0.2, 0.68, W, OX - 0.1, k * F + 0.3, z)); if (i % 2) lamps.push({ x: OX + 1.2, y: 0.36, z, r: 3, hy: 2.6, halo: 0.01 }); }
    P.frame.push(box(1.1, 0.5, b - a + 0.3, W, OX + 0.15, H + 0.3, (a + b) / 2)); for (let z = a + 0.2; z < b; z += 0.6) P.frame.push(box(0.34, 0.22, 0.28, W, OX + 0.4, H - 0.08, z)); hip(P, OX - D - 0.4, OX + 0.6, a, b, H + 0.6, 3.4);
    const c = 247, A = 6.4, y0 = H + 0.5; P.stone.push(box(1.2, 3.1, A * 2, Y, OX - 0.1, y0 + 1.5, c)); P.frame.push(box(1.7, 0.4, A * 2 + 0.7, W, OX - 0.1, y0 + 3.2, c), box(1.4, 0.3, A * 2 + 0.3, W, OX - 0.1, y0 + 0.2, c)); for (const s of [-1, 1]) for (const q of [0.96, 0.44]) P.frame.push(box(0.3, 2.7, 0.6, W, OX + 0.56, y0 + 1.6, c + s * q * A));
    const ped = new THREE.ExtrudeGeometry(new THREE.Shape([[-A, 0], [A, 0], [3, 1.4], [0, 2.1], [-3, 1.4]].map((q) => new THREE.Vector2(...q))), { depth: 0.9, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.1, bevelSegments: 2 }); ped.rotateY(Math.PI / 2); ped.deleteAttribute('uv'); P.frame.push(paint(ped.translate(OX - 0.4, y0 + 3.4, c), W));
    P.metal.push(cyl(1.25, 1.25, 0.16, 0xe2b84c, OX + 0.62, y0 + 1.75, c, 36, 0, Math.PI / 2)); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const t = Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 0.4 : 1.02; st[i ? 'lineTo' : 'moveTo'](Math.cos(t) * R, Math.sin(t) * R); } P.dark.push(cyl(1.12, 1.12, 0.05, 0xb8262c, OX + 0.71, y0 + 1.75, c, 36, 0, Math.PI / 2)); const sg = new THREE.ExtrudeGeometry(st, { depth: 0.07, bevelEnabled: false }); sg.rotateY(Math.PI / 2); sg.deleteAttribute('uv'); P.warm.push(paint(sg.translate(OX + 0.73, y0 + 1.75, c), 0xf2c94e)); }
  // ---- the window block over the cafe: wide green-framed windows between white floor panels ----
  { const a = 262, b = 274, D = 14, F = 3.7, H = 14.8; P.stone.push(box(D, H, b - a, Y, OX - D / 2, H / 2, (a + b) / 2)); for (let k = 1; k < 4; k++) { for (const z of [264.6, 268, 271.4]) { win(P, r, 'z', OX, z, k * F + 2.15, z === 268 ? 1.0 : 1.9, 1.75, false); P.frame.push(box(0.1, 0.62, 2.4, 0xe4e6e2, OX + 0.05, k * F + 0.62, z)); } band(a, b, k * F, 0.26, 0.4); }
    for (const z of [a + 0.3, 266.4, 269.6, b - 0.3]) P.frame.push(box(0.26, H, 0.44, z === a + 0.3 || z === b - 0.3 ? W : Y2, OX + 0.12, H / 2, z)); P.frame.push(box(0.9, 0.5, b - a + 0.2, W, OX + 0.2, H + 0.1, (a + b) / 2), box(0.4, 0.9, b - a, W2, OX - 0.1, H + 0.7, (a + b) / 2)); hip(P, OX - D, OX - 0.5, a, b, H + 0.7, 2.6); }
  // ---- the backs: green shuttered windows on every floor, white bands between them and a dark plinth ----
  for (const [x, a, b, n, F, k] of [[OX - 14, 214, 232, 5, 5.1, 2], [OX - 13, 232, 262, 9, 3.9, 4], [OX - 14, 262, 274, 3, 3.7, 4]]) { P.stone.push(box(0.16, 0.7, b - a, 0xb89a68, x - 0.06, 0.35, (a + b) / 2));
    for (let f = 0; f < k; f++) { if (f) P.frame.push(box(0.2, 0.24, b - a, W, x - 0.08, f * F, (a + b) / 2)); for (let i = 0; i < n; i++) win(P, r, 'z', x, a + (b - a) * (i + 0.5) / n, f * F + F * 0.55, 1.2, Math.min(2.1, F - 2), true, -1); } }
  G.add(lightPools(lamps, { power: 0.5, color: 0xffd09a })); finish(G, P);
}

export function eggCafe(G) {
  const P = kitOf(), r = rng(303), A = 261.4, B = 274.2, C = (A + B) / 2, X = -23.3, H = 4.7, WD = [0x4b3324, 0x553a28, 0x412b1e], TR = 0x2f1f16, L = B - A, mums = [], leaves = [], pots = [];
  P.dark.push(box(OX - X > 0 ? 1 : X - OX - 0.3, H - 0.1, L, 0x3a281c, (OX + X - 0.3) / 2, H / 2, C)); P.stone.push(box(0.9, 0.34, L + 0.2, 0x8d8272, X + 0.1, 0.17, C));
  const plank = (z0, z1, y0, y1, x = X) => { const n = Math.max(1, Math.round((z1 - z0) / 0.2)); for (let i = 0; i < n; i++) P.dark.push(box(0.09, y1 - y0, (z1 - z0) / n - 0.012, WD[Math.floor(r() * 3)], x, (y0 + y1) / 2, z0 + (z1 - z0) * (i + 0.5) / n)); };
  // openings, north to south: a window, a window, the seats' wall, the door
  const open = [[262.6, 265.4, 1.15], [266.4, 269.2, 1.15], [271.4, 273.0, 0.36]]; let z = A; for (const [a, b, s] of [...open, [B, B, 0]]) { plank(z, a, 0.34, 3.35); if (b > a) { plank(a, b, 2.95, 3.35); if (s > 0.5) plank(a, b, 0.34, s); } z = b; }
  for (const [a, b, s] of open) { const m = (a + b) / 2, w = b - a, h = 2.95 - s; P.lit.push(box(0.05, h, w, 0x9a8a6c, X - 0.08, s + h / 2, m)); for (const q of [a, b]) P.dark.push(box(0.2, h + 0.2, 0.14, TR, X + 0.05, s + h / 2, q)); P.dark.push(box(0.2, 0.14, w + 0.2, TR, X + 0.05, 2.98, m));
    if (s > 0.5) { P.dark.push(box(0.36, 0.09, w + 0.3, TR, X + 0.13, s, m), box(0.08, h, 0.07, TR, X, s + h / 2, m), box(0.08, 0.07, w, TR, X, s + h * 0.68, m)); for (const q of [-1, 1]) for (let i = 0; i < 7; i++) P.blind.push(box(0.03, h * 0.92, 0.09, i % 2 ? 0xfff6e2 : 0xeee0c2, X - 0.03, s + h / 2, m + q * (w / 2 - 0.1 - i * 0.075))); }
    else { P.dark.push(box(0.09, h, 0.09, TR, X, s + h / 2, m)); P.metal.push(rod(v3(X + 0.08, 1.2, m + 0.14), v3(X + 0.08, 1.75, m + 0.14), 0.022, 0.022, 0xd2a659, 8)); } }
  for (const q of [A + 0.12, 265.9, 270.3, B - 0.12]) P.dark.push(soft(0.32, H, 0.3, 0.03, TR, X + 0.08, H / 2, q));
  // the fascia: carved square panels on both sides of the name board
  P.dark.push(box(0.3, 1.3, L, 0x44301f, X + 0.12, 4.02, C), box(0.5, 0.12, L + 0.2, TR, X + 0.2, 4.72, C), box(0.44, 0.1, L + 0.1, TR, X + 0.18, 3.36, C)); for (let i = 0; i < 10; i++) { const q = A + 0.75 + i * (L - 1.5) / 9; if (Math.abs(q - C) < 2.7) continue; P.dark.push(soft(0.12, 0.84, 0.84, 0.03, 0x5c4029, X + 0.3, 4.05, q), box(0.05, 0.6, 0.6, 0x33221a, X + 0.36, 4.05, q), soft(0.08, 0.36, 0.36, 0.03, 0x6d4c30, X + 0.38, 4.05, q)); }
  P.dark.push(soft(0.16, 1.1, 5.0, 0.04, 0x36241a, X + 0.34, 4.05, C)); const sign = sheet(4.8, 1.06, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#fffaf0'; c.font = `italic 700 ${h * 0.56}px "Snell Roundhand", "Brush Script MT", Georgia, cursive`; c.fillText('Cà Phê Trứng', w * 0.42, h * 0.38); c.fillStyle = '#e9a83c'; c.font = `600 ${h * 0.21}px "Avenir Next", Arial, sans-serif`; c.fillText('egg coffee sài gòn', w * 0.44, h * 0.82); c.beginPath(); c.arc(w * 0.91, h * 0.46, h * 0.33, 0, 7); c.fill(); c.fillStyle = '#4a2f1c'; c.font = `italic 800 ${h * 0.4}px Georgia, serif`; c.fillText('3T', w * 0.91, h * 0.48); }, 0.8); sign.position.set(X + 0.44, 4.05, C); G.add(sign);
  // a shallow timber awning with battens, on brackets; paper lanterns under it, two long strings of red ones by the door
  P.dark.push(box(1.35, 0.07, L - 0.2, 0x3b2819, X + 0.85, 3.2, C, 0, 0, -0.1)); for (let q = A + 0.3; q < B; q += 0.42) P.dark.push(box(1.35, 0.05, 0.06, 0x5c4029, X + 0.85, 3.25, q, 0, 0, -0.1)); for (const q of [A + 0.3, 265.9, 270.3, B - 0.3]) P.dark.push(rod(v3(X + 0.1, 2.6, q), v3(X + 1.2, 3.12, q), 0.045, 0.045, TR, 6));
  const red = [], hang = (x, y, q, s, c = 0xd2281f) => { red.push(orb(0.17 * s, 0.2 * s, 0.17 * s, c, x, y, q, 12)); P.metal.push(cyl(0.07 * s, 0.07 * s, 0.04, 0xd9b04a, x, y + 0.2 * s, q, 8), cyl(0.07 * s, 0.07 * s, 0.04, 0xd9b04a, x, y - 0.2 * s, q, 8), cyl(0.012, 0.012, 0.3 * s, 0xd9b04a, x, y - 0.36 * s, q, 4)); };
  for (let i = 0; i < 13; i++) hang(X + 1.35, 2.82, A + 0.9 + i * (L - 1.8) / 12, 0.9, i % 3 === 1 ? 0xf6e2b6 : 0xd2281f); for (const q of [270.75, 273.6]) for (let k = 0; k < 5; k++) hang(X + 0.32, 2.72 - k * 0.5, q, 0.8);
  const bulbs = []; for (let i = 0; i < 40; i++) bulbs.push(ball(0.035, 0xfff0c8, X + 0.62, 4.86 + 0.05 * Math.sin(i * 1.6), A + 0.2 + i * (L - 0.4) / 39, 0));
  // the chrysanthemum pots along the top, three deep, and tall ones beside the door
  for (let i = 0; i < 25; i++) for (let k = 0; k < 2; k++) { const q = A + 0.3 + i * (L - 0.6) / 24 + k * 0.2, x = X + 0.05 - k * 0.5, s = 0.9 + r() * 0.3; pots.push(cyl(0.17, 0.12, 0.26, 0xb4553a, x, 4.9, q, 10)); mums.push({ x, y: 4.98 + k * 0.12, z: q, s, ry: i * 2 + k }); if ((i + k) % 2) leaves.push({ x, y: 4.95, z: q, s: 0.42, ry: i }); }
  for (const [x, q] of [[X + 0.75, 273.85], [X + 0.7, 262.0], [X + 0.7, 265.9]]) { pots.push(cyl(0.3, 0.22, 0.44, 0xb4553a, x, 0.6, q, 16), cyl(0.33, 0.33, 0.06, 0xc4684a, x, 0.82, q, 16)); for (const [dx, y, dz] of [[0, 0.84, 0], [0.13, 0.84, 0.13], [-0.12, 0.84, 0.1], [0, 1.0, -0.05]]) mums.push({ x: x + dx, y, z: q + dz, s: 1.15, ry: dx * 20 }); }
  // the menu board, then low folding chairs and small tables in three groups, all clear of the walking lane
  P.dark.push(box(0.06, 1.5, 0.9, 0x3a281c, X + 0.6, 1.12, 270.0, 0, 0, 0.12)); const menu = sheet(0.78, 1.3, 256, (c, w, h) => { c.fillStyle = '#2c4a3c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7e7bd'; c.textAlign = 'center'; c.font = `700 ${w * 0.15}px Georgia, serif`; ['Cà phê trứng', 'Cacao trứng', 'Matcha trứng'].forEach((s, i) => c.fillText(s, w / 2, h * (0.62 + i * 0.13))); c.fillStyle = '#e9b14a'; c.beginPath(); c.ellipse(w / 2, h * 0.26, w * 0.26, h * 0.07, 0, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; c.fillRect(w * 0.26, h * 0.27, w * 0.48, h * 0.18); }, 0.4); menu.rotation.z = 0; menu.position.set(X + 0.68, 1.14, 270.0); G.add(menu);
  for (const [x, q] of [[-20.5, 262.9], [-20.5, 265.6], [-20.5, 268.3]]) { const y = 0.4; P.dark.push(cyl(0.34, 0.34, 0.05, 0x7a5232, x, y + 0.5, q, 20), cyl(0.04, 0.05, 0.48, TR, x, y + 0.25, q, 8), cyl(0.22, 0.24, 0.04, TR, x, y + 0.02, q, 14)); for (const s of [-1, 1]) { P.frame.push(cyl(0.05, 0.035, 0.08, 0xfffaf0, x + 0.1 * s, y + 0.57, q + 0.12 * s, 10)); P.warm.push(cyl(0.042, 0.042, 0.015, 0xf0c04a, x + 0.1 * s, y + 0.612, q + 0.12 * s, 10)); const Z = q + s * 0.82; P.dark.push(soft(0.44, 0.05, 0.42, 0.02, 0x23201d, x, y + 0.4, Z), soft(0.42, 0.34, 0.05, 0.02, 0x23201d, x, y + 0.72, Z + s * 0.23, 0)); for (const [dx, dz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) P.metal.push(rod(v3(x + dx, y, Z + dz), v3(x + dx, y + 0.4, Z - dz * 0.9), 0.016, 0.016, 0x3a3d40, 5)); } }
  G.add(mesh(merge(red), glowAtNight(std({ roughness: 0.6 }), 0xff5a30, 0.7)), mesh(merge(bulbs), glowAtNight(std({ roughness: 0.4 }), 0xffd58a, 1.6), false), mesh(merge(pots), std({ roughness: 0.85 })), instances(flowerClump(67, 0xf4c21c), leafMaterial, mums), instances(shrub(68, [0x4a8a2c, 0x5f9f3a]), leafMaterial, leaves, false));
  // the bougainvillea at the north corner, in a stone tub
  P.stone.push(cyl(0.95, 0.85, 0.6, 0xcfc4ae, X + 0.4, 0.5, 259.6, 28), cyl(1.02, 1.02, 0.1, 0xe6dcc6, X + 0.4, 0.82, 259.6, 28), cyl(0.86, 0.86, 0.04, 0x4a3524, X + 0.4, 0.86, 259.6, 24)); G.add(plant(shadeTree(92, [0xc4308a, 0xdb58a6]), [{ x: X + 0.4, y: 0.8, z: 259.6, ry: 2, s: 0.52 }]));
  G.add(lightPools([263.5, 267.4, 272.2].map((q) => ({ x: X + 1.8, y: 0.42, z: q, r: 3.6, hy: 2.3, halo: 0.01 })), { power: 0.9, color: 0xffbf78 })); finish(G, P);
}
