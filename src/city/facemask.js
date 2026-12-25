// The cloth face mask nearly every Saigon rider wears, cut to the face that wears it. One ready-made cup for everybody let noses and
// chins poke through, so each model's own face is measured when it arrives: the cloth is stretched over nose, lips and chin like a
// tent, pressed to the skin along its edge, with a hem, three folds and soft ear loops.
import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { merge, paint } from './kit.js';

const CLOTH = 0xffffff, HEM = 0xdcdcdc, LOOP = 0xf0f0f0;
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const HAIR_OVER_EARS = /^(f05|f08|aero\d|ft2|ft3|pj\d)$/;   // the loops are under the hair
const fitted = new Map();

// drawn until the wearer's model has arrived
export const noMask = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9).fill(0.577), 3)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(9).fill(1), 3));

// geo: a body in full detail; head: the matrix from the upright head's space (where hats and glasses are made) to that body
export function faceMask(name, geo, head) {
  return once('mask:' + name, () => cut(measure(name, geo, head), HAIR_OVER_EARS.test(name)));
}
// the helmet's chin strap, over the cheeks and under the jaw (one strap for all lay across the women's mouths); fit: the helmet's place on this head
export function chinStrap(name, geo, head, fit) {
  return once('strap:' + name, () => strap(measure(name, geo, head), fit));
}
function once(key, build) {
  if (!fitted.has(key)) { let g = null; try { g = build(); if (g?.isBufferGeometry) g.name = key; } catch (e) { console.warn(key, e.message); } fitted.set(key, g); }
  return fitted.get(key);
}
const measure = (name, geo, head) => once('face:' + name, () => faceOf(geo, head));

function faceOf(geo, head) {
  const inv = head.clone().invert(), src = geo.attributes.position, V = [];
  for (let i = 0; i < src.count; i++) V.push(new THREE.Vector3().fromBufferAttribute(src, i).applyMatrix4(inv));
  const idx = geo.index ? geo.index.array : V.map((_, i) => i);
  // the skin of the face, without hair, eyes and teeth: everything joined to the tip of the nose
  const top = V.reduce((m, p) => Math.max(m, p.y), -9);
  let tip = -1;
  V.forEach((p, i) => { if (Math.abs(p.x) < 0.015 && p.y > top - 0.24 && p.y < top - 0.09 && (tip < 0 || p.z > V[tip].z)) tip = i; });
  const weld = new Map(), id = V.map((p) => { const k = `${Math.round(p.x * 5e3)},${Math.round(p.y * 5e3)},${Math.round(p.z * 5e3)}`; if (!weld.has(k)) weld.set(k, weld.size); return weld.get(k); });
  const up = Array.from({ length: weld.size }, (_, i) => i), root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let t = 0; t < idx.length; t += 3) { const a = root(id[idx[t]]); up[root(id[idx[t + 1]])] = a; up[root(id[idx[t + 2]])] = a; }
  const N = V[tip], face = root(id[tip]), tris = [];
  for (let t = 0; t < idx.length; t += 3) {
    if (root(id[idx[t]]) !== face) continue;
    const T = [V[idx[t]], V[idx[t + 1]], V[idx[t + 2]]];
    if (T.some((p) => p.distanceTo(N) < 0.19)) tris.push(T);
  }
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const reach = (from, dir, far = true) => {   // the skin along a ray: the furthest hit, or the first
    ray.set(from, dir); let best = null;
    for (const [a, b, c] of tris) if (ray.intersectTriangle(a, b, c, false, hit)) { const d = hit.distanceTo(from); if (best === null || (far ? d > best : d < best)) best = d; }
    return best;
  };
  // the bottom of the chin: where the profile turns back under the jaw
  const back = new THREE.Vector3(0, 0, -1), out = new THREE.Vector3(0, 0, N.z + 0.1);
  let chin = N.y - 0.075;
  for (let y = N.y - 0.045; y > N.y - 0.11; y -= 0.002) { out.y = y; const d = reach(out, back, false); if (d === null || d > 0.1 + 0.043) { chin = y; break; } }
  const C = new THREE.Vector3(0, lerp(N.y, chin, 0.45), N.z - 0.092);   // inside the mouth: every ray starts here
  const way = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const skin = (az, el) => reach(C, way(az, el)) ?? 0.07;
  return { N, C, chin, tris, reach, way, skin };
}

function strap({ C, reach }, fit) {
  const parts = [], line = [], dir = new THREE.Vector3();
  const side = (s) => new THREE.Vector3(s * 0.112, 1.665 - 0.06, 0.012).applyMatrix4(fit);
  line.push(side(1));
  for (let a = 72; a >= -72; a -= 18) {
    const r = a * Math.PI / 180, low = Math.cos(r);
    dir.set(Math.sin(r), -0.86 * low, 0.5 * low - 0.16 * (1 - low)).normalize();
    line.push(dir.clone().multiplyScalar(Math.min(reach(C, dir) ?? 0.075, 0.1) + 0.0062).add(C));
  }
  line.push(side(-1));
  parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line, false, 'centripetal'), 36, 0.0052, 5), 0x141518));
  const b = line[line.length - 4], d = line[line.length - 3].clone().sub(line[line.length - 5]).normalize();   // the red clip, on the cheek side of the jaw
  const clip = new THREE.BoxGeometry(0.016, 0.026, 0.012).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(b.x, b.y, b.z);
  parts.push(paint(clip, 0xd0221c));
  return merge(parts);
}

function cut({ N, C, chin, tris, reach, way, skin }, noLoops) {
  const lift = (y, z) => Math.atan2(y - C.y, z - C.z);

  // the outline: over the bridge of the nose, down across the cheekbones, back up under the jaw, and beneath the chin
  const U = 26, ROWS = [0, 0.05, 0.13, 0.22, 0.3, 0.325, 0.41, 0.5, 0.525, 0.61, 0.7, 0.725, 0.81, 0.9, 0.96, 1];
  const SIDE = 1.33, elTop = lift(N.y + 0.017, N.z - 0.012), elCheek = Math.atan2(N.y - 0.004 - C.y, 0.075), elLow = lift(chin - 0.002, N.z - 0.05), elJaw = Math.atan2(chin + 0.028 - C.y, 0.075);
  const edgeTop = (u) => lerp(elTop, elCheek, smoothstep(Math.abs(u), 0.06, 0.55)) - 0.05 * smoothstep(Math.abs(u), 0.6, 1);
  const edgeLow = (u) => lerp(elLow, elJaw, smoothstep(Math.abs(u), 0.12, 1));
  const spot = (u, v) => [u * SIDE * (1 - 0.05 * Math.sin(Math.PI * v)), lerp(edgeTop(u), edgeLow(u), v)];

  const bare = ROWS.map((v) => Array.from({ length: U + 1 }, (_, i) => skin(...spot(i / U * 2 - 1, v))));
  const pts = [];
  bare.forEach((row, j) => row.forEach((d, i) => pts.push(way(...spot(i / U * 2 - 1, ROWS[j])).multiplyScalar(d))));
  const hull = new ConvexHull().setFromPoints(pts);
  const tent = (dir) => { let d = Infinity; for (const f of hull.faces) { const k = f.normal.dot(dir); if (k > 1e-5) d = Math.min(d, f.constant / k); } return d; };
  let R = bare.map((row, j) => row.map((d, i) => {
    const u = i / U * 2 - 1, v = ROWS[j], w = smoothstep(Math.min(v, 1 - v) * 1.1, 0, 0.2) * smoothstep(1 - Math.abs(u), 0, 0.22);
    return Math.max(d, lerp(d, Math.min(tent(way(...spot(u, v))), d + 0.022), w));
  }));
  for (let k = 0; k < 2; k++) R = R.map((row, j) => row.map((d, i) => {   // cloth has no sharp creases of its own
    let s = d * 2, n = 2;
    for (const [a, b] of [[j - 1, i], [j + 1, i], [j, i - 1], [j, i + 1]]) if (R[a]?.[b] !== undefined) { s += R[a][b]; n++; }
    return Math.max(bare[j][i], s / n);
  }));
  const fold = (j) => ([5, 8, 11].includes(j) ? 0.0002 : [4, 7, 10].includes(j) ? 0.0021 : 0.001);
  const at = (i, j, more = 0) => { const u = i / U * 2 - 1; return way(...spot(u, ROWS[j])).multiplyScalar(R[j][i] + 0.0028 + fold(j) * (1 - smoothstep(Math.abs(u), 0.8, 1)) + 0.0028 * Math.exp(-((u / 0.16) ** 2)) * (1 - smoothstep(ROWS[j], 0.35, 0.6)) + more).add(C); };

  const P = [], Q = [], I = [], w = U + 1, H = ROWS.length;
  for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) { P.push(...at(i, j)); const c = [5, 8, 11].includes(j) ? 0.8 : 1; Q.push(c, c, c); }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < U; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cloth.setIndex(I); cloth.computeVertexNormals();
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(Q, 3));
  // the hem closes the gap between cloth and skin all the way round
  const rim = [];
  for (let i = 0; i <= U; i += 2) rim.push(at(i, 0, -0.0012));
  for (let j = 2; j < H - 2; j += 3) rim.push(at(U, j, -0.0012));
  for (let i = U; i >= 0; i -= 2) rim.push(at(i, H - 1, -0.0012));
  for (let j = H - 3; j > 1; j -= 3) rim.push(at(0, j, -0.0012));
  const parts = [cloth.toNonIndexed(), paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true, 'centripetal'), 52, 0.0021, 4, true), HEM)];
  // ear loops: from each corner over the skin to the top and the bottom of the ear, where they go round behind it
  if (!noLoops) for (const s of [-1, 1]) {
    let ear = null;
    for (const T of tris) for (const p of T) if (p.y > N.y - 0.03 && p.y < N.y + 0.03 && p.z < N.z - 0.075 && p.z > N.z - 0.16 && (!ear || p.x * s > ear.x * s)) ear = p;
    if (!ear) continue;
    for (const [j, dy] of [[1, 0.004], [H - 2, -0.03]]) {
      const from = at(s > 0 ? U : 0, j), to = new THREE.Vector3(ear.x - s * 0.008, ear.y + dy, ear.z + 0.003), line = [from];
      for (const k of [0.3, 0.6, 0.85]) { const q = from.clone().lerp(to, k), d = q.clone().sub(C), l = d.length(); d.normalize(); line.push(d.multiplyScalar(clamp((reach(C, d) ?? l) + 0.0022, l - 0.004, l + 0.012)).add(C)); }
      line.push(to);
      parts.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 8, 0.0015, 4), LOOP));
    }
  }
  return merge(parts);
}
