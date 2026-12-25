// A grassy river islet that frames the bridge, using the arching tree, meadow and flowers from the koi pond.
// (An artistic foreground: it is not a real spot on the map.)
// It is a real island now: an irregular outline with a sandy, reedy shore sloping under the water, a foam line at the waterline,
// a small timber landing stage, and grass, flowers and trees only where there is land. It is always in the scene (grass and flowers
// are switched off at a distance), and its colours follow the day / sunset / night mood.
import { butterflyMaterials, butterflyWing } from './butterfly.js';
import * as THREE from 'three';
import { tree, grass, flowers, rocks, leaves, site } from '../pond/environment.js';
import { material, shared, rand } from '../pond/common.js';
import { shadeTree, plant } from './plants.js';
import { WATER_Y } from './water.js';
import { MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const SCALE = 1.7;
const EYE = new THREE.Vector3(-0.5, 3.1, 15.4); // the pond's own camera spot
// The islet lies in open water south-west of the Ba Son bridge (about 95 m from either bank, checked against the river outline).
// The postcard view looks at it from the water, toward the bridge tower.
const ISLE = new THREE.Vector3(-100, 0, 335); // the middle of the river here: about 150 m from each bank
// boats and drifting weed keep out of this circle (the island reaches about 53 m from its centre)
export const ISLE_KEEPOUT = { x: ISLE.x, z: ISLE.z, r: 78 };
const DIR = new THREE.Vector3(0.524, 0, -0.852).normalize();

// --- the islet, in the pond's own coordinates (1 unit = 1.7 m)
const C = { x: 0, z: 14 }, RX = 31, RZ = 19;
const rim = (a) => 1 + 0.09 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a + 2) + 0.04 * Math.sin(8 * a);
const radius = (x, z) => { const dx = (x - C.x) / RX, dz = (z - C.z) / RZ; return Math.hypot(dx, dz) / rim(Math.atan2(dz, dx)); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// water is y 0 here: the middle stands about 0.8-1.2 units (1.5-2 m) above it, the rim runs 2 units below
function islandY(x, z) {
  const t = smooth(1, 0.6, radius(x, z));
  const top = 0.8 + 0.3 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.15) + Math.min(0.35, Math.max(0, x - 3) * 0.03);
  return -2 + t * (2 + top);
}
const onLand = (x, z) => islandY(x, z) > 0.12;

function islandMesh() {
  const NA = 140, NR = 56, pos = [], idx = [];
  for (let j = 0; j <= NR; j++) {
    for (let i = 0; i < NA; i++) {
      const a = (i / NA) * Math.PI * 2, rho = (j / NR) * 1.05;
      const x = C.x + Math.cos(a) * RX * rim(a) * rho, z = C.z + Math.sin(a) * RZ * rim(a) * rho;
      pos.push(x, islandY(x, z), z);
    }
  }
  for (let j = 0; j < NR; j++) {
    for (let i = 0; i < NA; i++) {
      const a = j * NA + i, b = j * NA + (i + 1) % NA, c = (j + 1) * NA + i, d = (j + 1) * NA + (i + 1) % NA;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, material(
    `varying vec3 vW; varying float vH; void main(){ vH = position.y; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `varying vec3 vW; varying float vH;
    void main(){
      vec3 meadow = mix(vec3(0.035, 0.17, 0.03), vec3(0.24, 0.55, 0.04), dapple(vW.xz * 0.35, uTime));
      meadow = mix(meadow, vec3(0.13, 0.30, 0.06), smoothstep(0.52, 0.8, noise(vW * 0.42 + 2.0)) * 0.55);
      float fl = noise(vW * 1.45);
      vec3 petal = mix(mix(vec3(0.95, 0.93, 0.85), vec3(0.97, 0.80, 0.22), step(0.5, noise(vW * 0.35 + 4.0))), vec3(0.78, 0.50, 0.92), step(0.68, noise(vW * 0.21 + 9.0)));
      meadow = mix(meadow, petal, smoothstep(0.69, 0.74, fl) * smoothstep(0.7, 1.4, vH) * 0.12); // flat colour here showed as white holes in the grass; the real flowers carry it
      vec3 sand = mix(vec3(0.34, 0.27, 0.16), vec3(0.56, 0.47, 0.29), noise(vW * 1.6));
      vec3 c = mix(meadow, sand, smoothstep(0.55, 0.14, vH));
      c = mix(c, vec3(0.07, 0.10, 0.07), smoothstep(0.02, -0.7, vH));
      gl_FragColor = vec4(c, 1.0);
    }`,
    {},
    { side: THREE.DoubleSide },
  ));
}

// the radius at which the shore (water level + a hand) crosses, for every angle: reeds, foam and the landing stage follow it
function shoreAt(a, level = 0.05) {
  let lo = 0.3, hi = 1.05;
  for (let k = 0; k < 24; k++) {
    const m = (lo + hi) / 2, x = C.x + Math.cos(a) * RX * rim(a) * m, z = C.z + Math.sin(a) * RZ * rim(a) * m;
    if (islandY(x, z) > level) lo = m; else hi = m;
  }
  return lo;
}
const atRho = (a, rho) => [C.x + Math.cos(a) * RX * rim(a) * rho, C.z + Math.sin(a) * RZ * rim(a) * rho];

// white lace where the water meets the sand
function foam() {
  const NA = 160, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NA; i++) {
    const a = (i / NA) * Math.PI * 2, r = shoreAt(a, 0.0);
    for (const [k, off] of [[0, -0.03], [1, 0.03]]) {
      const [x, z] = atRho(a, r + off * (0.7 + 0.3 * Math.sin(a * 9)));
      pos.push(x, 0.03, z); uv.push(k, 0.5);
    }
  }
  for (let i = 0; i < NA; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const data = new Uint8Array(64 * 4);
  for (let i = 0; i < 64; i++) { const v = Math.round(255 * Math.sin((i / 63) * Math.PI) ** 1.5); data.set([v, v, v, 255], i * 4); }
  const map = new THREE.DataTexture(data, 64, 1, THREE.RGBAFormat);
  map.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.3, alphaMap: map, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  return mesh;
}

// reed fringe on the wet margin, with a few taller clumps
function reeds() {
  const geo = new THREE.ConeGeometry(0.028, 1, 3).translate(0, 0.5, 0);
  const count = 2600;
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85, vertexColors: false }), count);
  const o = new THREE.Object3D(), col = new THREE.Color();
  let n = 0, guard = 0;
  while (n < count && guard++ < 60000) {
    const a = rand(0, Math.PI * 2), r = shoreAt(a, rand(-0.05, 0.4)) + rand(-0.01, 0.03);
    const [x, z] = atRho(a, r);
    const clump = Math.sin(a * 13 + 2) + Math.sin(a * 5) > -0.2; // gaps for the landing stage and for open sand
    if (!clump) continue;
    const y = islandY(x, z);
    o.position.set(x, y - 0.05, z);
    o.rotation.set(rand(-0.16, 0.16), rand(0, 6.3), rand(-0.2, 0.2));
    const tall = rand() < 0.12 ? 1.6 : 1;
    o.scale.set(rand(0.8, 1.5), rand(0.55, 1.15) * tall, rand(0.8, 1.5));
    o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix);
    mesh.setColorAt(n++, col.setHSL(rand(0.17, 0.25), rand(0.38, 0.6), rand(0.3, 0.46)));
  }
  mesh.count = n;
  mesh.castShadow = false;
  return mesh;
}


// --- small helpers for the built pieces: merge by material, a rod between two points
const fuse = (parts) => { const f = parts.map((q) => { const n = q.index ? q.toNonIndexed() : q.clone(); n.deleteAttribute('uv'); return n; }); return f.length ? mergeGeometries(f) : null; };
const rodBetween = (a, b, r, seg = 6) => {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const geo = new THREE.CylinderGeometry(r, r, len, seg);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return geo;
};
const addMerged = (g, parts, material) => { const geo = fuse(parts); if (geo) { const m = new THREE.Mesh(geo, material); g.add(m); return m; } return null; };

// a Mekong-style sampan: a lofted hull (round bilge, sheer rising to bow and stern), cream gunwale band, painted eyes at the bow,
// thwarts, a bamboo hoop canopy with a woven mat, an oar on its pin and a mooring rope
function sampan() {
  const g = new THREE.Group();
  const NS = 30, NP = 10, HL = 2.45;
  const half = (e) => 0.64 * Math.pow(1 - Math.pow(e, 2.6), 0.55);
  const sheer = (e) => 0.36 + 0.32 * Math.pow(e, 2.4);
  const keel = (e) => -0.2 + 0.2 * Math.pow(e, 1.8);
  const pos = [], col = [], idx = [];
  const cream = new THREE.Color(0xf2e9d6), teal = new THREE.Color(0x2f7280), boot = new THREE.Color(0x7d2e2a), c = new THREE.Color();
  for (let i = 0; i <= NS; i++) {
    const u = -1 + (2 * i) / NS, e = Math.abs(u);
    for (let j = 0; j <= NP; j++) {
      const sx = (2 * j) / NP - 1, f = Math.pow(Math.abs(sx), 1.6);
      const y = keel(e) + (sheer(e) - keel(e)) * f;
      pos.push(sx * half(e), y, u * HL);
      c.copy(f > 0.86 ? cream : f > 0.14 ? teal : boot);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NP; j++) {
    const a = i * (NP + 1) + j, b = a + 1, d = a + NP + 1, e2 = d + 1;
    idx.push(a, b, d, b, e2, d);
  }
  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hullGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  hullGeo.setIndex(idx); hullGeo.computeVertexNormals();
  g.add(new THREE.Mesh(hullGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide })));
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a46, roughness: 0.85 });
  const bamboo = new THREE.MeshStandardMaterial({ color: 0xb58b4c, roughness: 0.8 });
  const mat = new THREE.MeshStandardMaterial({ color: 0xcfae70, roughness: 0.95, side: THREE.DoubleSide });
  // deck boards, rails along the gunwales, thwarts
  const woodParts = [new THREE.BoxGeometry(1.0, 0.04, 3.6).translate(0, 0.02, 0)];
  for (const z of [-1.4, 0.6, 1.6]) woodParts.push(new THREE.BoxGeometry(1.14, 0.07, 0.24).translate(0, 0.32, z));
  for (const s of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(new THREE.Vector3(s * half(e), sheer(e) + 0.02, u * HL)); }
    woodParts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.028, 6));
  }
  addMerged(g, woodParts, wood);
  // canopy: seven bamboo hoops, five slats, a woven mat half-pipe between them
  const hoops = [], R = 0.52, cz0 = -0.5, cz1 = 0.95;
  for (let k = 0; k < 7; k++) hoops.push(new THREE.TorusGeometry(R, 0.022, 6, 18, Math.PI).translate(0, 0.34, cz0 + ((cz1 - cz0) * k) / 6));
  for (let k = 0; k < 5; k++) { const a = (k / 4) * Math.PI; hoops.push(rodBetween(new THREE.Vector3(Math.cos(a) * R, 0.34 + Math.sin(a) * R, cz0), new THREE.Vector3(Math.cos(a) * R, 0.34 + Math.sin(a) * R, cz1), 0.02)); }
  addMerged(g, hoops, bamboo);
  const matMesh = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.015, R + 0.015, cz1 - cz0, 18, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateY(Math.PI).translate(0, 0.34, (cz0 + cz1) / 2), mat);
  matMesh.scale.set(1, 1, 1); g.add(matMesh);
  // painted eyes on the bow, an oar on a pin at the stern
  const eyeW = new THREE.MeshBasicMaterial({ color: 0xf6f2e6 }), eyeB = new THREE.MeshBasicMaterial({ color: 0x15171a });
  const ue = 0.78, ex = half(ue) * 0.97, ey = (keel(ue) + sheer(ue)) / 2 + 0.1, ez = ue * HL;
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.085, 14), eyeW), b = new THREE.Mesh(new THREE.CircleGeometry(0.045, 12), eyeB);
    for (const m of [w, b]) { m.rotation.y = s * Math.PI / 2; m.position.set(s * (ex + 0.004), ey, ez); }
    b.position.x += s * 0.003; b.position.z += 0.012; g.add(w, b);
  }
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 6), wood); pin.position.set(0.3, 0.52, -2.0);
  const oarShaft = rodBetween(new THREE.Vector3(0.3, 0.7, -2.0), new THREE.Vector3(1.1, 0.0, -3.1), 0.03);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.62), wood); blade.position.set(1.22, -0.05, -3.28); blade.rotation.y = 0.5; blade.rotation.x = 0.2;
  g.add(pin, new THREE.Mesh(oarShaft, wood), blade);
  // painted strakes along the planking, inner ribs, a punting pole, a rope coil and a small bow lamp
  const strakes = [], ribs = [];
  for (const f of [0.34, 0.62]) for (const s2 of [-1, 1]) {
    const pts = []; for (let i = 0; i <= NS; i++) { const u = -1 + (2 * i) / NS, e = Math.abs(u); pts.push(new THREE.Vector3(s2 * Math.pow(f, 1 / 1.6) * half(e) * 1.014, keel(e) + (sheer(e) - keel(e)) * f, u * HL)); }
    strakes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.013, 5));
  }
  for (let k = 0; k < 9; k++) {
    const u = -0.72 + k * 0.18, e = Math.abs(u), pts = [];
    for (let sx = -1; sx <= 1.001; sx += 0.25) pts.push(new THREE.Vector3(sx * half(e) * 0.97, keel(e) + (sheer(e) - keel(e)) * Math.pow(Math.abs(sx), 1.6) + 0.03, u * HL));
    ribs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.017, 5));
  }
  addMerged(g, strakes, new THREE.MeshStandardMaterial({ color: 0xf2e9d6, roughness: 0.6 }));
  const bamboo2 = [rodBetween(new THREE.Vector3(0.36, 0.44, -2.2), new THREE.Vector3(0.24, 0.6, 3.1), 0.022, 6), new THREE.TorusGeometry(0.1, 0.02, 5, 14).rotateX(Math.PI / 2).translate(-0.2, 0.08, 1.55), new THREE.TorusGeometry(0.085, 0.02, 5, 14).rotateX(Math.PI / 2).translate(-0.2, 0.12, 1.55)];
  addMerged(g, ribs, wood); addMerged(g, bamboo2, bamboo);
  const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 5), wood); bp.position.set(0, 0.78, 2.15);
  const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8), new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc878, emissiveIntensity: 1.2 })); bl.position.set(0, 0.98, 2.15);
  g.add(bp, bl);
  return g;
}

const PAV = { x: -9.5, z: 11.5 };

// the walk: from the landing, between the two guardians, round the roots of the bending tree and up to the pavilion steps
const GATE_A = 0.42;
let walkPts = null;
const walk = () => (walkPts ??= (() => {
  const [sx, sz] = atRho(GATE_A, shoreAt(GATE_A, 0.3)), dx = 6.4 - sx, dz = 5.2 - sz, l = Math.hypot(dx, dz);
  const at = (d) => [sx + (dx / l) * d, sz + (dz / l) * d];
  return new THREE.CatmullRomCurve3([at(-0.4), at(3.2), at(6.5), [13.6, 11.4], [8.6, 8.9], [3, 8.5], [-2.2, 10.4], [-6.1, 11.5]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(110);
})());
const walkDist = (x, z) => { let d = 99; for (const p of walk()) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; };
const LANTERNS = [[-13.2, 7.4], [-5.8, 15.5]];
const guardians = () => { const [a, b] = [walk()[0], walk()[1]], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, gx = a.x + ux * 3.6, gz = a.z + uz * 3.6; return { gx, gz, ux, uz, at: [[gx - uz * 1.9, gz + ux * 1.9], [gx + uz * 1.9, gz - ux * 1.9]] }; };
// ground that must stay clear of grass and flowers: the walk, the guardians' paving, the lanterns and the pavilion
const built = (x, z, pad = 0) => walkDist(x, z) < 0.72 + pad || Math.max(Math.abs(x - PAV.x), Math.abs(z - PAV.z)) < 2.95
  || LANTERNS.some(([a, b]) => Math.hypot(a - x, b - z) < 0.55) || guardians().at.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3);

// laid stone slabs on a bed of pale grit, with pebbles along both edges
function walkway() {
  const g = new THREE.Group(), P = walk(), pos = [], idx = [], slabs = [];
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
    for (const s of [-1, -0.33, 0.33, 1]) { const w = s * (0.66 + (Math.abs(s) === 1 ? rand(-0.07, 0.07) : 0)), x = p.x + nx * w, z = p.z + nz * w; pos.push(x, islandY(x, z) + (Math.abs(s) === 1 ? 0.004 : 0.03), z); }
    if (i) for (let k = 0; k < 3; k++) { const q = (i - 1) * 4 + k, r = i * 4 + k; idx.push(q, q + 1, r, q + 1, r + 1, r); }
  });
  const bed = new THREE.BufferGeometry(); bed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bed.setIndex(idx); bed.computeVertexNormals();
  const grit = new THREE.Mesh(bed, new THREE.MeshStandardMaterial({ color: 0xb6a27c, roughness: 1, side: THREE.DoubleSide })); grit.receiveShadow = true; g.add(grit);
  const tones = [0xb9b2a2, 0xa9a394, 0xc6bda9, 0x9f9c92].map((c) => new THREE.Color(c));
  let run = 0, next = 0.35, n = 0;
  for (let i = 1; i < P.length; i++) {
    run += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    if (run < next) continue;
    next = run + 0.62;
    const w = rand(0.5, 0.58), d = 0.25, sh = new THREE.Shape(), k = 20;
    for (let j = 0; j < k; j++) { // a hand-cut slab: a rounded oblong with uneven edges
      const a = (j / k) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = rand(0.97, 1.03), x = Math.sign(c) * Math.abs(c) ** 0.32 * w * e, y = Math.sign(s) * Math.abs(s) ** 0.32 * d * e;
      if (j) sh.lineTo(x, y); else sh.moveTo(x, y);
    }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.016, bevelSegments: 2 }).rotateX(-Math.PI / 2);
    const yaw = Math.atan2(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    slabs.push(paintGeo(geo.rotateY(yaw + rand(-0.06, 0.06)).translate(P[i].x, islandY(P[i].x, P[i].z) + 0.02, P[i].z), tones[(n * 7 + (n++ >> 1)) % 4]));
  }
  const top = new THREE.Mesh(mergeGeometries(slabs), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 })); top.castShadow = true; top.receiveShadow = true; g.add(top);
  const peb = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), 260), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < 260; i++) {
    const j = Math.floor(rand(1, P.length - 1)), a = P[j - 1], b = P[j + 1], l = Math.hypot(b.x - a.x, b.z - a.z), w = (i % 2 ? 1 : -1) * rand(0.6, 0.78), x = P[j].x - ((b.z - a.z) / l) * w, z = P[j].z + ((b.x - a.x) / l) * w;
    o.position.set(x, islandY(x, z) + 0.025, z); o.rotation.set(rand(0, 6), rand(0, 6), 0); o.scale.set(rand(0.7, 1.7), rand(0.6, 1), rand(0.7, 1.5)); o.updateMatrix(); peb.setMatrixAt(i, o.matrix); peb.setColorAt(i, c.copy(tones[i % 4]).multiplyScalar(rand(0.8, 1.1)));
  }
  peb.receiveShadow = true; g.add(peb);
  return g;
}

// colour a geometry flat (position + normal + colour only, so pieces can be merged)
const paintGeo = (geo, color) => {
  const n = geo.index ? geo.toNonIndexed() : geo.clone();
  n.deleteAttribute('uv');
  const cnt = n.attributes.position.count, arr = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) { arr[i * 3] = color.r; arr[i * 3 + 1] = color.g; arr[i * 3 + 2] = color.b; }
  n.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return n;
};

// a petal or leaf: a folded teardrop strip along a curved spine (phi = angle from vertical, from base to tip), coloured base to tip
function spinePetal(len, wid, phi0, phi1, c0, c1, NL = 3, lift = 0.3) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  let x = 0, y = 0;
  for (let i = 0; i <= NL; i++) {
    const t = i / NL, phi = phi0 + (phi1 - phi0) * t;
    if (i) { const pm = phi0 + (phi1 - phi0) * ((i - 0.5) / NL); x += Math.sin(pm) * len / NL; y += Math.cos(pm) * len / NL; }
    const w = (wid / 2) * Math.max(0.12, Math.sin(Math.PI * Math.pow(Math.max(t, 0.001), 0.7)));
    const nx = -Math.cos(phi), ny = Math.sin(phi);
    for (let j = -1; j <= 1; j++) {
      const e = lift * w * Math.abs(j);
      pos.push(x + nx * e, y + ny * e, j * w);
      c.copy(c0).lerp(c1, t); if (j) c.multiplyScalar(0.94);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < NL; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 1, d = a + 3, e = d + 1; idx.push(a, d, b, b, d, e); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo.toNonIndexed();
}

// one whole flower: a bent stem, leaves and a head. 'open' = cosmos/daisy, 'multi' = marigold/zinnia (two rings, many petals),
// 'cup' = tulip (six petals closing into a cup, three strap leaves from the base)
function bloomGeo(kind, hex) {
  const petal = new THREE.Color(hex), dark = petal.clone().multiplyScalar(0.74), tip = petal.clone().lerp(new THREE.Color(0xffffff), 0.2);
  const green = new THREE.Color(0x4a8328), green2 = new THREE.Color(0x78ae3e);
  const parts = [], head = [], H = kind === 'cup' ? 0.46 : 0.5, HS = 1.5; // HS: heads drawn bigger than life so a bed reads from the water
  parts.push(paintGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.012, H * 0.5, -0.012), new THREE.Vector3(0, H, 0.05)]), 5, 0.011, 4), green));
  if (kind === 'cup') {
    for (let k = 0; k < 6; k++) head.push(spinePetal(0.13 * HS, 0.078 * HS, 0.42, -0.5, dark, tip, 3, 0.35).translate(0.012, 0, 0).rotateY((k / 6) * Math.PI * 2));
    for (let k = 0; k < 3; k++) head.push(spinePetal(0.11 * HS, 0.07 * HS, 0.22, -0.45, dark, tip, 3, 0.35).translate(0.006, 0.005, 0).rotateY((k / 3) * Math.PI * 2 + 0.52));
    for (let k = 0; k < 3; k++) parts.push(spinePetal(0.3, 0.06, 0.2, 1.15, green, green2, 3, 0.3).rotateY(k * 2.1 + 0.4));
  } else {
    const rings = kind === 'multi' ? [[13, 0.075 * HS, 0.042 * HS, 1.3], [10, 0.06 * HS, 0.04 * HS, 0.95]] : [[8, 0.088 * HS, 0.062 * HS, 1.38]];
    rings.forEach(([N, len, wid, phi], r) => { for (let k = 0; k < N; k++) head.push(spinePetal(len, wid, phi, phi - 0.34, dark, tip, 2).translate(0, r * 0.012, 0).rotateY((k / N) * Math.PI * 2 + r * 0.3)); });
    head.push(paintGeo(new THREE.CylinderGeometry(0.026 * HS, 0.03 * HS, 0.02, 7).translate(0, 0.01, 0), new THREE.Color(0xd9a31a)));
    head.push(paintGeo(new THREE.SphereGeometry(0.03 * HS, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.016, 0), new THREE.Color(0xb86b12)));
    for (let k = 0; k < 2; k++) parts.push(spinePetal(0.17, 0.05, 1.0, 0.25, green, green2, 3, 0.3).rotateY(k * 3.1 + 0.6).translate(0, H * (0.25 + k * 0.18), 0));
  }
  parts.push(mergeGeometries(head).rotateX(kind === 'cup' ? 0.1 : 0.55).translate(0, H, 0.05));
  return mergeGeometries(parts);
}

// a low rosette of leaves for the ground under a bed
function rosetteGeo() {
  const g1 = new THREE.Color(0x3d7a24), g2 = new THREE.Color(0x80b240), parts = [];
  for (let k = 0; k < 11; k++) parts.push(spinePetal(0.2 + (k % 3) * 0.05, 0.05, 0.5, 1.3, g1, g2, 3, 0.2).rotateY(k * 2.4));
  return mergeGeometries(parts);
}

// A small open garden pavilion, after the Vietnamese lương đình (wooden pavilion by a river): granite plinth and steps, round tapered
// timber columns on stone bases, bench rails on three sides, a two-tier roof of real tile rows (pans with raised cover-tile ribs, hip
// ridges with round caps), thick eaves with a fascia board and rafter tails, a slatted band between the tiers and a lotus-bud finial.
// Left plain: no dragons and no upturned fantasy corners (the art rules); the corners lift only a hand's breadth.
function pavilion(g, gx, gy, gz) {
  const mk = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const stoneM = mk(0xc9bfaa, 0.9), darkM = mk(0x5b2e22, 0.6), warmM = mk(0x9a7048), coverM = mk(0xb8643b, 0.65), ridgeM = mk(0x8a3d22, 0.65);
  const tileM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide });
  const soffitM = mk(0x4a2a1e, 0.85, { side: THREE.DoubleSide });
  const S = [], D = [], Wm = [], T = [], CV = [], R = [], SO = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const box = (list, w, h, d, x, y, z, ry = 0) => list.push(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z));
  const rot = (v, s) => { const a = s * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); return V(v.x * c + v.z * sn, v.y, -v.x * sn + v.z * c); };
  const FL = 0.43, COL = 1.8, TOPC = 3.1;

  // plinth and steps (open side is +x)
  box(S, 5.7, 0.18, 5.7, 0, 0.09, 0); box(S, 5.4, 0.2, 5.4, 0, 0.28, 0); box(S, 5.55, 0.05, 5.55, 0, 0.405, 0);
  box(S, 0.5, 0.16, 2.2, 3.1, 0.08, 0); box(S, 0.4, 0.3, 1.9, 2.9, 0.15, 0);
  // columns: seven, the middle of the open side is left clear
  const cols = [[-COL, -COL], [COL, -COL], [-COL, COL], [COL, COL], [0, -COL], [0, COL], [-COL, 0]];
  const shaftH = TOPC - (FL + 0.16);
  for (const [x, z] of cols) {
    S.push(new THREE.CylinderGeometry(0.22, 0.25, 0.16, 12).translate(x, FL + 0.08, z));
    D.push(new THREE.CylinderGeometry(0.105, 0.14, shaftH, 14).translate(x, FL + 0.16 + shaftH / 2, z));
    box(D, 0.27, 0.16, 0.27, x, TOPC + 0.08, z);
  }
  // tie beams on the column line and two crossing beams for the lantern
  for (const s of [-1, 1]) { box(D, 2 * COL + 0.3, 0.2, 0.15, 0, TOPC + 0.05, s * COL); box(D, 0.15, 0.2, 2 * COL + 0.3, s * COL, TOPC + 0.05, 0); }
  box(D, 2 * COL, 0.16, 0.12, 0, TOPC - 0.02, 0); box(D, 0.12, 0.16, 2 * COL, 0, TOPC - 0.02, 0);
  // bench rails on three sides: seat, backrest rails and square balusters
  const rail = (ax, sgn) => { // ax 'x' = rail runs along x at z = sgn*COL; 'z' = runs along z at x = sgn*COL
    const L = 2 * COL - 0.3, put = (w, h, d, a, y, off) => (ax === 'x' ? box(D, w, h, d, a, y, sgn * (COL - off)) : box(D, d, h, w, sgn * (COL - off), y, a));
    put(L, 0.07, 0.1, 0, FL + 0.95, 0); put(L, 0.06, 0.08, 0, FL + 0.52, 0);
    for (let a = -L / 2 + 0.12; a <= L / 2 - 0.1; a += 0.22) put(0.05, 0.43, 0.05, a, FL + 0.735, 0);
    if (ax === 'x') box(Wm, L, 0.06, 0.4, 0, FL + 0.45, sgn * (COL - 0.3)); else box(Wm, 0.4, 0.06, L, sgn * (COL - 0.3), FL + 0.45, 0);
  };
  rail('x', -1); rail('x', 1); rail('z', -1);

  // a tier of roof: pans in alternate courses, raised cover-tile ribs, hip ridges with round caps, fascia, soffit and rafter tails
  const tier = (halfE, yE, halfT, yT, halfIn, courses) => {
    const NU = 22, NV = courses;
    const P = (u, v) => { const d = halfE + (halfT - halfE) * v; return V(u * d, yE + (yT - yE) * (0.5 * v + 0.5 * v * v) + 0.13 * Math.pow(Math.abs(u), 3) * (1 - v), d); };
    const c1 = new THREE.Color(0x9b4628), c2 = new THREE.Color(0x8a3b21), tmp = new THREE.Color();
    for (let s = 0; s < 4; s++) {
      const pos = [], col = [];
      for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) {
        const v0 = i / NV, v1 = (i + 1) / NV, u0 = -1 + (2 * j) / NU, u1 = -1 + (2 * (j + 1)) / NU;
        const a = rot(P(u0, v0), s), b = rot(P(u1, v0), s), c = rot(P(u1, v1), s), d = rot(P(u0, v1), s);
        pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
        const h = Math.sin(i * 12.9 + j * 78.2 + s * 37.7) * 43758.5; tmp.copy(i % 2 ? c1 : c2).multiplyScalar(0.92 + 0.15 * (h - Math.floor(h)));
        for (let k = 0; k < 6; k++) col.push(tmp.r, tmp.g, tmp.b);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      T.push(geo);
      // cover-tile ribs down the slope
      for (let k = 1; k < NU; k++) {
        const u = -1 + (2 * k) / NU, pts = [0, 0.25, 0.5, 0.75, 1].map((v) => rot(P(u, v), s).add(V(0, 0.035, 0)));
        CV.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 5, 0.04, 5));
      }
      // hip ridge on this face's right edge, round cap at the eave
      const hip = [0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => rot(P(1, v), s).add(V(0, 0.06, 0)));
      R.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hip), 10, 0.085, 6), new THREE.SphereGeometry(0.115, 8, 6).translate(hip[0].x, hip[0].y, hip[0].z));
      // fascia board along the eave, soffit under it, rafter tails
      const fp = [], fi = [];
      for (let i = 0; i <= 16; i++) { const u = -1 + (2 * i) / 16, t = rot(P(u, 0), s); fp.push(t.x, t.y + 0.03, t.z, t.x, t.y - 0.27, t.z); if (i) { const a = (i - 1) * 2; fi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi); fg.computeVertexNormals(); D.push(fg.toNonIndexed());
      const sp = [], si = [];
      for (let i = 0; i <= 16; i++) { const u = -1 + (2 * i) / 16, o = rot(P(u, 0), s).add(V(0, -0.1, 0)), n = rot(V(u * halfIn, yE + 0.1, halfIn), s); sp.push(o.x, o.y, o.z, n.x, n.y, n.z); if (i) { const a = (i - 1) * 2; si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setIndex(si); sg.computeVertexNormals(); SO.push(sg.toNonIndexed());
      for (let i = 1; i < 16; i++) { const u = -1 + (2 * i) / 16, t = rot(P(u, 0), s).add(rot(V(0, -0.2, -0.22), s)); D.push(new THREE.BoxGeometry(0.075, 0.075, 0.3).rotateY(s * Math.PI / 2).translate(t.x, t.y, t.z)); }
    }
  };
  tier(3.25, 3.4, 1.7, 4.35, 1.8, 7);
  // slatted band between the tiers: corner posts, top and bottom plates, vertical slats, a dark back
  const BH = 0.78, BY = 4.35, BW = 1.55;
  for (const [x, z] of [[-BW, -BW], [BW, -BW], [-BW, BW], [BW, BW]]) box(D, 0.13, BH, 0.13, x, BY + BH / 2, z);
  for (const s of [-1, 1]) { box(D, 2 * BW, 0.1, 0.1, 0, BY + 0.05, s * BW); box(D, 0.1, 0.1, 2 * BW, s * BW, BY + 0.05, 0); box(D, 2 * BW, 0.1, 0.1, 0, BY + BH - 0.05, s * BW); box(D, 0.1, 0.1, 2 * BW, s * BW, BY + BH - 0.05, 0); }
  for (let a = -BW + 0.2; a < BW - 0.1; a += 0.2) for (const s of [-1, 1]) { box(Wm, 0.05, BH - 0.2, 0.05, a, BY + BH / 2, s * BW); box(Wm, 0.05, BH - 0.2, 0.05, s * BW, BY + BH / 2, a); }
  box(SO, 2 * BW - 0.1, BH, 2 * BW - 0.1, 0, BY + BH / 2, 0); box(SO, 3.4, 0.05, 3.4, 0, BY + BH + 0.04, 0);
  tier(2.5, BY + BH + 0.08, 0, BY + BH + 1.35, BW, 6);
  // lotus-bud finial
  const apex = BY + BH + 1.35;
  R.push(new THREE.LatheGeometry([[0.001, 0], [0.12, 0], [0.15, 0.04], [0.1, 0.12], [0.13, 0.2], [0.1, 0.28], [0.05, 0.42], [0.02, 0.62], [0.001, 0.7]].map(([x, y]) => new THREE.Vector2(x, y)), 10).translate(0, apex - 0.04, 0));

  const grp = new THREE.Group();
  addMerged(grp, S, stoneM); addMerged(grp, D, darkM); addMerged(grp, Wm, warmM); addMerged(grp, T, tileM); addMerged(grp, CV, coverM); addMerged(grp, R, ridgeM); addMerged(grp, SO, soffitM);
  // lantern on a chain from the crossing beams
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4), darkM); chain.position.set(0, TOPC - 0.28, 0);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc878, emissiveIntensity: 2.0 }));
  lamp.scale.set(1.8, 1.7, 1.8); lamp.position.set(0, TOPC - 0.7, 0);
  const lcap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.14, 8), ridgeM); lcap.position.set(0, TOPC - 0.4, 0);
  grp.add(chain, lamp, lcap);
  grp.scale.setScalar(0.58);
  grp.position.set(gx, gy - 0.08, gz);
  grp.rotation.y = -Math.atan2(C.z - gz, C.x - gx); // the open side looks toward the meadow
  g.add(grp);
}

// a short timber landing stage on the south-east shore, with a lantern post
// a great egret: tapered body with a tail, S-curved neck, small head with a yellow dagger bill, folded wings, thin dark legs
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function egret() {
  const g = new THREE.Group();
  const mat = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const Wh = [], Bk = [], Lg = [];
  Wh.push(new THREE.SphereGeometry(0.1, 12, 8).scale(1.9, 0.88, 0.85).translate(0, 0.3, 0));
  Wh.push(new THREE.ConeGeometry(0.05, 0.28, 8).rotateZ(Math.PI / 2 + 0.25).translate(-0.3, 0.27, 0));
  Wh.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.15, 0.34, 0), V3(0.21, 0.42, 0), V3(0.16, 0.52, 0), V3(0.2, 0.62, 0), V3(0.26, 0.68, 0)]), 12, 0.02, 6));
  Wh.push(new THREE.SphereGeometry(0.036, 8, 6).scale(1.4, 0.9, 0.8).translate(0.285, 0.69, 0));
  for (const s of [-1, 1]) Wh.push(new THREE.SphereGeometry(0.1, 8, 6).scale(1.5, 0.4, 0.55).rotateZ(-0.12).translate(-0.04, 0.32, s * 0.075));
  Bk.push(new THREE.ConeGeometry(0.013, 0.13, 5).rotateZ(-Math.PI / 2).translate(0.39, 0.685, 0));
  for (const s of [-1, 1]) {
    Lg.push(rodBetween(V3(0.02, 0.22, s * 0.03), V3(0.03, 0.03, s * 0.03), 0.008, 4));
    for (const t of [-0.04, 0, 0.04]) Lg.push(rodBetween(V3(0.03, 0.02, s * 0.03), V3(0.03 + 0.05, 0.015, s * 0.03 + t), 0.005, 3));
  }
  addMerged(g, Wh, mat(0xf8f8f2)); addMerged(g, Bk, mat(0xe2b22e, 0.6)); addMerged(g, Lg, mat(0x2a2a2a, 0.8));
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 4, 3), mat(0x111111)); eye.position.set(0.3, 0.7, 0.026); const eye2 = eye.clone(); eye2.position.z = -0.026; g.add(eye, eye2);
  return g;
}

function landing() {
  const g = new THREE.Group();
  const a = 0.42, r = shoreAt(a, 0.15);
  const [sx, sz] = atRho(a, r);
  const dx = Math.cos(a) * RX, dz = Math.sin(a) * RZ; // outward
  const len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
  const L = 7.5, W = 1.5, deckY = 0.42, PX = [0, 1, 2, 3, 4].map((i) => -0.6 + i * 1.8);
  g.position.set(sx, 0, sz);
  g.rotation.y = -Math.atan2(uz, ux);
  const mat = (c, r2 = 0.88, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r2, ...extra });
  const woods = [new THREE.Color(0x9a7650), new THREE.Color(0x86643f), new THREE.Color(0xa88458), new THREE.Color(0x7a5a38)];
  const Pl = [], St = [], Pi = [], Cap = [], Rp = [], Bar = [], Dk = [];
  // planks: separate boards with gaps, each a slightly different tone and thickness, with two nail heads at each end
  for (let i = 0; i < 15; i++) {
    const th = 0.055 + (i % 3) * 0.006, x = -0.8 + i * 0.5;
    Pl.push(paintGeo(new THREE.BoxGeometry(0.455, th, W + (i % 2) * 0.03).translate(x, deckY + th / 2, 0), woods[(i * 7 + (i >> 1)) % 4]));
    for (const z of [-W / 2 + 0.08, W / 2 - 0.08]) Dk.push(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 5).translate(x, deckY + th + 0.003, z));
  }
  // stringers under the deck, bearers across the piles, diagonal braces between the piles on both sides
  for (const z of [-0.55, 0, 0.55]) St.push(new THREE.BoxGeometry(L - 0.4, 0.12, 0.09).translate(-0.8 + (L - 0.4) / 2 - 0.05 + 0.1, deckY - 0.1, z));
  for (const x of PX) St.push(new THREE.BoxGeometry(0.1, 0.1, W + 0.12).translate(x, deckY - 0.2, 0));
  for (const s of [-1, 1]) for (let i = 0; i < PX.length - 1; i++) {
    const z = s * (W / 2 - 0.05); Bar.push(rodBetween(V3(PX[i], -0.2, z), V3(PX[i + 1], deckY - 0.25, z), 0.03, 5), rodBetween(V3(PX[i], deckY - 0.25, z), V3(PX[i + 1], -0.2, z), 0.03, 5));
  }
  // piles: tapered round timbers, a wet dark band at the waterline, a chamfered cap, two rope wraps
  const wet = [];
  for (const s of [-1, 1]) for (const x of PX) {
    const z = s * (W / 2 - 0.05);
    Pi.push(new THREE.CylinderGeometry(0.085, 0.11, 2.2, 8).translate(x, deckY - 0.7, z));
    wet.push(new THREE.CylinderGeometry(0.113, 0.115, 0.3, 8).translate(x, 0.02, z));
    Cap.push(new THREE.ConeGeometry(0.1, 0.07, 8).translate(x, deckY + 0.43, z));
    for (const y of [deckY + 0.28, deckY + 0.2]) Rp.push(new THREE.TorusGeometry(0.093, 0.016, 5, 10).rotateX(Math.PI / 2).translate(x, y, z));
  }
  // rail on the shore side: posts at every pile, a top rail and two sagging ropes
  const zr = -W / 2 + 0.05;
  for (const x of PX) St.push(new THREE.BoxGeometry(0.07, 0.62, 0.07).translate(x, deckY + 0.34, zr));
  St.push(new THREE.BoxGeometry(PX[4] - PX[0] + 0.1, 0.06, 0.09).translate((PX[0] + PX[4]) / 2, deckY + 0.66, zr));
  for (let i = 0; i < 4; i++) for (const y of [0.32, 0.5]) Rp.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(PX[i], deckY + y, zr), V3((PX[i] + PX[i + 1]) / 2, deckY + y - 0.06, zr), V3(PX[i + 1], deckY + y, zr)]), 8, 0.014, 5));
  // cleats on the deck edge and a ladder down at the far end
  for (const x of [1.2, 3.0, 4.8]) Dk.push(new THREE.BoxGeometry(0.2, 0.05, 0.05).translate(x, deckY + 0.085, W / 2 - 0.06), new THREE.BoxGeometry(0.05, 0.05, 0.05).translate(x - 0.07, deckY + 0.06, W / 2 - 0.06), new THREE.BoxGeometry(0.05, 0.05, 0.05).translate(x + 0.07, deckY + 0.06, W / 2 - 0.06));
  const xe = PX[4] + 0.55;
  for (const s of [-1, 1]) Bar.push(rodBetween(V3(xe, deckY + 0.05, s * 0.28), V3(xe + 0.12, -0.5, s * 0.28), 0.025, 5));
  for (let k = 0; k < 5; k++) Bar.push(rodBetween(V3(xe + 0.02 * k, deckY - 0.1 - k * 0.17, -0.28), V3(xe + 0.02 * k, deckY - 0.1 - k * 0.17, 0.28), 0.018, 5));
  addMerged(g, Pl, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }));
  addMerged(g, St, mat(0x6f5236)); addMerged(g, Pi, mat(0x5a4330, 0.92)); addMerged(g, wet, mat(0x2e2a22, 0.6)); addMerged(g, Cap, mat(0x4b3a2a));
  addMerged(g, Rp, mat(0xb59a6a, 0.95)); addMerged(g, Bar, mat(0x7a5f40)); addMerged(g, Dk, mat(0x2b2b2b, 0.5, { metalness: 0.5 }));

  // lantern post: tapered pole, a bracket arm, a framed glass lantern with a cap and finial
  const lx = PX[4] + 0.35, lz = W / 2 - 0.1, pole = [], lan = [];
  pole.push(new THREE.CylinderGeometry(0.035, 0.055, 1.7, 8).translate(lx, deckY + 0.85, lz), new THREE.BoxGeometry(0.15, 0.04, 0.15).translate(lx, deckY + 0.02, lz), rodBetween(V3(lx, deckY + 1.5, lz), V3(lx, deckY + 1.7, lz), 0.03, 6));
  for (const [ox, oz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) lan.push(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4).translate(lx + ox * 0.085, deckY + 1.92, lz + oz * 0.085));
  lan.push(new THREE.CylinderGeometry(0.12, 0.1, 0.03, 8).translate(lx, deckY + 1.76, lz), new THREE.ConeGeometry(0.15, 0.12, 8).translate(lx, deckY + 2.13, lz), new THREE.SphereGeometry(0.025, 6, 4).translate(lx, deckY + 2.22, lz));
  addMerged(g, pole, mat(0x3f3126)); addMerged(g, lan, mat(0x2d2a26, 0.5, { metalness: 0.4 }));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc878, emissiveIntensity: 1.3 }));
  glass.position.set(lx, deckY + 1.92, lz); g.add(glass);

  // a sampan tied up beside the stage, with a mooring rope to the second pile
  const boat = sampan();
  boat.position.set(3.7, 0.0, W / 2 + 1.25); boat.rotation.y = Math.PI / 2 - 0.06;
  g.add(boat);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(6.15, 0.42, W / 2 + 1.15), V3(5.6, 0.3, W / 2 + 0.62), V3(PX[3] + 0.05, deckY + 0.24, W / 2 - 0.05)]), 16, 0.016, 5), mat(0xb59a6a, 0.95)));

  // egrets on two of the piles
  for (const [i, s] of [[2, -1], [4, 1]]) {
    const bird = egret();
    bird.position.set(PX[i], deckY + 0.46, s * (W / 2 - 0.05));
    bird.rotation.y = s > 0 ? 0.6 : Math.PI - 0.5;
    g.add(bird);
  }
  g.userData.boat = boat;
  return g;
}

// lotus pads and a few pink blooms floating in the shallows
function lotus() {
  const g = new THREE.Group();
  const pads = new THREE.InstancedMesh(new THREE.CircleGeometry(0.36, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3b8a45, roughness: 0.7, side: THREE.DoubleSide }), 110);
  const blooms = new THREE.InstancedMesh(new THREE.ConeGeometry(0.12, 0.2, 7).translate(0, 0.1, 0), new THREE.MeshStandardMaterial({ color: 0xffb8d6, emissive: 0x7a3050, emissiveIntensity: 0.18, roughness: 0.6 }), 26);
  const o = new THREE.Object3D();
  let n = 0, b = 0, guard = 0;
  while (n < 110 && guard++ < 4000) {
    const a = rand(0, Math.PI * 2);
    if (Math.abs(Math.atan2(Math.sin(a - 0.42), Math.cos(a - 0.42))) < 0.35) continue; // keep the landing clear
    const patch = Math.sin(a * 4 + 1) > -0.1;
    if (!patch) continue;
    const [x, z] = atRho(a, shoreAt(a, 0.0) + rand(0.03, 0.14));
    o.position.set(x + rand(-0.4, 0.4), 0.03, z + rand(-0.4, 0.4));
    o.rotation.set(0, rand(0, 6.3), 0);
    o.scale.setScalar(rand(0.6, 1.5));
    o.updateMatrix(); pads.setMatrixAt(n++, o.matrix);
    if (b < 26 && rand() < 0.28) { o.scale.setScalar(rand(0.8, 1.2)); o.position.y = 0.05; o.updateMatrix(); blooms.setMatrixAt(b++, o.matrix); }
  }
  pads.count = n; blooms.count = b;
  g.add(pads, blooms);
  return g;
}

// stepping stones from the landing to the bending tree, and four more trees on the meadow
function meadowDetail() {
  const g = new THREE.Group();
  g.add(walkway());
  // an eight-sided open pavilion looking out toward the river; its lantern glows at night
  const gx = -9.5, gz = 11.5, gy = islandY(gx, gz);
  pavilion(g, gx, gy, gz);
  return g;
}

// mossy boulders half sunk along the shore and beside the landing, ringing the pavilion lawn
// real stones: a displaced, strata-banded rock, grey with a mossy top, lichen flecks and a dark wet foot; grouped three or four to a spot
// with fern rosettes tucked in between (replaces the smooth green spheres)
function rockGeo(seed) {
  let geo = new THREE.IcosahedronGeometry(1, 6);
  const h01 = (k) => { const s = Math.sin(k * 91.7 + seed * 17.3) * 43758.5; return s - Math.floor(s); };
  const cuts = Array.from({ length: 11 }, (_, k) => { const a = k * 2.4 + h01(k), y = 1 - 1.7 * (k + 0.5) / 11, q = Math.sqrt(Math.max(0, 1 - y * y)); return [new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), 0.7 + 0.2 * h01(k + 40)]; });
  geo.deleteAttribute('normal'); geo.deleteAttribute('uv');
  const p = geo.attributes.position, v = new THREE.Vector3();
  const nz = (x, y, z, k) => Math.sin(x * 2.3 + k) * Math.sin(y * 2.9 + k * 1.7) * Math.sin(z * 2.1 + k * 0.6) + 0.5 * Math.sin(x * 5.1 + y * 4.3 + k) * Math.sin(z * 5.7 - k);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = 1 + 0.2 * nz(v.x, v.y, v.z, seed) + 0.07 * nz(v.x * 2.2, v.y * 2.2, v.z * 2.2, seed + 3);
    v.multiplyScalar(r);
    for (const [c, d] of cuts) { const over = v.dot(c) - d; if (over > 0) v.addScaledVector(c, -over * 0.88); }   // split faces, like broken granite
    v.y = Math.max(v.y * 0.72, -0.3); v.x *= 1.1;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo = mergeVertices(geo); geo.computeVertexNormals();
  const n = geo.attributes.normal, q = geo.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color(), moss = new THREE.Color(), stone = new THREE.Color();
  for (let i = 0; i < q.count; i++) {
    const y = q.getY(i), up = n.getY(i), h = Math.sin(i * 12.9898 + seed) * 43758.5, f = h - Math.floor(h);
    stone.set(0x7d7a6d).lerp(new THREE.Color(0x6a655a), f).multiplyScalar(0.9 + 0.1 * Math.sin(y * 14 + seed));
    moss.set(0x56822e).lerp(new THREE.Color(0x3f6a22), f);
    const m = THREE.MathUtils.smoothstep(up + 0.12 * nz(q.getX(i) * 2, y * 2, q.getZ(i) * 2, seed), 0.28, 0.62);
    c.copy(stone).lerp(moss, m);
    if (f > 0.93 && m < 0.5) c.lerp(new THREE.Color(0xc4c9ae), 0.5); // lichen
    if (y < -0.12) c.lerp(new THREE.Color(0x2c2b25), 0.55);          // wet foot
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function boulders() {
  const g = new THREE.Group();
  const geos = [rockGeo(1.3), rockGeo(4.1), rockGeo(7.7)];
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const spots = [[0.1, 1.0], [0.9, 0.8], [1.7, 1.15], [2.4, 0.7], [3.3, 0.95], [4.1, 1.2], [4.9, 0.8], [5.7, 1.0], [-0.5, 0.7], [2.9, 1.3]];
  const o = new THREE.Object3D(), ferns = [];
  spots.forEach(([a, s], k) => {
    const [x, z] = atRho(a, shoreAt(a, 0.25) - 0.02);
    const rocks = [[0, 0, 1], [0.9, 0.5, 0.5], [-0.8, 0.7, 0.38], [0.3, -0.9, 0.3]];
    rocks.forEach(([dx, dz, sc], j) => {
      const px = x + dx * s * 0.8, pz = z + dz * s * 0.8;
      if (j && islandY(px, pz) < -0.4) return;
      const m = new THREE.Mesh(geos[(k + j) % 3], mat);
      m.position.set(px, islandY(px, pz) + sc * s * 0.08, pz);
      m.scale.set(s * sc, s * sc * 0.9, s * sc * 0.85); m.rotation.set(rand(-0.15, 0.15), rand(0, 6.2), rand(-0.15, 0.15));
      g.add(m);
    });
    for (let f = 0; f < 3; f++) { const a2 = rand(0, 6.28), rr = s * rand(0.9, 1.5); ferns.push([x + Math.cos(a2) * rr, z + Math.sin(a2) * rr, rand(0.8, 1.4)]); }
  });
  const fm = new THREE.InstancedMesh(rosetteGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), ferns.length);
  ferns.forEach(([x, z, sc], i) => { o.position.set(x, islandY(x, z) - 0.02, z); o.rotation.set(0, rand(0, 6.28), 0); o.scale.setScalar(sc); o.updateMatrix(); fm.setMatrixAt(i, o.matrix); });
  g.add(fm);
  return g;
}


// ---- garden stone: a pair of Vietnamese nghê guardians either side of the path to the pavilion (seated, dog-like body, curled mane, pearl in the
// mouth, as in Huế's imperial stone nghê; shape judged from photos, not measured), a Japanese stone lantern (tōrō) and two groups of tall standing rocks
function statues() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe9e2d3, vertexColors: true, roughness: 0.62 });
  // after dark a lamp at the foot of each lion washes it from below: strongest low down and on what faces forward; the folds stay dark
  const uplit = (m, k, y0, y1) => { m.onBeforeCompile = (s) => {
    s.uniforms.uNight = MOOD.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp, vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vLp, vLn;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ vec3 q = normalize(vLn); float up = clamp(0.42 + 0.5 * q.z - 0.28 * q.y, 0.05, 1.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.42) * ${k.toFixed(2)} * uNight * up * mix(1.0, 0.45, smoothstep(${y0.toFixed(1)}, ${y1.toFixed(1)}, vLp.y)); }`);
  }; m.customProgramCacheKey = () => 'uplit' + k + y0 + y1; return m; };
  uplit(stoneMat, 0.8, 0.0, 2.0);
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xbab4a6, roughness: 0.9 });
  const baseMat = uplit(new THREE.MeshStandardMaterial({ color: 0xbab4a6, roughness: 0.9 }), 0.42, 0.3, 0.6);
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2824, roughness: 0.6 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xe9e3d2, roughness: 0.3, metalness: 0.1 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xff9a40, emissiveIntensity: 1.2, roughness: 0.5 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const put = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const q = geo.clone(); q.deleteAttribute('uv');
    M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)); q.applyMatrix4(M);
    return q.index ? q.toNonIndexed() : q;
  };
  const SP = new THREE.SphereGeometry(1, 14, 10), BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 12), CN = new THREE.ConeGeometry(1, 1, 8);
  const build = (parts, mat) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; m.receiveShadow = true; return m; };

  const PET = new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2); // half a petal, standing on its base, drawn to a point
  { const p = PET.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (1 - 0.3 * y * y), y + 0.22 * y ** 6, p.getZ(i) * (1 - 0.35 * y)); } PET.computeVertexNormals(); }
  const TOR = (r, t, a = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, 16, a);
  let ngheG = null; const ngheWait = [];
  new GLTFLoader().load('/models/nghe.glb', (f) => { f.scene.traverse((o) => { if (o.isMesh && !ngheG) ngheG = o.geometry; }); ngheWait.forEach((fn) => fn(ngheG)); });
  const ngheGeo = (fn) => (ngheG ? fn(ngheG) : ngheWait.push(fn));
  const nghe = () => {
    const pl = [], dk = [], PZ = -0.1;
    // plinth: paved pad, base slab, two rows of carved lotus petals with a recessed waist between them (a lotus in each panel), moulded cap
    const slab = (w, d, y0, y1, list = pl) => list.push(put(BX, 0, (y0 + y1) / 2, PZ, w, y1 - y0, d));
    slab(2.3, 2.6, -0.14, 0.03); slab(2.12, 2.42, 0.03, 0.06);
    slab(1.62, 1.92, 0.06, 0.13); slab(1.54, 1.84, 0.13, 0.155); slab(1.26, 1.56, 0.15, 0.45, dk);
    slab(1.46, 1.76, 0.435, 0.46); slab(1.56, 1.86, 0.46, 0.515); slab(1.5, 1.8, 0.515, 0.532);
    for (let f = 0; f < 4; f++) {
      const face = [], side = f % 2, wide = side ? 1.56 : 1.26, zf = (side ? 1.26 : 1.56) / 2, n = side ? 9 : 7;
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * ((wide + 0.12) / n), w = (wide + 0.12) / n * 0.54;
        face.push(put(PET, x, 0.15, zf + 0.055, w * 1.06, 0.105, 0.036, 0.3), put(PET, x, 0.155, zf + 0.074, w * 0.6, 0.068, 0.026, 0.3));
        face.push(put(PET, x, 0.44, zf + 0.055, w * 1.06, -0.09, 0.036, -0.3), put(PET, x, 0.436, zf + 0.072, w * 0.6, -0.056, 0.026, -0.3));
      }
      // an open lotus in the middle of the waist, a bud each side
      for (const a of [-1.15, -0.62, 0, 0.62, 1.15]) face.push(put(PET, Math.sin(a) * 0.03, 0.262, zf + 0.008 + (a ? 0 : 0.012), 0.036, 0.095, 0.026, 0, 0, -a));
      for (const s of [-1, 1]) face.push(put(PET, s * 0.3, 0.27, zf + 0.006, 0.032, 0.075, 0.022), put(TOR(0.11, 0.011, 1.7), s * 0.2, 0.31, zf, 1, 1, 0.8, 0, 0, s > 0 ? 3.6 : 4.1));
      const R = new THREE.Matrix4().makeRotationY(f * Math.PI / 2), T = new THREE.Matrix4().makeTranslation(0, 0, PZ);
      for (const g2 of face) { g2.applyMatrix4(R).applyMatrix4(T); pl.push(g2); }
    }
    // the carved lion itself is sculpted in Blender (tools/nghe.py) and shared by both statues
    const grp = new THREE.Group();
    grp.add(build(pl, baseMat), build(dk, new THREE.MeshStandardMaterial({ color: 0x97917f, roughness: 0.95 })));
    const body = new THREE.Mesh(new THREE.BufferGeometry(), stoneMat); body.position.y = 0.53; body.castShadow = true; body.receiveShadow = true; grp.add(body);
    ngheGeo(geo => { body.geometry = geo; });
    return grp;
  };
  // the pair at the gate, one each side of the walk, facing whoever lands
  const { gx: gx0, gz: gz0, ux, uz, at: pairAt } = guardians(), gateYaw = Math.atan2(-ux, -uz);
  let first = true;
  for (const [x, z] of pairAt) {
    const n = nghe(), y = islandY(x, z);
    if (y < 0.15) continue;
    n.position.set(x, y - 0.05, z); n.rotation.y = gateYaw; n.scale.set(first ? 0.95 : -0.95, 0.95, 0.95); first = false;
    g.add(n);
  }
  // stone garden lantern (đèn đá sân vườn): four-sided, lotus foot, tapered post, a light house with a round moon window in each face, a swept hip roof and a lotus-bud cap
  const square = (pts) => { const q = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x * Math.SQRT2, y)), 4).rotateY(Math.PI / 4).toNonIndexed(); q.deleteAttribute('uv'); q.computeVertexNormals(); return q; };
  const lantern = (x, z) => {
    const y = islandY(x, z); if (y < 0.4) return;
    const st = [], gl = [];
    st.push(square([[0, 0], [0.42, 0], [0.42, 0.08], [0.36, 0.1], [0.36, 0.16], [0.2, 0.2], [0.15, 0.3], [0.12, 0.78], [0.16, 0.84], [0.28, 0.9], [0.3, 0.97], [0, 0.97]]));
    for (let f = 0; f < 4; f++) for (const [ry, up, w] of [[0.16, 1, 0.3], [0.94, -1, 0.24]]) for (const k of [-1, 0, 1]) { const q = put(PET, k * w * 0.62, ry, w * 0.72, w * 0.3, 0.1 * up, 0.05, 0.5 * up); q.applyMatrix4(new THREE.Matrix4().makeRotationY(f * Math.PI / 2)); st.push(q); }
    gl.push(put(BX, 0, 1.17, 0, 0.36, 0.36, 0.36));
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) st.push(put(BX, a * 0.2, 1.17, b * 0.2, 0.07, 0.4, 0.07));
    for (let f = 0; f < 4; f++) {
      const sh = new THREE.Shape([[-0.18, -0.2], [0.18, -0.2], [0.18, 0.2], [-0.18, 0.2]].map(([a, b]) => new THREE.Vector2(a, b))); const h = new THREE.Path(); h.absarc(0, 0, 0.125, 0, Math.PI * 2, true); sh.holes.push(h);
      const q = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }).translate(0, 1.17, 0.185).rotateY(f * Math.PI / 2); q.deleteAttribute('uv'); st.push(q);
      for (const [w, h2] of [[0.02, 0.25], [0.25, 0.02]]) { const b = put(BX, 0, 1.17, 0.2, w, h2, 0.02); b.applyMatrix4(new THREE.Matrix4().makeRotationY(f * Math.PI / 2)); st.push(b); }
    }
    st.push(square([[0, 1.36], [0.42, 1.38], [0.46, 1.42], [0.44, 1.46], [0.3, 1.52], [0.19, 1.6], [0.1, 1.72], [0, 1.73]]), put(SP, 0, 1.78, 0, 0.075, 0.09, 0.075), put(CN, 0, 1.88, 0, 0.045, 0.1, 0.045));
    const grp = new THREE.Group(); grp.add(build(st, plinthMat), build(gl, glowMat));
    grp.position.set(x, y - 0.03, z); grp.rotation.y = 0.3; grp.scale.setScalar(0.85); g.add(grp);
  };
  for (const [x, z] of LANTERNS) lantern(x, z);
  // low stone lamps along the walk, on alternate sides: a short post, a glowing band, a cap
  const lamps = [], post = [], band = [];
  [30, 47, 63, 79, 95].forEach((i, k) => {
    const P = walk(), a = P[i - 1], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), s = k % 2 ? 0.92 : -0.92, x = P[i].x - ((b.z - a.z) / l) * s, z = P[i].z + ((b.x - a.x) / l) * s, y = islandY(x, z);
    post.push(put(CY, x, y + 0.13, z, 0.075, 0.3, 0.075), put(CY, x, y + 0.405, z, 0.095, 0.035, 0.095), put(CY, x, y + 0.01, z, 0.11, 0.05, 0.11)); band.push(put(CY, x, y + 0.335, z, 0.06, 0.11, 0.06));
    lamps.push([x, z, 0.75, 2.6, 0.45]);
  });
  g.add(build(post, plinthMat), build(band, glowMat));
  // after dark: a warm pool under each stone lantern and the pavilion lantern, and a softer one on the two lions at the landing gate
  {
    const spots = [[-13.2, 7.4, 1.25, 6, 0.7], [-5.8, 15.5, 1.25, 6, 0.7], [PAV.x, PAV.z, 1.7, 8, 1.0], [gx0, gz0, 1.5, 4.6, 0], ...lamps]
      .filter(([x, z]) => islandY(x, z) > 0.3)
      .map(([x, z, hy, r, halo]) => ({ x, z, y: islandY(x, z) + 0.12, hy: islandY(x, z) + hy, r, halo }));
    g.add(lightPools(spots, { power: 2.1, color: 0xffc47a }));
  }
  // tall standing rocks, in twos and threes, set into the lawn
  const geos = [rockGeo(2.2), rockGeo(5.4), rockGeo(8.8)];
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  for (const [cx, cz, list] of [[3.2, 19.5, [[0, 0, 1.0, 2.0], [1.3, 0.5, 0.7, 1.3], [-1.2, 0.8, 0.55, 0.9]]], [-15.5, 17.5, [[0, 0, 0.8, 1.6], [1.0, -0.6, 0.6, 1.0]]], [-1.5, 6.0, [[0, 0, 0.6, 1.1], [0.8, 0.4, 0.4, 0.7]]]]) {
    list.forEach(([dx, dz, sc, ht], j) => {
      const x = cx + dx, z = cz + dz, y = islandY(x, z); if (y < 0.4) return;
      const m = new THREE.Mesh(geos[j % 3], rockMat);
      m.position.set(x, y + sc * 0.2, z); m.scale.set(sc, ht, sc * 0.85); m.rotation.set(rand(-0.08, 0.08), rand(0, 6.2), rand(-0.08, 0.08));
      m.castShadow = true; g.add(m);
    });
  }
  return g;
}

// colour drifts, one colour per bed, packed tight on a bed of green: bougainvillea round the pavilion, coral ixora, white jasmine, yellow cosmos, lilac
function drifts() {
  const g = new THREE.Group(), o = new THREE.Object3D(), tint = new THREE.Color();
  // colour, centre x, z, radius, flowers, kind: one colour per bed, packed so each reads as a block of colour with leaves round the edge
  const beds = [
    [0xe0357f, -9.5, 11.5, 4.8, 520, 'cup'], [0xff7a2e, 4, 21, 3.4, 360, 'multi'], [0xf6f3ea, -16, 17, 3.0, 320, 'open'],
    [0xf7c52b, 13, 17, 3.0, 300, 'cup'], [0xa57be8, -3, 26, 2.8, 280, 'open'], [0xff8fb8, 9, 8, 2.4, 230, 'open'],
  ];
  const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const rosette = rosetteGeo();
  const cushions = new THREE.InstancedMesh(rosette, leafMat, Math.ceil(beds.reduce((a, b) => a + b[4] / 5, 0)));
  let cn = 0;
  const spot = (cx, cz, rad, spread) => {
    for (let guard = 0; guard < 40; guard++) {
      const a = rand(0, 6.283), r = rad * Math.sqrt(rand()) * spread, x = cx + Math.cos(a) * r * 1.3, z = cz + Math.sin(a) * r;
      if (islandY(x, z) < 0.55 || built(x, z, 0.12)) continue; // never inside the pavilion plinth
      return { x, z, r: r / rad };
    }
    return null;
  };
  for (const [hex, cx, cz, rad, count, kind] of beds) {
    const mesh = new THREE.InstancedMesh(bloomGeo(kind, hex), flowerMat, count);
    let n = 0;
    for (let i = 0; i < count; i++) {
      const p = spot(cx, cz, rad, 1); if (!p) continue;
      o.position.set(p.x, islandY(p.x, p.z) + 0.02, p.z); o.rotation.set(rand(-0.14, 0.14), rand(0, 6.283), rand(-0.14, 0.14));
      o.scale.setScalar(rand(0.85, 1.4) * (1 - 0.3 * p.r * p.r)); o.updateMatrix(); mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n++, tint.setScalar(rand(0.86, 1.08)));
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; g.add(mesh);
    for (let k = 0; k < Math.round(count / 5) && cn < cushions.count; k++) {
      const p = spot(cx, cz, rad, 1.05); if (!p) continue;
      o.position.set(p.x, islandY(p.x, p.z), p.z); o.rotation.set(0, rand(0, 6.283), 0); o.scale.setScalar(rand(0.9, 1.7)); o.updateMatrix(); cushions.setMatrixAt(cn++, o.matrix);
    }
  }
  cushions.count = cn; g.add(cushions);
  // fallen petals on the path
  const petals = new THREE.InstancedMesh(new THREE.CircleGeometry(0.07, 5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffc2d8, roughness: 0.7, side: THREE.DoubleSide }), 90);
  for (let i = 0; i < 90; i++) {
const p = walk()[Math.floor(rand(20, 110))], x = p.x + rand(-0.7, 0.7), z = p.z + rand(-0.7, 0.7);
    o.position.set(x, islandY(x, z) + 0.05, z); o.rotation.set(0, rand(0, 6), 0); o.scale.setScalar(rand(0.7, 1.4)); o.updateMatrix(); petals.setMatrixAt(i, o.matrix);
  }
  g.add(petals);
  return g;
}

// pollen drifting in the light and a few butterflies over the beds
function airLife() {
  const g = new THREE.Group();
  const N = 140, base = new Float32Array(N * 3), pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = rand(0, 6.283), r = Math.sqrt(rand()) * 0.8;
    base.set([C.x + Math.cos(a) * RX * r * 0.9, rand(0.8, 5.5), C.z + Math.sin(a) * RZ * r * 0.9], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pollenMat = new THREE.PointsMaterial({ color: 0xfff1b0, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false });
  const pollen = new THREE.Points(geo, pollenMat); pollen.frustumCulled = false;
  g.add(pollen);
  const kinds = butterflyMaterials(), wingMat = kinds[0], wingMat2 = kinds[2];
  const flies = [];
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    const geoW = butterflyWing(0.3), km = kinds[i % 4];
    const wl = new THREE.Mesh(geoW, km), wr = new THREE.Mesh(geoW, km);
    wr.scale.x = -1; b.add(wl, wr); g.add(b);
    flies.push({ b, wl, wr, cx: [-9.5, 4, -16, 13, -3, 9, 0][i], cz: [11.5, 21, 17, 17, 26, 8, 15][i], ph: rand(0, 6.28), sp: rand(0.35, 0.6), r: rand(2.5, 4.5) });
  }
  return {
    group: g, mats: kinds, pollenMat,
    update(t) {
      const night = MOOD.uNight.value;
      for (let i = 0; i < N; i++) {
        pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + i) * 0.9;
        pos[i * 3 + 1] = base[i * 3 + 1] + Math.sin(t * 0.5 + i * 1.7) * 0.5;
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.27 + i * 0.7) * 0.9;
      }
      geo.attributes.position.needsUpdate = true;
      pollenMat.opacity = 0.8 * (1 - night);
      for (const f of flies) {
        const a = t * f.sp + f.ph;
        f.b.visible = night < 0.6;
        f.b.position.set(f.cx + Math.cos(a) * f.r, islandY(f.cx, f.cz) + 1.2 + Math.sin(a * 2.3) * 0.5, f.cz + Math.sin(a * 1.3) * f.r * 0.8);
        f.b.rotation.y = -a + 1.2;
        const flap = Math.sin(t * 16 + f.ph) * 0.9;
        f.wl.rotation.z = flap; f.wr.rotation.z = -flap;
      }
    },
  };
}

// the pond's shaders know nothing about the city's day / sunset / night: give each one the mood tint
function moodTint(group, flat) {
  group.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (m.isShaderMaterial && !m.userData.tinted) {
        m.userData.tinted = true;
        m.uniforms.uTintMood = MOOD.uTint;
        m.fragmentShader = 'uniform vec3 uTintMood;\n' + m.fragmentShader.replace(/\}\s*$/, '  gl_FragColor.rgb *= uTintMood;\n}');
      } else if (m.isMeshBasicMaterial && !m.userData.base) {
        m.userData.base = m.color.clone();
        flat.push(m);
      }
    }
  });
}

export function buildPostcard() {
  // swap the pond's bank for the islet's ground and outline while its meadow, flowers and trees are made
  const keep = { ...site };
  site.ground = (x, z) => islandY(x, z);
  site.onLand = (x, z) => onLand(x, z) && islandY(x, z) > 0.3 && !built(x, z);
  site.shore = () => -99;
  site.grass = 56000;

  const group = new THREE.Group();
  const bushes = leaves([[-8.6, 1.4, 8.2, 0.9], [-7.4, 1.0, 8.8, 0.6], [-9.8, 1.6, 7.4, 1.0], [10.5, 1.9, 9, 1.1], [-14, 1.2, 14, 1.4], [14, 1.4, 15, 1.6], [-4, 1.3, 26, 1.3], [8, 1.3, 25, 1.2], [-20, 1.0, 14, 1.0], [19, 1.1, 20, 1.1], [-12, 1.1, 22, 1.0], [2, 1.2, 12, 0.9], [14, 1.0, 11, 0.9]], 150, 0.29);
  const arch = tree(2.4, false); // finer leaves than the pond's, so the canopy does not look blocky from the air
  arch.scale.y = 1.42; // branches lifted so the whole bridge tower shows under them
  const blades = grass(), flower = flowers();
  const dock = landing();
  const air = airLife();
  const bedsGroup = drifts();
  group.add(islandMesh(), foam(), reeds(), arch, blades, flower, rocks(), bushes, dock, lotus(), meadowDetail(), boulders(), statues(), bedsGroup, air.group);
  Object.assign(site, keep);

  // calmer, warmer greens and a quieter bark than the pond's: the islet stands beside the river parks, so it uses their range
  const CALM = [['vec3(0.45, 0.78, 0.015)', 'vec3(0.25, 0.43, 0.045)'], ['vec3(0.045, 0.26, 0.012)', 'vec3(0.05, 0.19, 0.022)'], ['vec3(0.50, 0.82, 0.02)', 'vec3(0.29, 0.47, 0.07)'], ['vec3(0.022, 0.19, 0.022)', 'vec3(0.04, 0.17, 0.03)'],
    ['vec3(0.24, 0.55, 0.04)', 'vec3(0.17, 0.34, 0.05)'], ['vec3(0.012, 0.007, 0.006)', 'vec3(0.075, 0.055, 0.042)'], ['vec3(0.14, 0.075, 0.032)', 'vec3(0.20, 0.145, 0.10)'], ['vec3(1.0, 0.55, 0.14)', 'vec3(0.34, 0.26, 0.17)']];
  group.traverse((o) => { if (o.material?.isShaderMaterial) for (const [a, b] of CALM) o.material.fragmentShader = o.material.fragmentShader.replaceAll(a, b); });
  const flat = [];
  moodTint(group, flat);

  const yaw = Math.atan2(-DIR.x, -DIR.z);
  const mid = new THREE.Vector3(C.x * SCALE, 0, C.z * SCALE).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  group.scale.setScalar(SCALE);
  group.rotation.y = yaw;
  group.position.set(ISLE.x - mid.x, WATER_Y, ISLE.z - mid.z);
  // full-grown trees from the city's own set, placed in metres: rain-tree greens at the back, white and pink frangipani by the walk
  group.updateMatrixWorld(true);
  const grove = new THREE.Group(), spot = ([x, z, s], i) => { const p = group.localToWorld(new THREE.Vector3(x, islandY(x, z) - 0.05, z)); return { x: p.x, y: p.y, z: p.z, s, ry: i * 2.1 }; };
  grove.add(plant(shadeTree(711, [0x2a6a20, 0x347826, 0x44842a]), [[-17, 19, 1.1], [13.5, 23, 1.2], [-8, 25.5, 1.0]].map(spot), false),
    plant(shadeTree(713, [0x2f7024, 0x3f7f2c], [0xfffaf0, 0xfff0d8]), [[-20.5, 8.5, 0.72], [21, 9.5, 0.75]].map(spot), false),
    plant(shadeTree(715, [0x2f7024, 0x3f7f2c], [0xf4a6b8, 0xe87a98]), [[2.5, 12.6, 0.62]].map(spot), false));
  const outer = new THREE.Group(); outer.add(group, grove);
  outer.userData.noMirror = true;

  // standing on the meadow under the bending tree, as the pond's own camera did (EYE is in pond coordinates)
  const eye = EYE.clone().multiplyScalar(SCALE).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(group.position);
  const look = eye.clone().addScaledVector(DIR, 40).add(new THREE.Vector3(0, 4.2, 0));
  // the way there on the City tour: over the timber landing, between the two lions, round the bending tree to that spot
  // [camera, point it looks at], in pond coordinates; it stays clear of the lions (z 19.1) and goes behind the pink frangipani
  const WAY = [[[33, 4.4, 26], [10, 2.6, 8]], [[26.6, 2.9, 22.2], [8, 2.7, 7]], [[20.4, 2.7, 19.1], [6, 3, 5]], [[15.6, 2.8, 15.8], [4, 3.4, 3]],
    [[11.3, 3, 14.4], [3, 4, 0]], [[7, 3.1, 15.9], [2, 4.5, -4]], [[3, 3.1, 16.5], [0.5, 5, -7]]];
  const along = (k, end) => new THREE.CatmullRomCurve3([...WAY.map((w) => group.localToWorld(new THREE.Vector3(...w[k]))), end]);
  const middle = ISLE.clone();
  return {
    group: outer,
    eye,
    look,
    way: { eyes: along(0, eye), looks: along(1, look), secs: 11 },
    update(t, camera) {
      shared.uTime.value = t;
      const near = camera.position.distanceTo(middle) < 170;  // the 56,000 blades and the flowers only close up
      blades.visible = near; flower.visible = near; bedsGroup.visible = near;
      air.update(t);
      dock.userData.boat.position.y = 0.02 + 0.025 * Math.sin(t * 1.3);
      dock.userData.boat.rotation.z = 0.02 * Math.sin(t * 1.1 + 1);
      for (const m of flat) m.color.copy(m.userData.base).multiply(MOOD.uTint.value);
    },
  };
}
