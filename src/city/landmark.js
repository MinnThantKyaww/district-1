// The Landmark (5B Ton Duc Thang, 16 floors), the Saigon Riverside Office Center beside it, and the Ton Duc Thang Museum behind its garden.
// Rebuilt from photos on Savills, MeOffice, VnStay and Secovn (The Landmark, Bing Images), VinWonders and the museum opening photos (Bing
// Images) and the Google satellite view. All in the local frame of tdtrow.js: +x to the river, +z south along the road, FX = the building line.
// The Landmark: a white frame, two window wings with a deep balcony bay between them, a stone end wall with one tall gold fin, open beams on the
// roof, two car-park decks over the shops and a stone portico. The museum: a big box wrapped in white louvres on a red base, set back behind a
// garden with a bust on black granite. Guesses: the backs, the garden beds, the ground-floor interiors.
import * as THREE from 'three';
import { box, cyl, ball, rod, paint, merge, mesh, canvasTexture, instances, rng, v3 } from './kit.js';
import { soft, orb } from './shape3d.js';
import { coatedGlass, MAT } from './materials.js';
import { floodlit, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { turf, coping, beds, bench } from './underBridge.js';
import { shrub, flowerClump, leafMaterial, plant, palm, shadeTree } from './plants.js';

const FX = -21;
export const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
export const sheet = (w, h, px, draw, glow = 0.5) => {
  const map = canvasTexture(px, Math.max(32, Math.round(px * h / w)), draw, { repeat: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: glow, transparent: true, alphaTest: 0.05, roughness: 0.5 }));
  return m;
};
const letters = (text, w, h, color, font = '600 86px Georgia, serif', glow = 0.6) => sheet(w, h, 1024, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = color; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; const k = Math.min(1, (W - 30) / c.measureText(text).width); c.setTransform(k, 0, 0, 1, W / 2, H / 2); c.fillText(text, 0, 4); }, glow);

export function kitOf() {
  return { frame: [], stone: [], dark: [], metal: [], glass: [], lit: [], rail: [], warm: [], blue: [], blind: [] };
}
export function finish(G, P, mirror = 1.7) {
  const add = (l, m, cast = true) => { if (l.length) G.add(mesh(merge(l), m, cast)); };
  add(P.frame, floodlit(std({ roughness: 0.72 }), 0xffd8a4, 0.4, 20, 0.35)); add(P.stone, std({ roughness: 0.82 })); add(P.dark, std({ roughness: 0.6 })); add(P.metal, std({ roughness: 0.35, metalness: 0.65 }));
  add(P.glass, coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror })); add(P.lit, glowAtNight(coatedGlass({ vertexColors: true, roughness: 0.07, color: 0xd2d8de, mirror: mirror * 0.8 }), 0xffd3a0, 0.55));
  add(P.rail, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false }), false);
  add(P.blue, glowAtNight(std({ roughness: 0.45 }), 0x1f63c4, 0.9)); add(P.warm, glowAtNight(std({ roughness: 0.6 }), 0xffc88a, 1.2)); add(P.blind, glowAtNight(std({ roughness: 0.95 }), 0xffcf9a, 0.22), false);
}

export function landmark(G) {
  const green = [], P = kitOf(), r = rng(5505), Z0 = 92, Z1 = 138, D = 34, NF = 16, fl = 3.45, Y0 = 6.8, H = Y0 + fl * NF, BK = FX - D, W = 0xf1eee7, W2 = 0xe2ded5, ST = 0xb9b6ae;
  // a window bay on a face: axis 'z' (front/back, normal along x) or 'x' (ends, normal along z). a..b along the face, f = the plane, n = outward sign
  const put = (list, ax, along, y, out, L, h, d, col, f, n) => list.push(ax === 'z' ? box(d, h, L, col, f + n * out, y, along) : box(L, h, d, col, along, y, f + n * out));
  const bay = (ax, a, b, f, n, k) => {
    const y = Y0 + k * fl, L = b - a, m = (a + b) / 2, carpark = k < 1, loggia = k >= NF - 5 && k < NF;
    if (carpark) {                                                                            // the open car-park deck over the shops: a dark slot and a slim rail
      put(P.dark, ax, m, y + fl / 2, -1.6, L, fl, 0.2, 0x23262a, f, n); for (const q of [0.55, 0.8, 1.05]) put(P.metal, ax, m, y + q, -0.05, L, 0.05, 0.05, 0x9aa0a4, f, n); return;
    }
    const back = loggia ? -1.7 : -0.45, col = [0x86a5b4, 0x7c9cad, 0x92afbb][Math.floor(r() * 3)];
    put(r() < 0.34 ? P.lit : P.glass, ax, m, y + 1.72, back, L, fl - 0.95, 0.08, loggia ? 0x6f8c98 : col, f, n);
    put(P.frame, ax, m, y + 0.5, back + 0.06, L, 0.66, 0.16, W2, f, n);                          // the spandrel under the glass
    const cells = Math.max(3, Math.round(L / 1.25)); for (let i = 1; i < cells; i++) put(P.metal, ax, a + L * i / cells, y + 1.72, back + 0.07, 0.055, fl - 0.95, 0.07, 0xd9dcdd, f, n);
    put(P.metal, ax, m, y + 2.62, back + 0.07, L, 0.05, 0.07, 0xd9dcdd, f, n);
    if (r() < 0.4) { const w = L * r.range(0.35, 0.95); put(P.blind, ax, a + w / 2 + (L - w) * r(), y + 2.9 - 0.35, back + 0.045, w, r.range(0.4, 0.95), 0.02, 0xeee6d6, f, n); }
    if (loggia) { put(P.rail, ax, m, y + 0.75, -0.02, L, 0.95, 0.04, 0xbfd6dc, f, n); put(P.metal, ax, m, y + 1.24, -0.02, L, 0.06, 0.09, 0xb8925c, f, n); if (r() < 0.45) P.dark.push(cyl(0.2, 0.15, 0.4, 0x8d5a3c, ax === 'z' ? f - n * 0.5 : a + 0.7, y + 0.42, ax === 'z' ? a + 0.7 : f - n * 0.5, 12)), green.push({ x: ax === 'z' ? f - n * 0.5 : a + 0.7, y: y + 0.6, z: ax === 'z' ? a + 0.7 : f - n * 0.5, s: 0.55, ry: k * 2 }); }
  };
  // one wing face: bays between edges, floor beams and piers standing proud
  const wing = (ax, edges, f, n) => {
    const a = edges[0], b = edges.at(-1), m = (a + b) / 2, L = b - a;
    for (let k = 0; k < NF; k++) for (let i = 1; i < edges.length; i++) bay(ax, edges[i - 1], edges[i], f, n, k);
    for (let k = 0; k <= NF; k++) put(P.frame, ax, m, Y0 + k * fl, 0, L + 0.7, k % NF ? 0.42 : 0.8, 0.6, W, f, n);
    for (const e of edges) put(P.frame, ax, e, (Y0 + H + 4) / 2, 0.08, 0.72, H + 4 - Y0, 0.78, W, f, n);
  };
  const zN = [Z0 + 0.4, 97, 101.6, 106.2], zS = [124, 128.6, 133.2, Z1 - 0.4], IN = 4.6;
  P.stone.push(box(D - 7.2, H, Z1 - Z0 - 3.4, 0x7f8486, FX - 5.4 - (D - 7.2) / 2, H / 2, (Z0 + Z1) / 2)); for (const z of [Z0 + 7.2, Z1 - 7.2]) P.stone.push(box(4, H - 2, 11, 0x7f8486, FX - 4, H / 2 - 1, z));                         // the core behind the glass
  wing('z', zN, FX, 1); wing('z', zS, FX, 1); wing('z', [Z0 + 0.4, 101.4, 110.4, 119.6, 128.6, Z1 - 0.4], BK, -1);
  // the balcony bay between the wings: dark glass set back, slabs with glass fronts, slim double columns, bronze handrails
  for (let k = 1; k < NF; k++) {
    const y = Y0 + k * fl, a = 106.6, b = 123.6, m = (a + b) / 2, L = b - a, x = FX - IN;
    for (let i = 0; i < 6; i++) (r() < 0.36 ? P.lit : P.glass).push(box(0.08, fl - 0.5, L / 6 - 0.1, [0x5f7f8c, 0x567683, 0x6a8894][i % 3], x + 0.3, y + fl / 2, a + L * (i + 0.5) / 6));
    for (let i = 0; i <= 6; i++) P.metal.push(box(0.12, fl - 0.4, 0.09, 0x4a5258, x + 0.36, y + fl / 2, a + L * i / 6));
    const out = k > 9 ? 3.7 : 3.1; P.frame.push(box(out, 0.32, L, W2, x + out / 2 + 0.2, y, m)); P.rail.push(box(0.05, 0.95, L - 0.2, 0xb4d0d6, x + out + 0.1, y + 0.68, m)); P.metal.push(box(0.1, 0.07, L - 0.1, 0xb08a56, x + out + 0.1, y + 1.18, m));
    for (const z of [112.2, 118]) P.frame.push(cyl(0.2, 0.2, fl - 0.3, W, x + 2.7, y + fl / 2, z, 14));
    if (k % 2) green.push({ x: x + out - 0.4, y: y + 0.2, z: a + 1 + (k * 2.7) % (L - 2), s: 0.6, ry: k });
  }
  P.frame.push(box(1.2, 0.8, 17.6, W, FX - IN + 3.1, H, 115.1));
  // the wings' inner cheeks, facing the balcony bay
  for (const z of [106.35, 123.85]) P.stone.push(box(IN + 0.3, H - Y0, 0.3, 0xd5d1c7, FX - IN / 2 - 0.2, (H + Y0) / 2, z));
  // the end walls: a window bay at each corner, grey stone panels between, a dark recess up the middle; the south one carries the gold fin
  for (const [f, n] of [[Z1, 1], [Z0, -1]]) {
    wing('x', [FX - 7, FX - 0.4], f, n); wing('x', [BK + 0.4, BK + 7], f, n);
    const a = BK + 7.3, b = FX - 7.3, w = (b - a - 3) / 2, y = (Y0 + H) / 2, h = H - Y0;
    for (const [q, wq] of [[a + w / 2, w], [b - w / 2, w]]) { P.stone.push(box(wq, h, 0.5, ST, q, y, f - n * 0.35)); for (let k = 0; k <= NF * 2; k++) P.dark.push(box(wq, 0.035, 0.52, 0x8b8981, q, Y0 + k * fl / 2, f - n * 0.34)); for (let i = 1; i < 4; i++) P.dark.push(box(0.035, h, 0.52, 0x8b8981, q - wq / 2 + wq * i / 4, y, f - n * 0.34)); }
    P.dark.push(box(3, h, 0.3, 0x34383b, (a + b) / 2, y, f - n * 1.0)); for (let k = 1; k < NF; k++) { P.glass.push(box(2.6, 1.5, 0.08, 0x54707c, (a + b) / 2, Y0 + k * fl + 1.7, f - n * 0.82)); P.metal.push(box(3, 0.12, 0.3, 0x7d8488, (a + b) / 2, Y0 + k * fl, f - n * 0.75)); }
    P.frame.push(box(b - a + 0.6, 0.7, 1.0, W, (a + b) / 2, H, f - n * 0.3));
    // street level on the end wall: pale stone in courses on a dark plinth, tall windows with bronze frames between piers
    P.stone.push(box(D - 1.2, Y0, 0.6, 0xd3cbbc, (FX + BK) / 2, Y0 / 2, f - n * 0.5), box(D - 1, 0.8, 0.72, 0x8a8478, (FX + BK) / 2, 0.78, f - n * 0.46)); for (let q = 1.8; q < Y0 - 0.5; q += 0.95) P.dark.push(box(D - 1.2, 0.03, 0.62, 0xa79f90, (FX + BK) / 2, q, f - n * 0.49));
    for (let i = 0; i < 6; i++) { const x = FX - 4.2 - i * 5.1; P.dark.push(box(3.3, 3.5, 0.2, 0x3a332c, x, 3.2, f - n * 0.26)); P.lit.push(box(3.0, 3.2, 0.1, 0x8aa2a8, x, 3.2, f - n * 0.18)); for (const q of [-0.5, 0.5]) P.metal.push(box(0.07, 3.2, 0.1, 0x3a332c, x + q, 3.2, f - n * 0.13)); P.metal.push(box(3.0, 0.07, 0.1, 0x3a332c, x, 4.0, f - n * 0.13)); P.stone.push(box(3.7, 0.16, 0.5, 0xefe8da, x, 1.42, f - n * 0.16)); if (n > 0) P.stone.push(box(2.8, 0.5, 0.55, 0xe3dac8, x, 0.62, f + 0.4)), green.push(...[-0.8, 0, 0.8].map((q) => ({ x: x + q, y: 0.82, z: f + 0.4, s: 0.6, ry: q + i }))); }
    if (n > 0) { P.warm.push(box(0.95, 21, 0.7, 0xe0a92c, (a + b) / 2 + 0.7, H - 11.5, f + 0.25)); P.dark.push(box(0.16, 21.2, 0.8, 0x3a3323, (a + b) / 2 + 0.1, H - 11.5, f + 0.2)); }
  }
  // the roof: a terrace floor, lift house, and the frame carried over it as open beams
  P.stone.push(box(D - 1, 0.3, Z1 - Z0 - 1, 0xa9a69c, (FX + BK) / 2, H + 0.1, (Z0 + Z1) / 2), box(11, 3.2, 15, 0xd7d3c9, BK + 10, H + 1.7, 115), box(11.6, 0.25, 15.6, W, BK + 10, H + 3.4, 115));
  for (let i = 0; i < 5; i++) P.metal.push(box(1.6, 1.2, 2.2, 0xb8bdc0, BK + 20, H + 0.8, 101 + i * 6.5), cyl(0.55, 0.55, 0.12, 0x3b4043, BK + 20, H + 1.46, 101 + i * 6.5, 18));
  for (const z of [...zN, 112.2, 118, ...zS]) P.frame.push(box(D - 0.4, 0.55, 0.5, W, (FX + BK) / 2, H + 3.8, z)); for (const x of [FX, FX - 7, FX - 14, BK + 13, BK + 7, BK]) P.frame.push(box(0.55, 0.6, Z1 - Z0, W, x, H + 3.75, (Z0 + Z1) / 2));
  for (const x of [FX - 7, BK + 7]) for (const z of [zN[0], zN[3], zS[0], zS[3]]) P.frame.push(box(0.5, 3.8, 0.5, W, x, H + 1.9, z));
  // ---- the ground floor: shops under the wings, the portico in the middle ----
  const base = 0.38; P.stone.push(box(D - 0.1, base, Z1 - Z0 + 1, 0xb8b2a6, (FX + BK) / 2 - 0.1, base / 2, (Z0 + Z1) / 2));
  for (const z of [Z0 + 7, Z1 - 7]) P.stone.push(box(3.6, Y0 - 0.4, 12.4, 0x54504a, FX - 3.6, Y0 / 2, z));
  for (const z of [...zN, ...zS]) P.stone.push(soft(1.15, Y0 - 0.2, 1.15, 0.06, 0xd9d2c4, FX - 0.1, Y0 / 2, z), box(1.3, 0.5, 1.3, 0x8f897d, FX - 0.1, base + 0.25, z));
  const shops = [[97, 'VESPER', '#e88aa5', 0x241a20], [101.6, 'CÀ PHÊ', '#f6e3bd', 0x3a2a20], [128.6, 'NHÀ HÀNG', '#fff1d2', 0x7c1f24], [133.2, 'VĂN PHÒNG', '#ffffff', 0x243c4e]];
  [[Z0 + 0.4, 97], [97, 101.6], [101.6, 106.2], [124, 128.6], [128.6, 133.2], [133.2, Z1 - 0.4]].forEach(([a, b], i) => {
    const m = (a + b) / 2, L = b - a - 1.3, x = FX - 1.1; if (i === 0) {                          // the car-park ramp
      P.dark.push(box(0.2, 3.6, L, 0x17191b, x - 0.6, 2.2, m)); for (let q = 0; q < 6; q++) P.metal.push(box(0.08, 0.12, L, 0x7e858a, x - 0.4, 3.4 + q * 0.14, m)); P.blue.push(box(0.1, 0.5, 2.2, 0x2f7fd0, x + 0.4, 4.7, m)); return; }
    const s = shops[(i - 1) % 4];
    P.lit.push(box(0.06, 3.1, L, 0x8fa6ac, x, base + 1.6, m)); for (const q of [-1, 0, 1]) P.metal.push(box(0.1, 3.1, 0.07, 0x3c3630, x + 0.05, base + 1.6, m + q * L / 3 * 0.99)); P.metal.push(box(0.12, 0.09, L, 0x3c3630, x + 0.05, base + 2.45, m), box(0.12, 0.16, L, 0x3c3630, x + 0.05, base + 0.1, m), rod(v3(x + 0.16, 1.1, m - 0.2), v3(x + 0.16, 2.0, m - 0.2), 0.025, 0.025, 0xc9a56a, 8));
    P.dark.push(box(0.35, 1.25, L + 0.1, s[3], x + 0.35, 4.6, m)); const t = letters(s[1], L - 0.5, 0.85, s[2], '700 78px Georgia, serif', 0.75); t.position.set(x + 0.54, 4.6, m); G.add(t);
    P.metal.push(box(1.3, 0.08, L + 0.2, 0x4a443c, x + 0.75, 3.86, m)); P.warm.push(box(0.12, 0.05, L - 0.4, 0xfff0d2, x + 1.2, 3.8, m));
  });
  // the portico: four pairs of stone columns, a flat stone canopy with a lit soffit, wide steps, a glass lobby with a timber wall inside
  { const a = 107, b = 123.2, m = (a + b) / 2, L = b - a, x = FX - IN;
    P.stone.push(box(8.6, 0.9, L + 1.6, 0xe6dfd0, FX + 0.2, Y0 - 0.75, m), box(8.9, 0.22, L + 1.9, 0xf3eee2, FX + 0.2, Y0 - 0.2, m)); P.warm.push(box(7.4, 0.04, L - 0.6, 0xf4e3c6, FX + 0.1, Y0 - 1.21, m));
    for (const z of [a + 0.5, a + 5.3, b - 5.3, b - 0.5]) for (const q of [0, 1.35]) P.stone.push(soft(0.95, 5.2, 0.95, 0.05, 0xcdbfa6, FX + 3.3 - q * 4.4, 3, z), box(1.15, 0.35, 1.15, 0x8a7f6c, FX + 3.3 - q * 4.4, base + 0.18, z));
    for (let k = 0; k < 3; k++) P.stone.push(box(0.36, 0.13 * (3 - k) + base - 0.33, L - 1.4, 0xd3cbbb, FX + 0.6 + k * 0.36, (0.13 * (3 - k) + base - 0.33) / 2 + 0.33, m)); P.stone.push(box(6.4, 0.42, L - 1.4, 0xc9bfac, x + 2.2, base + 0.21, m));
    for (let i = 0; i < 6; i++) P.lit.push(box(0.06, 4.3, L / 6 - 0.14, 0x9fb2b4, x + 0.6, 2.95, a + L * (i + 0.5) / 6)); for (let i = 0; i <= 6; i++) P.metal.push(box(0.14, 4.4, 0.09, 0x2f2b27, x + 0.64, 2.95, a + L * i / 6)); P.metal.push(box(0.14, 0.1, L, 0x2f2b27, x + 0.64, 3.3, m)); for (const q of [-0.18, 0.18]) P.metal.push(rod(v3(x + 0.8, 1.4, m + q), v3(x + 0.8, 2.6, m + q), 0.03, 0.03, 0xc9a56a, 8));
    const name = letters('THE LANDMARK', 9.4, 1.0, '#5a4630', '700 92px Georgia, serif', 0.05); name.position.set(FX + 4.56, Y0 - 0.74, m); G.add(name);
    const glow = [[FX + 1.6, a + 3], [FX + 1.6, m], [FX + 1.6, b - 3]].map(([X, z]) => ({ x: X, y: 0.44, z, r: 4.2, hy: 3.4, halo: 0.01 })); G.add(lightPools(glow, { power: 0.8, color: 0xffd2a0 }));
    for (const z of [a - 1.2, b + 1.2]) { P.stone.push(cyl(0.5, 0.38, 0.75, 0x6b5a48, FX + 3.3, base + 0.36, z, 24)); green.push({ x: FX + 3.3, y: base + 0.7, z, s: 1.0, ry: z }); }
  }
  G.add(instances(shrub(61, [0x3d7a2c, 0x5a9a3a]), leafMaterial, green, false));
  finish(G, P);
}

// ---- Saigon Riverside Office Center (4B): beige stone panels, green ribbons of glass, a tall arched bay at the top north corner, the bank's blue band ----
export function riversideOffice(G) {
  const P = kitOf(), r = rng(4404), Z0 = 65.4, Z1 = 91.2, D = 26, NF = 14, fl = 3.5, Y0 = 5.6, H = Y0 + fl * NF, BK = FX - D, S = 0xd3c5ab, S2 = 0xe2d7c1, SD = 0xa8997f, T = [0x4fae9c, 0x5cbaa6, 0x43a090];
  P.stone.push(box(D - 1, H, Z1 - Z0 - 1, S, (FX + BK) / 2, H / 2, (Z0 + Z1) / 2));
  const face = (ax, a, b, f, n, arched) => {
    const put = (l, along, y, out, L, h, d, c) => l.push(ax === 'z' ? box(d, h, L, c, f + n * out, y, along) : box(L, h, d, c, along, y, f + n * out)), L = b - a, m = (a + b) / 2, A = arched ? a + 9.4 : a + 1.6, B = b - 1.6;
    for (const e of [a + 0.8, b - 0.8]) put(P.stone, e, (Y0 + H) / 2 + 0.6, 0.05, 1.6, H - Y0 + 1.2, 1.1, S2);
    for (let k = 0; k < NF; k++) {
      const y = Y0 + k * fl, top = arched && k >= NF - 5, a0 = top ? A : a + 1.6, n2 = Math.round((B - a0) / 2.35);
      put(P.stone, (a0 + B) / 2, y + 0.55, 0, B - a0, 1.1, 0.7, k % 2 ? S : 0xcdbfa4); put(P.stone, (a0 + B) / 2, y + 1.12, 0.12, B - a0, 0.12, 0.95, S2);
      put(P.dark, (a0 + B) / 2, y + 0.55, 0.352, B - a0, 0.03, 0.02, SD);
      for (let i = 0; i < n2; i++) { const w = (B - a0) / n2, z = a0 + w * (i + 0.5); put(r() < 0.3 ? P.lit : P.glass, z, y + 2.32, -0.18, w, 2.35, 0.08, T[Math.floor(r() * 3)]); put(P.metal, z - w / 2, y + 2.32, -0.1, 0.09, 2.35, 0.14, 0xcfd6d2); put(P.metal, z, y + 1.95, -0.12, w, 0.05, 0.1, 0xcfd6d2); if (r() < 0.2) put(P.blind, z, y + 3.1, -0.13, w * 0.92, r.range(0.4, 0.9), 0.02, 0xece4d2); put(P.dark, z - w / 2, y + 0.55, 0.352, 0.03, 1.1, 0.02, SD); }
      if (top) put(P.stone, a + 9.0, y + fl / 2, 0.1, 1.0, fl, 1.1, S2);
    }
    if (arched) {                                                                                    // the arched bay: five floors of glass under a round stone head
      const y0 = Y0 + (NF - 5) * fl, z = a + 5, R = 3.1, yc = H - R - 0.4; put(P.stone, z, (y0 + H) / 2 + 0.5, -0.1, 8, H - y0 + 1.4, 0.5, S); put(P.stone, z, y0 + 0.3, 0.3, 7.4, 0.6, 1.0, S2);
      put(P.lit, z, (y0 + 0.6 + yc) / 2, 0.24, R * 2, yc - y0 - 0.6, 0.12, T[1]); const disc = new THREE.CircleGeometry(R, 40, 0, Math.PI); if (ax === 'z') disc.rotateY(Math.PI / 2); P.lit.push(paint(disc.translate(f + n * 0.31, yc, z), T[1]));
      for (const q of [-1, 0, 1]) put(P.metal, z + q * R / 2, (y0 + yc) / 2 + (q ? 1.2 : 1.6), 0.36, 0.1, yc - y0 + (q ? 1.8 : 2.6), 0.12, 0xe3e6e0); for (let k = 1; k < 5; k++) put(P.metal, z, y0 + 0.6 + k * (yc - y0 - 0.6) / 4, 0.36, R * 2, 0.14, 0.12, 0xe3e6e0);
      const ring = new THREE.TorusGeometry(R + 0.22, 0.3, 10, 44, Math.PI); if (ax === 'z') ring.rotateY(Math.PI / 2); P.stone.push(paint(ring.translate(f + n * 0.35, yc, z), S2)); for (const q of [-1, 1]) put(P.stone, z + q * (R + 0.22), (y0 + yc) / 2, 0.35, 0.6, yc - y0, 0.6, S2);
    }
    put(P.stone, m, H + 0.25, 0.25, L + 0.6, 0.5, 1.5, S2); put(P.stone, m, H + 1.0, 0, L, 1.1, 0.6, S); put(P.stone, m, H + 1.6, 0.05, L + 0.2, 0.16, 0.8, S2);
  };
  face('z', Z0, Z1, FX, 1, true); face('x', BK, FX, Z0, -1); face('x', BK, FX, Z1, 1); face('z', Z0, Z1, BK, -1);
  P.stone.push(box(D - 1.4, 0.2, Z1 - Z0 - 1.4, 0xa39c8e, (FX + BK) / 2, H + 0.3, (Z0 + Z1) / 2), box(9, 3, 11, S, FX - 14, H + 1.8, 79), box(9.5, 0.25, 11.5, S2, FX - 14, H + 3.4, 79)); for (let i = 0; i < 4; i++) P.metal.push(box(1.5, 1.2, 2, 0xb8bdc0, FX - 6, H + 1, 69.5 + i * 6), cyl(0.5, 0.5, 0.1, 0x3b4043, FX - 6, H + 1.65, 69.5 + i * 6, 18));
  // street level of the north end wall, beside Lotte's lane: stone courses on a dark plinth, tall bronze windows with lit rooms, planters and wall lamps
  { const xm = (FX + BK) / 2, W = D - 1.8, f = Z0, box2 = []; P.stone.push(box(W, Y0 - 0.3, 0.7, 0xdccfb6, xm, Y0 / 2, f + 0.12), box(W + 0.2, 0.9, 0.86, 0x8a7f6c, xm, 0.62, f + 0.1), box(W + 0.4, 0.26, 1.1, S2, xm, Y0 - 0.12, f), box(W + 0.2, 0.16, 0.92, S2, xm, 4.62, f + 0.06));
    for (let y = 1.5; y < 4.5; y += 0.78) P.dark.push(box(W, 0.03, 0.72, 0xb5a78c, xm, y, f + 0.115));
    for (let i = 0; i < 5; i++) { const x = FX - 3.0 - i * 4.85; P.dark.push(box(3.1, 3.2, 0.2, 0x3a332c, x, 2.75, f - 0.2)); P.lit.push(box(2.84, 2.95, 0.08, 0x8fb0a8, x, 2.75, f - 0.31)); for (const q of [-0.47, 0.47]) P.metal.push(box(0.06, 2.95, 0.08, 0x6b5232, x + q, 2.75, f - 0.36)); P.metal.push(box(2.84, 0.06, 0.08, 0x6b5232, x, 3.5, f - 0.36)); P.stone.push(box(3.5, 0.16, 0.6, S2, x, 1.1, f - 0.3), box(3.5, 0.3, 0.4, S2, x, 4.4, f - 0.24), box(0.5, 0.46, 0.5, S2, x, 4.42, f - 0.3));
      P.dark.push(box(2.6, 0.46, 0.6, 0x4a3f35, x, 0.62, f - 0.78)); for (let k = -4; k <= 4; k++) box2.push({ x: x + k * 0.29, y: 0.82, z: f - 0.78, s: 0.5 + (k & 1) * 0.08, ry: k * 2 + i });
      if (i) { const l = x + 2.42; P.metal.push(box(0.2, 0.62, 0.16, 0x3a332c, l, 3.0, f - 0.33), box(0.26, 0.06, 0.24, 0x3a332c, l, 3.34, f - 0.35)); P.warm.push(cyl(0.075, 0.075, 0.44, 0xffe6bd, l, 3.0, f - 0.46, 12)); } }
    G.add(instances(shrub(64, [0x3d7a2c, 0x6aa53c, 0xe8559b]), leafMaterial, box2, false), lightPools([0, 1, 2, 3].map((i) => ({ x: FX - 5.4 - i * 4.85, y: 0.08, z: f - 1.6, r: 3.2, halo: 0 })), { power: 0.6, color: 0xffc98a })); }
  // the ground floor: the bank under a blue band at the south half, a stone lobby door at the north
  P.stone.push(box(D - 0.1, 0.38, Z1 - Z0 + 0.4, 0xb0a995, (FX + BK) / 2 - 0.1, 0.19, (Z0 + Z1) / 2));
  for (let i = 0; i <= 4; i++) { const z = Z0 + 0.9 + i * (Z1 - Z0 - 1.8) / 4; P.stone.push(soft(1.2, 5.3, 1.1, 0.05, S2, FX + 0.25, 2.75, z), box(1.35, 0.6, 1.25, 0x8a7f6c, FX + 0.25, 0.66, z)); }
  for (let i = 0; i < 4; i++) { const w = (Z1 - Z0 - 1.8) / 4, z = Z0 + 0.9 + w * (i + 0.5); P.lit.push(box(0.06, 3.3, w - 1.1, 0x8fa9a6, FX + 0.12, 2.1, z)); for (const q of [-0.5, -0.17, 0.17, 0.5]) P.metal.push(box(0.1, 3.3, 0.06, 0x474c4e, FX + 0.18, 2.1, z + q * (w - 1.1))); P.metal.push(box(0.12, 0.08, w - 1.1, 0x474c4e, FX + 0.18, 2.85, z)); }
  P.blue.push(box(0.5, 1.5, 11.6, 0x1f63c4, FX + 0.95, 4.65, Z1 - 6.6)); P.metal.push(box(2.2, 0.12, 11.6, 0x6e767c, FX + 1.7, 3.82, Z1 - 6.6)); P.warm.push(box(0.1, 0.04, 11, 0xfff1d6, FX + 2.5, 3.74, Z1 - 6.6));
  const bank = letters('EXIMBANK', 7.4, 1.0, '#ffffff', '800 96px Arial, sans-serif', 0.8); bank.position.set(FX + 1.22, 4.65, Z1 - 6.6); G.add(bank);
  P.stone.push(box(3.2, 0.4, 7, S2, FX + 1.4, 4.2, Z0 + 6.2)); P.warm.push(box(2.6, 0.04, 6, 0x6e5a40, FX + 1.4, 3.98, Z0 + 6.2));
  const plate = letters('SAIGON RIVERSIDE OFFICE CENTER', 6.6, 0.34, '#4a3a28', '700 60px Georgia, serif', 0.05); plate.position.set(FX + 3.02, 4.2, Z0 + 6.2); G.add(plate);
  const pots = []; for (const z of [Z0 + 2.4, Z0 + 10]) { P.stone.push(cyl(0.44, 0.34, 0.7, 0x7b4a34, FX + 0.8, 0.72, z, 22)); pots.push({ x: FX + 0.8, y: 1.0, z, s: 0.95, ry: z }); }
  G.add(instances(shrub(62, [0x3d7a2c, 0x5a9a3a]), leafMaterial, pots, false)); finish(G, P, 1.0);
}

// ---- the museum and its garden ----
const M = { z0: 152, z1: 189, x: -51 };   // the map's outline has its front at x -53
export const MUSEUM_GARDEN = [[FX - 1.6, 145.5], [FX - 1.6, 164.6], [M.x + 5.4, 164.6], [M.x + 5.4, 145.5]], GARDEN_S = [[FX - 1.6, 176.4], [FX - 1.6, 194], [M.x + 5.4, 194], [M.x + 5.4, 176.4]];
function bonsai(P, leaves, x, y, z, s, seed) {
  const r = rng(seed); P.stone.push(cyl(0.52 * s, 0.36 * s, 0.6 * s, 0xb4553a, x, y + 0.3 * s, z, 24), cyl(0.57 * s, 0.57 * s, 0.09 * s, 0xc4684a, x, y + 0.6 * s, z, 24), cyl(0.48 * s, 0.48 * s, 0.03, 0x4a3524, x, y + 0.64 * s, z, 20));
  let p = v3(x, y + 0.6 * s, z); for (let i = 0; i < 4; i++) { const q = p.clone().add(v3(r.range(-0.3, 0.3) * s, 0.42 * s, r.range(-0.3, 0.3) * s)); P.dark.push(rod(p, q, (0.1 - i * 0.017) * s, (0.085 - i * 0.017) * s, 0x5e4632, 8)); if (i) { const o = v3(q.x + r.range(-0.5, 0.5) * s, q.y + 0.05, q.z + r.range(-0.5, 0.5) * s); P.dark.push(rod(q, o, 0.035 * s, 0.025 * s, 0x5e4632, 6)); leaves.push({ x: o.x, y: o.y - 0.14 * s, z: o.z, s: 0.5 * s, ry: i * 2 }); } p = q; }
  leaves.push({ x: p.x, y: p.y - 0.14 * s, z: p.z, s: 0.62 * s, ry: seed });
}
export function museum(G) {
  const P = kitOf(), { z0, z1, x: X } = M, zc = (z0 + z1) / 2, L = z1 - z0, D = 12.6, HB = 4.9, HT = 17.6, leaves = [], trees = [], ring = [], RED = 0xc97a5e;
  // the red base: tile courses, dark glass on both sides of the door, the deep overhang above
  P.stone.push(box(D - 1.8, HB, L - 2.4, RED, X - 1.6 - (D - 1.8) / 2, HB / 2, zc)); for (let y = 0.6; y < HB; y += 0.6) P.dark.push(box(0.04, 0.03, L - 2.5, 0xa65f47, X - 1.59, y, zc)); for (let z = z0 + 2; z < z1 - 1.5; z += 1.2) P.dark.push(box(0.04, HB, 0.025, 0xa65f47, X - 1.59, HB / 2, z));
  P.lit.push(box(0.1, 3.4, 17, 0x7f9aa2, X - 1.52, 2.1, zc)); for (let i = 0; i <= 10; i++) P.metal.push(box(0.14, 3.4, 0.08, 0x3a3f43, X - 1.46, 2.1, zc - 8.5 + i * 1.7)); P.metal.push(box(0.14, 0.1, 17, 0x3a3f43, X - 1.46, 2.7, zc), box(0.16, 0.16, 17.2, 0x3a3f43, X - 1.46, 3.86, zc)); for (const q of [-0.16, 0.16]) P.metal.push(rod(v3(X - 1.34, 0.95, zc + q), v3(X - 1.34, 2.1, zc + q), 0.03, 0.03, 0xd7b06a, 8));
  P.warm.push(box(1.5, 0.04, L - 3, 0xf6e7cc, X - 0.8, HB + 0.0, zc)); for (const z of [zc - 12.5, zc + 12.5]) P.stone.push(soft(0.7, HB, 0.7, 0.04, 0xe5dccb, X - 0.4, HB / 2, z));
  // the louvred box: a cool grey core, overlapping white blades on all sides, a few broken by dark slots as on the real one
  P.stone.push(box(D, HT - HB, L, 0x8b9296, X - D / 2, (HT + HB) / 2, zc));
  const slot = [[7, -10, 7], [11, 2, 11], [12, 9, 5], [16, -4, 8], [17, -13, 5], [21, 6, 9], [4, 7, 6]];
  for (let k = 0, y = HB + 0.22; y < HT - 0.1; y += 0.5, k++) {
    const c = [0xf3f5f5, 0xe9eced, 0xf0f2f1][k % 3]; let runs = [[z0 - 0.15, z1 + 0.15]];
    for (const [q, z, w] of slot) if (q === k) runs = runs.flatMap(([a, b]) => [[a, zc + z - w / 2], [zc + z + w / 2, b]]), P.glass.push(box(0.06, 0.4, w, 0x3e5058, X + 0.05, y, zc + z));
    for (const [a, b] of runs) P.frame.push(box(0.34, 0.33, b - a, c, 0, 0, 0, 0, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-0.16)).translate(X + 0.18, y, (a + b) / 2));
    for (const [z, n] of [[z0, -1], [z1, 1]]) P.frame.push(box(D + 0.3, 0.33, 0.3, c, X - D / 2, y, z + n * 0.14)); P.frame.push(box(0.3, 0.33, L, c, X - D - 0.14, y, zc));
  }
  P.frame.push(box(D + 0.7, 0.35, L + 0.7, 0xf6f7f5, X - D / 2, HT + 0.12, zc)); P.stone.push(box(D - 0.6, 0.16, L - 0.6, 0xaaa79e, X - D / 2, HT + 0.28, zc), box(5, 1.8, 8, 0xd9d6cd, X - 9, HT + 1.1, zc + 6));
  const flag = sheet(2.7, 1.8, 512, (c, W, H) => { c.fillStyle = '#d2232a'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffd31a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = (i % 2 ? 0.38 : 1) * H * 0.32; c.lineTo(W / 2 + Math.cos(a) * R, H / 2 + Math.sin(a) * R); } c.fill(); }, 0.12); flag.material.side = THREE.DoubleSide;
  P.metal.push(cyl(0.05, 0.07, 7, 0xdfe3e4, X - 1.6, HT + 3.8, zc - 1.5, 10), ball(0.11, 0xe2b84c, X - 1.6, HT + 7.35, zc - 1.5, 1)); flag.position.set(X - 1.6, HT + 6.2, zc - 0.05); G.add(flag);
  // the court: polished red granite with a pale border, three steps, the bust on black granite, potted bonsai
  P.stone.push(box(7, 0.34, 21, 0xb9b1a2, X + 1.9, 0.17, zc), box(5.8, 0.36, 19.6, 0x9c4a3c, X + 1.9, 0.18, zc)); for (let i = -9; i <= 9; i += 1.5) P.dark.push(box(5.8, 0.365, 0.03, 0x74352b, X + 1.9, 0.183, zc + i)); for (let k = 0; k < 3; k++) P.stone.push(box(0.4, 0.12 * (3 - k), 12, 0xd8d0c0, X + 5.6 + k * 0.4, 0.06 * (3 - k), zc));
  P.dark.push(soft(1.7, 0.35, 2.6, 0.04, 0x1c1d1f, X + 2.6, 0.53, zc), soft(1.05, 1.9, 1.5, 0.05, 0x232527, X + 2.6, 1.65, zc)); P.metal.push(box(0.03, 0.34, 0.95, 0xd9b25c, X + 3.14, 1.75, zc));
  P.metal.push(orb(0.36, 0.34, 0.62, 0xb98a48, X + 2.6, 2.78, zc, 20), cyl(0.15, 0.19, 0.3, 0xb98a48, X + 2.6, 3.1, zc, 16), orb(0.24, 0.31, 0.22, 0xc49450, X + 2.62, 3.44, zc, 20));
  for (const [z, s] of [[-8.4, 1.25], [-4.6, 1.0], [4.6, 1.0], [8.4, 1.25]]) bonsai(P, leaves, X + 3.4, 0.36, zc + z, s, Math.round(z * 10) + 200);
  // the way in from the road, paved in bands, between two garden beds with stone kerbs; lamps with opal globes and benches along it
  P.stone.push(box(24.6, 0.14, 11, 0xcfc6b5, FX - 11.5, 0.07, zc)); for (let i = 0; i < 11; i++) P.stone.push(box(0.5, 0.165, 11, 0xa9765f, FX - 0.6 - i * 2.2, 0.074, zc));
  const kerb = [], lamps = []; for (const [k, poly] of [MUSEUM_GARDEN, GARDEN_S].entries()) {
    G.add(turf(poly, 0.17, 0x5f9038)); coping(poly, 0.16, kerb); const cx = (poly[0][0] + poly[2][0]) / 2, cz = (poly[0][1] + poly[1][1]) / 2;
    G.add(beds(poly, 0.17, { seed: 31 + k, free: (x, z) => Math.hypot(x - cx, z - cz) > 3.4 }));
    P.stone.push(cyl(2.9, 2.9, 0.14, 0xd9d0bf, cx, 0.2, cz, 40), cyl(2.2, 2.2, 0.16, 0xb98a70, cx, 0.2, cz, 40), cyl(1.3, 1.45, 0.5, 0xd8cfbe, cx, 0.45, cz, 32), cyl(1.15, 1.15, 0.05, 0x4a3524, cx, 0.72, cz, 28)); trees.push({ x: cx, y: 0.7, z: cz, s: 0.62, ry: k * 2 }, { x: cx - 7.6, y: 0.17, z: cz - 4, s: 0.7, ry: 1 + k }, { x: cx + 7.4, y: 0.17, z: cz + 4.2, s: 0.66, ry: 3 + k });
    for (let i = 0; i < 12; i++) ring.push({ x: cx + Math.cos(i * 0.524) * 0.92, y: 0.72, z: cz + Math.sin(i * 0.524) * 0.92, s: 0.7, ry: i });
  }
  for (const z of [zc - 5.2, zc + 5.2]) for (const x of [FX - 3.4, FX - 9.9, FX - 16.4, FX - 22]) { P.dark.push(cyl(0.16, 0.22, 0.45, 0x22302b, x, 0.3, z, 14), cyl(0.05, 0.08, 3.0, 0x22302b, x, 1.9, z, 12)); for (const [dx, dy, dz] of [[0, 3.75, 0], [0, 3.35, 0.42], [0, 3.35, -0.42]]) P.warm.push(ball(0.2, 0xfff6e2, x + dx, dy, z + dz, 2)); P.dark.push(rod(v3(x, 3.1, z - 0.42), v3(x, 3.1, z + 0.42), 0.03, 0.03, 0x22302b, 8), cyl(0.04, 0.04, 0.35, 0x22302b, x, 3.45, z, 8)); lamps.push({ x, z, y: 0.16, r: 5, hy: 3.5, halo: 0.6 }); }
  const wood = [], legs = []; bench(FX - 6.6, 0.15, zc - 4.7, -Math.PI / 2, wood, legs); bench(FX - 6.6, 0.15, zc + 4.7, Math.PI / 2, wood, legs);
  // the front: a low stone wall with a pale cap, slim white gate piers and iron rails, the name on terracotta
  for (const [a, b] of [[143.6, zc - 5.8], [zc + 5.8, 196]]) { const m = (a + b) / 2, l = b - a; P.stone.push(box(0.42, 0.6, l, 0x8f8a80, FX - 0.9, 0.3, m), box(0.56, 0.1, l + 0.1, 0xeae3d4, FX - 0.9, 0.65, m)); for (let z = a + 0.3; z < b; z += 0.19) P.metal.push(box(0.028, 0.9, 0.028, 0xf0f1ee, FX - 0.9, 1.15, z)); P.metal.push(box(0.05, 0.05, l, 0xf0f1ee, FX - 0.9, 1.6, m), box(0.05, 0.04, l, 0xf0f1ee, FX - 0.9, 0.92, m)); for (let z = a; z <= b + 0.1; z += l / Math.round(l / 5)) P.stone.push(box(0.5, 1.75, 0.5, 0xf0ebdf, FX - 0.9, 0.87, z), box(0.64, 0.12, 0.64, 0xfaf6ec, FX - 0.9, 1.8, z)); }
  for (const z of [zc - 5.6, zc + 5.6]) P.stone.push(soft(0.9, 2.7, 0.9, 0.04, 0xf0ebdf, FX - 0.9, 1.35, z), box(1.15, 0.16, 1.15, 0xfaf6ec, FX - 0.9, 2.78, z)), P.warm.push(ball(0.24, 0xfff4da, FX - 0.9, 3.1, z, 2));
  P.stone.push(box(0.5, 2.0, 7.2, 0xb5634a, FX - 0.35, 1.0, zc + 10.4), box(0.6, 0.1, 7.4, 0xeae3d4, FX - 0.35, 2.05, zc + 10.4));
  for (const [t, y, h] of [['BẢO TÀNG TÔN ĐỨC THẮNG', 1.4, 0.62], ['TON DUC THANG MUSEUM', 0.82, 0.42]]) { const s = letters(t, 6.6, h, '#fbeed2', '700 74px Georgia, serif', 0.35); s.position.set(FX - 0.08, y, zc + 10.4); G.add(s); }
  G.add(mesh(merge(kerb), MAT.stone()), mesh(merge(wood), MAT.agedWood()), mesh(merge(legs), std({ metalness: 0.5, roughness: 0.5 })), instances(shrub(63, [0x2f6d24, 0x4a8c30]), leafMaterial, leaves), instances(flowerClump(64, 0xf0607a), leafMaterial, ring, false), plant(shadeTree(65, [0x3f7f28, 0x528f34]), trees), plant(palm(7), [[X + 2.2, z0 - 2.6], [X + 2.2, z1 + 2.6]].map(([x, z], i) => ({ x, y: 0.05, z, ry: i * 2, s: 0.85 }))), lightPools(lamps, { power: 0.55, color: 0xffc98c }));
  // light washing up the louvres at night
  G.add(lightPools([-12, -4, 4, 12].map((q) => ({ x: X + 1.6, y: 0.36, z: zc + q, r: 2.4, hy: 0.5, halo: 0.5 })), { power: 0.6, color: 0xffe2b4 }));
  finish(G, P);
}

// three tall metal sunflowers on curved stems, as put up along this pavement (VnStay photo)
export function sunflowers(G, x, y, z) {
  const m = [], g = []; for (const [dz, h, lean] of [[-0.9, 4.3, 0.5], [0, 3.4, 0.9], [0.8, 2.5, 0.6]]) {
    const c = new THREE.QuadraticBezierCurve3(v3(x, y, z + dz * 0.4), v3(x - 0.3, y + h * 0.7, z + dz), v3(x + lean * 0.4, y + h, z + dz * 1.7)); m.push(paint(new THREE.TubeGeometry(c, 24, 0.055, 8), 0x3f7a4a)); const e = c.getPoint(1), T = new THREE.Matrix4().makeRotationZ(-0.25).setPosition(e);
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, p = orb(0.035, 0.3, 0.1, i % 2 ? 0xf4bf2a : 0xffd64a, 0, 0.55, 0, 10).applyMatrix4(new THREE.Matrix4().makeRotationX(a)).translate(i % 2 ? 0.02 : 0.06, 0, 0); g.push(p.applyMatrix4(T)); } g.push(orb(0.09, 0.32, 0.32, 0x6a3f1f, 0.06, 0, 0, 18).applyMatrix4(T));
    for (const s of [-1, 1]) { const q = c.getPoint(0.45); m.push(orb(0.12, 0.05, 0.38, 0x4f9a52, q.x, q.y, q.z + s * 0.36, 12)); }
  }
  m.push(cyl(0.95, 1.05, 0.36, 0xd8cfbe, x, y + 0.18, z, 32), cyl(0.84, 0.84, 0.05, 0x4a3524, x, y + 0.37, z, 28)); G.add(mesh(merge(m), std({ roughness: 0.5 })), mesh(merge(g), glowAtNight(std({ roughness: 0.4, metalness: 0.2 }), 0xffc860, 0.35)));
  G.add(instances(flowerClump(66, 0xffffff), leafMaterial, Array.from({ length: 9 }, (_, i) => ({ x: x + Math.cos(i * 0.7) * 0.56, y: y + 0.37, z: z + Math.sin(i * 0.7) * 0.56, s: 0.7, ry: i })), false));
}
