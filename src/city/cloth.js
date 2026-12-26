// Flags of real cloth: every flag in the city is made here, so they all fly on the same wind.
// Seen on photos of flags on poles (alamy.com, vecteezy.com, dreamstime.com, the Thủ Ngữ mast on TTXVN, through Bing Images, 2026-12-26): the pole
// side is held straight, folds start at the top corner and run slantwise to the free end, they get deeper on the way, the free end hangs lower than
// the pole side, and the sun shines through the fabric. Festival flags (cờ ngũ sắc): a square heart in four coloured frames with a flame-like red edge.
import * as THREE from 'three';
import { canvasTexture, merge as mergeAll } from './kit.js';
import { glowAtNight } from './paint.js';
import { windTime } from './plants.js';

export const WIND = Math.PI * 0.5 - 0.35;   // where the flags point, as a turn round y in world space (north, a little east)

// ---- the pictures, one per cell ----
const COLS = 4, ROWS = 3, CW = 512, CH = 341, PAD = 7;
export const starPath = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.382 : r, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
const fill = (c, col, x = 0, y = 0, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x * CW, y * CH, w * CW, h * CH); };
const chevron = (field, mark) => (c) => { fill(c, field); c.fillStyle = mark; c.beginPath(); c.moveTo(CW * 0.36, CH * 0.3); c.lineTo(CW * 0.64, CH * 0.3); c.lineTo(CW * 0.5, CH * 0.72); c.fill(); };
// a festival flag: the red edge is cut into tongues on the three free sides
const festival = (heart, frames) => (c) => {
  c.fillStyle = '#d42a1e'; c.beginPath(); c.moveTo(0, CH * 0.09);
  const side = (n, at) => { for (let i = 0; i < n; i++) { const [ax, ay] = at((i + 0.12) / n, 0), [bx, by] = at((i + 0.95) / n, 1), [dx, dy] = at((i + 1) / n, 0); c.lineTo(ax * CW, ay * CH); c.quadraticCurveTo((ax + bx) / 2 * CW, (ay + by) / 2 * CH, bx * CW, by * CH); c.lineTo(dx * CW, dy * CH); } };
  side(7, (t, o) => [t * 0.9, 0.1 - o * 0.095]); side(7, (t, o) => [0.9 + o * 0.095, 0.1 + t * 0.8]); side(7, (t, o) => [0.9 - t * 0.9 + o * 0.1, 0.9 + o * 0.095]);
  c.lineTo(0, CH * 0.9); c.closePath(); c.fill();
  [...frames, heart].forEach((col, i) => { const k = 0.075 * i; fill(c, col, 0.03 + k, 0.14 + k, 0.83 - k * 2, 0.72 - k * 2); });
};
const DESIGNS = {
  vn: (c) => { fill(c, '#da251d'); c.fillStyle = '#ffe500'; starPath(c, CW / 2, CH * 0.51, CW * 0.2); },
  plain: (c) => fill(c, '#ffffff'),
  bankGreen: chevron('#1f8a4c', '#ffffff'), bankWhite: chevron('#eef2f3', '#1f8a4c'),
  blueBand: (c) => { fill(c, '#1f6fb4'); fill(c, '#ffffff', 0, 0.44, 1, 0.12); },
  fest0: festival('#d42a1e', ['#f4c430', '#2763b8', '#2f8f4a']), fest1: festival('#f4c430', ['#2763b8', '#d42a1e', '#2f8f4a']), fest2: festival('#2f8f4a', ['#f4c430', '#d42a1e', '#2763b8']),
  fest3: festival('#2763b8', ['#f4c430', '#2f8f4a', '#d42a1e']), fest4: festival('#f3f0e6', ['#2763b8', '#f4c430', '#d42a1e']),
  starDrop: (c) => { fill(c, '#d8251d'); c.fillStyle = '#ffe14a'; starPath(c, CW / 2, CH * 0.32, CH * 0.2); },
};
const CELL = Object.fromEntries(Object.keys(DESIGNS).map((k, i) => [k, i]));
const atlas = () => canvasTexture(CW * COLS, CH * ROWS + 1, (c) => Object.entries(DESIGNS).forEach(([key, draw], i) => {
  c.save(); c.translate((i % COLS) * CW, Math.floor(i / COLS) * CH); c.beginPath(); c.rect(0, 0, CW, CH); c.clip(); draw(c);
  // sewn edges: a double hem at the free end, a stitched line all round, the white sleeve that holds the rope
  if (!key.startsWith('fest') && key !== 'starDrop') {
    c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(CW - 26, 0, 26, CH); c.fillRect(0, 0, CW, 12); c.fillRect(0, CH - 12, CW, 12);
    c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1.5; c.setLineDash([5, 3]); c.strokeRect(12, 12, CW - 38, CH - 24); c.setLineDash([]);
    c.fillStyle = '#f1eee4'; c.fillRect(0, 0, 15, CH);
  }
  // the weave, very faint
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(0,0,0,.035)'; for (let x = 0; x < CW; x += 4) c.fillRect(x, 0, 1.5, CH); for (let y = 0; y < CH; y += 4) c.fillRect(0, y, CW, 1.5);
  c.restore();
}), { repeat: false });

// ---- how the cloth moves: an offset (along the flag, up, sideways) for the point u (pole to free end), v (top to bottom) ----
const MOVE = /* glsl */ `
attribute vec4 fly; attribute vec2 span; uniform float uTime;
vec3 drift(float u, float v){
  float w = span.x, h = span.y, p = fly.z;
  if (fly.w > 0.5) {                                   // a pennant on a string: it swings from its top edge and curls at the tip
    float a = 0.16 + 0.24 * sin(uTime * 1.5 + p * 0.31) + 0.16 * sin(uTime * 3.9 + p * 1.7);
    return vec3(0.0, h * v * v * abs(a) * 0.28, h * v * (a + 0.22 * v * sin(uTime * 5.3 + p * 2.1 + u * 2.5)));
  }
  float t = uTime / sqrt(max(w, 0.9) * 0.55);          // big flags move slower
  float gust = 0.5 + 0.3 * sin(uTime * 0.37 + p * 0.12) + 0.2 * sin(uTime * 0.83 + p * 0.31);
  float hold = u * (0.45 + 0.55 * u), a = w * (0.082 + 0.03 * gust) * hold;
  float side = a * (sin(u * 7.4 - v * 2.6 - t * 3.4 + p) + 0.5 * sin(u * 13.5 - v * 4.6 - t * 5.4 + p * 2.3) + 0.2 * sin(u * 21.0 + v * 6.5 - t * 7.6 + p * 3.1));
  side += w * 0.016 * sin((v - u * 1.5) * 10.0 + p) * u * (1.0 - u) * 4.0;   // creases pulled from the top corner
  float drop = w * u * u * (0.42 - 0.24 * gust) - w * 0.022 * u * sin(t * 2.3 + p + v * 2.0) - h * v * u * 0.09;
  return vec3(-w * u * u * (0.2 - 0.07 * gust), -drop, side);
}
`;
const PLACE = 'vec3 away = normalize(normal), along = normalize(cross(vec3(0.0, 1.0, 0.0), away)); vec3 d0 = drift(fly.x, fly.y);';
const moving = (s) => { s.uniforms.uTime = windTime; };
function clothShader(s) {
  moving(s);
  s.vertexShader = MOVE + 'varying float vFold;\n' + s.vertexShader
    .replace('#include <beginnormal_vertex>', `${PLACE}
      vec3 dU = (drift(fly.x + 0.01, fly.y) - d0) / (0.01 * span.x), dV = (drift(fly.x, fly.y + 0.01) - d0) / (0.01 * span.y);
      vec3 tU = vec3(1.0, 0.0, 0.0) + dU, tV = vec3(0.0, 1.0, 0.0) - dV, bent = normalize(cross(tU, tV));
      vec3 objectNormal = along * bent.x + vec3(0.0, bent.y, 0.0) + away * bent.z;
      vFold = clamp(d0.z / (span.x * 0.13), -1.0, 1.0);`)
    .replace('#include <begin_vertex>', 'vec3 transformed = position + along * d0.x + vec3(0.0, d0.y, 0.0) + away * d0.z;');
  s.fragmentShader = 'varying float vFold;\n' + s.fragmentShader
    .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.9 + 0.17 * vFold * (gl_FrontFacing ? 1.0 : -1.0);')   // the hollow of a fold is a little darker
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;')   // after dark the lamps show the flag's own colours
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * saturate(dot(-normal, directionalLights[0].direction)) * 0.24;   // sun through the fabric
      #endif`);
}
function depthShader(s) { moving(s); s.vertexShader = MOVE + s.vertexShader.replace('#include <begin_vertex>', `${PLACE} vec3 transformed = position + along * d0.x + vec3(0.0, d0.y, 0.0) + away * d0.z;`); }

export function clothMaterial(map) {
  const m = glowAtNight(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.74, side: THREE.DoubleSide, alphaTest: 0.5 }), 0xfff1dc, 0.32);
  m.onBeforeCompile = clothShader; m.customProgramCacheKey = () => 'cloth';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide });
  d.onBeforeCompile = depthShader; d.customProgramCacheKey = () => 'cloth-depth'; m.userData.depth = d;
  return m;
}
let shared; const cloth = () => (shared ??= clothMaterial(atlas()));

// One flag. (x, y, z) is the top corner at the pole, w x h its size, ry where it points (WIND minus the turn of the group it stands in).
// design: a name from DESIGNS, or uv: [u0, v0, u1, v1] in a picture of your own. color tints it. tip < 1 narrows the free end.
let count = 0;
export function flag({ x, y, z, w = 1.8, h = w / 1.5, ry = WIND, design = 'plain', uv, color = 0xffffff, tip = 1, gap = 0.07, phase = count++ * 1.7, fine = 1, hang = false }) {
  const nx = hang ? 2 : Math.round(24 * fine), ny = hang ? 3 : Math.round(9 * fine), g = new THREE.PlaneGeometry(1, 1, nx, ny), P = g.attributes.position, T = g.attributes.uv, n = P.count;
  const i = CELL[design], [u0, v0, u1, v1] = uv ?? [((i % COLS) * CW + PAD) / (CW * COLS), 1 - ((Math.floor(i / COLS) + 1) * CH - PAD) / (CH * ROWS + 1), ((i % COLS + 1) * CW - PAD) / (CW * COLS), 1 - (Math.floor(i / COLS) * CH + PAD) / (CH * ROWS + 1)];
  const fly = new Float32Array(n * 4), span = new Float32Array(n * 2), col = new Float32Array(n * 3), c = new THREE.Color(color);
  for (let k = 0; k < n; k++) {
    let u = T.getX(k), v = 1 - T.getY(k);
    T.setXY(k, u0 + u * (u1 - u0), v0 + (1 - v) * (v1 - v0));
    if (hang) u = 0.5 + (u - 0.5) * (1 - v * (1 - tip)); else v = 0.5 + (v - 0.5) * (1 - u * (1 - tip));
    P.setXYZ(k, hang ? (u - 0.5) * w : gap + u * w, -v * h, 0); fly.set([u, v, phase, hang ? 1 : 0], k * 4); span.set([w, h], k * 2); col.set([c.r, c.g, c.b], k * 3);
  }
  g.setAttribute('fly', new THREE.BufferAttribute(fly, 4)); g.setAttribute('span', new THREE.BufferAttribute(span, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.rotateY(ry).translate(x, y, z);
}
// a small three-cornered pennant hanging from a string, its top edge centred on (x, y, z)
export const drop = (color, x, y, z, ry, w = 0.34, h = 0.44, design = 'plain') => flag({ x, y, z, ry, w, h, color, design, tip: 0.04, hang: true });

// all flags of one place in one mesh
export function flagMesh(list, material = cloth()) {
  const g = new THREE.Group(); if (!list.length) return g;
  const geo = mergeAll(list), m = new THREE.Mesh(geo, material);
  geo.computeBoundingSphere(); geo.boundingSphere.radius += 1.5;   // room for the wind
  m.castShadow = m.receiveShadow = true; m.customDepthMaterial = material.userData.depth; m.name = 'flags';
  return m;
}
