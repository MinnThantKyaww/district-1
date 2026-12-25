// The white sightseeing boats at Pier 3 and Pier 2, after photos of the dinner boats that leave from Bạch Đằng: a flared hull with a raked bow and a
// navy band, a glazed saloon, an open upper deck under a white awning, rails all round and strings of bulbs from the mast. No operator name.
// Local frame: bow +z, water at y 0, about 32 m long and 6.6 m wide.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, mesh, instances, festoon, paint } from './kit.js';
import { soft } from './shape3d.js';
import { glowAtNight } from './paint.js';

const WHITE = 0xf6f5f0, NAVY = 0x1f3552, TEAK = 0xb98a5a, STEEL = 0xd5dade, WARM = 0xffc684;
const STERN = -14, BOW = 18;
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const half = (z) => z < -9 ? 2.95 + 0.35 * Math.sin((z - STERN) / 5 * Math.PI / 2) : z < 5 ? 3.3 : 3.3 * Math.max(0, 1 - ((z - 5) / 13) ** 2.1);   // half width at deck level
const sheer = (z) => 1.35 + (z > 4 ? 0.95 * ((z - 4) / 14) ** 1.7 : 0);   // the deck line sweeps up to the bow

// the shell: rings of [how far down 0..1, share of the width, colour]; the bow leans forward and the sides flare out
function shell() {
  const rings = [[0, 1.02, WHITE], [0.3, 1, WHITE], [0.3, 1.005, NAVY], [0.42, 0.985, NAVY], [0.42, 0.98, WHITE], [0.72, 0.93, WHITE], [0.72, 0.93, 0x8d2f28], [1, 0.72, 0x8d2f28]];
  const zs = []; for (let z = STERN; z <= BOW + 0.01; z += z < 4 ? 2 : 0.5) zs.push(z);
  const parts = [], low = -0.6;
  for (const s of [-1, 1]) for (let r = 0; r < rings.length - 1; r += 1) {
    const [d0, k0, c] = rings[r], [d1, k1, c1] = rings[r + 1]; if (c !== c1) continue;
    const pos = [], idx = [];
    zs.forEach((z, i) => {
      const t = Math.max(0, (z - 4) / 14);
      for (const [d, k] of [[d0, k0], [d1, k1]]) pos.push(s * half(z) * (1 - (1 - k) * (1 + t * 1.6)), sheer(z) + 0.32 + (low - sheer(z) - 0.32) * d, z - 3.4 * d * t * t);
      if (i) { const a = i * 2 - 2; idx.push(...(s > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2])); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); parts.push(paint(g, c));
  }
  parts.push(box(5.9, 1.75, 0.12, WHITE, 0, 0.8, STERN), box(5.8, 0.22, 0.14, NAVY, 0, 0.88, STERN - 0.01), box(5.2, 0.6, 0.12, 0x8d2f28, 0, -0.3, STERN));
  return parts;
}
// a deck plate following the hull between two stations, set in from the side, with a rounded front end
function plate(z0, z1, inset, y, h, color, round = 1.6) {
  const w = (z) => Math.max(0.02, (half(z) - inset) * (round && z > z1 - round ? Math.sqrt(Math.max(0, 1 - ((z - z1 + round) / round) ** 2)) * 0.55 + 0.45 : 1));
  const s = new THREE.Shape(), zs = []; for (let z = z0; z < z1; z += 0.5) zs.push(z); zs.push(z1);
  zs.forEach((z, i) => (i ? s.lineTo(w(z), z) : s.moveTo(w(z), z))); zs.reverse().forEach((z) => s.lineTo(-w(z), z)); s.closePath();
  return { geo: paint(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + h, 0), color), edge: w };
}
function rails(parts, w, z0, z1, y, top = 1.0, ends = true, lift = () => 0) {
  const at = (s, z, h) => v3(s * (w(z) - 0.08), y + lift(z) + h, z), n = Math.round((z1 - z0) / 1.25);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
    const z = z0 + (z1 - z0) * i / n, q = z0 + (z1 - z0) * (i + 1) / n;
    parts.push(rod(at(s, z, 0), at(s, z, top), 0.022, 0.022, WHITE, 5));
    if (i < n) { parts.push(rod(at(s, z, top), at(s, q, top), 0.035, 0.035, TEAK, 6)); for (const h of [0.3, 0.55, 0.78]) parts.push(rod(at(s, z, h), at(s, q, h), 0.012, 0.012, WHITE, 4)); }
  }
  if (ends) for (const z of [z0, z1]) { parts.push(rod(at(-1, z, top), at(1, z, top), 0.035, 0.035, TEAK, 6)); for (const h of [0.3, 0.55, 0.78]) parts.push(rod(at(-1, z, h), at(1, z, h), 0.012, 0.012, WHITE, 4)); }
}
let made;
export function cruiseBoat() {
  if (made) return made.clone();
  const g = new THREE.Group(), body = shell(), warm = [], glass = [], lamps = [], cables = [], bulbs = [];
  // main deck in teak, the bulwark and the anchor gear at the bow
  body.push(plate(STERN, 6, 0.06, 1.3, 0.06, TEAK, 0).geo);
  for (let z = 6; z < 16.4; z += 0.4) body.push(box(Math.max(0.1, half(z + 0.4) * 2 - 0.16), 0.06, 0.41, TEAK, 0, sheer(z + 0.2), z + 0.2));
  rails(body, half, 6.5, 16.6, 0.3, 0.75, false, sheer);
  body.push(cyl(0.2, 0.24, 0.45, STEEL, 0, 2.05, 13.2, 14), cyl(0.3, 0.3, 0.1, STEEL, 0, 2.3, 13.2, 14));
  for (const z of [-12.8, 11.4]) for (const s of [-1, 1]) body.push(cyl(0.1, 0.13, 0.36, 0x565d64, s * (half(z) - 0.35), sheer(z) + 0.2, z, 10), cyl(0.16, 0.16, 0.06, 0x565d64, s * (half(z) - 0.35), sheer(z) + 0.39, z, 10));
  // the saloon: a low white wall, tall panes between slim posts, tables set for dinner inside
  const SX = 2.55, S0 = -10.5, S1 = 6, y0 = 1.36, y1 = 3.95;
  for (const s of [-1, 1]) {
    body.push(box(0.1, 0.55, S1 - S0, WHITE, s * SX, y0 + 0.28, (S0 + S1) / 2), box(0.12, 0.28, S1 - S0, WHITE, s * SX, y1 - 0.14, (S0 + S1) / 2), box(0.16, 0.05, S1 - S0, TEAK, s * SX, y0 + 0.57, (S0 + S1) / 2));
    for (let z = S0; z <= S1 + 0.01; z += 1.65) body.push(soft(0.13, y1 - y0, 0.13, 0.04, WHITE, s * SX, (y0 + y1) / 2, z));
    glass.push(box(0.03, 1.72, S1 - S0, 0xbfe0e8, s * SX, y0 + 1.44, (S0 + S1) / 2));
  }
  for (const z of [S0, S1]) { glass.push(box(SX * 2, 2.1, 0.03, 0xbfe0e8, 0, y0 + 1.2, z)); body.push(box(SX * 2, 0.3, 0.12, WHITE, 0, y1 - 0.15, z)); for (const x of [-SX, -0.75, 0.75, SX]) body.push(box(0.1, y1 - y0, 0.12, WHITE, x, (y0 + y1) / 2, z)); }
  const table = (x, y, z) => {
    warm.push(cyl(0.48, 0.48, 0.05, 0xffffff, x, y + 0.75, z, 18), cyl(0.49, 0.42, 0.26, 0xf3eee4, x, y + 0.62, z, 18), cyl(0.05, 0.05, 0.6, STEEL, x, y + 0.32, z, 8), cyl(0.22, 0.24, 0.04, STEEL, x, y + 0.03, z, 12), ball(0.06, 0xe8607c, x, y + 0.92, z, 1), cyl(0.03, 0.04, 0.12, 0xffffff, x, y + 0.83, z, 8));
    for (const s of [-1, 1]) warm.push(soft(0.42, 0.06, 0.42, 0.03, 0xc9a06a, x, y + 0.45, z + s * 0.78), soft(0.42, 0.5, 0.05, 0.03, 0xc9a06a, x, y + 0.74, z + s * 0.98), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => rod(v3(x + a * 0.17, y + 0.43, z + s * 0.78 + b * 0.17), v3(x + a * 0.19, y, z + s * 0.78 + b * 0.19), 0.016, 0.016, 0x8a6238, 5))));
  };
  for (const x of [-1.5, 1.5]) for (const z of [-8.6, -5.6, -2.6, 0.4, 3.4]) table(x, y0, z);
  warm.push(box(SX * 2 - 0.16, 0.05, S1 - S0 - 0.1, 0xfff4e2, 0, y1 - 0.03, (S0 + S1) / 2), box(1.1, 1.9, 0.12, 0xc89a62, -1.4, y0 + 0.95, S0 + 0.2), box(1.1, 1.9, 0.12, 0xc89a62, 1.4, y0 + 0.95, S0 + 0.2));   // ceiling and the timber screen aft
  for (const x of [-1.3, 1.3]) lamps.push(box(0.12, 0.04, 15, WARM, x, y1 - 0.06, -2.2));
  // the upper deck, its rail, the wheelhouse forward and the awning on slim posts
  const up = plate(-13.4, 8.6, 0.12, y1, 0.2, WHITE), Y = y1 + 0.2;
  body.push(up.geo, plate(-13.2, 8.4, 0.3, Y, 0.03, TEAK).geo);
  rails(body, (z) => Math.min(up.edge(z), half(z)), -13.2, 7.4, Y);
  for (const s of [-1, 1]) for (const z of [-13, -11.6]) body.push(rod(v3(s * 2.7, 1.3, z), v3(s * 2.7, y1, z), 0.06, 0.06, WHITE, 8));
  for (const s of [-1, 1]) lamps.push(box(0.05, 0.05, 18.5, WARM, s * 3.17, y1 - 0.03, -4), box(0.05, 0.05, 15.4, WARM, s * 2.66, Y + 2.48, -4.6));
  body.push(soft(3.0, 0.95, 2.3, 0.12, WHITE, 0, Y + 0.48, 5.2), soft(3.5, 0.16, 2.9, 0.07, WHITE, 0, Y + 2.35, 5.3), box(1.6, 0.5, 0.5, 0x3a4048, 0, Y + 1.1, 5.9));
  for (const x of [-1.42, 1.42]) for (const z of [4.15, 6.25]) body.push(rod(v3(x, Y + 0.9, z), v3(x * 0.98, Y + 2.3, z - 0.12), 0.05, 0.05, WHITE, 8));
  glass.push(box(2.8, 1.3, 0.03, 0x9cc9d6, 0, Y + 1.62, 6.25), box(0.03, 1.3, 2.0, 0x9cc9d6, -1.42, Y + 1.62, 5.2), box(0.03, 1.3, 2.0, 0x9cc9d6, 1.42, Y + 1.62, 5.2));
  warm.push(plate(-12.7, 3.3, 0.6, Y + 2.47, 0.03, 0xfff4e2, 0.9).geo);
  body.push(plate(-12.8, 3.4, 0.55, Y + 2.5, 0.12, WHITE, 0.9).geo, plate(-12.6, 3.2, 0.95, Y + 2.62, 0.09, 0xeef0ee, 0.9).geo);
  for (const s of [-1, 1]) for (const z of [-12.3, -8.6, -4.8, -1.0, 2.8]) body.push(rod(v3(s * 2.62, Y, z), v3(s * 2.62, Y + 2.5, z), 0.05, 0.05, WHITE, 8));
  for (const x of [-1.55, 1.55]) for (const z of [-10.6, -7.4, -4.2, -1.0]) table(x, Y + 0.03, z);
  // life rings, fenders, the mast with its strings of bulbs, the flag at the stern
  const ring = (x, y, z, ry) => { body.push(paint(new THREE.TorusGeometry(0.3, 0.075, 8, 20).rotateY(ry).translate(x, y, z), 0xf06a2c)); };
  for (const s of [-1, 1]) { for (const z of [-9, -2, 5]) ring(s * 3.24, Y + 0.55, z, Math.PI / 2); for (const z of [-8, -1, 5]) body.push(cyl(0.15, 0.15, 0.62, 0x2b3036, s * 3.44, 0.75, z, 12), rod(v3(s * 3.44, 1.05, z), v3(s * 3.36, 1.6, z), 0.015, 0.015, 0x2b3036, 4)); }
  const M = v3(0, Y + 6.2, 3.0);
  body.push(rod(v3(0, Y + 2.6, 3.0), M, 0.07, 0.04, WHITE, 8), box(1.5, 0.05, 0.12, WHITE, 0, Y + 4.6, 3.0), box(1.3, 0.16, 0.16, STEEL, 0, Y + 3.9, 3.1));
  festoon(cables, bulbs, M, v3(0, sheer(16.4) + 1.1, 16.6), 0.45, 0.75);
  festoon(cables, bulbs, M, v3(0, Y + 2.8, -12.6), 0.5, 0.75);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) festoon(cables, bulbs, v3(s * 2.78, Y + 2.42, -12.4 + i * 3.05), v3(s * 2.78, Y + 2.42, -9.35 + i * 3.05), 0.12, 0.6);
  body.push(rod(v3(0, Y + 0.9, -13.2), v3(0, Y + 3.0, -14.2), 0.03, 0.025, WHITE, 6));
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.092 : 0.24, a = Math.PI / 2 + i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  body.push(box(0.02, 0.8, 1.2, 0xda251d, 0, Y + 2.5, -14.75)); for (const s of [-1, 1]) body.push(paint(new THREE.ShapeGeometry(star).rotateY(s * Math.PI / 2).translate(s * 0.014, Y + 2.5, -14.75), 0xffdf1a));
  g.add(mesh(merge([...body, ...cables].map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })));
  g.add(mesh(merge(warm.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 0xe8a452, 0.6)));   // everything the lamps shine on
  const panes = new THREE.Mesh(merge(glass.map(clean)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.26, depthWrite: false })); g.add(panes);
  g.add(new THREE.Mesh(merge(lamps.map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true }), 0xffb560, 1.5)));
  g.add(instances(new THREE.IcosahedronGeometry(0.055, 1), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d6 }), 0xffc06a, 3.2), bulbs, false));
  // the saloon and the open deck catch the lamps: a soft warm wash on what stands under them
  const wash = new THREE.Mesh(merge([box(SX * 2 - 0.2, 0.02, 16, 0xffe0b8, 0, y0 + 0.02, -2.2), box(5.0, 0.02, 15.4, 0xffe0b8, 0, Y + 0.05, -4.8)].map(clean)), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xa87a4c, roughness: 0.7 }), 0xb8763a, 0.45)); g.add(wash);
  made = g; return made.clone();
}
