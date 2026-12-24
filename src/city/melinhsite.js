// The block beside Công trường Mê Linh between Hai Bà Trưng, Đông Du and Thi Sách streets. Google's satellite view (2026) shows one wide low
// building under a grey standing-seam metal roof on the northern two thirds, with a food market on the Hai Bà Trưng side, and open ground with
// grass and trees at the point by the square. (It was an empty yard behind a tall printed hoarding here, after a Street View of June 2024.)
// Guesses: the height, the shop fronts apart from the market, and the little park at the point (the OSM map calls it a park).
import * as THREE from 'three';
import { box, cyl, merge, mesh, canvasTexture, rng, inside, instances } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { prism, sides } from './squareBack.js';
import { turf, coping, beds, bench, slabPath, lotusBowl } from './underBridge.js';
import { plant, shadeTree, shrub, leafMaterial } from './plants.js';

export const MELINH_LOT = [[-411, 321], [-469, 381], [-381, 459], [-364, 449]];
export const inMelinhLot = (x, z, pad = 0) => inside(MELINH_LOT, x, z) || (pad > 0 && MELINH_LOT.some((p, i) => {
  const q = MELINH_LOT[(i + 1) % 4], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) < pad;
}));

export const MARKET = [[-412.5, 326.5], [-463.6, 380], [-411.2, 426], [-388.8, 391.5]];
const PARK = [[-406.6, 430.2], [-384.6, 396.6], [-368, 446.6], [-380.6, 453.4]];
const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };

export function melinhSite() {
  const g = new THREE.Group(); g.name = 'melinhSite';
  const wall = [], frame = [], pane = [], lit = [], roof = [], stone = [], wood = [], iron = [], green = [], goods = [], r = rng(8123), H = 9.6;
  // the ground of the whole lot: pale granite, a little above the street paving
  g.add(mesh(prism(MELINH_LOT, 0, 0.09, 0xbdb5a7), MAT.stone(), false));
  // ---- the low building: two floors, dark frames and wide glass, a pale band with the shop names, plants along the upper edge ----
  wall.push(prism(MARKET, 0, H, 0xd9d6cd));
  sides(MARKET, ({ i, L, put, at, ry }) => {
    const n = Math.round(L / 5.8), w = L / n;
    put(wall, L + 0.5, 0.95, 0.5, 0xf0eee7, L / 2, 4.35, 0.3); put(frame, L + 0.7, 0.5, 0.7, 0x4a5156, L / 2, H + 0.05, 0.3); put(stone, L, 0.42, 0.3, 0x6e6a62, L / 2, 0.24, 0.2);
    for (let k = 0; k <= n; k++) put(wall, 0.7, H, 0.62, 0x8f9391, k * w, H / 2, 0.24);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * w, door = k % 3 === 1;
      put(lit, w - 0.8, 3.3, 0.08, 0x8c7c60, u, 2.1, 0.06);
      for (let o = 0; o <= 4; o++) put(frame, 0.07, 3.4, 0.12, 0x23282b, u + (o - 2) * (w - 0.84) / 4, 2.1, 0.12);
      put(frame, w - 0.7, 0.07, 0.12, 0x23282b, u, 2.75, 0.12);
      if (door) { put(frame, 2.5, 0.1, 1.5, 0x23282b, u, 3.1, 0.9); put(stone, 2.8, 0.1, 1.4, 0xcfc8ba, u, 0.14, 0.9); }
      else {   // shelves with goods just behind the glass, a planter outside
        for (const y of [0.95, 1.4, 1.85, 2.3]) put(frame, w - 0.9, 0.035, 0.06, 0x4a3a2a, u, y - 0.02, 0.1); for (const y of [0.95, 1.4, 1.85, 2.3]) for (let o = -w / 2 + 0.75; o < w / 2 - 0.6; o += 0.3) if (r() < 0.86) put(goods, r.range(0.12, 0.26), r.range(0.16, 0.3), 0.04, r.pick([0x84402f, 0x3b5a48, 0x9c7a3c, 0xb3a88e, 0x5f3f2a, 0x55703a]), u + o, y + 0.12, 0.1);
        for (let o = 0; o < 8; o++) { const [ax, az] = at(u + (o - 3.5) * (w - 1) / 8, 0.95), m = box((w - 1) / 8, 0.05, 1.5, [k % 2 ? 0x2f6b4f : 0xb5452f, 0xf4ecda][o % 2]); frame.push(m.rotateX(0.36 * (Math.cos(ry) * (at(0, 1)[1] - at(0, 0)[1]) + Math.sin(ry) * (at(0, 1)[0] - at(0, 0)[0]) > 0 ? 1 : -1)).rotateY(ry).translate(ax, 3.62, az)); }
        put(stone, w - 1.8, 0.5, 0.6, 0x3a4043, u, 0.32, 0.75); for (let o = -(w - 2.4) / 2; o < (w - 2.2) / 2; o += 0.55) { const [x, z] = at(u + o, 0.75); green.push({ x, y: 0.5, z, ry: r() * 6, s: 0.55 + r() * 0.12 }); }
      }
      put(r() < 0.4 ? lit : pane, w - 1.0, 3.2, 0.08, 0x54707e, u, 6.95, 0.06);
      for (let o = 0; o < 9; o++) put(frame, 0.09, 3.5, 0.34, 0xb9aa8c, u + (o - 4) * (w - 1.2) / 8, 6.95, 0.26);   // thin timber-coloured fins
    }
    if (i !== 1) return;
    // the food market's name on the Hai Bà Trưng side
    const map = canvasTexture(1024, 96, (c, W, h) => { c.fillStyle = '#17201c'; c.fillRect(0, 0, W, h); c.strokeStyle = '#f4f1e8'; c.lineWidth = 5; c.beginPath(); c.moveTo(70, 14); c.lineTo(104, 48); c.lineTo(70, 82); c.lineTo(36, 48); c.closePath(); c.stroke(); c.fillStyle = '#f4f1e8'; c.font = '700 56px "Helvetica Neue", Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText('ANNAM GOURMET MARKET', 136, 51); }, { repeat: false });
    const m = glowAtNight(new THREE.MeshStandardMaterial({ map, emissiveMap: map, roughness: 0.5 }), 0xffffff, 0.8);
    for (const u of [L * 0.22, L * 0.72]) { const [x, z] = at(u, 0.58), b = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.8), m); b.position.set(x, 4.35, z); b.rotation.y = ry; if (Math.cos(ry) * 0 + (z - at(u, 0)[1]) * Math.cos(ry) + (x - at(u, 0)[0]) * Math.sin(ry) < 0) b.rotation.y += Math.PI; g.add(b); }
  });
  // the metal roof: seams running down from Đông Du to the point, five wide gutters across, vents
  roof.push(prism(MARKET, H, 0.35, 0x9aa1a4));
  const ex = [52.4, 46], el = Math.hypot(...ex), ux = ex[0] / el, uz = ex[1] / el, span = (px, pz, dx, dz) => { const hit = []; MARKET.forEach(([ax, az], k) => { const [bx, bz] = MARKET[(k + 1) % 4], ex2 = bx - ax, ez2 = bz - az, D = dx * ez2 - dz * ex2; if (Math.abs(D) < 1e-6) return; const t = ((ax - px) * ez2 - (az - pz) * ex2) / D, s = ((ax - px) * dz - (az - pz) * dx) / D; if (s >= 0 && s <= 1) hit.push(t); }); return hit.length > 1 ? [Math.min(...hit), Math.max(...hit)] : null; };
  const run = (px, pz, dx, dz, w, h, c, y) => { const s = span(px, pz, dx, dz); if (!s || s[1] - s[0] < 3) return; const a = s[0] + 0.8, b = s[1] - 0.8, m = (a + b) / 2; roof.push(box(b - a, h, w, c, px + dx * m, y, pz + dz * m, Math.atan2(-dz, dx))); };
  for (let s = -80; s < 80; s += 1.25) run(-418 - uz * s, 380 + ux * s, ux, uz, 0.09, 0.14, 0xb4babc, H + 0.42);
  for (let s = -40; s < 46; s += 12) run(-418 + ux * s, 380 + uz * s, -uz, ux, 0.9, 0.1, 0x6f777b, H + 0.42);
  for (let k = 0; k < 9; k++) { const x = -424 + (k % 3) * 9 - Math.floor(k / 3) * 8, z = 366 + (k % 3) * 8 + Math.floor(k / 3) * 9; if (inside(MARKET, x, z)) roof.push(cyl(0.55, 0.7, 0.9, 0xc4c9ca, x, H + 0.8, z, 16), cyl(0.8, 0.2, 0.3, 0xd6dadb, x, H + 1.4, z, 16)); }

  // ---- the little park at the point ----
  g.add(turf(PARK, 0.24, 0x5c8a3a)); coping(PARK, 0.24, stone);
  const path = slabPath([[-398.6, 420], [-388, 424], [-380, 430], [-374.2, 440], [-373, 450]], 0.27, stone, { w: 1.7, seed: 12 }), far = (x, z) => path.every(([px, pz]) => Math.hypot(px - x, pz - z) > 1.5) && Math.hypot(x + 385, z - 417) > 3.6;
  g.add(beds(PARK, 0.26, { seed: 41, free: far, colours: [0xffffff, 0xef6a50, 0xf2b13c], drift: 0.62 }));
  stone.push(cyl(3.1, 3.1, 0.1, 0xcfc6b5, -385, 0.27, 417, 40)); g.add(lotusBowl(-385, 0.3, 417, 1.6));
  bench(-389.6, 0.24, 412.6, 0.8, wood, iron, 2.2); bench(-381, 0.24, 421.6, 3.9, wood, iron, 2.2); bench(-377.2, 0.24, 440.6, 0.3, wood, iron, 2.2);
  g.add(plant(shadeTree(96, [0x4a9a20, 0x5aa824]), [{ x: -396.4, y: 0.2, z: 427.4, ry: 1, s: 0.95 }, { x: -385.6, y: 0.2, z: 404.6, ry: 2.4, s: 0.95 }, { x: -377.8, y: 0.2, z: 424, ry: 4, s: 0.86 }, { x: -385, y: 0.2, z: 441.6, ry: 5, s: 0.95 }]));

  g.add(mesh(merge(wall.map(clean)), std({ roughness: 0.75 })), mesh(merge(frame.map(clean)), std({ roughness: 0.5, metalness: 0.2 })), mesh(merge(roof.map(clean)), std({ roughness: 0.42, metalness: 0.45 })),
    mesh(merge(pane.map(clean)), std({ roughness: 0.14, metalness: 0.5, envMapIntensity: 1.4 })), mesh(merge(lit.map(clean)), glowAtNight(std({ roughness: 0.25 }), 0xffcf8c, 0.55)), mesh(merge(goods.map(clean)), glowAtNight(std(), 0xffd9a0, 0.18), false),
    mesh(merge(stone.map(clean)), MAT.stone()), mesh(merge(wood.map(clean)), MAT.agedWood()), mesh(merge(iron.map(clean)), std({ roughness: 0.45, metalness: 0.5 })), instances(shrub(616, [0x2f6d24, 0x4a8c30]), leafMaterial, green, false));
  return g;
}
