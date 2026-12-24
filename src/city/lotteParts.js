// Lotte Hotel Saigon, rebuilt parts: the tower and its wing, the two prancing bronze horses, clipped hedges, flags and potted trees.
// Seen in the photos (TripAdvisor daytime front with the horse, the dusk front on guestreservations.com, vntrip.vn at the gate): a warm cream slab
// whose end bays step down as shoulders; framed teal-dark windows, each on a deep sill with two brackets; a loggia with balustrade panels under the
// top cornice and dark-capped corner blocks; a plain band above the pink podium; two dark horses, one foreleg raised, on low pink plinths facing each
// other over an open lawn; trimmed trees in blue glazed pots by the doors; cream gate posts with iron railings.
// Local frame of lotte.js: +x toward the road, +z along it. Guesses: the back and end elevations, the flags' colours.
import * as THREE from 'three';
import { coatedGlass } from './materials.js';
import { box, cyl, ball, rod, v3, merge, mesh, instances, farCopy, paint, rng } from './kit.js';
import { shrub, leafMaterial } from './plants.js';
import { glowAtNight, floodlit } from './paint.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const CREAM = 0xffe4c6, TRIM = 0xfff3df, SHADE = 0xe9cfae, CAP = 0x7a5a48;

const pane = () => coatedGlass({ vertexColors: true, roughness: 0.05, color: 0xd2d8de, mirror: 1.6 });   // window glass that mirrors the sky and the river
export function lotteTower() {
  const g = new THREE.Group(), r = rng(1717), wall = [], trim = [], frame = [], dark = [], lit = [], cap = [], rail = [];
  // a window on a face: axis 'x' or 'z', s the way it looks, p the face plane
  const put = (list, face, along, y, out, depth, h, w, color) => { const q = face.p + face.s * out; list.push(face.axis === 'x' ? box(depth, h, w, color, q, y, along) : box(w, h, depth, color, along, y, q)); };
  const window = (face, along, y, rich, w = 1.5, h = 1.6) => {
    put(r() < 0.42 ? lit : dark, face, along, y, 0.03, 0.06, h, w, [0x4d7078, 0x567c84, 0x45666e][Math.floor(r() * 3)]);
    if (rich) {
      for (const e of [-1, 1]) put(frame, face, along + e * (w / 2 + 0.07), y, 0.09, 0.18, h + 0.28, 0.14, TRIM);
      put(frame, face, along, y + h / 2 + 0.07, 0.09, 0.18, 0.14, w, TRIM); put(frame, face, along, y, 0.06, 0.08, h, 0.06, TRIM);
      for (const e of [-0.55, 0.55]) put(frame, face, along + e, y - h / 2 - 0.32, 0.13, 0.26, 0.2, 0.16, SHADE);
    } else put(frame, face, along, y, 0.015, 0.03, h + 0.26, w + 0.26, TRIM);
    put(frame, face, along, y - h / 2 - 0.15, 0.2, 0.4, 0.16, w + 0.44, TRIM);
  };
  const FL = 3.25, Y0 = 9.4 + FL, X0 = -19, X1 = 15, H = 9.4 + FL * 16;      // the first storey over the podium stays plain
  const line = (x, z, d, w, y, color = SHADE, h = 0.12, out = 0.08) => trim.push(box(d + out * 2, h, w + out * 2, color, x, y, z));

  // ---- the middle, and the lower shoulders one bay wide, set back 1.6 m ----
  const SH = 9.4 + FL * 12;
  wall.push(box(34, H, 45.4, CREAM, -2, H / 2, 70)); for (const z of [95.35]) wall.push(box(31, SH, 5.3, CREAM, -2.1, SH / 2, z));
  for (let k = 1; k <= 15; k++) line(-2, 70, 34, 45.4, 9.4 + FL * k);
  for (const z of [95.35]) { for (let k = 1; k <= 11; k++) line(-2.1, z, 31, 5.3, 9.4 + FL * k); line(-2.1, z, 31, 5.3, SH + 0.2, TRIM, 0.5, 0.5); line(-2.1, z, 31, 5.3, SH - 0.35, TRIM, 0.25, 0.25); }
  const front = { axis: 'x', p: X1, s: 1 }, back = { axis: 'x', p: X0, s: -1 }, sf = { axis: 'x', p: 13.4, s: 1 };
  for (let k = 0; k < 14; k++) for (let j = 0; j < 14; j++) { const z = 70 + (j - 6.5) * 3.16, y = Y0 + FL * k + FL * 0.55; window(front, z, y, true); window(back, z, y, false); }
  for (let k = 0; k < 11; k++) for (const z of [95.35]) window(sf, z, Y0 + FL * k + FL * 0.55, true);
  for (let k = 0; k < 15; k++) for (const [p, s, q] of [[98, 1, 0], [47.3, -1, 2], [92.7, 1, 1]]) {
    const y = 9.4 + FL * k + FL * 0.55; if (q === 1 ? y < SH + 2 : !q && y > SH - 1) continue;    // the wing stands against that end
    for (let j = 0; j < 9; j++) if (q || y >= 43.6 || j > 6) window({ axis: 'z', p, s }, -15.2 + j * 3.25, y, false);
  }
  // the top floor: a loggia behind balustrade panels between short piers
  const TY = Y0 + FL * 14;
  put(dark, front, 70, TY + 1.75, 0.03, 0.06, 2.2, 43.6, 0x3d555c);
  for (let j = 0; j <= 14; j++) put(trim, front, 70 + (j - 7) * 3.16, TY + 1.6, 0.2, 0.4, 3.0, 0.5, TRIM);
  for (let j = 0; j < 14; j++) { const z = 70 + (j - 6.5) * 3.16; put(trim, front, z, TY + 0.55, 0.16, 0.22, 0.75, 2.6, CREAM); put(trim, front, z, TY + 1.0, 0.2, 0.34, 0.12, 2.7, TRIM); }
  line(-2, 70, 34, 45.4, TY + 0.05, TRIM, 0.3, 0.45); line(-2, 70, 34, 45.4, H + 0.1, TRIM, 0.35, 0.5); line(-2, 70, 34, 45.4, H + 0.5, TRIM, 0.5, 0.95); line(-2, 70, 34, 45.4, H + 1.15, CREAM, 0.9, 0.1); line(-2, 70, 34, 45.4, H + 1.65, TRIM, 0.16, 0.28);
  for (const x of [-15.5, 11.5]) for (const z of [51, 89]) { cap.push(box(6.6, 2.1, 6.6, CREAM, x, H + 2.6, z), box(7.2, 0.28, 7.2, TRIM, x, H + 3.7, z), box(7, 0.4, 7, CAP, x, H + 4.02, z)); rail.push(cyl(0.05, 0.09, 4.5, 0x9a9a98, x, H + 6.4, z, 6)); }
  cap.push(box(12, 2.8, 14, 0xeedabe, -6, H + 3, 70), box(12.5, 0.25, 14.5, TRIM, -6, H + 4.5, 70)); for (let k = 0; k < 7; k++) cap.push(box(0.1, 0.09, 11, 0xb9a88c, 0.06, H + 2 + k * 0.32, 70));
  for (const z of [47.6, 92.4]) put(trim, front, z, H / 2 + 4.7, 0.08, 0.16, H - 9.4, 0.9, TRIM);                                                // quoin strips at the corners
  line(-2, 70, 34, 45.4, 9.4 + FL + 0.1, TRIM, 0.35, 0.3);

  // ---- the twelve-floor wing, set back beside it ----
  const W0 = 98, W1 = 108.6, HW = 3.5 + FL * 12, wf = { axis: 'x', p: 4.5, s: 1 };
  wall.push(box(22, HW, 10.6, 0xfadcc6, -6.5, HW / 2, 103.3));
  for (let k = 0; k < 12; k++) {
    const y = 3.5 + FL * k + FL * 0.55; line(-6.5, 103.3, 22, 10.6, 3.5 + FL * k);
    for (let j = 0; j < 3; j++) { const z = W0 + 1.9 + j * 3.4; window(wf, z, y, true, 1.4, 1.55); window({ axis: 'x', p: -17.5, s: -1 }, z, y, false, 1.4, 1.55); }
    for (let j = 0; j < 5; j++) window({ axis: 'z', p: W1, s: 1 }, -15.1 + j * 4.2, y, false, 1.4, 1.55);
  }
  line(-6.5, 103.3, 22, 10.6, HW + 0.2, TRIM, 0.5, 0.6); line(-6.5, 103.3, 22, 10.6, HW + 0.85, 0xfadcc6, 0.9, 0); line(-6.5, 103.3, 22, 10.6, HW + 1.35, CAP, 0.2, 0.2); cap.push(box(7, 2.4, 5, 0xeed5c2, -8.5, HW + 2, 103.3));

  g.add(mesh(merge(wall), floodlit(std({ roughness: 0.92 }), 0xffcf78, 0.66, 24, 0.34)), mesh(merge(trim.concat(cap)), floodlit(std({ roughness: 0.85 }), 0xffd888, 0.95, 26, 0.5)), mesh(merge(frame), floodlit(std({ roughness: 0.8 }), 0xffd888, 0.85, 26, 0.45), false), mesh(merge(rail), std({ roughness: 0.4, metalness: 0.6 })));
  g.add(mesh(merge(dark), pane(), false), mesh(merge(lit), glowAtNight(pane(), 0xffcf90, 0.75), false));
  return g;
}

// a limb: a tube through the points with its own radius at each, round caps, slightly flattened by `flat`
function limb(points, radii, color, flat = 1, seg = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v3(...p)), false, 'centripetal'), n = (points.length - 1) * 5, pos = [], idx = [], side = v3(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPoint(t), d = curve.getTangent(t), up = v3().crossVectors(d, side).normalize(), sd = v3().crossVectors(up, d).normalize(), f = t * (radii.length - 1), a = Math.min(radii.length - 2, Math.floor(f)), q = f - a, e = q * q * (3 - 2 * q), R = radii[a] * (1 - e) + radii[a + 1] * e;
    for (let k = 0; k < seg; k++) { const w = k / seg * Math.PI * 2, c = Math.cos(w) * R * flat, s = Math.sin(w) * R; pos.push(p.x + sd.x * c + up.x * s, p.y + sd.y * c + up.y * s, p.z + sd.z * c + up.z * s); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  for (const [row, P] of [[0, points[0]], [n, points.at(-1)]]) { const c = pos.length / 3; pos.push(...P); for (let k = 0; k < seg; k++) { const a = row * seg + k, b = row * seg + (k + 1) % seg; idx.push(...(row ? [c, a, b] : [c, b, a])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return paint(g, color);
}
// one horse, 3.3 m tall, stepping toward +z with its near foreleg raised
function horseGeometry() {
  const B = 0x57463a, D = 0x3d3029, out = [], r = rng(88);
  const ell = (rx, ry, rz, x, y, z, tilt = 0, color = B) => out.push(paint(new THREE.SphereGeometry(1, 18, 14).scale(rx, ry, rz).rotateX(tilt).translate(x, y, z), color));
  out.push(limb([[0, 1.42, -1.15], [0, 1.55, -0.75], [0, 1.52, -0.1], [0, 1.72, 0.5], [0, 1.9, 0.95]], [0.3, 0.5, 0.46, 0.5, 0.3], B, 0.82, 20));   // barrel, rising to the chest
  for (const s of [-1, 1]) { ell(0.24, 0.46, 0.42, s * 0.24, 1.45, -0.85, 0.3); ell(0.2, 0.44, 0.3, s * 0.27, 1.62, 0.6, -0.35); }                       // haunches and shoulders
  out.push(limb([[0, 1.75, 0.6], [0, 2.3, 0.95], [0, 2.78, 1.12], [0, 3.0, 1.28]], [0.46, 0.34, 0.22, 0.16], B, 0.66, 16));                             // arched neck
  out.push(limb([[0, 3.0, 1.16], [0, 2.93, 1.36], [0, 2.7, 1.62], [0, 2.52, 1.8]], [0.17, 0.2, 0.125, 0.1], B, 0.72, 14));                               // head
  for (const s of [-1, 1]) { ell(0.05, 0.14, 0.14, s * 0.12, 2.82, 1.36, 0.6); out.push(cyl(0.005, 0.055, 0.24, B, s * 0.09, 3.2, 1.2, 6, 0.15, -s * 0.15)); ell(0.026, 0.03, 0.035, s * 0.135, 2.9, 1.45, 0, D); }
  const leg = (s, pts, radii) => { out.push(limb(pts.map(([y, z]) => [s, y, z]), radii, B, 0.85, 10)); const [y, z] = pts.at(-1); out.push(cyl(0.085, 0.115, 0.14, D, s, y - 0.03, z + 0.02, 10)); };
  leg(-0.24, [[1.4, -0.85], [0.98, -0.95], [0.62, -1.28], [0.3, -1.22], [0.08, -1.12]], [0.28, 0.2, 0.1, 0.07, 0.09]);
  leg(0.24, [[1.4, -0.8], [0.95, -0.62], [0.6, -0.95], [0.3, -0.88], [0.08, -0.76]], [0.28, 0.2, 0.1, 0.07, 0.09]);
  leg(-0.25, [[1.6, 0.66], [1.18, 0.8], [0.78, 0.86], [0.34, 0.92], [0.08, 1.02]], [0.22, 0.15, 0.1, 0.065, 0.09]);
  leg(0.25, [[1.62, 0.72], [1.45, 1.08], [1.4, 1.42], [1.08, 1.32], [0.9, 1.22]], [0.22, 0.15, 0.1, 0.065, 0.08]);
  for (let i = 0; i < 16; i++) { const t = i / 15, y = 3.12 - t * 1.05, z = 1.08 - t * 0.62, s = i % 2 ? 1 : -1; out.push(limb([[0, y, z], [s * 0.1, y - 0.02, z - 0.14], [s * (0.17 + 0.06 * t), y - 0.3 - r() * 0.12, z - 0.2]], [0.07, 0.065, 0.01], D, 1, 6)); }   // mane in locks
  out.push(limb([[0, 3.2, 1.2], [0, 3.1, 1.4], [0, 2.92, 1.5]], [0.05, 0.06, 0.01], D, 1, 6));
  for (let i = 0; i < 7; i++) { const s = (i - 3) * 0.05; out.push(limb([[0, 1.62, -1.2], [s, 1.6, -1.5], [s * 1.8, 1.1, -1.75 - r() * 0.1], [s * 1.5, 0.55 + r() * 0.2, -1.8 - r() * 0.2]], [0.08, 0.1, 0.07, 0.01], D, 1, 6)); }
  const rock = new THREE.SphereGeometry(1, 40, 20), p = rock.attributes.position;                                                                       // the cast ground: one rough mound, not separate stones
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 7 + z * 5) * Math.sin(z * 11 - x * 4) * 0.5 + Math.sin(x * 17 + z * 13) * 0.25; p.setXYZ(i, x * 0.85 * (1 + n * 0.09), Math.max(0, y) * 0.14 * (1 + n * 0.8) - 0.02, z * 1.75 * (1 + n * 0.05) - 0.05); }
  rock.computeVertexNormals(); out.push(paint(rock, D));
  return out;
}
// [x, z, turn]; low pink granite plinths
export function lotteHorses(spots) {
  const g = new THREE.Group(), stone = [];
  for (const [x, z, ry] of spots) stone.push(box(2.3, 0.5, 4.3, 0xd9a893, x, 0.36, z, ry), box(2.5, 0.1, 4.5, 0xecc7b4, x, 0.64, z, ry));
  g.add(mesh(merge(stone), std({ roughness: 0.75 })), farCopy(instances(merge(horseGeometry()), std({ roughness: 0.36, metalness: 0.62 }), spots.map(([x, z, ry]) => ({ x, y: 0.7, z, ry })))));
  return g;
}

// clipped hedges: runs of [x0, z0, x1, z1, height]; a dark core with a leafy coat, so the edge is never a plain box
export function hedges(runs, seed = 5) {
  const g = new THREE.Group(), core = [], coat = [], r = rng(seed);
  for (const [x0, z0, x1, z1, h = 0.95] of runs) {
    const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.4));
    core.push(box(0.5, h * 0.66, L, 0x3f7a2c, (x0 + x1) / 2, h * 0.33 + 0.1, (z0 + z1) / 2, ry));
    for (let i = 0; i <= n; i++) { const t = i / n; coat.push({ x: x0 + (x1 - x0) * t, y: 0.08 + (h - 0.95) * 0.5, z: z0 + (z1 - z0) * t, ry: r() * 6.3, s: 0.8 + r() * 0.06 }); }
  }
  g.add(mesh(merge(core), std({ roughness: 1 })), farCopy(instances(shrub(seed + 300, [0x2f6f2a, 0x3a7f30, 0x4c923a]), leafMaterial, coat, false)));
  return g;
}

// flags on tapered poles with a stone foot, the cloth in soft folds
export function flags(list) {
  const g = new THREE.Group(), pole = [], cloth = [], foot = [];
  list.forEach(([x, z, color], i) => {
    foot.push(cyl(0.28, 0.34, 0.3, 0xd8c3b0, x, 0.3, z, 14)); pole.push(cyl(0.035, 0.07, 8, 0xd7dadc, x, 4.4, z, 10), ball(0.1, 0xe3c46a, x, 8.45, z, 2));
    const p = new THREE.PlaneGeometry(2.1, 1.35, 16, 5), a = p.attributes.position;
    for (let k = 0; k < a.count; k++) { const u = (a.getX(k) + 1.05) / 2.1, v = a.getY(k); a.setXYZ(k, x + Math.sin(u * 8 + i * 1.3 + v * 0.7) * 0.16 * u, 7.55 + v * (1 - 0.12 * u) - 0.5 * u * u, z + 0.05 + u * 1.85); }
    p.computeVertexNormals(); p.deleteAttribute('uv'); cloth.push(paint(p, color));
  });
  g.add(mesh(merge(foot), std()), mesh(merge(pole), std({ roughness: 0.35, metalness: 0.6 })), mesh(merge(cloth), std({ roughness: 0.85, side: THREE.DoubleSide })));
  return g;
}

// trimmed trees in blue glazed pots
export function pottedTrees(spots) {
  const g = new THREE.Group(), pot = [], wood = [], pads = [];
  for (const [x, z] of spots) {
    pot.push(paint(new THREE.LatheGeometry([[0.36, 0], [0.42, 0.05], [0.6, 0.42], [0.62, 0.66], [0.55, 0.78], [0.66, 0.86], [0.66, 0.94], [0.54, 0.94], [0.5, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)), 24).translate(x, 0.2, z), 0x2f62a4), box(1.5, 0.1, 1.5, 0xd8c3b0, x, 0.18, z));
    wood.push(cyl(0.5, 0.5, 0.04, 0x3e2f20, x, 1.02, z, 18), limb([[x, 1, z], [x + 0.12, 1.6, z + 0.1], [x - 0.08, 2.2, z - 0.05], [x + 0.04, 2.9, z]], [0.11, 0.09, 0.07, 0.03], 0x6a5038, 1, 8));
    for (const [dx, dy, dz, s] of [[0.42, 1.35, 0.2, 0.62], [-0.42, 1.6, -0.2, 0.62], [0.3, 1.95, -0.28, 0.55], [-0.25, 2.2, 0.26, 0.52], [0.03, 2.55, 0, 0.58]]) { wood.push(rod(v3(x, dy + 0.2, z), v3(x + dx, dy + 0.35, z + dz), 0.035, 0.02, 0x6a5038, 5)); pads.push({ x: x + dx, y: dy, z: z + dz, ry: dy * 5, s }); }
  }
  pot.forEach((p) => p.deleteAttribute('uv')); wood.forEach((p) => p.deleteAttribute('uv'));
  g.add(mesh(merge(pot), std({ roughness: 0.18, metalness: 0.05 })), mesh(merge(wood), std({ roughness: 0.9 })), instances(shrub(417, [0x2f6f2a, 0x3f8a32, 0x55993a]), leafMaterial, pads, false));
  return g;
}

// one flat ring of paving, cut into wedges by thin joints
export function ringPave(cx, cz, r0, r1, y, n, colors) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(paint(new THREE.RingGeometry(r0, r1, 3, 1, (i / n) * Math.PI * 2, (Math.PI * 2) / n - 0.006).rotateX(-Math.PI / 2).translate(cx, y, cz), colors[i % colors.length]));
  return out;
}
// a round kerb, open where skip(angle) says so
export function ringKerb(cx, cz, r, y, color, skip = () => false, n = 96) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; if (!skip(a)) out.push(box(0.25, 0.2, (Math.PI * 2 * r) / n + 0.02, color, cx + r * Math.cos(a), y, cz + r * Math.sin(a), -a)); }
  return out;
}
