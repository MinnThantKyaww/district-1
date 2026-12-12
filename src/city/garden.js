// A lush riverside garden: an old banyan, a lotus pond, mossy boulders, a
// stone path, ferns and flowers. (An artistic garden, not on the real map.)
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { v3, rng, merge, mesh, instances, canvasTexture, speckle } from './kit.js';
import { orb } from './shape3d.js';
import { koiGeometry } from '../pond/life.js';
import { grassTuft, grassMaterial, shrub, leafMaterial, windTime } from './plants.js';
import { SUN_DIR, MOOD } from './paint.js';
import { texture, grainGround, grain3d } from './textures.js';
import { nature, place } from './nature.js';
import { tulips, inBed } from './tulips.js';
import { pavilion, PAVILION } from './pavilion.js';
import { glasshouse } from './glasshouse.js';

export const GARDEN = { x: 222, z: -4, r: 25, ry: 1.918 }; // local +z faces the Garden camera

const random = rng(9091);
const { smoothstep, lerp, clamp } = THREE.MathUtils;

// ---- noise ----
const hash = (x, y, z) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
export function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const fx = s(x - ix), fy = s(y - iy), fz = s(z - iz);
  const at = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  const row = (dy, dz) => lerp(at(0, dy, dz), at(1, dy, dz), fx);
  return lerp(lerp(row(0, 0), row(1, 0), fy), lerp(row(0, 1), row(1, 1), fy), fz);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.14;

// ---- the shape of the land ----
const POND = { x: -0.5, z: -3.5, rx: 8.5, rz: 5.6 };
const pondAt = (x, z) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) + (fbm(x * 0.35, 0, z * 0.35) - 0.5) * 0.45;
const pathX = (z) => Math.sin(z * 0.36) * 1.7 - 0.4;
const onPath = (x, z, pad = 0) => z > 1 && Math.abs(x - pathX(z)) < 1.15 + pad;
function height(x, z) {
  const edge = smoothstep(Math.hypot(x / 20, z / 22), 0.7, 1);
  const rise = smoothstep(-z, 7, 17) * 1.9 + smoothstep(Math.abs(x), 8, 15) * 0.9;
  const lumps = (fbm(x * 0.22, 1, z * 0.22) - 0.35) * 0.8;
  const shore = smoothstep(pondAt(x, z), 0.98, 1.3);
  return 0.04 + (0.12 + Math.max(0, rise + lumps) * (1 - edge)) * shore * (1 - edge * 0.6);
}
const free = (x, z, pad = 0) => !inBed(x, z, 0.15) && Math.hypot(x - PAVILION.x, z - PAVILION.z) > PAVILION.clear && pondAt(x, z) > 1.07 + pad * 0.1 && !onPath(x, z, pad) && Math.hypot(x / 20, z / 22) < 0.96;

function land() {
  const g = new THREE.PlaneGeometry(42, 46, 150, 160).rotateX(-Math.PI / 2);
  const p = g.attributes.position, colors = [];
  const moss = new THREE.Color(0x4d6b22), grassy = new THREE.Color(0x78992c), soil = new THREE.Color(0x6e5334), wet = new THREE.Color(0x32301f), sand = new THREE.Color(0xb49466);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, height(x, z));
    const c = moss.clone().lerp(grassy, smoothstep(fbm(x * 0.5, 2, z * 0.5), 0.35, 0.65));
    c.lerp(soil, smoothstep(fbm(x * 0.8, 5, z * 0.8), 0.55, 0.75));
    if (z > 0.5) c.lerp(sand, smoothstep(2.1 - Math.abs(x - pathX(z)), 0, 1.1) * 0.7);
    c.lerp(wet, 1 - smoothstep(pondAt(x, z), 1.0, 1.14));
    const fade = 1 - smoothstep(Math.hypot(x / 20, z / 22), 0.84, 1);
    colors.push(c.r, c.g, c.b, fade);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, grainGround(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, transparent: true })));
  m.receiveShadow = true;
  m.renderOrder = -1; // drawn first, so the water lies over it
  return m;
}

// ---- still water that mirrors the garden ----
function pond() {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    let r = 0.6;
    while (r < 1.5 && pondAt(POND.x + Math.cos(a) * POND.rx * r, POND.z + Math.sin(a) * POND.rz * r) < 1.13) r += 0.02;
    shape[i ? 'lineTo' : 'moveTo'](POND.x + Math.cos(a) * POND.rx * r, -(POND.z + Math.sin(a) * POND.rz * r));
  }
  const water = new Reflector(new THREE.ShapeGeometry(shape), {
    textureWidth: 1024, textureHeight: 1024, clipBias: 0.02,
    shader: {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 } },
      vertexShader: `
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW;
        void main(){ vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float uTime; varying vec4 vUv; varying vec3 vW;
        void main(){
          vec2 p = vW.xz;
          vec2 ripple = vec2(sin(p.x * 2.3 + uTime * 0.9) + sin(p.y * 3.7 - uTime * 1.3 + p.x), cos(p.y * 2.9 + uTime * 0.8) + sin((p.x + p.y) * 4.1 + uTime)) * 0.0022;
          vec4 uv = vUv; uv.xy += ripple * uv.w;
          vec3 mirror = texture2DProj(tDiffuse, uv).rgb;
          vec3 view = normalize(cameraPosition - vW);
          float fresnel = 0.24 + 0.7 * pow(1.0 - max(view.y, 0.0), 3.0);
          vec3 deep = mix(vec3(0.004, 0.05, 0.038), vec3(0.02, 0.2, 0.15), 0.5 + 0.5 * sin(p.x * 0.45) * sin(p.y * 0.6));
          gl_FragColor = vec4(mix(deep, mirror * vec3(0.82, 0.95, 0.86), fresnel), 1.0);
        }`,
    },
  });
  water.material.transparent = true;
  water.material.depthWrite = false; // the fish are drawn on top, so they stay bright
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.13;
  return water;
}

function lotus(group) {
  const pad = new THREE.CircleGeometry(1, 28, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2);
  const p = pad.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    p.setY(i, r > 0.9 ? 0.07 * r : 0);
    col.push(...(r < 0.1 ? [0.45, 0.6, 0.1] : [0.07, 0.22 + (i % 2) * 0.05, 0.05]));
  }
  pad.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  pad.computeVertexNormals();
  const petals = [];
  for (const [count, len, tilt, color] of [[9, 0.24, 0.35, 0xe8508c], [7, 0.2, 0.75, 0xf47aaa], [5, 0.15, 1.15, 0xffb8d4]]) {
    for (let i = 0; i < count; i++) {
      petals.push(orb(0.055, 0.012, len / 2, color, 0, 0, len / 2, 8).rotateX(-tilt).rotateY((i / count) * Math.PI * 2 + tilt));
    }
  }
  petals.push(orb(0.05, 0.035, 0.05, 0xf2c630, 0, 0.07, 0, 10));
  const pads = [], blooms = [];
  while (pads.length < 100) {
    const x = POND.x + random.range(-1, 1) * POND.rx, z = POND.z + random.range(-1, 1) * POND.rz;
    // pads gather in drifts and leave open water for reflections
    if (pondAt(x, z) > 0.96 || fbm(x * 0.4, 7, z * 0.4) < 0.5) continue;
    pads.push({ x, y: 0.15 + random() * 0.012, z, ry: random() * 6.3, s: random.range(0.16, 0.5) });
    if (random() < 0.16) blooms.push({ x: x + 0.2, y: random.range(0.2, 0.34), z, ry: random() * 6.3, s: random.range(0.8, 1.35) });
  }
  group.add(instances(pad, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }), pads, false));
  group.add(instances(merge(petals), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x2a0a14 }), blooms));
}

// ---- stones ----
const stone = grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, emissive: 0x1a140c }), 'mossy_rock', 1.4);
function boulders(group, kinds) {
  // [x, z, width, height, depth]: two cliffs at the back, then rocks round the water
  const list = [
    [-10.5, -11, 3.6, 4.6, 2.8], [-7.2, -13, 2.4, 3.2, 2.2], [-13, -7.5, 2.6, 2.8, 2.4], [9.5, -11.5, 3.2, 5.4, 2.8], [12.5, -8, 2.6, 3.4, 2.4], [6.5, -13.5, 2.2, 2.8, 2],
    [0.5, -15, 2.8, 2.2, 2], [-2.8, -14, 1.5, 3.4, 1.4],
    [-8.4, -3, 1.3, 1, 1.1], [-7.6, 1.2, 0.9, 0.7, 0.8], [8.2, -2, 1.6, 1.3, 1.2], [-4.6, 2.6, 0.7, 0.45, 0.6], [3.4, 2.9, 0.95, 0.6, 0.7],
    [2.4, 6, 0.35, 0.25, 0.35], [-10.2, 6.6, 1.4, 0.8, 1.1],
  ];
  const size = new THREE.Vector3();
  list.forEach(([x, z, w, h, d], i) => {
    const [{ geometry, material }] = kinds.rock_moss_set_01[i % kinds.rock_moss_set_01.length];
    geometry.computeBoundingBox();
    geometry.boundingBox.getSize(size);
    const m = mesh(geometry, material);
    m.position.set(x, height(x, z) - h * 0.12, z);
    m.rotation.y = random() * 6.3;
    m.scale.set((w * 2.3) / size.x, (h * 1.15) / size.y, (d * 2.3) / size.z);
    group.add(m);
  });
}

function flagstones(group) {
  const parts = [];
  for (let z = 1.7; z < 19; z += 0.62) {
    for (let k = -1; k <= 1; k++) {
      const x = pathX(z) + k * 0.62 + random.range(-0.14, 0.14), zz = z + random.range(-0.14, 0.14);
      if (random() < 0.08) continue;
      const sides = 5 + Math.floor(random() * 3);
      const slab = new THREE.CylinderGeometry(0.34, 0.38, 0.09, sides, 1).toNonIndexed();
      slab.scale(random.range(0.75, 1.05), 1, random.range(0.75, 1.05)).rotateY(random() * 6.3);
      slab.translate(x, height(x, zz) + 0.01, zz);
      const c = new THREE.Color(random.pick([0xc7a679, 0xb7956c, 0xd4b78c, 0xa88b66]));
      const col = new Float32Array(slab.attributes.position.count * 3);
      for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
      slab.setAttribute('color', new THREE.BufferAttribute(col, 3));
      slab.deleteAttribute('uv');
      parts.push(slab);
    }
  }
  group.add(mesh(merge(parts), stone, false));
}

// ---- leaves, one by one ----
export function leafShape(long, wide, fold) {
  const pts = [[0, 0, 0], [wide * 0.8, fold, long * 0.3], [wide * 0.65, fold * 0.8, long * 0.68], [0, 0, long], [-wide * 0.65, fold * 0.8, long * 0.68], [-wide * 0.8, fold, long * 0.3], [0, 0, long * 0.5]];
  const pos = [];
  for (let i = 0; i < 6; i++) pos.push(...pts[6], ...pts[i], ...pts[(i + 1) % 6]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export const foliage = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uTime: windTime, uSun: { value: SUN_DIR }, ...MOOD },
  vertexShader: `
    uniform float uTime; varying vec3 vW; varying vec3 vN; varying vec3 vC;
    void main(){
      mat4 m = modelMatrix * instanceMatrix;
      vec4 w = m * vec4(position, 1.0);
      w.xyz += vec3(0.035, 0.025, 0.02) * sin(uTime * 1.7 + w.x * 1.9 + w.y * 2.6 + w.z) * length(position) * 5.0;
      vW = w.xyz; vN = normalize(mat3(m) * normal); vC = instanceColor;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform vec3 uSun; uniform vec3 uTint; varying vec3 vW; varying vec3 vN; varying vec3 vC;
    void main(){
      vec3 view = normalize(cameraPosition - vW);
      vec3 n = vN * (dot(vN, view) < 0.0 ? -1.0 : 1.0);
      float sun = max(dot(n, uSun), 0.0);
      float through = pow(max(dot(-view, uSun), 0.0), 3.0); // light glowing through the leaf
      float patch_ = 0.5 + 0.5 * sin(vW.x * 0.9 + vW.y * 0.7) * sin(vW.z * 1.1 - vW.y * 0.5);
      vec3 c = vC * (0.28 + 0.4 * max(n.y, 0.0) + sun * (0.7 + patch_));
      c += vC * vec3(2.2, 1.7, 0.4) * (through * 0.9 + sun * patch_ * 0.45);
      gl_FragColor = vec4(c * uTint, 1.0);
    }`,
});
// clouds of leaves: [x, y, z, radiusX, radiusY, radiusZ, count]
function leafCloud(clouds, colors, size = 1) {
  const total = clouds.reduce((s, c) => s + c[6], 0);
  const im = new THREE.InstancedMesh(leafShape(0.34, 0.1, 0.035), foliage, total);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  let i = 0;
  for (const [x, y, z, rx, ry, rz, count] of clouds) {
    for (let k = 0; k < count; k++) {
      let a, b, d;
      do { a = random() * 2 - 1; b = random() * 2 - 1; d = random() * 2 - 1; } while (a * a + b * b + d * d > 1);
      q.setFromEuler(e.set(random.range(-0.7, 0.7), random() * 6.3, random.range(-0.7, 0.7)));
      const s = size * random.range(0.65, 1.25);
      im.setMatrixAt(i, m.compose(v3(x + a * rx, y + b * ry, z + d * rz), q, v3(s, s, s)));
      c.set(random.pick(colors)).multiplyScalar(0.75 + (b + 1) * 0.28);
      im.setColorAt(i++, c);
    }
  }
  im.castShadow = true;
  im.frustumCulled = false;
  return im;
}

// ---- bark ----
export const bark = new THREE.MeshStandardMaterial({
  map: texture('bark_brown_02'), normalMap: texture('bark_brown_02', 'normal'), roughnessMap: texture('bark_brown_02', 'rough'),
  color: 0xe8d8c4, normalScale: new THREE.Vector2(1.6, 1.6),
});
// a ridged, tapering limb through the given points
function limb(points, r0, r1, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v3(...p)));
  const len = curve.getLength(), n = Math.max(10, Math.round(len * 5));
  const frames = curve.computeFrenetFrames(n);
  const pos = [], uv = [], idx = [];
  const seed = random() * 20;
  for (let i = 0; i <= n; i++) {
    const u = i / n, centre = curve.getPointAt(u), r = lerp(r0, r1, u);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const ridge = 1 + 0.17 * Math.sin(a * 7 + noise(a * 2, u * len, seed) * 4) + 0.28 * (noise(Math.cos(a) * 2 + seed, u * len * 0.8, Math.sin(a) * 2) - 0.5);
      const p = centre.clone().addScaledVector(frames.normals[i], Math.cos(a) * r * ridge).addScaledVector(frames.binormals[i], Math.sin(a) * r * ridge);
      pos.push(p.x, p.y, p.z);
      uv.push((j / seg) * Math.max(1, Math.round(r0 * 3)), (u * len) / 3);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function trees(group) {
  const wood = [];
  const clouds = [];
  const crown = (x, y, z, r, count) => clouds.push([x, y, z, r, r * 0.55, r, count]);

  // the old banyan, behind and to the left of the water
  const B = [-9.5, 1.2, -8];
  const at = (x, y, z) => [B[0] + x, B[1] + y, B[2] + z];
  for (const [sx, sz, lean] of [[0, 0, 0], [0.8, 0.3, 0.6], [-0.7, 0.5, -0.5], [0.1, -0.8, 0.2]]) {
    wood.push(limb([at(sx * 1.3, -0.6, sz * 1.3), at(sx * 0.6, 2.2, sz * 0.6), at(sx * 0.4 + lean * 0.4, 5.5, sz * 0.4), at(lean * 1.4, 9, sz * 0.6)], sx || sz ? 0.55 : 1.15, 0.3));
  }
  for (let i = 0; i < 9; i++) { // roots creeping outwards
    const a = (i / 9) * Math.PI * 2 + random() * 0.4, d = random.range(2.2, 4.2);
    wood.push(limb([at(Math.cos(a) * 0.5, 1.3, Math.sin(a) * 0.5), at(Math.cos(a) * 1.5, 0.15, Math.sin(a) * 1.5), at(Math.cos(a + 0.3) * d, -0.5, Math.sin(a + 0.3) * d)], 0.4, 0.07, 14));
  }
  const arms = [[6.5, 8.2, 2.5], [4, 11, -2], [-4.5, 9.5, 1], [1, 12.5, 2], [-2, 11.5, -3], [8.5, 6.5, -0.5], [2.5, 7.5, 4.5]];
  for (const [x, y, z] of arms) {
    wood.push(limb([at(0, random.range(4.5, 6.5), 0), at(x * 0.4, y * 0.82, z * 0.4), at(x * 0.72, y * 0.92, z * 0.8), at(x, y, z)], 0.42, 0.07, 16));
    crown(...at(x, y + 0.5, z), 2.8, 1250);
    crown(...at(x * 0.7, y + 1, z * 0.7), 2.1, 650);
    // thin aerial roots hanging down
    for (let k = 0; k < 3; k++) {
      const px = x * random.range(0.35, 0.95), pz = z * random.range(0.35, 0.95), top = y * 0.88, drop = random.range(2, 6.5);
      wood.push(limb([at(px, top, pz), at(px + random.range(-0.2, 0.2), top - drop * 0.5, pz), at(px + random.range(-0.3, 0.3), top - drop, pz)], 0.04, 0.012, 5));
    }
  }
  crown(...at(0, 11.5, 0), 3.6, 1400);

  // a young leaning tree on the right
  wood.push(limb([[11.5, 0.2, -2], [10.6, 2.4, -2.4], [8.8, 4, -2.6], [7.2, 5.2, -2.2]], 0.38, 0.07, 14));
  wood.push(limb([[10.2, 2.8, -2.4], [11.2, 4.6, -3.2], [11.6, 6, -4]], 0.18, 0.05, 10));
  for (const [x, y, z, r] of [[7, 5.6, -2.2, 1.5], [8.8, 5.2, -3, 1.3], [11.6, 6.4, -4, 1.7], [9.8, 6.3, -2, 1.1]]) crown(x, y, z, r, 420);

  // a branch reaching over the camera
  wood.push(limb([[12, 0, 9], [11, 4, 10], [8, 6.2, 11], [4.5, 6.6, 11.5], [2, 6.1, 12]], 0.34, 0.03, 14));
  wood.push(limb([[7.5, 6.3, 11], [6, 5.4, 10], [4.8, 5, 9.4]], 0.09, 0.02, 8));
  for (const [x, y, z, r] of [[4.6, 6.7, 11.4, 1.1], [2.4, 6.2, 12, 0.8], [4.8, 5.1, 9.4, 0.7], [7.4, 6.8, 10.6, 1.4], [10, 5.8, 10, 1.3]]) crown(x, y, z, r, 260);

  // a fallen trunk bridging the rocks at the back
  wood.push(limb([[-8, 2.6, -11], [-2.5, 3.5, -11.8], [2.5, 3.2, -11.2], [8.5, 3.6, -11]], 0.6, 0.35, 20));
  wood.push(limb([[-1, 3.7, -11.6], [0, 5, -11.4], [1.4, 5.6, -11]], 0.22, 0.05, 10));
  crown(1.5, 5.9, -11, 1.4, 380);
  crown(-3, 4.2, -11.8, 0.9, 180);

  for (const g of wood) group.add(mesh(g, bark));
  group.add(leafCloud(clouds, [0x2f6418, 0x41791d, 0x568c20, 0x6f9a22, 0x2a5a1c]));

  // vines and hanging moss under the fallen trunk
  const strands = [];
  for (let i = 0; i < 46; i++) {
    const x = random.range(-7.5, 8), drop = random.range(0.4, 2);
    strands.push([x, 3.1 - drop * 0.5, -11.2 + random.range(-0.5, 0.5), 0.09, drop * 0.5, 0.09, Math.round(drop * 34)]);
  }
  group.add(leafCloud(strands, [0x8f9c30, 0xa7aa38, 0x6f8426], 0.45));
}

// ---- ferns, grass, bushes and flowers ----
function scatter(count, pick) {
  const out = [];
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const spot = pick();
    if (spot) out.push(spot);
  }
  return out;
}
const anywhere = (pad = 0) => {
  const x = random.range(-19, 19), z = random.range(-20, 20);
  return free(x, z, pad) ? { x, y: height(x, z) - 0.03, z, ry: random() * 6.3 } : null;
};
const around = (cx, cz, spread, pad = 0) => {
  const x = cx + random.range(-spread, spread), z = cz + random.range(-spread, spread);
  return free(x, z, pad) ? { x, y: height(x, z) - 0.02, z, ry: random() * 6.3 } : null;
};

function plants(group) {
  const tufts = scatter(4200, () => {
    const s = anywhere(-0.7);
    return s && { ...s, s: random.range(0.35, 0.85) };
  });
  group.add(instances(grassTuft(5), grassMaterial, tufts, false));

  const bushes = [[-14, -13, 2.6], [-5.5, -16, 2.4], [3.5, -17, 2.8], [13.5, -13, 3], [-15, -2, 2], [15, -3, 2.2], [-12, 3, 1.4], [12.5, 3, 1.6], [-1, -17.5, 2], [10, -16, 2.2], [-11, -16, 2.4]];
  group.add(instances(shrub(61, [0x5c8f1e, 0x7aa224, 0x45761c]), leafMaterial, bushes.map(([x, z, s]) => ({ x, y: height(x, z) - 0.3, z, s, ry: random() * 6 }))));
  const low = scatter(130, () => { const s = anywhere(0.3); return s && { ...s, y: s.y - 0.12, s: random.range(0.3, 0.75) }; });
  group.add(instances(shrub(77, [0x76a428, 0x8fb52e, 0x598a1e]), leafMaterial, low));

  // flowers: five round petals on a thin stalk
  const head = merge([
    ...[0, 1, 2, 3, 4].map((i) => orb(0.03, 0.008, 0.04, 0xffffff, 0, 0, 0.038, 6).rotateX(-0.3).rotateY(i * 1.257).translate(0, 0.22, 0)),
    orb(0.017, 0.014, 0.017, 0xffd040, 0, 0.226, 0, 6),
    orb(0.006, 0.11, 0.006, 0x40701c, 0, 0.11, 0, 5),
  ]);
  const petals = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, emissive: 0x1c1418 });
  const drifts = [
    [-3.8, 9.5, 1.1, 0x8f7ae8, 150], [-5.2, 5.6, 1, 0xa896f4, 110], [-7.5, 10, 1.2, 0x7f6ad8, 90], [3.8, 8.2, 0.9, 0xf0452c, 45], [2.6, 14, 0.8, 0xff6a2c, 40],
    [-2.9, 4.2, 0.7, 0xf0452c, 30], [5, 15.5, 1.2, 0xffffff, 90], [7.5, 3, 1.1, 0xffd23c, 80], [-9, 0, 1.2, 0xff86b4, 90], [4.4, 3.4, 0.8, 0x8f7ae8, 60],
  ];
  const flowers = drifts.flatMap(([x, z, spread, color, count]) => scatter(count, () => {
    const s = around(x, z, spread);
    return s && { ...s, color, s: random.range(0.65, 1.25) };
  }));
  group.add(instances(head, petals, flowers, false));

  // rose bushes crowning the two cliffs
  const roses = [];
  const leafy = [];
  for (const [cx, cy, cz, color] of [[-10.8, 5.2, -9.6, 0xe0303c], [-6.6, 4.1, -11.6, 0xfff4e8], [9.2, 5.9, -9.8, 0xe83a44], [12.2, 4.4, -6.8, 0xfff4e8], [3.6, 3, -13.4, 0xffffff]]) {
    leafy.push({ x: cx, y: cy - 1, z: cz, s: 2, ry: random() * 6 });
    for (let i = 0; i < 150; i++) {
      const a = random() * 6.3, e = random() * 1.4, r = random.range(0.9, 1.35);
      roses.push({ x: cx + Math.cos(a) * Math.cos(e) * r * 1.2, y: cy - 0.2 + Math.sin(e) * r * 0.85, z: cz + Math.sin(a) * Math.cos(e) * r, color, s: random.range(1.7, 2.7), ry: random() * 6 });
    }
  }
  const rose = merge([orb(0.055, 0.045, 0.055, 0xffffff, 0, 0, 0, 8), ...[0, 1, 2, 3, 4].map((i) => orb(0.035, 0.016, 0.035, 0xe6e6e6, Math.sin(i * 1.257) * 0.045, -0.014, Math.cos(i * 1.257) * 0.045, 6))]);
  group.add(instances(shrub(88, [0x376a18, 0x4c801c]), leafMaterial, leafy));
  group.add(instances(rose, petals, roses, false));

  // tall orange flower spikes by the water
  const spike = merge([
    orb(0.012, 0.34, 0.012, 0x4a7a1c, 0, 0.34, 0, 6),
    paintCone(0.045, 0.2, 0xff7a1c, 0.74), paintCone(0.028, 0.09, 0xffc23c, 0.87),
  ]);
  const spikes = [[-7, 2.8], [7.4, -6.5], [-8.6, -5.5], [6, 3.6]].flatMap(([x, z]) => scatter(16, () => {
    const s = around(x, z, 0.6, -0.5);
    return s && { ...s, s: random.range(0.6, 1.15) };
  }));
  group.add(instances(spike, petals, spikes));

  // fallen petals and leaves on the path
  const flat = new THREE.CircleGeometry(0.045, 6).scale(1, 0.55, 1).rotateX(-Math.PI / 2);
  const litter = scatter(260, () => {
    const z = random.range(1.6, 18), x = pathX(z) + random.range(-1.4, 1.4);
    return { x, y: height(x, z) + 0.062, z, ry: random() * 6.3, s: random.range(0.5, 1.2), color: random.pick([0xd9a23c, 0xb0762c, 0x8fa636, 0xf2a0b8]) };
  });
  group.add(instances(flat, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), litter, false));
}
function paintCone(r, h, color, y) {
  const g = new THREE.ConeGeometry(r, h, 8).toNonIndexed();
  g.translate(0, y, 0);
  g.deleteAttribute('uv');
  const c = new THREE.Color(color), col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < col.length; i += 3) col.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ---- scanned plants ----
function scanned(group, kinds) {
  const many = (kind, count, pick, cast = false) => {
    const variants = kinds[kind];
    const spots = scatter(count, pick);
    variants.forEach((v, i) => place(group, v, spots.filter((_, k) => k % variants.length === i), cast));
  };
  const sized = (spot, a, b) => spot && { ...spot, s: random.range(a, b) };
  many('grass_medium_01', 1100, () => sized(anywhere(-0.3), 1.2, 2.8));
  many('fern_02', 130, () => { const s = anywhere(0.2); return s && (s.z < 4 || Math.abs(s.x) > 4) ? sized(s, 0.8, 1.9) : null; }, true);
  for (const [x, z] of [[-3.8, 9.5], [3.8, 8.2], [7.5, 3], [5, 15.5], [-6, 13], [-9, 0]]) many('flower_gazania', 22, () => sized(around(x, z, 1.1), 1.3, 2.4));
  many('shrub_01', 60, () => { const s = anywhere(0.6); return s && s.z < 6 ? sized(s, 1, 1.9) : null; }, true);
  many('rock_moss_set_01', 55, () => { const s = anywhere(-0.4); return s && { ...s, y: s.y - 0.06, s: random.range(0.08, 0.28) }; }, true);
  // stones lying along the water's edge
  many('rock_moss_set_01', 46, () => {
    const a = random() * Math.PI * 2, x = POND.x + Math.cos(a) * POND.rx * 1.08, z = POND.z + Math.sin(a) * POND.rz * 1.1;
    return onPath(x, z, 0.2) ? null : { x, y: 0.02, z, ry: random() * 6.3, s: random.range(0.2, 0.55) };
  }, true);
  for (const [x, z, s] of [[-15, -14, 3], [15.5, -11, 3.2], [0, -19, 2.6]]) place(group, kinds.island_tree_02[0], [{ x, y: height(x, z) - 0.2, z, s, ry: random() * 6 }]);
}

// ---- golden fish ----
// body, patch colour, how much patch
const GOLD = [[0xffb000, 0xffd84a, 0.45], [0xff8a00, 0xffc21c, 0.4], [0xffc928, 0xff7a00, 0.3], [0xff9d10, 0xfff0c8, 0.3]];
function goldfish(group) {
  const school = Array.from({ length: 16 }, (_, i) => {
    const [base, patch, amount] = GOLD[i % GOLD.length];
    const geometry = koiGeometry(base, patch, amount, i * 2.3);
    geometry.setAttribute('color', geometry.getAttribute('aColor'));
    const phase = { value: random() * 6 };
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, side: THREE.DoubleSide, emissive: 0xb06000, transparent: true, opacity: 0.93 });
    skin.onBeforeCompile = (shader) => {
      shader.uniforms.uPhase = phase;
      // the tail waves from side to side
      shader.vertexShader = 'uniform float uPhase;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float back = clamp(0.45 - position.x, 0.0, 1.3);
        transformed.z += sin(position.x * 6.5 + uPhase) * 0.1 * back * back;`);
    };
    skin.customProgramCacheKey = () => 'goldfish';
    const fish = new THREE.Mesh(geometry, skin);
    const size = random.range(0.7, 1.15);
    fish.renderOrder = 1;
    group.add(fish);
    return { fish, phase, size, a: random() * 6.3, r: random.range(0.25, 0.74), speed: random.range(0.1, 0.24) * (i % 3 ? 1 : -1), wob: random() * 6 };
  });
  // rings left on the water by the one that jumps
  const rings = [0, 1].map(() => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe8fff4, transparent: true, depthWrite: false }));
    ring.position.y = 0.145;
    ring.renderOrder = 1;
    group.add(ring);
    return ring;
  });

  const at = (f, t) => {
    const a = f.a + t * f.speed;
    return [POND.x + Math.cos(a) * POND.rx * f.r + Math.sin(a * 3 + f.wob) * 0.35, POND.z + Math.sin(a) * POND.rz * f.r + Math.cos(a * 2 + f.wob) * 0.3];
  };
  return (t) => {
    const turn = Math.floor(t / 5), since = t - turn * 5;
    school.forEach((f, i) => {
      const [x, z] = at(f, t), [nx, nz] = at(f, t + 0.1);
      const jumping = i === turn % school.length && since < 0.9;
      const k = since / 0.9;
      f.fish.position.set(x, 0.088 + (jumping ? Math.sin(Math.PI * k) * 0.75 : 0), z);
      f.fish.rotation.set(0, Math.atan2(-(nz - z), nx - x), jumping ? (0.5 - k) * 2.2 : 0, 'YZX');
      f.fish.scale.set(f.size, f.size * (jumping ? 0.95 : 0.45), f.size);
      f.phase.value = t * (jumping ? 22 : 7) + f.wob;
    });
    const f = school[turn % school.length];
    rings.forEach((ring, i) => {
      const age = since - i * 0.9; // where it leaves, then where it lands
      ring.visible = age > 0 && age < 2;
      if (!ring.visible) return;
      const [x, z] = at(f, turn * 5 + i * 0.9);
      ring.position.set(x, 0.145, z);
      ring.scale.setScalar(0.15 + age * 0.65);
      ring.material.opacity = 0.55 * (1 - age / 2);
    });
  };
}

// ---- things that move: butterflies, drifting pollen, shafts of light ----
function butterflies(group) {
  const wing = new THREE.CircleGeometry(0.07, 12).scale(1, 0.8, 1).translate(0.065, 0, 0).rotateX(-Math.PI / 2);
  return Array.from({ length: 12 }, (_, i) => {
    const m = new THREE.MeshBasicMaterial({ color: [0xffb02c, 0xfff2d0, 0x6fb4ff, 0xff7aa8][i % 4], side: THREE.DoubleSide });
    const b = new THREE.Group(), left = new THREE.Mesh(wing, m), right = new THREE.Mesh(wing, m);
    right.scale.x = -1;
    b.add(left, right);
    group.add(b);
    return { b, left, right, x: random.range(-8, 8), z: random.range(-5, 13), y: random.range(0.8, 2.6), p: random() * 20, s: random.range(0.3, 0.7) };
  });
}
function pollen(group) {
  const pos = [];
  for (let i = 0; i < 520; i++) pos.push(random.range(-14, 14), random.range(0.3, 8), random.range(-13, 16));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const dot = canvasTexture(64, 64, (ctx) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }, { repeat: false });
  const points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.07, map: dot, color: 0xffe9a8, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  group.add(points);
  return points;
}
function sunShafts(group) {
  const map = canvasTexture(128, 256, (ctx, w, h) => {
    const across = ctx.createLinearGradient(0, 0, w, 0);
    across.addColorStop(0, '#000');
    across.addColorStop(0.5, '#fff');
    across.addColorStop(1, '#000');
    ctx.fillStyle = across;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'multiply';
    const down = ctx.createLinearGradient(0, 0, 0, h);
    down.addColorStop(0, '#000');
    down.addColorStop(0.35, '#fff');
    down.addColorStop(1, '#000');
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: false });
  const material = new THREE.MeshBasicMaterial({ map, color: 0xffe2a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, z, w] of [[-5, -6, 2.2], [-1.5, -8, 1.2], [3, -5, 1.7], [6, -9, 2.6]]) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(w, 15), material);
    shaft.position.set(x, 5.5, z);
    shaft.rotation.z = -0.5;
    group.add(shaft);
  }
}

export function buildGarden() {
  const group = new THREE.Group();
  group.position.set(GARDEN.x, 0.06, GARDEN.z);
  group.rotation.y = GARDEN.ry;

  const water = pond();
  group.add(land(), water);
  lotus(group);
  flagstones(group);
  trees(group);
  plants(group);
  sunShafts(group);
  glasshouse(group);
  const bloom = tulips(group, height);
  const chime = pavilion(group, height);
  group.updateMatrixWorld();
  nature.then((kinds) => {
    boulders(group, kinds);
    scanned(group, kinds);
  });
  const swim = goldfish(group);
  const flyers = butterflies(group);
  const motes = pollen(group);

  return {
    group,
    update(t, camera) {
      water.material.uniforms.uTime.value = t;
      bloom(camera);
      chime(t);
      swim(t);
      water.visible = camera.position.distanceTo(group.position) < 140; // the mirror costs a second drawing
      motes.position.set(Math.sin(t * 0.13) * 0.6, Math.sin(t * 0.31) * 0.25, Math.cos(t * 0.11) * 0.5);
      for (const f of flyers) {
        const a = t * f.s + f.p;
        f.b.position.set(f.x + Math.sin(a) * 2.2, f.y + Math.sin(a * 3.1) * 0.25, f.z + Math.sin(a * 1.7) * 1.8);
        f.b.rotation.y = Math.atan2(Math.cos(a) * 2.2, Math.cos(a * 1.7) * 3);
        const flap = Math.sin(t * 17 + f.p) * 1.1;
        f.left.rotation.z = flap;
        f.right.rotation.z = -flap;
      }
    },
  };
}
