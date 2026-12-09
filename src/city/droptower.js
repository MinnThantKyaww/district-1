// The D-Joy drop tower: a braced square lattice tower on a flanged base, a machinery head with
// a beacon, a sliding carriage of eight shoulder-harness seats on guide wheels, hoist cables,
// chasing lights up the four corner columns, a queue barrier and an operator's booth.
import * as THREE from 'three';
import { v3, box, cyl, rod, ball, merge, paint, instances } from './kit.js';
import { soft, orb } from './shape3d.js';
import { MAT } from './materials.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const paintMat = MAT.paintedMetal({ roughness: 0.4, metalness: 0.3 });
const chromeMat = MAT.brushedMetal({ roughness: 0.22, metalness: 0.9 });
const glassMat = MAT.glass({ color: 0xaee4ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 });
const shadowed = (geo, mat) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
};

const WHITE = 0xf2f4f7, BLUE = 0x2f6fd0, RED = 0xe23b3b, YELLOW = 0xf2b630, STEEL = 0xb9bfc7, DARK = 0x2c3036, GREY = 0x8b8f95;
const SEATS = [0xe23b3b, 0x2f6fd0, 0xf2b630, 0x2fa85c, 0xe86fa0, 0x28b5c4, 0xff7a2a, 0x8d5fd0];
// a children's drop tower: real ones (Zamperla kids' shoot-and-drop) stand about 6-8 m
const H = 7.5, HALF = 0.85, BANDS = 4, BAND = (H - 0.4) / BANDS;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * HALF, z * HALF]);

function tower() {
  const p = [], metal = [];
  // four corner columns in alternating bands, with collars where the bands meet
  for (const [x, z] of CORNERS) {
    for (let k = 0; k < BANDS; k++) p.push(cyl(0.11, 0.11, BAND, k % 2 ? WHITE : BLUE, x, 0.5 + k * BAND + BAND / 2, z, 14));
    for (let k = 0; k <= BANDS; k++) p.push(cyl(0.15, 0.15, 0.08, STEEL, x, 0.5 + k * BAND, z, 14));
  }
  // square ring braces every 1.5 m and X bracing in every face between them
  const levels = 5, step = (H - 0.4) / levels;
  for (let l = 0; l <= levels; l++) {
    const y = 0.5 + l * step;
    for (let i = 0; i < 4; i++) {
      const [x0, z0] = CORNERS[i], [x1, z1] = CORNERS[(i + 1) % 4];
      metal.push(rod(v3(x0, y, z0), v3(x1, y, z1), 0.045, 0.045, WHITE, 8));
      if (l < levels) {
        metal.push(rod(v3(x0, y, z0), v3(x1, y + step, z1), 0.032, 0.032, STEEL, 6), rod(v3(x1, y, z1), v3(x0, y + step, z0), 0.032, 0.032, STEEL, 6));
      }
    }
  }
  // the flanged base: a stepped plinth, bolted foot plates, hazard-stripe kerb
  p.push(cyl(2.4, 2.6, 0.3, GREY, 0, 0.15, 0, 40), cyl(2.1, 2.2, 0.16, 0x6d7076, 0, 0.38, 0, 40));
  for (const [x, z] of CORNERS) {
    p.push(soft(0.55, 0.1, 0.55, 0.03, STEEL, x, 0.52, z));
    for (const [bx, bz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) metal.push(ball(0.035, DARK, x + bx * 0.2, 0.58, z + bz * 0.2, 0));
  }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    p.push(box(0.5, 0.09, 0.22, i % 2 ? YELLOW : DARK, Math.sin(a) * 2.55, 0.045, Math.cos(a) * 2.55, a));
  }
  // the head: machinery housing, sheaves for the cables, a domed cap, beacon and mast
  p.push(soft(2.9, 0.9, 2.9, 0.22, BLUE, 0, H + 0.95, 0), soft(3.1, 0.14, 3.1, 0.05, WHITE, 0, H + 0.45, 0), soft(2.6, 0.2, 2.6, 0.08, WHITE, 0, H + 1.5, 0), orb(1.1, 0.5, 1.1, WHITE, 0, H + 1.62, 0, 22));
  for (const [x, z] of CORNERS) p.push(cyl(0.3, 0.3, 0.16, STEEL, x * 1.35, H + 0.28, z * 1.35, 18, 0, Math.PI / 2));
  for (const s of [-1, 1]) p.push(soft(2.6, 0.22, 0.05, 0.02, RED, 0, H + 0.95, s * 1.46), soft(0.05, 0.22, 2.6, 0.02, RED, s * 1.46, H + 0.95, 0));
  p.push(rod(v3(0, H + 2.0, 0), v3(0, H + 3.6, 0), 0.05, 0.02, STEEL, 8), ball(0.09, RED, 0, H + 3.65, 0, 1));
  // an access ladder up one face
  for (const x of [-0.18, 0.18]) metal.push(rod(v3(x, 0.55, HALF + 0.13), v3(x, H - 0.3, HALF + 0.13), 0.025, 0.025, STEEL, 6));
  for (let y = 0.8; y < H - 0.4; y += 0.4) metal.push(rod(v3(-0.18, y, HALF + 0.13), v3(0.18, y, HALF + 0.13), 0.018, 0.018, STEEL, 5));
  return { paint: flat(p), metal: flat(metal) };
}

function queue() {
  const p = [], r = [];
  const R = 3.6, n = 22, gate = 0.5;
  const at = (i, y) => { const a = (i / n) * Math.PI * 2; return v3(Math.sin(a) * R, y, Math.cos(a) * R); };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(a - Math.PI) < gate) continue;
    p.push(soft(0.09, 1.0, 0.09, 0.02, WHITE, Math.sin(a) * R, 0.5, Math.cos(a) * R), ball(0.06, i % 2 ? RED : YELLOW, Math.sin(a) * R, 1.03, Math.cos(a) * R, 1));
    const a1 = ((i + 1) / n) * Math.PI * 2;
    if (Math.abs(a1 - Math.PI) < gate) continue;
    for (const [y, t] of [[0.92, 0.03], [0.55, 0.026]]) r.push(rod(at(i, y), at(i + 1, y), t, t, STEEL, 6));
  }
  return { paint: flat(p), rails: flat(r) };
}

function booth() {
  const p = [], g = [];
  p.push(soft(1.3, 2.1, 1.3, 0.1, WHITE, 0, 1.05, 0), soft(1.7, 0.16, 1.7, 0.06, BLUE, 0, 2.2, 0), soft(1.4, 0.08, 1.4, 0.03, RED, 0, 2.32, 0), box(1.4, 0.4, 1.4, DARK, 0, 0.2, 0));
  g.push(new THREE.BoxGeometry(0.9, 0.7, 0.04).translate(0, 1.45, 0.66));
  p.push(soft(1.0, 0.07, 0.3, 0.02, STEEL, 0, 1.06, 0.78));
  for (let i = 0; i < 5; i++) p.push(box(0.08, 0.5, 0.02, i % 2 ? YELLOW : DARK, -0.4 + i * 0.2, 0.7, 0.66));
  return { paint: flat(p), glass: flat(g.map((x) => paint(x.toNonIndexed(), 0xaee4ff))) };
}

function carriage() {
  const p = [], metal = [];
  // the ring frame that rides the tower: square beams, guide wheels on each column
  for (const s of [-1, 1]) p.push(soft(2.5, 0.3, 0.3, 0.09, BLUE, 0, 0, s * 1.15), soft(0.3, 0.3, 2.5, 0.09, BLUE, s * 1.15, 0, 0));
  for (const [x, z] of CORNERS) {
    const sx = Math.sign(x), sz = Math.sign(z);
    p.push(soft(0.3, 0.34, 0.3, 0.06, STEEL, x * 1.24, 0, z * 1.24));
    for (const [wx, wz] of [[sx * 0.2, sz * 0.0], [sx * 0.0, sz * 0.2]]) metal.push(cyl(0.09, 0.09, 0.12, DARK, x + wx * 0.8 + sx * 0.05, 0.0, z + wz * 0.8 + sz * 0.05, 10, Math.PI / 2));
  }
  // eight seats facing outward, hung from the ring: seat pan, back, headrest, shoulder harness, footplate
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const color = SEATS[i];
    const seat = [
      soft(0.56, 0.1, 0.5, 0.04, color, 0, -0.42, 0.1), soft(0.54, 0.74, 0.1, 0.05, color, 0, -0.04, -0.14, -0.08), soft(0.32, 0.22, 0.12, 0.05, color, 0, 0.46, -0.19),
      soft(0.15, 0.5, 0.12, 0.05, DARK, -0.15, -0.02, 0.1), soft(0.15, 0.5, 0.12, 0.05, DARK, 0.15, -0.02, 0.1), soft(0.46, 0.08, 0.12, 0.03, DARK, 0, -0.27, 0.22),
      soft(0.5, 0.05, 0.28, 0.02, STEEL, 0, -0.92, 0.36), rod(v3(-0.2, -0.45, 0.2), v3(-0.2, -0.92, 0.36), 0.015, 0.015, STEEL, 5), rod(v3(0.2, -0.45, 0.2), v3(0.2, -0.92, 0.36), 0.015, 0.015, STEEL, 5),
      soft(0.18, 0.16, 0.55, 0.05, STEEL, 0, -0.3, -0.5),
    ];
    const g = flat(seat);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55));
    p.push(g);
  }
  return { paint: flat(p), metal: metal.length ? flat(metal) : null };
}

export function dropTower() {
  const group = new THREE.Group();
  const t = tower(), q = queue(), b = booth(), c = carriage();
  group.add(shadowed(t.paint, paintMat), shadowed(t.metal, chromeMat), shadowed(q.paint, paintMat), shadowed(q.rails, chromeMat));
  const bo = new THREE.Group();
  bo.position.set(3.9, 0, -2.6);
  bo.rotation.y = -0.6;
  bo.add(shadowed(b.paint, paintMat), new THREE.Mesh(b.glass, glassMat));
  group.add(bo);

  const car = new THREE.Group();
  car.add(shadowed(c.paint, paintMat));
  if (c.metal) car.add(shadowed(c.metal, chromeMat));
  group.add(car);
  // four hoist cables from the head to the carriage
  const cableGeo = new THREE.CylinderGeometry(0.02, 0.02, 1, 6);
  const cables = CORNERS.map(([x, z]) => {
    const m = new THREE.Mesh(cableGeo, std({ color: 0x555a60, roughness: 0.5, metalness: 0.8 }));
    m.position.x = x * 1.35;
    m.position.z = z * 1.35;
    group.add(m);
    return m;
  });
  // chasing lights up the corner columns
  const colors = [0xff3d7a, 0x35e07a, 0x35b8ff, 0xffd23e];
  const mats = colors.map((color) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8 }));
  mats.forEach((m, k) => {
    const items = [];
    CORNERS.forEach(([x, z]) => { for (let i = k; i < Math.floor((H - 1) / 0.5); i += 4) items.push({ x: x * 1.12, y: 0.9 + i * 0.5, z: z * 1.12 }); });
    group.add(instances(new THREE.SphereGeometry(0.075, 8, 6), m, items, false));
  });
  return {
    group,
    update(time) {
      const k = (time % 9) / 9;
      const TOP = H - 3.3, y = k < 0.7 ? 1 + k * (TOP - 1) / 0.7 : TOP - Math.min(1, (k - 0.7) / 0.12) * (TOP - 1); // slow lift, quick drop
      car.position.y = y;
      const top = H + 0.3, len = Math.max(0.01, top - y);
      cables.forEach((m) => { m.scale.y = len; m.position.y = y + len / 2; });
      mats.forEach((m, i) => { m.emissiveIntensity = 1.2 + Math.sin(time * 4 + i * 1.57) * 1.0; });
    },
  };
}
