// Trees, shrubs, grass and flowers. Trees carry sprays of scanned leaves on
// branching limbs; shrubs and flower beds are painted clumps of little leaves.
import * as THREE from 'three';
import { v3, rng, rod, cyl, ball, box, merge, solid, instances, farCopy } from './kit.js';
import { NOISE, HAZE_GLSL, MOOD } from './paint.js';
import { grain3d } from './textures.js';

export const windTime = { value: 0 };
// trunks carry real bark
const wood = grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'bark_brown_02', 0.9);

export const grassMaterial = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { uTime: windTime, ...MOOD },
  vertexShader: NOISE + `
    uniform float uTime; attribute float aTip; varying vec3 vW; varying float vY;
    void main(){
      vY = aTip;
      vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
      float gust = noise2(w.xz * 0.12 - vec2(uTime * 0.7, uTime * 0.25));
      w.x += (gust - 0.35 + 0.15 * sin(uTime * 2.4 + w.x + w.z)) * 0.3 * vY * vY;
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: NOISE + HAZE_GLSL + `
    uniform float uTime; varying vec3 vW; varying float vY;
    void main(){
      float d = dapple(vW.xz * 0.12, uTime);
      vec3 low = vec3(0.006, 0.075, 0.012);
      vec3 high = mix(vec3(0.05, 0.30, 0.02), vec3(0.50, 0.82, 0.02), d);
      vec3 c = mix(low, high, smoothstep(0.0, 1.0, vY) * (0.75 + 0.45 * noise(vW * 1.5)));
      gl_FragColor = vec4(farHaze(c, vW), 1.0);
    }`,
});

// ---- tree foliage: sprays made from scanned leaves ----
// [x, y, width, height] of each leaf on the Poly Haven (CC0) leaf sheet
const SHEET = [[17, 20, 131, 392], [170, 20, 175, 384], [371, 33, 123, 337], [530, 50, 134, 320], [711, 20, 125, 403], [18, 645, 168, 352], [222, 592, 141, 414], [433, 618, 142, 388]];

function canvasMap(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 16;
  return tex;
}
// a twig carrying a spray of leaves, drawn once the leaf sheet has arrived
function sprayMap() {
  const tex = canvasMap(() => {});
  const sheet = new Image();
  sheet.onload = () => {
    const g = tex.image.getContext('2d'), random = rng(41);
    const leaf = (x, y, angle, length) => {
      const [sx, sy, sw, sh] = random.pick(SHEET);
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      g.filter = `brightness(${random.range(0.82, 1.2).toFixed(2)})`;
      g.drawImage(sheet, sx, sy, sw, sh, (-length * sw) / sh / 2, -length, (length * sw) / sh, length);
      g.restore();
    };
    // five twigs fanning from the middle, leaves in pairs along each
    for (let t = 0; t < 7; t++) {
      const a = (t / 7) * Math.PI * 2 + random.range(-0.3, 0.3), reach = random.range(120, 170);
      const ex = 256 + Math.sin(a) * reach, ey = 256 - Math.cos(a) * reach;
      g.strokeStyle = '#5a4a28';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(256, 256);
      g.quadraticCurveTo(256 + Math.sin(a + 0.3) * reach * 0.55, 256 - Math.cos(a + 0.3) * reach * 0.55, ex, ey);
      g.stroke();
      for (let i = 1; i <= 3; i++) {
        const k = i / 3.4, x = 256 + (ex - 256) * k, y = 256 + (ey - 256) * k;
        for (const side of [-1, 1]) leaf(x, y, a + side * random.range(0.6, 1.25), random.range(66, 98));
      }
      leaf(ex, ey, a + random.range(-0.25, 0.25), random.range(76, 92));
    }
    tex.needsUpdate = true;
  };
  sheet.src = '/textures/leaf_atlas.webp';
  return tex;
}
// a head of five-petal flowers, for the flowering trees
function blossomMap() {
  return canvasMap((g) => {
    const random = rng(43);
    for (let i = 0; i < 46; i++) {
      const a = random() * 6.3, d = Math.sqrt(random()) * 205, r = random.range(24, 38), shade = Math.round(random.range(165, 255));
      g.save();
      g.translate(256 + Math.cos(a) * d, 256 + Math.sin(a) * d);
      g.rotate(random() * 6.3);
      for (let k = 0; k < 5; k++) {
        g.rotate((Math.PI * 2) / 5);
        g.fillStyle = `rgb(${shade},${shade},${shade})`;
        g.beginPath();
        g.ellipse(0, -r * 0.55, r * 0.34, r * 0.56, 0, 0, 7);
        g.fill();
      }
      g.fillStyle = '#6e6a50';
      g.beginPath();
      g.arc(0, 0, r * 0.15, 0, 7);
      g.fill();
      g.restore();
    }
  });
}
const spray = sprayMap(), blossom = blossomMap();

// kind: 'leaf' and 'flower' for the trees; 'bush' mixes both, card by card
const sprayMaterial = (map, kind) => {
  const bush = kind === 'bush', flower = kind === 'flower';
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTime: windTime, uMap: { value: map }, uFlower: { value: blossom }, ...MOOD },
    vertexShader: `
      uniform float uTime; attribute vec3 aColor; attribute float aLight;
      ${bush ? 'attribute float aFlower; varying float vF;' : ''}
      varying vec2 vUv; varying vec3 vW; varying vec3 vColor; varying float vL;
      void main(){
        vUv = uv; vL = aLight; ${bush ? 'vF = aFlower;' : ''}
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        // no two neighbours quite the same colour. Bushes go by their number, so
        // a drifting clump of water plants never changes shade
        float h = ${bush ? 'fract(sin(float(gl_InstanceID) * 12.9898 + 4.1) * 43758.5453)' : 'fract(sin(dot(floor(m[3].xz * 0.7), vec2(12.9898, 78.233))) * 43758.5453)'};
        vec3 tint = ${bush
    ? 'h < 0.5 ? vec3(1.0) : h < 0.66 ? vec3(1.5, 1.28, 0.65) : h < 0.82 ? vec3(0.8, 1.05, 0.85) : h < 0.95 ? vec3(1.1, 1.22, 0.9) : vec3(2.3, 0.62, 0.7)'
    : 'h < 0.4 ? vec3(1.0) : h < 0.58 ? vec3(1.35, 1.18, 0.7) : h < 0.76 ? vec3(0.82, 1.06, 0.85) : h < 0.9 ? vec3(1.05, 1.2, 0.85) : vec3(1.55, 1.05, 0.55)'};
        vColor = aColor * ${flower ? 'vec3(1.0)' : bush ? 'mix(tint, vec3(1.0), aFlower)' : 'tint'};
        vec4 w = m * vec4(position, 1.0);
        float s = sin(uTime * 1.3 + w.x * 0.35 + w.y * 0.7) + 0.4 * sin(uTime * 3.1 + w.z * 1.4 + w.x);
        w.xyz += vec3(0.06, 0.035, 0.035) * s * clamp(position.y * 0.25, 0.1, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: NOISE + HAZE_GLSL + `
      uniform float uNight; uniform sampler2D uMap; uniform sampler2D uFlower; uniform float uTime;
      ${bush ? 'varying float vF;' : ''}
      varying vec2 vUv; varying vec3 vW; varying vec3 vColor; varying float vL;
      void main(){
        vec4 t = ${bush ? 'vF > 0.5 ? texture2D(uFlower, vUv) : texture2D(uMap, vUv)' : 'texture2D(uMap, vUv)'};
        // far away the thin edges average out, so keep more of them
        float far = clamp(length(vW - cameraPosition) / 260.0, 0.0, 1.0);
        if (t.a < mix(0.5, 0.2, far)) discard;
        float lum = dot(t.rgb, vec3(0.3, 0.6, 0.1));
        vec3 petal = vec3(0.35 + lum * 0.85), blade = mix(vec3(lum / 0.36), t.rgb / vec3(0.36, 0.41, 0.17), 0.4);
        vec3 detail = ${flower ? 'petal' : bush ? 'vF > 0.5 ? petal : blade' : 'blade'};
        float l = clamp(vL + (noise(vW * 0.8 + vec3(uTime * 0.12, 0.0, 0.0)) - 0.5) * 0.7, 0.0, 1.0);
        // green leaves are turned to a sunny yellow-green; other colours stay
        vec3 lime = mix(vColor, vColor.g * vec3(1.18, 1.75, 0.1), 0.88);
        vec3 leaf = mix(vColor, lime, smoothstep(0.0, 0.06, vColor.g - vColor.r));
        vec3 c = mix(leaf * vec3(0.66, 0.76, 0.5), leaf, smoothstep(0.02, 0.42, l));
        c = mix(c, leaf * vec3(1.9, 1.65, 1.0) + vec3(0.02, 0.018, 0.0), smoothstep(0.55, 0.98, l));
        // after dark the leaves sit back: deeper and cooler, not lime (sunset, uNight 0.3, stays as it is)
        float dark = smoothstep(0.35, 1.0, uNight); float grey = dot(c, vec3(0.3, 0.6, 0.1));
        c = mix(c, mix(c, vec3(grey), 0.12) * vec3(0.6, 0.6, 0.72), dark);
        gl_FragColor = vec4(farHaze(c * detail, vW), 1.0);
      }`,
  });
  material.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.4 });
  return material;
};
const treeLeaves = sprayMaterial(spray, 'leaf'), treeFlowers = sprayMaterial(blossom, 'flower');
export const leafMaterial = sprayMaterial(spray, 'bush');

// folded cards facing up and out from the middle of their cluster
const up = v3(0, 0, 1), out3 = v3(0, 0, 0), spin = new THREE.Quaternion();
const FOLD = [[-0.5, -0.5, 0], [0, -0.5, 0.13], [0, 0.5, 0.13], [-0.5, -0.5, 0], [0, 0.5, 0.13], [-0.5, 0.5, 0],
  [0, -0.5, 0.13], [0.5, -0.5, 0], [0.5, 0.5, 0], [0, -0.5, 0.13], [0.5, 0.5, 0], [0, 0.5, 0.13]];
function sprays(into, random, center, rx, ry, rz, count, size, colors, light = 0, petal = 0) {
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    let x, y, z;
    do { x = random() * 2 - 1; y = random() * 2 - 1; z = random() * 2 - 1; } while (x * x + y * y + z * z > 1);
    out3.set(x + random.range(-0.5, 0.5), y * 0.5 + random.range(0.35, 1.2), z + random.range(-0.5, 0.5)).normalize();
    q.setFromUnitVectors(up, out3);
    q.multiply(spin.setFromAxisAngle(up, random() * 6.3));
    const s = size * random.range(0.8, 1.2);
    color.set(random.pick(colors));
    // now and then a leaf spray that is turning yellow
    if (random() < 0.045 && !petal) color.lerp(new THREE.Color(0xb8901c), 0.7);
    const lit = 0.46 + y * 0.34 - x * 0.12 + light + random.range(-0.1, 0.1);
    for (const [u, v, w] of FOLD) {
      const p = v3(u * s, v * s, w * s).applyQuaternion(q);
      into.pos.push(center.x + x * rx + p.x, center.y + y * ry + p.y, center.z + z * rz + p.z);
      into.uv.push(u + 0.5, v + 0.5);
      into.col.push(color.r, color.g, color.b);
      into.light.push(lit);
      into.flower?.push(petal);
    }
  }
}

// a limb that wanders and tapers on its way, with its bark
function limb(parts, random, from, to, r0, r1, seg, bends = 3, sag = 0.3) {
  const long = from.distanceTo(to);
  let last = from.clone();
  for (let i = 1; i <= bends; i++) {
    const k = i / bends, p = from.clone().lerp(to, k);
    const loose = Math.sin(k * Math.PI) * long;
    p.x += random.range(-0.09, 0.09) * loose;
    p.z += random.range(-0.09, 0.09) * loose;
    p.y += loose * sag * 0.35;
    parts.push(rod(last, p, r0 + (r1 - r0) * ((i - 1) / bends), r0 + (r1 - r0) * k, BARK, seg));
    last = p;
  }
  return last;
}

// ---- Glass House wood: one smooth curved tube per limb (garden.js method) ----
// bark ridges run round it, and near the ground the trunk swells into buttress lobes; no rng, so tree shapes stay put
const wob = (a, b, c) => 0.5 + 0.25 * Math.sin(a * 1.7 + b * 2.3 + c) + 0.25 * Math.sin(a * 3.1 - b * 1.3 + c * 1.7);
function tube(points, r0, r1, seg, salt = 0, flare = 0, perM = 2.2) {
  const curve = new THREE.CatmullRomCurve3(points);
  const len = curve.getLength(), n = Math.max(3, Math.round(len * perM));
  const frames = curve.computeFrenetFrames(n);
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, c = curve.getPointAt(u), r = r0 + (r1 - r0) * Math.pow(u, 0.8);
    const fl = flare * Math.exp(-(u * len) / 0.5);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const ridge = 1 + 0.1 * Math.sin(a * 7 + wob(a, u * len, salt) * 4) + 0.16 * (wob(Math.cos(a) * 2 + salt, u * len * 0.8, Math.sin(a) * 2) - 0.5);
      const rr = r * ridge + fl * (0.35 + 0.65 * Math.pow(Math.max(0, Math.cos(a * 5 + salt)), 2));
      const p = c.clone().addScaledVector(frames.normals[i], Math.cos(a) * rr).addScaledVector(frames.binormals[i], Math.sin(a) * rr);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g = g.toNonIndexed();
  const col = new THREE.Color(BARK), k = g.attributes.position.count, ca = new Float32Array(k * 3);
  for (let i = 0; i < k; i++) col.toArray(ca, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
  return g;
}
// same path and random draws as limb(), but one curved, ridged tube instead of straight rods
function curvedLimb(parts, random, from, to, r0, r1, seg, bends = 3, sag = 0.3) {
  const long = from.distanceTo(to), pts = [from.clone()];
  for (let i = 1; i <= bends; i++) {
    const k = i / bends, p = from.clone().lerp(to, k);
    const loose = Math.sin(k * Math.PI) * long;
    p.x += random.range(-0.09, 0.09) * loose;
    p.z += random.range(-0.09, 0.09) * loose;
    p.y += loose * sag * 0.35;
    pts.push(p);
  }
  parts.push(tube(pts, r0, r1, seg, from.x * 3.1 + to.z, 0, 1.6));
  return pts[pts.length - 1];
}
// a trunk that leans and bends a little, with a flared, buttressed foot
function trunkTube(top, r0, r1, seg, salt, flare) {
  const lx = top.x, lz = top.z, h = top.y, w = 0.08 * Math.sin(salt * 1.3), w2 = 0.08 * Math.cos(salt * 0.7);
  return tube([v3(0, -0.2, 0), v3(lx * 0.1 + w, h * 0.3, lz * 0.1 + w2), v3(lx * 0.55 - w, h * 0.66, lz * 0.55 - w2), top], r0, r1, seg, salt, flare);
}

// ---- gathering the cards into one shape ----
const q = new THREE.Quaternion();
function foliageGeometry(build) {
  const out = { pos: [], uv: [], col: [], light: [], flower: [] };
  build(out);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2));
  g.setAttribute('aColor', new THREE.Float32BufferAttribute(out.col, 3));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(out.light, 1));
  // tree shapes carry no petal marks; their materials do not ask for them
  if (out.flower.length === out.light.length) g.setAttribute('aFlower', new THREE.Float32BufferAttribute(out.flower, 1));
  return g;
}

const GREENS = [0x4a9a20, 0x3c8c1e, 0x58a522];
const DEEP = [0x3c8c1e, 0x2f7a22, 0x468f1e];
const BARK = 0x7a5232;

// the young street trees along the riverside, held by three wooden poles
export function youngTree(seed) {
  const random = rng(seed);
  const trunk = [trunkTube(v3(0.05, 3.3, 0), 0.12, 0.075, 7, seed, 0.05)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    trunk.push(rod(v3(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85), v3(Math.cos(a) * 0.12, 2.1, Math.sin(a) * 0.12), 0.05, 0.05, 0xc79a60, 5));
  }
  const foliage = foliageGeometry((out) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + random(), r = i ? random.range(0.45, 1.35) : 0;
      const c = v3(Math.cos(a) * r, 3.5 + (i ? random.range(0, 1.7) : 2.1), Math.sin(a) * r);
      const end = curvedLimb(trunk, random, v3(0.04, random.range(2.3, 3.3), 0), c, 0.055, 0.018, 5, 3);
      sprays(out, random, end, 0.62, 0.48, 0.62, 14, 0.8, GREENS);
    }
  });
  return { trunk: merge(trunk), foliage, material: treeLeaves };
}

export function shadeTree(seed, colors = DEEP, flowers = null) {
  const random = rng(seed);
  const trunk = [trunkTube(v3(0.2, 2.95, 0), 0.46, 0.29, 12, seed, 0.32)];
  // roots gripping the soil, arching out of the flare
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + random();
    trunk.push(tube([v3(Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.22), v3(Math.cos(a) * 0.62, 0.16, Math.sin(a) * 0.62), v3(Math.cos(a + 0.15) * 1.1, -0.06, Math.sin(a + 0.15) * 1.1)], 0.17, 0.04, 6, a, 0, 3));
  }
  const leaves = { pos: [], uv: [], col: [], light: [] }, bloom = { pos: [], uv: [], col: [], light: [] };
  const green = flowers ? colors.filter((c) => !flowers.includes(c)) : colors;
  const crown = (c, rx, ry, count, size) => {
    sprays(leaves, random, c, rx, ry, rx, count, size, green.length ? green : colors);
    if (flowers) sprays(bloom, random, v3(c.x, c.y + ry * 0.55, c.z), rx, ry * 0.55, rx, Math.round(count * 0.8), size * 0.82, flowers, 0.1);
  };
  // heavy limbs, each forking into smaller branches that carry the leaves
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + random.range(-0.3, 0.3), r = i === 0 ? 0.4 : random.range(1.7, 2.7);
    const c = v3(Math.cos(a) * r, i === 0 ? 6.7 : random.range(4.3, 5.6), Math.sin(a) * r);
    const end = curvedLimb(trunk, random, v3(0.15, random.range(2.2, 3), 0), c, 0.22, 0.085, 8, 3);
    crown(end, 1.15, 0.8, 20, 1.15);
    for (let k = 0; k < 2; k++) {
      const b = a + (k ? 0.8 : -0.8) + random.range(-0.4, 0.4), out = random.range(0.9, 1.6);
      const tip = v3(end.x + Math.cos(b) * out, end.y + random.range(-0.35, 1.0), end.z + Math.sin(b) * out);
      const last = limb(trunk, random, end, tip, 0.08, 0.024, 4, 2);
      crown(last, 0.95, 0.62, 13, 1.0);
      // bare twigs poking out past the leaves
      trunk.push(rod(last, v3(last.x + Math.cos(b) * 0.75, last.y + random.range(0, 0.6), last.z + Math.sin(b) * 0.75), 0.022, 0.006, BARK, 3));
    }
  }
  const make = (o) => foliageGeometry((into) => Object.assign(into, o));
  return { trunk: merge(trunk), foliage: make(leaves), material: treeLeaves, full: !flowers, ...(flowers ? { blooms: make(bloom) } : {}) };
}

export function mangrove(seed) {
  const random = rng(seed);
  const trunk = [];
  const foliage = foliageGeometry((out) => {
    for (let i = 0; i < 5; i++) {
      const c = v3(random.range(-1.8, 1.8), random.range(1, 3), random.range(-1.8, 1.8));
      trunk.push(tube([v3(c.x * 0.4, -1.5, c.z * 0.4), v3(c.x * 0.55, c.y * 0.35 - 0.6, c.z * 0.55), v3(c.x * 0.85, c.y * 0.75, c.z * 0.85), c], 0.1, 0.03, 6, i + seed));
      for (let k = 0; k < 3; k++) {   // stilt roots arching down from the stem into the mud
        const a = seed * 1.7 + i * 2.1 + k * 2.09, at = c.y * 0.3 - 0.9, sx = c.x * 0.5, sz = c.z * 0.5, d = 0.9 + 0.3 * k;
        trunk.push(tube([v3(sx, at, sz), v3(sx + Math.cos(a) * d * 0.55, at + 0.35, sz + Math.sin(a) * d * 0.55), v3(sx + Math.cos(a) * d, -1.6, sz + Math.sin(a) * d)], 0.045, 0.03, 5, a, 0, 3));
      }
      sprays(out, random, c, 1.25, 0.9, 1.25, 24, 1.0, [0x2f6e30, 0x3f7f24, 0x286028]);
    }
  });
  return { trunk: merge(trunk), foliage, material: treeLeaves };
}

export function shrub(seed, colors = GREENS) {
  const random = rng(seed);
  return foliageGeometry((out) => {
    // a shaded heart, a full outer coat and a few new shoots standing above
    sprays(out, random, v3(0, 0.42, 0), 0.3, 0.24, 0.3, 8, 0.68, colors, -0.22);
    sprays(out, random, v3(0, 0.56, 0), 0.52, 0.4, 0.52, 22, 0.56, colors);
    sprays(out, random, v3(0, 0.98, 0), 0.42, 0.14, 0.42, 5, 0.34, colors, 0.14);
  });
}

export function flowerClump(seed, color) {
  const random = rng(seed);
  return foliageGeometry((out) => {
    sprays(out, random, v3(0, 0.2, 0), 0.34, 0.12, 0.34, 9, 0.46, GREENS);
    sprays(out, random, v3(0, 0.44, 0), 0.4, 0.1, 0.4, 11, 0.3, [color], 0.12, 1);
  });
}

// a climber trained over a frame, such as bougainvillea on a garden arch (Saigon gate arches: woody stems twisting up from a planter at
// each foot, small leaves all along, the bracts massed at the crown and hanging in loose sprays, thin at the feet). `path` runs from one
// foot over the frame to the other, in the plant's own space; returns a kind for plant()
export function climber(path, seed, colors = GREENS, flowers = [0xd0287a]) {
  const random = rng(seed);
  const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
  const len = curve.getLength(), n = Math.max(8, Math.round(len / 0.14));
  const frames = curve.computeFrenetFrames(n);
  let y0 = Infinity, y1 = -Infinity;
  for (const p of path) { y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
  const height = (p) => (p.y - y0) / Math.max(0.01, y1 - y0);
  const trunk = [];
  // two stems from each foot, winding round the frame and thinning to the crown
  for (const [from, to] of [[0, 0.56], [1, 0.44]]) for (let s = 0; s < 2; s++) {
    const pts = [], k = 14;
    for (let i = 0; i <= k; i++) {
      const u = from + (to - from) * (i / k), j = Math.round(u * n), a = u * len * 2.6 + s * 2.4 + from * 1.3;
      pts.push(curve.getPointAt(u).addScaledVector(frames.binormals[j], Math.cos(a) * 0.11).addScaledVector(frames.normals[j], Math.sin(a) * 0.05));
    }
    trunk.push(tube(pts, s ? 0.03 : 0.045, 0.012, 5, seed + s + from * 7, 0, 3));
  }
  const leaves = { pos: [], uv: [], col: [], light: [] }, bloom = { pos: [], uv: [], col: [], light: [] };
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), h = height(p), out = frames.normals[i];
    const c = p.clone().addScaledVector(out, random.range(-0.06, 0.12));
    sprays(leaves, random, c, 0.3 + 0.12 * h, 0.22 + 0.1 * h, 0.3 + 0.12 * h, Math.round(4 + 4 * h), 0.34, colors, -0.12);   // a little shaded under the bracts
    if (h > 0.3 || random() < 0.2) sprays(bloom, random, c.clone().addScaledVector(out, 0.06), 0.34, 0.22, 0.34, Math.round(1 + 8 * h * h), 0.3, flowers, 0.12);
    // loose sprays hanging from the crown
    if (h > 0.72 && i % 2 === 0) sprays(bloom, random, c.clone().add(v3(random.range(-0.15, 0.15), -random.range(0.28, 0.62), 0)), 0.16, 0.26, 0.16, 3, 0.26, flowers, 0.05);
  }
  const make = (o) => foliageGeometry((into) => Object.assign(into, o));
  return { trunk: merge(trunk), foliage: make(leaves), material: treeLeaves, blooms: make(bloom) };
}

export function grassTuft(seed) {
  const random = rng(seed);
  const pos = [], tip = [];
  for (let i = 0; i < 11; i++) {
    const a = random() * Math.PI * 2, r = random() * 0.45;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, h = random.range(0.35, 0.8), w = random.range(0.045, 0.075);
    const turn = random() * 6.3, dx = Math.cos(turn), dz = Math.sin(turn), bend = random.range(0.1, 0.35);
    const at = (t, side) => [x + dx * side * w * (1 - t * t) - dz * bend * t * t, h * t, z + dz * side * w * (1 - t * t) + dx * bend * t * t];
    for (let k = 0; k < 3; k++) {
      const t0 = k / 3, t1 = (k + 1) / 3;
      for (const [t, s] of [[t0, -1], [t0, 1], [t1, 1], [t0, -1], [t1, 1], [t1, -1]]) {
        pos.push(...at(t, s));
        tip.push(t);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

// mown lawn: a flat patch of many short fine blades, one triangle each
export function lawnPatch(seed) {
  const random = rng(seed), pos = [], tip = [];
  for (let i = 0; i < 64; i++) {
    const x = random.range(-0.36, 0.36), z = random.range(-0.36, 0.36), h = random.range(0.07, 0.14), w = random.range(0.007, 0.012);
    const a = random() * 6.3, dx = Math.cos(a) * w, dz = Math.sin(a) * w, b = random() * 6.3, lean = random.range(0.01, 0.06);
    pos.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x + Math.cos(b) * lean, h, z + Math.sin(b) * lean);
    tip.push(0.25, 0.25, 0.8);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

// a wide, flat-topped rain tree: a tall clean trunk, long near-level limbs, a broad umbrella of leaves
export function rainTree(seed, colors = [0x4a9a20, 0x5aa824, 0x3c8c1e]) {
  const random = rng(seed);
  const trunk = [trunkTube(v3(0.2, 3.45, 0), 0.56, 0.36, 12, seed, 0.42)];
  for (let i = 0; i < 6; i++) {   // surface roots snaking out of the buttresses
    const a = i * 1.05 + random();
    trunk.push(tube([v3(Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28), v3(Math.cos(a) * 0.75, 0.14, Math.sin(a) * 0.75), v3(Math.cos(a - 0.2) * 1.45, -0.06, Math.sin(a - 0.2) * 1.45)], 0.2, 0.04, 6, a, 0, 3));
  }
  const leaves = { pos: [], uv: [], col: [], light: [] };
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + random.range(-0.25, 0.25), r = random.range(3.2, 4.6);
    const c = v3(Math.cos(a) * r, random.range(5.4, 6.4), Math.sin(a) * r);
    const end = curvedLimb(trunk, random, v3(0.2, random.range(3, 3.6), 0), c, 0.26, 0.09, 8, 3, 0.15);
    sprays(leaves, random, end, 1.7, 0.55, 1.7, 22, 1.25, colors);
    for (const k of [-1, 1]) {
      const b = a + k * random.range(0.5, 0.9), o = random.range(1.2, 2.0);
      const tip = v3(end.x + Math.cos(b) * o, end.y + random.range(-0.3, 0.5), end.z + Math.sin(b) * o);
      const last = limb(trunk, random, end, tip, 0.09, 0.025, 4, 2, 0.1);
      sprays(leaves, random, last, 1.3, 0.45, 1.3, 14, 1.1, colors);
    }
  }
  sprays(leaves, random, v3(0, 6.9, 0), 2.2, 0.35, 2.2, 14, 1.2, colors, 0.12);
  return { trunk: merge(trunk), foliage: foliageGeometry((into) => Object.assign(into, leaves)), material: treeLeaves };
}

// a long arching frond: two folded halves with a raised midrib, tapering to a point
function frond(into, from, dir, len, width, color, droop) {
  const side = v3(-dir.z, 0, dir.x).normalize(), N = 6, rows = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    const mid = from.clone().addScaledVector(dir, len * k);
    mid.y += Math.sin(k * Math.PI * 0.8) * len * 0.28 - droop * k * k * len;
    const w = width * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI) ** 0.7 * (1 - k * 0.55);
    rows.push({ mid, w, k });
  }
  const push = (p, u, v, lit) => { into.pos.push(p.x, p.y, p.z); into.uv.push(u, v); into.col.push(color.r, color.g, color.b); into.light.push(lit); into.flower?.push(0); };
  for (let i = 0; i < N; i++) {
    const a = rows[i], b = rows[i + 1];
    for (const sd of [-1, 1]) {
      const a0 = a.mid.clone(), b0 = b.mid.clone();
      const a1 = a.mid.clone().addScaledVector(side, sd * a.w).add(v3(0, -a.w * 0.35, 0));
      const b1 = b.mid.clone().addScaledVector(side, sd * b.w).add(v3(0, -b.w * 0.35, 0));
      const ul = sd < 0 ? 0 : 1;
      const tri = sd < 0 ? [[a0, 0.5, a.k], [a1, ul, a.k], [b1, ul, b.k], [a0, 0.5, a.k], [b1, ul, b.k], [b0, 0.5, b.k]]
        : [[a0, 0.5, a.k], [b1, ul, b.k], [a1, ul, a.k], [a0, 0.5, a.k], [b0, 0.5, b.k], [b1, ul, b.k]];
      for (const [pt, u, k] of tri) push(pt, u, k, 0.52 + (1 - k) * 0.12);
    }
  }
}

// a tall, gently leaning palm: ringed trunk, a green crownshaft and a rosette of arching fronds
export function palm(seed, colors = [0x3f8f2a, 0x4a9a2a, 0x357f24]) {
  const random = rng(seed);
  const lean = random.range(-0.9, 0.9), height = random.range(8.5, 11), trunk = [];
  let last = v3(0, 0, 0);
  const N = 7;
  for (let i = 1; i <= N; i++) {
    const k = i / N, p = v3(lean * k * k * 1.4, height * k, random.range(-0.05, 0.05) + lean * 0.3 * k * k);
    trunk.push(rod(last, p, 0.24 - (i - 1) * 0.016, 0.24 - i * 0.016, i === 1 ? 0x8a7a66 : 0xa39682, 10));
    last = p;
  }
  for (let i = 1; i < 26; i++) { // growth rings
    const k = i / 26, y = height * k, x = lean * k * k * 1.4;
    if (i % 2) trunk.push(cyl(0.245 - k * 0.1, 0.245 - k * 0.1, 0.03, 0x8e8170, x, y, lean * 0.3 * k * k, 10));
  }
  trunk.push(rod(last, v3(last.x, last.y + 0.8, last.z), 0.14, 0.17, 0x7c9a4e, 10), ball(0.2, 0x5f7f3a, last.x, last.y + 0.9, last.z, 1));
  for (let i = 0; i < 3; i++) trunk.push(ball(0.11, 0x6a4a2a, last.x + Math.cos(i * 2.1) * 0.22, last.y - 0.1, last.z + Math.sin(i * 2.1) * 0.22, 0)); // coconuts
  const base = v3(last.x, last.y + 0.95, last.z);
  const leaves = { pos: [], uv: [], col: [], light: [] };
  const color = new THREE.Color();
  const count = 15;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + random.range(-0.15, 0.15);
    const dir = v3(Math.cos(a), 0, Math.sin(a));
    color.set(random.pick(colors));
    frond(leaves, base, dir, random.range(3.4, 4.4), random.range(0.5, 0.65), color, random.range(0.2, 0.9) + (i % 2) * 0.5);
  }
  return { trunk: merge(trunk), foliage: foliageGeometry((into) => Object.assign(into, leaves)), material: treeLeaves };
}

// an oil palm as planted along the Saigon riverside: a stout grey-brown trunk scarred by old frond bases, a woolly collar of stubs under a
// full, heavy crown of long arching fronds, and a few orange fruit bunches
export function oilPalm(seed, colors = [0x3f8a2a, 0x4a9a2a, 0x2f7a22]) {
  const random = rng(seed);
  const lean = random.range(-0.5, 0.5), height = random.range(5.6, 7.4), trunk = [];
  let last = v3(0, 0, 0);
  const N = 6;
  for (let i = 1; i <= N; i++) {
    const k = i / N, p = v3(lean * k * k, height * k, lean * 0.25 * k * k);
    trunk.push(rod(last, p, 0.31 - (i - 1) * 0.02, 0.31 - i * 0.02, i === 1 ? 0x6a5a48 : 0x7a6a56, 10));
    last = p;
  }
  for (let i = 1; i < 34; i++) { // frond-base scars, staggered like a cross-hatch
    const k = i / 34, y = height * k, a = i * 2.4;
    const x = lean * k * k + Math.cos(a) * (0.28 - k * 0.04), z = lean * 0.25 * k * k + Math.sin(a) * (0.28 - k * 0.04);
    trunk.push(rod(v3(x - Math.cos(a) * 0.05, y - 0.13, z - Math.sin(a) * 0.05), v3(x + Math.cos(a) * 0.05, y + 0.13, z + Math.sin(a) * 0.05), 0.1, 0.035, i % 2 ? 0x5e5042 : 0x857560, 5));
  }
  const top = last;
  trunk.push(rod(top, v3(top.x, top.y + 0.55, top.z), 0.3, 0.2, 0x6f7f46, 10), ball(0.3, 0x5f7f3a, top.x, top.y + 0.65, top.z, 1));
  for (let i = 0; i < 9; i++) { const a = i * 0.7; trunk.push(rod(v3(top.x, top.y - 0.5, top.z), v3(top.x + Math.cos(a) * 0.62, top.y - 0.9, top.z + Math.sin(a) * 0.62), 0.07, 0.04, 0x6a5a40, 5)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; trunk.push(ball(0.17, 0xd9701a, top.x + Math.cos(a) * 0.45, top.y - 0.15, top.z + Math.sin(a) * 0.45, 1), ball(0.13, 0xb85a14, top.x + Math.cos(a + 0.4) * 0.5, top.y - 0.35, top.z + Math.sin(a + 0.4) * 0.5, 1)); }
  const base = v3(top.x, top.y + 0.7, top.z);
  const leaves = { pos: [], uv: [], col: [], light: [] };
  const color = new THREE.Color();
  const count = 32;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 * 1.618 * 3 % (Math.PI * 2) + random.range(-0.1, 0.1);
    const ring = i < 11 ? 0 : i < 22 ? 1 : 2;   // outer fronds hang lower, inner ones stand up
    color.set(random.pick(colors));
    const dir = v3(Math.cos(a), 0, Math.sin(a));
    frond(leaves, base.clone().add(v3(0, ring === 2 ? 0.25 : 0, 0)), dir, random.range(4.2, 5.4) - ring * 0.5, random.range(0.55, 0.7), color, 0.45 + ring * 0.25 + random.range(-0.1, 0.1));
  }
  return { trunk: merge(trunk), foliage: foliageGeometry((into) => Object.assign(into, leaves)), material: treeLeaves };
}

// a Mexican fan palm: a straight grey trunk with a shaggy skirt of dead leaves and a round head of broad fan-shaped leaves on long stalks
export function fanPalm(seed, colors = [0x4a9a2a, 0x5aa832, 0x3f8a26]) {
  const random = rng(seed);
  const height = random.range(4.2, 5.6), trunk = [];
  let last = v3(0, 0, 0);
  for (let i = 1; i <= 5; i++) {
    const k = i / 5, p = v3(random.range(-0.06, 0.06), height * k, random.range(-0.06, 0.06));
    trunk.push(rod(last, p, 0.27 - (i - 1) * 0.02, 0.27 - i * 0.02, 0x8b8070, 9));
    last = p;
  }
  for (let i = 1; i < 18; i++) trunk.push(cyl(0.27 - (i / 18) * 0.1, 0.27 - (i / 18) * 0.1, 0.025, 0x6f6558, 0, height * i / 18, 0, 9));
  for (let i = 0; i < 12; i++) { const a = i * 0.52, y = height - 0.2 - (i % 3) * 0.35; trunk.push(rod(v3(0, y, 0), v3(Math.cos(a) * 0.5, y - 0.8, Math.sin(a) * 0.5), 0.05, 0.03, 0x8a7440, 5)); }
  trunk.push(ball(0.3, 0x6f8a3c, last.x, last.y + 0.1, last.z, 1));
  const leaves = { pos: [], uv: [], col: [], light: [] };
  const color = new THREE.Color();
  const count = 17;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + random.range(-0.15, 0.15);
    color.set(random.pick(colors));
    const up = i % 2 ? 0 : 0.35;
    frond(leaves, v3(last.x, last.y + 0.15 + up * 0.4, last.z), v3(Math.cos(a), 0, Math.sin(a)), random.range(1.7, 2.3), random.range(0.85, 1.05), color, 0.55 + (i % 3) * 0.18);
  }
  return { trunk: merge(trunk), foliage: foliageGeometry((into) => Object.assign(into, leaves)), material: treeLeaves };
}

// the other colours seen in Saigon's streets: golden leaves, the copper of an
// Indian almond turning, and purple crape myrtle
let others;
const species = () => (others ??= [
  shadeTree(601, [0xc79a14, 0xa8a81c, 0xdcae18]),
  shadeTree(607, [0xb8481a, 0xd06a1c, 0x7c8c1e]),
  shadeTree(613, [0x3c8c1e, 0x4a9a20], [0x8a4fd0, 0xb06ae8]),
  rainTree(619),
  palm(623),
]);

// plant many copies of a tree; returns the trunk and leaf meshes
export function plant(kind, spots, mix = true) {
  const group = new THREE.Group();
  // full-grown trees never stand closer than 2.4 m: the scan found pairs 0.1 to 1.4 m apart (trunks and crowns fused) in the lawn south of the Galleria
  if (kind.full && spots.length > 1) {
    const kept = [];
    spots = spots.filter((p) => { if (kept.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 2.4)) return false; kept.push(p); return true; });
  }
  if (!spots.length) return group;
  const add = (tree, list) => {
    if (!list.length) return;
    const trunks = instances(tree.trunk, wood, list);
    group.add(tree.trunk?.attributes?.position ? farCopy(trunks) : trunks, instances(tree.foliage, tree.material ?? leafMaterial, list));
    if (tree.blooms) group.add(instances(tree.blooms, treeFlowers, list));
  };
  // in a group of full-grown green trees, about one in six is another kind
  const grown = mix && kind.full && spots.length > 5;
  const pick = (p) => (grown ? Math.abs(Math.round(p.x * 3.7 + p.z * 5.3)) % 18 : 99);
  add(kind, spots.filter((p) => pick(p) > 4));
  if (grown) species().forEach((tree, k) => add(tree, spots.filter((p) => pick(p) === k)));
  return group;
}

// the many trees outside the detailed spots: real trunks, branches and leaves,
// built lighter than the close-up trees so there can be thousands
// far = the same crown shape from fewer, bigger sprays and no limbs: from a
// distance it reads the same and costs a third
function parkTree(seed, colors, flowers = null, far = false) {
  const random = rng(seed);
  const trunk = [far ? rod(v3(0, 0, 0), v3(0.12, 2.9, 0), 0.3, 0.17, BARK, 4) : trunkTube(v3(0.12, 2.9, 0), 0.3, 0.17, 7, seed, 0.18)];
  const bloom = { pos: [], uv: [], col: [], light: [] };
  const foliage = foliageGeometry((out) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 6) * Math.PI * 2 + random(), top = i >= 6;
      const r = top ? random.range(0, 1) : random.range(1.5, 2.5);
      const c = v3(Math.cos(a) * r, top ? random.range(5.1, 6) : random.range(3.5, 4.8), Math.sin(a) * r);
      const end = limb(far ? [] : trunk, random, v3(0.08, random.range(1.9, 2.8), 0), c, 0.11, 0.03, 4, 2);
      sprays(out, random, end, 1.1, 0.78, 1.1, far ? 5 : 11, far ? 2.05 : 1.4, colors);
      if (flowers) sprays(bloom, random, v3(end.x, end.y + 0.45, end.z), 1.05, 0.45, 1.05, far ? 3 : 7, far ? 1.8 : 1.2, flowers, 0.1);
    }
  });
  const make = flowers ? foliageGeometry((into) => Object.assign(into, bloom)) : null;
  return { trunk: merge(trunk), foliage, blooms: make };
}

// planted in squares, so squares out of sight are skipped and distant ones use
// the light trees
export function parkForest(spots) {
  const group = new THREE.Group();
  // [seed, leaves, blossom, how many in every twenty]
  const kinds = [
    [311, [0x4a9a20, 0x3c8c1e, 0x58a522], null, 6],
    [313, [0x6fae24, 0x8cbc2a, 0x4a9a20], null, 5],
    [317, [0x2f8224, 0x3c9620, 0x469a28], null, 4],
    [331, [0xc79a14, 0xa8a81c, 0xdcae18], null, 2],
    [337, [0xb8481a, 0xd06a1c, 0x7c8c1e], null, 1],
    [347, [0x3c8c1e, 0x4a9a20], [0xd8281a, 0xf0561a], 1],
    [349, [0x3c8c1e, 0x4a9a20], [0x8a4fd0, 0xb06ae8], 1],
  ];
  const TILE = 360;
  const tiles = new Map();
  let from = 0;
  for (const [seed, colors, flowers, share] of kinds) {
    const lo = from, hi = (from += share);
    const shapes = [parkTree(seed, colors, flowers), parkTree(seed, colors, flowers, true)];
    const squares = new Map();
    spots.forEach((p, i) => {
      if ((i * 7) % 20 < lo || (i * 7) % 20 >= hi) return;
      const key = `${Math.floor(p.x / TILE)},${Math.floor(p.z / TILE)}`;
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push({ x: p.x, y: 0, z: p.z, ry: p.ry, s: p.s * 1.05, sy: 0.9 + ((((p.x * 7 + p.z * 3) % 1) + 1) % 1) * 0.3 });
    });
    for (const [key, items] of squares) {
      if (!tiles.has(key)) {
        const [i, j] = key.split(',').map(Number);
        const tile = { x: (i + 0.5) * TILE, z: (j + 0.5) * TILE, levels: [new THREE.Group(), new THREE.Group()] };
        tile.levels[0].visible = false;
        group.add(...tile.levels);
        tiles.set(key, tile);
      }
      shapes.forEach((shape, level) => {
        const into = tiles.get(key).levels[level];
        // The distant park trunk is a single tapered rod. Embed its base like
        // the detailed trunk on the Thủ Thiêm bank without moving the crown.
        const rooted = level === 0 ? items : items.map(p => {
          if (p.x <= -25 || p.x >= 345 || p.z <= -52 || p.z >= 736) return p;
          return { ...p, y: -0.22 * p.sy * p.s, sy: p.sy * (3.12 / 2.9), sx: 1.15, sz: 1.15 };
        });
        const trunks = instances(shape.trunk, wood, rooted, false);
        trunks.userData.noMirror = true;
        into.add(trunks, instances(shape.foliage, treeLeaves, items, false));
        if (shape.blooms) into.add(instances(shape.blooms, treeFlowers, items, false));
      });
    }
  }
  group.userData.update = (camera) => {
    const { x, y, z } = camera.position;
    for (const tile of tiles.values()) {
      const d = Math.hypot(Math.max(0, Math.abs(x - tile.x) - TILE / 2), y, Math.max(0, Math.abs(z - tile.z) - TILE / 2));
      tile.levels[0].visible = d < 170;
      tile.levels[1].visible = d >= 170;
    }
  };
  return group;
}
