// Le Meridien Saigon (3C Ton Duc Thang), rebuilt from photos: catholicjourneys.com (river view by day), 5real.vn (entrance by day), TripAdvisor
// and Marriott (entrance and tower after dark), Skyscraper Center (dusk), maisonoffice.vn (aerial with both neighbours).
// Seen there: a flat slab of teal-blue mirror glass in a fine dark pane grid; one long white-framed terrace slot a little under half way up the
// river face with a blue light line beneath it; a pale grey service wing with ribbon windows at the north end; big white letters standing on
// the roof at that end; a double-height entrance under the glass with round silver columns, travertine side walls, and a wide canopy of white
// glass on tapered steel beams held by raking struts; a dark granite sign wall behind a lily hedge. Guesses: the drive, the gardens beside
// and behind the hotel, and the ground floor of the sides and back.
// Local frame: the middle of the glass block, +x the road and river, +z the Nexus, -z the Waterfront.
import { MER } from './d1Frames.js';
import * as THREE from 'three';
import { box, cyl, rod, v3, merge, mesh, canvasTexture, instances, rng, inside, distToLine } from './kit.js';
import { glassMaterial } from './marina.js';
import { MAT, mirrored } from './materials.js';
import { glowAtNight, boostAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { plant, shadeTree, youngTree, shrub, leafMaterial } from './plants.js';
import { turf, coping, beds, slabPath, bench, edgeDist, CORAL, WHITE, MAGENTA, GOLD } from './underBridge.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const FRAME = MER, C = Math.cos(FRAME.ry), S = Math.sin(FRAME.ry);
const FL = 3.5, SOFFIT = 9.6, TOP = 80.6, PAVE = 0.42, FLOOR = 0.96;
const TRAV = 0xcdbfa8, TRAV2 = 0xbfb098, PALE = 0xd9dcdb, WHITEP = 0xf3f4f3, DARK = 0x173c45;

// gardens (local): between the hotel and the Waterfront, the long one beside the Nexus, and the court behind
const NORTHG = [[11.4, -30.6], [27, -30.8], [29, -29.4], [29.2, -21.6], [11.4, -21.6]];
const SOUTHG = [[-18, 21.8], [29.5, 21.8], [29.5, 32.4], [-18, 32.4]];
const REAR = [[-15.8, -31], [-15.8, 32.4], [-32, 32.4], [-34, -26], [-38, -46.2], [0.6, -40.8], [1, -38], [1, -31.8]];   // ends at the footway of Ngo Van Nam street
const ISLAND = [[25.9, -11.2], [26.6, -11.9], [28.6, -11.9], [29.3, -11.2], [29.3, 11.2], [28.6, 11.9], [26.6, 11.9], [25.9, 11.2]];
const LAWN = 0.3;
const COURT = [[1.2, -31.2], [11.2, -31.2], [11.6, -30.5], [27, -30.7], [29, -29.3], [29.3, -26], [30.6, -26], [33.4, -32], [33.4, -35.6], [22, -37.7], [1.4, -40.6]];   // the paved passage between the hotel and the Waterfront
const PATHS = [[[-17, 27.1], [-6, 26.2], [6, 28], [18, 26.4], [28.6, 27.1]], [[-24, 29], [-25, 10], [-26, -12], [-27, -30], [-26, -42.6]], [[13, -26.2], [21, -26.8], [28.4, -25.6]]];
const onPath = (x, z, pad) => PATHS.some((p) => distToLine(p, x, z) < 0.95 + pad);
export function merLawn(wx, wz) {
  const dx = wx - FRAME.x, dz = wz - FRAME.z, x = dx * C - dz * S, z = dx * S + dz * C;
  if (x < -40 || x > 49 || z < -73 || z > 33) return null;
  if (x > -15.8 && z > -31.2 && x < 11.4 && z < 21.8) return false;
  if (x > 11.4 && Math.abs(z) < 21.4) return false;
  if (inside(COURT, x, z)) return false;
  const p = [NORTHG, SOUTHG, REAR].find((q) => inside(q, x, z));
  return p ? (onPath(x, z, 0.1) || edgeDist(p, x, z) < 0.35 ? false : LAWN + 0.02) : null;
}

// a street-level wall for a tower base: stone piers, dark shop glazing with a transom, a pale belt and a louvred upper storey, lit after dark.
// (x0, z0) to (x1, z1) with `out` the outward side (+1 is to the right of the run)
export function baseBays(o, [x0, z0], [x1, z1], { y0 = 0.3, h = 9, bay = 5, out = 1, stone = TRAV } = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz * out, nz = ux * out, ry = Math.atan2(ux, uz), n = Math.max(1, Math.round(L / bay)), w = L / n, up = y0 + h * 0.56;
  const put = (list, deep, hh, len, col, t, d, y) => list.push(box(deep, hh, len, col, x0 + ux * t + nx * d, y, z0 + uz * t + nz * d, ry));
  put(o.stone, 0.5, 0.6, L + 0.4, 0x7e7a73, L / 2, 0.2, y0 + 0.3); put(o.pale, 0.55, 0.42, L + 0.3, WHITEP, L / 2, 0.22, up); put(o.pale, 0.6, 0.4, L + 0.4, WHITEP, L / 2, 0.24, y0 + h - 0.1);
  for (let i = 0; i <= n; i++) { put(o.stone, 0.46, h, 0.95, stone, i * w, 0.18, y0 + h / 2); put(o.stone, 0.5, 0.05, 0.99, 0x9c8f7a, i * w, 0.18, y0 + h * 0.3); }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * w, g = w - 0.95;
    put(o.glass, 0.08, up - y0 - 0.8, g, 0x2b5a72, t, 0.05, (y0 + 0.6 + up - 0.2) / 2);
    if (i % 3 !== 1) put(o.lit, 0.03, up - y0 - 1.3, g - 0.3, 0x24485a, t, 0.1, (y0 + 0.6 + up - 0.2) / 2);
    for (const k of [-1, 0, 1]) put(o.metal, 0.12, up - y0 - 0.8, 0.07, 0x2e3337, t + k * g / 3, 0.13, (y0 + 0.6 + up - 0.2) / 2);
    put(o.metal, 0.12, 0.08, g, 0x2e3337, t, 0.13, y0 + 0.6 + (up - y0) * 0.6);
    const lo = up + 0.2, hi = y0 + h - 0.3, m = Math.floor((hi - lo) / 0.3);
    put(o.metal, 0.06, hi - lo, g, 0x33393d, t, 0.03, (lo + hi) / 2);
    for (let k = 0; k < m; k++) put(o.metal, 0.2, 0.06, g, 0xa9afb1, t, 0.12, lo + (k + 0.5) * (hi - lo) / m);
  }
}
export const baseMeshes = (o) => [mesh(merge(o.stone), MAT.stone()), mesh(merge(o.pale), std({ roughness: 0.6 })), mesh(merge(o.glass), glassMaterial(true, true)), mesh(merge(o.metal), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(o.lit), glowAtNight(std({ roughness: 0.2 }), 0xffcf90, 0.9), false)];
export const newBase = () => ({ stone: [], pale: [], glass: [], metal: [], lit: [] });

// the name as the hotel writes it: a script "Le" and wide capitals
function nameplate(w, h, color = '#ffffff', layers = 1, extra = '') {
  const map = canvasTexture(1024, 168, (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = color; c.textBaseline = 'alphabetic';
    c.font = 'italic 600 128px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive'; c.fillText('Le', 14, 134);
    const word = 'MERIDIEN' + extra; let size = 126; c.font = `500 ${size}px "Avenir Next", "Futura", "Century Gothic", Arial, sans-serif`;
    const room = W - 186, k = Math.min(1, room / c.measureText(word).width); c.save(); c.translate(168, 134); c.scale(k, 1); c.fillText(word, 0, 0); c.restore();
  }, { repeat: false });
  const g = new THREE.Group();
  for (let i = 0; i < layers; i++) {
    const front = i === layers - 1, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), front ? glowAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, alphaTest: 0.45, roughness: 0.5, side: THREE.DoubleSide }), 0xffffff, 1.0) : new THREE.MeshStandardMaterial({ map, color: 0xa9b0b4, alphaTest: 0.45, side: THREE.DoubleSide }));
    m.rotation.y = Math.PI / 2; m.position.x = i * 0.07; g.add(m);
  }
  return g;
}

export function leMeridien() {
  const g = new THREE.Group(); g.name = 'leMeridien';
  const glass = [], grid = [], pale = [], grey = [], metal = [], silver = [], stone = [], trav = [], white = [], wood = [], warm = [], blue = [], lamp = [], wingGlass = [], frost = [], clear = [], art = [], pools = [], sett = [];

  // ---- the glass block: one calm mirror behind a fine dark grid ----
  const hT = TOP - SOFFIT, mid = SOFFIT + hT / 2;
  glass.push(box(30, hT, 40, 0x2a98a4, 0, mid, 0));
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 26; k++) grid.push(box(0.16, hT, k % 13 ? 0.07 : 0.16, DARK, s * 15.02, mid, -20 + k * 40 / 26));
    for (let k = 0; k <= 20; k++) grid.push(box(k % 10 ? 0.07 : 0.16, hT, 0.16, DARK, -15 + k * 1.5, mid, s * 20.02));
  }
  for (let y = SOFFIT; y < TOP; y += FL) for (const [dy, t, p] of [[0, 0.2, 0.2], [0.75, 0.06, 0.12], [2.65, 0.06, 0.12]]) if (y + dy < TOP) grid.push(box(30 + p, t, 40 + p, DARK, 0, y + dy, 0));
  // roof: a thin white coping, a set-back plant floor behind louvres, cooling plant, a cleaning cradle arm
  pale.push(box(30.7, 0.5, 0.7, WHITEP, 0, TOP + 0.55, 20), box(30.7, 0.5, 0.7, WHITEP, 0, TOP + 0.55, -20), box(0.7, 0.5, 40.7, WHITEP, 15, TOP + 0.55, 0), box(0.7, 0.5, 40.7, WHITEP, -15, TOP + 0.55, 0));
  grid.push(box(30, 0.6, 40, 0x59646a, 0, TOP + 0.1, 0)); grey.push(box(16, 3.6, 22, 0xc3c9ca, -4, TOP + 2.2, 4), box(17, 0.3, 23, 0xe2e5e4, -4, TOP + 4.1, 4));
  for (let k = 0; k < 9; k++) metal.push(box(16.2, 0.1, 22.2, 0x8d979b, -4, TOP + 0.8 + k * 0.36, 4));
  for (const z of [-3, 3, 9]) metal.push(cyl(1.3, 1.3, 0.9, 0x9aa3a6, -4, TOP + 4.7, z, 20), cyl(1.1, 1.1, 0.06, 0x3b4246, -4, TOP + 5.17, z, 20));
  metal.push(box(1.4, 1.6, 1.4, 0xd4d8d8, 6, TOP + 1.3, 15), rod(v3(6, TOP + 2.2, 15), v3(13, TOP + 3.6, 17.5), 0.16, 0.1, 0xd4d8d8, 8));

  // the name on the roof edge at the north end, on a light steel frame
  { const n = nameplate(17, 2.8, '#ffffff', 4); n.position.set(14.2, TOP + 2.6, -10.8); g.add(n);
    for (const y of [1.35, 3.5]) metal.push(box(0.08, 0.08, 16.6, 0x7f888c, 14, TOP + y, -10.8)); for (let z = -18.6; z < -2.8; z += 2.6) metal.push(rod(v3(14, TOP + 0.4, z), v3(14, TOP + 3.6, z), 0.05, 0.05, 0x7f888c, 6), rod(v3(12.4, TOP + 0.4, z), v3(14, TOP + 2.8, z), 0.045, 0.045, 0x7f888c, 6)); }

  // ---- the terrace slot: a long white frame standing out of the glass, warm rooms behind it, planters and a glass rail, a blue line below ----
  { const y = SOFFIT + 7 * FL, z = 2.5, w = 15.4, h = 4.3;
    white.push(box(2.3, 0.42, w + 0.8, WHITEP, 16.05, y + h, z), box(2.3, 0.6, w + 0.8, WHITEP, 16.05, y - 0.1, z), box(2.3, h, 0.36, WHITEP, 16.05, y + h / 2, z - w / 2 - 0.2), box(2.3, h, 0.36, WHITEP, 16.05, y + h / 2, z + w / 2 + 0.2));
    warm.push(box(0.06, h - 0.5, w, 0x9a8468, 15.2, y + h / 2, z)); for (let k = 0; k <= 6; k++) metal.push(box(0.14, h - 0.4, 0.1, 0x2f3539, 15.28, y + h / 2, z - w / 2 + k * w / 6)); metal.push(box(0.14, 0.1, w, 0x2f3539, 15.28, y + 2.9, z), box(0.07, 0.07, w, 0xc9ced0, 17.05, y + 1.35, z));
    clear.push(box(0.03, 0.95, w, 0xd8eef0, 17.05, y + 0.8, z)); blue.push(box(0.14, 0.12, w + 0.8, 0x5f86c8, 17.2, y - 0.46, z)); for (let k = 0; k < 7; k++) lamp.push(cyl(0.1, 0.1, 0.05, 0xfff0d0, 16.1, y + h - 0.24, z - 6.6 + k * 2.2, 10));
    white.push(box(0.5, 0.42, w - 1.4, 0xe4e6e4, 16.6, y + 0.4, z)); const sh = []; for (let k = 0; k < 18; k++) sh.push({ x: 16.6, y: y + 0.45, z: z - 6.8 + k * 0.8, ry: k * 1.9, s: 0.42 + (k % 3) * 0.08 }); g.add(instances(shrub(811, [0x3f8a32, 0x5a9f3c]), leafMaterial, sh, false)); }

  // ---- the service wing at the north end: a pale slab every floor over dark ribbon windows ----
  wingGlass.push(box(23.2, TOP, 10.3, 0x2f5470, -1, TOP / 2 + 0.3, -25.6));
  for (let y = 5.6; y < TOP; y += FL) pale.push(box(24, 2.15, 11, PALE, -1, y + 0.1, -25.6), box(24.16, 0.08, 11.16, 0xb4babb, -1, y - 0.98, -25.6));
  for (const x of [-13, 11]) for (const z of [-31, -20.6]) pale.push(box(0.9, TOP - 4, 0.9, 0xe6e8e7, x, TOP / 2 + 2.4, z));
  for (let x = -9; x < 9; x += 4) pale.push(box(0.26, TOP - 4, 0.3, 0xe6e8e7, x, TOP / 2 + 2.4, -31.15)); for (const s of [-13.1, 11.1]) for (const z of [-27.6, -24]) pale.push(box(0.3, TOP - 4, 0.26, 0xe6e8e7, s, TOP / 2 + 2.4, z));
  pale.push(box(24.8, 0.9, 11.8, WHITEP, -1, TOP + 0.6, -25.6)); grey.push(box(9, 3, 6, 0xcdd2d2, -4, TOP + 2.4, -26));

  // ---- street level of the sides and back ----
  const base = newBase();
  stone.push(box(17.6, SOFFIT, 39, 0x555a5c, -6, SOFFIT / 2 + 0.1, 0));
  baseBays(base, [-14.9, 20], [14.6, 20]); baseBays(base, [-15, -19.8], [-15, 19.8], { out: 1 });
  baseBays(base, [-12.8, -31.1], [10.8, -31.1], { h: 4.1, bay: 4, out: -1 }); baseBays(base, [11.1, -31], [11.1, -20.4], { h: 4.1, bay: 5, out: -1 }); baseBays(base, [-13.1, -31], [-13.1, -20.4], { h: 4.1, bay: 5, out: 1 });
  g.add(...baseMeshes(base));
  pale.push(box(30.9, 0.55, 40.9, WHITEP, 0, SOFFIT + 0.02, 0));

  // ---- the entrance: a double-height room cut back under the glass ----
  const WZ = 13.2;
  for (const s of [-1, 1]) {                                                    // travertine side walls in coursed panels
    stone.push(box(12, SOFFIT, 6.6, 0x8d8371, 8.7, SOFFIT / 2 + 0.1, s * 16.6));
    for (let k = 0; k < 6; k++) { const y = 0.5 + k * 1.52 + 0.76; for (let i = 0; i < 4; i++) trav.push(box(0.14, 1.47, 1.63, (i + k) % 3 ? TRAV : TRAV2, 14.75, y, s * (14.15 + i * 1.68))); for (let i = 0; i < 6; i++) trav.push(box(1.9, 1.47, 0.14, (i * 2 + k) % 3 ? TRAV : TRAV2, 4.5 + i * 1.95, y, s * WZ)); if (s < 0 && k < 6) for (let i = 0; i < 2; i++) trav.push(box(1.85, 1.47, 0.14, (i + k) % 2 ? TRAV : TRAV2, 12.1 + i * 1.9, y, -20)); }
  }
  stone.push(box(14.4, 0.6, WZ * 2, 0xa79c8b, 10.2, FLOOR - 0.3, 0)); for (let k = 0; k < 3; k++) stone.push(box(0.42, FLOOR - PAVE - k * 0.18, 21, 0xbcb2a2, 17.6 + k * 0.4, (FLOOR + PAVE - k * 0.18) / 2 - 0.02, 0));
  for (let k = 0; k < 7; k++) for (let i = 0; i < 13; i++) stone.push(box(1.96, 0.03, 1.96, (k + i) % 2 ? 0xd8cdbb : 0xcabfad, 4.2 + k * 2.02 - 0.05, FLOOR + 0.01, -12.12 + i * 2.02));
  for (const s of [-1, 1]) { stone.push(box(2.2, 0.62, 2.4, 0x8a8a8a, 18, PAVE + 0.27, s * 11.9)); for (let k = 0; k < 3; k++) lamp.push(box(0.05, 0.06, 0.4, 0xffe9c4, 17.82 + k * 0.4, FLOOR - 0.1 - k * 0.18, s * 9.4)); }
  // lobby glass in slim dark frames, two pale portals with doors and brass pulls
  clear.push(box(0.04, SOFFIT - FLOOR, WZ * 2, 0xcfe4e4, 9.2, (SOFFIT + FLOOR) / 2, 0));
  for (let z = -WZ; z <= WZ + 0.1; z += WZ / 5) metal.push(box(0.2, SOFFIT - FLOOR, 0.09, 0x2b3033, 9.25, (SOFFIT + FLOOR) / 2, z)); for (const y of [FLOOR + 0.08, 4.7, 7.3]) metal.push(box(0.18, 0.1, WZ * 2, 0x2b3033, 9.25, y, 0));
  for (const z of [-5.3, 5.3]) { for (const s of [-1, 1]) { white.push(box(1.5, 3.7, 0.3, 0xe9e0cf, 9.6, FLOOR + 1.85, z + s * 1.75)); metal.push(cyl(0.025, 0.025, 1.3, 0xc9a25a, 10.1, FLOOR + 1.25, z + s * 0.16, 8), box(0.07, 3.3, 0.08, 0x2b3033, 9.9, FLOOR + 1.65, z + s * 0.05)); } white.push(box(1.5, 0.34, 3.8, 0xe9e0cf, 9.6, FLOOR + 3.7, z)); lamp.push(box(0.9, 0.04, 2.6, 0xffe9c4, 9.7, FLOOR + 3.5, z)); }
  // inside: a warm timber wall, a grid of coloured squares, the desk, pendants, seats
  warm.push(box(0.2, SOFFIT - FLOOR, WZ * 2, 0xb38a5c, 3, (SOFFIT + FLOOR) / 2, 0), box(6, 0.1, WZ * 2, 0xd9c7a6, 6.1, SOFFIT - 0.12, 0));
  for (let z = -12.6; z < 13; z += 0.7) if (Math.abs(z) > 4.4) wood.push(box(0.16, SOFFIT - FLOOR, 0.16, 0x8d6238, 3.2, (SOFFIT + FLOOR) / 2, z));
  { const cols = [0xc8372d, 0xe58a2e, 0x25282b, 0xf0e4cc, 0xb52a52, 0xe9b84a]; for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) art.push(box(0.12, 0.92, 0.92, cols[(i * 5 + k * 3 + (i * k) % 4) % 6], 3.25, 2.9 + k, -3.5 + i)); }
  wood.push(box(1, 1.1, 5, 0x6d4a2c, 5.2, FLOOR + 0.55, -8.8)); white.push(box(1.2, 0.08, 5.2, WHITEP, 5.2, FLOOR + 1.14, -8.8));
  for (const z of [7.5, 10.4]) art.push(box(0.95, 0.42, 1.9, 0xc9573f, 6.2, FLOOR + 0.34, z), box(0.24, 0.8, 1.9, 0xb64a35, 5.7, FLOOR + 0.55, z));
  for (let i = 0; i < 9; i++) { const z = -10.4 + i * 2.6, y = 6.4 + (i % 3) * 0.6; metal.push(cyl(0.012, 0.012, SOFFIT - y, 0x8c6a34, 6.4, (SOFFIT + y) / 2, z, 5)); lamp.push(cyl(0.2, 0.26, 0.42, 0xffe2b0, 6.4, y, z, 14)); }
  // round columns clad in silver metal, with panel joints and a granite foot
  const COLS = [-10.5, -3.5, 3.5, 10.5];
  for (const z of COLS) { silver.push(cyl(0.78, 0.78, SOFFIT - FLOOR, 0xdfe3e4, 13.9, (SOFFIT + FLOOR) / 2, z, 32)); for (let y = 3.1; y < 9; y += 2.15) metal.push(cyl(0.785, 0.785, 0.04, 0x6e777b, 13.9, y, z, 32)); stone.push(cyl(0.95, 1.0, 0.4, 0x4b4e50, 13.9, FLOOR + 0.2, z, 28)); pools.push({ x: 14.9, y: FLOOR + 0.05, z, r: 4.5, halo: 0.3, hy: 3 }); }
  white.push(box(6, 0.2, WZ * 2, 0xeef0ef, 12.2, SOFFIT - 0.12, 0)); blue.push(box(0.12, 0.1, WZ * 2 - 0.4, 0x7a78c8, 14.9, SOFFIT - 0.28, 0)); for (let i = 0; i < 8; i++) for (const x of [11, 13]) lamp.push(cyl(0.11, 0.11, 0.04, 0xfff0d6, x, SOFFIT - 0.24, -10.9 + i * 3.1, 10));

  // the canopy: tapered steel beams running out from the glass, white glass panels on top, struts back to the columns, a white front edge
  const CY = 6.9, X0 = 9.4, X1 = 24.6, rise = 0.55, HALF = 14.4, by = (x) => CY + rise * (x - X0) / (X1 - X0), tilt = Math.atan2(rise, X1 - X0), nB = 10;
  for (let i = 0; i < nB; i++) {
    const z = -HALF + i * 2 * HALF / (nB - 1), b = box(X1 - X0 + 0.5, 0.62, 0.17, 0xf0f2f2), p = b.attributes.position;
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, p.getX(k) > 0 ? 0.13 : -0.31);
    b.computeVertexNormals(); b.rotateZ(tilt).translate((X0 + X1) / 2, by((X0 + X1) / 2) - 0.36, z); white.push(b);
    for (const x of [X0 + 2, X1 - 1]) { metal.push(cyl(0.09, 0.09, 0.2, 0x3a3f43, x, by(x) - 0.72, z, 10)); lamp.push(cyl(0.075, 0.075, 0.03, 0xfff0d6, x, by(x) - 0.83, z, 10)); }
    if (i) for (let k = 0; k < 5; k++) { const x = X0 + (k + 0.5) * (X1 - X0) / 5; frost.push(box((X1 - X0) / 5 - 0.06, 0.05, 2 * HALF / (nB - 1) - 0.06, 0xf4f8f8, 0, 0, 0, 0, 0, tilt).translate(x, by(x) + 0.02, z - HALF / (nB - 1))); }
  }
  white.push(box(0.34, 0.46, HALF * 2 + 0.5, WHITEP, X1 + 0.1, by(X1) - 0.04, 0), box(0.2, 0.3, HALF * 2 + 0.3, WHITEP, 19.6, by(19.6) - 0.34, 0)); lamp.push(box(0.05, 0.05, HALF * 2, 0xffe9c4, X1 + 0.28, by(X1) - 0.29, 0));
  for (const z of COLS) for (const d of [-1.1, 1.1]) { silver.push(rod(v3(14.4, 3.9, z + d * 0.2), v3(19.6, by(19.6) - 0.45, z + d), 0.09, 0.07, 0xdfe3e4, 12)); metal.push(cyl(0.13, 0.13, 0.12, 0x6e777b, 14.5, 3.95, z + d * 0.22, 10)); }
  { const n = nameplate(10.4, 1.7, '#ffffff', 3); n.position.set(X1 - 0.1, by(X1) + 1.02, 0); g.add(n); }

  // ---- forecourt: granite setts, a darker drive that loops under the canopy, the garden island and its sign wall ----
  const PX = 29.6, inDrive = (x, z) => (x > 19 && x < 25.7 && Math.abs(z) < 20.8) || (x >= 25.7 && Math.abs(z) > 13.6 && Math.abs(z) < 20.4);
  stone.push(box(PX - 15.2, 0.36, 42, 0x8a8072, (PX + 15.2) / 2, 0.2, 0));
  for (let x = 15.7; x < PX - 0.3; x += 1.02) for (let z = -20.4; z < 20.8; z += 1.02) { if (x < 17 && Math.abs(z) < 10.5) continue; const d = inDrive(x, z), k = (Math.round(x * 7) + Math.round(z * 5)) % 3; sett.push(box(0.98, 0.05, 0.98, d ? [0xb3aba1, 0xaaa298, 0xbcb4a9][Math.abs(k)] : [0xcdbcab, 0xd6c6b5, 0xc4b3a2][Math.abs(k)], x, PAVE - 0.01, z)); }
  { const walk = [[29.6, -18], [29.6, -21.3], [28.2, -29.4], [31.4, -33], [32.4, -31], [35, -21], [35.4, -18]], sh = turf(walk, PAVE + 0.01, 0xcfc9bb), bed = turf([[29.4, -18], [35, -18], [35, 33], [29.4, 33]], 0.4, 0xb9b2a4); sh.material = bed.material = MAT.concrete(); g.add(sh, bed); for (let i = 4; i < 7; i++) { const [x, z] = walk[i - 1], [X, Z] = walk[i]; stone.push(box(0.3, 0.44, Math.hypot(X - x, Z - z) + 0.1, 0xb7b0a1, (x + X) / 2, 0.23, (z + Z) / 2, Math.atan2(X - x, Z - z))); } }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const z = s * (10.4 - k * 1.7); metal.push(cyl(0.09, 0.09, 0.85, 0xc3c9cb, 19.05, PAVE + 0.42, z, 14)); lamp.push(cyl(0.092, 0.092, 0.05, 0xffe9c4, 19.05, PAVE + 0.72, z, 14)); }
  const wall = (x, z) => x > 27 && x < 28.6 && Math.abs(z) < 5.2;
  g.add(turf(ISLAND, PAVE + 0.16)); coping(ISLAND, PAVE + 0.16, stone);
  g.add(beds(ISLAND, PAVE + 0.16, { seed: 21, free: (x, z) => !wall(x, z), colours: [WHITE, WHITE, CORAL], rim: 0.6, belt: 1.2, drift: 0.35 }));
  stone.push(box(0.6, 1.55, 9.6, 0x33373a, 27.9, PAVE + 0.9, 0), box(0.7, 0.08, 9.8, 0x4a4f52, 27.9, PAVE + 1.7, 0), box(0.66, 0.16, 9.66, 0xd8cdbb, 27.9, PAVE + 0.36, 0));
  { const n = nameplate(6.4, 1.0, '#f4efe4', 2, ' SAIGON'); n.position.set(28.23, PAVE + 1.12, 0); g.add(n); } pools.push({ x: 29.4, y: PAVE + 0.2, z: -2.4, r: 3.4, halo: 0.3, hy: 1 }, { x: 29.4, y: PAVE + 0.2, z: 2.4, r: 3.4, halo: 0.3, hy: 1 }, { x: 21.6, y: PAVE + 0.05, z: -7, r: 8, halo: 0.35, hy: 4 }, { x: 21.6, y: PAVE + 0.05, z: 7, r: 8, halo: 0.35, hy: 4 });
  { const spots = [-12.6, 12.6, 25].map((z, i) => ({ x: 33.9, y: PAVE, z, ry: i * 2, s: 0.9 })); g.add(plant(youngTree(613), spots)); for (const p of spots) for (const e of [-0.7, 0.7]) stone.push(box(1.6, 0.14, 0.16, 0xb7b0a1, p.x, PAVE + 0.05, p.z + e), box(0.16, 0.14, 1.4, 0xb7b0a1, p.x + e, PAVE + 0.05, p.z)); }   // street trees in stone rims

  // ---- gardens beside and behind ----
  const free = (x, z) => !onPath(x, z, 0.25);
  [[NORTHG, 31, [CORAL, WHITE]], [SOUTHG, 32, [WHITE, MAGENTA]], [REAR, 33, [GOLD, WHITE, CORAL]]].forEach(([p, seed, colours]) => { g.add(turf(p, LAWN)); coping(p, LAWN, stone); g.add(beds(p, LAWN, { seed, free, colours, rim: 0.7, belt: 1.5, drift: 0.24, run: 17 })); });
  { const s = turf([[-15.6, 20.3], [29.4, 20.3], [29.4, 21.8], [-15.6, 21.8]], 0.2, 0xc9c0b0); s.material = MAT.concrete(); g.add(s); }   // the paved strip between the south wall and its garden
  { const c = turf(COURT, 0.13, 0xc9c0b0); c.material = MAT.concrete(); g.add(c);   // joints, and clipped green in round stone pots along the Waterfront's wall
    for (let x = 2; x < 22; x += 1.5) { const z1 = -40.2 + (x - 2) * 0.135; sett.push(box(0.05, 0.02, -31.2 - z1, 0x9d9484, x, 0.14, (z1 - 31.2) / 2)); }
    const pots = []; for (let i = 0; i < 6; i++) { const x = 5 + i * 2.7, z = -35.7 + i * 0.41; stone.push(cyl(0.52, 0.36, 0.62, i % 2 ? 0xcfc5b4 : 0xc4baa8, x, 0.44, z, 28), cyl(0.56, 0.56, 0.08, 0xdcd4c5, x, 0.76, z, 28)); pots.push({ x, y: 0.74, z, ry: i * 2, s: 0.85 }); }
    g.add(instances(shrub(812, [0x2f7030, 0x4f9a3c]), leafMaterial, pots, false)); }
  PATHS.forEach((p, i) => slabPath(p, LAWN, stone, { seed: 40 + i, w: 1.6 }));
  for (const [x, z, ry] of [[-3, 24.9, -Math.PI / 2], [12, 25, -Math.PI / 2], [-23.6, -2, Math.PI], [-24.4, -20, Math.PI], [21, -28.8, -Math.PI / 2]]) bench(x, LAWN, z, ry, wood, metal);
  for (const [x, z] of [[-9, 25], [6, 26], [21, 25], [-23, 18], [-23.8, 4], [-24.4, -12], [-25.2, -28], [-10, -39], [17, -25], [27.6, -24]]) { metal.push(cyl(0.07, 0.08, 0.72, 0x3a3e42, x, LAWN + 0.36, z, 12), cyl(0.12, 0.12, 0.05, 0x3a3e42, x, LAWN + 0.9, z, 14)); lamp.push(cyl(0.065, 0.065, 0.15, 0xffe9c4, x, LAWN + 0.8, z, 12)); pools.push({ x, y: LAWN + 0.05, z, r: 4, halo: 0.25, hy: 0.8 }); }
  g.add(plant(shadeTree(617, [0x3f8a2c, 0x57a035]), [{ x: -31.5, y: 0.3, z: -37, ry: 1, s: 0.7 }, { x: -29.5, y: 0.3, z: -6, ry: 2, s: 0.65 }, { x: -29, y: 0.3, z: 20, ry: 4, s: 0.7 }, { x: -7, y: 0.3, z: -37.6, ry: 5, s: 0.62 }]), plant(youngTree(619), [{ x: -10, y: 0.3, z: 30, ry: 1, s: 0.8 }, { x: 2, y: 0.3, z: 30.4, ry: 2, s: 0.8 }, { x: 14, y: 0.3, z: 30, ry: 3, s: 0.8 }, { x: 25, y: 0.3, z: 30.2, ry: 4, s: 0.8 }, { x: 26, y: 0.3, z: -28.4, ry: 2, s: 0.75 }, { x: 17, y: 0.3, z: -29, ry: 4, s: 0.7 }]));

  // ---- one mesh per material ----
  g.add(mesh(merge(glass), glassMaterial(true, true, { tall: 3.6, line: [0.5, 0.75, 1], k: 0.1, rooms: 0.95, lit: 0.42, cool: 0.12 })), mesh(merge(wingGlass), glassMaterial(true)), mesh(merge(grid), std({ roughness: 0.45, metalness: 0.4 })), mesh(merge(pale), std({ roughness: 0.6 })), mesh(merge(grey), std({ roughness: 0.75 })), mesh(merge(white), std({ roughness: 0.4 })));
  g.add(mesh(merge(metal), std({ roughness: 0.35, metalness: 0.7 })), mesh(merge(silver), mirrored(std({ roughness: 0.28, metalness: 0.5 }), 1.2)), mesh(merge(stone), MAT.stone()), mesh(merge(trav), MAT.concrete()), mesh(merge(sett), MAT.concrete()), mesh(merge(wood), MAT.agedWood()));
  g.add(mesh(merge(warm), boostAtNight(std({ emissive: 0xffc98a, roughness: 0.8 }), 0.16, 0.5), false), mesh(merge(art), boostAtNight(std({ emissive: 0xff9a5a, roughness: 0.7 }), 0.08, 0.14), false));
  g.add(mesh(merge(frost), boostAtNight(std({ emissive: 0xffe6c4, roughness: 0.35, transparent: true, opacity: 0.9 }), 0.05, 0.4)), mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffdfa8, 3), false), mesh(merge(blue), glowAtNight(std({ roughness: 0.4 }), 0x5a7dff, 3), false));
  const pane = mesh(merge(clear), new THREE.MeshStandardMaterial({ color: 0xd6ecee, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.1, depthWrite: false }), false); g.add(pane);
  g.add(lightPools(pools, { power: 0.6, color: 0xffd9a0 }));
  return g;
}
