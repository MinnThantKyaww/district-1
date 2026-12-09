// Smooth body-like and car-like shapes, coloured so they can be merged.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { paint } from './kit.js';

// rings of ellipses joined together: sections are [y, radiusX, radiusZ, offsetZ]
export function loft(sections, color = 0xffffff, seg = 14) {
  const rows = [...sections].sort((a, b) => a[0] - b[0]);
  const pos = [], idx = [];
  for (const [y, rx, rz, z = 0] of rows) {
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      pos.push(Math.cos(a) * rx, y, z + Math.sin(a) * rz);
    }
  }
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + ((k + 1) % seg);
      idx.push(a, a + seg, b, b, a + seg, b + seg);
    }
  }
  const cap = (row, top) => {
    const c = pos.length / 3;
    pos.push(0, rows[row][0], rows[row][3] ?? 0);
    for (let k = 0; k < seg; k++) {
      const a = row * seg + k, b = row * seg + ((k + 1) % seg);
      idx.push(c, ...(top ? [b, a] : [a, b]));
    }
  };
  cap(0, false);
  cap(rows.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, color);
}

export function soft(w, h, d, radius, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.01, h / 2.01, d / 2.01));
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
  return paint(g, color);
}

export function orb(rx, ry, rz, color, x = 0, y = 0, z = 0, seg = 14) {
  const g = new THREE.SphereGeometry(1, seg, Math.ceil(seg * 0.7));
  g.scale(rx, ry, rz).translate(x, y, z);
  return paint(g, color);
}

// a side outline [z, y] given a width, with rounded edges
export function profile(points, width, color, bevel = 0.07, arches = []) {
  const s = new THREE.Shape();
  s.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const arch = arches.find((a) => a.after === i - 1);
    if (arch) {
      s.lineTo(arch.z - arch.r, points[i - 1][1]);
      s.absarc(arch.z, arch.y, arch.r, Math.PI, 0, true);
    }
    s.lineTo(...points[i]);
  }
  const g = new THREE.ExtrudeGeometry(s, {
    depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: 3, curveSegments: 10,
  });
  g.rotateY(-Math.PI / 2).translate((width - bevel * 2) / 2, 0, 0);
  return paint(g, color);
}

// a moulded body panel lofted from nose to tail: stations are
// [z, bottom, top, halfWidth, squareness], squareness 2 round, 4 nearly boxy
export function hull(stations, color = 0xffffff, seg = 20, split = 4) {
  const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const rows = [];
  for (let i = 0; i < stations.length - 1; i++) {
    const near = [stations[Math.max(0, i - 1)], stations[i], stations[i + 1], stations[Math.min(stations.length - 1, i + 2)]];
    for (let k = 0; k < split; k++) rows.push([0, 1, 2, 3, 4].map((j) => spline(...near.map((s) => s[j] ?? 3), k / split)));
  }
  rows.push([0, 1, 2, 3, 4].map((j) => stations.at(-1)[j] ?? 3));
  const pos = [], idx = [];
  for (const [z, lo, hi, w, n] of rows) {
    const mid = (lo + hi) / 2, half = Math.max(0.002, (hi - lo) / 2), p = 2 / Math.max(1.6, n);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      pos.push(Math.sign(c) * Math.abs(c) ** p * Math.max(0.002, w), mid + Math.sign(s) * Math.abs(s) ** p * half, z);
    }
  }
  const down = rows.at(-1)[0] < rows[0][0]; // stations may run nose-first or tail-first
  for (let i = 0; i < rows.length - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const a = i * seg + k, b = i * seg + ((k + 1) % seg);
      idx.push(...(down ? [a, a + seg, b, b, a + seg, b + seg] : [a, b, a + seg, b, b + seg, a + seg]));
    }
  }
  for (const [row, end] of [[0, false], [rows.length - 1, true]]) {
    const c = pos.length / 3, [z, lo, hi] = rows[row];
    pos.push(0, (lo + hi) / 2, z);
    for (let k = 0; k < seg; k++) {
      const a = row * seg + k, b = row * seg + ((k + 1) % seg);
      idx.push(c, ...(end !== down ? [a, b] : [b, a]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, color);
}
