// The two bikes that really fill Saigon's streets, next to the Vespas: a slim modern scooter with a flat floor, and a step-through with open
// engine, leg shields, wire wheels and a long flat seat. Shapes read from maker's side photos (2024 models); no brand names or badges.
// Same rider position as the Vespa (seat 0.87, grips at x 0.31, y 1.13, z 0.42), so every rider fits every bike.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, solid, paint } from './kit.js';
import { soft, orb, hull } from './shape3d.js';
import { gloss, headlight, taillight } from './cars.js';
import { motorbikeWheelPair } from './vehicles.js';

const W = 0xffffff, SHADE = 0x6f747c, BLACK = 0x17181b, DARK = 0x26282c, GREY = 0x55595f, ALLOY = 0xb4bac0, CHROME = 0xd2d7dc, AMBER = 0xffa428, RED = 0xd8342a, SMOKE = 0x3a4048;

// a moulded panel swept along a side-view path: stations [z, y, half width, half thickness, squareness, bow]; bow bends the two edges off the path
const swept = (stations, color = W, seg = 16, split = 4) => {
  const S = stations, sp = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3), rows = [], base = [0, 0, 0, 0, 2.6, 0];
  for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < split + (i === S.length - 2 ? 1 : 0); k++) {
    const q = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]];
    rows.push(base.map((d, j) => sp(...q.map((s) => s[j] ?? d), k / split)));
  }
  const pos = [], idx = [], n = rows.length;
  rows.forEach(([z, y, w, h, e, bow], i) => {
    const a = rows[Math.max(0, i - 1)], b = rows[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, p = 2 / Math.max(1.6, e);
    for (let k = 0; k < seg; k++) {
      const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), u = Math.sign(c) * Math.abs(c) ** p, off = Math.sign(s) * Math.abs(s) ** p * Math.max(0.002, h) + bow * u * u;
      pos.push(u * Math.max(0.002, w), y + ny * off, z + nz * off);
    }
  });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [r, end] of [[0, 0], [n - 1, 1]]) for (let k = 1; k < seg - 1; k++) { const o = r * seg; idx.push(o, ...(end ? [o + k, o + k + 1] : [o + k + 1, o + k])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return paint(g, color);
};
const pair = (make) => [1, -1].flatMap((s) => make(s));
const arc = (z, r, from, to, w, color, n = 5) => swept(Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return [z + Math.cos(a) * r, 0.305 + Math.sin(a) * r, w, 0.008, 2.6, -0.035]; }), color, 10, 2);

// what both have: bars with rubber grips, levers, mirrors on thin stalks, plate, side stand
const bars = () => [
  rod(v3(-0.36, 1.112, 0.412), v3(0.36, 1.112, 0.412), 0.011, 0.011, GREY, 8),
  ...pair((s) => [
    cyl(0.019, 0.019, 0.125, BLACK, s * 0.31, 1.112, 0.412, 10, 0, Math.PI / 2), cyl(0.024, 0.024, 0.012, DARK, s * 0.375, 1.112, 0.412, 10, 0, Math.PI / 2), soft(0.06, 0.05, 0.055, 0.015, BLACK, s * 0.215, 1.115, 0.42),
    rod(v3(s * 0.23, 1.11, 0.45), v3(s * 0.37, 1.1, 0.475), 0.006, 0.005, CHROME, 5),
    rod(v3(s * 0.2, 1.13, 0.42), v3(s * 0.24, 1.29, 0.4), 0.006, 0.006, BLACK, 6),
    paint(new THREE.SphereGeometry(1, 14, 9).scale(0.062, 0.04, 0.016).rotateZ(s * 0.25).rotateX(0.1).translate(s * 0.265, 1.325, 0.4), BLACK),
    paint(new THREE.CircleGeometry(1, 16).scale(0.052, 0.031, 1).rotateY(Math.PI).rotateZ(s * 0.25).rotateX(0.1).translate(s * 0.265, 1.325, 0.3825), 0xb9cfde),
  ]),
];
const plate = (z, y, tilt) => [box(0.19, 0.14, 0.012, 0xf4f4f0, 0, y, z, 0, tilt), box(0.12, 0.022, 0.005, DARK, 0, y + 0.028, z - 0.008, 0, tilt), box(0.14, 0.022, 0.005, DARK, 0, y - 0.026, z - 0.008, 0, tilt)];
const shock = (x, z0, y0, z1, y1) => [rod(v3(x, y0, z0), v3(x, y1, z1), 0.01, 0.01, CHROME, 6), ...Array.from({ length: 6 }, (_, i) => { const k = 0.2 + i * 0.12; return cyl(0.024, 0.024, 0.012, 0x33363b, x, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k, 8); })];

// the side stand: down on a parked bike, folded back along the frame on a moving one
const stand = (riding, x, y, z) => riding ? rod(v3(x, y - 0.03, z), v3(x + 0.03, y - 0.055, z - 0.26), 0.011, 0.01, GREY, 6) : rod(v3(x, y, z), v3(0.19, 0.02, z - 0.08), 0.011, 0.01, GREY, 6);

// rows and traffic mix three kinds: vehicle i takes kind i % 3
export const mixed = (vespa, riding = false) => [scooter(riding), stepBike(riding), vespa];

export function scooter(riding = false) {
  const painted = [
    swept([[1.02, 0.545, 0.022, 0.006, 2.4, 0.01], [0.95, 0.6, 0.055, 0.012, 2.6, 0.03], [0.83, 0.655, 0.076, 0.016, 2.8, 0.05], [0.67, 0.68, 0.084, 0.02, 2.8, 0.06], [0.52, 0.645, 0.08, 0.018, 2.6, 0.05], [0.42, 0.57, 0.066, 0.012, 2.4, 0.03]]),   // front mudguard with a beak
    // apron: a rounded nose under the bars, wide at the knees, tucked in to the floor
    swept([[0.5, 1.02, 0.07, 0.035, 2.4, -0.02], [0.545, 0.94, 0.125, 0.07, 2.6, -0.06], [0.54, 0.84, 0.17, 0.08, 2.8, -0.09], [0.49, 0.71, 0.195, 0.07, 3, -0.1], [0.425, 0.57, 0.19, 0.05, 3, -0.08], [0.375, 0.44, 0.175, 0.038, 3, -0.05], [0.33, 0.345, 0.165, 0.03, 3, -0.02], [0.24, 0.292, 0.16, 0.028, 3.4, 0], [0.06, 0.28, 0.158, 0.03, 3.6, 0], [-0.1, 0.29, 0.155, 0.034, 3.4, 0], [-0.2, 0.33, 0.14, 0.03, 3, 0]], W, 20, 4),
    // tail: one long blade rising from the floor to the lamp
    ...pair((s) => [swept([[0.0, 0.3, 0.018, 0.03], [-0.16, 0.37, 0.026, 0.06, 3], [-0.3, 0.52, 0.034, 0.1, 3], [-0.46, 0.66, 0.036, 0.098, 3], [-0.64, 0.745, 0.034, 0.075, 3], [-0.84, 0.81, 0.028, 0.05, 2.8], [-1.0, 0.855, 0.016, 0.024, 2.4]], W, 12, 4).translate(s * 0.128, 0, 0)]),
    hull([[-0.5, 0.67, 0.8, 0.12, 3], [-0.75, 0.735, 0.84, 0.115, 3], [-0.95, 0.79, 0.865, 0.085, 2.6], [-1.03, 0.825, 0.868, 0.045, 2.2]], W, 14, 3),
    hull([[0.33, 1.07, 1.13, 0.1, 2.6], [0.41, 1.045, 1.175, 0.155, 2.8], [0.5, 1.04, 1.18, 0.135, 2.6], [0.575, 1.06, 1.15, 0.085, 2.3], [0.61, 1.08, 1.12, 0.035, 2]], W, 18, 3),   // bar cowl
  ];
  const trim = [
    motorbikeWheelPair().geo.clone(), ...bars(),
    swept([[0.42, 1.09, 0.075, 0.03], [0.44, 0.9, 0.13, 0.03, 3, -0.02], [0.41, 0.74, 0.16, 0.03, 3, -0.03], [0.345, 0.56, 0.158, 0.028, 3, -0.02], [0.28, 0.4, 0.145, 0.02, 3, 0], [0.2, 0.335, 0.142, 0.012, 3.6, 0], [0.04, 0.326, 0.14, 0.01, 3.8, 0], [-0.12, 0.332, 0.135, 0.012, 3.4, 0]], DARK, 14, 3),   // inner shield and rubber floor
    ...[-0.09, -0.03, 0.03, 0.09].map((x) => box(0.012, 0.006, 0.26, 0x3b3e43, x, 0.339, 0.08)),
    soft(0.12, 0.1, 0.03, 0.012, 0x34373c, -0.07, 0.86, 0.405, -0.12), cyl(0.013, 0.013, 0.02, CHROME, 0.075, 0.9, 0.4, 10, Math.PI / 2), rod(v3(0, 0.78, 0.39), v3(0, 0.765, 0.345), 0.008, 0.006, CHROME, 6),   // glove box, key, bag hook
    swept([[-0.12, 0.34, 0.13, 0.02, 3], [-0.17, 0.5, 0.135, 0.04, 3, -0.02], [-0.165, 0.66, 0.13, 0.05, 3, -0.03], [-0.13, 0.755, 0.115, 0.03, 2.8, -0.02]], BLACK, 14, 3), hull([[-0.14, 0.42, 0.78, 0.11, 3], [-0.34, 0.5, 0.79, 0.135, 3], [-0.56, 0.62, 0.8, 0.125, 3]], BLACK, 12, 2),   // under the seat
    hull([[-0.075, 0.775, 0.81, 0.06, 2.2], [-0.12, 0.76, 0.85, 0.115, 2.8], [-0.24, 0.765, 0.868, 0.14, 3], [-0.42, 0.785, 0.868, 0.142, 3], [-0.52, 0.8, 0.895, 0.138, 3], [-0.72, 0.825, 0.905, 0.122, 3], [-0.86, 0.85, 0.9, 0.08, 2.4]], 0x3a2c25, 18, 3),   // two-step seat in dark brown
    ...pair((s) => [rod(v3(s * 0.11, 0.85, -0.7), v3(s * 0.115, 0.915, -0.9), 0.012, 0.012, ALLOY, 7), rod(v3(s * 0.115, 0.915, -0.9), v3(s * 0.06, 0.93, -1.02), 0.012, 0.011, ALLOY, 7)]), rod(v3(-0.06, 0.93, -1.02), v3(0.06, 0.93, -1.02), 0.011, 0.011, ALLOY, 7),
    ...pair((s) => [rod(v3(s * 0.065, 0.305, 0.65), v3(s * 0.065, 0.62, 0.565), 0.021, 0.019, BLACK, 9), rod(v3(s * 0.065, 0.6, 0.57), v3(s * 0.05, 0.95, 0.475), 0.014, 0.014, GREY, 7)]), soft(0.03, 0.09, 0.05, 0.012, 0x2b2d31, 0.045, 0.38, 0.565, 0.3),   // fork, brake caliper
    soft(0.12, 0.2, 0.3, 0.06, GREY, 0, 0.33, -0.28), soft(0.05, 0.17, 0.52, 0.025, 0x303338, 0.1, 0.315, -0.42), cyl(0.074, 0.074, 0.02, DARK, 0.128, 0.325, -0.25, 18, 0, Math.PI / 2), cyl(0.05, 0.05, 0.022, GREY, 0.13, 0.305, -0.6, 14, 0, Math.PI / 2),   // engine and belt case
    cyl(0.078, 0.078, 0.02, 0x34373c, -0.085, 0.36, -0.24, 16, 0, Math.PI / 2), rod(v3(-0.09, 0.28, -0.2), v3(-0.135, 0.31, -0.4), 0.016, 0.018, GREY, 8),
    hull([[-0.38, 0.27, 0.36, 0.035, 3], [-0.46, 0.265, 0.4, 0.05, 3], [-0.72, 0.32, 0.455, 0.05, 3], [-0.83, 0.37, 0.455, 0.036, 3]], BLACK, 12, 2).translate(-0.155, 0, 0), soft(0.01, 0.06, 0.26, 0.004, 0x4b5057, -0.208, 0.372, -0.6, -0.18), cyl(0.016, 0.016, 0.03, ALLOY, -0.155, 0.41, -0.84, 8, Math.PI / 2 - 0.2),   // silencer with its heat guard
    ...shock(0.085, -0.6, 0.34, -0.66, 0.7), arc(-0.6, 0.34, 70, 150, 0.06, BLACK), swept([[-0.86, 0.76, 0.06, 0.014], [-0.98, 0.69, 0.055, 0.012], [-1.07, 0.56, 0.06, 0.008], [-1.1, 0.46, 0.06, 0.006]], BLACK, 10, 2), ...plate(-1.085, 0.625, 0.22),
    ...pair((s) => [orb(0.034, 0.018, 0.02, AMBER, s * 0.095, 0.79, -0.985, 9), swept([[0.625, 0.93, 0.008, 0.006], [0.633, 0.875, 0.017, 0.008], [0.595, 0.8, 0.014, 0.008], [0.55, 0.745, 0.005, 0.005]], AMBER, 7, 2).translate(s * 0.112, 0, -0.02), swept([[-0.36, 0.66, 0.003, 0.004], [-0.55, 0.755, 0.004, 0.007], [-0.78, 0.825, 0.003, 0.003]], CHROME, 6, 3).translate(s * 0.165, 0, 0)]),
    stand(riding, 0.08, 0.25, -0.12), hull([[0.4, 1.172, 1.18, 0.09, 2.4], [0.5, 1.165, 1.195, 0.075, 2.4], [0.545, 1.16, 1.175, 0.05, 2]], SMOKE, 10, 2),   // stand, dial
  ];
  const lampF = merge([hull([[0.545, 1.05, 1.148, 0.106, 2.5], [0.597, 1.058, 1.136, 0.086, 2.3], [0.625, 1.078, 1.116, 0.045, 2]], W, 16, 2)]), lampB = hull([[-0.97, 0.8, 0.848, 0.075, 2.6], [-1.035, 0.806, 0.85, 0.052, 2.4], [-1.05, 0.815, 0.84, 0.03, 2]], W, 12, 2);
  return [{ geo: merge(painted), mat: gloss, tinted: true }, { geo: merge(trim), mat: solid }, { geo: lampF, mat: headlight }, { geo: lampB, mat: taillight }];
}

// a narrow tyre on a chromed rim with crossed wire spokes and a drum hub
const wire = (z) => {
  const lathe = (pts, seg, color) => paint(new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r, x)), seg).rotateZ(-Math.PI / 2).translate(0, 0.305, z), color);
  const list = [
    lathe([[0.242, -0.026], [0.262, -0.036], [0.288, -0.031], [0.304, -0.012], [0.304, 0.012], [0.288, 0.031], [0.262, 0.036], [0.242, 0.026]], 30, BLACK),
    lathe([[0.245, -0.026], [0.25, -0.03], [0.234, -0.022], [0.228, 0], [0.234, 0.022], [0.25, 0.03], [0.245, 0.026]], 30, CHROME),
    cyl(0.055, 0.055, 0.075, ALLOY, 0, 0.305, z, 16, 0, Math.PI / 2), cyl(0.066, 0.066, 0.012, 0x8d9399, 0.036, 0.305, z, 16, 0, Math.PI / 2), cyl(0.012, 0.012, 0.15, GREY, 0, 0.305, z, 8, 0, Math.PI / 2),
  ];
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, b = a + (i % 2 ? 0.42 : -0.42), x = i % 4 < 2 ? 0.03 : -0.03;
    list.push(rod(v3(x, 0.305 + Math.cos(a) * 0.05, z + Math.sin(a) * 0.05), v3(0, 0.305 + Math.cos(b) * 0.236, z + Math.sin(b) * 0.236), 0.0032, 0.0032, CHROME, 3));
  }
  return list;
};

export function stepBike(riding = false) {
  const painted = [
    swept([[1.0, 0.56, 0.02, 0.006, 2.4, 0.008], [0.9, 0.625, 0.055, 0.012, 2.6, 0.03], [0.76, 0.665, 0.068, 0.014, 2.8, 0.045], [0.6, 0.665, 0.066, 0.014, 2.8, 0.045], [0.48, 0.61, 0.055, 0.01, 2.6, 0.03]], SHADE),
    // the nose under the bars, then two leg shields sweeping down and back to a point in front of the engine
    swept([[0.455, 1.05, 0.07, 0.03, 2.4, -0.01], [0.515, 0.96, 0.108, 0.055, 2.6, -0.03], [0.505, 0.85, 0.122, 0.06, 2.8, -0.05], [0.44, 0.74, 0.118, 0.045, 2.8, -0.05], [0.39, 0.66, 0.1, 0.02, 2.8, -0.03]], SHADE, 16, 3),
    ...pair((s) => swept([[0.485, 0.94, 0.012, 0.03, 2.4], [0.46, 0.83, 0.016, 0.075, 3], [0.385, 0.69, 0.018, 0.105, 3], [0.315, 0.55, 0.018, 0.095, 3], [0.27, 0.42, 0.015, 0.06, 2.8], [0.245, 0.31, 0.007, 0.016, 2.2]], W, 12, 4).applyMatrix4(new THREE.Matrix4().makeRotationY(-s * 0.2)).translate(s * 0.196, 0, 0.012)),
    // slim tail fairing in two tones
    ...pair((s) => [swept([[-0.2, 0.66, 0.012, 0.03, 2.8], [-0.36, 0.685, 0.022, 0.058, 3], [-0.58, 0.735, 0.026, 0.06, 3], [-0.8, 0.8, 0.022, 0.044, 2.8], [-0.98, 0.862, 0.01, 0.018, 2.4]], SHADE, 12, 4).translate(s * 0.108, 0, 0), swept([[-0.42, 0.72, 0.004, 0.012], [-0.56, 0.75, 0.005, 0.04, 3.4], [-0.68, 0.782, 0.005, 0.034, 3.4], [-0.78, 0.812, 0.003, 0.008]], W, 8, 3).translate(s * 0.134, 0, 0)]),
    hull([[-0.6, 0.74, 0.8, 0.09, 2.8], [-0.85, 0.805, 0.86, 0.075, 2.6], [-1.0, 0.85, 0.885, 0.035, 2.2]], SHADE, 12, 2),
    hull([[0.34, 1.08, 1.13, 0.08, 2.4], [0.41, 1.05, 1.165, 0.12, 2.6], [0.49, 1.045, 1.17, 0.108, 2.5], [0.56, 1.065, 1.14, 0.065, 2.2], [0.585, 1.085, 1.115, 0.03, 2]], SHADE, 16, 3),
  ];
  const trim = [
    ...wire(0.65), ...wire(-0.6), ...bars(),
    // backbone and black step-through cover between the shields and the seat
    swept([[0.4, 0.86, 0.05, 0.05], [0.28, 0.66, 0.055, 0.06, 3], [0.12, 0.54, 0.06, 0.06, 3], [-0.06, 0.55, 0.075, 0.07, 3], [-0.22, 0.64, 0.1, 0.08, 3], [-0.42, 0.7, 0.1, 0.06, 3], [-0.62, 0.76, 0.085, 0.04, 2.8]], BLACK, 14, 3),
    hull([[0.02, 0.765, 0.8, 0.05, 2.2], [-0.04, 0.755, 0.835, 0.095, 2.8], [-0.2, 0.765, 0.862, 0.125, 3], [-0.45, 0.795, 0.872, 0.128, 3], [-0.7, 0.845, 0.9, 0.115, 3], [-0.86, 0.878, 0.912, 0.07, 2.4]], 0x1c1d20, 16, 3),   // long flat seat
    ...pair((s) => [rod(v3(s * 0.105, 0.84, -0.62), v3(s * 0.11, 0.93, -0.88), 0.012, 0.011, BLACK, 7), rod(v3(s * 0.11, 0.93, -0.88), v3(s * 0.05, 0.955, -1.03), 0.011, 0.01, BLACK, 7)]), rod(v3(-0.05, 0.955, -1.03), v3(0.05, 0.955, -1.03), 0.01, 0.01, BLACK, 7),
    // engine lying forward with cooling fins, gear pedal, foot bar, chain case
    soft(0.19, 0.17, 0.2, 0.05, 0x3b3e43, 0, 0.35, -0.04), ...[0, 1, 2, 3, 4].map((i) => soft(0.13, 0.13, 0.012, 0.005, 0x2a2c30, 0, 0.375, 0.085 + i * 0.022)), cyl(0.056, 0.056, 0.015, 0x5b6066, 0.1, 0.35, -0.06, 16, 0, Math.PI / 2), cyl(0.066, 0.066, 0.015, 0x4b4f55, -0.1, 0.345, -0.05, 16, 0, Math.PI / 2),
    rod(v3(-0.25, 0.265, -0.02), v3(0.25, 0.265, -0.02), 0.01, 0.01, GREY, 7), ...pair((s) => [cyl(0.019, 0.019, 0.085, BLACK, s * 0.215, 0.268, -0.02, 9, 0, Math.PI / 2), rod(v3(s * 0.12, 0.4, -0.44), v3(s * 0.21, 0.4, -0.45), 0.011, 0.013, BLACK, 6), rod(v3(s * 0.1, 0.33, -0.2), v3(s * 0.12, 0.4, -0.44), 0.01, 0.01, GREY, 6)]),
    soft(0.03, 0.1, 0.6, 0.014, 0x34373c, 0.075, 0.315, -0.36), rod(v3(0.12, 0.3, 0.09), v3(0.12, 0.275, -0.12), 0.007, 0.007, CHROME, 5),
    ...pair((s) => [rod(v3(s * 0.06, 0.305, 0.65), v3(s * 0.06, 0.64, 0.555), 0.022, 0.02, CHROME, 10), rod(v3(s * 0.06, 0.62, 0.56), v3(s * 0.045, 1.0, 0.45), 0.014, 0.014, CHROME, 7), rod(v3(s * 0.055, 0.31, -0.6), v3(s * 0.05, 0.36, -0.14), 0.016, 0.018, GREY, 7), ...shock(s * 0.092, -0.58, 0.32, -0.5, 0.68)]),
    // long chromed silencer kicked up along the back wheel
    rod(v3(-0.07, 0.27, 0.1), v3(-0.13, 0.235, -0.22), 0.015, 0.016, CHROME, 8), rod(v3(-0.13, 0.235, -0.22), v3(-0.16, 0.335, -0.6), 0.03, 0.042, CHROME, 14), rod(v3(-0.16, 0.335, -0.6), v3(-0.17, 0.4, -0.83), 0.042, 0.036, CHROME, 14), rod(v3(-0.17, 0.4, -0.83), v3(-0.171, 0.407, -0.855), 0.014, 0.014, BLACK, 8), soft(0.012, 0.045, 0.3, 0.005, DARK, -0.197, 0.33, -0.52, -0.25),
    arc(-0.6, 0.345, 55, 145, 0.055, BLACK), swept([[-0.86, 0.82, 0.05, 0.014], [-1.0, 0.74, 0.05, 0.012], [-1.09, 0.58, 0.056, 0.008], [-1.13, 0.46, 0.056, 0.006]], BLACK, 10, 2), ...plate(-1.095, 0.66, 0.28),
    ...pair((s) => [orb(0.03, 0.018, 0.026, AMBER, s * 0.085, 0.845, -0.965, 9), orb(0.024, 0.017, 0.022, AMBER, s * 0.098, 1.098, 0.52, 9), box(0.004, 0.05, 0.075, BLACK, s * 0.118, 0.63, 0.4, -s * 0.14, 0.5)]),
    stand(riding, 0.08, 0.26, -0.1), hull([[0.4, 1.16, 1.17, 0.07, 2.4], [0.48, 1.155, 1.182, 0.055, 2.2]], SMOKE, 10, 2),
  ];
  const lampF = hull([[0.52, 1.045, 1.148, 0.092, 2.4], [0.573, 1.055, 1.135, 0.072, 2.2], [0.603, 1.076, 1.112, 0.036, 2]], W, 16, 2), lampB = hull([[-0.95, 0.835, 0.878, 0.06, 2.4], [-1.02, 0.845, 0.88, 0.04, 2.2], [-1.035, 0.855, 0.872, 0.02, 2]], W, 12, 2);
  return [{ geo: merge(painted), mat: gloss, tinted: true }, { geo: merge(trim), mat: solid }, { geo: lampF, mat: headlight }, { geo: lampB, mat: taillight }];
}
