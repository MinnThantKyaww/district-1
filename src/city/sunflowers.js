// Sunflower botanical kit: five hand-built variants (young, medium, large, tilted, old), each with
// individually bent and twisted petals in three layers, a domed seed head with a Fermat-spiral of
// seeds, a curved tapering stem with a calyx, and heart-shaped serrated leaves with a midrib and
// vein shading. Everything is vertex coloured and deterministic (seeded), so the field is the same on
// every reload. Heads are built in a local frame (z out of the face), then aimed along their normal.
import * as THREE from 'three';
import { rng } from './kit.js';
import { MOOD } from './paint.js';

const C = (hex) => new THREE.Color(hex);
const mix = (a, b, t) => a.clone().lerp(b, THREE.MathUtils.clamp(t, 0, 1));

class Mesh {
  constructor() { this.pos = []; this.col = []; }
  tri(a, b, c, ca, cb = ca, cc = ca) {
    for (const [v, k] of [[a, ca], [b, cb], [c, cc]]) { this.pos.push(v.x, v.y, v.z); this.col.push(k.r, k.g, k.b); }
  }
  quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { this.tri(a, b, c, ca, cb, cc); this.tri(c, b, d, cc, cb, cd); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

const P = (x, y, z) => new THREE.Vector3(x, y, z);

// ---- the flower head, local frame: face in the XY plane, z toward the viewer ----
function head(m, random, v) {
  const R = v.headR, discR = R * 0.5;
  const root = mix(C(v.root), C(0xd9780c), 0.35), tip = C(v.tip);

  // petals: three layers, each petal with its own length, width, bend, twist and tilt
  const layers = [
    { n: v.petals[0], r0: discR * 0.8, len: R * 0.62, wid: R * 0.27, tipZ: -R * 0.16 - v.droop, tone: 0.84 }, // back row, hangs behind
    { n: v.petals[1], r0: discR * 0.9, len: R * 0.58, wid: R * 0.28, tipZ: R * 0.02 - v.droop * 0.6, tone: 0.96 },
    { n: v.petals[2], r0: discR * 0.95, len: R * 0.4, wid: R * 0.22, tipZ: R * 0.15 - v.droop * 0.3, tone: 1.08 }, // short front row cups forward
  ];
  layers.forEach((L, li) => {
    const phase = random() * 6.28;
    for (let i = 0; i < L.n; i++) {
      const a = phase + (i / L.n) * 6.2832 + random.range(-0.11, 0.11);
      const len = L.len * random.range(0.82, 1.15), wid = L.wid * random.range(0.8, 1.2);
      const twist = random.range(-0.55, 0.55), side = random.range(-0.14, 0.14), tipZ = L.tipZ * random.range(0.6, 1.4);
      const tone = L.tone * random.range(0.93, 1.06);
      const grid = [];
      for (const t of [0, 0.5, 1]) {
        const w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + 0.87 * t)), 0.62) * (t === 1 ? 0.12 : 1);
        const row = [];
        for (const c of [-1, 0, 1]) {
          let y = c * w, z = tipZ * t * t + (c === 0 ? wid * 0.1 : -wid * 0.04) - Math.abs(c) * w * 0.12;
          const cs = Math.cos(twist * t), sn = Math.sin(twist * t);
          [y, z] = [y * cs - z * sn * 0 + 0, z + y * sn * 0.5];
          y += side * len * t * t;
          const x = L.r0 + len * t;
          row.push({ p: P(Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y, z), c, t });
        }
        grid.push(row);
      }
      const col = ({ c, t }) => mix(root, tip, Math.pow(t, 0.8)).multiplyScalar(tone * (c === 0 ? 0.9 : 1.05));
      for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) {
        const A = grid[r][q], B = grid[r][q + 1], D = grid[r + 1][q + 1], E = grid[r + 1][q];
        m.quad(A.p, E.p, B.p, D.p, col(A), col(E), col(B), col(D));
      }
    }
  });

  // seed head: a domed umber base, then seeds laid out on a Fermat spiral (golden angle)
  const dome = (r) => R * 0.1 * (1 - Math.pow(r / discR, 2)) + 0.004;
  const rings = [0, 0.35, 0.7, 1.02], SEG = 10, umber = C(0x2a160b);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < SEG; i++) {
    const a0 = (i / SEG) * 6.2832, a1 = ((i + 1) / SEG) * 6.2832, r0 = rings[j] * discR, r1 = rings[j + 1] * discR;
    const k = mix(umber, C(0x4a2a10), (i * 3 + j) % 4 / 6);
    const p = (r, a) => P(Math.cos(a) * r, Math.sin(a) * r, dome(Math.min(r, discR)));
    if (j === 0) m.tri(p(0, 0), p(r1, a0), p(r1, a1), k);
    else m.quad(p(r0, a0), p(r1, a0), p(r0, a1), p(r1, a1), k);
  }
  const N = v.seeds, seedS = discR * 0.2, amber = C(0xb8741a), dark = C(0x1c0e06), warm = C(0x6b3d16), olive = C(0x5a4a14);
  for (let i = 0; i < N; i++) {
    const r = discR * Math.sqrt((i + 0.5) / N) * 0.97, th = i * 2.39996;
    const x = Math.cos(th) * r, y = Math.sin(th) * r, z = dome(r) + 0.006;
    const rel = r / discR, h = ((i * 2654435761) >>> 0) / 4294967296;
    let k = mix(warm, dark, 0.2 + h * 0.6);
    if (rel < 0.28) k = mix(k, olive, 0.6 - rel); // greener centre
    if (rel > 0.82) k = mix(k, amber, 0.55 + h * 0.3); // ring of golden florets at the rim
    const s = seedS * (0.8 + 0.5 * rel), ca = Math.cos(th), sa = Math.sin(th);
    // a raised diamond-shaped seed lying along the spiral, its tip lifted a little
    const T = (u, w, up) => P(x + ca * u - sa * w, y + sa * u + ca * w, z + up);
    m.quad(T(-s, 0, 0), T(0, -s * 0.7, s * 0.3), T(0, s * 0.7, s * 0.3), T(s, 0, 0.002), mix(k, dark, 0.35), k, mix(k, amber, 0.1), mix(k, dark, 0.15));
  }

  // calyx: pointed green bracts behind the petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832 + random() * 0.2, r0 = discR * 0.7, r1 = discR * 1.55;
    const A = P(Math.cos(a - 0.2) * r0, Math.sin(a - 0.2) * r0, -0.012), B = P(Math.cos(a + 0.2) * r0, Math.sin(a + 0.2) * r0, -0.012);
    const T = P(Math.cos(a + 0.05) * r1, Math.sin(a + 0.05) * r1, -R * 0.12);
    m.tri(A, B, T, C(0x2f6a1c), C(0x2f6a1c), mix(C(0x4f8a28), C(0x8a9a30), random()));
  }
}

// ---- stem: a quadratic curve that leans, tapers toward the head and has a darker, hairy base ----
function stem(m, random, bez, v, n) {
  const N = 6, S = 5, pts = [], radii = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    pts.push(bez[0].clone().multiplyScalar(u * u).add(bez[1].clone().multiplyScalar(2 * u * t)).add(bez[2].clone().multiplyScalar(t * t)));
    radii.push(v.stemR * (1.25 - 0.6 * t + (t > 0.9 ? 0.5 * (t - 0.9) * 10 * 0.5 : 0)));
  }
  const up = P(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const d = pts[i + 1].clone().sub(pts[i]).normalize(), side = new THREE.Vector3().crossVectors(d, up).normalize(), fwd = new THREE.Vector3().crossVectors(side, d).normalize();
    const d2 = (i + 1 < N ? pts[i + 2] : pts[i + 1].clone().add(d)).clone().sub(pts[i + 1]).normalize();
    const side2 = new THREE.Vector3().crossVectors(d2, up).normalize(), fwd2 = new THREE.Vector3().crossVectors(side2, d2).normalize();
    const ring = (p, r, s, f, k) => Array.from({ length: S }, (_, q) => {
      const a = (q / S) * 6.2832;
      return p.clone().add(s.clone().multiplyScalar(Math.cos(a) * r)).add(f.clone().multiplyScalar(Math.sin(a) * r));
    });
    const A = ring(pts[i], radii[i], side, fwd), B = ring(pts[i + 1], radii[i + 1], side2, fwd2);
    const ka = mix(C(0x2f5f1c), C(0x5a9a30), i / N), kb = mix(C(0x2f5f1c), C(0x5a9a30), (i + 1) / N);
    for (let q = 0; q < S; q++) { const q2 = (q + 1) % S; m.quad(A[q], B[q], A[q2], B[q2], ka, kb, ka, kb); }
  }
  // the neck cone, joining the stem into the back of the head
  const top = pts[N], r = radii[N], R = v.headR * 0.5, base = pts[N].clone().sub(n.clone().multiplyScalar(0.0));
  const back = top.clone().add(n.clone().multiplyScalar(0.012));
  const s1 = new THREE.Vector3().crossVectors(n, up).normalize(), f1 = new THREE.Vector3().crossVectors(s1, n).normalize();
  const ringAt = (p, rr) => Array.from({ length: S }, (_, q) => { const a = (q / S) * 6.2832; return p.clone().add(s1.clone().multiplyScalar(Math.cos(a) * rr)).add(f1.clone().multiplyScalar(Math.sin(a) * rr)); });
  const lo = ringAt(top.clone().sub(n.clone().multiplyScalar(0.09)), r * 1.05), hi = ringAt(back, R * 0.95);
  for (let q = 0; q < S; q++) { const q2 = (q + 1) % S; m.quad(lo[q], hi[q], lo[q2], hi[q2], C(0x3f7a24), C(0x5a8a2a), C(0x3f7a24), C(0x5a8a2a)); }
  return pts;
}

// ---- a heart-shaped, serrated leaf with a midrib and alternating vein shading, drooping at the tip ----
function leaf(m, random, origin, azimuth, L, tone, droop) {
  const rows = 6, W = L * 0.52;
  const ca = Math.cos(azimuth), sa = Math.sin(azimuth);
  const place = (x, y, z) => P(origin.x + ca * x - sa * y, origin.y + z, origin.z + sa * x + ca * y);
  // short petiole first, then the blade
  const pet = L * 0.28, lift = random.range(0.08, 0.2);
  const ptA = place(0, 0, 0), ptB = place(pet, 0, lift * L * 0.6);
  const pk = C(0x5a8a2a);
  m.quad(ptA.clone().add(P(0, 0.006, 0)), ptB.clone().add(P(0, 0.006, 0)), ptA.clone().add(P(0, -0.006, 0)), ptB.clone().add(P(0, -0.006, 0)), pk, pk, pk, pk);
  const light = mix(C(0x7ab63e), C(0xa0c848), random() * 0.5).multiplyScalar(tone), mid = mix(C(0x4d9430), C(0x5aa032), random()).multiplyScalar(tone), edge = mix(C(0x2f6a22), C(0x3d7a26), random()).multiplyScalar(tone);
  const grid = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    // heart outline: broad rounded lobes near the base, narrowing to a pointed tip
    const w = W * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(t, 1), 0.62)), 0.78) * (t < 0.04 ? 0.5 : 1);
    const saw = r % 2 ? 0.9 : 1.0; // serrated: every other row's edge steps in
    const x = pet + L * t, z = lift * L + (0.1 * L - droop * L * t * t) - 0.05 * L;
    const row = [];
    for (const c of [-1, 0, 1]) {
      const y = c * w * (c === 0 ? 0 : saw) * (r === rows ? 0.05 : 1);
      const zz = z + (c === 0 ? 0.02 * L : -0.05 * L * Math.abs(c) * (1 - t * 0.4));
      const k = c === 0 ? mix(mid, light, 0.5) : mix(r % 2 ? edge : mix(edge, mid, 0.5), light, (1 - t) * 0.15);
      row.push({ p: place(x, y, zz + droop * 0 ), k });
    }
    grid.push(row);
  }
  for (let r = 0; r < rows; r++) for (let q = 0; q < 2; q++) {
    const A = grid[r][q], B = grid[r][q + 1], D = grid[r + 1][q + 1], E = grid[r + 1][q];
    m.quad(A.p, E.p, B.p, D.p, A.k, E.k, B.k, D.k);
  }
}

// ---- assemble one variant ----
export const VARIANTS = {
  young:  { headR: 0.24, h: 0.72, stemR: 0.016, petals: [12, 12, 8], seeds: 26, droop: 0.0, root: 0xe8a416, tip: 0xffe24a, leaves: 5, pitch: 0.35, lean: 0.12 },
  medium: { headR: 0.34, h: 1.05, stemR: 0.021, petals: [15, 15, 10], seeds: 36, droop: 0.01, root: 0xe69a10, tip: 0xffd22a, leaves: 6, pitch: 0.42, lean: 0.1 },
  large:  { headR: 0.46, h: 1.35, stemR: 0.027, petals: [17, 17, 11], seeds: 44, droop: 0.02, root: 0xe38c0c, tip: 0xffc61a, leaves: 7, pitch: 0.38, lean: 0.08 },
  tilted: { headR: 0.37, h: 1.15, stemR: 0.022, petals: [15, 16, 10], seeds: 38, droop: 0.015, root: 0xea9c14, tip: 0xffd83a, leaves: 6, pitch: 0.05, lean: 0.34 },
  old:    { headR: 0.36, h: 1.1, stemR: 0.023, petals: [13, 12, 9], seeds: 38, droop: 0.075, root: 0xc4741a, tip: 0xe8a82a, leaves: 6, pitch: -0.55, lean: 0.18 },
};

export function buildSunflower(name, seed) {
  const v = VARIANTS[name], random = rng(seed);
  const yaw = 1.9 + random.range(-0.7, 0.7), p = v.pitch + random.range(-0.08, 0.08);
  const n = P(Math.cos(p) * Math.sin(yaw), Math.sin(p), Math.cos(p) * Math.cos(yaw)).normalize();
  const lean = v.lean * random.range(0.7, 1.3), ang = random() * 6.28;
  const top = P(Math.cos(ang) * lean, v.h, Math.sin(ang) * lean);
  const bez = [P(0, 0, 0), P(-Math.cos(ang) * lean * 0.3, v.h * 0.55, -Math.sin(ang) * lean * 0.3), top];

  const m = new Mesh();
  const pts = stem(m, random, bez, v, n);
  for (let i = 0; i < v.leaves; i++) {
    const t = 0.1 + (i / (v.leaves - 1)) * 0.62, k = Math.min(pts.length - 2, Math.floor(t * 6));
    const o = pts[k].clone().lerp(pts[k + 1], t * 6 - k);
    const L = (0.34 - 0.13 * t) * (0.8 + v.h * 0.25) * random.range(0.85, 1.15);
    leaf(m, random, o, i * 2.4 + random.range(-0.4, 0.4), L, random.range(0.88, 1.1), random.range(0.2, 0.5) + (name === 'old' ? 0.25 : 0));
  }
  // the head, built in its local frame then rotated onto the stem top along n
  const hm = new Mesh();
  head(hm, random, v);
  const hg = hm.geometry();
  const q = new THREE.Quaternion().setFromUnitVectors(P(0, 0, 1), n);
  hg.applyMatrix4(new THREE.Matrix4().compose(top.clone().add(n.clone().multiplyScalar(0.02)), q, P(1, 1, 1)));
  const sg = m.geometry();
  const all = new Mesh();
  const geo = new THREE.BufferGeometry();
  const join = (a, b, name2) => {
    const len = a.length + b.length, out = new Float32Array(len);
    out.set(a, 0); out.set(b, a.length);
    return out;
  };
  const pa = join(sg.attributes.position.array, hg.attributes.position.array);
  // Expand only the head around its attachment point as its projected size shrinks.
  const offsets = new Float32Array(pa.length);
  for (let i = sg.attributes.position.array.length; i < pa.length; i += 3) {
    offsets[i] = pa[i] - top.x;
    offsets[i + 1] = pa[i + 1] - top.y;
    offsets[i + 2] = pa[i + 2] - top.z;
  }
  geo.setAttribute('headOffset', new THREE.BufferAttribute(offsets, 3));
  const ca = join(sg.attributes.color.array, hg.attributes.color.array);
  geo.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  geo.computeVertexNormals();
  return geo;
}

// a lit, matte petal material: warm self-glow so the gold stays sunny, a little back-light for translucency
export const sunflowerMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
sunflowerMaterial.customProgramCacheKey = () => 'sunflower-glow';
sunflowerMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = 'attribute vec3 headOffset;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
    #include <begin_vertex>
    float depth = -(modelViewMatrix * instanceMatrix[3]).z;
    transformed += headOffset * (0.48 * smoothstep(24.0, 145.0, depth / projectionMatrix[1][1]));
  `);
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n  float gold = smoothstep(0.28, 0.62, diffuseColor.r) * smoothstep(0.35, 0.05, diffuseColor.b);\n  totalEmissiveRadiance = diffuseColor.rgb * (0.1 + 0.5 * gold + gold * uNight * 0.6);',
  );
  shader.uniforms.uNight = MOOD.uNight;
  shader.fragmentShader = 'uniform float uNight;\n' + shader.fragmentShader;
  // the heads glow from within: a golden rim that lifts at dusk and after dark
};
