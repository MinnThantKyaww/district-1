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
import { riverAt, roadAt, bankS, shoreAt, onRiverWalk } from './layout.js';
import { lotGround } from './textures.js';

const FOUNTAIN = { x: 28.5, z: 545.5, r: 9.5 }; // the basin OpenStreetMap has
const random = rng(113);

// a strip between two lines that follow the bank, from z0 to z1
function strip(left, right, z0, z1, y, color, map = null, finish = (m) => m) {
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
  const m = new THREE.Mesh(g, finish(new THREE.MeshStandardMaterial({ color, map, roughness: 0.95, side: THREE.DoubleSide,
    // only a light offset, growing with the strip's height so the layers keep their order. It used to be -20: seen from the river that pulled the
    // grass up to 12 m toward the camera, so it was drawn over the railing, the paving and the feet of people standing on it
    polygonOffset: true, polygonOffsetFactor: -(1 + y * 12), polygonOffsetUnits: -(1 + y * 12) })));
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
// Keep the 2.2 m crossing clear even after seed jitter and leaf overhang.
const FIELD_Y = 0.095;
const crossingZ = i => 418.1 + 24 * i;
const outsideCrossing = ({ z }) => Math.abs(z - crossingZ(Math.round((z - crossingZ(0)) / 24))) > 1.65;
function field(g, kits, z0, z1, from, to) {
  const wild = [[], [], []], tufts = [];
  for (let band = z0; band < z1; band += 22) { // in pieces, so unseen ones are skipped
    const groups = kits.map(() => []);
    for (let z = band; z < Math.min(band + 22, z1); z += 0.62) {
      for (let x = from(z); x < to(z); x += 0.84) {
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
    groups.forEach((row, i) => {
      const spots = row.filter(outsideCrossing);
      if (!spots.length) return;
      const flowers = instances(kits[i], sunflowerMaterial, spots, false);
      flowers.computeBoundingSphere();
      g.add(flowers);
    });
  }
  [0xffffff, 0xb48cff, 0xff8fc0].forEach((c, i) => g.add(instances(flowerClump(40 + i, c), leafMaterial, wild[i].filter(outsideCrossing), false)));
  g.add(instances(grassTuft(7), grassMaterial, tufts.filter(outsideCrossing), false));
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
function stoneDetail(base, name, metres, lift = 1) {
  const load = (suffix, srgb) => {
    const t = stoneLoader.load(`/textures/polyhaven/${name}_${suffix}_1k.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const maps = { tDiff: { value: load('diff', true) }, tNor: { value: load('nor_gl', false) }, tRough: { value: load('rough', false) }, uScale: { value: 1 / metres } };
  const m = base.clone();
  // just ahead of the lawn strips' own light offset (about -2, see the strip helper above), so the stone stays on top of the grass from far
  m.polygonOffset = true; m.polygonOffsetFactor = -3.2; m.polygonOffsetUnits = -3.2;
  const prior = base.onBeforeCompile;
  const baseKey = base.customProgramCacheKey ? base.customProgramCacheKey() : '';
  m.customProgramCacheKey = () => `${baseKey}|stoneDetail|${name}|${lift}`;   // (without it the lifted and unlifted stones shared one compiled shader)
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
        diffuseColor.rgb *= mix(vec3(1.0), stoneTex * 1.9, 0.7) * ${lift.toFixed(2)};`)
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
const PAVING = [0xd6d2c6, 0xcdc9bb, 0xdad6cb, 0xcac6bb, 0xd1cec3, 0xded9ce];   // the plaza tiles: pale limestone
const STONES = [0xd8c9a6, 0xc9b690, 0xb7a98c, 0xcfc0a0, 0xa89c86, 0xe0d3b2];

function fountain(g) {
  const { x, z } = FOUNTAIN, stone = [], bronze = [], tone = new THREE.Color();
  const TOP = 0.2; // paving top
  stone.push(cyl(15.6, 15.6, 0.15, 0xc9c3b6, x, 0.075, z, 72)); // grout bed under the tiles (light grey)
  // paving: rings of cut tiles, each tile its own height and tone, with joints between them
  const pave = [];   // the ring tiles, in their own mesh so their stone can be lifted to white
  const rings = [[6.5, 7.7, 28], [7.7, 8.9, 34], [8.9, 10.1, 40], [10.1, 11.3, 46], [11.6, 13.5, 54], [13.5, 15.5, 62]];
  rings.forEach(([r0, r1, n], ri) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832 + 0.004, len = 6.2832 / n - 0.008;   // thin joints (they were 0.39 m wide on the outer ring, and read as black stripes on white tiles)
      const c = PAVING[(i * 7 + ri * 3 + (i % 3)) % PAVING.length];
      tone.set(c).multiplyScalar(0.97 + random() * 0.06);
      pave.push(ringSolid(r0 + 0.01, r1 - 0.01, 0, TOP + random.range(-0.008, 0.008), tone.getHex(), x, z, 2, a0, len));
    }
  });
  stone.push(ringSolid(11.3, 11.6, 0, TOP + 0.015, 0x9c968a, x, z, 64)); // granite band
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
  // flat tile tops keep the curved side normals from shading the paving: the shared weathered stone material darkens everything to mid grey (grime, mottling), so the plaza tiles use a plain vertex-coloured material;
  // the dark grout between them comes from the bed under the tiles. Same depth offset as the other stone, so it stays over the lawn.
  const paveMat = new THREE.MeshStandardMaterial({ flatShading: true, color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3.2, polygonOffsetUnits: -3.2 });
  g.add(mesh(merge(stone), stoneMat, true), mesh(merge(pave), paveMat, true), mesh(merge(bronze), MAT.paintedMetal({ side: THREE.DoubleSide }), false));
  // (the paving uses the limestone colours in PAVING above; a white overlay drew over the planters' soil and flowers from far, so there is none)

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
  const poolMat = new THREE.MeshPhysicalMaterial({ color: 0x9fe6ee, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 0, specularIntensity: 0.12, envMapIntensity: 0.25,   // (clear glass-like water: at a low angle the sky reflection used to cover the floor pattern, so it only showed when the camera came close and high)
    normalMap: ripple, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false });
  poolMat.polygonOffset = true; poolMat.polygonOffsetFactor = -5; poolMat.polygonOffsetUnits = -5;
  const water = new THREE.Mesh(new THREE.RingGeometry(0.0, 4.8, 64, 1).rotateX(-Math.PI / 2), poolMat);
  water.position.set(x, waterY, z);
  // the basin floor is painted like the real one (Công viên bờ sông Sài Gòn): a pale blue rim ring with teal scrolls, a teal field
  // with twelve yellow lotus petals each holding a red flame, green leaves between them, and a pale centre with an orange ring
  const mosaic = canvasTexture(1024, 1024, (c, w, h) => {
    // the centrepiece and bowls cover the middle 0.45 of the radius, so the whole design lives in the ring from 0.46 to 1: deep and bright teal, a white rim with coral beads,
    // sixteen big lotus petals (yellow and coral in turn, each edged white), green leaves between them. Strong colours and thick edges, so it reads from the drone.
    const R = w / 2, TAU = Math.PI * 2;
    c.translate(R, R);
    const disc = (r, fill) => { c.beginPath(); c.arc(0, 0, r * R, 0, TAU); c.fillStyle = fill; c.fill(); };
    disc(1, '#ffffff');
    disc(0.955, '#c9f1f7');
    const g = c.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 0.93);
    g.addColorStop(0, '#10a3bb'); g.addColorStop(1, '#0a7ea0');
    c.beginPath(); c.arc(0, 0, R * 0.93, 0, TAU); c.fillStyle = g; c.fill();
    for (let i = 0; i < 32; i++) { const t = ((i + 0.5) / 32) * TAU; c.beginPath(); c.arc(Math.cos(t) * R * 0.945, Math.sin(t) * R * 0.945, R * 0.016, 0, TAU); c.fillStyle = '#ef5a4a'; c.fill(); }
    const petal = (r0, r1, wd, fill) => { c.beginPath(); c.moveTo(0, -R * r0); c.quadraticCurveTo(R * wd, -R * (r0 + r1) / 2, 0, -R * r1); c.quadraticCurveTo(-R * wd, -R * (r0 + r1) / 2, 0, -R * r0); c.fillStyle = fill; c.fill(); };
    for (let i = 0; i < 16; i++) {
      c.save(); c.rotate(((i + 0.5) / 16) * TAU);
      c.beginPath(); c.moveTo(0, -R * 0.5); c.quadraticCurveTo(R * 0.075, -R * 0.68, 0, -R * 0.86); c.quadraticCurveTo(-R * 0.075, -R * 0.68, 0, -R * 0.5);
      c.fillStyle = '#5fd04c'; c.fill(); c.strokeStyle = '#effff0'; c.lineWidth = 7; c.stroke();
      c.restore();
    }
    for (let i = 0; i < 16; i++) {
      c.save(); c.rotate((i / 16) * TAU);
      const even = i % 2 === 0;
      petal(0.46, 0.92, 0.17, '#ffffff');                      // the white edge
      petal(0.5, 0.89, 0.145, even ? '#ffd83a' : '#ff6f5e');
      petal(0.58, 0.8, 0.08, even ? '#ff9d2e' : '#fff0c2');    // a heart of a second colour
      c.restore();
    }
    disc(0.46, '#effcff'); disc(0.42, '#10a3bb');
  }, { repeat: false });
  const floorMat = glowAtNight(new THREE.MeshStandardMaterial({ map: mosaic, emissiveMap: mosaic, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.35 }), 0x9fe8ff, 1.1); // underwater lights at night
  // from far away a depth offset grows with distance: the stone (offset -26) drew its grout and wall over a floor only 0.3 m above it, so the pattern went dark beyond ~90 m.
  // The floor, its caustics and the water get a stronger offset than the stone, so they stay on top at any distance.
  floorMat.polygonOffset = true; floorMat.polygonOffsetFactor = -4.2; floorMat.polygonOffsetUnits = -4.2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4.84, 56).rotateX(-Math.PI / 2), floorMat);
  floor.position.set(x, TOP + 0.5, z);   // raised from 0.33 so the wall hides less of it at a low angle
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
  const causticMat = new THREE.MeshBasicMaterial({ color: 0x9ff4ff, map: caustic, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4.6, polygonOffsetUnits: -4.6 });
  const caustics = new THREE.Mesh(new THREE.CircleGeometry(4.8, 56).rotateX(-Math.PI / 2), causticMat);
  caustics.position.set(x, TOP + 0.515, z);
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
  // Keep the streams readable in aerial views without changing the close-up nozzles.
  jets.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float viewDepth = -(modelViewMatrix * vec4(position, 1.0)).z;
      float span = viewDepth / projectionMatrix[1][1];
      transformed += normal * (0.105 * smoothstep(18.0, 155.0, span));
    `);
  };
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
  g.add(mesh(merge(beds), stoneMat, true), mesh(merge(soil), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1 }), true));   // (soil apart from the stone: the stone's depth offset drew it over the flowers)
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
  const eastEnd = Math.min(x + 38, roadAt(z) - 3.5);   // (the walk was hidden under the lawn until the paving offset was fixed, and then it ran out onto the road)
  slabs(x + 15.6, eastEnd, z);
  walk.push(box(eastEnd - x - 15.6, 0.06, 3.2, 0x6e675c, (x + 15.6 + eastEnd) / 2, 0.03, z));
  g.add(mesh(merge(walk), cobbleMat, false));
  return flow;
}

// kites on long strings, swaying over the lawn. Each one is a real diamond kite: a sail in four panels of two colours that bellies away
// from the flyer, a spine and a cross-spar on the near face, a two-leg bridle to one tow point, a tail of ribbon bows that hangs from the
// lower tip, and a string that sags between the flyer's hand and the tow point (reference: ordinary Vietnamese paper diamond kites; the
// colours are a guess)
function kites(g) {
  const colors = [0xe8372c, 0xf2c230, 0x2f7ec0, 0xf26fa0, 0x35a853, 0xff7a1a, 0x7b4fc9];
  const second = [0xfff1d6, 0xe8372c, 0xfff1d6, 0x7b4fc9, 0xf2c230, 0xfff1d6, 0xf2c230];
  const flyers = [[82, 519], [96, 530], [78, 540], [104, 517], [90, 551], [110, 540], [100, 548]];
  const sailMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.1 });
  const list = flyers.map(([x, z], i) => {
    const kite = new THREE.Group();
    kite.position.set(x, 1.25, z);
    const end = v3(-4 - (i % 3) * 2, 12 + (i % 4) * 3.5, 5 + (i % 2) * 3);
    const S = 1.9, q = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), end.clone().negate().normalize());
    q.multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), i * 0.55 - 1.0));
    const toKite = (lx, ly, lz) => v3(lx * S, ly * S, lz * S).applyQuaternion(q).add(end);   // a point on the kite, in the flyer's frame
    // sail: top, left, bottom, right around a belly point that sits behind the frame
    const T = [0, 1.1, 0], L = [-0.8, 0.15, 0], B = [0, -0.9, 0], R = [0.8, 0.15, 0], C = [0, 0.15, -0.12];
    const mid = (a2, b2, bow) => [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2, bow];
    const panels = [[T, L, C, colors[i]], [T, R, C, second[i]], [B, L, C, second[i]], [B, R, C, colors[i]]];
    const pos = [], col = [], tint = new THREE.Color();
    for (const [p0, p1, c0, c] of panels) {
      tint.set(c);
      const m = mid(p0, p1, -0.04);
      for (const tri of [[p0, m, c0], [m, p1, c0]]) for (const v of tri) { pos.push(v[0], v[1], v[2]); col.push(tint.r, tint.g, tint.b); }
    }
    const sailGeo = new THREE.BufferGeometry();
    sailGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sailGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sailGeo.computeVertexNormals();
    const sail = new THREE.Mesh(sailGeo, sailMat);
    sail.position.copy(end); sail.quaternion.copy(q); sail.scale.setScalar(S);
    // frame, bridle, tail and string, all in the flyer's frame and merged into one mesh
    const parts = [];
    const tip = toKite(0, -0.9, 0.02), top = toKite(0, 1.1, 0.02), cen = toKite(0, 0.15, 0.03), lft = toKite(-0.8, 0.15, 0.02), rgt = toKite(0.8, 0.15, 0.02), up = toKite(0, 0.7, 0.03), low = toKite(0, -0.35, 0.03);
    const tow = toKite(0, 0.1, 0.62);
    parts.push(rod(top, cen, 0.018, 0.018, 0xc9a86a, 4), rod(cen, tip, 0.018, 0.018, 0xc9a86a, 4), rod(lft, cen, 0.015, 0.015, 0xc9a86a, 4), rod(cen, rgt, 0.015, 0.015, 0xc9a86a, 4));
    parts.push(rod(up, tow, 0.006, 0.006, 0xf4f4f4, 3), rod(low, tow, 0.006, 0.006, 0xf4f4f4, 3), ball(0.035, 0xd22a2a, tow.x, tow.y, tow.z, 1));
    // the tail: ribbon bows tied along a thin line that swings down from the lower tip
    let prev = tip.clone();
    for (let k = 1; k <= 9; k++) {
      const next = v3(tip.x + Math.sin(k * 0.9 + i) * 0.35, tip.y - k * 0.45, tip.z + k * 0.1 + Math.cos(k * 0.7) * 0.2);
      parts.push(rod(prev, next, 0.006, 0.006, 0xf4f4f4, 3));
      const c1 = colors[(i + k) % colors.length], c2 = colors[(i + k + 3) % colors.length];
      parts.push(soft(0.2, 0.05, 0.012, 0.005, c1, next.x - 0.1, next.y, next.z, 0, 0, 0.5), soft(0.2, 0.05, 0.012, 0.005, c2, next.x + 0.1, next.y, next.z, 0, 0, -0.5), ball(0.022, c1, next.x, next.y, next.z, 1));
      prev = next;
    }
    // the string: hand to tow point with a gentle sag, in 14 short pieces
    const hand = v3(0, 0.05, 0), N = 14;
    let last = hand;
    for (let k = 1; k <= N; k++) {
      const u = k / N, pnt = hand.clone().lerp(tow, u); pnt.y -= Math.sin(u * Math.PI) * 0.9;
      parts.push(rod(last, pnt, 0.008, 0.008, 0xeeeeee, 3)); last = pnt;
    }
    kite.add(sail, mesh(merge(parts), solid, false));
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
  const stand = (x, z, ry, extra, y = 0.2) => {
    const matrix = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    crowd.add(lookFor(seed++, extra), () => ({ matrix, phase: seed }));
  };
  // among the sunflowers, on the paths across
  for (const [row, f] of [[0, 0.3], [0, 0.55], [1, 0.2], [1, 0.7], [1, 0.75], [2, 0.45], [2, 0.5], [3, 0.8], [3, 0.3]]) {
    const z = crossingZ(row) + 0.88;
    const a = riverAt(z) + 9, b = roadAt(z) - 11;
    stand(a + (b - a) * f, z, 1.9, { pose: f > 0.5 ? 'phone' : 'stand' }, FIELD_Y);
  }
  for (let i = 0; i < 14; i++) {
    const a = random() * 6.28, r = FOUNTAIN.r - 2 + random.range(0, 2.6);
    random.pick(['stand', 'phone', 'crossed']); seed++;   // (the 14 people standing round the fountain are removed on request: their legs were sunk in the paving and they loaded in half-bodied when the camera came close; the draws are kept so nothing else shifts)
  }
  for (const [x, z] of [[82, 519], [96, 530], [78, 540], [104, 517], [90, 551], [110, 540], [100, 548], [84, 521], [98, 532], [92, 549]]) stand(x - 0.1, z - 0.1, -0.7, { pose: 'stand', backpack: false }, 0.08);   // the kite lawn is at 0.08
  // (the 12 walkers on the riverside path are removed on request: none in front of the sunflower field, the fountain plaza or the SKY LED board;
  //  the random draws are kept so nothing else shifts)
  for (let i = 0; i < 12; i++) { random.range(0.7, 1.3); random(); seed++; }
}

export function centralPark(crowd) {
  const g = new THREE.Group();
  const water = (z) => riverAt(z), road = (z) => roadAt(z);
  const at = (f, k) => (z) => f(z) + k;
  // lawn to the road, the river walk and the pavement
  // one mown lawn and one river walk from the station lawn to the end of the SKY LED board, in the same ground material as the lawn south of it
  // (they used to stop dead at z 612, a straight seam between a flat bright green and the mottled lawn)
  g.add(strip(at(shoreAt, 0.5), at(road, -5.5), 414, 736, 0.07, 0x6fa83a, null, (m) => lotGround(m, 'lawn')));
  // Sandstone walking surface. Use world UVs for continuous joints around bends.
  const paving = canvasTexture(1024, 1024, (ctx) => {
    const rnd = rng(4173);
    ctx.fillStyle = '#aaa69e';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) {
      const tone = Math.floor(rnd.range(220, 240));
      const x = i * 128 + (j % 2) * 64, y = j * 64;
      ctx.fillStyle = 'rgb(' + tone + ',' + (tone - 3) + ',' + (tone - 8) + ')';
      for (const u of [x, x - 1024]) ctx.fillRect(u, y, 127, 63);
    }
    for (let i = 0; i < 55000; i++) {
      ctx.fillStyle = i % 2 ? '#fff3' : '#473d311c';
      ctx.fillRect(rnd() * 1024, rnd() * 1024, 1.5, 1.5);
    }
  });
  g.add(strip(at(shoreAt, 3.4), at(shoreAt, 7), 414, 736, 0.1, 0xfff9ef, paving));
  g.add(strip(at(road, -9), at(road, -5.5), 414, 612, 0.11, 0xcfc4ae));
  // The flower heads supply all the gold. Mottled ground stays visible through the stems.
  g.add(strip(at(water, 8.4), at(road, -10), 416, 530, FIELD_Y, 0x597732, null, (m) => lotGround(m, 'field')));
  // A separate seed keeps every original flower, tree and path in place.
  const meadow = rng(90217);
  const blades = grassTuft(84);
  const turf = grassMaterial.clone();
  turf.uniforms = grassMaterial.uniforms;
  turf.vertexShader = turf.vertexShader.replace('0.3 * vY * vY', '0.3 * instanceMatrix[1].y * vY * vY');
  for (let start = 417; start < 604; start += 17) {
    const spots = [];
    for (let i = 0; i < 1560; i++) {
      const z = start + meadow() * 17;
      const lo = Math.max(water(z) + 8.6, shoreAt(z) + 7.5), hi = road(z) - 9.6;
      if (hi <= lo) continue;
      const x = lo + meadow() * (hi - lo);
      if (Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < 16.2 || onRiverWalk(x, z, 0.45)) continue;
      const fieldRow = z < 529;
      if (fieldRow && (z - 417) % 24 < 2.5) continue;
      const lush = drift(x * 2.1, z * 2.1);
      const height = (fieldRow ? 0.28 : 0.12) + lush * meadow.range(0.12, 0.45);
      spots.push({ x, y: fieldRow ? 0.09 : 0.065, z, ry: meadow() * 6.28, s: height });
    }
    if (spots.length) g.add(instances(blades, turf, spots.filter(p => p.z >= 529 || outsideCrossing(p)), false));
  }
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
  // the riverside balustrade along the whole Thủ Thiêm bank, the same grey-blue steel as the north walk: square posts with caps every 3.4 m,
  // close pickets, a top rail and a lower rail. It follows three edge lines: the map's river edge north of z 416 (x = 35.9 + 0.356 (400 - z)),
  // the park's own edge (riverAt) from 416 to 588, and the polygon's edge south of 588 to the end of the SKY LED board at z 736.
  // the wall runs on the map's edge to z 400, then flattens to x 33 (measured by dropping rays on the wall top: 43 at z 380, 34 at 410, 33 at 416 and 422);
  // the straight line used to carry on to 30 at z 416, so the fence hung over the water and then jumped 3.5 m inland where the park edge began
  const bankN = (z) => Math.max(35.9 + (400 - z) * 0.356, 33.3);
  const STEEL = 0x7d8f95, CAP = 0x8a9ca2;
  const leds = [], heads = [];
  // the walkway into the station's gangway: the balustrade stops here so people can step through (world z, from the gangway frame in pier.js:
  // head at world z 355.5: the station is built 12 m south of the pier frame's origin (SHIFT in pier.js), found by dropping rays on the ramp; pier.js leaves the same opening in its own promenade rail)
  const GANGWAY_GAP = [352.6, 358.4];
  const balustrade = (zA, zB, edge) => {
    // cut the gap out of the run: each remaining stretch is built on its own and gets a post at its open end
    const runs = [[zA, zB]];
    if (GANGWAY_GAP[0] > zA && GANGWAY_GAP[1] < zB) { runs.length = 0; runs.push([zA, GANGWAY_GAP[0]], [GANGWAY_GAP[1], zB]); }
    for (const [rA, rB] of runs) {
    for (let z = rA; z < rB; z += 3.4) {
      const z2 = Math.min(z + 3.4, rB), x0 = edge(z) + 1.2, x1 = edge(z2) + 1.2, len = Math.hypot(x1 - x0, z2 - z), ry = Math.atan2(x1 - x0, z2 - z), mx = (x0 + x1) / 2, mz = (z + z2) / 2;
      // a pale granite coping on the very lip of the wall and a granite plinth the posts stand on (as on the District 1 bank)
      parts.push(box(0.55, 0.12, len + 0.05, 0xcfc8b8, mx - 0.9 * Math.cos(ry), 0.06, mz + 0.9 * Math.sin(ry), ry), box(0.5, 0.3, len + 0.05, 0xb9b3a6, mx, 0.15, mz, ry));
      parts.push(box(0.14, 1.0, 0.14, STEEL, x0, 0.55, z, ry), box(0.22, 0.07, 0.22, CAP, x0, 1.08, z, ry));
      parts.push(box(0.09, 0.07, len, STEEL, mx, 1.0, mz, ry), box(0.06, 0.05, len, STEEL, mx, 0.28, mz, ry));
      leds.push(box(0.05, 0.03, len, 0xfff0d0, mx, 0.95, mz, ry));   // a warm LED line under the top rail, lit after dark
      for (let t = 0.25; t < len - 0.1; t += 0.22) { const u = t / len; parts.push(box(0.03, 0.72, 0.03, STEEL, x0 + (x1 - x0) * u, 0.62, z + (z2 - z) * u, ry)); }
    }
    if (runs.length > 1) { const xe = edge(rB === zB ? rB : rB) + 1.2; if (rB !== zB) parts.push(box(0.14, 1.0, 0.14, STEEL, xe, 0.55, rB), box(0.22, 0.07, 0.22, CAP, xe, 1.08, rB)); }
    }
  };
  // the bank between the bridge and the park (z 246 to 332) follows the surveyed river edge, with the same plinth and balustrade
  const bankB = (z) => { const P = [[105, 140], [123, 128], [185, 97], [200, 86], [216, 73], [232, 65], [246, 61], [257, 67], [266, 76], [277, 74], [313, 66.5], [332, 60]]; for (let i = 0; i < P.length - 1; i++) if (z <= P[i + 1][0]) return P[i][1] + (P[i + 1][1] - P[i][1]) * Math.max(0, (z - P[i][0]) / (P[i + 1][0] - P[i][0])); return 60; };
  balustrade(105, 332, bankB); balustrade(332, 416, bankN); balustrade(416, 588, water); balustrade(588, 736, bankS);
  // the lawns behind the new stretches are not one flat green: soft patches of sun-dried, deep and clover-bright grass laid over them (a radial alpha
  // so they have no edge), a few large and many small, in three colours, each batch one instanced mesh
  {
    const patchTex = canvasTexture(128, 128, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#757575'); gr.addColorStop(1, '#000000')   /* an alphaMap reads the colour, not the canvas alpha: white on transparent drew hard discs */;
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }, { repeat: false });
    const geo = new THREE.PlaneGeometry(2, 1.0).rotateX(-Math.PI / 2);
    const rnd = rng(311), sets = [[], [], []];
    const lay = (zA, zB, edge, wide) => { for (let z = zA; z < zB; z += 5) for (let k = 0; k < 2; k++) {
      const x = edge(z) + 6 + rnd() * wide, i = Math.floor(rnd() * 3);
      const zz = z + rnd() * 5, room = x - Math.max(edge(zz - 6), edge(zz), edge(zz + 6)) - 2;   // the wall may run further inland a few metres north or south of the centre   // the patch reaches s from its centre whatever its turn: keep it inland of the wall (it used to lie over the wall and the water)
      sets[i].push({ x, y: 0.085 + i * 0.002, z: zz, ry: rnd() * 3.1, s: Math.max(1.5, Math.min(3 + rnd() * rnd() * 14, room)) });
    } };
    lay(340, 412, bankN, 26); lay(596, 734, bankS, 40);
    [0xa9a14a, 0x3f6a22, 0x86b83a].forEach((col, i) => {
      if (!sets[i].length) return;
      const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true, opacity: [0.34, 0.32, 0.3][i], alphaMap: patchTex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const im = instances(geo, m, sets[i], false); im.receiveShadow = true; g.add(im);
    });
  }
  // lamp posts along the two new stretches (the park stretch already has its solar lamps): a slim post, an arm and a warm globe that glows at night
  const lampRun = (zA, zB, edge, off = 5.2) => { for (let z = zA; z <= zB; z += 21) {
    if (z > GANGWAY_GAP[0] - 3.5 && z < GANGWAY_GAP[1] + 3.5) continue;   // not beside the way onto the gangway
    const x = edge(z) + off;
    parts.push(cyl(0.06, 0.09, 4.4, 0x2e4a3a, x, 2.2, z, 8), cyl(0.16, 0.16, 0.25, 0x2e4a3a, x, 0.4, z, 8), box(0.8, 0.07, 0.07, 0x2e4a3a, x, 4.4, z));
    for (const o of [-0.4, 0.4]) heads.push(ball(0.2, 0xfff2d0, x, 4.25, z + o, 1));
  } };
  lampRun(115, 326, bankB); lampRun(340, 412, bankN); lampRun(596, 732, bankS, 7.6);
  // river-walk benches: a pale stone slab on carved ends with a timber seat, facing the water, one every ~31 m beside the walk (alternating with the lamps),
  // so the long promenade has places to sit and the view is not just a path. They keep off the fountain plaza, the gangway way and the sunflower beds' edge.
  {
    const slab = [], seat = [], back = [];
    const put = (bx, bz) => {
      const ry = -0.1, c = Math.cos(ry), n = Math.sin(ry);   // the slab runs along the river (local z), the seat faces the water (local -x)
      slab.push(box(0.55, 0.1, 2.0, 0xe7dfcd, bx, 0.52, bz, ry), box(0.5, 0.46, 0.2, 0xd5ccb6, bx + n * 0.8, 0.27, bz + c * 0.8, ry), box(0.5, 0.46, 0.2, 0xd5ccb6, bx - n * 0.8, 0.27, bz - c * 0.8, ry));
      for (let k = -2; k <= 2; k++) seat.push(box(0.1, 0.05, 1.95, 0xa66d3f, bx + c * k * 0.11, 0.6, bz - n * k * 0.11, ry));
      seat.push(box(0.05, 0.4, 1.95, 0xa66d3f, bx + c * 0.28, 0.83, bz - n * 0.28, ry));   // a low timber back on the inland side
    };
    for (let z = 432; z <= 700; z += 31) {
      if (Math.abs(z - FOUNTAIN.z) < 24) continue;
      if (z > GANGWAY_GAP[0] - 8 && z < GANGWAY_GAP[1] + 8) continue;
      const bx = (z < 600 ? water(z) + 7.6 : bankS(z) + 7.9);
      if (z > 596 && Math.abs(((z - 596) % 21) - 0) < 3) continue;   // not under a lamp
      put(bx, z);
    }
    if (slab.length) g.add(mesh(merge(slab), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85 }), true), mesh(merge(seat), MAT.agedWood(), true));
  }
  g.add(mesh(merge(leds), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0d0, roughness: 0.4 }), 0xffc878, 2.4), false), mesh(merge(heads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff2d0, roughness: 0.4 }), 0xffc878, 3), false));
  // behind the new stretches a ribbon of planting so the bank is not bare grass: clipped shrubs every 2.6 m with a drift of one flower colour
  // in front of them (white, then yellow, then coral, changing every 30 m)
  {
    const shrubs = [], blooms = { 0: [], 1: [], 2: [] };
    const ribbon = (zA, zB, edge) => { for (let z = zA, i = 0; z < zB; z += 2.6, i++) {
      if (z > GANGWAY_GAP[0] - 2.2 && z < GANGWAY_GAP[1] + 2.2) continue;   // keep the way into the gangway clear of shrubs and flowers
      const x = edge(z) + 2.4, k = Math.floor((z - zA) / 30) % 3;
      shrubs.push({ x, y: 0.08, z, ry: i * 2.3, s: 0.9 + (i % 3) * 0.08 });
      blooms[k].push({ x: x - 0.9, y: 0.08, z: z + 0.6, ry: i * 1.7, s: 0.8 });
    } };
    ribbon(340, 412, bankN); ribbon(592, 732, bankS);
    g.add(instances(shrub(91, [0x2f6f2a, 0x3f8a32, 0x4f9a3c]), leafMaterial, shrubs, false));
    [0xf7f3e8, 0xf2c12b, 0xf06a5a].forEach((c, k) => { if (blooms[k].length) g.add(instances(flowerClump(92 + k, c), leafMaterial, blooms[k], false)); });
  }
  const solarHeads = [];
  // solar lamps
  for (let z = 424; z <= 588; z += 21) {
    if (Math.abs(z - FOUNTAIN.z) < 16) continue;   // not in the fountain plaza's flower beds
    const x = water(z) + 7.6;
    parts.push(cyl(0.07, 0.1, 5, 0xd9dde0, x, 2.5, z, 8), cyl(0.085, 0.085, 0.22, 0x647482, x, 5.025, z, 10),
      box(0.86, 0.06, 0.32, 0x657784, x, 5.095, z),
      box(1.24, 0.07, 0.74, 0x83939e, x, 5.15, z),
      box(1.18, 0.012, 0.68, 0x1f3a66, x, 5.19, z), soft(0.45, 0.16, 0.25, 0.06, 0x76818d, x + 0.2, 4.7, z));
    solarHeads.push(box(0.31, 0.025, 0.18, 0xfff3cf, x + 0.23, 4.616, z));
  }
  g.add(mesh(merge(solarHeads), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff4d5 }), 0xffd790, 2.2), false));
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
    if (random() > 0.12) young.push({ x: road(z + 2) - 7.1 + random.range(-0.3, 0.3), z: z + 2, s: random.range(0.32, 0.5), ry: z });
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
  // the south end of the lawn (z 612 to 730, by the SKY LED board) had few trees: five loose groves of three or four between the two columns of flower
  // drifts (15 to 19 m inland of the wall), bigger trees in the middle of each, with the usual shrubs and flowers round their feet
  {
    const gr = rng(6631);
    for (const gz of [624, 650, 676, 702, 726]) {
      const cx = bankS(gz) + 17 + gr.range(-1, 1), n = 3 + Math.floor(gr() * 2);
      for (let k = 0; k < n; k++) {
        const x = cx + gr.range(-3, 3), z = gz + gr.range(-4, 4);
        shade.push({ x, z, s: gr.range(0.5, 0.9) - k * 0.04, ry: x });
        understorey(x, z);
      }
    }
  }
  // keep the fountain in view: no shade tree within 26 m of it (a big crown from the river path and one from the lawn groves hid the basin and its plaza from the
  // drone and from the walk). Done after all the draws so the rest of the planting keeps its places.
  for (let i = shade.length - 1; i >= 0; i--) if (Math.hypot(shade[i].x - FOUNTAIN.x, shade[i].z - FOUNTAIN.z) < 26) shade.splice(i, 1);
  // flower drifts and shrub clumps out on the wide lawn in front of SKY LED: one colour per drift, so the middle has beds to look at and is not bare mown grass
  for (let z = 534, i = 0; z <= 608; z += random.range(6, 9), i++) {
    const cx = water(z) + 11 + (road(z) - 16 - water(z) - 11) * (i % 2 ? random.range(0.62, 0.85) : random.range(0.15, 0.4));
    if (Math.hypot(cx - FOUNTAIN.x, z - FOUNTAIN.z) < 17) continue;
    const col = i % 3, n = 26 + Math.floor(random() * 14);
    for (let k = 0; k < n; k++) { const a = random() * 6.3, r = Math.sqrt(random()) * 3.6; blooms[col].push({ x: cx + Math.cos(a) * r * 1.5, y: 0.05, z: z + Math.sin(a) * r, s: random.range(1.2, 1.8), ry: random() * 6.3 }); }
    for (let k = 0; k < 4; k++) { const a = random() * 6.3; bushes.push({ x: cx + Math.cos(a) * (3.0 + random()), z: z + Math.sin(a) * (2.4 + random()), s: random.range(0.9, 1.5), ry: random() * 6.3 }); }
  }
  // a ring of drifts round the fountain plaza (the lawn drifts keep 17 m clear of it, which left the grass beside the fountain plain): ten beds at 20 to 23 m,
  // pink, yellow and white in turn, each with its clipped shrubs, only where the spot is inland of the wall and clear of the road
  {
    const fr = rng(3318);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, rr = 22.5 + fr() * 2.5, cx = FOUNTAIN.x + Math.cos(a) * rr, z = FOUNTAIN.z + Math.sin(a) * rr;
      if (cx < water(z) + 9 || cx > road(z) - 15) continue;
      const col = i % 3, n = 22 + Math.floor(fr() * 10);
      for (let k = 0; k < n; k++) { const t = fr() * 6.3, r = Math.sqrt(fr()) * 3.0; blooms[col].push({ x: cx + Math.cos(t) * r * 1.4, y: 0.05, z: z + Math.sin(t) * r, s: fr.range(1.2, 1.7), ry: fr() * 6.3 }); }
      for (let k = 0; k < 3; k++) { const t = fr() * 6.3; bushes.push({ x: cx + Math.cos(t) * (2.5 + fr()), z: z + Math.sin(t) * (2 + fr()), s: fr.range(0.9, 1.3), ry: fr() * 6.3 }); }
    }
  }
  // the same drifts down the lawn south of it, beside the SKY LED stretch (z 598 to 730): from the drone this part was plain mown grass and a few trees next
  // to the sunflower park. They sit 9 to 22 m inland of the wall, in the open between the path and the road, one colour per drift
  {
    const dr = rng(5521);
    for (let z = 598, i = 0; z <= 728; z += dr.range(7, 10), i++) {
      const cx = bankS(z) + (i % 2 ? 9 + dr.range(11, 16) : 13.5 + dr.range(0, 4));
      const col = (i + 1) % 3, n = 24 + Math.floor(dr() * 12);
      for (let k = 0; k < n; k++) { const a = dr() * 6.3, r = Math.sqrt(dr()) * 3.4; blooms[col].push({ x: cx + Math.cos(a) * r * 1.5, y: 0.05, z: z + Math.sin(a) * r, s: dr.range(1.2, 1.8), ry: dr() * 6.3 }); }
      for (let k = 0; k < 3; k++) { const a = dr() * 6.3; bushes.push({ x: cx + Math.cos(a) * (2.8 + dr()), z: z + Math.sin(a) * (2.2 + dr()), s: dr.range(0.9, 1.4), ry: dr() * 6.3 }); }
    }
  }
  // Follow the surveyed road south of the last bend instead of extrapolating it.
  const skyRoad = z => z < 625 ? road(z) : z < 652 ? 43.7 - (z - 625) * 3 / 27
    : z < 684 ? 40.7 - (z - 652) * 1.4 / 32 : 39.3 - (z - 684) * 0.4 / 31;
  const gardenWalk = z => skyRoad(z) - 15 + 2.8 * Math.sin((z - 604) * 0.072);
  // a winding garden walk down the road side of the south lawn (z 604 to 726): the open meadow between the groves and the road was bare mown grass. A pale
  // stone path (2.4 m) that sways about 3 m either way, with a ribbon of flower drifts on alternating sides (one colour each, with clipped shrubs) and a bench
  // every third bend. It keeps 11 m off the road edge, so it never touches the asphalt or the kerb path.
  {
    const wr = rng(4417), mid = gardenWalk;
    g.add(strip((z) => mid(z) - 1.2, (z) => mid(z) + 1.2, 604, 726, 0.1, 0xfff6e6, paving));
    g.add(strip((z) => mid(z) - 1.4, (z) => mid(z) - 1.2, 604, 726, 0.095, 0xb7ab92), strip((z) => mid(z) + 1.2, (z) => mid(z) + 1.4, 604, 726, 0.095, 0xb7ab92));   // a darker edge line
    let i = 0;
    for (let z = 608; z <= 724; z += wr.range(8, 11), i++) {
      const side = i % 2 ? 1 : -1, cx = mid(z) + side * (3.6 + wr.range(0, 0.8)), col = (i + 2) % 3, n = 20 + Math.floor(wr() * 10);
      for (let k = 0; k < n; k++) { const a = wr() * 6.3, r = Math.sqrt(wr()) * 2.9; blooms[col].push({ x: cx + Math.cos(a) * r * 1.4, y: 0.05, z: z + Math.sin(a) * r, s: wr.range(1.2, 1.7), ry: wr() * 6.3 }); }
      for (let k = 0; k < 3; k++) { const a = wr() * 6.3; bushes.push({ x: cx + Math.cos(a) * (2.4 + wr()), z: z + Math.sin(a) * (1.9 + wr()), s: wr.range(0.9, 1.3), ry: wr() * 6.3 }); }
      if (i % 3 === 1) { shade.push({ x: mid(z) - side * 5.2, z: z + 2, s: wr.range(0.45, 0.6), ry: z }); }   // a small tree opposite the bed
    }
    // low bollard lamps along the walk (it was dark at night): a slim post with a warm cap every 16 m, on the bend side, each with a soft pool of light
    const post = [], cap = [], pools = [];
    for (let z = 612; z <= 722; z += 16) {
      const lx = mid(z) + 1.9;
      post.push(cyl(0.07, 0.1, 0.95, 0x2f3a33, lx, 0.48, z, 8), cyl(0.12, 0.12, 0.08, 0x2f3a33, lx, 0.98, z, 8));
      cap.push(cyl(0.1, 0.1, 0.16, 0xfff0c8, lx, 1.1, z, 8));
      pools.push({ x: lx, z, r: 5.5, hy: 1.1, halo: 0.5 });
    }
    g.add(mesh(merge(post), MAT.paintedMetal({ side: THREE.DoubleSide }), true), mesh(merge(cap), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.3, emissive: 0xffb347, emissiveIntensity: 0.5 }), 0xffc060, 2.2), false));
    g.add(lightPools(pools, { power: 0.45, color: 0xffb860 }));
  }
  // Subtle lawn shading beneath the 3D planting.
  {
    const patchTex = canvasTexture(128, 128, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#6c6c6c'); gr.addColorStop(1, '#000000'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, { repeat: false });
    const pr = rng(7741), sets = [[], [], []];
    for (let n = 0; n < 90; n++) { const z = 532 + pr() * 80, x = water(z) + 5 + pr() * (road(z) - 12 - water(z) - 5); if (Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < 11) continue; const room = x - Math.max(water(z - 8), water(z), water(z + 8)) - 2.5, size = Math.min(6 + pr() * pr() * 16, room);   // a patch reaches s from its centre whatever its turn: keep it on the lawn, never over the wall and water
      const toFount = Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z);
      // (a soft patch drew over the fountain's paving, benches and ring beds when seen from far, because its depth offset beats a 0.1 m step: keep every patch off the plaza, which reaches 15.6 m)
      if (size < 2 || toFount - size < 16.5) continue; sets[Math.floor(pr() * 3)].push({ x, y: 0.085, z, ry: pr() * 3.1, s: size }); }
    [0xb4ab4e, 0x3f7a22, 0x93c43e].forEach((col, i) => {
      if (!sets[i].length) return;
      const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, transparent: true, opacity: 0.6, alphaMap: patchTex, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const im = instances(new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2), m, sets[i], false); im.receiveShadow = true; g.add(im);
    });
  }
  // nothing is planted on the river walk (after all the draws, so the rest keeps its places)
  for (const list of [shade, bushes, tufts, ...Object.values(blooms)]) for (let i = list.length - 1; i >= 0; i--) {
    const { x, z } = list[i];
    const south = z >= 598 && z <= 736;
    if (onRiverWalk(x, z, 0.65) || (south && (x > skyRoad(z) - 10.2 ||
        (z >= 603 && z <= 727 && Math.abs(x - gardenWalk(z)) < 2.15)))) list.splice(i, 1);
  }
  g.add(plant(shadeTree(67, [0x4a9a20, 0x62ad24]), shade), plant(shadeTree(71, [0x58a522, 0x7cb52c]), young));
  g.add(instances(shrub(9), leafMaterial, bushes));
  [0xff9ac8, 0xffd23a, 0xf4fbff].forEach((c, i) => g.add(instances(flowerClump(i + 12, c), leafMaterial, blooms[i], false)));
  g.add(instances(grassTuft(4), grassMaterial, tufts, false));

  const flow = fountain(g), fly = kites(g);
  folk(crowd);
  return { group: g, update(t) { flow(t); fly(t); } };
}
