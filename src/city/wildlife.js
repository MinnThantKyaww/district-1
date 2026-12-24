// Animals and quiet nature: a flower meadow with a lotus pond in the park
// (swans, ducks, deer, rabbits, butterflies), and white egrets wading
// along the river and flying over it. These are added for beauty; they are not
// taken from a survey of what lives there.
import * as THREE from 'three';
import { reflectingPond } from './riverWaves.js';
import { butterflyMaterials, butterflyWing } from './butterfly.js';
import { v3, box, rod, merge, mesh, instances, rng, walkLine, inside, paint } from './kit.js';
import { orb } from './shape3d.js';
import { shrub, flowerClump, shadeTree, plant, leafMaterial } from './plants.js';
import { WILD } from './layout.js';
import { WATER_Y } from './water.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { grain3d } from './textures.js';

const random = rng(503);
const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, emissive: 0x141414, side: THREE.DoubleSide });
const flat = (list) => merge(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const body = (parts) => mesh(flat(parts), skin);

// a smooth, tapering form along a curved spine: necks, bodies, legs
function form(points, radii, color, seg = 12, squash = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => v3(x, y, z)));
  const steps = Math.max(8, points.length * 6);
  const frames = curve.computeFrenetFrames(steps);
  const pos = [], uv = [], idx = [];
  const radius = (t) => {
    const k = t * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(k));
    return THREE.MathUtils.lerp(radii[i], radii[i + 1], k - i);
  };
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = curve.getPointAt(t), end = i === 0 || i === steps;
    const r = radius(t) * (end ? 0.35 : 1);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
      pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r * squash);
      uv.push(j / seg, t);
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, color);
}
const eyes = (x, y, z, r, color = 0x111111) => [-1, 1].map((s) => orb(r, r, r, color, x, y, s * z, 8));

// ---- egrets ----
function standingEgret() {
  const white = 0xfdfdf8;
  const parts = [
    form([[-0.5, 0.74], [-0.22, 0.72], [0.04, 0.77], [0.2, 0.87]], [0.02, 0.15, 0.16, 0.07], white, 14, 0.8),
    form([[0.15, 0.84], [0.34, 0.97], [0.23, 1.16], [0.34, 1.32]], [0.07, 0.04, 0.032, 0.045], white),
    orb(0.075, 0.055, 0.05, white, 0.38, 1.34, 0, 12),
    form([[0.43, 1.34], [0.55, 1.325], [0.68, 1.3]], [0.024, 0.016, 0.003], 0xf0a818, 8),
    ...eyes(0.4, 1.355, 0.047, 0.012),
    form([[0.33, 1.38], [0.18, 1.4], [0.04, 1.36]], [0.012, 0.007, 0.002], white, 5),
  ];
  for (const s of [-1, 1]) {
    parts.push(form([[0.12, 0.84, s * 0.1], [-0.18, 0.8, s * 0.13], [-0.62, 0.68, s * 0.02]], [0.03, 0.07, 0.005], 0xf1f1ea, 8, 0.35));
    const knee = v3(-0.06, 0.38, s * 0.07), foot = v3(0.02, 0.01, s * 0.08);
    parts.push(rod(v3(0.01, 0.68, s * 0.06), knee, 0.018, 0.014, 0x232323, 6), rod(knee, foot, 0.014, 0.012, 0x232323, 6));
    for (const [dx, dz] of [[0.12, 0], [0.09, 0.06], [0.09, -0.06], [-0.06, 0]]) parts.push(rod(foot, v3(foot.x + dx, 0, foot.z + dz), 0.008, 0.004, 0xd89a20, 4));
  }
  return flat(parts);
}
function wingShape(span, chord, color, tip) {
  const s = new THREE.Shape();
  s.moveTo(chord * 0.5, 0);
  s.quadraticCurveTo(chord * 0.75, span * 0.45, chord * 0.1, span);
  for (let i = 0; i < 6; i++) { // the long flight feathers
    const k = i / 6;
    s.lineTo(-chord * (0.1 + k * 0.25), span * (0.97 - k * 0.1));
    s.lineTo(-chord * (0.12 + k * 0.3), span * (0.84 - k * 0.12));
  }
  s.quadraticCurveTo(-chord * 0.75, span * 0.22, -chord * 0.5, 0);
  const g = paint(new THREE.ShapeGeometry(s, 8).rotateX(Math.PI / 2), color);
  const { position, color: c } = g.attributes, dark = new THREE.Color(tip);
  for (let i = 0; i < position.count; i++) if (position.getZ(i) > span * 0.78) c.setXYZ(i, dark.r, dark.g, dark.b);
  return g;
}
function flyingEgret() {
  const white = 0xfdfdf8;
  const g = new THREE.Group();
  const parts = [
    form([[-0.42, 0], [-0.15, -0.01], [0.15, 0], [0.34, 0.04]], [0.03, 0.13, 0.12, 0.05], white),
    form([[0.28, 0.02], [0.46, 0.12], [0.52, 0.02], [0.66, 0.08]], [0.05, 0.032, 0.03, 0.045], white, 8),
    form([[0.68, 0.08], [0.82, 0.06], [0.94, 0.04]], [0.022, 0.014, 0.003], 0xf0a818, 6),
    ...[-1, 1].map((s) => rod(v3(-0.3, -0.06, s * 0.04), v3(-0.95, -0.08, s * 0.05), 0.013, 0.008, 0x232323, 5)),
  ];
  g.add(body(parts));
  const half = wingShape(1.05, 0.46, white, 0xe4e4dc);
  const wings = [1, -1].map((s) => {
    const w = new THREE.Mesh(half, skin);
    w.scale.z = s;
    g.add(w);
    return w;
  });
  return { group: g, flap: (a) => wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * a)) };
}

// ---- water birds ----
function swan() {
  const white = 0xfefefa;
  const parts = [
    form([[-0.72, 0.36], [-0.42, 0.2], [-0.02, 0.17], [0.36, 0.2], [0.48, 0.28]], [0.02, 0.24, 0.31, 0.22, 0.08], white, 18, 0.85),
    form([[0.36, 0.26], [0.62, 0.48], [0.46, 0.82], [0.52, 1.02], [0.64, 1.02]], [0.13, 0.065, 0.05, 0.058, 0.062], white),
    form([[0.66, 1.01], [0.76, 0.97], [0.86, 0.9]], [0.04, 0.028, 0.006], 0xf06a18, 8),
    orb(0.035, 0.03, 0.028, 0x161616, 0.69, 1.035, 0, 8),
    ...eyes(0.64, 1.045, 0.052, 0.012),
  ];
  // raised wings, feather over feather
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      parts.push(form([[0.22 - k * 0.04, 0.34, s * (0.24 - k * 0.015)], [-0.2, 0.5 - k * 0.05, s * (0.29 - k * 0.02)], [-0.72 - k * 0.04, 0.56 - k * 0.09, s * 0.1]], [0.04, 0.085 - k * 0.008, 0.004], k % 2 ? 0xf2f2ec : white, 8, 0.3));
    }
  }
  return flat(parts);
}
function duck(drake) {
  const coat = drake ? 0x9a9488 : 0x8a6a44, head = drake ? 0x1f7a4a : 0x9a7a50;
  const parts = [
    form([[-0.3, 0.17], [-0.15, 0.08], [0.06, 0.08], [0.2, 0.13]], [0.015, 0.11, 0.13, 0.06], coat, 12, 0.9),
    form([[0.13, 0.14], [0.2, 0.25], [0.22, 0.3]], [0.065, 0.045, 0.05], drake ? 0x5a3a26 : coat, 10),
    orb(0.07, 0.062, 0.055, head, 0.24, 0.32, 0, 12),
    form([[0.29, 0.315], [0.35, 0.3], [0.4, 0.29]], [0.027, 0.022, 0.012], 0xf0b020, 8, 1.3),
    ...eyes(0.27, 0.34, 0.048, 0.01),
  ];
  for (const s of [-1, 1]) parts.push(form([[0.08, 0.15, s * 0.1], [-0.1, 0.16, s * 0.12], [-0.31, 0.17, s * 0.02]], [0.03, 0.06, 0.004], drake ? 0x6a655c : 0x6a4e30, 8, 0.4));
  return flat(parts);
}

// ---- deer ----
function deer(stag, fawn = false) {
  const g = new THREE.Group();
  const coat = fawn ? 0xc88a4a : 0xb4743a, pale = 0xf0dcc0;
  const parts = [
    form([[-0.72, 1.02], [-0.45, 1.04], [-0.05, 0.98], [0.35, 1.03], [0.6, 1.1]], [0.1, 0.27, 0.25, 0.28, 0.13], coat, 18, 0.78),
    form([[-0.4, 0.86], [0, 0.8], [0.35, 0.86]], [0.1, 0.12, 0.1], pale, 10, 1.1),
    form([[-0.72, 1.1], [-0.86, 1.06], [-0.92, 0.94]], [0.07, 0.055, 0.01], pale, 8),
  ];
  for (const s of [-1, 1]) {
    for (const [x, front] of [[0.36, true], [-0.48, false]]) {
      const hip = [x, 0.98, s * 0.16], hoof = [x + (front ? 0.02 : 0.06), 0.05, s * 0.18];
      const knee = front ? [x + 0.02, 0.5, s * 0.18] : [x - 0.12, 0.52, s * 0.18];
      parts.push(form([hip, front ? [x + 0.04, 0.74, s * 0.18] : [x + 0.05, 0.72, s * 0.19], knee], [0.12, 0.06, 0.04], coat, 10));
      parts.push(form([knee, [(knee[0] + hoof[0]) / 2, 0.27, s * 0.18], hoof], [0.04, 0.028, 0.03], coat, 8));
      parts.push(orb(0.045, 0.045, 0.038, 0x2a1c10, hoof[0] + 0.01, 0.04, hoof[2], 8));
    }
    for (let i = 0; i < (fawn ? 14 : 9); i++) {
      const x = -0.55 + (i % 5) * 0.2 + random.range(-0.05, 0.05), up = i < 5 ? 1.2 : 1.1;
      parts.push(orb(0.026, 0.022, 0.012, 0xfaf0dc, x, up + random.range(-0.03, 0.03), s * (i < 5 ? 0.162 : 0.2), 6));
    }
  }
  g.add(body(parts));

  const head = new THREE.Group();
  head.position.set(0.52, 1.12, 0);
  const top = [
    form([[-0.02, -0.04], [0.17, 0.22], [0.25, 0.46]], [0.17, 0.09, 0.075], coat, 14, 0.8),
    form([[0.2, 0.49], [0.34, 0.51], [0.48, 0.45], [0.56, 0.41]], [0.095, 0.092, 0.05, 0.035], coat, 14, 0.9),
    orb(0.036, 0.03, 0.034, 0x2a1c10, 0.575, 0.41, 0, 10),
    form([[0.1, 0.18], [0.24, 0.34], [0.38, 0.42]], [0.045, 0.045, 0.03], pale, 8),
    ...eyes(0.36, 0.53, 0.08, 0.02),
  ];
  for (const s of [-1, 1]) {
    top.push(form([[0.22, 0.55, s * 0.06], [0.16, 0.66, s * 0.15], [0.14, 0.76, s * 0.2]], [0.03, 0.055, 0.004], coat, 8, 0.45));
    top.push(form([[0.215, 0.57, s * 0.075], [0.17, 0.66, s * 0.15], [0.145, 0.73, s * 0.19]], [0.012, 0.03, 0.002], 0xe8b8a0, 6, 0.4));
    if (stag) {
      const horn = 0xdccaa4;
      top.push(form([[0.28, 0.57, s * 0.05], [0.18, 0.8, s * 0.16], [0.22, 1.02, s * 0.24], [0.34, 1.14, s * 0.2]], [0.028, 0.022, 0.016, 0.006], horn, 8));
      top.push(form([[0.23, 0.7, s * 0.12], [0.36, 0.84, s * 0.15]], [0.016, 0.004], horn, 6), form([[0.19, 0.88, s * 0.19], [0.07, 1.06, s * 0.25]], [0.015, 0.004], horn, 6));
    }
  }
  head.add(body(top));
  g.add(head);
  return { group: g, head };
}

// ---- rabbits ----
function rabbit(coat) {
  const parts = [
    form([[-0.2, 0.14], [-0.08, 0.16], [0.08, 0.15], [0.16, 0.19]], [0.07, 0.13, 0.09, 0.06], coat, 12, 0.9),
    orb(0.082, 0.075, 0.068, coat, 0.2, 0.27, 0, 12),
    orb(0.05, 0.05, 0.05, 0xffffff, -0.23, 0.19, 0, 10),
    orb(0.018, 0.014, 0.02, 0xe89098, 0.282, 0.262, 0, 8),
    ...eyes(0.235, 0.29, 0.06, 0.014),
  ];
  for (const s of [-1, 1]) {
    parts.push(form([[0.18, 0.32, s * 0.03], [0.14, 0.43, s * 0.045], [0.08, 0.52, s * 0.05]], [0.02, 0.032, 0.008], coat, 8, 0.6));
    parts.push(form([[0.176, 0.35, s * 0.045], [0.14, 0.43, s * 0.06], [0.1, 0.49, s * 0.062]], [0.008, 0.016, 0.003], 0xf0a8b0, 6, 0.5));
    parts.push(orb(0.09, 0.05, 0.032, coat, -0.06, 0.04, s * 0.1, 8), orb(0.04, 0.03, 0.026, coat, 0.14, 0.03, s * 0.055, 8));
  }
  return flat(parts);
}

// ---- butterflies ----
function butterflies(count, spot) {
  const g = new THREE.Group();
  const kinds = butterflyMaterials();
  const wing = butterflyWing(0.17);
  const flock = Array.from({ length: count }, (_, i) => {
    const b = new THREE.Group();
    const wings = [1, -1].map((s) => {
      const w = new THREE.Mesh(wing, kinds[i % 4]);
      w.scale.x = s;
      b.add(w);
      return w;
    });
    g.add(b);
    return { b, wings, home: spot(i), phase: random() * 6.3, r: random.range(0.5, 2.4), speed: random.range(0.35, 0.8) };
  });
  return {
    group: g,
    update(t) {
      for (const f of flock) {
        const a = t * f.speed + f.phase;
        f.b.position.set(f.home.x + Math.cos(a) * f.r, f.home.y + Math.sin(a * 2.7) * 0.28, f.home.z + Math.sin(a * 1.3) * f.r);
        f.b.rotation.y = -a;
        const flap = Math.sin(t * 17 + f.phase) * 1.05;
        f.wings[0].rotation.z = flap;
        f.wings[1].rotation.z = -flap;
      }
    },
  };
}

// ---- the meadow and its pond ----
function meadow() {
  const g = new THREE.Group();
  const { x: cx, z: cz, r: R } = WILD;
  const pond = { x: cx - 6, z: cz + 5, rx: 11, rz: 8 };
  const inPond = (x, z, pad = 0) => ((x - pond.x) / (pond.rx + pad)) ** 2 + ((z - pond.z) / (pond.rz + pad)) ** 2 < 1;
  // an uneven edge for the water
  const wobble = (a) => 1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7);
  const rim = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * Math.PI * 2;
    return new THREE.Vector2(Math.cos(a) * pond.rx * wobble(a), Math.sin(a) * pond.rz * wobble(a));
  });
  // Preserve the seeded placement of stones, flowers and wildlife after retiring the bump texture.
  for (let i = 0; i < 900 * 8; i++) random();
  const water = reflectingPond(new THREE.ShapeGeometry(new THREE.Shape(rim)).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: 0x12c9ae, roughness: 0.1, metalness: 0.22, side: THREE.DoubleSide, emissive: 0x04584a, envMapIntensity: 0.7 }), 1, 0.9);
  water.position.set(pond.x, 0.12, pond.z);
  g.add(water);
  // river stones: rounded, then pushed about so no two are alike
  const stones = rim.flatMap((p) => [0, 1].map(() => {
    const stone = new THREE.IcosahedronGeometry(1, 3), at = stone.attributes.position, k = random() * 9;
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i);
      const lump = 1 + 0.16 * Math.sin(x * 3.1 + k) * Math.sin(y * 2.7 + k * 2) + 0.09 * Math.sin(z * 6 + x * 5 + k);
      at.setXYZ(i, x * lump, y * lump, z * lump);
    }
    stone.computeVertexNormals();
    stone.scale(random.range(0.22, 0.55), random.range(0.14, 0.3), random.range(0.22, 0.5)).rotateY(random() * 6)
      .translate(pond.x + p.x * random.range(1, 1.07), 0.1, pond.z + p.y * random.range(1, 1.07));
    return paint(stone, random.pick([0xaaa390, 0x8a8678, 0xbfb6a0, 0x7f8a68]));
  }));
  g.add(mesh(flat(stones), grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'mossy_rock', 2, 0.5)));

  // lotus: round leaves with a notch, and pink flowers of curved petals
  const pad = paint(new THREE.CircleGeometry(0.55, 20, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), 0x5a9a2a);
  const bloom = flat([
    ...Array.from({ length: 18 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2, tier = i < 9 ? 1 : 0.62;
      return form([[0, 0.02], [Math.cos(a) * 0.15 * tier, 0.12 + (1 - tier) * 0.1, Math.sin(a) * 0.15 * tier], [Math.cos(a) * 0.24 * tier, 0.24 + (1 - tier) * 0.2, Math.sin(a) * 0.24 * tier]], [0.015, 0.06, 0.003], i < 9 ? 0xf77ab0 : 0xffc0da, 6, 1);
    }),
    orb(0.055, 0.05, 0.055, 0xf2c82a, 0, 0.14, 0, 10),
  ]);
  const pads = [], blooms = [];
  for (const [ax, az] of [[-6, -3], [6, 2], [1, 5], [-5, 3]]) {
    for (let i = 0; i < 12; i++) pads.push({ x: pond.x + ax + random.range(-2, 2), y: 0.15 + (i % 3) * 0.006, z: pond.z + az + random.range(-1.5, 1.5), s: random.range(0.5, 1.15), ry: random() * 6 });
    for (let i = 0; i < 3; i++) blooms.push({ x: pond.x + ax + random.range(-1.6, 1.6), y: 0.16, z: pond.z + az + random.range(-1.2, 1.2), s: random.range(0.8, 1.3), ry: random() * 6 });
  }
  g.add(instances(pad, skin, pads, false), instances(bloom, skin, blooms, false));

  // paper lotus lanterns on the water, and low bollards round it: lit in the evening
  const petals = (n, spread, tall, wide, colour, turn) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2 + turn, at = (k, y) => [Math.cos(a) * spread * k, y, Math.sin(a) * spread * k];
    return form([at(0.35, 0.03), at(0.85, tall * 0.3), at(1.05, tall * 0.68), at(0.92, tall)], [0.03, wide, wide * 0.75, 0.004], colour, 8, 0.35);
  });
  const lantern = flat([...petals(8, 0.36, 0.26, 0.12, 0xffb3cf, 0), ...petals(6, 0.22, 0.32, 0.09, 0xffd9e4, 0.3)]), flame = orb(0.1, 0.13, 0.1, 0xfff0c8, 0, 0.16, 0, 10);
  const paper = glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 0xff8a5c, 0.55);
  const drift = rng(8801), afloat = [];
  for (let i = 0; i < 90 && afloat.length < 13; i++) {
    const a = drift() * 6.283, q = 0.25 + 0.55 * Math.sqrt(drift()), x = pond.x + Math.cos(a) * q * pond.rx, z = pond.z + Math.sin(a) * q * pond.rz;
    if (afloat.some((p) => Math.hypot(p.x - x, p.z - z) < 1.9) || blooms.some((p) => Math.hypot(p.x - x, p.z - z) < 0.7)) continue;
    afloat.push({ x, y: 0.16, z, s: 0.85 + drift() * 0.5, ry: drift() * 6 });
  }
  g.add(instances(lantern, paper, afloat, false), instances(flame, glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 0xffc36a, 2.4), afloat, false));
  const bollards = [0.3, 1.2, 2, 2.9, 3.7, 4.6, 5.5].map((a) => ({ x: pond.x + Math.cos(a) * (pond.rx + 1.5) * wobble(a), y: 0, z: pond.z + Math.sin(a) * (pond.rz + 1.5) * wobble(a) }));
  g.add(instances(flat([box(0.14, 0.42, 0.14, 0x3a3d40, 0, 0.21, 0), box(0.2, 0.04, 0.2, 0x3a3d40, 0, 0.56, 0)]), skin, bollards, false),
    instances(box(0.13, 0.12, 0.13, 0xfff0d0, 0, 0.48, 0), glowAtNight(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), 0xffc070, 2.2), bollards, false),
    lightPools(bollards.map((p) => ({ ...p, y: 0.06, r: 4.6, hy: 0.5, halo: 0.35 })), { power: 0.75, color: 0xffc27a, falloff: 1.8 }));

  // drifts of wild flowers, each of one colour, with grasses between
  const colours = [0xff5a8a, 0xffd21f, 0xb06ae8, 0xffffff, 0xff7a2a, 0x5a9aff];
  const drifts = colours.map(() => []), grasses = [];
  for (let d = 0; d < 46; d++) {
    const a = random() * 6.3, q = Math.sqrt(random()) * R, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
    for (let i = 0; i < 26; i++) {
      const px = x + random.range(-2.6, 2.6), pz = z + random.range(-1.8, 1.8);
      if (!inPond(px, pz, 1.4)) drifts[d % colours.length].push({ x: px, y: 0, z: pz, s: random.range(0.6, 1.2), ry: random() * 6 });
    }
  }
  for (let i = 0; i < 520; i++) {
    const a = random() * 6.3, q = Math.sqrt(random()) * (R + 3), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
    if (!inPond(x, z, 0.8)) grasses.push({ x, y: -0.05, z, s: random.range(0.35, 0.75), ry: random() * 6 });
  }
  colours.forEach((c, i) => g.add(instances(flowerClump(61 + i, c), leafMaterial, drifts[i], false)));
  g.add(instances(shrub(67, [0x6fae24, 0x8cbc2a]), leafMaterial, grasses, false));
  // blossom trees standing round the edge
  const ring = (offset, n) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + offset;
    return { a, x: cx + Math.cos(a) * (R + 2), y: 0, z: cz + Math.sin(a) * (R + 2), s: random.range(0.75, 1.05), ry: random() * 6 };
  }).filter((p) => Math.cos(p.a - 2.35) < 0.5); // the south-west side stays open to look in
  g.add(plant(shadeTree(71, [0x6fae24, 0x8cbc2a], [0xff8fc0, 0xffb3d4]), ring(0, 7)));
  g.add(plant(shadeTree(73, [0x58a522, 0x6fae24], [0xffd21f, 0xffe45c]), ring(0.45, 6)));
  return { group: g, pond };
}

export function buildWildlife(map) {
  const group = new THREE.Group();
  group.userData.noMirror = true;
  const { x: cx, z: cz } = WILD;
  const field = meadow();
  group.add(field.group);
  const animals = new THREE.Group(); // too small to see from far off
  group.add(animals);

  // swans and ducks circling on the pond
  const swimmers = [];
  const float = (geo, k, radius, speed, scale) => {
    const m = mesh(geo, skin);
    m.scale.setScalar(scale);
    animals.add(m);
    swimmers.push({ m, k, radius, speed });
  };
  const white = swan(), ducks = [duck(true), duck(false)];
  [0, 1, 2].forEach((i) => float(white, i * 2.1, 0.45 + i * 0.1, 0.07, 1.2));
  for (let i = 0; i < 7; i++) float(ducks[i % 2], 0.8 + i * 0.27, 0.74, 0.11, i > 3 ? 0.65 : 1.15);

  // deer at the meadow's edge, now grazing, now looking up
  const herd = [[10, -9, 2.5, true], [14, -4, 3.6, false], [8, -15, 0.6, false], [15, -13, 2.1, false, true], [-14, -12, 0.2, true], [-18, -6, 5.4, false], [11, 14, 3.9, false], [13, 11, 4.4, false, true]]
    .map(([x, z, turn, stag, fawn], i) => {
      const d = deer(stag, fawn);
      d.group.position.set(cx + x, 0, cz + z);
      d.group.rotation.y = turn;
      d.group.scale.setScalar(fawn ? 0.65 : 1.05);
      animals.add(d.group);
      return { ...d, phase: i * 1.9 };
    });

  const coats = [0xffffff, 0xc8a478, 0x9a8a7a].map(rabbit);
  const hoppers = Array.from({ length: 11 }, (_, i) => {
    const m = mesh(coats[i % 3], skin);
    const home = { x: cx + random.range(2, 17), z: cz + random.range(-3, 18) };
    m.scale.setScalar(random.range(0.9, 1.25));
    animals.add(m);
    return { m, home, phase: random() * 20 };
  });

  const flutter = butterflies(46, (i) => ({ x: cx + random.range(-20, 20), y: random.range(0.6, 2.4), z: cz + random.range(-20, 20) }));
  animals.add(flutter.group);

  // egrets wading in the shallows along the Thủ Thiêm side
  const river = map.river[0];
  const white2 = standingEgret(), waders = [];
  for (const p of walkLine([...river, river[0]], 5)) {
    if (p.x < 40 || p.x > 330 || p.z < -170 || p.z > 330 || random() > 0.3) continue;
    const out = inside(river, p.x + p.nx * 5, p.z + p.nz * 5) ? 1 : -1;
    if (!inside(river, p.x + p.nx * out * 3, p.z + p.nz * out * 3)) continue;
    const off = random.range(1.6, 4.5);
    waders.push({ x: p.x + p.nx * out * off, y: WATER_Y - random.range(0.1, 0.3), z: p.z + p.nz * out * off, s: random.range(0.95, 1.3), ry: random() * 6.3 });
  }
  group.add(instances(white2, skin, waders));
  // and a few standing round the pond
  group.add(instances(white2, skin, [[-17, 4], [-8, -5], [5, 9]].map(([x, z], i) => ({ x: cx + x, y: 0.02, z: cz + z, s: 1, ry: i * 2.4 }))));

  // two skeins of egrets crossing the river
  const skeins = [{ at: v3(30, 27, 150), radius: 70, speed: 0.1, count: 9 }, { at: v3(150, 34, -90), radius: 90, speed: -0.075, count: 7 }].map((s) => ({
    ...s,
    birds: Array.from({ length: s.count }, (_, i) => {
      const e = flyingEgret();
      e.group.scale.setScalar(1.25);
      group.add(e.group);
      return { ...e, back: Math.ceil(i / 2), side: i % 2 ? 1 : -1, phase: random() * 6 };
    }),
  }));

  return {
    group,
    update(t, camera) {
      for (const s of skeins) {
        const a = t * s.speed, dir = Math.sign(s.speed);
        for (const b of s.birds) {
          // each keeps its place in the V behind the leader
          const behind = a - dir * (b.back * 2.4) / s.radius, r = s.radius + b.side * b.back * 1.8;
          b.group.position.set(s.at.x + Math.cos(behind) * r, s.at.y + Math.sin(t * 0.8 + b.phase) * 0.6, s.at.z + Math.sin(behind) * r);
          b.group.rotation.y = -behind - (dir * Math.PI) / 2;
          b.flap(Math.sin(t * 5.2 + b.phase) * 0.62);
        }
      }
      animals.visible = Math.hypot(camera.position.x - cx, camera.position.y, camera.position.z - cz) < 420;
      if (!animals.visible) return;
      const { pond } = field;
      for (const s of swimmers) {
        const a = t * s.speed + s.k;
        const dx = -Math.sin(a) * pond.rx, dz = Math.cos(a) * pond.rz;
        s.m.position.set(pond.x + Math.cos(a) * pond.rx * s.radius, 0.1 + Math.sin(t * 2 + s.k * 5) * 0.012, pond.z + Math.sin(a) * pond.rz * s.radius);
        s.m.rotation.y = Math.atan2(-dz, dx);
      }
      for (const d of herd) {
        const graze = THREE.MathUtils.smoothstep(Math.sin(t * 0.32 + d.phase), -0.1, 0.35);
        d.head.rotation.z = -1.75 * graze + Math.sin(t * 2.1 + d.phase) * 0.035;
        d.head.rotation.y = (1 - graze) * Math.sin(t * 0.7 + d.phase) * 0.45;
      }
      for (const h of hoppers) {
        // a few quick hops round a small circle, then a long sit
        const cycle = (t + h.phase) % 6, moving = Math.min(cycle, 1.8), a = moving * 0.9 + Math.floor((t + h.phase) / 6) * 1.62;
        h.m.position.set(h.home.x + Math.cos(a) * 1.6, cycle < 1.8 ? Math.abs(Math.sin(cycle * 8.7)) * 0.16 : 0, h.home.z + Math.sin(a) * 1.6);
        h.m.rotation.y = -a - Math.PI / 2;
      }
      flutter.update(t);
    },
  };
}
