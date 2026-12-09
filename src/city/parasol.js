// Café parasols and big canvas tents with real sagging cloth, ribs and
// scalloped edges, shared by every terrace.
import * as THREE from 'three';
import { v3, cyl, rod, paint } from './kit.js';

// a cloth surface: `point(u, t)` with u round the pole and t from top to rim.
// Both faces are built, so it lights correctly from underneath too.
function cloth(cols, rows, point, uvs = false) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const p = point(i / cols, j / rows);
      pos.push(p.x, p.y, p.z);
      uv.push(i / cols, j / rows);
      if (i && j) {
        const a = j * (cols + 1) + i;
        idx.push(a - cols - 2, a - 1, a - cols - 1, a - 1, a, a - cols - 1);
      }
    }
  }
  const front = new THREE.BufferGeometry();
  front.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  front.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  front.setIndex(idx);
  front.computeVertexNormals();
  if (uvs) return front;
  const back = front.clone();
  const n = back.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  const order = [];
  for (let k = 0; k < idx.length; k += 3) order.push(idx[k], idx[k + 2], idx[k + 1]);
  back.setIndex(order);
  return [front, back];
}

const polar = (a, r, y) => v3(Math.cos(a) * r, y, Math.sin(a) * r);

// shape of a gored roof: how far round (u), how far down (t)
function gored(u, t, gores, r, rise, rim) {
  const within = (u * gores) % 1, belly = Math.sin(Math.PI * within);
  const a = u * Math.PI * 2;
  const radius = r * t * (1 - 0.07 * belly * t);
  return polar(a, radius, rim + rise * (1 - t) ** 1.35 - belly * t * rise * 0.1);
}

// list of coloured geometries for one open parasol standing at (x, y, z)
export function parasol(x, y, z, color, { r = 1.7, rim = 2.35, rise = 0.6, pole = 0xd5d8db } = {}) {
  const parts = [], GORES = 8;
  const light = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.16);
  for (let g = 0; g < GORES; g++) {
    const shade = g % 2 ? color : light.getHex();
    for (const side of cloth(6, 6, (u, t) => gored((g + u) / GORES, t, GORES, r, rise, rim))) parts.push(paint(side, shade));
    // the scalloped flap hanging from the rim
    for (const side of cloth(8, 1, (u, t) => {
      const p = gored((g + u * 0.999) / GORES, 1, GORES, r, rise, rim);
      p.y -= t * (0.1 + 0.09 * Math.sin(Math.PI * u));
      return p;
    })) parts.push(paint(side, shade));
    // rib under the seam and the strut that holds it open
    const a = (g / GORES) * Math.PI * 2;
    let from = v3(0, rim + rise - 0.02, 0);
    for (let k = 1; k <= 3; k++) {
      const to = gored(g / GORES, k / 3, GORES, r, rise, rim - 0.025);
      parts.push(rod(from, to, 0.014, 0.014, pole, 4));
      from = to;
    }
    parts.push(rod(v3(0, rim - 0.12, 0), polar(a, r * 0.5, rim + rise * 0.37), 0.011, 0.011, pole, 4));
  }
  parts.push(cyl(0.035, 0.04, rim + rise, pole, 0, (rim + rise) / 2, 0, 10), cyl(0.07, 0.07, 0.12, pole, 0, rim - 0.12, 0, 10));
  parts.push(cyl(0.02, 0.07, 0.1, color, 0, rim + rise + 0.03, 0, 10), cyl(0.001, 0.035, 0.12, pole, 0, rim + rise + 0.13, 0, 8));
  parts.push(cyl(0.24, 0.3, 0.09, 0x3a3d42, 0, 0.045, 0, 18), cyl(0.07, 0.1, 0.16, 0x3a3d42, 0, 0.17, 0, 10));
  return parts.map((p) => p.translate(x, y, z));
}

// a closed parasol: the cloth folded in pleats and tied round the pole
export function furled(x, y, z, color, pole = 0xd5d8db) {
  const parts = [cyl(0.035, 0.04, 2.9, pole, 0, 1.45, 0, 10), cyl(0.001, 0.035, 0.12, pole, 0, 2.95, 0, 8), cyl(0.28, 0.32, 0.09, 0x3a3d42, 0, 0.045, 0, 18)];
  for (const side of cloth(48, 12, (u, t) => {
    const a = u * Math.PI * 2 + t * 0.9;
    const waist = 0.06 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.93)) - 0.05 * Math.exp(-(((t - 0.62) / 0.07) ** 2));
    return polar(a, waist * (1 + 0.3 * Math.sin(u * Math.PI * 16)), 2.82 - t * 1.6);
  })) parts.push(paint(side, color));
  parts.push(cyl(0.155, 0.155, 0.07, 0x2c2f34, 0, 1.83, 0, 16));
  return parts.map((p) => p.translate(x, y, z));
}

// a big round restaurant tent: canvas mesh (textured) plus a vented cap
export function tentRoof(r, eave, height, material, gores = 12) {
  const group = new THREE.Group();
  const add = (geo) => {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  const main = (u, t) => {
    const k = 0.16 + t * 0.84; // open at the top, under the cap
    const p = gored(u, k, gores, r, height, eave);
    return p;
  };
  add(cloth(gores * 10, 14, main, true));
  add(cloth(gores * 10, 1, (u, t) => {
    const p = gored(u * 0.9999, 1, gores, r, height, eave);
    p.y -= t * (0.35 + 0.35 * Math.sin(Math.PI * ((u * gores * 3) % 1)));
    return p;
  }, true));
  add(cloth(gores * 4, 5, (u, t) => gored(u, t, gores, r * 0.26, height * 0.3, eave + height * 0.88), true));
  return group;
}
