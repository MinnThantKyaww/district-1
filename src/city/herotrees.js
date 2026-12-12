// Hero trees for the big open lawns on the Thủ Thiêm bank (the Glass House recipe: every open space gets one tree with
// character): a ridged leaning trunk, wide arms, roots creeping over the ground and big leaf clouds of single folded leaves.
// Two kinds, both Vietnamese street and park trees: a rain tree (broad dark-green crown) and a flame tree (red flowers
// among the leaves). The shape and spots are by eye, not from a survey. Uses the Glass House's own bark and leaf material.
import * as THREE from 'three';
import { v3, rng, mesh } from './kit.js';
import { noise, leafShape, foliage, bark } from './garden.js';

const { lerp } = THREE.MathUtils;

// a ridged, tapering limb through the points (same recipe as the Glass House limbs, with its own random stream so the
// garden's trees do not change)
function limb(random, points, r0, r1, seg = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v3(...p)));
  const len = curve.getLength(), n = Math.max(8, Math.round(len * 3.5));
  const frames = curve.computeFrenetFrames(n);
  const pos = [], uv = [], idx = [];
  const seed = random() * 20;
  for (let i = 0; i <= n; i++) {
    const u = i / n, c = curve.getPointAt(u), r = lerp(r0, r1, u);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const ridge = 1 + 0.15 * Math.sin(a * 7 + noise(a * 2, u * len, seed) * 4) + 0.24 * (noise(Math.cos(a) * 2 + seed, u * len * 0.8, Math.sin(a) * 2) - 0.5);
      const p = c.clone().addScaledVector(frames.normals[i], Math.cos(a) * r * ridge).addScaledVector(frames.binormals[i], Math.sin(a) * r * ridge);
      pos.push(p.x, p.y, p.z);
      uv.push((j / seg) * Math.max(1, Math.round(r0 * 3)), (u * len) / 3);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// one tree in its own space (trunk base at the origin); returns the wood geometries and the leaf clouds [x, y, z, rx, ry, rz, count, flower]
function build(random, kind) {
  const wood = [], clouds = [];
  const lean = random.range(-0.5, 0.5), h = kind === 'flame' ? 7.5 : 9;
  wood.push(limb(random, [[0, -0.4, 0], [lean * 0.4, h * 0.3, 0.2], [lean, h * 0.65, -0.2], [lean * 1.4, h, 0.1]], kind === 'flame' ? 0.62 : 0.78, 0.32, 20));
  for (let i = 0; i < 6; i++) { // roots creeping out over the ground
    const a = (i / 6) * Math.PI * 2 + random() * 0.5, d = random.range(1.6, 3.2);
    wood.push(limb(random, [[Math.cos(a) * 0.4, 1.1, Math.sin(a) * 0.4], [Math.cos(a) * 1.1, 0.12, Math.sin(a) * 1.1], [Math.cos(a + 0.25) * d, -0.35, Math.sin(a + 0.25) * d]], 0.3, 0.06, 10));
  }
  const arms = kind === 'flame'
    ? [[5.2, h + 0.8, 1.5], [-4.8, h + 0.2, -1.8], [1.2, h + 2.4, 4.6], [-1.6, h + 1.6, -5]]
    : [[7.2, h + 0.4, 2.2], [-6.8, h + 0.9, -2.6], [2.2, h + 1.8, 7], [-2.6, h + 1.2, -7.2], [0.5, h + 3.2, 0.5]];
  const lo = h * 0.55, fl = kind === 'flame' ? 0.42 : 0;
  for (const [x, y, z] of arms) {
    wood.push(limb(random, [[lean, lo + random.range(0, 1.5), 0], [lean + x * 0.35, lo + (y - lo) * 0.6, z * 0.35], [lean + x * 0.72, y - 0.5, z * 0.75], [lean + x, y, z]], 0.34, 0.07, 12));
    const r = kind === 'flame' ? 3.2 : 3.6;
    clouds.push([lean + x, y + 0.7, z, r, r * 0.5, r, 800, fl]);                    // the tip
    clouds.push([lean + x * 0.66, y + 1.2, z * 0.66, r * 0.72, r * 0.42, r * 0.72, 380, fl]); // the middle
    clouds.push([lean + x * 0.8, y - 1.3, z * 0.8, r * 0.55, r * 0.28, r * 0.55, 220, 0]);     // an underskirt, so the crown has a soft belly
    // two side twigs with their own small crowns fill the gaps between the arms
    for (const side of [-1, 1]) {
      const sx = lean + x * 0.55 - z * 0.22 * side, sy = y - 0.2, sz = z * 0.55 + x * 0.22 * side;
      wood.push(limb(random, [[lean + x * 0.5, y - 0.9, z * 0.5], [(lean + x * 0.5 + sx) / 2, y - 0.4, (z * 0.5 + sz) / 2], [sx, sy, sz]], 0.1, 0.04, 8));
      clouds.push([sx, sy + 0.6, sz, r * 0.5, r * 0.32, r * 0.5, 200, fl]);
    }
    if (kind === 'rain') for (let k = 0; k < 2; k++) { // thin hanging roots, as on the Glass House banyan
      const px = lean + x * random.range(0.45, 0.9), pz = z * random.range(0.45, 0.9), top = y - 0.8, drop = random.range(2.2, 5.5);
      wood.push(limb(random, [[px, top, pz], [px + random.range(-0.2, 0.2), top - drop * 0.5, pz], [px + random.range(-0.3, 0.3), top - drop, pz]], 0.04, 0.012, 5));
    }
  }
  clouds.push([lean * 1.1, h * 0.9, 0, 3.0, 1.6, 3.0, 420, fl]);                    // fills the trunk top between the arms
  clouds.push([lean * 1.4, h + 2.8, 0, 3.6, 2, 3.6, 640, kind === 'flame' ? 0.4 : 0]);
  return { wood, clouds };
}

const GREENS = [0x2f6418, 0x41791d, 0x568c20, 0x6f9a22, 0x2a5a1c];
const FLAME = [0xe2492f, 0xf06a2a, 0xd8341f];

// trees: [x, z, kind, turn, scale]
export function heroTrees(spots) {
  const g = new THREE.Group();
  const woodGeos = [], leafSets = [];   // leafSets: one entry per tree, { clouds }
  const random = rng(7301);
  spots.forEach(([x, z, kind, turn, scale]) => {
    const t = build(random, kind);
    const m = new THREE.Matrix4().compose(v3(x, 0.1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), v3(scale, scale, scale));
    for (const geo of t.wood) woodGeos.push(geo.applyMatrix4(m));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, 0)), mine = { clouds: [] };
    leafSets.push(mine);
    for (const [cx, cy, cz, rx, ry, rz, count, fl] of t.clouds) {
      const p = v3(cx, cy, cz).applyQuaternion(q).multiplyScalar(scale).add(v3(x, 0.1, z));
      mine.clouds.push([p.x, p.y, p.z, rx * scale, ry * scale, rz * scale, count, fl, scale]);
    }
  });
  if (woodGeos.length) for (const geo of woodGeos) g.add(mesh(geo, bark));
  const swaps = [];
  g.userData.update = (cam) => swaps.forEach((f) => f(cam));
  const near = leafShape(0.42, 0.13, 0.04), far = leafShape(0.6, 0.19, 0.057);
  for (const set of leafSets) {
    const total = set.clouds.reduce((a, c) => a + c[6], 0);
    const mats = [], cols = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (const [x, y, z, rx, ry, rz, count, fl, sc] of set.clouds) {
      for (let k = 0; k < count; k++) {
        let a, b, d;
        do { a = random() * 2 - 1; b = random() * 2 - 1; d = random() * 2 - 1; } while (a * a + b * b + d * d > 1);
        q.setFromEuler(e.set(random.range(-0.7, 0.7), random() * 6.3, random.range(-0.7, 0.7)));
        const s = sc * random.range(0.7, 1.3);
        mats.push(m.compose(v3(x + a * rx, y + b * ry, z + d * rz), q, v3(s, s, s)).clone());
        cols.push(c.set(fl && random() < fl && b > -0.2 ? random.pick(FLAME) : random.pick(GREENS)).multiplyScalar(0.75 + (b + 1) * 0.28).clone());
      }
    }
    for (let i = total - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [mats[i], mats[j]] = [mats[j], mats[i]]; [cols[i], cols[j]] = [cols[j], cols[i]]; } // shuffled, so a lighter copy thins the whole crown evenly
    const im = new THREE.InstancedMesh(near, foliage, total);
    mats.forEach((mm, i) => { im.setMatrixAt(i, mm); im.setColorAt(i, cols[i]); });
    im.castShadow = true;
    im.computeBoundingSphere();
    // beyond 130 m the tree draws only 40% of its leaves, each one larger (swapped by g.userData.update each frame)
    const centre = im.boundingSphere.center.clone();
    swaps.push((cam) => {
      const far_ = cam.position.distanceTo(centre) - im.boundingSphere.radius > 130;
      im.castShadow = cam.position.distanceTo(centre) < 70;   // leaf shadows cost about 3M triangles for five trees: only when someone is near
      if (far_ !== im.userData.far) { im.userData.far = far_; im.geometry = far_ ? far : near; im.count = far_ ? Math.floor(total * 0.4) : total; }
    });
    g.add(im);
  }
  return g;
}
