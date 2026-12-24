// Real upper floors for the ordinary mapped blocks that line Nguyễn Huệ, Đồng Khởi and Hàm Nghi. Their fronts were a flat painted picture.
// A thin wall covers the picture all round; the sides on the street get set-in windows with frames, sills, piers, floor bands and balconies,
// the other sides get plain windows. Painted, not mirror glass: these stand behind the river front (the owner's rule, 2026-12-23).
// Photos of Hàm Nghi seen on maisonoffice.vn and laodong.vn: long concrete balconies, tall ribbed piers, planters. Colours and layout are my own.
import * as THREE from 'three';
import { box, merge, mesh, rng } from './kit.js';
import { glowAtNight, floodlit } from './paint.js';
import { front, solid, clean } from './cornerHotels.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, ...o });
const WALLS = [[0xf4ead6, 0xfffaf0], [0xe9c9a6, 0xfaf1e0], [0xd3e0da, 0xf7f7ef], [0xf6f1e6, 0xddd3bf], [0xd9c2b4, 0xf6ecdf], [0xcbd8e0, 0xf8f8f4], [0xeed9a4, 0xfdf7e4]];
const SHUT = [0x5d8a86, 0x7c9a6a, 0xa8654a, 0x5b7896];
const G = 3.65;
export function upperFronts(list, seen) {
  const g = new THREE.Group(), wall = [], trim = [], iron = [], dark = [], lit = [], green = [], r = rng(4711); g.name = 'upperFronts';
  list.forEach(({ ring, height }, id) => {
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const A = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
    let R = ring.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return [x + (x - cx) / d * 0.24, z + (z - cz) / d * 0.24]; }); if (A < 0) R = R.reverse();
    const top = height - 0.6, n = Math.max(1, Math.round((top - G) / 3.4)), f = (top - G) / n, [c, t] = WALLS[(id * 3 + 1) % WALLS.length], kind = id % 3;
    if (top < G + 2.5) return;
    wall.push(solid(R, G, top, c));
    R.forEach((a, i) => {
      const b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2.6) return;
      const F = front(a, b), m = Math.max(1, Math.round(L / 3.9)), w = L / m, street = seen(a, b), add = (s, l, into = trim) => l.forEach((o) => into.push(clean(F.put(s, o))));
      if (street) {
        for (let k = 0; k <= n; k++) trim.push(F.band(G + k * f - 0.12, 0.24, k === n ? 0.5 : 0.16, 0, L, t));
        if (kind !== 1) for (let j = 0; j <= m; j++) add(Math.min(L - 0.2, Math.max(0.2, j * w)), [box(kind ? 0.34 : 0.5, top - G, kind ? 0.5 : 0.24, kind ? t : c, 0, (top + G) / 2, 0.1)]);
      }
      if (!street && L > 8) {
        for (let k = 0; k <= n; k++) trim.push(F.band(G + k * f - 0.08, 0.16, 0.1, 0, L, t));
        for (const s of [0.35, L - 0.35]) add(s, [box(0.7, top, 0.3, t, 0, top / 2, 0.12)]);
        for (let j = 0; j < m; j++) { const s = (j + 0.5) * w, W = w - 1.1; if (j % 3 === 1) { add(s, [box(1.3, 2.4, 0.1, 0x5a4030, 0, 1.2, 0.3), box(1.6, 0.14, 0.7, t, 0, 2.62, 0.5)]); lit.push(clean(F.put(s, new THREE.PlaneGeometry(0.9, 0.5).translate(0, 2.05, 0.36)))); } else { add(s, [box(W, 2.6, 0.1, [0x7f9aa3, 0xa9b3a0, 0xc4a98a][(id + j) % 3], 0, 1.35, 0.3), box(W + 0.2, 0.2, 0.2, t, 0, 2.76, 0.34)]); for (let y = 0.3; y < 2.6; y += 0.3) iron.push(clean(F.put(s, box(W, 0.03, 0.03, 0x55605f, 0, y, 0.36)))); } }
      }
      for (let k = 0; k < n; k++) {
        const y = G + (k + 0.5) * f, balcony = street && (kind === 1 || (kind === 0 && k % 2 === 0)), h = balcony ? 2.35 : 1.7, W = Math.min(2.3, w - 1.0);
        if (balcony) { trim.push(F.band(y - f / 2 - 0.02, 0.2, 1.05, 0.25, L - 0.25, t)); { const Y = y - f / 2 + 1.05; iron.push(F.sweep([[0.97, Y], [1.03, Y], [1.03, Y + 0.06], [0.97, Y + 0.06], [0.97, Y]], 0.3, L - 0.3, 0x39423f)); } }
        for (let j = 0; j < m; j++) {
          const s = (j + 0.5) * w; if (W < 0.8) continue;
          if (!street) { (r() < 0.3 ? lit : dark).push(clean(F.put(s, new THREE.PlaneGeometry(1.5, 1.6).translate(0, y, 0.03)))); add(s, [box(1.8, 0.12, 0.24, t, 0, y - 0.88, 0.1), box(1.75, 0.1, 0.16, t, 0, y + 0.86, 0.07)]); if (L > 8 && r() < 0.75) add(s, [-1.12, 1.12].map((u) => box(0.62, 1.6, 0.08, SHUT[id % 4], u, y, 0.06))); continue; }
          const at = y - (balcony ? 0.2 : 0);
          (r() < 0.42 ? lit : dark).push(clean(F.put(s, new THREE.PlaneGeometry(W, h).translate(0, at, 0.03))));
          add(s, [box(0.12, h + 0.16, 0.16, t, -W / 2, at, 0.06), box(0.12, h + 0.16, 0.16, t, W / 2, at, 0.06), box(W + 0.24, 0.12, 0.2, t, 0, at + h / 2, 0.07), box(0.07, h, 0.1, t, 0, at, 0.05)]);
          if (balcony) {
            for (let u = 0; u < 6; u++) iron.push(clean(F.put(s, box(0.035, 0.95, 0.035, 0x39423f, (u - 2.5) * w / 6, y - f / 2 + 0.62, 1.0))));
            if (r() < 0.3) { add(s, [box(1.1, 0.28, 0.3, 0xa5674a, 0, y - f / 2 + 0.33, 0.78)]); for (const u of [-0.32, 0, 0.32]) green.push(clean(F.put(s + u, new THREE.IcosahedronGeometry(0.27 + r() * 0.08, 1).translate(0, y - f / 2 + 0.66, 0.78)))); }
          } else add(s, [box(W + 0.4, 0.14, 0.34, t, 0, at - h / 2 - 0.05, 0.14), ...(kind === 2 && r() < 0.5 ? [box(W + 0.3, 0.09, 0.62, t, 0, at + h / 2 + 0.2, 0.3)] : [])]);
        }
      }
    });
  });
  const put = (l, m, shadow) => { if (l.length) g.add(mesh(merge(l), m, shadow)); };
  const plainPane = (l, color, night) => { if (l.length) { l.forEach((p) => p.deleteAttribute('color')); g.add(new THREE.Mesh(merge(l), night ?? new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.1 }))); } };
  put(wall, floodlit(std(), 0xffbe80, 0.42, 26, 0.4)); put(trim, floodlit(std(), 0xffcf96, 0.5, 26, 0.5)); put(iron, std({ roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), false);
  if (green.length) { green.forEach((p) => p.deleteAttribute('color')); g.add(new THREE.Mesh(merge(green), new THREE.MeshStandardMaterial({ color: 0x4f7d34, roughness: 0.9, flatShading: true }))); }
  plainPane(dark, 0x46667c); plainPane(lit, 0, glowAtNight(new THREE.MeshStandardMaterial({ color: 0x5b7484, roughness: 0.25, metalness: 0.1 }), 0xffc27a, 0.8));
  return g;
}
