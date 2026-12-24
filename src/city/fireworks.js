// Fireworks after dark, drawn on the graphics card: every star carries a short tail, so a burst reads as streaks and not as dots. Shells go up
// in salvos of matching colours. Kinds: peony with a second colour in the middle, golden willow that hangs and droops, ring, palm with a few thick
// arms. Looked at: ltctravel.vn and Bing photos of the New Year show over the Saigon river. Prettier than real: longer tails, calmer colours.
import * as THREE from 'three';
import { MOOD } from './paint.js';

const EMBER = [1, 0.36, 0.08], GOLD = [1, 0.58, 0.16], ROSE = [1, 0.28, 0.42], ICE = [0.62, 0.86, 1], AQUA = [0.1, 0.78, 0.86], VIOLET = [0.58, 0.32, 1], CORAL = [1, 0.4, 0.2], JADE = [0.26, 0.95, 0.5], PEARL = [1, 0.9, 0.74];
const PAIRS = [[ROSE, GOLD], [AQUA, PEARL], [VIOLET, ROSE], [CORAL, GOLD], [JADE, PEARL], [ICE, VIOLET], [GOLD, PEARL]];

// sites: [{ from: [x, y, z], spread, low, high, r }] in the space of the parent; shells: how many are in the air at once
export function fireworks({ sites, shells = 12, stars = 130, tail = 22, pace = 2.3 }) {
  const N = shells * stars * tail, dir = new Float32Array(N * 3), info = new Float32Array(N * 4);
  let o = 0;
  for (let s = 0; s < shells; s++) for (let i = 0; i < stars; i++) {
    const y = 1 - 2 * (i + 0.5) / stars, a = i * 2.39996 + s, r = Math.sqrt(1 - y * y), j = 0.93 + Math.random() * 0.1, seed = Math.random();
    for (let k = 0; k < tail; k++, o++) { dir.set([Math.cos(a) * r * j, y * j, Math.sin(a) * r * j], o * 3); info.set([s, i / stars, k / tail, seed], o * 4); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(dir, 3)); geo.setAttribute('info', new THREE.BufferAttribute(info, 4));
  const v3s = () => Array.from({ length: shells }, () => new THREE.Vector3()), v4s = () => Array.from({ length: shells }, () => new THREE.Vector4(-1e3, 1, 1, 1));
  const u = { uNight: MOOD.uNight, uNow: { value: 0 }, uH: { value: 500 }, uFrom: { value: v3s() }, uAt: { value: v3s() }, uTime: { value: v4s() }, uA: { value: v3s() }, uB: { value: v3s() }, uKind: { value: v4s() } };
  const material = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 info; uniform float uNight, uNow, uH;
      uniform vec3 uFrom[${shells}], uAt[${shells}], uA[${shells}], uB[${shells}]; uniform vec4 uTime[${shells}], uKind[${shells}];
      varying vec3 vCol;
      void main() {
        int s = int(info.x + 0.5); vec4 T = uTime[s], K = uKind[s]; vec3 at = uAt[s], from = uFrom[s];
        float age = uNow - T.x, i = info.y, k = info.z, seed = info.w, size = 0.0; vec3 p = at; vCol = vec3(0.0);
        if (uNight > 0.35 && age > 0.0 && age < T.y + T.z) {
          if (age < T.y) {                                      // the climb: a thin gold thread
            if (i < 0.09) { float q = max(0.0, age / T.y - (i / 0.09 + k * 0.1) * 0.2); q = 1.0 - (1.0 - q) * (1.0 - q); p = mix(from, at, q); p.x += sin(q * 9.0 + seed * 6.0) * 0.5; size = 1.5; vCol = vec3(1.0, 0.7, 0.36) * (1.0 - i / 0.09) * 0.7; }
          } else {
            float e = age - T.y, life = T.z * (0.82 + 0.18 * seed), willow = K.x > 0.5 && K.x < 1.5 ? 1.0 : 0.0, ring = K.x > 1.5 && K.x < 2.5 ? 1.0 : 0.0, palm = K.x > 2.5 ? 1.0 : 0.0;
            float te = max(0.0, e - k * mix(0.42, 1.15, max(willow, palm * 0.7)) * min(1.0, e));   // where this bit of the tail was a moment ago
            vec3 d = position; float inner = step(0.7, fract(i * 7.31)) * (1.0 - willow) * (1.0 - ring) * (1.0 - palm);
            d *= mix(1.0, 0.45, inner);
            if (ring > 0.5) { float a = i * 6.2831; vec3 q = vec3(cos(a), 0.0, sin(a)); float c = cos(K.y), n = sin(K.y); d = vec3(q.x * c, q.x * n, q.z); }
            if (palm > 0.5) { float arm = floor(i * 11.0), a = arm * 0.571 + K.y; d = normalize(vec3(cos(a), 0.55 + 0.5 * fract(arm * 0.37), sin(a))) * (0.55 + 0.45 * fract(i * 11.0)) + position * 0.035; }
            float out1 = 1.0 - exp(-te * mix(2.3, 1.5, willow)), fall = mix(3.2, 4.6, willow) * te * te * mix(1.0, 0.72, willow);
            p = at + d * T.w * out1 - vec3(0.0, fall, 0.0);
            float f = pow(max(0.0, 1.0 - e / life), mix(1.1, 0.8, willow)), t = 1.0 - k;
            float spark = mix(1.0, 0.45 + 0.9 * step(0.5, fract(seed * 91.0 + uNow * (5.0 + 5.0 * seed))), smoothstep(0.45, 0.8, e / life));
            vec3 c = mix(uA[s], uB[s], inner); c = mix(c, uB[s], smoothstep(0.35, 0.85, e / life) * (1.0 - inner));
            c = mix(c, vec3(1.0, 0.9, 0.76), 0.7 * exp(-e * 12.0)); c = mix(c, c * vec3(1.0, 0.72, 0.55), k * 0.6);
            vCol = c * f * spark * (k < 0.01 ? 1.0 : 0.3 * t * t * smoothstep(0.0, 0.7, e)) * mix(0.55, 0.95, smoothstep(0.0, 0.5, e)); size = (k < 0.01 ? 2.7 : mix(1.7, 0.8, k)) * (T.w / 42.0 + 0.45);
            if (i < 0.5 / ${stars.toFixed(1)}) { p = at; size = T.w * 2.4; vCol = mix(uA[s], vec3(1.0), 0.4) * exp(-e * 5.0) * 0.12 * (k < 0.01 ? 1.0 : 0.0); }   // the flash
          }
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float px = size * uH * projectionMatrix[1][1] / max(1.0, -mv.z);
        vCol *= min(1.0, px * px / 3.0);                         // far away: fainter, not bigger
        gl_PointSize = clamp(px, 1.7, 220.0); gl_Position = size > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying vec3 vCol; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float g = 1.0 - d; gl_FragColor = vec4(vCol * (g * g * 1.1 + 0.9 * smoothstep(0.5, 0.0, d)), 1.0); }`,
  });
  const points = new THREE.Points(geo, material); points.frustumCulled = false; points.name = 'fireworks'; points.renderOrder = 5;
  let next = 0, free = 0, round = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  const launch = (site, t, kind, pair, dx, up) => {
    const s = free; free = (free + 1) % shells;
    const from = site.from, y = R(site.low, site.high) + up, r = (kind === 1 ? 1.15 : kind === 3 ? 1.1 : 1) * site.r * R(0.85, 1.15), life = kind === 1 ? 5 : kind === 2 ? 3 : 3.8;
    u.uFrom.value[s].set(from[0] + dx * 0.25, from[1], from[2] + dx * 0.25); u.uAt.value[s].set(from[0] + dx * site.across[0] + R(-5, 5), y, from[2] + dx * site.across[1] + R(-5, 5));
    u.uTime.value[s].set(t, 1.25 + y / 260, life, r); u.uKind.value[s].set(kind, R(-0.9, 0.9), 0, 0);
    u.uA.value[s].fromArray(kind === 1 ? GOLD : pair[0]); u.uB.value[s].fromArray(kind === 1 ? EMBER : pair[1]);
  };
  points.onBeforeRender = (renderer) => {
    const now = (performance.now() / 1000) % 100000; u.uNow.value = now; u.uH.value = renderer.domElement.height / 2;
    if (MOOD.uNight.value < 0.35 || now < next) return;
    const site = sites[round % sites.length], pair = PAIRS[Math.floor(Math.random() * PAIRS.length)], act = round % 4; round++;
    const w = site.r * 1.5;
    if (act === 0) for (const k of [-1, 0, 1]) launch(site, now + Math.abs(k) * 0.25, 0, pair, k * w, k ? -10 : 14);
    else if (act === 1) { launch(site, now, 1, pair, -w * 0.6, 0); launch(site, now + 0.3, 1, pair, w * 0.6, 8); }
    else if (act === 2) { launch(site, now, 2, pair, 0, 6); launch(site, now, 0, [pair[1], pair[0]], 0, 6); }
    else for (const k of [-1, 1]) launch(site, now, 3, pair, k * w * 0.7, 0);
    next = now + pace * R(0.8, 1.15);
  };
  return points;
}
