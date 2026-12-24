// The two festival flower towers on the lawn by the Bạch Đằng gate. The blue ribbon, white band, fan of rods and yellow disc come from Street
// View (see bachdang.js); the open blossoms, slatted ring and planted foot follow the Tết street decorations photographed in the city
// (baomoi.com, tuoitre.vn, on Bing Images). The road face looks to -x; the river face carries the same flowers.
import * as THREE from 'three';
import { box, cyl, rod, ball, v3, merge, mesh, instances, paint } from './kit.js';
import { glowAtNight } from './paint.js';
import { shrub, flowerClump, leafMaterial } from './plants.js';

const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
const clean = (p) => { const f = p.index ? p.toNonIndexed() : p; f.deleteAttribute('uv'); return f; };
const BASE = 0.62, H = 4.9;
const sway = (t) => Math.sin(t * Math.PI * 1.15) * 0.6;                 // the ribbon's gentle S, along z
const at = (t) => BASE + t * H;

// a smooth ribbon standing up: its edge follows the S, `half(t)` is half its width, `off` shifts it sideways
function ribbon(half, off, thick, color, x) {
  const s = new THREE.Shape(), N = 28;
  for (let i = 0; i <= N; i++) { const t = i / N, p = [sway(t) + off(t) - half(t), at(t)]; i ? s.lineTo(...p) : s.moveTo(...p); }
  for (let i = N; i >= 0; i--) { const t = i / N; s.lineTo(sway(t) + off(t) + half(t), at(t)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 1 });
  return paint(g.translate(0, 0, -thick / 2).rotateY(-Math.PI / 2).translate(x, 0, 0), color);
}

// one petal: rounded, cupped, notched at the tip, lying outward from the flower's heart (flower faces +x before it is turned)
function petal(r, color, tip) {
  const g = new THREE.PlaneGeometry(1, 1, 6, 6), p = g.attributes.position, c = [], a = new THREE.Color(color), b = new THREE.Color(tip), m = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;                         // u -1..1 across, v 0..1 out from the heart
    const w = r * 0.56 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.8)), 0.75);
    p.setXYZ(i, 0.05 * r + r * (0.34 * v * v + 0.12 * u * u * v), v * r * (1 - 0.1 * (1 - Math.abs(u)) * v * v), u * w);
    m.copy(a).lerp(b, v * v); c.push(m.r, m.g, m.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
// a blossom of two rings of five petals with a gold heart and stamens; `out` is -1 for the road face, 1 for the river face
function blossom(list, hearts, x, y, z, r, out, spin, [inner, tip]) {
  const M = new THREE.Matrix4().makeRotationY(out < 0 ? Math.PI : 0).setPosition(x, y, z);
  for (let k = 0; k < 10; k++) list.push(petal(k < 5 ? r : r * 0.66, inner, tip).rotateX(spin + k * 1.2566 + (k < 5 ? 0 : 0.63)).translate(k < 5 ? 0 : r * 0.09, 0, 0).applyMatrix4(M));
  hearts.push(ball(r * 0.13, 0xf4c542, x + out * r * 0.16, y, z, 1));
  for (let k = 0; k < 9; k++) { const a = k * 0.698, q = r * 0.24, tx = x + out * r * 0.42, ty = y + Math.cos(a) * q, tz = z + Math.sin(a) * q; hearts.push(rod(v3(x + out * r * 0.1, y, z), v3(tx, ty, tz), 0.008, 0.008, 0xf6dfa0, 4), ball(0.02, 0xf4b321, tx, ty, tz, 0)); }
}

const PINK = [0xc2264f, 0xf28aa6], CORAL = [0xd8432f, 0xf7a37c];

export function flowerTotem(tx, tz) {
  const g = new THREE.Group(), stone = [], body = [], petals = [], gold = [], beads = [], shrubs = [], reds = [], yellows = [];
  // the foot: a round granite kerb with a planted bed, a low blue drum in the middle
  const ring = new THREE.LatheGeometry([[1.7, 0], [1.7, 0.36], [1.66, 0.42], [1.4, 0.42], [1.36, 0.36], [1.36, 0]].map((q) => new THREE.Vector2(...q)), 48);
  stone.push(paint(ring, 0xd8d0c0), cyl(1.38, 1.38, 0.26, 0x4a3b2c, 0, 0.13, 0, 32), cyl(0.6, 0.68, 0.34, 0xe9e4d8, 0, 0.42, 0, 32), cyl(0.64, 0.64, 0.05, 0xc9a24a, 0, 0.6, 0, 32));
  for (let k = 0; k < 16; k++) { const a = k * 0.3927; (k % 2 ? reds : yellows).push({ x: Math.cos(a) * 1.16, y: 0.25, z: Math.sin(a) * 1.16, ry: k, s: 0.62 }); if (k % 2) shrubs.push({ x: Math.cos(a) * 0.86, y: 0.24, z: Math.sin(a) * 0.86, ry: k * 2, s: 0.34 }); }
  // the ribbon: blue plate, a white band on each face, thin gold lines at the band's edge
  const half = (t) => 0.52 - 0.24 * t, mid = () => 0;
  body.push(ribbon(half, mid, 0.26, 0x2d63b4, 0));
  for (const s of [-1, 1]) body.push(ribbon((t) => half(t) * 0.46, (t) => half(t) * 0.12, 0.03, 0xf5f3ec, s * 0.18));
  for (const s of [-1, 1]) for (const e of [-0.36, 0.6]) gold.push(ribbon(() => 0.012, (t) => half(t) * e, 0.03, 0xd8ab45, s * 0.19));
  // the round frame: a gold hoop on each face with fine upright slats inside it, as on the Tết boards
  const cy = 2.5, cz = sway(0.38), R = 0.82;
  for (const s of [-1, 1]) {
    gold.push(paint(new THREE.TorusGeometry(R, 0.06, 10, 56).rotateY(Math.PI / 2).translate(s * 0.27, cy, cz), 0xe0b03c), paint(new THREE.TorusGeometry(R - 0.12, 0.018, 6, 48).rotateY(Math.PI / 2).translate(s * 0.27, cy, cz), 0xe0b03c));
    for (let k = -6; k <= 6; k++) { const z = k * 0.112, h = 2 * Math.sqrt((R - 0.12) ** 2 - z * z); body.push(box(0.03, h, 0.05, 0xf3d98a, s * 0.25, cy, cz + z)); }
  }
  // the fan at the top: white rods of alternating length out of a gold cup, each with a bud
  const topY = at(1), topZ = sway(1);
  gold.push(cyl(0.2, 0.11, 0.26, 0xe0b03c, 0, topY + 0.08, topZ, 20));
  for (let k = -7; k <= 7; k++) { const a = k * 0.145, l = k % 2 ? 1.65 : 2.05, y = topY + 0.12 + Math.cos(a) * l, z = topZ + Math.sin(a) * l; body.push(rod(v3(0, topY + 0.12, topZ), v3(0, y, z), 0.026, 0.014, 0xf4f2ec, 6)); beads.push(ball(0.062, k % 2 ? 0xf2b53c : 0xec7d9a, 0, y, z, 1)); }
  // blossoms climb the ribbon in one sweep, largest by the hoop, on both faces
  for (const s of [-1, 1]) for (const [t, o, r, c, f] of [[0.1, -0.2, 0.36, PINK, 0.24], [0.3, -0.62, 0.5, PINK, 0.33], [0.44, 0.34, 0.34, CORAL, 0.33], [0.62, -0.18, 0.42, PINK, 0.24], [0.76, 0.18, 0.3, CORAL, 0.24], [0.9, -0.12, 0.33, PINK, 0.22]]) blossom(petals, gold, s * f, at(t), sway(t) + o, r, s, t * 9, c);
  const pm = std({ roughness: 0.55, side: THREE.DoubleSide });
  g.add(mesh(merge(stone.map(clean)), std({ roughness: 0.8 })), mesh(merge(body.map(clean)), std({ roughness: 0.42 })), mesh(merge(gold.map(clean)), std({ roughness: 0.32, metalness: 0.45 })), mesh(merge(petals.map(clean)), pm), mesh(merge(beads.map(clean)), glowAtNight(std({ roughness: 0.5 }), 0xffc9a0, 0.7)),
    instances(shrub(141, [0x2f6d24, 0x4a8c30]), leafMaterial, shrubs, false), instances(flowerClump(142, 0xe8563f), leafMaterial, reds, false), instances(flowerClump(143, 0xf2c23a), leafMaterial, yellows, false));
  g.position.set(tx, 0, tz);
  return g;
}
