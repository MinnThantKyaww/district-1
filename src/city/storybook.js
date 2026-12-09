// A storybook corner for the planted island: a pale, twisting wisteria-style tree with a lilac crown, mossy
// boulders, long grass and wildflowers, drifting mist, and petals and fireflies that glow after dark.
// The look comes from a stylised game-art reference: saturated yellow-green trees, one hero tree, soft light.
import * as THREE from 'three';
import { v3, rng, merge, mesh, instances, canvasTexture, solid } from './kit.js';
import { grassTuft, grassMaterial, shadeTree, flowerClump, shrub, leafMaterial } from './plants.js';
import { MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { grain3d } from './textures.js';

const Y = 0.62; // top of the planted island

function rock(random, r, tone) {
  const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  const jitter = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!jitter.has(key)) jitter.set(key, [random.range(0.8, 1.18), random.range(0.85, 1.1), random.range(0.8, 1.18)]);
    const j = jitter.get(key);
    p.setXYZ(i, p.getX(i) * j[0] * 1.15, p.getY(i) * j[1] * 0.72, p.getZ(i) * j[2]);
  }
  g.computeVertexNormals();
  const stone = new THREE.Color(tone), moss = new THREE.Color(0x6f9a34), dark = new THREE.Color(0x4d4b48);
  for (let i = 0; i < n; i++) {
    const ny = g.attributes.normal.getY(i), up = THREE.MathUtils.smoothstep(ny, 0.25, 0.7);
    const c = stone.clone().lerp(dark, THREE.MathUtils.clamp(0.35 - p.getY(i) / r, 0, 0.5)).lerp(moss, up * 0.85);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// real bark: the project's bark picture projected on the trunk, with a warm pale tint
function barkMaterial() {
  return grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), 'bark_brown_02', 0.75, 1.0);
}

export function storybook(ISLAND, inside, cx, cz) {
  const g = new THREE.Group(), random = rng(7711);

  // ---- the hero tree: a pale, twisting trunk, a lilac crown
  const hero = shadeTree(88, [0xb394ff, 0xcfb8ff, 0x9a78ee, 0xece2ff, 0xc2a6ff]);
  const trunk = hero.trunk.clone();
  const pos = trunk.attributes.position, col = new Float32Array(pos.count * 3), bark = new THREE.Color(0xc9b8a4), low = new THREE.Color(0x9a8672);
  for (let i = 0; i < pos.count; i++) { const c = low.clone().lerp(bark, THREE.MathUtils.smoothstep(pos.getY(i), -0.2, 3.6)); col.set([c.r, c.g, c.b], i * 3); }
  trunk.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const hs = 1.85, hx = cx - 0.6, hz = cz + 0.4;
  const spot = [{ x: hx, y: Y, z: hz, s: hs, ry: 0.6 }];
  g.add(instances(trunk, barkMaterial(), spot), instances(hero.foliage, hero.material ?? leafMaterial, spot));
  // ---- yellow-green trees round the rim, as in the reference
  const rimTrees = shadeTree(131, [0x9ec22e, 0x7fb02a, 0xc6cf3c, 0x5f9a2a]);
  const rim = [[82.5, 291.5], [99.5, 292.5], [97.5, 301.5], [85, 301.5]].filter(([x, z]) => inside(ISLAND, x, z)).map(([x, z], i) => ({ x, y: Y, z, s: 0.62 + 0.08 * i, ry: x }));
  g.add(instances(rimTrees.trunk, barkMaterial(), rim), instances(rimTrees.foliage, rimTrees.material ?? leafMaterial, rim));

  // ---- mossy boulders by the hero tree and the rim
  const rocks = [];
  [[hx + 2.4, hz + 1.1, 1.1], [hx + 3.4, hz + 0.2, 0.7], [hx - 2.5, hz - 1.4, 0.95], [hx + 0.4, hz - 3.2, 0.8], [hx - 1.0, hz + 3.0, 0.6], [hx + 4.4, hz - 2.4, 0.9]].forEach(([x, z, r], i) => {
    if (!inside(ISLAND, x, z)) return;
    const geo = rock(random, r, [0x8d8a82, 0x7f7c75, 0x9a968c][i % 3]);
    geo.rotateY(random() * 6).translate(x, Y + r * 0.2, z);
    rocks.push(geo);
  });
  if (rocks.length) g.add(mesh(merge(rocks)));

  // ---- long grass and wildflowers
  const tufts = [], blooms = [[], [], [], []];
  for (let n = 0, tries = 0; n < 900 && tries < 8000; tries++) {
    const x = 78 + random() * 26, z = 284 + random() * 24;
    if (!inside(ISLAND, x, z) || Math.hypot(x - hx, z - hz) < 0.9) continue;
    n++;
    tufts.push({ x, y: Y, z, s: random.range(0.9, 1.9), ry: random() * 6.3 });
    if (n % 4 === 0) blooms[n % 16 === 0 ? 3 : (n >> 2) % 3].push({ x: x + random.range(-0.3, 0.3), y: Y + 0.02, z: z + random.range(-0.3, 0.3), s: random.range(0.9, 1.5), ry: random() * 6 });
  }
  g.add(instances(grassTuft(23), grassMaterial, tufts, false));
  [0xd9b6ff, 0xff9ac4, 0xffffff, 0xffd55a].forEach((c, i) => blooms[i].length && g.add(instances(flowerClump(60 + i, c), leafMaterial, blooms[i], false)));
  const ferns = tufts.filter((_, i) => i % 12 === 0).map((t) => ({ ...t, s: random.range(0.7, 1.1) }));
  g.add(instances(shrub(77, [0x3f9a2a, 0x6cc424, 0x2f7a24]), leafMaterial, ferns, false));

  // ---- soft mist drifting through the grass, brighter in the evening
  const mistTex = canvasTexture(128, 128, (c) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  }, { repeat: false });
  const mistMat = new THREE.MeshBasicMaterial({ map: mistTex, color: 0xe6dcff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const mist = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(15, 11).rotateX(-Math.PI / 2), mistMat); m.position.set(cx + k - 1, Y + 0.7 + k * 0.45, cz + k * 0.6 - 0.6); m.renderOrder = 4; g.add(m); return m; });
  mist[0].onBeforeRender = () => { const t = performance.now() / 1000; mistMat.opacity = 0.14 + 0.03 * MOOD.uNight.value + 0.03 * Math.sin(t * 0.4); mist.forEach((m, k) => m.position.x = cx + Math.sin(t * 0.07 + k * 2) * 1.3); };

  // ---- petals and fireflies drifting up through the crown
  const N = 260, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3);
  const palette = [0xe8d6ff, 0xffc2e0, 0xfff0a8, 0xffffff].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) {
    const a = random() * 6.28, r = Math.sqrt(random()) * 9;
    pp.set([hx + Math.cos(a) * r * 1.1, Y + random.range(0.4, 7), hz + Math.sin(a) * r * 0.9], i * 3);
    const c = palette[i % 4]; pc.set([c.r, c.g, c.b], i * 3);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const dot = canvasTexture(32, 32, (c) => {
    const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
  }, { repeat: false });
  const uT = { value: 0 };
  const pm = new THREE.PointsMaterial({ map: dot, size: 0.34, vertexColors: true, sizeAttenuation: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  pm.onBeforeCompile = (shader) => {
    shader.uniforms.uT = uT;
    shader.vertexShader = 'uniform float uT; varying float vTw;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y = ${Y + 0.4} + mod(position.y - ${Y + 0.4} - uT * 0.22, 7.0);
      transformed.x += sin(uT * 0.5 + position.y * 1.7 + position.z) * 0.7;
      transformed.z += cos(uT * 0.4 + position.x * 1.3) * 0.6;
      vTw = 0.4 + 0.6 * sin(uT * 1.8 + position.x * 4.0 + position.z * 3.0);`);
    shader.fragmentShader = 'varying float vTw;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= clamp(vTw, 0.1, 1.0);');
  };
  pm.customProgramCacheKey = () => 'storybook-petals';
  const sparks = new THREE.Points(pg, pm);
  sparks.frustumCulled = false;
  sparks.renderOrder = 5;
  sparks.onBeforeRender = () => { uT.value = performance.now() / 1000; pm.opacity = 0.55 + 0.15 * MOOD.uNight.value; pm.size = 0.3 + 0.04 * MOOD.uNight.value; };
  g.add(sparks);

  // ---- a soft lilac glow under the crown after dark
  g.add(lightPools([{ x: hx, z: hz, y: Y + 0.05, r: 15, hy: Y + 3.2, halo: 3.2 }], { power: 0.1, color: 0xd8c8ff }));
  return g;
}
