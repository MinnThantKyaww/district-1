// Road wear: what makes a street read as a used street and not a grey sheet.
//  - roadSurface(): on top of grainGround's scanned asphalt grain, the road-scale life of the surface:
//    darker polished wheel tracks in every lane with an oil line between them, silt along the gutter,
//    rectangular repair patches (fresh black or older grey) with a sealed outline, long utility
//    trenches, transverse cracks and a sealed centre joint in shiny bitumen, broad tone changes.
//    The polished and sealed parts are smoother, so lamp light and low sun catch on them.
//  - wornPaint(): lane paint that has worn through to the asphalt in patches.
//  - kerbGeo() + kerbMaterial(): a real granite kerb, 0.3 m wide and 0.15 m high, one stone a metre
//    with a joint between, each stone its own tone (HCMC lays granite kerbs, "bó vỉa đá").
//  - streetHardware(): cast-iron drain grates in the gutter, round manhole covers in the lanes, square
//    utility covers on the footway and fallen leaves gathered against the kerb under street trees.
// Everything is procedural and drawn as a few instanced or merged meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { instances, canvasTexture } from './kit.js';

const NOISE = `
  float rwH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rwN(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rwH(i), rwH(i + vec2(1.0, 0.0)), f.x), mix(rwH(i + vec2(0.0, 1.0)), rwH(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float rwF(vec2 p) { return rwN(p) * 0.55 + rwN(p * 2.07 + 3.1) * 0.3 + rwN(p * 4.3 + 7.7) * 0.15; }
  // a thin line where d is near 0, at a fixed width in metres; fades out instead of flickering when it is
  // thinner than a pixel far away
  float rwLine(float d, float w) {
    float fw = max(fwidth(d), 1e-5);
    return (1.0 - smoothstep(w, w + fw * 1.5, abs(d))) * clamp(w * 2.0 / fw, 0.0, 1.0);
  }
`;

const WORLD = `
  vec4 rwWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    rwWorld = instanceMatrix * rwWorld;
  #endif
  vRwW = (modelMatrix * rwWorld).xyz;`;

// chain a second shader change onto a material that already has one (grainGround)
function chain(material, key, edit) {
  const before = material.onBeforeCompile;
  const beforeKey = material.customProgramCacheKey?.call(material) ?? '';
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    edit(shader);
  };
  material.customProgramCacheKey = () => beforeKey + '|' + key;
  return material;
}

// mode 'street': uv.x runs 0..1 across the whole strip (gutters included), uv.y = metres along / 6
//   total = strip width in metres, gutter = gutter band each side; uv.y below -50 marks junction fans
// mode 'ribbon': uv.x = metres along, uv.y = -1..1 across the asphalt (shapes.js ribbons)
// mode 'metres': uv.x = metres across from the centre line, uv.y = metres along (bridge decks); uv.y below -50 marks a fan
// lanes: centres of the lanes in metres from the centre line (one side; mirrored), for roads with more than one lane a side;
//   wheel tracks then run 0.9 m either side of each centre. trench / joint: utility trenches and the sealed centre joint;
//   patches: the square repair patches
//   (a bridge deck has neither).
export function roadSurface(material, { mode = 'street', total = 12.2, gutter = 0.6, seed = 0, lanes = null, trench = true, joint = true, patches = true } = {}) {
  const half = total / 2 - gutter;
  const laneK = lanes
    ? `float aa = abs(acrossM), k = 1e3;\n${lanes.map((l) => `        k = min(k, abs(aa - ${l.toFixed(3)}));`).join('\n')}`
    : 'float k = abs(an - 0.5) * uRwHalf;';
  return chain(material, `road-${mode}-${total}-${seed}-${lanes}-${trench}-${joint}-${patches}`, (shader) => {
    Object.assign(shader.uniforms, { uRwTotal: { value: total }, uRwHalf: { value: half }, uRwSeed: { value: seed } });
    shader.vertexShader = 'varying vec3 vRwW;\nvarying vec2 vRwUv;\n' + shader.vertexShader
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD + '\n vRwUv = uv;');
    shader.fragmentShader = `varying vec3 vRwW; varying vec2 vRwUv; uniform float uRwTotal, uRwHalf, uRwSeed;\n${NOISE}\n` + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        ${mode === 'street' ? `
        float fan = step(vRwUv.y, -50.0);
        float acrossM = (vRwUv.x - 0.5) * uRwTotal;
        float along = vRwUv.y * 6.0;` : mode === 'metres' ? `
        float fan = step(vRwUv.y, -50.0);
        float acrossM = vRwUv.x;
        float along = vRwUv.y;` : `
        float fan = 0.0;
        float acrossM = vRwUv.y * uRwHalf;
        float along = vRwUv.x;`}
        float n = acrossM / uRwHalf, an = abs(n);
        vec2 w = vRwW.xz;
        vec3 c = diffuseColor.rgb;
        float rough = roughnessFactor;
        float lane = 1.0 - fan;
        float onAsph = 1.0 - step(1.0, an) * lane;
        // broad tone: each stretch was laid and has aged a little differently
        c *= 0.86 + 0.24 * rwF(w / 16.0 + uRwSeed);
        // wheel tracks: two per lane, darker and polished, broken along their length; an oil line between them
        ${laneK}
        float track = exp(-pow((k - 0.9) / 0.32, 2.0)) * (0.55 + 0.45 * rwN(vec2(along * 0.12, an * 9.0 + uRwSeed)));
        float oil = exp(-pow(k / 0.22, 2.0)) * smoothstep(0.42, 0.78, rwN(vec2(along * 0.45, an * 3.0)));
        track *= lane * onAsph; oil *= lane * onAsph;
        c *= 1.0 - 0.22 * track - 0.16 * oil;
        rough -= 0.24 * track + 0.14 * oil;
        // silt and dust washed to the gutter edge
        float silt = smoothstep(0.8, 0.98, an) * onAsph * lane * (0.5 + 0.5 * rwN(w * 1.4));
        c = mix(c, c * 1.2 + vec3(0.018, 0.016, 0.01), silt * 0.55);
        // repair patches, laid square to the road: fresh black ones and older grey ones with a sealed outline
        float seal = 0.0;
        {
          float cellL = 13.0, ci = floor(along / cellL), side = step(0.0, n);
          float h = rwH(vec2(ci + uRwSeed * 7.0, side * 3.7 + 1.3));
          if (h < ${patches ? '0.3' : '-1.0'} && lane > 0.5) {   // patches: false on a new deck (the bridge): a pale square-edged patch across the lanes read as lamp light cut off in a straight line
            float u0 = cellL * (ci + 0.08 + 0.45 * rwH(vec2(ci, side + 2.0)));
            float len = 1.4 + 5.0 * rwH(vec2(ci, side + 5.0));
            float a0 = 0.12 + 0.35 * rwH(vec2(ci, side + 8.0)), a1 = min(0.94, a0 + 0.22 + 0.4 * rwH(vec2(ci, side + 11.0)));
            float wob = (rwN(w * 2.3) - 0.5) * 0.06;
            float dU = min(along - u0, u0 + len - along) + wob;
            float dA = min(an - a0, a1 - an) * uRwHalf + wob;
            // (2026-12-21) the older grey ones were 1.32 times the road's tone with a hard edge: at night a pale square-edged
            // patch read as lamp light cut off in a straight line, a black one (0.6) as a hard shadow. Now both milder (1.14, 0.76),
            // the edge eased over 0.3 m (the
            // dark seal line still draws the outline)
            float inside = smoothstep(0.0, 0.3, dU) * smoothstep(0.0, 0.3, dA) * step(0.0, n * (side * 2.0 - 1.0));
            float fresh = step(h, 0.12);
            c = mix(c, c * mix(1.14, 0.76, fresh) * (0.96 + 0.08 * rwN(w * 3.0)), inside);
            rough = mix(rough, rough - 0.08 * fresh, inside);
            seal = max(seal, rwLine(min(dU, dA), 0.035) * step(-0.05, min(dU, dA)) * step(0.0, n * (side * 2.0 - 1.0)) * (1.0 - fresh));
          }
          // a long trench where a cable or pipe went in, along one lane
          float ti = floor(along / 90.0), th = rwH(vec2(ti + uRwSeed * 3.0, 9.1));
          if (th < ${trench ? '0.4' : '-1.0'} && lane > 0.5) {
            float t0 = 90.0 * (ti + 0.1 * rwH(vec2(ti, 2.2))), tl = 18.0 + 50.0 * rwH(vec2(ti, 4.4));
            float tc = (rwH(vec2(ti, 6.6)) > 0.5 ? 1.0 : -1.0) * (0.72 + 0.12 * rwH(vec2(ti, 8.8)));
            float dU = min(along - t0, t0 + tl - along), dA = 0.42 - abs(n - tc) * uRwHalf;
            float inside = step(0.0, dU) * step(0.0, dA);
            c = mix(c, c * 1.12, inside);
            seal = max(seal, rwLine(min(dU, dA), 0.03) * step(-0.05, min(dU, dA)));
          }
          // transverse cracks, sealed, wandering across the road
          float ri = floor(along / 17.0);
          if (rwH(vec2(ri + uRwSeed, 3.3)) < 0.35 && lane > 0.5) {
            float u = 17.0 * (ri + 0.2 + 0.6 * rwH(vec2(ri, 1.1))) + (rwN(vec2(n * 2.5, ri)) - 0.5) * 1.1;
            float reach = step(an, 0.35 + 0.65 * rwH(vec2(ri, 5.5)));
            seal = max(seal, rwLine(along - u, 0.022) * reach);
          }
          // the construction joint down the middle, sealed in stretches
          ${joint ? '' : '//'}seal = max(seal, rwLine(acrossM - (rwN(vec2(along * 0.15, 1.0)) - 0.5) * 0.12, 0.028) * lane * smoothstep(0.35, 0.5, rwN(vec2(along * 0.04, 2.0))));
        }
        // a sparse net of sealed map cracks, anywhere (junctions too)
        {
          float v = rwF(w * 0.21 + uRwSeed);
          float lineV = rwLine(v - 0.5, 0.0035 + 0.0025 * rwN(w * 3.0)) * smoothstep(0.55, 0.68, rwN(w * 0.045 + 5.0));
          seal = max(seal, lineV * onAsph);
        }
        c = mix(c, c * 0.42, seal * 0.85);
        rough -= 0.38 * seal;
        // the concrete gutter beside the kerb (street strips only): a joint every metre and a little grime
        ${mode === 'street' ? `
        float gut = step(1.0, an) * lane;
        float jd = abs(fract(along + 0.5) - 0.5);
        // concrete, its own colour (linear), keeping the asphalt photo's grain as texture; darker joints every metre
        float grainT = clamp(dot(c, vec3(0.333)) / 0.09, 0.7, 1.3);
        vec3 conc = vec3(0.33, 0.32, 0.295) * grainT * (0.88 + 0.2 * rwN(w * 2.5)) * (1.0 - 0.45 * rwLine(jd, 0.006));
        conc *= 1.0 - 0.35 * (1.0 - smoothstep(1.0, 1.012, an));   // a dark line where it meets the asphalt
        c = mix(c, conc, gut);` : ''}
        diffuseColor.rgb = c;
        roughnessFactor = clamp(rough, 0.32, 1.0);
      }`);
  });
}

// lane paint worn through in patches, dulled and dirtied; asphalt = the road colour underneath
export function wornPaint(material, { asphalt = 0x55565a, wear = 1, seed = 0 } = {}) {
  const under = new THREE.Color(asphalt);
  return chain(material, `paint-${wear}-${seed}`, (shader) => {
    Object.assign(shader.uniforms, { uUnder: { value: under }, uPaintWear: { value: wear }, uPaintSeed: { value: seed } });
    shader.vertexShader = 'varying vec3 vRwW;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD);
    shader.fragmentShader = `varying vec3 vRwW; uniform vec3 uUnder; uniform float uPaintWear, uPaintSeed;\n${NOISE}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 w = vRwW.xz + uPaintSeed;
        float e = rwF(w * 1.5) * 0.65 + rwN(w * 9.0) * 0.35;
        float worn = smoothstep(0.56, 0.76, e) * uPaintWear;
        diffuseColor.rgb = mix(diffuseColor.rgb, uUnder, worn * 0.8);
        diffuseColor.rgb *= (0.88 + 0.12 * rwN(w * 3.3)) * (0.95 + 0.05 * rwN(w * 40.0));
      }`);
  });
}

// ---- kerbs ----
// profile across the kerb: [metres from the road face toward the footway, height]; road face first
const KERB_PROFILE = [[0, -0.02], [0, 0.125], [0.025, 0.15], [0.3, 0.15]];   // the footway behind meets its flat top (streets.js RISE)

// line: [{ x, z, ox, oz, s }] along the kerb's road face; (ox, oz) points from the road toward the footway
export function kerbGeo(line, y) {
  if (line.length < 2) return null;
  const pos = [], uv = [], idx = [];
  let base = 0;
  for (let f = 0; f < KERB_PROFILE.length - 1; f++) {
    const [o0, h0] = KERB_PROFILE[f], [o1, h1] = KERB_PROFILE[f + 1];
    for (const p of line) {
      pos.push(p.x + p.ox * o0, y + h0, p.z + p.oz * o0, p.x + p.ox * o1, y + h1, p.z + p.oz * o1);
      uv.push(p.s, f, p.s, f + 1);
    }
    for (let i = 0; i < line.length - 1; i++) {
      const k = base + i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    base += line.length * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make the top face look up whichever way the line runs (the other faces follow the same winding)
  const n = g.attributes.normal, top = line.length * 2 * 2;
  if (n.getY(top) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g.toNonIndexed();
}

let kerbMat = null;
export function kerbMaterial() {
  if (kerbMat) return kerbMat;
  kerbMat = new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.82, metalness: 0 });
  kerbMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vRwW;\nvarying vec2 vRwUv;\n' + shader.vertexShader
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WORLD + '\n vRwUv = uv;');
    shader.fragmentShader = `varying vec3 vRwW; varying vec2 vRwUv;\n${NOISE}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float s = vRwUv.x, stone = floor(s);
        float jd = abs(fract(s + 0.5) - 0.5);
        vec3 c = diffuseColor.rgb * (0.88 + 0.2 * rwH(vec2(stone, 4.0)));
        c *= 0.93 + 0.14 * rwN(vRwW.xz * 23.0 + vRwW.y * 11.0);            // granite speckle
        c *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.1, vRwUv.y)) ;          // dirt at the foot of the road face
        c *= 1.0 - 0.55 * rwLine(jd, 0.005);                                 // the joint between stones
        float chip = step(0.86, rwN(vec2(s * 9.0, vRwUv.y * 3.0))) * step(1.5, vRwUv.y) * step(vRwUv.y, 2.5);
        c = mix(c, c * 1.15, chip * 0.6);                                    // chipped arris on the top edge
        diffuseColor.rgb = c;
      }`);
  };
  kerbMat.customProgramCacheKey = () => 'granite-kerb';
  return kerbMat;
}

// ---- street hardware ----
function coverTexture() {
  return canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#2b2b2c'; c.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    c.strokeStyle = '#4a4744'; c.lineWidth = 7; c.beginPath(); c.arc(cx, cy, 58, 0, Math.PI * 2); c.stroke();     // the frame ring
    c.strokeStyle = '#1b1b1c'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 53, 0, Math.PI * 2); c.stroke();     // the gap round the lid
    // raised diamond tread, worn bright on its tops
    c.save(); c.beginPath(); c.arc(cx, cy, 51, 0, Math.PI * 2); c.clip();
    for (let y = -64; y < 64; y += 9) for (let x = -64; x < 64; x += 9) {
      const px = cx + x + ((y / 9) % 2 ? 4.5 : 0), py = cy + y;
      c.fillStyle = (x * 7 + y * 13) % 5 ? '#5d5a55' : '#6c6862';
      c.beginPath(); c.moveTo(px, py - 3); c.lineTo(px + 3, py); c.lineTo(px, py + 3); c.lineTo(px - 3, py); c.fill();
    }
    c.restore();
    c.strokeStyle = '#3a3937'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, 30, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#3a3937'; c.fillRect(cx - 22, cy - 5, 44, 10);                                                 // plain plate across the middle, no text
    c.fillStyle = 'rgba(120,70,40,0.25)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(cx + Math.sin(i * 7.3) * 40, cy + Math.cos(i * 3.1) * 40, 3 + (i % 4), 0, 7); c.fill(); }   // rust bloom
  }, { repeat: false });
}
function utilityTexture() {
  return canvasTexture(128, 128, (c, w, h) => {
    c.fillStyle = '#7d7a72'; c.fillRect(0, 0, w, h);                       // galvanised steel frame
    c.fillStyle = '#a7a296'; c.fillRect(8, 8, w - 16, h - 16);              // concrete-filled lid
    c.strokeStyle = '#5f5c55'; c.lineWidth = 2; c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeRect(w / 2 - 1, 10, 2, h - 20);
    c.fillStyle = '#55524c'; for (const [x, y] of [[30, 30], [98, 30], [30, 98], [98, 98]]) c.fillRect(x - 5, y - 2, 10, 4);   // lifting keyholes
  }, { repeat: false });
}

// a cast-iron gully grate: frame, bars across and the dark drop underneath; 0.9 m along the kerb, 0.42 m across
function grateGeo() {
  const parts = [], col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
  parts.push(col(new THREE.BoxGeometry(0.42, 0.01, 0.9).translate(0, 0.0, 0), 0x0b0b0c));                   // the dark drop
  for (const [w, d, x, z] of [[0.42, 0.05, 0, 0.425], [0.42, 0.05, 0, -0.425], [0.05, 0.9, 0.185, 0], [0.05, 0.9, -0.185, 0]]) parts.push(col(new THREE.BoxGeometry(w, 0.03, d).translate(x, 0.012, z), 0x3c3a37));
  for (let i = 0; i < 10; i++) parts.push(col(new THREE.BoxGeometry(0.34, 0.025, 0.035).translate(0, 0.012, -0.36 + i * 0.08), 0x34322f));
  parts.push(col(new THREE.BoxGeometry(0.03, 0.022, 0.8).translate(0, 0.011, 0), 0x34322f));
  return mergeGeometries(parts);
}

// a small dry leaf, folded along its vein, 1 unit long (scaled per leaf)
function leafGeo() {
  const g = new THREE.BufferGeometry();
  const p = [0, 0.0, -0.5, 0.17, 0.02, 0, 0, 0.035, 0.05, -0.17, 0.02, 0, 0, 0.0, 0.5];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  g.computeVertexNormals();
  return g;
}

// dry leaves read against dark asphalt by their warm yellows and oranges; a few brown and green ones among them
// (the red-orange ones are tropical almond, bàng, the big leaf that turns red and falls on Saigon streets)
const LEAF_COLOURS = [0xd9a43a, 0xe2b84e, 0xc77d2e, 0x9a6a2a, 0xe8c25a, 0xb8862e, 0xc0502c, 0xd0912f, 0xa83e26];

// spots: { grates: [{x,z,ry}], covers: [{x,z,ry}], utility: [{x,z,ry}], leaves: [{x,z,ry,s,color}] }, y = road level
export function streetHardware(spots, y) {
  const g = new THREE.Group();
  if (spots.grates.length) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.6 });
    g.add(instances(grateGeo(), m, spots.grates.map((p) => ({ ...p, y: y + 0.004 })), false));
  }
  if (spots.covers.length) {
    // the patched ring of asphalt round each cover, then the lid itself
    const ring = new THREE.MeshStandardMaterial({ color: 0x47484b, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 });
    g.add(instances(new THREE.CircleGeometry(0.56, 20).rotateX(-Math.PI / 2), ring, spots.covers.map((p) => ({ ...p, y: y + 0.006 })), false));
    const lid = new THREE.MeshStandardMaterial({ map: coverTexture(), roughness: 0.5, metalness: 0.55, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12 });
    g.add(instances(new THREE.CircleGeometry(0.42, 24).rotateX(-Math.PI / 2), lid, spots.covers.map((p) => ({ ...p, y: y + 0.01 })), false));
  }
  if (spots.utility.length) {
    const m = new THREE.MeshStandardMaterial({ map: utilityTexture(), roughness: 0.7, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12 });
    g.add(instances(new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), m, spots.utility.map((p) => ({ ...p, y: (p.y ?? y) + 0.008 })), false));
  }
  if (spots.leaves.length) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
    g.add(instances(leafGeo(), m, spots.leaves.map((p) => ({ ...p, y: p.y ?? y + 0.012 })), false));
  }
  return g;
}

// a few small drifts of leaves blown against a kerb line (park trees overhang the streets too)
export function kerbDrifts(line, random, y) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, ax = (b.x - a.x) / L, az = (b.z - a.z) / L;
    for (let d = random() * 7; d < L; d += 7) {
      if (random() > 0.6) continue;
      const n = 8 + Math.floor(random() * 14), cx = a.x + ax * d, cz = a.z + az * d;
      for (let k = 0; k < n; k++) {
        const along = (random() - 0.5) * 2.4, off = -0.04 - random() * random() * 0.35;
        out.push({ x: cx + ax * along + a.ox * off, z: cz + az * along + a.oz * off, y, ry: random() * 6.28, s: 0.15 + random() * 0.13, color: LEAF_COLOURS[Math.floor(random() * LEAF_COLOURS.length)] });
      }
    }
  }
  return out;
}

// pick leaf spots around a street tree: most gathered against the kerb by the wind, the rest strewn on the footway
// frame: tree position and the road frame there (unit along a, unit toward the footway o, kerb face distance from the tree)
export function leavesNear(tree, frame, random, count = 36) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const kerbSide = random() < 0.55;
    let x, z, y;
    if (kerbSide) {
      // in the gutter, against the kerb face, a drift a few metres long
      const along = (random() - 0.5) * 7, off = -0.05 - random() * random() * 0.45;   // metres from the kerb face, on the road side
      x = frame.kx + frame.ax * along + frame.ox * off; z = frame.kz + frame.az * along + frame.oz * off;
    } else {
      const r = 0.6 + random() * 2.8, a = random() * Math.PI * 2;
      x = tree.x + Math.cos(a) * r; z = tree.z + Math.sin(a) * r;
      // keep these on the footway side of the kerb
      const d = (x - frame.kx) * frame.ox + (z - frame.kz) * frame.oz;
      if (d < 0.35) { x += frame.ox * (0.4 - d); z += frame.oz * (0.4 - d); }
      y = frame.footY;
    }
    out.push({ x, z, y, ry: random() * Math.PI * 2, s: 0.15 + random() * 0.13, color: LEAF_COLOURS[Math.floor(random() * LEAF_COLOURS.length)] });
  }
  return out;
}

