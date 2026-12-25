// Nguyễn Huệ after dark: a dry fountain set flush in the paving, its jets rising and falling in a wave of violet, pink and blue light, and fairy lights
// wound up every trunk and through the crowns. Photos seen on mumonthemove.com, chiamhuiy.com, vietnambuyingagent.com (Bing Images).
import * as THREE from 'three';
import { box, merge, mesh, rng, paint } from './kit.js';
import { windTime } from './plants.js';
import { MOOD } from './paint.js';
import { lightPools } from './glow.js';

// points of light with a soft halo: one draw call however many there are. spots: [x, y, z, colour index]
export function fairyLights(spots, colours = [0xffb347, 0xff6a3a], size = 0.17) {
  const pos = [], col = [], c = new THREE.Color(), r = rng(77), seed = [];
  for (const [x, y, z, k = 0] of spots) { pos.push(x, y, z); c.set(colours[k % colours.length]); col.push(c.r, c.g, c.b); seed.push(r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uNight: MOOD.uNight, uTime: windTime, uSize: { value: size } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aCol; attribute float aSeed; uniform float uTime, uSize, uNight; varying vec3 vC; varying float vA;
      void main(){ vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; float d = -v.z;
        float px = uSize * projectionMatrix[1][1] * 540.0 / d; gl_PointSize = clamp(px, 1.6, 34.0);
        float on = smoothstep(0.1 + aSeed * 0.25, 0.3 + aSeed * 0.25, uNight);
        vA = on * min(1.0, px / 1.6) * (0.82 + 0.18 * sin(uTime * (1.2 + aSeed * 2.0) + aSeed * 40.0)); vC = aCol; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
        float core = smoothstep(0.34, 0.12, d), halo = pow(1.0 - d, 2.4); gl_FragColor = vec4((mix(vC, vec3(1.0, 0.95, 0.85), core * 0.7) * core * 2.2 + vC * halo * 0.55) * vA, 1.0); }`,
  }));
  p.name = 'fairyLights'; p.raycast = () => {}; return p;
}
// lights for one street tree: a spiral up the trunk and strings through the lower crown
export function treeSpots(out, x, z, s, k, r, y0 = 0) {
  for (let i = 0; i < 64; i++) { const t = i / 64, a = t * Math.PI * 2 * 9, R = (0.5 - 0.17 * t) * s + 0.05; out.push([x + 0.2 * t * s + Math.cos(a) * R, y0 + 0.35 + t * 2.7 * s, z + Math.sin(a) * R, k]); }
  for (let i = 0; i < 84; i++) { const a = r() * 6.283, u = Math.sqrt(r()), R = (0.7 + 2.5 * u) * s, y = y0 + (3.15 + 1.5 * u + r() * 0.9) * s; out.push([x + Math.cos(a) * R, y, z + Math.sin(a) * R, i % 5 ? k : k + 1]); }
}

// the jets: one lathe profile that climbs, curls over and falls back, drawn once for all nozzles
function jets(spots) {
  const prof = [[0.035, 0], [0.045, 0.3], [0.055, 0.65], [0.075, 0.9], [0.13, 0.99], [0.2, 0.97], [0.26, 0.86], [0.31, 0.6], [0.35, 0.3], [0.38, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.InstancedBufferGeometry().copy(new THREE.LatheGeometry(prof, 14)), at = [], ph = [];
  for (const [x, y, z, p] of spots) { at.push(x, y, z); ph.push(p); }
  geo.instanceCount = spots.length; geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 3)); geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(ph), 1));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: { uNight: MOOD.uNight, uTime: windTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aAt; attribute float aPh; uniform float uTime; varying vec2 vUv; varying float vH, vP, vY;
      void main(){ float w = 0.5 + 0.5 * sin(uTime * 0.8 - aPh * 0.42); float h = 0.5 + 2.5 * w * w * (0.85 + 0.15 * sin(uTime * 2.3 + aPh * 3.0));
        vUv = uv; vH = h; vP = aPh; vY = position.y; vec3 p = position; p.xz *= 0.75 + 0.3 * h * 0.5; p.y *= h; p.x += 0.05 * h * position.y * sin(uTime * 1.7 + aPh); gl_Position = projectionMatrix * viewMatrix * vec4(p + aAt, 1.0); }`,
    fragmentShader: `uniform float uTime, uNight; varying vec2 vUv; varying float vH, vP, vY;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.0), f.x), f.y); }
      void main(){ float run = vUv.y * vH * 3.2 - uTime * 3.4; float n = ns(vec2(vUv.x * 16.0 + vP * 7.0, run * 1.3)) * 0.6 + ns(vec2(vUv.x * 34.0, run * 3.4)) * 0.5;
        float rise = 1.0 - smoothstep(0.36, 0.5, vUv.y); float a = mix(smoothstep(0.5, 0.95, n) * 0.62 * (1.0 - 0.55 * smoothstep(0.6, 1.0, vUv.y)), 0.55 + 0.4 * n, rise);
        vec3 day = mix(vec3(0.78, 0.9, 0.96), vec3(1.0), n);
        float t = uTime * 0.16 - vP * 0.09; vec3 hue = 0.5 + 0.5 * cos(6.2831 * (vec3(0.02, 0.62, 0.86) + vec3(0.32, 0.22, 0.12) * sin(t) )); hue = mix(hue, vec3(0.72, 0.28, 1.0), 0.45);
        vec3 lit = hue * (1.55 - 0.9 * vY) + vec3(0.32) * n; gl_FragColor = vec4(mix(day, lit, smoothstep(0.25, 0.8, uNight)), a * mix(0.75, 0.95, uNight)); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 2; m.raycast = () => {}; return m;
}
// a run of nozzles along the street. at(a, b) gives the world spot, RY the street's heading
export function dryFountain(at, RY, a0, a1) {
  const g = new THREE.Group(), stone = [], wet = [], trim = [], spots = [], pools = [], len = a1 - a0, [cx, cz] = at((a0 + a1) / 2, 0); g.name = 'dryFountain';
  wet.push(box(3.9, 0.05, len, 0x6c6a70, cx, 0.09, cz, RY));
  for (const b of [-2.05, 2.05]) { const [x, z] = at((a0 + a1) / 2, b); stone.push(box(0.34, 0.075, len + 0.7, 0xe2d9c9, x, 0.082, z, RY)); }
  for (const a of [a0 - 0.18, a1 + 0.18]) { const [x, z] = at(a, 0); stone.push(box(4.4, 0.075, 0.34, 0xe2d9c9, x, 0.082, z, RY)); }
  for (let a = a0 + 1.5, i = 0; a < a1 - 1; a += 3, i++) {
    for (const b of i % 2 ? [-1.1, 1.1] : [0]) {
      const [x, z] = at(a, b); spots.push([x, 0.13, z, i * 1.0]);
      trim.push(paint(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 24).translate(x, 0.122, z), 0xb9bec2), paint(new THREE.CylinderGeometry(0.13, 0.13, 0.024, 20).translate(x, 0.124, z), 0x2c3034));
      pools.push({ x, y: 0.135, z, r: 2.6, halo: 0 });
    }
    const [x, z] = at(a + 1.5, 0); if (a < a1 - 3) trim.push(box(3.8, 0.012, 0.05, 0x4c4a50, x, 0.118, z, RY));   // drain slots between the slabs
  }
  g.add(mesh(merge(stone), undefined, false), new THREE.Mesh(merge(wet), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.1 })), mesh(merge(trim), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.5 }), false), jets(spots), lightPools(pools, { power: 1.0, color: 0xb06bff }));
  return g;
}
