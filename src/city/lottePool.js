// Lotte Hotel Saigon's pool garden and the fountain's water.
// Seen in the photos (vir.com.vn "urban oasis" by day, TripAdvisor at dusk, two aerials on Bing Images): ONE big oval pool of clear turquoise water
// with curved steps lit along their edges, a pale ring and a dark granite ring round it, zigzag grey-and-white stone paving, low sandy curved
// planters full of shrubs and feathery palms, teak loungers with cream cushions, white umbrellas (some furled), a small round second pool and dark
// steel pergolas. Guesses: exact sizes and which side things stand on, the bar, the flowers.
// Coordinates are lotte.js local: +x toward the road, +z along it.
import * as THREE from 'three';
import { RIVER_WAVES, spectrum } from './riverWaves.js';
import { box, cyl, rod, v3, merge, mesh, canvasTexture, instances, farCopy, paint, inside, rng } from './kit.js';
import { windTime, plant, oilPalm, shrub, flowerClump, leafMaterial } from './plants.js';
import { MOOD, glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { lily } from './marinaRoad.js';
import { parasol, furled } from './parasol.js';
import { hedges } from './lotteParts.js';

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o });
const oval = (cx, cz, a, b, n = 72) => Array.from({ length: n }, (_, i) => [cx + a * Math.cos((i / n) * 6.28319), cz + b * Math.sin((i / n) * 6.28319)]);
const shapeOf = (pts) => pts.map(([x, z]) => new THREE.Vector2(x, -z));
// a flat-topped ring or slab between y0 and y1; holes are outlines too
function slab(outline, holes, y0, y1, color) {
  const s = new THREE.Shape(shapeOf(outline)); holes.forEach((h) => s.holes.push(new THREE.Path(shapeOf(h))));
  return paint(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, y0, 0), color);
}

// ---------- water: a tiled floor bent by the ripples, sun net on it, deeper toward the middle, sky at a low angle, lamps under water at night ----------
// steps: up to two [angle, half-width] arcs of curved steps; rings: ripples spreading from the middle (the fountain)
export function clearWater(cx, cz, a, b, y, { steps = [[0, 0], [0, 0]], rings = 0, deep = 0x14a3c7, shallow = 0x7fe3e6 } = {}) {
  const u = { spectrum, uTime: windTime, uNight: MOOD.uNight, uDay: { value: 1 }, uSky: { value: new THREE.Color(0.5, 0.68, 0.86) }, uR: { value: new THREE.Vector2(a, b) }, uS1: { value: new THREE.Vector2(...steps[0]) }, uS2: { value: new THREE.Vector2(...steps[1]) }, uRings: { value: rings }, uDeep: { value: new THREE.Color(deep) }, uShallow: { value: new THREE.Color(shallow) } };
  const geo = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2).scale(a, 1, b);
  const w = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 vL; varying vec3 vW; void main(){ vL = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: RIVER_WAVES + `
      uniform float uTime, uNight, uDay, uRings; uniform vec2 uR, uS1, uS2; uniform vec3 uDeep, uShallow, uSky; varying vec2 vL; varying vec3 vW;
      float net(vec2 p, float t){
        vec2 q = mod(p * 6.28318, 6.28318) - 250.0, i = q; float c = 1.0;
        for (int n = 0; n < 4; n++) { float k = t * (1.0 - 3.5 / float(n + 1)); i = q + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1.0 / length(vec2(q.x * 0.005 / sin(i.x + k), q.y * 0.005 / cos(i.y + k))); }
        return clamp(pow(abs(1.17 - pow(c / 4.0, 1.4)), 8.0), 0.0, 1.0);
      }
      float arc(vec2 p, vec2 s){ if (s.y <= 0.0) return 0.0; float d = abs(mod(atan(p.y, p.x) - s.x + 9.42478, 6.28318) - 3.14159); return 1.0 - smoothstep(s.y - 0.03, s.y, d); }
      void main(){
        vec2 rip = shelteredWaves(vW.xz, uTime) * 5.0;
        float R = length(vL) + 0.001;
        if (uRings > 0.0) rip += normalize(vL + 0.001) * sin(R * 8.0 - uTime * 6.0) * 0.55 * uRings * exp(-abs(R - uR.x * 0.45) * 0.5);
        vec3 view = normalize(cameraPosition - vW);
        vec2 p = vL + rip * 0.05 - view.xz / max(view.y, 0.35) * 0.25;                          // where the look lands on the floor
        float e = length(p / uR), d = max(0.0, (1.0 - e) * (length(p) + 0.002) / (e + 0.0002));            // metres in from the rim
        float st = max(arc(p / uR, uS1), arc(p / uR, uS2)), px = max(fwidth(d), 0.004);
        float depth = smoothstep(0.0, uR.y * 0.75, d), tread = min(floor(d / 0.55), 4.0);
        depth = mix(depth, d < 2.75 ? tread * 0.07 : depth, st);
        vec3 bed = mix(uShallow, uDeep, depth);
        float nose = st * step(0.3, d) * (1.0 - step(2.9, d)) * (1.0 - smoothstep(0.05, 0.05 + px, abs(fract(d / 0.55 + 0.5) - 0.5) * 0.55));   // step edges
        bed = mix(bed, vec3(0.9, 0.97, 0.95), nose * 0.6);
        vec2 g = abs(fract(p / 0.4 + 0.5) - 0.5) * 0.4, fw = fwidth(p) + 0.001;
        float line = max(1.0 - smoothstep(0.012, 0.012 + fw.x, g.x), 1.0 - smoothstep(0.012, 0.012 + fw.y, g.y)) * clamp(0.05 / max(fw.x, fw.y), 0.0, 1.0);
        bed *= 1.0 - 0.13 * line;
        bed = mix(bed, vec3(0.05, 0.28, 0.42), (1.0 - smoothstep(0.16, 0.16 + px, d)) * 0.7);           // a band of dark blue tiles at the rim
        float sun = 0.62 * net(p * 0.21, uTime * 0.55 + 23.0) + 0.62 * net(mat2(0.8, 0.6, -0.6, 0.8) * p * 0.137 + 0.31, uTime * 0.42 + 7.0), far = clamp(1.0 - max(fw.x, fw.y) * 3.0, 0.0, 1.0);
        vec3 col = bed * (0.45 + 1.05 * uDay) * (0.92 + 0.9 * sun * far * (1.0 - 0.45 * depth));
        vec3 n = normalize(vec3(-rip.x * 0.09, 1.0, -rip.y * 0.09));
        float fres = 0.02 + 0.7 * pow(1.0 - max(dot(view, n), 0.0), 5.0);
        vec3 sky = uSky * (0.85 + 0.25 * smoothstep(-0.4, 0.6, rip.x + rip.y));
        // at night the basin is lit from inside: a cool glow, warm strips under the steps and the rim
        vec3 glow = mix(uShallow, uDeep, depth * 0.8) * (0.42 + 0.35 * sun) + vec3(1.0, 0.82, 0.45) * (nose * 0.9 + 0.55 * exp(-d * 1.7));
        col = mix(col, glow, uNight * 0.92);
        col = mix(col, sky, min(fres, 0.5));
        vec3 h = normalize(view + normalize(vec3(0.45, 0.75, 0.3)));
        col += vec3(1.0, 0.96, 0.86) * pow(max(dot(normalize(vec3(-rip.x * 0.22, 1.0, -rip.y * 0.22)), h), 0.0), 420.0) * 1.6 * uDay * (1.0 - uNight);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  w.position.set(cx, y, cz);
  w.onBeforeRender = (_, scene) => { u.uDay.value = THREE.MathUtils.clamp(scene.environmentIntensity ?? 1, 0.25, 1); if (scene.fog) u.uSky.value.copy(scene.fog.color); };
  return w;
}

// falling and leaping water: streaks run along each tube or sheet
const spray = (alpha = 1, sheet = false) => new THREE.ShaderMaterial({
  uniforms: { uTime: windTime, uNight: MOOD.uNight }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime, uNight; varying vec2 vUv;
    void main(){ ${sheet ? 'float run = 0.5 + 0.5 * sin(vUv.y * 264.0 + sin(vUv.x * 7.0 - uTime * 7.0 + vUv.y * 50.0) * 0.9), thin = 0.5 + 0.5 * sin(vUv.y * 107.0 + vUv.x * 3.0) * sin(vUv.x * 13.0 - uTime * 9.0 + sin(vUv.y * 82.0) * 2.0);' : 'float run = 0.5 + 0.5 * sin(vUv.x * 38.0 - uTime * 12.0 + sin(vUv.y * 44.0) * 2.2), thin = 0.55 + 0.45 * sin(vUv.y * 150.0 + sin(vUv.x * 9.0));'}
      vec3 c = mix(vec3(0.62, 0.83, 0.9), vec3(1.0), run) * mix(vec3(1.0), vec3(1.0, 0.86, 0.62), uNight);
      gl_FragColor = vec4(c, (0.22 + 0.5 * run * thin) * (1.0 - 0.45 * vUv.x) * ${alpha.toFixed(2)});
      #include <colorspace_fragment>
    }`,
});
const leap = (from, to, h, r) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, from.clone().lerp(to, 0.5).setY(Math.max(from.y, to.y) + h * 2), to), 22, r, 6);

// the round fountain on the front lawn: a moulded basin, three turned bowls with water falling from each, a crown and a ring of arching jets
export function lotteFountain(cx, cz) {
  const g = new THREE.Group(), stone = [], jets = [], sheets = [], S = 0xe2d2be;
  const turned = (pts, color = S, seg = 64) => { const l = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(cx, 0, cz); l.deleteAttribute('uv'); return paint(l, color); };
  stone.push(turned([[6.75, 0.1], [6.75, 0.24], [6.55, 0.3], [6.5, 0.6], [6.62, 0.68], [6.75, 0.72], [6.75, 0.82], [6.62, 0.87], [6.02, 0.87], [5.94, 0.82], [5.94, 0.4]], S, 96));
  stone.push(turned([[0.95, 0.5], [0.95, 0.85], [0.6, 0.98], [0.42, 1.25], [0.5, 1.45], [1.2, 1.62], [2.0, 1.86], [2.15, 1.98], [2.1, 2.04], [1.95, 1.98], [0.5, 1.8], [0.34, 2.1], [0.4, 2.45], [0.8, 2.56], [1.22, 2.76], [1.3, 2.86], [1.22, 2.88], [0.3, 2.72], [0.22, 2.95], [0.26, 3.2], [0.55, 3.32], [0.72, 3.46], [0.66, 3.5], [0.12, 3.4], [0.001, 3.42]]));
  for (const [r0, y0, r1, y1] of [[2.14, 2.0, 2.4, 0.7], [1.29, 2.84, 1.46, 1.96], [0.71, 3.47, 0.84, 2.84]]) sheets.push(new THREE.LatheGeometry([[r0, y0], [r0 + (r1 - r0) * 0.6, y0 - (y0 - y1) * 0.25], [r1, y1]].map(([r, y]) => new THREE.Vector2(r, y)), 48).translate(cx, 0, cz));
  for (const s of sheets) { const uv = s.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.28319, c = Math.cos(a), s = Math.sin(a); jets.push(leap(v3(cx + c * 5.3, 0.72, cz + s * 5.3), v3(cx + c * 2.9, 0.72, cz + s * 2.9), 1.5, 0.035)); stone.push(cyl(0.05, 0.08, 0.14, 0xb08a4a, cx + c * 5.35, 0.75, cz + s * 5.35, 8)); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28319; jets.push(leap(v3(cx, 3.45, cz), v3(cx + Math.cos(a) * 0.5, 3.5, cz + Math.sin(a) * 0.5), 0.55 + (k % 2) * 0.2, 0.03)); }
  stone.forEach((p) => p.deleteAttribute('uv'));
  g.add(mesh(merge(stone), glowAtNight(std({ roughness: 0.55 }), 0xffb878, 0.16)), clearWater(cx, cz, 5.95, 5.95, 0.7, { rings: 1, deep: 0x2fb6c6, shallow: 0x98ebea }), new THREE.Mesh(merge(jets), spray(1)), new THREE.Mesh(merge(sheets), spray(0.8, true)));
  g.add(lightPools([{ x: cx, y: 0.74, z: cz, r: 5.5, halo: 0.5, hy: 1.4 }], { power: 0.5, color: 0xffdca0 }));
  return g;
}

function lounger() {
  const p = [], T = 0xb07642;
  for (const e of [-0.33, 0.33]) p.push(box(2.0, 0.07, 0.06, T, 0, 0.32, e), box(0.07, 0.32, 0.06, T, 0.85, 0.16, e), box(0.07, 0.32, 0.06, T, -0.75, 0.16, e), box(0.75, 0.05, 0.05, T, -0.72, 0.52, e, 0, 0, -0.62));
  for (let k = 0; k < 13; k++) p.push(box(0.075, 0.025, 0.72, T, 0.95 - k * 0.112, 0.37, 0));
  p.push(box(1.42, 0.09, 0.6, 0xf4e9d2, 0.26, 0.43, 0), box(0.82, 0.09, 0.6, 0xf4e9d2, -0.75, 0.66, 0, 0, 0, -0.62), box(0.2, 0.1, 0.46, 0xffffff, -0.9, 0.84, 0, 0, 0, -0.62), box(0.5, 0.05, 0.42, 0x4aa9b4, 0.66, 0.5, 0));
  p.forEach((q) => q.deleteAttribute('uv')); return merge(p);
}

export function lottePool() {
  const g = new THREE.Group(), r = rng(515), D = 0.3;                                    // D: the terrace level
  const A = [12.5, 111.5, 13.6, 9], B = [31.4, 105, 3.5, 3.5];                              // the oval pool, the small round one
  g.userData.poolRings = [A, B].map(([x, z, a, b]) => oval(x, z, a, b, 48));                 // the water stops a walker (player.js)
  const pave = [], granite = [], sand = [], soil = [], steel = [], lamp = [], wood = [], cloth = [];
  // ---- terrace: plain granite with zigzag stone on the sunny side ----
  const edge = [[-12.9, 93.2], [37.2, 93.2], [37.2, 129.9], [-12.9, 129.9]], holes = [A, B].map(([x, z, a, b]) => oval(x, z, a, b, 96));
  pave.push(slab(edge, holes, 0.02, D - 0.03, 0xb4b8b6));
  const zig = canvasTexture(512, 512, (c, w) => {
    c.fillStyle = '#aeb2b0'; c.fillRect(0, 0, w, w); const q = rng(8);
    for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#e6e3da' : '#737b7f'; const x0 = k * 64; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(x0 + (i % 2 ? 52 : 0) - 26, i * 64); for (let i = 8; i >= 0; i--) c.lineTo(x0 + 64 + (i % 2 ? 52 : 0) - 26, i * 64); c.fill(); if (k === 0) { c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(512 + (i % 2 ? 52 : 0) - 26, i * 64); c.lineTo(600, 512); c.lineTo(600, 0); c.fill(); } }
    c.strokeStyle = 'rgba(60,66,70,.35)'; c.lineWidth = 1.5; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(40,46,50,.1)'; c.fillRect(q() * w, q() * w, 2, 2); }
  });
  const plain = canvasTexture(512, 512, (c, w) => { const q = rng(4); c.fillStyle = '#8b9190'; c.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const v = 172 + q() * 16; c.fillStyle = `rgb(${v},${v + 3},${v + 2})`; c.fillRect(i * 128 + (j % 2) * 64 - 1, j * 64, 126, 62); if (i === 3 && j % 2) c.fillRect(-66, j * 64, 126, 62); } for (let i = 0; i < 4000; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.14)' : 'rgba(40,46,50,.13)'; c.fillRect(q() * w, q() * w, 2, 2); } });
  const floor = (geo, map, size) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / size, p.getZ(i) / size); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.82 })); m.receiveShadow = true; g.add(m); };
  const flat = (pts, hs, y) => { const s = new THREE.Shape(shapeOf(pts)); hs.forEach((h) => s.holes.push(new THREE.Path(shapeOf(h)))); return new THREE.ShapeGeometry(s, 1).rotateX(-Math.PI / 2).translate(0, y, 0); };
  floor(flat(edge, holes, D + 0.004), plain, 4);
  const sunny = [[-12.9, 100.6], ...Array.from({ length: 25 }, (_, i) => { const a = -2.3 - (i / 24) * 2.55; return [A[0] + (A[2] + 0.95) * Math.cos(a), A[1] + (A[3] + 0.95) * Math.sin(a)]; }), [16.6, 123.4], [-12.9, 123.4]];
  floor(flat(sunny, [], D + 0.012), zig, 4.6);
  for (const [x, z, a, b] of [A, B]) {
    granite.push(slab(oval(x, z, a + 0.36, b + 0.36, 96), [oval(x, z, a - 0.04, b - 0.04, 96)], 0.1, D + 0.05, 0x3d454b), slab(oval(x, z, a + 0.86, b + 0.86, 96), [oval(x, z, a + 0.36, b + 0.36, 96)], 0.2, D + 0.035, 0xeae6da));
  }
  g.add(clearWater(A[0], A[1], A[2], A[3], 0.24, { steps: [[Math.PI + 0.35, 0.42], [2.05, 0.38]] }), clearWater(B[0], B[1], B[2], B[3], 0.24, { steps: [[2.6, 0.7], [0, 0]], deep: 0x3fb8cc, shallow: 0x9be6e4 }));
  // stainless ladders and rails
  const hoop = (x, z, a) => { for (const o of [-0.28, 0.28]) { const c = Math.cos(a), s = Math.sin(a), at = (d, y) => v3(x + c * d - s * o, y, z + s * d + c * o); const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(-0.55, 0.1), at(-0.5, 0.8), at(-0.2, 1.15), at(0.35, 0.95), at(0.5, D)]), 16, 0.026, 8); t.deleteAttribute('uv'); steel.push(paint(t, 0xe2e7ea)); } };
  for (const a of [0.25, -1.35]) hoop(A[0] + A[2] * Math.cos(a), A[1] + A[3] * Math.sin(a), a); hoop(A[0] + A[2] * Math.cos(Math.PI + 0.35), A[1] + A[3] * Math.sin(Math.PI + 0.35), Math.PI + 0.3); hoop(B[0] + B[2] * Math.cos(2.6), B[1] + B[3] * Math.sin(2.6), 2.6);

  // ---- sandy curved planters, thickly planted ----
  const blob = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => v3(x, 0, z)), true, 'centripetal').getPoints(64).slice(0, -1).map((p) => [p.x, p.z]);
  const beds = [
    [[-1, 95.2], [8, 94.6], [18, 94.6], [25, 95.6], [24.5, 98.6], [19, 100.2], [12.5, 100.1], [5, 100.4], [-0.6, 98.4]],
    [[-11.6, 95], [-6.4, 94.8], [-4, 97], [-6, 99.4], [-11.4, 99.6]],
    [[-11.6, 124.6], [-4, 124.4], [6, 123.6], [15, 123.4], [21, 124.4], [21.4, 127.8], [15, 128.8], [2, 128.9], [-11.4, 128.8]],
    [[29.2, 111], [33.4, 110.4], [36, 112.6], [34.6, 115.6], [30.4, 115.8], [28.6, 113.6]],
    [[35.9, 97], [36.4, 95], [33, 94.6], [28.6, 95], [28, 97.4], [31, 98.8]],
  ].map(blob);
  const bush = [], ferns = [], blooms = [[], []], palms = [], ups = [];
  beds.forEach((poly, k) => {
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length, L = Math.max(...poly.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
    const inner = poly.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz), f = 1 - 0.26 / Math.max(d, 0.6); return [cx + (x - cx) * f, cz + (z - cz) * f]; });
    sand.push(slab(poly, [inner], D - 0.02, D + 0.52, 0xdfc08c)); soil.push(slab(inner, [], D - 0.02, D + 0.42, 0x4a3a28));
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.72) for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.72) {
      const X = x + r.range(-0.2, 0.2), Z = z + r.range(-0.2, 0.2); if (!inside(inner, X, Z)) continue;
      const d = Math.min(...inner.map((p) => Math.hypot(p[0] - X, p[1] - Z))), at = { x: X, y: D + 0.36, z: Z, ry: r() * 6.3, s: r.range(0.75, 1.05) };
      if (d < 0.75) (r() < 0.55 ? blooms[k % 2] : ferns).push({ ...at, s: at.s * 0.7 }); else (r() < 0.6 ? bush : ferns).push({ ...at, s: at.s * (1 + Math.min(0.35, (d - 0.75) * 0.25)) });
    }
    const n = Math.max(1, Math.round(L / 3.2)); for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.5, x = cx + t * L, z = cz + (i % 2 ? 0.6 : -0.6); if (!inside(inner, x, z)) continue; palms.push({ x, y: D + 0.36, z, ry: i * 2.3 + k, s: 0.5 + (i % 3) * 0.07 }); ups.push({ x, y: D + 0.55, z, r: 2.6, halo: 0.55, hy: 1.5 }); }
  });
  g.add(farCopy(instances(shrub(611, [0x2f6f2a, 0x3f8a32, 0x5a9f3c]), leafMaterial, bush, false)), farCopy(instances(lily(612), std({ side: THREE.DoubleSide }), ferns, false)), farCopy(instances(flowerClump(613, 0xfff3e2), leafMaterial, blooms[0], false)), farCopy(instances(flowerClump(614, 0xf26a4f), leafMaterial, blooms[1], false)));
  g.add(plant(oilPalm(31), palms), lightPools(ups, { power: 0.75, color: 0xffd08a }), hedges([[-0.4, 93.55, 36, 93.55, 1], [37, 95, 37, 98, 0.95], [37, 101.4, 37, 129, 0.95], [-10, 129.6, 36, 129.6, 1]], 22));

  // ---- loungers in pairs, an umbrella and a little table between them ----
  const beds2 = [], open = [], shut = [];
  const pair = (x, z, ry, up) => { const c = Math.cos(ry), s = Math.sin(ry), P = (a, b) => [x + a * c + b * s, z - a * s + b * c]; for (const o of [-0.85, 0.85]) { const [X, Z] = P(0, o); beds2.push({ x: X, y: D + 0.01, z: Z, ry }); } const [tx, tz] = P(-0.2, 0), [ux, uz] = P(-1.0, 0); wood.push(cyl(0.24, 0.24, 0.03, 0xb07642, tx, D + 0.42, tz, 20), cyl(0.03, 0.03, 0.4, 0x3a3f43, tx, D + 0.2, tz, 8), cyl(0.18, 0.18, 0.02, 0x3a3f43, tx, D + 0.02, tz, 16)); (up ? open : shut).push([ux, uz]); };
  pair(-7.4, 103.4, 0, true); pair(-8, 108.2, 0, false); pair(-8, 113, 0, true); pair(-7.6, 117.8, 0, false); pair(-3.4, 121.4, 0.9, true); pair(26.6, 100.6, -2.3, true); pair(20.8, 122.3, 2.0, false);
  g.add(farCopy(instances(lounger(), std({ roughness: 0.65 }), beds2)));
  for (const [x, z] of open) cloth.push(...parasol(x, D, z, 0xfbf7ec, { r: 1.75, rim: 2.3, rise: 0.62, pole: 0xb07642 }));
  for (const [x, z] of shut) cloth.push(...furled(x, D, z, 0xf3e6c8));

  // ---- the pool bar under a dark steel pergola ----
  {
    const X = 31.2, Z = 120.9, W = 10;
    sand.push(box(W, 0.35, 5, 0xe9ddc6, X, D + 3.2, Z + 0.6), box(W, 3.05, 0.3, 0xe9ddc6, X, D + 1.52, Z + 2.9), box(0.4, 3.05, 5, 0xe9ddc6, X - W / 2 + 0.2, D + 1.52, Z + 0.6), box(0.4, 3.05, 5, 0xe9ddc6, X + W / 2 - 0.2, D + 1.52, Z + 0.6), box(W + 0.5, 0.14, 5.5, 0xf6f0e2, X, D + 3.44, Z + 0.6));
    wood.push(box(W - 1.6, 1.0, 0.6, 0x7a5436, X, D + 0.5, Z - 1.5), box(W - 1.3, 0.07, 0.85, 0xf1ece0, X, D + 1.04, Z - 1.5), box(W - 1.4, 2.6, 0.1, 0x6b4a32, X, D + 1.5, Z + 2.68));
    for (let k = 0; k < 15; k++) wood.push(box(0.05, 0.86, 0.04, 0x9c6e48, X - 4.2 + k * 0.6, D + 0.5, Z - 1.82));
    for (let s = 0; s < 3; s++) { const y = D + 1.25 + s * 0.55; wood.push(box(7, 0.05, 0.34, 0xc79a66, X, y, Z + 2.45)); lamp.push(box(7, 0.03, 0.04, 0xffe0ae, X, y - 0.04, Z + 2.3)); for (let k = 0; k < 22; k++) wood.push(cyl(0.04, 0.05, 0.2 + r() * 0.1, [0x2f7a5a, 0xc9843a, 0xe6e2d4, 0x7a2f35, 0x3d7fa0][Math.floor(r() * 5)], X - 3.3 + k * 0.31, y + 0.14, Z + 2.42, 8)); }
    for (let k = 0; k < 6; k++) { const x = X - 3.6 + k * 1.44; steel.push(cyl(0.03, 0.03, 0.72, 0x33393d, x, D + 0.37, Z - 2.45, 8), cyl(0.2, 0.22, 0.02, 0x33393d, x, D + 0.02, Z - 2.45, 16)); wood.push(cyl(0.21, 0.19, 0.07, 0xb07642, x, D + 0.76, Z - 2.45, 18)); lamp.push(cyl(0.09, 0.15, 0.2, 0xffe6bd, x, D + 2.35, Z - 1.5, 14)); steel.push(cyl(0.01, 0.01, 0.6, 0x33393d, x, D + 2.75, Z - 1.5, 4)); }
    for (const x of [X - 5, X, X + 5]) for (const z of [Z - 5.4, Z - 2.9]) steel.push(box(0.12, 2.9, 0.12, 0x33393d, x, D + 1.45, z));
    for (const z of [Z - 5.4, Z - 2.9]) steel.push(box(W, 0.18, 0.12, 0x33393d, X, D + 2.95, z)); for (let k = 0; k <= 26; k++) steel.push(box(0.05, 0.13, 3.6, 0x33393d, X - 4.95 + k * 0.38, D + 3.09, Z - 4.1));
  }
  // life rings on the planters, low lamps in the paving edge
  for (const [x, z, a] of [[25.4, 97.2, Math.PI / 2], [-3.6, 97, Math.PI / 2]]) for (let k = 0; k < 8; k++) { const t = new THREE.TorusGeometry(0.3, 0.075, 10, 6, Math.PI / 4).rotateZ((k * Math.PI) / 4).rotateY(a).translate(x, D + 0.55, z); t.deleteAttribute('uv'); cloth.push(paint(t, k % 2 ? 0xffffff : 0xf0592a)); }
  for (const l of [pave, granite, sand, soil, steel, lamp, wood, cloth]) l.forEach((p, i) => { if (p.index) l[i] = p = p.toNonIndexed(); p.deleteAttribute('uv'); });
  g.add(mesh(merge(granite.concat(pave)), std({ roughness: 0.5 })), mesh(merge(sand), glowAtNight(std({ roughness: 0.85 }), 0xffb060, 0.12)), mesh(merge(soil), std({ roughness: 1 })), mesh(merge(steel), std({ roughness: 0.3, metalness: 0.6 })), mesh(merge(lamp), glowAtNight(std(), 0xffd9a0, 1.2), false), mesh(merge(wood), std({ roughness: 0.6 })), mesh(merge(cloth), glowAtNight(std({ roughness: 0.9 }), 0xffd9a0, 0.07)));
  g.add(lightPools([{ x: 31.2, y: D + 0.03, z: 117.6, r: 5, halo: 0.4, hy: 2.4 }, ...open.map(([x, z]) => ({ x, y: D + 0.03, z, r: 2.6, halo: 0.25, hy: 1.9 }))], { power: 0.6, color: 0xffdca8 }));
  return g;
}
