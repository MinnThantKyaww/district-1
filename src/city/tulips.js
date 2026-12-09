// Tulip beds, petal by petal: curved cups with fine veins, stems and long
// leaves. Cells near the camera swap to a much finer model.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, instances } from './kit.js';

// [x, z, radiusX, radiusZ, share of yellow flowers]
export const BEDS = [[-5.3, 9.4, 2.9, 4.4, 0.5], [4.5, 11.4, 2.5, 4, 0.18]];
export const inBed = (x, z, pad = 0) => BEDS.some(([bx, bz, rx, rz]) => Math.hypot((x - bx) / (rx + pad), (z - bz) / (rz + pad)) < 1);

const random = rng(4242);
const { lerp, smoothstep, clamp } = THREE.MathUtils;

// a curved sheet: at(u, v) gives the point and colour; u runs up, v across (-1..1)
function sheet(across, up, at) {
  const pos = [], col = [], vein = [], idx = [];
  for (let i = 0; i <= up; i++) {
    for (let j = 0; j <= across; j++) {
      const u = i / up, v = (j / across) * 2 - 1;
      const [p, c] = at(u, v);
      pos.push(p[0], p[1], p[2]);
      col.push(c.r, c.g, c.b);
      vein.push(v, u);
    }
  }
  for (let i = 0; i < up; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j, b = a + across + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aVein', new THREE.Float32BufferAttribute(vein, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const colour = (hex) => new THREE.Color(hex);
const KINDS = {
  red: { foot: colour(0x9db58a), body: colour(0xf1eee6), edge: colour(0xfffffc), flare: 0.004, fringe: 0, wide: 1.12, height: 0.17 },
  yellow: { foot: colour(0xa9bf92), body: colour(0xf6f2e8), edge: colour(0xffffff), flare: 0.036, fringe: 1, wide: 0.98, height: 0.18 },
  bud: { foot: colour(0x6f9a52), body: colour(0xe2e6d6), edge: colour(0xf4f6ec), flare: -0.012, fringe: 0, wide: 1.2, height: 0.12 },
};
const STEM = colour(0x3f6e1c), LEAF = colour(0x14461a), LEAF_LIGHT = colour(0x3d7a2a);
const TOP = 0.42; // where the flower sits on its stem

function petal(kind, turn, radius, tall, across, up) {
  const k = KINDS[kind], c = new THREE.Color();
  return sheet(across, up, (u, v) => {
    // widest below the middle, then drawn to a soft point
    let half = 1.12 * k.wide * Math.min(1, 0.42 + u * 1.7) * (1 - Math.pow(clamp((u - 0.5) / 0.5, 0, 1), k.fringe ? 1.5 : 2.4));
    if (k.fringe && u > 0.55) half *= 1 + 0.035 * Math.sin(u * 55 + v * 3) * Math.abs(v);
    const a = turn + v * half;
    const cup = Math.pow(Math.sin(u * 2.05 + 0.13), 0.75);
    const r = radius * cup * (1 - 0.07 * v * v) + k.flare * Math.pow(u, 4) + 0.0007 * Math.sin(v * 31) * u + 0.006 * Math.pow(v, 6) * u;
    const y = TOP + k.height * tall * u * (1 - 0.05 * v * v);
    c.copy(k.foot).lerp(k.body, smoothstep(u, 0.02, 0.4));
    c.lerp(k.edge, Math.max(smoothstep(Math.abs(v), 0.72, 1) * 0.85, smoothstep(u, 0.7, 1) * 0.55));
    c.multiplyScalar(1 - 0.22 * (1 - smoothstep(Math.abs(v), 0, 0.18)) * (1 - u)); // the middle fold
    return [[Math.sin(a) * r, y, Math.cos(a) * r], c];
  });
}

function leaf(turn, long, lean, across, up) {
  const c = new THREE.Color(), s = Math.sin(turn), co = Math.cos(turn);
  return sheet(across, up, (u, v) => {
    const wide = 0.048 * Math.sin(Math.PI * Math.min(0.97, u * 0.85 + 0.1));
    const out = 0.02 + lean * u * u + 0.015 * u, y = long * (u - 0.2 * u * u * u * lean * 4);
    const side = v * wide, fold = Math.abs(v) * wide * 0.65 + 0.003 * Math.sin(u * 11 + v * 2);
    c.copy(LEAF).lerp(LEAF_LIGHT, u * 0.5 + (1 - smoothstep(Math.abs(v), 0, 0.12)) * 0.5);
    return [[s * (out - fold) + co * side, y, co * (out - fold) - s * side], c];
  });
}

function stem(across, up) {
  return sheet(across, up, (u, v) => {
    const a = v * Math.PI, r = 0.0075 - 0.0015 * u;
    return [[Math.sin(a) * r, u * (TOP + 0.005), Math.cos(a) * r], STEM];
  });
}

function tulip(kind, across, up) {
  const parts = [stem(Math.max(5, across >> 1), 4)];
  const height = across > 12 ? up : Math.max(5, up - 2);
  for (let i = 0; i < 3; i++) {
    parts.push(petal(kind, (i * Math.PI * 2) / 3, 0.05, 1, across, up));
    parts.push(petal(kind, (i * Math.PI * 2) / 3 + Math.PI / 3, kind === 'bud' ? 0.04 : 0.043, 0.97, across, up));
  }
  parts.push(leaf(0.4, 0.4, 0.1, Math.max(4, across >> 1), height), leaf(2.7, 0.33, 0.14, Math.max(4, across >> 1), height), leaf(4.5, 0.27, 0.12, Math.max(4, across >> 1), height));
  return mergeGeometries(parts);
}

// satin petals with veins drawn per pixel, so they stay crisp up close
const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.36, envMapIntensity: 0.9 });
material.onBeforeCompile = (shader) => {
  shader.vertexShader = 'attribute vec2 aVein; varying vec2 vVein;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVein = aVein;');
  shader.fragmentShader = `
    varying vec2 vVein;
    float veinHash(float n){ return fract(sin(n * 91.7) * 43758.5453); }
    float veinNoise(float x){ float i = floor(x), f = fract(x); return mix(veinHash(i), veinHash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
  ` + shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float x = vVein.x * (1.0 + 0.35 * (1.0 - vVein.y)); // veins gather at the foot
        float fine = veinNoise(x * 34.0 + vVein.y * 1.5) * 0.6 + veinNoise(x * 80.0) * 0.4;
        float soft_ = 1.0 - smoothstep(0.02, 0.12, fwidth(x));
        diffuseColor.rgb *= 1.0 + (fine - 0.5) * 0.24 * soft_;
      }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * 0.13; // light through the petal`);
};
material.customProgramCacheKey = () => 'tulip';

export function tulips(group, height) {
  const root = new THREE.Group();
  group.add(root);
  const models = {};
  for (const kind of Object.keys(KINDS)) models[kind] = { fine: tulip(kind, 22, 30), plain: tulip(kind, 8, 10) };

  const CELL = 1.6;
  const cells = new Map();
  for (const [bx, bz, rx, rz, yellow] of BEDS) {
    for (let x = bx - rx; x <= bx + rx; x += 0.2) {
      for (let z = bz - rz; z <= bz + rz; z += 0.2) {
        const px = x + random.range(-0.07, 0.07), pz = z + random.range(-0.07, 0.07);
        if (Math.hypot((px - bx) / rx, (pz - bz) / rz) > 0.97) continue;
        // yellow and red grow in drifts, with a few closed buds
        const drift = Math.sin(px * 1.3 + 1) * Math.sin(pz * 0.9) * 0.5 + 0.5;
        const kind = random() < 0.07 ? 'bud' : drift < yellow ? 'yellow' : 'red';
        const key = `${Math.floor(px / CELL)},${Math.floor(pz / CELL)}|${kind}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push({ x: px, y: height(px, pz) - 0.03, z: pz, ry: random() * 6.3, s: random.range(0.85, 1.28) });
      }
    }
  }

  const swaps = [];
  for (const [key, items] of cells) {
    const kind = key.split('|')[1];
    const fine = instances(models[kind].fine, material, items), plain = instances(models[kind].plain, material, items);
    fine.visible = false;
    fine.receiveShadow = plain.receiveShadow = false; // shadow maps leave saw-tooth marks on thin petals
    fine.castShadow = false; // too many triangles to draw a second time
    root.add(fine, plain);
    const centre = new THREE.Vector3(items[0].x, items[0].y, items[0].z);
    swaps.push({ fine, plain, centre });
  }

  const eye = new THREE.Vector3();
  return (camera) => {
    group.worldToLocal(eye.copy(camera.position));
    root.visible = eye.length() < 220;
    if (!root.visible) return;
    for (const s of swaps) {
      s.fine.visible = eye.distanceTo(s.centre) < 5.5;
      s.plain.visible = !s.fine.visible;
    }
  };
}
