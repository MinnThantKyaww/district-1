// Full open-face motorbike helmets, made in code: a rounded shell, a dark lining with a gold rim, ear bolts, chin strap, air vents, and either a clear
// visor (down or pushed up) or a short peak. Worn by riders in the crowd, left on parked bikes, and fitted to the character you play.
// Rebuilt from the published site on 2026-12-24 after the original file was lost: the shapes are exact, the comments and local names are new.
import * as THREE from 'three';
import { paint, cyl, rod, v3, merge } from './kit.js';
import { soft } from './shape3d.js';

const W = 0xffffff;
// half the length, height and width of the head space (m)
const RZ = 0.149;
const RY = 0.128;
const RX = 0.137;
const smooth = THREE.MathUtils.smoothstep;
// the middle of the helmet on a standing person
const MIDDLE = [0, 1.665, -0.006];
// a point on the shell: angle round the head (0 = front), angle down from the crown
const onShell = (e, t, n = 1, r = new THREE.Vector3()) => {
  let i = t > Math.PI / 2, a = Math.cos(t), o = i ? Math.max(0, Math.sin(t)) ** 0.55 : Math.sin(t);
  return r.set(Math.sin(e) * o * RX * n, a * RY * (i ? 1.15 : 1) * n, Math.cos(e) * o * RZ * n);
};
// how far down the shell comes: above the eyes in front, low at the back
const brim = (e) => {
  let t = Math.abs(e);
  return THREE.MathUtils.lerp(1.36, 2.18, smooth(t, 0.9, 1.22)) - 0.1 * smooth(t, 1.5, 2.6);
};
// a curved piece of the shell between two edges
function sheet(e, t, n, r, i, a, o, s) {
  let c = [], l = [], u = new THREE.Vector3();
  for (let s = 0; s <= e; s++) {
    let l = n + (r - n) * s / e;
    for (let e = 0; e <= t; e++) { onShell(l, i(l) + (a(l) - i(l)) * (e / t), o, u); c.push(u.x, u.y, u.z); }
  }
  for (let n = 0; n < e; n++) for (let e = 0; e < t; e++) {
    let r = n * (t + 1) + e, i = r + t + 1;
    s ? l.push(r, i, r + 1, i, i + 1, r + 1) : l.push(r, r + 1, i, i, r + 1, i + 1);
  }
  let d = new THREE.BufferGeometry();
  d.setAttribute('position', new THREE.Float32BufferAttribute(c, 3));
  d.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(c.length / 3 * 2), 2));
  d.setIndex(l);
  d.computeVertexNormals();
  return d;
}
const toHead = (e) => e.translate(...MIDDLE);
export function helmetShell() {
  let e = sheet(52, 13, -Math.PI, Math.PI, () => 0.001, brim, 1, false), t = e.attributes.normal, n = new THREE.Vector3();
  for (let e = 0; e <= 13; e++) {
    n.fromBufferAttribute(t, e).add(new THREE.Vector3().fromBufferAttribute(t, 728 + e)).normalize();
    t.setXYZ(e, n.x, n.y, n.z);
    t.setXYZ(728 + e, n.x, n.y, n.z);
  }
  return paint(toHead(e), W);
}
// lining, rim, ear bolts, strap with a red buckle, two vents
// (strap false: the crowd's straps are laid round each face, facemask.js chinStrap)
export function helmetTrim(e = 0xc79a4b, strap = true) {
  let t = [paint(sheet(40, 4, -Math.PI, Math.PI, (e) => brim(e) - 0.5, (e) => brim(e) + 0.02, 0.93, true), 0x6e4527)], n = Array.from({ length: 44 }, (e, t) => {
    let n = -Math.PI + t / 44 * Math.PI * 2;
    return onShell(n, brim(n), 0.985);
  });
  t.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(n, true), 88, 0.0062, 5, true), e));
  for (let e of [-1, 1]) {
    let n = onShell(e * 1.3, 1.62, 1.03);
    t.push(cyl(0.021, 0.023, 0.014, 0x17181b, n.x, n.y, n.z, 16, 0, Math.PI / 2, -e * 0.22), cyl(0.009, 0.009, 0.018, 0x9aa0a6, n.x + e * 0.002, n.y, n.z, 10, 0, Math.PI / 2, -e * 0.22));
    if (strap) t.push(rod(v3(e * 0.108, -0.075, 0.022), v3(e * 0.079, -0.125, 0.045), 0.007, 0.007, 0x141518, 5), rod(v3(e * 0.079, -0.125, 0.045), v3(0, -0.146, 0.058), 0.007, 0.007, 0x141518, 5));
  }
  if (strap) t.push(soft(0.02, 0.026, 0.014, 0.004, 0xd0221c, -0.085, -0.116, 0.044, 0, 0, -0.5));
  for (let e of [-0.036, 0.036]) {
    let n = Math.sqrt(1 - (e / RX) ** 2 - (0.075 / RZ) ** 2) * RY;
    t.push(soft(0.03, 0.007, 0.018, 0.003, 0x1c1d20, e, n + 0.001, 0.075, 0.52, 0, -e * 6));
  }
  return toHead(merge(t));
}
export function helmetVisor(e = false) {
  let t = merge([sheet(20, 7, -1.22, 1.22, () => 1.27, (e) => 2.12 - 0.12 * smooth(Math.abs(e), 0.6, 1.2), 1.055, false)]);
  if (e) { t.translate(0, 0.01, 0).rotateX(-0.95).translate(0, 0.012, 0.004); }
  return paint(toHead(t), W);
}
export function helmetPeak() {
  let e = sheet(18, 2, -0.98, 0.98, () => 1.28, () => 1.5, 1.02, false), t = e.attributes.position;
  for (let e = 0; e < t.count; e++) {
    let n = e % 3 / 2, r = -0.98 + 1.96 * Math.floor(e / 3) / 18;
    t.setZ(e, t.getZ(e) + n * 0.062 * Math.cos(r * 1.3));
    t.setY(e, t.getY(e) + n * 0.008);
  }
  e.computeVertexNormals();
  return paint(toHead(e), 0x17181b);
}
export const shellPaint = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, side: 2 });
export const visorGlass = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.06,
  metalness: 0.15,
  transparent: true,
  opacity: 0.3,
  depthWrite: false,
  side: 2,
  envMapIntensity: 1.6
});
export const VISOR_TINTS = [0xdfe8ee, 0x3a3f46, 0xc98a4a, 0xdfe8ee];
// puts a helmet on an animated character: measures the head from its skin, sizes the shell to it, and tucks in any hair that would poke through
export function fitHelmet(e, t, n, r = {}) {
  let i = null, a = [];
  if (t.traverse((e) => { if (e.isBone && !i && e.name.endsWith('Head')) { i = e; } if (e.isSkinnedMesh) { a.push(e); } }), !i || !a.length) return null;
  e.updateMatrixWorld(true);
  let o = new THREE.Matrix4().copy(e.matrixWorld).invert(), s = new THREE.Vector3(), c = [];
  for (let e of a) {
    let t = new Set();
    e.skeleton.bones.forEach((e, n) => {
      for (let r = e; r; r = r.parent) if (r === i) { t.add(n); break; }
    });
    let n = e.geometry.attributes.skinIndex, r = e.geometry.attributes.skinWeight;
    for (let i = 0; i < n.count; i++) {
      let a = 0;
      for (let e = 0; e < 4; e++) if (t.has(n.getComponent(i, e))) { a += r.getComponent(i, e); }
      a < 0.5 || (e.getVertexPosition(i, s), s.applyMatrix4(e.matrixWorld).applyMatrix4(o), c.push({ m: e, i, x: s.x, y: s.y, z: s.z }));
    }
  }
  if (c.length < 50) return null;
  let l = new THREE.Vector3().setFromMatrixPosition(i.matrixWorld).applyMatrix4(o), u = (e, t) => {
    let n = [...e].sort((e, t) => e - t);
    return n[Math.floor((n.length - 1) * t)];
  }, d = c.filter((e) => e.y > l.y + 0.01 && e.y < l.y + 0.1), f = (u(d.map((e) => e.x), 0.03) + u(d.map((e) => e.x), 0.97)) / 2, p = u(d.map((e) => Math.abs(e.x - f)), 0.9), m = u(d.map((e) => e.z), 0.985), h = r.scale ?? THREE.MathUtils.clamp((p + 0.03) / 0.115, 0.98, 1.22), g = new THREE.Vector3(f, l.y + (r.up ?? 0.115), m - (r.back ?? 0.118) * h), _ = new THREE.Matrix4().makeTranslation(g.x, g.y, g.z).scale(v3(h, h, h)).multiply(new THREE.Matrix4().makeTranslation(-MIDDLE[0], -MIDDLE[1], -MIDDLE[2])), v = new THREE.Group(), y = (e, t, n) => {
    let r = t.clone();
    if (n !== void 0) { r.color.set(n); }
    let i = new THREE.Mesh(e, r);
    i.castShadow = !r.transparent;
    i.frustumCulled = false;
    v.add(i);
  };
  y(helmetShell(), shellPaint, n);
  y(helmetTrim(r.rim), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: 2 }));
  y(helmetVisor(r.visorUp), visorGlass, 0xdfe8ee);
  v.matrixAutoUpdate = false;
  v.matrix.copy(i.matrixWorld).invert().multiply(e.matrixWorld).multiply(_);
  v.visible = false;
  i.add(v);
  let b = new Map(), x = new THREE.Vector3(), S = new THREE.Matrix4(), C = new THREE.Matrix4(), w = new THREE.Matrix4();
  for (let { m: t, i: n, x: r, y: i, z: a } of c) {
    x.set((r - g.x) / h, (i - g.y) / h, (a - g.z) / h);
    let o = Math.hypot(x.x / RX, x.y / RY, x.z / RZ);
    if (o < 0.9) continue;
    let c = Math.atan2(x.x / RX, x.z / RZ), l = Math.acos(THREE.MathUtils.clamp(x.y / RY / o, -1, 1));
    if (l > brim(c) + 0.04) continue;
    onShell(c, l, 0.9, x).multiplyScalar(h).add(g).applyMatrix4(e.matrixWorld).applyMatrix4(S.copy(t.matrixWorld).invert());
    let u = t.geometry.attributes.skinIndex, d = t.geometry.attributes.skinWeight;
    C.elements.fill(0);
    for (let e = 0; e < 4; e++) {
      let r = d.getComponent(n, e);
      if (!r) continue;
      let i = u.getComponent(n, e);
      w.multiplyMatrices(t.skeleton.bones[i].matrixWorld, t.skeleton.boneInverses[i]);
      for (let e = 0; e < 16; e++) C.elements[e] += w.elements[e] * r;
    }
    if (x.applyMatrix4(S.copy(t.bindMatrixInverse).multiply(C).multiply(t.bindMatrix).invert()), !b.has(t)) {
      let e = t.geometry.attributes.position, n = new Float32Array(e.count * 3);
      for (let t = 0; t < e.count; t++) { s.fromBufferAttribute(e, t); s.toArray(n, t * 3); }
      b.set(t, { own: e, tucked: new THREE.BufferAttribute(n, 3) });
    }
    b.get(t).tucked.setXYZ(n, x.x, x.y, x.z);
  }
  return { kit: v, wear(e) { if (v.visible !== e) { v.visible = e; for (let [t, n] of b) t.geometry.setAttribute('position', e ? n.tucked : n.own); } } };
}
