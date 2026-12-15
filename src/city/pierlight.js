// Night lighting for the Thủ Thiêm waterbus station: warm pools and halos along the promenade, cool light on
// the floating dock, glowing LED edges, strings of fairy lights over the walk, and long shimmering reflections
// of the dock lamps stretched across the water. Everything only shows after dark (MOOD.uNight).
import * as THREE from 'three';
import { v3, cyl, merge, mesh, canvasTexture, rng } from './kit.js';
import { MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { PIER, pierAt } from './layout.js';

const WATER = -2.5, GROUND = 0.34, DOCK = -1.65, INNER = -50, SHIFT = 12;
const random = rng(4242);

const night = (color, k = 1, extra = '') => new THREE.ShaderMaterial({
  uniforms: { uNight: MOOD.uNight, uColor: { value: new THREE.Color(color) }, uK: { value: k } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform float uNight, uK; uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor * uK * uNight, 1.0); }',
});

export function pierNightLights() {
  const world = new THREE.Group();
  // ---- pools and halos on the ground (world coordinates)
  const promenade = [], dock = [], boats = [];
  for (let z = -34; z <= 34; z += 8.5) { const [x, zz] = pierAt(-19.5, z); promenade.push({ x, z: zz, y: GROUND + 0.05, r: 7.5, hy: 3.7, halo: 1.1 }); }
  // a halo only at the four real lamp heads on the dock (pier.js: z -19.8, -9.8, 10.2, 20.2); they used to be spread evenly, so some hung above the white roofs.
  // Under each roof a plain pool with no halo
  for (const z of [-19.8, -9.8, 10.2, 20.2]) { const [x, zz] = pierAt(INNER - 0.3, SHIFT + z); dock.push({ x, z: zz, y: DOCK + 0.06, r: 6.5, hy: DOCK + 3.0, halo: 0.8 }); }
  for (const z of [-16, -10, 0, 10, 16]) { const [x, zz] = pierAt(INNER - 3.6, SHIFT + z); dock.push({ x, z: zz, y: DOCK + 0.06, r: 6.5, hy: DOCK + 1, halo: 0 }); }
  for (const along of [-13, 13]) { const [x, zz] = pierAt(INNER - 10.3, along + SHIFT); boats.push({ x, z: zz, y: WATER + 0.05, r: 11, hy: WATER + 2.2, halo: 4 }); }
  world.add(lightPools(promenade, { power: 0.5, color: 0xffb860 }), lightPools(dock, { power: 0.55, color: 0x8fe4ff }), lightPools(boats, { power: 0.35, color: 0xffd48a }));

  // everything below is in the station's own frame: -x to the river, z along the bank
  const lit = new THREE.Group();
  lit.position.set(PIER.x, 0, PIER.z);
  lit.rotation.y = PIER.ry;
  world.add(lit);

  // ---- glowing LED edges: dock sides, dock end, the walk's river edge
  const cool = [], warm = [];
  const strip = (list, x0, y, z0, x1, z1, t = 0.07) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    list.push(new THREE.BoxGeometry(len, t, t).rotateY(-Math.atan2(z1 - z0, x1 - x0)).translate((x0 + x1) / 2, y, (z0 + z1) / 2));
  };
  const half = 25.8;
  strip(cool, INNER - 0.4, DOCK + 0.1, SHIFT - half, INNER - 0.4, SHIFT + half);
  strip(cool, INNER - 6.8, DOCK + 0.1, SHIFT - half, INNER - 6.8, SHIFT + half);
  strip(cool, INNER - 0.4, DOCK + 0.1, SHIFT - half, INNER - 6.8, SHIFT - half);
  strip(cool, INNER - 0.4, DOCK + 0.1, SHIFT + half, INNER - 6.8, SHIFT + half);
  // (the two cyan strips along the gangway rails were removed: they read as stray blue lines floating over the water)
  // the warm line along the rail stops at the gangway head (centred on SHIFT) so no light bar lies across the way onto the ramp
  strip(warm, -22.2, GROUND + 0.5, -38, -22.2, SHIFT - 2.6, 0.09); strip(warm, -22.2, GROUND + 0.5, SHIFT + 2.6, -22.2, 38, 0.09);
  const roofGlow = [];
  for (const zc of [-13, 13]) strip(roofGlow, INNER - 6.2, DOCK + 2.35, SHIFT + zc - 6.6, INNER - 0.8, SHIFT + zc - 6.6, 0.12), strip(roofGlow, INNER - 6.2, DOCK + 2.35, SHIFT + zc + 6.6, INNER - 0.8, SHIFT + zc + 6.6, 0.12);
  const addStrips = (geos, color, k) => { if (geos.length) { const m = new THREE.Mesh(merge(geos.map((g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; })), night(color, k)); m.renderOrder = 6; lit.add(m); } };
  addStrips(cool, 0x58d8ff, 1.3); addStrips(warm, 0xffa850, 1.0); addStrips(roofGlow, 0xff9ad0, 1.2);

  // ---- fairy lights on slim posts along the walk
  const posts = [], pts = [], cols = [];
  const palette = [0xffc872, 0xffb450, 0xffd89a, 0xff9ab8].map((c) => new THREE.Color(c));
  const X = -21.2, H = 3.7;
  // (posts at 6 + 12k, not 12k: one used to stand at z 12, in the middle of the way onto the gangway; the string now passes over the opening, 3 m up)
  for (let z = -30; z <= 30; z += 12) posts.push(cyl(0.05, 0.07, H, 0x2a2e34, X, GROUND + H / 2, z, 8));
  for (let z = -30; z < 30; z += 12) {
    const n = 15;
    for (let i = 0; i <= n; i++) { const s = i / n; pts.push(X, GROUND + H - 0.75 * 4 * s * (1 - s), z + s * 12); const c = random.pick(palette); cols.push(c.r, c.g, c.b); }
  }
  lit.add(mesh(merge(posts)));
  const bulbGeo = new THREE.BufferGeometry();
  bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  bulbGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const dot = canvasTexture(32, 32, (c) => {
    const g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,230,170,0.8)'); g.addColorStop(1, 'rgba(255,200,100,0)');
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
  }, { repeat: false });
  const uT = { value: 0 };
  const pm = new THREE.PointsMaterial({ map: dot, size: 0.6, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  pm.onBeforeCompile = (shader) => {
    shader.uniforms.uT = uT;
    shader.vertexShader = 'uniform float uT; varying float vTw;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTw = 0.6 + 0.4 * sin(uT * 2.4 + position.z * 3.7);');
    shader.fragmentShader = 'varying float vTw;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vTw;');
  };
  pm.customProgramCacheKey = () => 'pier-fairy';
  const bulbs = new THREE.Points(bulbGeo, pm);
  bulbs.frustumCulled = false;
  bulbs.renderOrder = 6;
  bulbs.onBeforeRender = () => { uT.value = performance.now() / 1000; pm.opacity = MOOD.uNight.value; };
  lit.add(bulbs);

  // ---- the dock lamps stretched across the water: shimmering reflections running out to the river
  const streak = (color, x0, z, len, wid, seed) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uNight: MOOD.uNight, uColor: { value: new THREE.Color(color) }, uT: uT, uSeed: { value: seed } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uNight, uT, uSeed; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          float u = 1.0 - vUv.x, v = vUv.y - 0.5;
          float core = pow(smoothstep(0.5, 0.0, abs(v + sin(u * 9.0 + uT * 0.8 + uSeed) * 0.06)), 1.6) * (1.0 - 0.5 * u);
          float bands = 0.5 + 0.5 * sin(u * 70.0 - uT * 1.6 + sin(u * 23.0 + uSeed) * 2.2 + v * 2.0);
          float a = core * pow(max(1.0 - u, 0.0), 1.6) * (0.12 + 0.88 * smoothstep(0.5, 0.97, bands));
          gl_FragColor = vec4(uColor * a * 0.85 * uNight, 1.0);
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid).rotateX(-Math.PI / 2).translate(x0 - len / 2, WATER + 0.06, z), mat);
    m.renderOrder = 6;
    m.frustumCulled = false;
    lit.add(m);
  };
  [-22, -14.7, -7.4, 0, 7.4, 14.7, 22].forEach((z, i) => streak(i % 3 === 0 ? 0xffc070 : i % 3 === 1 ? 0x7fe0ff : 0xff8fc8, INNER - 9.5, SHIFT + z, 22 + (i % 2) * 7, 3.6, i * 2.7));
  // the ticket kiosk and Phúc Long get their own strong warm light (pier frame): wide pools on the paving in front of both, plus
  // halos, so the two fronts and the people queuing at them read brightly
  lit.add(lightPools([
    { x: 0.4, y: GROUND + 0.05, z: 0, r: 15, hy: 4, halo: 2.4 }, { x: -6, y: GROUND + 0.05, z: 0, r: 13, hy: 4, halo: 0 }, { x: 0.4, y: GROUND + 0.05, z: -9, r: 11, hy: 4, halo: 0 },
    { x: -1, y: GROUND + 0.05, z: 24, r: 17, hy: 4.2, halo: 3 }, { x: -7, y: GROUND + 0.05, z: 24, r: 13, hy: 4, halo: 0 }, { x: -1, y: GROUND + 0.05, z: 16, r: 11, hy: 4, halo: 0 },
  ], { power: 0.85, color: 0xffd9a0 }));
  return world;
}
