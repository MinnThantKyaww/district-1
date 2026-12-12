// Công viên Trung Tâm, along the river south of the station: sunflower fields
// facing the city, the round fountain and the kite lawn by the bridge park
// (the LED screens are in skyled.js). Places from the satellite view and Google Maps, the river and
// road lines from OpenStreetMap, the look from photos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, rod, ball, paint, merge, mesh, solid, instances, rng, canvasTexture } from './kit.js';
import { MAT } from './materials.js';
import { glowAtNight, MOOD } from './paint.js';
import { lightPools } from './glow.js';
import { soft } from './shape3d.js';
import { shadeTree, plant, shrub, flowerClump, grassTuft, leafMaterial, grassMaterial } from './plants.js';
import { lookFor } from './people.js';
import { buildSunflower, sunflowerMaterial } from './sunflowers.js';
import { riverAt, roadAt } from './layout.js';

const FOUNTAIN = { x: 28.5, z: 545.5, r: 9.5 }; // the basin OpenStreetMap has
const random = rng(113);

// a strip between two lines that follow the bank, from z0 to z1
function strip(left, right, z0, z1, y, color, map = null) {
  const pos = [], idx = [], uv = [];
  const n = Math.max(1, Math.ceil((z1 - z0) / 8));
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    pos.push(left(z), y, z, right(z), y, z);
    uv.push(left(z) / 9, z / 9, right(z) / 9, z / 9);
    if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (map) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, map, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

const petals = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
// the colours give off a little light of their own, so the yellow stays sunny
petals.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance = diffuseColor.rgb * (0.12 + 0.5 * smoothstep(0.25, 0.6, diffuseColor.r));');
};

// the field: clumps of mixed heights (tall mature ones in the cluster cores, young ones and gaps at the
// edges), five botanical variants x two petal tints, wildflowers and grass tucked between the stems
const VARS = ['young', 'medium', 'large', 'tilted', 'old'];
function drift(x, z) { // smooth value-noise-ish field in 0..1 that makes the clumps
  return 0.5 + 0.25 * Math.sin(x * 0.21 + Math.sin(z * 0.13) * 1.7) + 0.15 * Math.sin(z * 0.37 - x * 0.11) + 0.1 * Math.sin((x + z) * 0.71);
}
function field(g, kits, z0, z1, from, to) {
  const wild = [[], [], []], tufts = [];
  for (let band = z0; band < z1; band += 22) { // in pieces, so unseen ones are skipped
    const groups = kits.map(() => []);
    for (let z = band; z < Math.min(band + 22, z1); z += 0.76) {
      for (let x = from(z); x < to(z); x += 0.98) {
        if ((z - z0) % 24 < 2.2) continue; // a path across every so often
        const px = x + random.range(-0.3, 0.3), pz = z + random.range(-0.3, 0.3), d = drift(px, pz);
        if (d < 0.32 && random() < 0.7) { // a gap: grass and wildflowers instead
          tufts.push({ x: px, z: pz, s: random.range(0.8, 1.6), ry: random() * 6 });
          if (random() < 0.3) wild[Math.floor(random() * 3)].push({ x: px, y: 0.04, z: pz, s: random.range(0.7, 1.1), ry: random() * 6 });
          continue;
        }
        // height by the clump: big in the middle, young at the fringe, a few old and tilted ones anywhere
        const r = random();
        let kind = d > 0.62 ? (r < 0.55 ? 2 : r < 0.8 ? 1 : r < 0.9 ? 3 : 4) : d > 0.46 ? (r < 0.5 ? 1 : r < 0.7 ? 2 : r < 0.85 ? 3 : 4) : (r < 0.65 ? 0 : r < 0.85 ? 1 : 4);
        groups[kind * 2 + (random() < 0.4 ? 1 : 0)].push({ x: px, y: 0.1, z: pz, s: random.range(0.66, 0.9), ry: random() * 6.3 });
        if (random() < 0.45) tufts.push({ x: px + random.range(-0.5, 0.5), z: pz + random.range(-0.5, 0.5), s: random.range(0.7, 1.2), ry: random() * 6 });
      }
    }
    groups.forEach((spots, i) => {
      if (!spots.length) return;
      const flowers = instances(kits[i], sunflowerMaterial, spots, false);
      flowers.computeBoundingSphere();
      g.add(flowers);
    });
  }
  [0xffffff, 0xb48cff, 0xff8fc0].forEach((c, i) => g.add(instances(flowerClump(40 + i, c), leafMaterial, wild[i], false)));
  g.add(instances(grassTuft(7), grassMaterial, tufts, false));
}

// ---- the fountain plaza: a tiered stone basin with a carved wall, a turned two-bowl centrepiece,
// arching jets from bronze nozzles, concentric paving with a bronze inlay, planted stone beds,
// benches and lanterns on a ring, and walks out to the promenade and the lawn ----
const lathe = (pts, color, x = 0, y = 0, z = 0, seg = 48, a0 = 0, aLen = Math.PI * 2) =>
  paint(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg, a0, aLen).translate(x, y, z), color);
const ringSolid = (r0, r1, y0, y1, color, x, z, seg, a0, aLen) =>
  lathe([[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]], color, x, 0, z, seg, a0, aLen);

// real stone surface detail from Poly Haven (CC0, see public/textures/polyhaven/SOURCES.txt): the plaza keeps its own
// tile layout and tones, and the photographed stone adds granular colour, roughness and a normal map on top,
// projected from above in world space
const stoneLoader = new THREE.TextureLoader();
function stoneDetail(base, name, metres) {
  const load = (suffix, srgb) => {
    const t = stoneLoader.load(`/textures/polyhaven/${name}_${suffix}_1k.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const maps = { tDiff: { value: load('diff', true) }, tNor: { value: load('nor_gl', false) }, tRough: { value: load('rough', false) }, uScale: { value: 1 / metres } };
  const m = base.clone();
  const prior = base.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    if (prior) prior(shader, renderer);
    Object.assign(shader.uniforms, maps);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPZ = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPZ; uniform sampler2D tDiff, tNor, tRough; uniform float uScale;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 pz = vPZ.xz * uScale;
        vec3 stoneTex = texture2D(tDiff, pz).rgb;
        float top = step(0.0, 1.0);
        diffuseColor.rgb *= mix(vec3(1.0), stoneTex * 1.9, 0.7);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, texture2D(tRough, vPZ.xz * uScale).g, 0.5);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 sn = texture2D(tNor, vPZ.xz * uScale).xyz * 2.0 - 1.0;
          vec3 bump = (viewMatrix * vec4(sn.x, 0.0, -sn.y, 0.0)).xyz;
          vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          normal = normalize(normal + bump * 0.7 * smoothstep(0.5, 0.9, wn.y));
        }`);
  };
  m.customProgramCacheKey = () => 'stoneDetail:' + name + (prior ? prior.toString().length : 0);
  return m;
}
const STONES = [0xd8c9a6, 0xc9b690, 0xb7a98c, 0xcfc0a0, 0xa89c86, 0xe0d3b2];

function fountain(g) {
  const { x, z } = FOUNTAIN, stone = [], bronze = [], tone = new THREE.Color();
  const TOP = 0.2; // paving top
  stone.push(cyl(15.6, 15.6, 0.15, 0x7d7666, x, 0.075, z, 72)); // grout bed under the tiles
  // paving: rings of cut tiles, each tile its own height and tone, with joints between them
  const rings = [[6.5, 7.7, 28], [7.7, 8.9, 34], [8.9, 10.1, 40], [10.1, 11.3, 46], [11.6, 13.5, 54], [13.5, 15.5, 62]];
  rings.forEach(([r0, r1, n], ri) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832 + 0.012, len = 6.2832 / n - 0.026;
      const c = STONES[(i * 7 + ri * 3 + (i % 3)) % STONES.length];
      tone.set(c).multiplyScalar(0.92 + random() * 0.14);
      stone.push(ringSolid(r0 + 0.02, r1 - 0.02, 0, TOP + random.range(-0.008, 0.008), tone.getHex(), x, z, 2, a0, len));
    }
  });
  stone.push(ringSolid(11.3, 11.6, 0, TOP + 0.015, 0x6f6a62, x, z, 64)); // dark granite band
  stone.push(ringSolid(15.5, 15.9, 0, TOP + 0.06, 0x8a857b, x, z, 80)); // kerb to the lawn
  bronze.push(ringSolid(8.84, 8.96, TOP - 0.01, TOP + 0.012, 0xb08a4a, x, z, 64)); // inlaid bronze ring
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; bronze.push(cyl(0.07, 0.07, 0.02, 0xb08a4a, x + Math.cos(a) * 10.7, TOP + 0.01, z + Math.sin(a) * 10.7, 8)); }
  // the step and the basin wall: a plinth, a wall carved with recessed panels and pilasters, a cap
  stone.push(ringSolid(5.7, 6.5, TOP - 0.02, TOP + 0.14, 0xcdbf9f, x, z, 64));
  stone.push(ringSolid(4.9, 5.7, TOP, TOP + 0.6, 0xd6c8a8, x, z, 64));
  stone.push(ringSolid(4.78, 5.86, TOP + 0.6, TOP + 0.72, 0xece4d0, x, z, 64));
  stone.push(ringSolid(4.74, 4.82, TOP + 0.72, TOP + 0.77, 0xf4eddc, x, z, 64));
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) / 32) * 6.2832, ry = Math.PI / 2 - a, X = x + Math.cos(a) * 5.74, Z = z + Math.sin(a) * 5.74;
    stone.push(box(0.62, 0.36, 0.07, 0xb5a784, X, TOP + 0.34, Z, ry), box(0.46, 0.24, 0.08, 0xc9bc9b, X + Math.cos(a) * 0.01, TOP + 0.34, Z + Math.sin(a) * 0.01, ry));
    const b = (i / 32) * 6.2832;
    stone.push(box(0.14, 0.58, 0.1, 0xe8dec6, x + Math.cos(b) * 5.76, TOP + 0.31, z + Math.sin(b) * 5.76, Math.PI / 2 - b));
  }
  // the centrepiece, turned on a lathe: pedestal, lower bowl with a thick scalloped rim, stem, upper bowl
  const W = TOP + 0.3;
  const lower = [[0, W], [1.7, W], [1.7, W + 0.65], [1.34, W + 0.8], [0.98, W + 0.92], [0.72, W + 1.25], [0.58, W + 1.65], [0.54, W + 2.0], [0.8, W + 2.15], [1.5, W + 2.45], [2.05, W + 2.8], [2.24, W + 2.95], [2.18, W + 3.02], [2.0, W + 2.92], [1.4, W + 2.64], [0.5, W + 2.56], [0, W + 2.56]];
  stone.push(lathe(lower, 0xe6dcc3, x, 0, z, 36));
  stone.push(lathe([[0, W + 2.5], [0.3, W + 2.5], [0.3, W + 3.2], [0.52, W + 3.4], [0.5, W + 3.62], [0.9, W + 3.78], [1.28, W + 4.0], [1.4, W + 4.14], [1.34, W + 4.18], [1.2, W + 4.1], [0.8, W + 3.9], [0, W + 3.86]], 0xe9dfc7, x, 0, z, 32));
  for (const [y, rr, c] of [[W + 0.55, 1.72, 0xc9b98f], [W + 1.1, 0.82, 0xc9b98f], [W + 1.95, 0.6, 0xb7a784], [W + 3.5, 0.55, 0xc9b98f]]) stone.push(paint(new THREE.TorusGeometry(rr, 0.07, 6, 32).rotateX(Math.PI / 2).translate(x, y, z), c));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; stone.push(ball(0.12, 0xf0e8d4, x + Math.cos(a) * 2.2, W + 3.02, z + Math.sin(a) * 2.2, 1)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832; stone.push(rod(v3(x + Math.cos(a) * 0.55, W + 1.6, z + Math.sin(a) * 0.55), v3(x + Math.cos(a) * 1.05, W + 1.2, z + Math.sin(a) * 1.05), 0.07, 0.12, 0xd8cdb0, 6)); }
  bronze.push(ball(0.24, 0xb08a4a, x, W + 4.3, z, 2));
  // bronze nozzles on the cap and in the water
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; bronze.push(cyl(0.07, 0.1, 0.16, 0xb08a4a, x + Math.cos(a) * 4.7, TOP + 0.85, z + Math.sin(a) * 4.7, 8)); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.2832; bronze.push(cyl(0.05, 0.08, 0.1, 0xb08a4a, x + Math.cos(a) * 3.1, W + 0.04, z + Math.sin(a) * 3.1, 8)); }
  const stoneBase = MAT.stone({ side: THREE.DoubleSide });
  const stoneMat = stoneDetail(stoneBase, 'rock_tile_floor', 1.6), cobbleMat = stoneDetail(stoneBase, 'cobblestone_pavement', 1.4);
  g.add(mesh(merge(stone), stoneMat, true), mesh(merge(bronze), MAT.paintedMetal({ side: THREE.DoubleSide }), false));

  // carved detail on the centrepiece: gadroons under the lower bowl, a leaf collar round the stem
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 6.2832, gq = new THREE.SphereGeometry(1, 10, 6).scale(0.11, 0.09, 0.5).rotateZ(0.62).rotateY(-a);
    stone.push(paint(gq.translate(x + Math.cos(a) * 1.42, W + 2.5, z + Math.sin(a) * 1.42), 0xddd2b8));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832, lq = new THREE.SphereGeometry(1, 8, 6, 0, Math.PI).scale(0.16, 0.42, 0.06).rotateZ(-0.35).rotateY(-a + Math.PI / 2);
    stone.push(paint(lq.translate(x + Math.cos(a) * 0.62, W + 2.08, z + Math.sin(a) * 0.62), 0xd2c6a8));
  }

  // ---- the water: a teal pool over a mosaic floor with moving caustics, smooth glassy jets and
  // overflowing sheets from both bowls, foam where they land, a fine mist of spray ----
  const waterY = TOP + 0.62;
  const streakTex = (along) => canvasTexture(along === 'x' ? 256 : 64, along === 'x' ? 64 : 256, (c, w, h) => {
    c.fillStyle = 'rgb(105,105,105)'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      const len = 18 + random() * 80, th = 1 + random() * 3, a = 0.45 + random() * 0.55, px = random() * w, py = random() * h;
      const gr = along === 'x' ? c.createLinearGradient(px, 0, px + len, 0) : c.createLinearGradient(0, py, 0, py + len);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr;
      if (along === 'x') { c.fillRect(px, py, len, th); c.fillRect(px - w, py, len, th); } else { c.fillRect(px, py, th, len); c.fillRect(px, py - h, th, len); }
    }
  }, { srgb: false });
  const jetTex = streakTex('x'), sheetTex = streakTex('y');
  jetTex.repeat.set(3, 1); sheetTex.repeat.set(10, 1);
  const waterLine = (tex) => new THREE.MeshStandardMaterial({ color: 0xeafcff, emissive: 0x8fd6e6, emissiveIntensity: 0.45, roughness: 0.08, metalness: 0.1, transparent: true, alphaMap: tex, depthWrite: false, side: THREE.DoubleSide });

  // the pool: rippled normals, teal tint
  const ripple = canvasTexture(256, 256, (c, w, h) => {
    const hgt = new Float32Array(w * h), img = c.createImageData(w, h);
    const waves = [...Array(9)].map(() => ({ kx: Math.round(random.range(-6, 6)), kz: Math.round(random.range(-6, 6)), ph: random() * 6.28, amp: random.range(0.4, 1) }));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let v = 0; for (const q of waves) v += q.amp * Math.sin(((q.kx * i) / w + (q.kz * j) / h) * 6.2832 + q.ph);
      hgt[j * w + i] = v;
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = hgt[j * w + ((i + 1) % w)] - hgt[j * w + ((i + w - 1) % w)], dz = hgt[((j + 1) % h) * w + i] - hgt[((j + h - 1) % h) * w + i];
      const n = new THREE.Vector3(-dx * 0.35, -dz * 0.35, 1).normalize(), o = (j * w + i) * 4;
      img.data[o] = (n.x * 0.5 + 0.5) * 255; img.data[o + 1] = (n.y * 0.5 + 0.5) * 255; img.data[o + 2] = (n.z * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }, { srgb: false });
  ripple.repeat.set(3, 3);
  const poolMat = new THREE.MeshPhysicalMaterial({ color: 0x6fd2da, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, normalMap: ripple, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false });
  const water = new THREE.Mesh(new THREE.RingGeometry(0.0, 4.8, 64, 1).rotateX(-Math.PI / 2), poolMat);
  water.position.set(x, waterY, z);
  // the basin floor is painted like the real one (Công viên bờ sông Sài Gòn): a pale blue rim ring with teal scrolls, a teal field
  // with twelve yellow lotus petals each holding a red flame, green leaves between them, and a pale centre with an orange ring
  const mosaic = canvasTexture(1024, 1024, (c, w, h) => {
    const R = w / 2, TAU = Math.PI * 2;
    c.translate(R, R);
    const disc = (r, fill) => { c.beginPath(); c.arc(0, 0, r * R, 0, TAU); c.fillStyle = fill; c.fill(); };
    disc(1, '#d6eef8');                 // pale rim ring
    disc(0.87, '#f4fbff');              // white line
    disc(0.855, '#1fa9bd');             // teal field
    const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 0.86);
    g.addColorStop(0, '#6fd0d6'); g.addColorStop(1, '#17a0b4');
    c.beginPath(); c.arc(0, 0, R * 0.85, 0, TAU); c.fillStyle = g; c.fill();
    // scrolls round the rim: a wave with a curl at every crest
    c.strokeStyle = '#17a2cc'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath();
    for (let k = 0; k <= 720; k++) { const t = (k / 720) * TAU, r = (0.935 + 0.03 * Math.sin(t * 24)) * R; c[k ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); }
    c.stroke();
    for (let i = 0; i < 24; i++) {
      const t = ((i + 0.25) / 24) * TAU, r = 0.965 * R;
      c.beginPath(); c.arc(Math.cos(t) * r, Math.sin(t) * r, R * 0.026, 0, TAU); c.lineWidth = 7; c.stroke();
    }
    // leaves between the petals, then the petals with their flames
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate((i / 12) * TAU + Math.PI / 12);
      c.beginPath(); c.moveTo(0, -R * 0.3); c.quadraticCurveTo(R * 0.12, -R * 0.6, 0, -R * 0.84); c.quadraticCurveTo(-R * 0.12, -R * 0.6, 0, -R * 0.3);
      c.fillStyle = '#4fae3e'; c.fill(); c.strokeStyle = '#1d7f4a'; c.lineWidth = 5; c.stroke();
      c.restore();
    }
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate((i / 12) * TAU);
      c.beginPath(); c.moveTo(0, -R * 0.24); c.quadraticCurveTo(R * 0.21, -R * 0.52, 0, -R * 0.8); c.quadraticCurveTo(-R * 0.21, -R * 0.52, 0, -R * 0.24);
      c.fillStyle = '#f6d63c'; c.fill(); c.strokeStyle = '#1b7f8c'; c.lineWidth = 6; c.stroke();
      c.beginPath(); c.moveTo(0, -R * 0.31); c.quadraticCurveTo(R * 0.085, -R * 0.5, 0, -R * 0.68); c.quadraticCurveTo(-R * 0.085, -R * 0.5, 0, -R * 0.31);
      c.fillStyle = '#e2443a'; c.fill();
      c.beginPath(); c.moveTo(0, -R * 0.36); c.quadraticCurveTo(R * 0.03, -R * 0.5, 0, -R * 0.6); c.quadraticCurveTo(-R * 0.03, -R * 0.5, 0, -R * 0.36);
      c.fillStyle = '#f48a7e'; c.fill();
      c.restore();
    }
    disc(0.3, '#9fe0ea'); disc(0.255, '#f3813c'); disc(0.2, '#fbe0b8');
  }, { repeat: false });
  const floorMat = glowAtNight(new THREE.MeshStandardMaterial({ map: mosaic, emissiveMap: mosaic, roughness: 0.35 }), 0x9fe8ff, 1.1); // underwater lights at night
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.84, 56).rotateX(-Math.PI / 2), floorMat);
  floor.position.set(x, TOP + 0.33, z);
  // caustics: a web of soft light lines drifting over the floor
  const caustic = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.shadowColor = '#fff'; c.shadowBlur = 4; c.lineCap = 'round';
    const pts = [...Array(26)].map(() => [random() * w, random() * h]);
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { /* nothing: cells drawn below */ }
    for (const [px, py] of pts) for (const [qx, qy] of pts) {
      const d = Math.hypot(px - qx, py - qy); if (d < 1 || d > 70) continue;
      c.lineWidth = 0.8 + random() * 1.8; c.beginPath(); c.moveTo(px, py);
      c.quadraticCurveTo((px + qx) / 2 + random.range(-14, 14), (py + qy) / 2 + random.range(-14, 14), qx, qy); c.stroke();
    }
  }, { srgb: false });
  caustic.repeat.set(2.4, 2.4);
  const causticMat = new THREE.MeshBasicMaterial({ color: 0x9ff4ff, map: caustic, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false });
  const caustics = new THREE.Mesh(new THREE.CircleGeometry(4.8, 56).rotateX(-Math.PI / 2), causticMat);
  caustics.position.set(x, TOP + 0.345, z);
  // the bowls hold water too
  const bowlWater = [new THREE.CircleGeometry(2.08, 40).rotateX(-Math.PI / 2).translate(x, W + 2.9, z), new THREE.CircleGeometry(1.3, 32).rotateX(-Math.PI / 2).translate(x, W + 4.12, z)];
  const bowls = new THREE.Mesh(mergeGeometries(bowlWater), poolMat);
  g.add(floor, caustics, water, bowls);

  // jets as smooth glassy arcs: 12 arches from the cap nozzles landing just outside the overflow sheet,
  // 12 bubblers in the water, a tall centre column with a crown
  const jetGeos = [], landings = [];
  const arc = (x0, y0, z0, x1, y1, z1, h, rad) => {
    const pts = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(v3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + h * 4 * u * (1 - u), z0 + (z1 - z0) * u)); }
    jetGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, rad, 6, false));
  };
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832, ca = Math.cos(a), sa = Math.sin(a);
    arc(x + ca * 4.7, TOP + 0.95, z + sa * 4.7, x + ca * 2.95, waterY, z + sa * 2.95, 1.7, 0.035);
    landings.push([x + ca * 2.95, z + sa * 2.95, 0.5]);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * 6.2832, bx = x + Math.cos(a) * 3.9, bz = z + Math.sin(a) * 3.9;
    jetGeos.push(new THREE.CylinderGeometry(0.03, 0.07, 0.75, 8, 1, true).translate(bx, waterY + 0.37, bz));
    landings.push([bx, bz, 0.35]);
  }
  jetGeos.push(new THREE.CylinderGeometry(0.04, 0.08, 1.5, 10, 1, true).translate(x, W + 4.3 + 0.75, z));
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; arc(x, W + 5.95, z, x + Math.cos(a) * 1.2, W + 4.14, z + Math.sin(a) * 1.2, 0.45, 0.02); }
  const jets = new THREE.Mesh(mergeGeometries(jetGeos.map((q) => q.index ? q.toNonIndexed() : q)), waterLine(jetTex));
  // overflow sheets: a thin curtain falling from each bowl rim
  const sheetProfile = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64).translate(x, 0, z);
  const sheets = new THREE.Mesh(mergeGeometries([
    sheetProfile([[1.42, W + 4.16], [1.5, W + 4.02], [1.55, W + 3.7], [1.58, W + 3.3], [1.6, W + 2.92]]),
    sheetProfile([[2.26, W + 3.0], [2.36, W + 2.82], [2.45, W + 2.3], [2.5, W + 1.5], [2.52, waterY]]),
  ].map((q) => q.toNonIndexed())), waterLine(sheetTex));
  sheets.material.emissiveIntensity = 0.3; sheets.material.opacity = 0.72; jets.material.opacity = 0.85;
  g.add(jets, sheets);
  // uplights: a lamp lens under every jet and round the pedestal, bright after dusk
  const lens = [];
  for (const [lx, lz] of landings) lens.push(new THREE.CircleGeometry(0.13, 14).rotateX(-Math.PI / 2).translate(lx, TOP + 0.36, lz));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; lens.push(new THREE.CircleGeometry(0.16, 14).rotateX(-Math.PI / 2).translate(x + Math.cos(a) * 1.95, TOP + 0.36, z + Math.sin(a) * 1.95)); }
  g.add(new THREE.Mesh(mergeGeometries(lens), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xdfe8ea, roughness: 0.2 }), 0xcff6ff, 3.0)));

  // foam: rings where sheets and jets meet the water
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  const foamGeos = [new THREE.RingGeometry(2.4, 2.85, 64).rotateX(-Math.PI / 2).translate(x, waterY + 0.012, z), new THREE.RingGeometry(1.52, 1.75, 48).rotateX(-Math.PI / 2).translate(x, W + 2.915, z)];
  for (const [lx, lz, r] of landings) foamGeos.push(new THREE.CircleGeometry(r * 0.45, 14).rotateX(-Math.PI / 2).translate(lx, waterY + 0.014, lz));
  const foam = new THREE.Mesh(mergeGeometries(foamGeos.map((q) => q.index ? q.toNonIndexed() : q)), foamMat);
  const ripples = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.97, 1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xeaffff, transparent: true, opacity: 0.4, depthWrite: false }));
    r.position.set(x, waterY + 0.013, z);
    return r;
  });
  g.add(foam, ...ripples);

  // spray: small droplets hopping up where water lands and round the crown
  const emit = [...landings.map(([lx, lz, r]) => ({ x: lx, z: lz, y: waterY, r: r * 0.5, h: r })), { x, z, y: W + 5.95, r: 0.4, h: 0.3 }];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; emit.push({ x: x + Math.cos(a) * 2.6, z: z + Math.sin(a) * 2.6, y: waterY, r: 0.3, h: 0.35 }); }
  const PER = 9;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 5, 4), new THREE.MeshStandardMaterial({ color: 0xf6ffff, emissive: 0xa8e4f0, emissiveIntensity: 0.8, roughness: 0.1, transparent: true, opacity: 0.75 }), emit.length * PER);
  drops.frustumCulled = false;
  g.add(drops);
  const m = new THREE.Matrix4(), sc = v3(), p = v3(), q = new THREE.Quaternion();
  const flow = (t) => {
    jetTex.offset.x = -t * 1.6;
    sheetTex.offset.y = t * 0.9;
    ripple.offset.set(t * 0.03, t * 0.02);
    caustic.offset.set(Math.sin(t * 0.21) * 0.12 + t * 0.012, Math.cos(t * 0.17) * 0.12);
    causticMat.opacity = 0.2 + 0.05 * Math.sin(t * 1.3);
    let n = 0;
    emit.forEach((e, ei) => {
      for (let k = 0; k < PER; k++) {
        const u = (k / PER + t * 0.9 + ei * 0.13) % 1, a = k * 2.4 + ei, rr = e.r * (0.4 + 0.6 * u);
        p.set(e.x + Math.cos(a) * rr, e.y + e.h * 4 * u * (1 - u), e.z + Math.sin(a) * rr);
        drops.setMatrixAt(n++, m.compose(p, q, sc.setScalar(1.2 - u * 0.6)));
      }
    });
    drops.instanceMatrix.needsUpdate = true;
    ripples.forEach((r, i) => {
      const u = (t * 0.3 + i / 3) % 1;
      r.scale.setScalar(2.6 + u * 2.1);
      r.material.opacity = 0.35 * (1 - u) * (u < 0.1 ? u * 10 : 1);
    });
    foamMat.opacity = 0.42 + 0.1 * Math.sin(t * 3);
  };

  // planted stone beds on a ring between the benches, flowers over a heart of shrubs and tall grass
  const beds = [], flowerSpots = [[], [], [], [], []], shrubs = [], reeds = [], soil = [];
  const BC = [0xffd23a, 0xb48cff, 0xff8fc0, 0xffffff, 0xff7a30];
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 6.2832, bx = x + Math.cos(a) * 12.9, bz = z + Math.sin(a) * 12.9, rr = 1.9 + (i % 3) * 0.08;
    beds.push(ringSolid(rr - 0.4, rr, 0, 0.58, 0xd2c4a2, bx, bz, 24), ringSolid(rr - 0.46, rr + 0.04, 0.58, 0.66, 0xe6dcc2, bx, bz, 24));
    soil.push(cyl(rr - 0.38, rr - 0.38, 0.5, 0x4a3a28, bx, 0.28, bz, 20));
    for (let k = 0; k < 4; k++) { const b = random() * 6.28, d = random.range(0, rr * 0.35); shrubs.push({ x: bx + Math.cos(b) * d, y: 0.5, z: bz + Math.sin(b) * d, s: random.range(0.5, 0.8), ry: random() * 6 }); }
    for (let k = 0; k < 7; k++) { const b = random() * 6.28, d = random.range(0.2, rr * 0.5); reeds.push({ x: bx + Math.cos(b) * d, y: 0.52, z: bz + Math.sin(b) * d, s: random.range(1.0, 1.7), ry: random() * 6 }); }
    const main = i % 5, second = (i + 2) % 5;
    for (let k = 0; k < 30; k++) {
      const b = random() * 6.28, d = rr * 0.28 + Math.sqrt(random()) * rr * 0.52;
      flowerSpots[random() < 0.6 ? main : random() < 0.5 ? second : (i + 4) % 5].push({ x: bx + Math.cos(b) * d, y: 0.55 - d * 0.05, z: bz + Math.sin(b) * d, s: random.range(0.8, 1.25), ry: random() * 6 });
    }
  }
  g.add(mesh(merge([...beds, ...soil]), stoneMat, true));
  flowerSpots.forEach((list, i) => g.add(instances(flowerClump(60 + i, BC[i]), leafMaterial, list, false)));
  g.add(instances(shrub(21), leafMaterial, shrubs), instances(grassTuft(9), grassMaterial, reeds, false));

  // benches (a stone slab seat on carved ends, facing the water) and lanterns, on the ring
  const bench = [], slats = [], lampDark = [], lampGlass = [], lampSpots = [];
  const bulb = glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.3, emissive: 0xffb347, emissiveIntensity: 0.5 }), 0xffc060, 2.4);
  const lamp = (lx, lz) => {
    lampDark.push(box(0.5, 0.5, 0.5, 0x33383c, lx, 0.45, lz), box(0.38, 0.12, 0.38, 0x3f454a, lx, 0.76, lz), cyl(0.06, 0.09, 3.1, 0x24282b, lx, 2.3, lz, 8), cyl(0.12, 0.08, 0.2, 0x33383c, lx, 3.9, lz, 8));
    for (const [dx, dz] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]]) lampDark.push(box(0.035, 0.52, 0.035, 0x24282b, lx + dx, 4.22, lz + dz));
    lampDark.push(cyl(0.04, 0.3, 0.2, 0x24282b, lx, 4.58, lz, 4, 0, 0, Math.PI / 4), ball(0.06, 0x24282b, lx, 4.76, lz, 1), box(0.4, 0.04, 0.4, 0x24282b, lx, 3.96, lz));
    lampGlass.push(box(0.3, 0.46, 0.3, 0xfff0c8, lx, 4.22, lz));
    lampSpots.push({ x: lx, z: lz, r: 6, hy: 4.2, halo: 0.8 });
  };
  for (let i = 0; i < 8; i++) {
    if (i === 0 || i === 4) continue;
    const a = (i / 8) * 6.2832, bx = x + Math.cos(a) * 12.7, bz = z + Math.sin(a) * 12.7, ry = Math.PI / 2 - a + Math.PI;
    const tx = -Math.sin(a), tz = Math.cos(a); // along the bench
    bench.push(box(1.9, 0.12, 0.55, 0xcdbf9f, bx, 0.5, bz, ry), box(0.2, 0.46, 0.5, 0xb9ab8a, bx + tx * 0.8, 0.27, bz + tz * 0.8, ry), box(0.2, 0.46, 0.5, 0xb9ab8a, bx - tx * 0.8, 0.27, bz - tz * 0.8, ry), box(1.9, 0.06, 0.58, 0xe2d6b8, bx, 0.58, bz, ry));
    for (let k = -2; k <= 2; k++) slats.push(box(1.85, 0.05, 0.09, 0x9a643a, bx + Math.cos(a) * k * 0.11, 0.635, bz + Math.sin(a) * k * 0.11, ry));
    lamp(x + Math.cos(a) * 14.3, z + Math.sin(a) * 14.3);
  }
  for (const sx of [-1, 1]) for (const sz of [-2.4, 2.4]) lamp(x + sx * 16.4, z + sz);
  g.add(mesh(merge(bench), stoneMat, true), mesh(merge(slats), MAT.agedWood(), true), mesh(merge(lampDark), MAT.paintedMetal({ side: THREE.DoubleSide }), true), mesh(merge(lampGlass), bulb, false));
  g.add(lightPools(lampSpots, { power: 0.65, color: 0xffb860 }));

  // two walks out of the plaza: west to the riverside promenade, east across the lawn; paved in cut slabs
  const walk = [];
  const slabs = (x0, x1, zc) => {
    for (let wx = x0, i = 0; wx < x1; wx += 1.25, i++) for (let k = -1; k <= 1; k++) {
      tone.set(STONES[(i * 5 + k + 9) % STONES.length]).multiplyScalar(0.9 + random() * 0.16);
      walk.push(box(1.16, 0.12, 0.92, tone.getHex(), wx + 0.6, 0.06, zc + k * 1.0 + random.range(-0.02, 0.02), random.range(-0.02, 0.02)));
    }
  };
  const promenade = riverAt(z) + 3.6;
  if (promenade < x - 16) { slabs(promenade, x - 15.6, z); walk.push(box(x - 15.6 - promenade, 0.06, 3.2, 0x6e675c, (promenade + x - 15.6) / 2, 0.03, z)); }
  slabs(x + 15.6, x + 38, z);
  walk.push(box(22.4, 0.06, 3.2, 0x6e675c, x + 26.8, 0.03, z));
  g.add(mesh(merge(walk), cobbleMat, false));
  return flow;
}

// kites on long strings, swaying over the lawn
function kites(g) {
  const colors = [0xe8372c, 0xf2c230, 0x2f7ec0, 0xf26fa0, 0x35a853, 0xff7a1a, 0x7b4fc9];
  const flyers = [[82, 519], [96, 530], [78, 540], [104, 517], [90, 551], [110, 540], [100, 548]];
  const list = flyers.map(([x, z], i) => {
    const kite = new THREE.Group();
    kite.position.set(x, 1.25, z);
    const end = v3(-4 - (i % 3) * 2, 12 + (i % 4) * 3.5, 5 + (i % 2) * 3);
    const diamond = new THREE.BufferGeometry();
    diamond.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.1, 0, -0.8, 0.15, 0, 0, -0.9, 0, 0, 1.1, 0, 0, -0.9, 0, 0.8, 0.15, 0], 3));
    diamond.computeVertexNormals();
    const sail = new THREE.Mesh(diamond, new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.18, side: THREE.DoubleSide }));
    sail.position.copy(end);
    sail.rotation.y = i * 0.9 - 0.4;
    sail.scale.setScalar(1.9);
    const tail = [];
    for (let k = 0; k < 9; k++) tail.push(soft(0.28, 0.1, 0.04, 0.02, colors[(i + k) % colors.length], end.x + Math.sin(k * 1.4) * 0.28, end.y - 2.1 - k * 0.34, end.z + k * 0.12, 0, 0.9, Math.sin(k * 1.4) * 0.5));
    kite.add(sail, mesh(merge(tail), solid, false), mesh(merge([rod(v3(0, 0, 0), end, 0.012, 0.012, 0xf4f4f4, 3)]), solid, false));
    g.add(kite);
    return kite;
  });
  return (t) => list.forEach((k, i) => {
    k.rotation.set(Math.sin(t * 0.7 + i * 2) * 0.05, Math.sin(t * 0.4 + i) * 0.14, Math.sin(t * 0.55 + i * 3) * 0.06);
  });
}

// people strolling, taking pictures among the flowers and flying kites
function folk(crowd) {
  let seed = 10100;
  const stand = (x, z, ry, extra) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0.2, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  // among the sunflowers, on the paths across
  for (const [z, f] of [[419, 0.3], [419, 0.55], [443, 0.2], [443, 0.7], [443, 0.75], [467, 0.45], [467, 0.5], [491, 0.8], [491, 0.3]]) {
    const a = riverAt(z) + 9, b = roadAt(z) - 11;
    stand(a + (b - a) * f, z + 1, 1.9, { pose: f > 0.5 ? 'phone' : 'stand' });
  }
  for (let i = 0; i < 14; i++) {
    const a = random() * 6.28, r = FOUNTAIN.r - 2 + random.range(0, 2.6);
    stand(FOUNTAIN.x + Math.cos(a) * r, FOUNTAIN.z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), { pose: random.pick(['stand', 'phone', 'crossed']) });
  }
  for (const [x, z] of [[82, 519], [96, 530], [78, 540], [104, 517], [90, 551], [110, 540], [100, 548], [84, 521], [98, 532], [92, 549]]) stand(x - 0.1, z - 0.1, -0.7, { pose: 'stand', backpack: false });
  // walkers on the riverside path
  for (let i = 0; i < 12; i++) {
    const speed = random.range(0.7, 1.3), back = i % 2, offset = random() * 170, matrix = new THREE.Matrix4();
    crowd.add(lookFor(seed++, { pose: 'walk' }), (t) => {
      const along = (offset + t * speed) % 170, z = back ? 590 - along : 420 + along;
      matrix.makeRotationY(back ? Math.PI - 0.23 : -0.23).setPosition(riverAt(z) + 4.6 + (i % 3) * 0.7, 0.2, z);
      return { matrix, phase: t * speed * 4.6 + i };
    });
  }
}

export function centralPark(crowd) {
  const g = new THREE.Group();
  const water = (z) => riverAt(z), road = (z) => roadAt(z);
  const at = (f, k) => (z) => f(z) + k;
  // lawn to the road, the river walk and the pavement
  g.add(strip(at(water, 0.5), at(road, -5.5), 414, 612, 0.07, 0x63a838));
  g.add(strip(at(water, 3.4), at(water, 7), 414, 612, 0.1, 0xd9cfba));
  g.add(strip(at(road, -9), at(road, -5.5), 414, 612, 0.11, 0xcfc4ae));
  // the soil under the flowers
  g.add(strip(at(water, 8.4), at(road, -10), 416, 530, 0.12, 0x8a6a45));
  const kits = VARS.flatMap((n, i) => [buildSunflower(n, 100 + i), buildSunflower(n, 200 + i)]);
  field(g, kits, 417, 529, at(water, 9), at(road, -10.6));
  // glow over the field: a warm golden haze above the blooms, and pollen and fireflies drifting through it
  {
    const lo = (z) => water(z) + 9, hi = (z) => road(z) - 10.6, pos = [], uv = [], idx = [];
    for (let z = 417, i = 0; z <= 529; z += 4, i++) {
      pos.push(lo(z), 1.6, z, hi(z), 1.6, z); uv.push(0, (z - 417) / 28, 1, (z - 417) / 28);
      if (i) { const k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    hg.setIndex(idx);
    const hazeTex = canvasTexture(64, 64, (c) => {
      const gr = c.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
      c.globalCompositeOperation = 'destination-in';
      const gv = c.createLinearGradient(0, 0, 0, 64);
      gv.addColorStop(0, 'rgba(0,0,0,0.6)'); gv.addColorStop(0.5, 'rgba(0,0,0,1)'); gv.addColorStop(1, 'rgba(0,0,0,0.6)');
      c.fillStyle = gv; c.fillRect(0, 0, 64, 64);
    });
    const hazeMat = new THREE.MeshBasicMaterial({ map: hazeTex, color: 0xffc23a, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const haze = new THREE.Mesh(hg, hazeMat);
    haze.renderOrder = 4;
    haze.onBeforeRender = () => { hazeMat.opacity = 0.1 + 0.03 * MOOD.uNight.value + 0.03 * Math.sin(performance.now() / 1800); };
    g.add(haze);
    // pollen / fireflies
    const N = 1100, pp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const z = random.range(417, 529), t = random();
      pp.set([lo(z) + (hi(z) - lo(z)) * t, random.range(0.5, 3.2), z], i * 3);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const dot = canvasTexture(32, 32, (c) => {
      const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,230,140,0.7)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
    }, { repeat: false });
    const uT = { value: 0 };
    const pm = new THREE.PointsMaterial({ map: dot, color: 0xffdd77, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    pm.onBeforeCompile = (shader) => {
      shader.uniforms.uT = uT;
      shader.vertexShader = 'uniform float uT; varying float vTw;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.y += sin(uT * 0.7 + position.x * 3.1 + position.z * 1.7) * 0.4;
        transformed.x += sin(uT * 0.45 + position.z * 2.3) * 0.6;
        transformed.z += cos(uT * 0.4 + position.x * 1.9) * 0.5;
        vTw = 0.5 + 0.5 * sin(uT * 2.2 + position.x * 5.0 + position.z * 3.0);`);
      shader.fragmentShader = 'varying float vTw;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= 0.25 + 0.75 * vTw;');
    };
    pm.customProgramCacheKey = () => 'sunflower-pollen';
    const pollen = new THREE.Points(pg, pm);
    pollen.frustumCulled = false;
    pollen.renderOrder = 5;
    pollen.onBeforeRender = () => { uT.value = performance.now() / 1000; pm.opacity = 0.5 + 0.5 * MOOD.uNight.value; pm.size = 0.5 + 0.35 * MOOD.uNight.value; };
    g.add(pollen);
  }
  const parts = [];
  for (let z = 416; z <= 588; z += 3.4) {
    // low white rail along the water
    parts.push(cyl(0.06, 0.06, 1, 0xf2f0ea, water(z) + 1.2, 0.55, z, 8), rod(v3(water(z) + 1.2, 1, z), v3(water(z + 3.4) + 1.2, 1, z + 3.4), 0.045, 0.045, 0xf2f0ea, 6));
  }
  // solar lamps
  for (let z = 424; z <= 588; z += 21) {
    const x = water(z) + 7.6;
    parts.push(cyl(0.07, 0.1, 5, 0xd9dde0, x, 2.5, z, 8), box(1.2, 0.07, 0.7, 0x1f3a66, x, 5.15, z), soft(0.45, 0.16, 0.25, 0.06, 0xfff3cf, x + 0.2, 4.7, z));
  }
  // the kite lawn across the road, with beds of flowers beside it
  // mown in broad stripes and patched, so it is not one flat green (by eye); the lawn now also covers the bare ground beside it
  const mow = canvasTexture(256, 256, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? 'rgba(120,150,60,0.16)' : 'rgba(255,255,200,0.12)'; c.fillRect(0, i * 64, 256, 64); }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${90 + (i * 7) % 60},${130 + (i * 11) % 50},50,0.10)`; c.beginPath(); c.ellipse((i * 97) % 256, (i * 57) % 256, 6 + (i % 5) * 3, 3 + (i % 3) * 2, i, 0, 6.3); c.fill(); }
  });
  g.add(strip(at(road, 7), () => 125, 500, 562, 0.08, 0x5f9a35, mow));
  g.add(strip(at(road, 7), () => 100, 484, 501, 0.08, 0x5f9a35, mow)); // the bare corner beside the temple wall
  g.add(strip(at(road, 7), at(road, 9.6), 500, 562, 0.11, 0xcfc4ae));
  g.add(mesh(merge(parts)));

  // trees by the water and along both pavements: unevenly spaced, in clumps with gaps, and each
  // shade tree with shrubs, flowers and grass round its foot
  const shade = [], young = [], bushes = [], blooms = [[], [], []], tufts = [];
  const understorey = (x, z, edge) => {
    for (let k = 0; k < 4; k++) {
      // by the water the planting stays on the river side of the trunk, never out on the walk
      const a = random() * 6.28, d = edge ? random.range(0.5, 1.3) : random.range(1.4, 3.2), sx = x + (edge ? -Math.abs(Math.cos(a)) : Math.cos(a)) * d, sz = z + Math.sin(a) * d;
      if (Math.hypot(sx - FOUNTAIN.x, sz - FOUNTAIN.z) < 13) continue;
      if (k === 0) bushes.push({ x: sx, z: sz, s: random.range(0.6, 1.1), ry: random() * 6 });
      else if (k === 1) blooms[Math.floor(random() * 3)].push({ x: sx, y: 0.05, z: sz, s: random.range(0.8, 1.1), ry: random() * 6 });
      else tufts.push({ x: sx, z: sz, s: random.range(0.8, 1.4), ry: random() * 6 });
    }
  };
  for (let z = 418; z <= 606; z += random.range(3.4, 9.5)) {
    if (random() > 0.14 && Math.hypot(water(z) + 2 - FOUNTAIN.x, z - FOUNTAIN.z) > 14) {
      const x = water(z) + 2.2 + random.range(-1.2, 1.2);
      shade.push({ x, z, s: random.range(0.4, 0.78), ry: z });
      understorey(x, z, true);
    }
    if (random() > 0.12) young.push({ x: road(z) - 6.4 + random.range(-0.5, 0.5), z: z + 2, s: random.range(0.32, 0.5), ry: z });
    if (z > 530 && random() < 0.55) {
      // a grove out on the lawn: three or four trees close together, bigger ones in the middle
      const cx = water(z) + 9 + (road(z) - 16 - water(z)) * random.range(0.25, 0.75), n = 3 + Math.floor(random() * 2);
      for (let k = 0; k < n; k++) {
        const x = cx + random.range(-4.5, 4.5), zz = z + random.range(-4.5, 4.5);
        if (Math.hypot(x - FOUNTAIN.x, zz - FOUNTAIN.z) < 15) continue;
        shade.push({ x, z: zz, s: random.range(0.5, 0.95) - k * 0.05, ry: x });
        understorey(x, zz);
      }
    }
  }
  // groves on the kite lawn: clumps along its far edge and two in the open, leaving the middle clear for the kites
  for (const [gx, gz, n] of [[118, 508, 4], [119, 528, 3], [118, 548, 4], [96, 546, 3], [70, 504, 3], [96, 505, 3]]) {
    for (let k = 0; k < n; k++) {
      const x = gx + random.range(-4.5, 4.5), z = gz + random.range(-4.5, 4.5);
      shade.push({ x, z, s: random.range(0.5, 0.9), ry: x });
      understorey(x, z);
    }
  }
  g.add(plant(shadeTree(67, [0x4a9a20, 0x62ad24]), shade), plant(shadeTree(71, [0x58a522, 0x7cb52c]), young));
  g.add(instances(shrub(9), leafMaterial, bushes));
  [0xff9ac8, 0xffd23a, 0xf4fbff].forEach((c, i) => g.add(instances(flowerClump(i + 12, c), leafMaterial, blooms[i], false)));
  g.add(instances(grassTuft(4), grassMaterial, tufts, false));

  const flow = fountain(g), fly = kites(g);
  folk(crowd);
  return { group: g, update(t) { flow(t); fly(t); } };
}
