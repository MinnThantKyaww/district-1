// The Grab driver on the phone (grab1.glb, pose "call"): sets the left arm, hand and every finger on the skeleton again, without Blender.
// The phone leans from the ear (its top just under the helmet edge) to the mouth; the palm lies behind it, four fingers over its front edge,
// the thumb along the back edge, the elbow open enough for a real arm. It moves only the left arm; make-people.py makes everything else.
// Run after make-people.py: node scripts/call-pose.mjs [out.glb]     Settings: cfg, below.
import * as THREE from 'three';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.window = globalThis; globalThis.self = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, set src(v) {}, style: {} }) };
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
const R = fileURLToPath(new URL('../', import.meta.url));
function rig(dir) {
  const b = fs.readFileSync(`${R}assets-src/rocketbox/${dir}/${dir}.fbx`);
  const g = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  return g;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (a) => V(a[0], a[2], -a[1]);            // Blender axes (z up) -> three (y up)
const rad = THREE.MathUtils.degToRad;
class Rig {
  constructor(g) {
    this.g = g; g.scale.setScalar(0.01); this.bones = {}; g.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) this.mesh = o; });
    this.rest = Object.fromEntries(Object.entries(this.bones).map(([k, b]) => [k, [b.position.clone(), b.quaternion.clone(), b.scale.clone()]]));
    this.reset(); this.bind = this.mesh.bindMatrix.clone(); this.bindInv = this.mesh.skeleton.boneInverses;
    this.restFoot = Object.fromEntries(['L', 'R'].map(s => [s, this.head(`Bip01_${s}_Toe0`).sub(this.head(`Bip01_${s}_Foot`))]));
  }
  reset() { for (const [k, r] of Object.entries(this.rest)) { const b = this.bones[k]; b.position.copy(r[0]); b.quaternion.copy(r[1]); b.scale.copy(r[2]); } this.g.updateMatrixWorld(true); }
  head(n) { return V().setFromMatrixPosition(this.bones[n].matrixWorld); }
  turn(n, q) {
    const b = this.bones[n], w = b.matrixWorld, p = V().setFromMatrixPosition(w);
    const m = new THREE.Matrix4().makeTranslation(p).multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(new THREE.Matrix4().makeTranslation(p.clone().negate())).multiply(w);
    m.premultiply(b.parent.matrixWorld.clone().invert()).decompose(b.position, b.quaternion, b.scale); b.updateMatrixWorld(true);
  }
  aim(n, child, dir) { this.turn(n, new THREE.Quaternion().setFromUnitVectors(this.head(child).sub(this.head(n)).normalize(), dir.clone().normalize())); }
  reach(side, wrist, pole) {
    const [up, fore, hand] = ['UpperArm', 'Forearm', 'Hand'].map(n => `Bip01_${side}_${n}`), s = this.head(up), a = this.head(fore).distanceTo(s), b = this.head(hand).distanceTo(this.head(fore));
    const to = wrist.clone().sub(s), d = Math.min(to.length(), (a + b) * 0.995), n = to.normalize(), x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(a * a - x * x, 0));
    const p = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), elbow = s.clone().addScaledVector(n, x).addScaledVector(p, h);
    this.aim(up, fore, elbow.clone().sub(s)); this.aim(fore, hand, s.clone().addScaledVector(n, d).sub(elbow));
  }
  body(spec) {   // everything but the arms
    this.reset(); const X = V(1, 0, 0), rx = (a, v) => B(v).applyAxisAngle(X, a);
    this.turn('Bip01_Spine1', new THREE.Quaternion().setFromAxisAngle(X, spec.lean));
    ['L', 'R'].forEach((s, i) => { const x = s === 'L' ? 1 : -1, b = n => `Bip01_${s}_${n}`, a = spec.thigh[i], k = spec.knee[i];
      this.aim(b('Thigh'), b('Calf'), rx(a, [x * spec.spread, 0, -1])); this.aim(b('Calf'), b('Foot'), rx(a + k, [x * spec.spread * 0.3, 0, -1])); this.aim(b('Foot'), b('Toe0'), this.restFoot[s]); });
  }
  arm(side, [wrist, pole, twist, point], curl) {
    const x = side === 'L' ? 1 : -1, b = n => `Bip01_${side}_${n}`;
    this.reach(side, B(wrist), B(pole));
    if (twist) { const ax = this.head(b('Hand')).sub(this.head(b('Forearm'))).normalize(); for (const n of ['Forearm', 'Hand']) this.turn(b(n), new THREE.Quaternion().setFromAxisAngle(ax, rad(twist * 0.5))); }
    if (point) this.aim(b('Hand'), b('Finger2'), B(point));
    const ac = this.head(b('Finger4')).sub(this.head(b('Finger1'))).normalize();
    for (const f of '1234') for (const n of [`Finger${f}`, `Finger${f}1`, `Finger${f}2`]) this.turn(b(n), new THREE.Quaternion().setFromAxisAngle(ac, rad(-x * curl * 0.7)));
  }
  shift(hips) { const h = this.head('Bip01_L_Thigh').add(this.head('Bip01_R_Thigh')).multiplyScalar(0.5); return V(0, hips[1] - h.y, -hips[0] - h.z); }
  mats() { const wm = this.mesh.matrixWorld.clone(); return this.mesh.skeleton.bones.map((b, i) => b.matrixWorld.clone().multiply(this.bindInv[i]).multiply(this.bind)); }
}
const CALL = { thigh: [-1.34, -1.34], knee: [1.24, 1.24], lean: 0.14, spread: 0.09, curl: 40, hips: [0.24, 0.9],
  ik: [[[0.15, -0.11, 1.48], [1, -0.4, -1], -50, [-0.25, 0.1, 1]], [[-0.3, -0.64, 1.14], [-0.7, 0.3, -1], 0, null]] };
function blend(M, idx, wt, i) {
  const e = new Float64Array(16); let s = 0; for (let k = 0; k < 4; k++) { const w = wt.getComponent(i, k); if (!w) continue; s += w; const m = M[idx.getComponent(i, k)].elements; for (let j = 0; j < 16; j++) e[j] += m[j] * w; }
  return new THREE.Matrix4().fromArray(Array.from(e, v => v / s));
}
async function open(path) {
  await MeshoptDecoder.ready; const b = fs.readFileSync(path), l = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + l)), bin = b.slice(20 + l + 8);
  const views = j.bufferViews.map(v => { const e = v.extensions?.EXT_meshopt_compression; if (!e) return bin.slice(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); const o = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(o, e.count, e.byteStride, bin.slice(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return o; });
  const T = { 5123: [Uint16Array, 65535], 5122: [Int16Array, 32767], 5126: [Float32Array, 1], 5125: [Uint32Array, 1], 5120: [Int8Array, 127] }, N = { SCALAR: 1, VEC2: 2, VEC3: 3 };
  const acc = (i) => { const a = j.accessors[i], [C, q] = T[a.componentType], n = N[a.type], v = j.bufferViews[a.bufferView], st = v.byteStride ?? v.extensions?.EXT_meshopt_compression?.byteStride ?? C.BYTES_PER_ELEMENT * n, u = views[a.bufferView], out = new Float64Array(a.count * n); const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), g = { 5123: 'getUint16', 5122: 'getInt16', 5126: 'getFloat32', 5125: 'getUint32', 5120: 'getInt8' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[g]((a.byteOffset ?? 0) + k * st + c * C.BYTES_PER_ELEMENT, true) / (a.normalized ? q : 1); return out; };
  return { b, j, bin, views, acc };
}
function nodeGeo(G, name) { const n = G.j.nodes.find(n => n.name === name), p = G.j.meshes[n.mesh].primitives[0], s = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0]; const P = G.acc(p.attributes.POSITION).map((v, i) => v * s[i % 3] + t[i % 3]); return { n, p, P, N: G.acc(p.attributes.NORMAL), uv: G.acc(p.attributes.TEXCOORD_0), I: G.acc(p.indices) }; }
const Q = THREE.Quaternion;
const cfg = { top: [0.101, 1.655, -0.165], tilt: 41.1352, lean: 0.012, yaw: 6, size: [0.0085, 0.149, 0.072],
  grip: [0.0018, -0.0152], phi: 33.3083, tip: -7.3084, off: 0.024, pole: [0.6, -1, 0.1], clav: [0, 6, -7] };
function phoneFrame(c) {   // u: up the phone, w: to its front edge, n: out of its back (away from the face)
  const t = rad(c.tilt); let u = V(c.lean / c.size[1], Math.sin(t), -Math.cos(t)).normalize(), n = V(1, 0, 0).applyAxisAngle(u, -rad(c.yaw)); n.addScaledVector(u, -n.dot(u)).normalize(); const w = V().crossVectors(n, u).negate().normalize();
  if (w.z < 0) w.negate(); return { u, w, n, c: V(...c.top).addScaledVector(u, -c.size[1] / 2) };
}
function solve(r, c = cfg, log = false, eff = 1) {
  r.body(CALL); const sh = r.shift(CALL.hips); r.arm('R', CALL.ik[1], CALL.curl);
  const b = n => 'Bip01_L_' + n, F = phoneFrame(c); F.c.sub(sh);
  ['x', 'y', 'z'].forEach((a, i) => r.turn(b('Clavicle'), new Q().setFromAxisAngle(V(+(i === 0), +(i === 1), +(i === 2)), rad(c.clav[i]))));
  // hand frame wanted: d = wrist to middle knuckle, p = out of the palm (toward the phone)
  const ph = rad(c.phi), d = F.u.clone().multiplyScalar(Math.cos(ph)).addScaledVector(F.w, Math.sin(ph)), side = V().crossVectors(d, F.n).normalize(); d.applyAxisAngle(side, 0);
  const back = F.n.clone(), tp = rad(c.tip); d.multiplyScalar(Math.cos(tp)).addScaledVector(back, -Math.sin(tp)).normalize(); const pn = back.clone().negate(); pn.addScaledVector(d, -pn.dot(d)).normalize();
  const L = r.head(b('Finger2')).distanceTo(r.head(b('Hand'))), kn = F.c.clone().addScaledVector(F.u, c.grip[0]).addScaledVector(F.w, c.grip[1]).addScaledVector(F.n, c.off), wrist = kn.clone().addScaledVector(d, -L);
  const S0 = r.head(b('UpperArm')); r.reach('L', wrist, V(...c.pole));
  const frame = () => { const h = r.head(b('Hand')), x = r.head(b('Finger2')).sub(h).normalize(), y = r.head(b('Finger1')).sub(r.head(b('Finger4'))), z = V().crossVectors(x, y).normalize(); return [x, z]; };   // z: palm or back, sign found below
  const basis = (x, z) => new THREE.Matrix4().makeBasis(x, z, V().crossVectors(x, z));
  r.sign ??= (() => { return 1; })();
  let [x, z] = frame(); const zs = z.clone().multiplyScalar(r.palm);
  const q = new Q().setFromRotationMatrix(basis(d, pn).multiply(basis(x, zs).transpose()));
  // share the roll: half of the turn about the forearm goes to the forearm itself, as a real one does
  const fa = r.head(b('Hand')).sub(r.head(b('Forearm'))).normalize(), tw = 2 * Math.atan2(V(q.x, q.y, q.z).dot(fa), q.w), roll = ((tw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  r.turn(b('Forearm'), new Q().setFromAxisAngle(fa, roll * 0.6)); [x, z] = frame();
  r.turn(b('Hand'), new Q().setFromRotationMatrix(basis(d, pn).multiply(basis(x, z.multiplyScalar(r.palm)).transpose())));
  const hz = c.size.map(v => v / 2), sd = (p) => { const e = p.clone().sub(F.c), a = Math.abs(e.dot(F.n)) - hz[0], h = Math.abs(e.dot(F.u)) - hz[1], k = Math.abs(e.dot(F.w)) - hz[2]; return Math.hypot(Math.max(a, 0), Math.max(h, 0), Math.max(k, 0)) + Math.min(Math.max(a, h, k), 0); };
  const local = (p) => { const e = p.clone().sub(F.c); return [e.dot(F.n), e.dot(F.u), e.dot(F.w)]; };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rep = [];
  for (const f of ['1', '2', '3', '4', '0']) {
    const N = [`Finger${f}`, `Finger${f}1`, `Finger${f}2`].map(b), R0 = f === '0' ? 0.0098 : f === '4' ? 0.0068 : 0.0078, keep = N.map(n => { const k = r.bones[n]; return [k.position.clone(), k.quaternion.clone(), k.scale.clone()]; });
    const tipLen = r.head(N[2]).distanceTo(r.head(N[1])) * (f === '0' ? 0.85 : 0.95);
    const put = (a) => { N.forEach((n, i) => { const k = r.bones[n]; k.position.copy(keep[i][0]); k.quaternion.copy(keep[i][1]); k.scale.copy(keep[i][2]); }); r.bones[N[0]].updateMatrixWorld(true);
      const dir = r.head(N[1]).sub(r.head(N[0])).normalize(); r.turn(N[0], new Q().setFromAxisAngle(pn, a[3])); 
      const ax = V().crossVectors(r.head(N[1]).sub(r.head(N[0])).normalize(), f === '0' ? pn.clone().addScaledVector(d, 0).normalize() : pn).normalize();
      if (f === '0') { r.turn(N[0], new Q().setFromAxisAngle(d, a[0])); const ty = V().crossVectors(r.head(N[2]).sub(r.head(N[1])).normalize(), F.w).normalize(); r.turn(N[1], new Q().setFromAxisAngle(ty, a[1])); r.turn(N[2], new Q().setFromAxisAngle(ty, a[2])); }
      else for (let i = 0; i < 3; i++) r.turn(N[i], new Q().setFromAxisAngle(ax, a[i]));
      const P = N.map(n => r.head(n)); const e = V().setFromMatrixColumn(r.bones[N[2]].matrixWorld, 0).normalize(); if (e.dot(P[2].clone().sub(P[1])) < 0) e.negate(); P.push(P[2].clone().addScaledVector(e, tipLen)); return P; };
    const cost = (a) => { const P = put(a); let s = 0; for (let i = 0; i < 3; i++) for (let t = i ? 0 : 0.4; t <= 1; t += 0.2) { const g = sd(P[i].clone().lerp(P[i + 1], t)) - R0; s += g < 0 ? g * g * 60 : 0; if (i === 2 && t > 0.7) s += g * g * 8; if (i === 1) s += Math.max(0, g - 0.004) ** 2 * 4; }
      const T = local(P[3]); if (f === '0') s += (T[2] + hz[2] + R0 * 0.8) ** 2 * 5 + (T[1] - 0.045) ** 2 * 1.2 + (T[0] - 0.002) ** 2 * 3; else if (f === '1') s += (T[1] - 0.058) ** 2 * 2 + (T[2] - 0.018) ** 2 * 1.5 + (T[0] - hz[0] - R0) ** 2 * 6; else s += (T[2] - hz[2] - R0 * 0.75) ** 2 * 6 + (T[0] - 0.0) ** 2 * 6;
      if (f !== '0') s += ((a[2] - a[1] * 0.67) ** 2 + a[3] ** 2 * 1.5 + (a[1] - (f === '1' ? 0.25 : 0.5)) ** 2 * 1.2) * 6e-5; else s += (a[1] ** 2 + a[2] ** 2 + a[3] ** 2) * 4e-5; return s; };
    const lim = f === '0' ? [[-1.2, 1.2], [-0.9, 0.9], [-0.9, 0.9], [-0.9, 0.9]] : [[-0.3, 0.8], [0.08, 0.85], [0.05, 0.6], [-0.16, 0.16]]; let best = null, bc = 1e9;
    for (let i = 0; i < 2500 * eff; i++) { const a = lim.map(([l, h]) => l + rnd() * (h - l)), k = cost(a); if (k < bc) { bc = k; best = a; } }
    for (let s = 0.25; s > 0.004; s *= (eff < 1 ? 0.65 : 0.8)) for (let i = 0; i < 60 * (eff < 1 ? 0.5 : 1); i++) { const a = best.map((v, j) => Math.min(lim[j][1], Math.max(lim[j][0], v + (rnd() - 0.5) * s * 2))), k = cost(a); if (k < bc) { bc = k; best = a; } }
    const P = put(best); rep.push([f, bc.toExponential(1), best.map(v => Math.round(v * 57.3)).join('/'), 'tip n,u,w mm', local(P[3]).map(v => Math.round(v * 1000)).join(',')]);
  }
  if (log) { const s = r.head(b('UpperArm')), e = r.head(b('Forearm')), h = r.head(b('Hand')); console.log('wrist', h.clone().add(sh).toArray().map(v => v.toFixed(3)).join(' '), 'elbow', e.clone().add(sh).toArray().map(v => v.toFixed(3)).join(' '), 'shoulder', s.clone().add(sh).toArray().map(v => v.toFixed(3)).join(' '), 'elbow angle', Math.round(s.clone().sub(e).angleTo(h.clone().sub(e)) * 57.3), 'wrist miss mm', (h.distanceTo(wrist) * 1000).toFixed(1), 'wrist bend', Math.round(h.clone().sub(e).angleTo(r.head(b('Finger2')).sub(h)) * 57.3), 'roll', Math.round(roll * 57.3)); rep.forEach(x => console.log(x.join('  '))); }
  { const s = r.head(b('UpperArm')), e = r.head(b('Forearm')), h = r.head(b('Hand')); r.info = { sum: rep.reduce((a, x) => a + +x[1], 0), elbow: s.clone().sub(e).angleTo(h.clone().sub(e)) * 57.3, bend: h.clone().sub(e).angleTo(r.head(b('Finger2')).sub(h)) * 57.3, wrist: h.clone().add(sh), e: e.clone().add(sh), roll: roll * 57.3 }; }
  F.c.add(sh); return { M: r.mats(), sh, F };
}
function makeRig() { const r = new Rig(rig('Male_Adult_10')); // which side of the hand is the palm: the fingers curl toward it at rest
  const b = n => 'Bip01_L_' + n, h = r.head(b('Hand')), x = r.head(b('Finger2')).sub(h).normalize(), z = V().crossVectors(x, r.head(b('Finger1')).sub(r.head(b('Finger4')))).normalize(); r.palm = Math.sign(z.dot(V(-1, 0, 0))); return r; }
const FILE = R + 'public/models/people_small/grab1.glb', G = await open(FILE), OLD = await open(R + 'assets-src/people-originals/grab1.glb'), r = makeRig(), g = r.mesh.geometry, A = g.attributes;
r.body(CALL); r.arm('L', CALL.ik[0], CALL.curl); r.arm('R', CALL.ik[1], CALL.curl); const sh = r.shift(CALL.hips), M0 = r.mats(); const S = solve(r, cfg, true), M1 = S.M;
// one entry per different skeleton corner, in the old pose
const seen = new Map(), cor = []; for (let i = 0; i < A.position.count; i++) { const k = [A.position.getX(i), A.position.getY(i), A.position.getZ(i)].map(v => v.toFixed(4)).join(); if (seen.has(k)) continue; const m0 = blend(M0, A.skinIndex, A.skinWeight, i), q = V().fromBufferAttribute(A.position, i).applyMatrix4(m0).add(sh); seen.set(k, 1); cor.push([q, m0, blend(M1, A.skinIndex, A.skinWeight, i)]); }
const tr = new THREE.Matrix4().makeTranslation(sh), un = new THREE.Matrix4().makeTranslation(sh.clone().negate());
function phone(F, [t, l, w]) {   // rounded slab with a softer edge, a glass front toward the face and a camera island on the back
  const P = [], N = [], K = [], I = [], add = (p, n, k) => { P.push(p); N.push(n); K.push(k); return P.length - 1; }, at = (n, u, v) => F.c.clone().addScaledVector(F.n, n).addScaledVector(F.u, u).addScaledVector(F.w, v), dir = (n, u, v) => V().addScaledVector(F.n, n).addScaledVector(F.u, u).addScaledVector(F.w, v).normalize();
  const slab = (t, l, w, R, bev, n0, cu, cw, front) => { const ring = []; for (const [su, sw, a0] of [[1, 1, 0], [1, -1, 1], [-1, -1, 2], [-1, 1, 3]]) for (let k = 0; k <= 4; k++) { const a = (a0 + k / 4) * Math.PI / 2; ring.push([su * (l / 2 - R), sw * (w / 2 - R), Math.sin(a + Math.PI / 2), Math.cos(a - 0) * 0 + Math.sin(a) * 0, a]); }
    const pts = ring.map(([u, v, , , a], i) => { const c = Math.floor(i / 5), aa = [Math.PI / 2, Math.PI, Math.PI * 1.5, 0][c] - Math.PI / 2 * (1 - (i % 5) / 4) ; return [u, v, Math.sin([Math.PI / 2, 0, -Math.PI / 2, Math.PI][c] * 1), 0, c, (i % 5) / 4]; });
    const out = pts.map(([u, v, , , c, f]) => { const b = f * Math.PI / 2, e = [[Math.sin(b), Math.cos(b)], [Math.cos(b), -Math.sin(b)], [-Math.sin(b), -Math.cos(b)], [-Math.cos(b), Math.sin(b)]][c]; return [u, v, e[0], e[1]]; });
    const rows = [[-t / 2, R - bev, -1, 0], [-t / 2 + bev, R, 0, 1], [t / 2 - bev, R, 0, 1], [t / 2, R - bev, 1, 0]].map(([n, rr, nn, no]) => out.map(([u, v, eu, ev]) => add(at(n0 + n, cu + u + eu * rr, cw + v + ev * rr), dir(nn * 0.8 + 0, eu * (no || 0.5), ev * (no || 0.5)), 0)));
    const m = out.length, tri = (a, b, c) => { const nn = V().crossVectors(P[b].clone().sub(P[a]), P[c].clone().sub(P[a])); nn.dot(N[a]) > 0 ? I.push(a, b, c) : I.push(a, c, b); };
    for (let q = 0; q < 3; q++) for (let i = 0; i < m; i++) { const j = (i + 1) % m; tri(rows[q][i], rows[q][j], rows[q + 1][i]); tri(rows[q][j], rows[q + 1][j], rows[q + 1][i]); }
    for (const [row, s, n] of [[rows[0], -1, -t / 2], [rows[3], 1, t / 2]]) { const cap = row.map(i => add(P[i].clone(), dir(s, 0, 0), 0)), c = add(at(n0 + n, cu, cw), dir(s, 0, 0), 0); for (let i = 0; i < m; i++) tri(cap[i], cap[(i + 1) % m], c);
      if (s < 0 && front) { const sc = out.map(([u, v, eu, ev]) => add(at(n0 + n - 0.0003, cu + u * 0.96 + eu * R * 0.8, cw + v * 0.93 + ev * R * 0.8), dir(-1, 0, 0), 1)), c2 = add(at(n0 + n - 0.0003, cu, cw), dir(-1, 0, 0), 1); for (let i = 0; i < m; i++) tri(sc[i], sc[(i + 1) % m], c2); } } };
  slab(t, l, w, 0.0105, 0.0016, 0, 0, 0, true); slab(0.003, 0.03, 0.03, 0.007, 0.0008, t / 2 + 0.001, l / 2 - 0.021, -w / 2 + 0.021, false);
  return { P, N, K, I };
}
const j = structuredClone(G.j), fresh = [], push = (arr, target, stride) => { j.bufferViews.push({ buffer: 0, byteLength: arr.byteLength, target, ...(stride ? { byteStride: stride } : {}) }); fresh[j.bufferViews.length - 1] = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); return j.bufferViews.length - 1; };
const BODY = 24;
for (const nm of ['call_hi', 'call_lo']) {
  const q = nodeGeo(OLD, nm), n = q.P.length / 3, keep = n - BODY, P = [], N = [], UV = [], I = []; let far = 0, moved = 0; const puv = [q.uv[keep * 2], q.uv[keep * 2 + 1]];
  for (let i = 0; i < keep; i++) { const p = V(q.P[i * 3], q.P[i * 3 + 1], q.P[i * 3 + 2]), m = V(q.N[i * 3], q.N[i * 3 + 1], q.N[i * 3 + 2]); let b = 9, c; for (const e of cor) { const d = e[0].distanceToSquared(p); if (d < b) { b = d; c = e; } } far = Math.max(far, Math.sqrt(b));
    const T = tr.clone().multiply(c[2]).multiply(c[1].clone().invert()).multiply(un), p2 = p.clone().applyMatrix4(T); if (p2.distanceTo(p) > 1e-4) moved++; m.applyMatrix3(new THREE.Matrix3().getNormalMatrix(T)).normalize(); P.push(...p2.toArray()); N.push(...m.toArray()); UV.push(q.uv[i * 2], q.uv[i * 2 + 1]); }
  for (let i = 0; i < q.I.length; i += 3) if (q.I[i] < keep && q.I[i + 1] < keep && q.I[i + 2] < keep) I.push(q.I[i], q.I[i + 1], q.I[i + 2]);
  const ph = phone(S.F, cfg.size); ph.P.forEach((p, i) => { P.push(...p.toArray()); N.push(...ph.N[i].toArray()); UV.push(ph.K[i] ? puv[0] + 0.26 : puv[0], puv[1]); }); I.push(...ph.I.map(i => i + keep));
  const lo = [9, 9, 9], hi = [-9, -9, -9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); const mid = lo.map((v, i) => (v + hi[i]) / 2), sc = Math.max(...hi.map((v, i) => (v - lo[i]) / 2)), c = P.length / 3;
  const ip = new Int16Array(c * 4), inn = new Int16Array(c * 4), iu = new Uint16Array(c * 2); for (let i = 0; i < c; i++) { for (let k = 0; k < 3; k++) { ip[i * 4 + k] = Math.round((P[i * 3 + k] - mid[k]) / sc * 32767); inn[i * 4 + k] = Math.round(N[i * 3 + k] * 32767); } iu[i * 2] = Math.round(UV[i * 2] * 65535); iu[i * 2 + 1] = Math.round(UV[i * 2 + 1] * 65535); }
  const acc = (o) => j.accessors.push(o) - 1, mm = [0, 1, 2].map(k => { let a = 1e9, b = -1e9; for (let i = 0; i < c; i++) { a = Math.min(a, ip[i * 4 + k]); b = Math.max(b, ip[i * 4 + k]); } return [a, b]; });
  const node = j.nodes.find(x => x.name === nm), prim = j.meshes[node.mesh].primitives[0]; node.scale = [sc, sc, sc]; node.translation = mid;
  prim.attributes = { POSITION: acc({ type: 'VEC3', componentType: 5122, count: c, normalized: true, min: mm.map(x => x[0]), max: mm.map(x => x[1]), byteOffset: 0, bufferView: push(ip, 34962, 8) }), NORMAL: acc({ type: 'VEC3', componentType: 5122, count: c, normalized: true, byteOffset: 0, bufferView: push(inn, 34962, 8) }), TEXCOORD_0: acc({ type: 'VEC2', componentType: 5123, count: c, normalized: true, byteOffset: 0, bufferView: push(iu, 34962, 4) }) };
  prim.indices = acc({ type: 'SCALAR', componentType: 5123, count: I.length, byteOffset: 0, bufferView: push(new Uint16Array(I), 34963) }); console.log(nm, 'points', c, 'moved', moved, 'match worst mm', (far * 1000).toFixed(2), 'phone uv', puv.map(v => v.toFixed(3)).join(' '), 'tris', I.length / 3);
}
// keep only what is still used, so the old pose does not stay in the file
const usedA = new Set(j.meshes.flatMap((m) => m.primitives.flatMap((p) => [p.indices, ...Object.values(p.attributes)]))), mapA = new Map(), mapV = new Map(), raw = [], views = []; let end = 0, wide = 0;
const bytes = (b) => { const pad = (4 - end % 4) % 4; if (pad) { raw.push(Buffer.alloc(pad)); end += pad; } const at = end; raw.push(b); end += b.length; return at; };
const view = (i) => { if (mapV.has(i)) return mapV.get(i); const v = j.bufferViews[i], e = v.extensions?.EXT_meshopt_compression; if (e) { e.byteOffset = bytes(G.bin.slice(e.byteOffset, e.byteOffset + e.byteLength)); v.byteOffset = wide; wide += Math.ceil(v.byteLength / 4) * 4; } else v.byteOffset = bytes(fresh[i] ?? G.bin.slice(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)); mapV.set(i, views.push(v) - 1); return mapV.get(i); };
for (const im of j.images ?? []) im.bufferView = view(im.bufferView);
j.accessors = j.accessors.filter((a, i) => usedA.has(i) && (mapA.set(i, mapA.size), a.bufferView = view(a.bufferView), true));
for (const m of j.meshes) for (const p of m.primitives) { p.indices = mapA.get(p.indices); for (const k in p.attributes) p.attributes[k] = mapA.get(p.attributes[k]); }
j.bufferViews = views; j.buffers[1].byteLength = wide;
j.buffers[0].byteLength = end; let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); let bn = Buffer.concat(raw); bn = Buffer.concat([bn, Buffer.alloc((4 - bn.length % 4) % 4)]); const hd = Buffer.alloc(20); hd.write('glTF', 0); hd.writeUInt32LE(2, 4); hd.writeUInt32LE(28 + js.length + bn.length, 8); hd.writeUInt32LE(js.length, 12); hd.write('JSON', 16); const bh = Buffer.alloc(8); bh.writeUInt32LE(bn.length, 0); bh.write('BIN\0', 4); fs.writeFileSync(process.argv[2] ?? FILE, Buffer.concat([hd, js, bh, bn])); console.log('size', 28 + js.length + bn.length);
