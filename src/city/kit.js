// Small helpers shared by every part of the scene.
import * as THREE from 'three';
import { surfaced } from './textures.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { SimplifyModifier } from 'three/addons/modifiers/SimplifyModifier.js';

// A lighter copy of a shape, to draw when it is far away. Made once per shape in
// the background (meshoptimizer); until then, and if it fails, the full shape is used.
// keep: the share of triangles to keep. Flat-shaded shapes are welded first (their
// normals dropped, then smoothed again), or no edge could collapse.
const simplifier = new SimplifyModifier();
const lighterCache = new Map();
export function lighterGeometry(geo, keep = 0.3, minTris = 300) {
  if (!lighterCache.has(geo)) {
    const tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    let job = Promise.resolve(geo);
    if (tris >= minTris) {
      const flat = !geo.index || geo.userData.split;   // split: an indexed model with hard edges (the Blender vehicles); weld it first or nothing can collapse
      let src = geo;
      if (flat) {
        src = geo.clone();
        src.deleteAttribute('normal');
        src = mergeVertices(src, 1e-4);
      }
      job = simplifier.modify(src, Math.floor(src.attributes.position.count * (1 - keep)))
        .then((g) => {
          if (flat) { g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 > 1e-8)) n.setXYZ(i, 0, 1, 0); }   // two sides that cancel leave no direction: a NaN pixel, and it blackens every glass reflection
          return g.index.count / 3 < tris * 0.85 ? g : geo;
        })
        .catch(() => geo);
    }
    lighterCache.set(geo, job);
  }
  return lighterCache.get(geo);
}

// A still InstancedMesh (a planting, a row of parked bikes) that swaps to its lighter
// copy when the camera is more than `near` metres from its edge. updateFarCopies runs each frame.
const farCopies = [];
export function farCopy(im, keep = 0.3, minTris = 300, near = 80) {
  const full = im.geometry;
  lighterGeometry(full, keep, minTris).then((far) => far !== full && farCopies.push({ im, full, far, near, centre: null }));
  return im;
}
export function updateFarCopies(position) {
  for (const f of farCopies) {
    if (!f.im.boundingSphere) f.im.computeBoundingSphere();
    if (!f.centre) f.centre = f.im.boundingSphere.center.clone().applyMatrix4(f.im.matrixWorld);
    f.im.geometry = position.distanceTo(f.centre) - f.im.boundingSphere.radius < f.near ? f.full : f.far;
  }
}

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);

export function rng(seed = 1) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (a, b) => a + (b - a) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  return next;
}

// ---- coloured parts that merge into one geometry ----
export function paint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
export function box(w, h, d, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  return paint(g, color);
}
export function cyl(rt, rb, h, color, x = 0, y = 0, z = 0, seg = 8, rx = 0, rz = 0, ry = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  return paint(g, color);
}
export function ball(r, color, x = 0, y = 0, z = 0, detail = 1, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  g.scale(sx, sy, sz).translate(x, y, z);
  return paint(g, color);
}
export function rod(a, b, r0, r1, color, seg = 6) {
  const dir = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, dir.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return paint(g, color);
}
export const merge = (parts) => mergeGeometries(parts);

export const solid = surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }));

export function mesh(geo, material = solid, cast = true) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

// ---- many copies of one geometry ----
// items: { x, y, z, ry, s, sx, sy, sz, color }
// a string of small bulbs hanging between two points: cable pieces go into `cables` (merge them), bulb spots into `bulbs` (instance them)
export function festoon(cables, bulbs, a, b, sag = 0.5, step = 0.7) {
  const n = Math.max(2, Math.round(a.distanceTo(b) / step));
  const at = (t) => a.clone().lerp(b, t).add(v3(0, -4 * sag * t * (1 - t), 0));
  for (let i = 0; i < n; i++) {
    cables.push(rod(at(i / n), at((i + 1) / n), 0.012, 0.012, 0x2b2b30, 3));
    const p = at((i + 0.5) / n);
    bulbs.push({ x: p.x, y: p.y - 0.08, z: p.z });
  }
}

export function instances(geo, material, items, cast = true) {
  const im = new THREE.InstancedMesh(geo, material, items.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  items.forEach((it, i) => {
    const s = it.s ?? 1;
    q.setFromAxisAngle(UP, it.ry ?? 0);
    m.compose(v3(it.x, it.y ?? 0, it.z), q, v3((it.sx ?? 1) * s, (it.sy ?? 1) * s, (it.sz ?? 1) * s));
    im.setMatrixAt(i, m);
    if (it.color !== undefined) im.setColorAt(i, c.set(it.color));
  });
  im.castShadow = cast;
  im.receiveShadow = true;
  if (material.userData?.depth) im.customDepthMaterial = material.userData.depth;
  im.computeBoundingSphere();
  return im;
}

// Straight beams / posts / cables: segments { a, b, w, h }
export function beams(segments, material, { cast = true, round = false, seg = 7 } = {}) {
  const geo = round ? new THREE.CylinderGeometry(0.5, 0.5, 1, seg).rotateX(Math.PI / 2) : new THREE.BoxGeometry(1, 1, 1);
  const im = new THREE.InstancedMesh(geo, material, segments.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  segments.forEach(({ a, b, w, h = w }, i) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const up = Math.abs(dir.y / len) > 0.99 ? v3(0, 0, 1) : UP;
    q.setFromRotationMatrix(m.lookAt(b, a, up));
    m.compose(a.clone().add(b).multiplyScalar(0.5), q, v3(w, h, len));
    im.setMatrixAt(i, m);
  });
  im.castShadow = cast;
  im.receiveShadow = true;
  im.computeBoundingSphere();
  return im;
}

// ---- 2D map helpers, points are [x, z] ----
export function inside(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}
export function distToLine(line, x, z) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const dx = bx - ax, dz = bz - az;
    const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// points every `step` metres along a line, with direction and side normal
export function walkLine(line, step, start = 0) {
  const out = [];
  let next = start, done = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const len = Math.hypot(bx - ax, bz - az);
    if (!len) continue;
    const dx = (bx - ax) / len, dz = (bz - az) / len;
    while (next <= done + len) {
      const t = next - done;
      out.push({ x: ax + dx * t, z: az + dz * t, dx, dz, nx: -dz, nz: dx, s: next, ry: Math.atan2(dx, dz) });
      next += step;
    }
    done += len;
  }
  return out;
}
export const lineLength = (line) => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

export function canvasTexture(w, h, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
// speckles that make flat colour look like a real surface
export function speckle(ctx, x, y, w, h, count, colors, size, random) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = random.pick(colors);
    const s = random.range(size * 0.4, size);
    ctx.fillRect(x + random() * w, y + random() * h, s, s);
  }
}

// Fewer draw calls for a finished static group: meshes that look the same are baked into one.
// Plain paint materials match by their settings; anything with a map, a glow or its own shader only matches itself.
export function batch(root) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), groups = new Map();
  root.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isReflector || o.children.length || Array.isArray(m)) return;
    if (m.transparent || m.isShaderMaterial || o.renderOrder || !o.visible || Object.hasOwn(o, 'onBeforeRender') || o.customDepthMaterial) return;
    const plain = m.type === 'MeshStandardMaterial' && !m.map && !m.normalMap && !m.roughnessMap && !Object.hasOwn(m, 'onBeforeCompile') && m.emissive.getHex() === 0;
    const look = plain ? [m.color.getHex(), m.roughness, m.metalness, m.vertexColors, m.side, m.polygonOffset && m.polygonOffsetFactor, m.envMapIntensity].join() : m.uuid;
    const key = [look, o.castShadow, o.receiveShadow, Object.keys(o.geometry.attributes).sort().join()].join('|');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const parts = list.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(back.clone().multiply(o.matrixWorld)));
    const geo = mergeGeometries(parts);
    if (!geo) continue;
    const one = new THREE.Mesh(geo, list[0].material);
    one.castShadow = list[0].castShadow;
    one.receiveShadow = list[0].receiveShadow;
    for (const o of list) o.removeFromParent();
    root.add(one);
  }
  return root;
}
