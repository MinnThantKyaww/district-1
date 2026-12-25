// Polished cars: smooth curved bodies with real wheel arches, a glass cabin
// with painted pillars, alloy wheels, lamps, mirrors, handles and door lines.
import { weather } from './materials.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, rod, paint, solid } from './kit.js';
import { soft } from './shape3d.js';
import { skin, glasshouse, ease } from './carbody.js';
import { darkGlass } from './cabinglass.js';

const W = 0xffffff, DARK = 0x15171a, RUBBER = 0x17181a, CHROME = 0xd5dae0, ALLOY = 0x969da5;
// car paint: clear-coated, with road dirt thrown up the lower body and slightly uneven gloss
export const gloss = weather(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }), 'carpaint', { grime: 0.55, mottle: 0.15, rough: 0.06 });
export const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.04, metalness: 0.6, envMapIntensity: 2.1, side: THREE.DoubleSide });
export const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.92 });
export const headlight = new THREE.MeshStandardMaterial({ color: 0xf2f8ff, emissive: 0xaab4c0, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.5 });
export const taillight = new THREE.MeshStandardMaterial({ color: 0xe0241c, emissive: 0x8a0c08, emissiveIntensity: 0.8, roughness: 0.15 });

// a tyre with a rounded wall and tread shoulders, a deep alloy rim with five split spokes, a brake disc behind them and lug nuts
export function wheel(x, y, z, r = 0.34, width = 0.22) {
  const side = Math.sign(x) || 1, h = width / 2, out = (a) => x + side * a;
  const lathe = (pts, seg, color) => paint(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a * r, b * h)), seg).rotateZ(-side * Math.PI / 2).translate(x, y, z), color);
  const list = [
    lathe([[0.72, -0.9], [0.86, -1], [0.965, -0.86], [1, -0.6], [1, 0.6], [0.965, 0.86], [0.86, 1], [0.745, 0.93], [0.735, 0.84]], 30, RUBBER),
    lathe([[0.75, 0.9], [0.735, 0.95], [0.69, 0.9], [0.67, 0.6], [0.655, 0.1]], 30, ALLOY),                    // the rim's lip and barrel
    lathe([[0.66, 0.02], [0.0, 0.02]], 20, 0x15171a),                                                      // dark behind the spokes
    lathe([[0.5, 0.2], [0.5, 0.26], [0.2, 0.26]], 20, 0x6d7278),                                             // brake disc
    lathe([[0.17, 0.62], [0.15, 0.78], [0.0, 0.8]], 14, ALLOY),
  ];
  for (let i = 0; i < 5; i++) for (const lean of [-0.17, 0.17]) {
    const a = (i / 5) * Math.PI * 2, b = a + lean, p = v3(out(h * 0.66), y + Math.cos(a + lean * 0.4) * r * 0.12, z + Math.sin(a + lean * 0.4) * r * 0.12), q = v3(out(h * 0.8), y + Math.cos(b) * r * 0.69, z + Math.sin(b) * r * 0.69);
    list.push(rod(p, q, r * 0.052, r * 0.04, ALLOY, 5));
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5 + 0.1) * Math.PI * 2; list.push(cyl(r * 0.022, r * 0.022, h * 0.1, 0x55595e, out(h * 0.8), y + Math.cos(a) * r * 0.1, z + Math.sin(a) * r * 0.1, 6, 0, Math.PI / 2)); }
  return list;
}

// drivers sit on the left (+x), as in Vietnam
const CABIN = darkGlass(glass);
const BLACK = 0x0e1012, SMOKE = 0x2b3a45, PIANO = 0x101214;
// a saloon (about 4.5 m) and a compact SUV (about 4.6 m): wheels at z 1.4 and -1.4, the ground at y 0
function passengerCar(suv) {
  const R = suv ? 0.365 : 0.325, AX = 1.4, W0 = suv ? 0.93 : 0.875, F = suv ? 2.24 : 2.26, B = suv ? 2.28 : 2.24, sill = suv ? 0.27 : 0.2;
  const outline = [[0, F], [0.4, F - 0.03], [0.66, F - 0.12], [W0 - 0.07, F - 0.36], [W0 - 0.015, F - 0.72], [W0, 0.9], [W0 - 0.005, 0], [W0, -0.9], [W0 - 0.015, -B + 0.7], [W0 - 0.07, -B + 0.3], [0.62, -B + 0.09], [0.36, -B + 0.02], [0, -B]];
  const belt = suv ? [[-2.3, 1.02], [-1.9, 1.1], [-0.9, 1.08], [0.4, 1.03], [1.1, 1.0], [1.7, 0.93], [2.24, 0.8]] : [[-2.26, 0.94], [-1.9, 0.99], [-1.2, 0.97], [0, 0.91], [0.95, 0.88], [1.6, 0.8], [2.26, 0.65]];
  const LOW = [sill, sill + 0.05, sill + 0.12, 0.42, 0.5, 0.58], UP = [0.16, 0.34, 0.52, 0.6, 0.66, 0.8, 0.92, 0.975, 1];
  const rows = (z) => { const t = ease(belt, z); return [...LOW, ...UP.map((u) => 0.58 + (t - 0.58) * u)]; };
  // doors: tucked in at the sill, fullest at mid height, a crisp line at two thirds, then leaning in to the shoulder
  const inset = (y, z, nz) => {
    const t = ease(belt, z), u = (y - 0.58) / Math.max(0.05, t - 0.58), end = nz * nz * Math.abs(nz);
    const side = y < 0.58 ? 0.075 * ((0.58 - y) / 0.38) ** 2 - 0.012 * Math.sin(Math.PI * Math.min(1, (0.58 - y) / 0.3)) : u < 0.6 ? 0.012 * (u / 0.6) : 0.012 - 0.016 * Math.min(1, (u - 0.6) / 0.06) + 0.05 * Math.max(0, u - 0.66) + 0.045 * Math.max(0, (u - 0.86) / 0.14) ** 2;
    const nose = y < 0.36 ? 0.09 * ((0.36 - y) / 0.18) ** 1.5 : 0.02 * Math.max(0, (y - 0.5) / 0.1) + (suv ? 0.05 : 0.07) * Math.max(0, u) ** 1.4 + 0.05 * Math.max(0, (u - 0.86) / 0.14) ** 2;
    const tail = y < 0.4 ? 0.06 * ((0.4 - y) / 0.2) ** 1.4 : u < 0.55 ? 0.035 * Math.max(0, (y - 0.56) / 0.06 > 1 ? 1 : (y - 0.56) / 0.06) : 0.035 + (suv ? 0.03 : -0.015) * (u - 0.55) + 0.03 * Math.max(0, (u - 0.9) / 0.1) ** 2;
    return side * (1 - end) + (nz > 0 ? nose : tail) * end;
  };
  const clad = suv ? 0.075 : 0;                                              // the SUV wears black cladding round sill and arches
  const arches = [AX, -AX].map((z) => ({ z, y: R, r: R + 0.055 }));
  const body = skin({ outline, rows, inset, arches, sill, crown: suv ? 0.05 : 0.055, kind: (z, y, nz) => (y < sill + (suv ? 0.13 : 0.05) ? 'trim' : 'paint') });
  const painted = [body.geos.paint], windows = [], trim = [body.geos.trim], shine = [], lamps = [], tails = [], black = [];

  // ---- the glasshouse: windscreen, front pillar, two doors with a black post between, rear pillar, rear window ----
  const roofY = suv ? (z) => ease([[-1.95, 1.56], [-1.4, 1.63], [-0.4, 1.655], [0.2, 1.62], [0.6, 1.55]], z) : (z) => ease([[-1.3, 1.34], [-0.9, 1.4], [-0.3, 1.44], [0.15, 1.42], [0.5, 1.36]], z);
  const s = W0 - 0.085, r = suv ? W0 - 0.27 : W0 - 0.29;
  const posts = suv
    ? [[0, 1.3, 0, 0.5, 'screen'], [0.4, 1.27, 0.33, 0.48, 'screen'], [s - 0.09, 1.08, r - 0.06, 0.38, 'pillar'], [s - 0.01, 0.96, r, 0.3, 'side'], [s, 0.02, r + 0.01, -0.12, 'post'], [s, -0.1, r + 0.01, -0.22, 'side'], [s - 0.01, -1.06, r, -1.0, 'post'], [s - 0.01, -1.14, r, -1.08, 'side'], [s - 0.03, -1.62, r - 0.01, -1.42, 'pillar'], [s - 0.13, -2.02, r - 0.09, -1.82, 'screen'], [0.36, -2.1, 0.32, -1.89, 'screen'], [0, -2.11, 0, -1.9]]
    : [[0, 1.27, 0, 0.42, 'screen'], [0.38, 1.24, 0.3, 0.4, 'screen'], [s - 0.09, 1.04, r - 0.06, 0.31, 'pillar'], [s - 0.01, 0.9, r, 0.22, 'side'], [s, 0.0, r + 0.01, -0.16, 'post'], [s, -0.12, r + 0.01, -0.26, 'side'], [s - 0.01, -0.98, r - 0.005, -0.8, 'post'], [s - 0.012, -1.04, r - 0.01, -0.86, 'side'], [s - 0.03, -1.3, r - 0.03, -0.98, 'pillar'], [s - 0.14, -1.66, r - 0.1, -1.1, 'screen'], [0.34, -1.77, 0.28, -1.17, 'screen'], [0, -1.79, 0, -1.18]];
  const cabin = glasshouse({ posts, floor: body.top, roofY, crown: suv ? 0.045 : 0.05, bulge: 0.026, steps: { screen: 4, pillar: 3, side: 4, post: 1 } });
  painted.push(cabin.geos.paint); windows.push(cabin.geos.glass); black.push(paint(cabin.geos.trim, BLACK));

  const { patch, at, sAt, L, top } = body, S = (z) => sAt(z);
  const strip = (points, w, color, n) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v3(...p))), n ?? points.length * 2, w, 4), color);
  const nose = (z) => ease(belt, z);
  for (const k of [-1, 1]) {
    // headlamp: a dark glass wedge wrapped round the corner, a bright line along its top and two lenses in it
    const y0 = suv ? 0.72 : 0.6, y1 = suv ? 0.79 : 0.68, sw = suv ? 0.42 : 0.46, se = suv ? 1.06 : 1.12;
    black.push(patch(sw, se, (t) => y0 + 0.015 * t, (t) => y0 + 0.045 + (y1 - y0) * Math.min(1, t * 1.6 + 0.15) * 0.72 - 0.02 * t * t, 0.018, k, PIANO, 22, 4));
    lamps.push(patch(sw + 0.03, se - 0.03, (t) => y0 + 0.024 + (y1 - y0) * Math.min(1, t * 1.6 + 0.15) * 0.66 - 0.02 * t * t, (t) => y0 + 0.037 + (y1 - y0) * Math.min(1, t * 1.6 + 0.15) * 0.68 - 0.02 * t * t, 0.025, k, 0xffffff, 26, 1));
    for (const c of [0.24, 0.5]) { const m = sw + (se - sw) * c; lamps.push(patch(m - 0.045, m + 0.045, y0 + 0.012, y0 + 0.044, 0.024, k, 0xffffff, 6, 1)); }
    // side intake with a fog lamp, lower grille half, slim upper grille half
    black.push(patch(0.62, 0.86, (t) => 0.33 + 0.03 * t, (t) => 0.47 - 0.03 * t, 0.005, k, BLACK, 6, 2));
    lamps.push(patch(0.69, 0.79, 0.385, 0.405, 0.012, k, 0xffffff, 3, 1));
    black.push(patch(0, 0.5, 0.28, (t) => (suv ? 0.42 : 0.46) - 0.05 * t * t, 0.005, k, BLACK, 10, 3), patch(0, sw - 0.01, y0 + 0.006, (t) => y0 + 0.051 - 0.004 * t, 0.014, k, PIANO, 12, 3));
    for (let i = 0; i < 3; i++) trim.push(patch(0, 0.47, 0.315 + i * 0.034, 0.323 + i * 0.034, 0.012, k, 0x3c4147, 8, 1));
    shine.push(patch(0, sw, y0 + 0.049, y0 + 0.057, 0.021, k, CHROME, 12, 1));
    // tail lamp wrapping the corner, a thin bar to the middle on the SUV, reflector in the bumper
    const ty = suv ? 0.86 : 0.8, e = L - 0.4, w = L - 0.98;
    black.push(patch(w, e, (t) => ty - 0.01 + 0.03 * (1 - t), ty + 0.115, 0.005, k, 0x3a0a0a, 12, 3));
    tails.push(patch(w + 0.02, e - 0.015, (t) => ty + 0.012 + 0.025 * (1 - t), ty + 0.045, 0.011, k, 0xffffff, 12, 1), patch(w + 0.02, e - 0.015, ty + 0.076, ty + 0.1, 0.011, k, 0xffffff, 12, 1));
    if (suv) tails.push(patch(e - 0.02, L, ty + 0.078, ty + 0.095, 0.01, k, 0xffffff, 8, 1));
    tails.push(patch(L - 0.72, L - 0.56, 0.44, 0.462, 0.009, k, 0xffffff, 3, 1));
    black.push(patch(L - 0.62, L, 0.27, (t) => 0.36 + 0.02 * t, 0.006, k, BLACK, 8, 2));
    // the boot lid: its shut lines, the dark niche for the number plate and a bright bar with the handle above it
    const py = suv ? 0.68 : 0.64;
    trim.push(patch(L - 0.6, L, 0.512, 0.519, 0.003, k, DARK, 10, 1), patch(L - 0.606, L - 0.599, 0.512, ty - 0.012, 0.003, k, DARK, 1, 8));
    black.push(patch(L - 0.27, L, (t) => py - 0.105 + 0.02 * (1 - t), py + 0.1, 0.02, k, PIANO, 8, 6)); shine.push(patch(L - 0.29, L, py + 0.1, py + 0.116, 0.026, k, CHROME, 8, 1));
    // door gaps, the sill, handles, the fuel flap
    const gap = (z, lo, hi) => { const a = S(z); trim.push(patch(a - 0.004, a + 0.004, lo, hi, 0.002, k, DARK, 1, 12)); };
    gap(suv ? 0.93 : 0.88, sill + 0.09, nose(0.9) - 0.012); gap(-0.07, sill + 0.09, nose(0) - 0.012); gap(-0.92, R * 2 + 0.09, nose(-0.92) - 0.012);
    trim.push(patch(S(0.93), S(-0.86), sill + 0.085, sill + 0.093, 0.002, k, DARK, 14, 1));
    for (const z of [0.13, -0.77]) { const y = nose(z) - 0.115, [hx, , hz] = at(S(z), y, k, 0.016); painted.push(soft(0.026, 0.026, 0.17, 0.012, W, hx, y, hz)); black.push(patch(S(z) - 0.06, S(z) + 0.06, y - 0.024, y + 0.024, 0.003, k, BLACK, 4, 2)); }
    // chrome under the glass, the window's rubber
    const under = []; for (let i = 0; i <= 14; i++) { const z = 0.95 - i * (suv ? 0.185 : 0.16); const e2 = at(S(z), nose(z), k); under.push([e2[0] - k * 0.026, top(Math.abs(e2[0]) - 0.026, z) + 0.004, z]); }
    shine.push(strip(under, 0.008, CHROME, 28));
    // mirror on its stalk: painted cap, black foot, glass
    const mz = suv ? 0.86 : 0.8, mx = k * (W0 + 0.075), my = nose(mz) + 0.12;
    painted.push(soft(0.2, 0.125, 0.1, 0.045, W, mx, my, mz)); black.push(rod(v3(k * (W0 - 0.1), my - 0.09, mz + 0.01), v3(mx - k * 0.04, my - 0.035, mz), 0.022, 0.026, BLACK, 8), soft(0.175, 0.1, 0.012, 0.005, BLACK, mx, my, mz - 0.05));
    shine.push(box(0.155, 0.083, 0.004, 0x9fb4c4, mx, my, mz - 0.058));
    // wheel wells and wheels
    for (const a of [AX, -AX]) {
      trim.push(paint(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.34, 22, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(k * (W0 - 0.2), R, a), 0x08090a), paint(new THREE.CircleGeometry(R + 0.05, 22, 0, Math.PI).rotateY(k * Math.PI / 2).translate(k * (W0 - 0.36), R, a), 0x08090a));
      trim.push(...wheel(k * (W0 - 0.125), R, a, R, 0.225));
      const lip = []; for (let i = 0; i <= 16; i++) { const q = (i / 16) * Math.PI, z = a + Math.cos(q) * arches[0].r, y = Math.max(sill, R + Math.sin(q) * arches[0].r); lip.push(at(S(z), y, k, -0.002)); }
      (suv ? trim : painted).push(strip(lip, 0.011, suv ? 0x1c1f22 : W, 26));
    }
    if (clad) for (const a of arches) trim.push(body.flare(a, a.r - 0.004, a.r + clad, 0.016, k, 0x1c1f22));
    // wiper arms, bonnet shut line
    const cut = []; for (let i = 0; i <= 8; i++) { const z = 1.1 + i * (F - 1.36) / 8, e3 = Math.abs(at(S(z), nose(z))[0]) - 0.11 - 0.02 * i / 8; cut.push([k * e3, top(e3, z) + 0.0015, z]); }
    trim.push(strip(cut, 0.0045, DARK, 16));
    if (suv) shine.push(strip([[k * (r - 0.06), 1.62, 0.05], [k * (r - 0.05), 1.705, -0.12], [k * (r - 0.05), 1.712, -0.8], [k * (r - 0.06), 1.695, -1.45], [k * (r - 0.07), 1.62, -1.62]], 0.014, 0x9aa2aa, 26));
  }
  for (const [x, l] of [[-0.42, 0.56], [0.16, 0.5]]) { const g = (a) => { const z = 1.2 - a * 0.42, q = x + a * l * 0.95, f = (1.27 - z) / 0.85; return [q, top(q, 1.25) + f * (roofY(0.42) - top(0, 1.25)) + 0.03, z + 0.03]; }; trim.push(strip([g(0), g(0.35), g(0.72)], 0.008, BLACK, 8)); }
  // number plates (blank, with dark characters only as a bar), the shark-fin aerial, exhaust, floor, and a plain round badge
  const front = at(0, 0.4)[2] + 0.018, py = suv ? 0.68 : 0.64, back = Math.min(...[-0.08, 0, 0.08].map((d) => at(L, py + d)[2])) - 0.03;
  trim.push(box(0.46, 0.11, 0.014, 0xf4f4ee, 0, 0.44, front), box(0.34, 0.036, 0.004, 0x23262a, 0, 0.44, front + 0.008), box(0.34, 0.17, 0.014, 0xf4f4ee, 0, py, back), box(0.24, 0.035, 0.004, 0x23262a, 0, py + 0.034, back - 0.008), box(0.24, 0.035, 0.004, 0x23262a, 0, py - 0.034, back - 0.008));
  painted.push(paint(new THREE.ConeGeometry(0.05, 0.075, 8).scale(0.45, 1, 1.6).translate(0, roofY(suv ? -1.6 : -1.0) + 0.075, suv ? -1.6 : -1.0), W));
  trim.push(box(W0 * 1.5, 0.12, 3.9, 0x0b0c0d, 0, sill + 0.09, 0), box(W0 * 1.05, 0.5, 4.0, 0x0b0c0d, 0, sill + 0.28, 0));
  if (suv) painted.push(soft(r * 1.62, 0.035, 0.26, 0.016, W, 0, 1.578, -1.95, 0.2)); else shine.push(cyl(0.032, 0.032, 0.12, 0x9aa2aa, 0.5, 0.25, -B + 0.12, 12, Math.PI / 2));
  // everything black is glossy like the glass, so lamps, grille and pillars read as one dark band
  const lit = (l) => mergeGeometries(l.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; }));
  const flat = (l, c) => lit(l.map((g) => (g.attributes.color ? g : paint(g, c))));
  return [
    { geo: flat(painted, W), mat: gloss, tinted: true },
    { geo: flat([...windows, ...black], SMOKE), mat: CABIN },
    { geo: flat(trim, 0x1c1f22), mat: solid },
    { geo: flat(shine, CHROME), mat: metal },
    { geo: flat(lamps, 0xffffff), mat: headlight },
    { geo: flat(tails, 0xffffff), mat: taillight },
  ];
}
export const sedan = () => passengerCar(false);
export const suv = () => passengerCar(true);
