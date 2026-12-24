// Two buildings on Hàm Nghi near the river: a cream concrete slab with three window bays, and Empire Tower with its round glazed corner bay, dome and
// dark stone gate. Rebuilt from the published site on 2026-12-24 after the original file was lost; the reference photos used are not known.
import * as THREE from 'three';
import { kit, solid, front, clean, roofDress, tuft, stand, board } from './cornerHotels.js';
import { rng, box, inside, paint, cyl, v3, rod, ball } from './kit.js';
import { shopPane } from './melinhsquare.js';
import { arch } from './melinhhotels.js';

export const SLAB = [[-488, 959.5], [-470.5, 959.5], [-470.7, 992], [-488, 992]];
export function hamNghiSlab() {
  let e = new THREE.Group(), t = kit(), n = 6.4, r = 3.45, i = 49.2, a = 0xeceae3, o = 0xdedcd3, s = 0xc4c3ba, c = rng(539);
  e.name = 'hamNghiSlab';
  t.stone.push(solid(SLAB, 5.8, i, a), solid([[-488, 962], [-470.5, 962], [-470.7, 989.5], [-488, 989.5]], 0, 5.8, o));
  SLAB.forEach((e, l) => {
    let u = front(e, SLAB[(l + 1) % 4]), d = u.L, f = d / 2;
    if (t.stone.push(u.sweep([[0.05, i], [0.05, 50.3], [-0.3, 50.3], [-0.3, i]], 0, d, a)), d > 25) {
      for (let e = 0; e <= 12; e++) t.stone.push(u.band(n + e * r, 0.07, 0.05, 0, d, s));
      for (let e = 0; e < 12; e++) for (let i of [2.4, 5.2, d - 5.2, d - 2.4]) t.window(u, i, n + (e + 0.5) * r, 1.1, 1.5);
      return;
    }
    let p = 1.1, m = 0.8, h = (d - 2 * p - 2 * m) / 3;
    for (let e of [p / 2, d - p / 2]) t.add(u, e, [box(p, 50.3, 1.3, a, 0, 25.15, -0.05)]);
    for (let e of [p + h + m / 2, d - p - h - m / 2]) t.add(u, e, [box(m, i, 0.95, o, 0, i / 2, -0.05), box(0.96, 0.5, 1.1, 0xb9b3a4, 0, 0.25, -0.05)]);
    t.add(u, f, [
      box(d, 1.1, 1, a, 0, 6.3, 0),
      box(d - 2 * p, 0.12, 1.12, 0x8a6a48, 0, 5.68, 0),
      box(d, 1.8, 1.15, a, 0, 48.6, 0),
      box(d - 2 * p, 0.16, 2.2, 0xcfc8b8, 0, 0.08, -1)
    ]);
    t.glow.push(clean(u.put(f, box(d - 2 * p, 0.06, 0.12, 0xffe2b0, 0, 5.58, 0.3))));
    for (let e = 0; e < 3; e++) {
      let n = p + h / 2 + e * (h + m);
      for (let e = 0; e < 12; e++) {
        let i = 6.85 + e * r;
        (c() < 0.42 ? t.room : t.pane).push(clean(u.put(n, box(h, r, 0.06, 0x6f8a96, 0, i + r / 2, 0.05))));
        t.add(u, n, [box(h, 0.42, 0.12, 0xd9dcd8, 0, i + 0.2, 0.1), box(h, 0.06, 0.1, 0xc9d0d2, 0, i + 1.25, 0.11)]);
      }
      t.add(u, n, [-0.375, -0.125, 0.125, 0.375].map((e) => box(0.08, 41.2, 0.16, 0xd3d9da, e * h, 27.8 - 0.4, 0.14)), t.iron);
      t.shop.push(u.put(n, shopPane(h - 0.1, 4.4, 0, 2.5, -2.42, e * 4 + 1 + l)));
      t.add(u, n, [-0.5, -0.17, 0.17, 0.5].map((e) => box(0.08, 4.6, 0.12, 0x3a3f42, e * (h - 0.1), 2.5, -2.38)).concat([box(h, 0.1, 0.12, 0x3a3f42, 0, 3.1, -2.38)]), t.iron);
    }
  });
  let l = [[-484.5, 968], [-474, 968], [-474, 980], [-484.5, 980]], u = [[-487.4, 960.2], [-471.1, 960.2], [-471.3, 991.4], [-487.4, 991.4]];
  t.stone.push(solid(l, i, 52.8, o), solid([[-485, 967.5], [-473.5, 967.5], [-473.5, 980.5], [-485, 980.5]], 52.8, 53.1, a));
  for (let e = 0; e < 7; e++) t.stone.push(clean(box(8, 0.14, 0.3, s, -479.2, 49.9 + e * 0.4, 980.1, 0, 0.5)));
  for (let [e, n] of [[-482, 8], [-476.5, 6]]) t.iron.push(clean(new THREE.CylinderGeometry(0.05, 0.1, n, 8).translate(e, 53.1 + n / 2, 974)));
  t.iron.forEach((e) => {
    e.attributes.color || e.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(e.attributes.position.count * 3).fill(0.75), 3));
  });
  e.add(...t.meshes(0xffffff, 0.13, 40, 0.5), roofDress(u, i, (e, t) => !inside([[-486.5, 966], [-472, 966], [-472, 982], [-486.5, 982]], e, t), 539));
  return e;
}
export const EMPIRE = [[-501.7, 974.4], [-489.4, 974.6], [-490, 991.5], [-502.4, 991.1]];
export function hamNghiEmpire() {
  let e = new THREE.Group(), t = kit(), n = rng(197);
  e.name = 'hamNghiEmpire';
  let r = 3.35, i = 51.2, a = 0xd6d0c2, o = 0xe4dfd2, s = 0xbdb6a6, c = 0x45403c, l = 0x2e2a28, u = [0x2f8b86, 0x3b9a92, 0x277a7a, 0x46a39a], d = 0x1f5e5c, f = 0xb08d57, p = () => n() < 0.4 ? t.room : t.pane, m = () => u[Math.floor(n() * 4)];
  t.stone.push(solid(EMPIRE, 0, i, a));
  EMPIRE.forEach((n, u) => {
    let h = front(n, EMPIRE[(u + 1) % 4]), g = h.L, _ = g / 2;
    if (t.stone.push(h.sweep([[0.02, 50.7], [0.4, 50.95], [0.4, 51.35], [0.16, 51.4], [0.16, 52.3], [-0.25, 52.3], [-0.25, i]], 0, g, o)), u !== 2) {
      for (let e = 0; e <= 12; e++) t.stone.push(h.band(11 + e * r - 0.08, 0.14, 0.07, 0, g, s));
      let e = u === 0 ? [2.2, 4.8, g - 4.8, g - 2.2] : [2.6, 4.6, _ - 1, _ + 1, g - 4.6, g - 2.6];
      for (let n = -2; n < 12; n++) for (let i of e) t.window(h, i, 11 + (n + 0.52) * r, 1.05, 1.55);
      t.stone.push(h.band(0, 1.1, 0.12, 0, g, c));
      return;
    }
    let v = -1.35, y = (e, n = t.stone) => n.push(clean(h.put(_, e))), b = (e, t, n, r, i, a, o) => paint(new THREE.CylinderGeometry(e, e, n - t, a, 1, true, r, i - r).translate(0, (t + n) / 2, v), o), x = (e, n, r, i, a) => {
      for (let o = 0; o < a; o++) {
        let s = r + o / a * (i - r), c = r + (o + 1) / a * (i - r);
        y(b(2.75, e + 0.75, n, s, c, 2, m()), p());
        y(b(2.77, e, e + 0.75, s, c, 2, d), t.pane);
        y(box(0.09, n - e, 0.14, 0xcfd6d4, Math.sin(s) * 2.79, (e + n) / 2, v + Math.cos(s) * 2.79, s), t.iron);
      }
      y(cyl(2.85, 2.85, 0.12, 0xd9dcd6, 0, e, v, 40));
    };
    for (let e = 0; e < 12; e++) x(11 + e * r, 11 + (e + 1) * r, -1.12, 1.12, 6);
    x(i, 54.3, -Math.PI, Math.PI, 16);
    x(54.3, 57.6, -Math.PI, Math.PI, 16);
    y(cyl(3.7, 3.1, 0.55, o, 0, 57.87, v, 48));
    y(cyl(3.8, 3.8, 0.22, o, 0, 58.25, v, 48));
    y(cyl(3.05, 3.25, 0.7, a, 0, 58.7, v, 48));
    y(cyl(3.17, 3.17, 0.1, 0xffe2b0, 0, 57.54, v, 40), t.glow);
    y(paint(new THREE.SphereGeometry(2.9, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1).translate(0, 59.02, v), 0x3c8f88));
    let S = (e, t) => v3(Math.sin(e) * 2.92 * Math.cos(t), 59.02 + 1.8104 * Math.sin(t), v + Math.cos(e) * 2.92 * Math.cos(t));
    for (let e = 0; e < 12; e++) for (let t = 0; t < 7; t++) y(rod(S(e * Math.PI / 6, t * 0.21), S(e * Math.PI / 6, (t + 1) * 0.21), 0.045, 0.045, o, 6));
    y(cyl(0.3, 0.42, 0.5, o, 0, 60.95, v, 16));
    y(ball(0.26, f, 0, 61.4, v, 2));
    y(cyl(0.03, 0.06, 3.2, 0xb9bec2, 0, 63, v, 8), t.iron);
    for (let e of [-1, 1]) {
      for (let [t, n, i, a] of [[2.95, 0.75, 1.15, 54.6], [3.95, 0.7, 0.8, 53.1], [5.75, 0.8, 0.45, 52.3]]) {
        y(box(n, a, i, o, e * t, a / 2, i / 2));
        y(box(n + 0.18, 0.22, i + 0.2, 0xefeade, e * t, a + 0.1, i / 2));
        y(box(n * 0.5, 0.5, i * 0.6, o, e * t, a + 0.4, i / 2));
        for (let a = 0; a < 12; a++) y(box(n + 0.02, 0.05, i + 0.02, s, e * t, 11 + a * r, i / 2));
      }
      for (let n = 0; n < 12; n++) {
        let i = 11 + n * r;
        y(box(1, 2.6, 0.08, m(), e * 4.82, i + 0.75 + 1.3, 0.1), p());
        y(box(1, 0.75, 0.1, d, e * 4.82, i + 0.37, 0.1), t.pane);
        y(box(0.98, 0.07, 0.16, 0xcfd6d4, e * 4.82, i + 0.75, 0.12), t.iron);
      }
    }
    y(arch(3.9, 8.7, 1.5, c, 0, 0.3, 0.05, 0.75));
    y(arch(4.1, 8.8, 0.2, l, 0, 0.3, 1.52, 0.3));
    for (let e of [-1, 1]) {
      y(box(0.95, 10.6, 1.75, c, e * 2.95, 5.3, 0.87));
      y(box(0.8, 9.4, 1.25, c, e * 3.8, 4.7, 0.62));
      y(box(1.15, 0.7, 1.95, l, e * 2.95, 0.35, 0.97));
      y(box(1.9, 8.4, 0.7, 0x57514b, e * 5.15, 4.2, 0.35));
    }
    y(box(7.1, 1.5, 1.6, c, 0, 10.15, 0.8));
    y(box(7.6, 0.28, 2, l, 0, 11.02, 0.95));
    y(box(0.7, 1.1, 0.3, 0x6b645c, 0, 8.95, 1.7));
    y(box(4.4, 9.2, 0.1, 0x33302d, 0, 4.9, 0.06));
    y(box(3.7, 0.07, 1, 0xffe2b0, 0, 5.15, 0.75), t.glow);
    for (let e = 0; e < 6; e++) y(box(0.6, 4.4, 0.05, e % 2 ? 0x9a6f45 : 0x8a613b, (e - 2.5) * 0.62, 2.6, 0.15), t.room);
    y(box(1.9, 1.05, 0.12, 0xe6dfd0, 0, 0.95, 0.2));
    y(box(1.9, 0.05, 0.14, 0xffe2b0, 0, 1.5, 0.2), t.glow);
    y(box(3.4, 0.05, 0.1, 0xffe2b0, 0, 4.6, 0.2), t.glow);
    y(box(3.6, 3.2, 0.06, m(), 0, 6.9, 0.2), t.room);
    for (let e of [-1.85, -0.92, 0, 0.92, 1.85]) y(box(0.09, 8, 0.12, f, e, 4.4, 0.3), t.iron);
    for (let e of [3.1, 5, 6.8]) y(box(3.7, 0.1, 0.14, f, 0, e, 0.3), t.iron);
    for (let e of [-0.14, 0.14]) y(cyl(0.03, 0.03, 1.3, 0xd9c08a, e, 1.5, 0.45, 8), t.iron);
    for (let e = 0; e < 3; e++) y(box(5.2 + e * 0.7, 0.15, 1.5 + e * 0.4, 0x8d867c, 0, 0.42 - e * 0.14, 1.9 + e * 0.12));
    for (let e of [-1, 1]) {
      y(box(0.22, 0.7, 0.2, f, e * 2.95, 3.7, 1.85), t.iron);
      y(box(0.16, 0.5, 0.22, 0xffe2b0, e * 2.95, 3.7, 1.9), t.glow);
      y(box(1.5, 0.6, 0.8, l, e * 4.9, 0.3, 1.5));
      for (let t = 0; t < 4; t++) y(tuft(0.55, 0.75, 0.6, [0x3f7a2f, 0x5a9a3a][t % 2], e * 4.9 + (t - 1.5) * 0.36, 0.92, 1.5));
    }
    e.add(stand(h, _, board(['EMPIRE TOWER'], 4.6, 0.62, '#e9d6a4', '#2e2a28'), 10.15, 1.63));
  });
  t.stone.push(solid([[-499.5, 976.5], [-492.5, 976.5], [-492.5, 983], [-499.5, 983]], i, 54.6, o), solid([[-499.8, 976.2], [-492.2, 976.2], [-492.2, 983.3], [-499.8, 983.3]], 54.6, 54.85, s));
  t.iron.forEach((e) => { e.attributes.color || paint(e, 0xc9d0d2); });
  e.add(...t.meshes(0xffffff, 0.12, 34, 0.45), roofDress([[-501, 975.2], [-490.2, 975.2], [-490.6, 986.5], [-501.4, 986.5]], i, (e, t) => !inside([[-500.5, 975.5], [-491.5, 975.5], [-491.5, 984], [-500.5, 984]], e, t), 197));
  return e;
}
