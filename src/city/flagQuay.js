// The flag quay by pier 3 and the flagpole: a lawn between two paths with flower drifts and a paved disc, a round terrace with a curved timber bench
// round a raised bed, an iron railing along the water, and a paved forecourt with lawn strips, a flower mosaic, benches and bollards. Rebuilt from the published site on 2026-12-24 after the original file was lost; the reference photos used are
// not known.
import * as THREE from 'three';
import { paint, inside, rng, cyl, box, farCopy, instances, mesh, merge } from './kit.js';
import { walkSpot } from './nguyenHue.js';
import { turf, coping, slabPath, bench, beds, MAGENTA, WHITE, CORAL, GOLD, edgeDist } from './underBridge.js';
import { RING } from './friendship.js';
import { plant, shadeTree, leafMaterial, shrub, flowerClump } from './plants.js';
import { MAT } from './materials.js';
import { glowAtNight } from './paint.js';
import { lightPools } from './glow.js';
import { lookFor, childLook } from './people.js';

const std = (e = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...e });
const noUv = (e) => {
  let t = e.index ? e.toNonIndexed() : e;
  t.deleteAttribute('uv');
  return t;
};
const flatShape = (e, t, n) => paint(new THREE.ShapeGeometry(new THREE.Shape(e.map(([e, t]) => new THREE.Vector2(e, -t)))).rotateX(-Math.PI / 2).translate(0, t, 0), n);
const slab = (e, t, n, r) => paint(new THREE.ExtrudeGeometry(new THREE.Shape(e.map(([e, t]) => new THREE.Vector2(e, -t))), { depth: n, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, t - n, 0), r);
const along = (e, t, n) => {
  let r = Math.max(1, e.findIndex((e) => e[0] >= t)), i = e[r - 1], a = e[r] ?? e.at(-1), o = Math.min(1, Math.max(0, (t - i[0]) / (a[0] - i[0] || 1)));
  return i[n] + (a[n] - i[n]) * o;
};
const arcBand = (e, t, n, r, i, a, o = 4) => [...Array.from({ length: o + 1 }, (e, t) => [n, i + (a - i) * t / o]), ...Array.from({ length: o + 1 }, (e, t) => [r, a - (a - i) * t / o])].map(([n, r]) => [e + Math.cos(r) * n, t + Math.sin(r) * n]);
// keeps the part of a polygon where f is positive
const clip = (e, t) => e.flatMap((n, r) => {
  let i = e[(r + 1) % e.length], a = t(n), o = t(i), s = a >= 0 ? [n] : [];
  if (a >= 0 != o >= 0) { let e = a / (a - o); s.push([n[0] + (i[0] - n[0]) * e, n[1] + (i[1] - n[1]) * e]); }
  return s;
});
// [z, x, height] along the quay kerb
const KERB = [[927, -313.5, 0.06], [931, -314.1, 0.27], [946, -316.5, 0.273], [957.5, -319.8, 0.283], [975, -325.4, 0.292], [987, -330, 0.3]];
const RAIL = [[927, -313], [946, -316], [980, -324]];
const LAWN = [
  [-328.45, 931.1],
  [-319.7, 931.1],
  [-318.75, 931.5],
  [-318.4, 932.4],
  ...Array.from({ length: 19 }, (e, t) => 934 + t * 2.2).map((e) => [along(KERB, e, 1) - 4.1 + 0.25 * Math.sin((e - 934) / 40 * Math.PI), e]).filter(([, e]) => e < 972),
  [-328.7, 973.6],
  [-329.4, 974.6],
  [-331.25, 974.6]
];
const LAWN_Y = 0.37;
const DISC = [-322.7, 939, 1.75];
const fromDisc = (e, t) => Math.min(Math.hypot(e - DISC[0], t - DISC[1]) - DISC[2], e > DISC[0] ? Math.abs(t - 939) - 0.75 : 9);
const pathX = (e) => -326.9 - (e - 931.5) * 0.0659;
const ROUND = [-312.9, 915.5];
const A0 = 0.71 * Math.PI;
const A1 = 1.1 * Math.PI;
const ROUND_BED = arcBand(ROUND[0], ROUND[1], 11.05, 13.3, A0, A1, 20);
const westX = (e) => -372.95 + 0.765 * (e + 12.3);
const eastX = (e) => -339.9 + 1.5 * Math.min(1, (e / 11) ** 2);
const Z0 = -11.95;
const Z1 = 13.05;
const PLAZA = [[westX(Z0), Z0], [westX(Z1), Z1], ...Array.from({ length: 11 }, (e, t) => Z1 + -25 * t / 10).map((e) => [eastX(e), e])].map(([e, t]) => walkSpot(e, t));
const SPOTS = [[-377.4, 913.6], [-365.7, 924.6]];
const STRIPS = [4.7, 11.4, 18.1].flatMap((e) => [[-9.5, -2.7], [2.7, 10.6]].map(([t, n]) => clip([
  [westX(t) + e - 1.55, t],
  [westX(t) + e + 1.55, t],
  [westX(n) + e + 1.55, n],
  [westX(n) + e - 1.55, n]
], ([e]) => -342 - e))).filter((e) => e.length > 2 && Math.abs(e.reduce((t, n, r) => { let i = e[(r + 1) % e.length]; return t + n[0] * i[1] - i[0] * n[1]; }, 0)) / 2 > 7).map((e) => e.map(([e, t]) => walkSpot(e, t)));
// for carpet.js: height of mown lawn here, false for paving, null for not this place
export function flagLawn(e, t) {
  return e < -392 || e > -310 || t < 884 || t > 980 ? null : e > -334 ? inside(LAWN, e, t) ? fromDisc(e, t) < 0.15 || Math.abs(e - pathX(t)) < 0.85 ? false : LAWN_Y : t > 904 && t < 978 ? false : null : inside(PLAZA, e, t) ? STRIPS.some((n) => inside(n, e, t)) ? 0.45 : false : null;
}
const PLAZA_Y = 0.4;
export function flagQuay() {
  let e = new THREE.Group(), t = [], n = [], r = [], i = [], a = [], o = [], s = [], c = [], l = [], u = rng(2412);
  e.name = 'flagQuay';
  let d = { coral: [], white: [], gold: [], pink: [] }, f = [], p = [], m = (e, t, n) => {
    a.push(cyl(0.05, 0.08, 4.2, 0x2b3330, e, n + 2.1, t, 10), cyl(0.16, 0.2, 0.3, 0x2b3330, e, n + 0.15, t, 12), cyl(0.03, 0.12, 0.2, 0x2b3330, e, n + 4.62, t, 10));
    o.push(cyl(0.17, 0.13, 0.4, 0xfff1d6, e, n + 4.35, t, 14));
    l.push({ x: e, y: n + 0.04, z: t, r: 7, halo: 0.35, hy: 4.3 });
  };
  e.add(turf(LAWN, LAWN_Y, 0x5f9a35));
  coping(LAWN, 0.29, t, { w: 0.22, foot: 0.1 });
  let h = LAWN.slice(3, -2), g = ['coral', 'white', 'pink', 'white'], _ = 0, v = 0, y = 2;
  for (let e = 1; e < h.length; e++) {
    let [t, n] = h[e - 1], [r, i] = h[e], a = Math.hypot(r - t, i - n), o = (r - t) / a, s = (i - n) / a;
    for (; v < _ + a; v += 0.42) {
      let e = v - _, r = t + o * e, i = n + s * e, a = g[Math.floor(v / 5.5) % 4];
      for (let [e, t] of [[0.42, 0.62], [0.82, 0.72], [1.2, 0.66]]) {
        let n = r - s * e + u.range(-0.08, 0.08), c = i + o * e;
        if (n - pathX(c) > 1.5 && fromDisc(n, c) > 0.35) { d[a].push({ x: n, y: 0.35, z: c, ry: u() * 6.3, s: t * u.range(0.9, 1.1) }); }
      }
      if (v > y) {
        y += 2.75;
        let e = r - s * 2.05, t = i + o * 2.05;
        if (e - pathX(t) > 2.2 && fromDisc(e, t) > 0.8) { f.push({ x: e, y: 0.34, z: t, ry: u() * 6, s: 0.95 }); }
      }
    }
    _ += a;
  }
  for (let e = 933; e < 972; e += 3) {
    c.push(box(0.03, 0.04, 2.9, 0xffe2b4, pathX(e) + 0.8, 0.44, e, -0.0659));
    l.push({ x: pathX(e) + 1.6, y: 0.42, z: e, r: 2.8, halo: 0 });
  }
  n.push(...Array.from({ length: 16 }, (e, t) => flatShape(arcBand(DISC[0], DISC[1], 0.42, DISC[2], t / 16 * 6.2832 + 0.012, (t + 1) / 16 * 6.2832 - 0.012, 3), 0.4, t % 2 ? 0xe4dccd : 0xcfc5b4)), flatShape(arcBand(DISC[0], DISC[1], 0, 0.4, 0, 6.2832, 24), 0.4, 0xb0705a));
  t.push(cyl(DISC[2] + 0.06, DISC[2] + 0.06, 0.1, 0x9d968a, DISC[0], 0.34, DISC[1], 40));
  slabPath([[DISC[0] + 1.9, 939], [-319.3, 939]], LAWN_Y, t, { w: 1.4, seed: 71 });
  let b = (e, t) => [along(KERB, e, 1) - 0.75 - t, e];
  for (let e = 931; e < 976; e += 1.5) {
    let t = along(KERB, e, 2) + 0.016, r = (r, i, a, o = 0) => n.push(flatShape([b(e + 0.02, r), b(e + 1.48, r), b(e + 1.48, i), b(e + 0.02, i)], t + o, a));
    r(0.16, 2.2, Math.round(e / 1.5) % 6 ? 0xc2c1bc : 0xa9a8a3);
    r(0, 0.14, 0x77736b);
    r(2.22, 2.36, 0x77736b);
  }
  for (let e of [945.5, 953.5, 961.5]) { let [t] = b(e, 2.86); bench(t, along(KERB, e, 2), e, -0.29, r, i, 2.2); }
  {
    let [e, n] = [928, -313.45], [r, i] = [945.7, -316.25], a = Math.hypot(i - n, r - e), o = Math.atan2(i - n, r - e), c = (t) => [n + (i - n) * t / a, e + (r - e) * t / a], l = 0x7d8f95;
    for (let e = 0.1; e < a; e += 2.95) {
      let [t, n] = c(e);
      s.push(box(0.2, 1.4, 0.2, l, t, 0.9, n, o), box(0.28, 0.1, 0.28, 0x8a9ca2, t, 1.65, n, o), cyl(0.01, 0.15, 0.2, 0x8a9ca2, t, 1.78, n, 4, 0, 0, o + Math.PI / 4));
    }
    for (let e = 0.2; e < a; e += 0.22) { let [t, n] = c(e); s.push(box(0.045, 0.85, 0.045, l, t, 0.9, n, o)); }
    for (let e = 0.3; e < a - 0.2; e += 0.44) {
      let [t, n] = c(e);
      s.push(paint(new THREE.TorusGeometry(0.22, 0.02, 5, 10, Math.PI).rotateY(Math.PI / 2 + o).translate(t, 1.05, n), l));
    }
    let [u, d] = c(a / 2);
    s.push(box(0.1, 0.1, a, l, u, 1.4, d, o), box(0.07, 0.07, a, l, u, 0.58, d, o));
    t.push(box(0.6, 0.4, a, 0xc4bfb4, u, 0.12, d, o));
  }
  for (let e = 957; e < 977; e += 0.55) {
    let t = along(KERB, e, 1) + 0.45, n = along(RAIL, e, 1) - 0.55;
    for (let r = t; r < n; r += 0.55) (u() < 0.45 ? f : d[Math.floor(e / 4) % 2 ? 'gold' : 'white']).push({
      x: r + u.range(-0.1, 0.1),
      y: 0.24,
      z: e + u.range(-0.1, 0.1),
      ry: u() * 6,
      s: u.range(0.55, 0.75)
    });
  }
  n.push(flatShape(clip(clip(arcBand(ROUND[0], ROUND[1], 0, 10.5, Math.PI / 2, Math.PI * 1.5, 40), (e) => 926.7 - e[1]), (e) => Math.hypot(e[0] - RING.x, e[1] - RING.z) - 6.4), 0.074, 0x7d766b));
  for (let [e, t, r, i] of [
    [0, 1.5, 6, [0xb0705a, 0xa86852]],
    [1.55, 4.3, 10, [0xe6dfd1, 0xd9d0bf]],
    [4.35, 7.1, 18, [0xdad2c3, 0xe6dfd1]],
    [7.15, 7.6, 34, [0x8d7466, 0x99806f]],
    [7.65, 10.45, 26, [0xe6dfd1, 0xd6ccba]]
  ]) for (let a = 0; a < r; a++) {
    let o = Math.PI * (0.5 + a / r) + 0.045 / Math.max(1, t), s = Math.PI * (0.5 + (a + 1) / r) - 0.045 / Math.max(1, t), c = clip(clip(arcBand(ROUND[0], ROUND[1], e, t, o, s, 4), (e) => 926.7 - e[1]), (e) => Math.hypot(e[0] - RING.x, e[1] - RING.z) - 6.4);
    if (c.length > 2) { n.push(flatShape(c, 0.096, i[a % 2])); }
  }
  for (let e = 0; e < 26; e++) {
    let n = A0 + (A1 - A0) * e / 26, i = A0 + (A1 - A0) * (e + 1) / 26, a = (n + i) / 2;
    if (t.push(slab(arcBand(ROUND[0], ROUND[1], 10.62, 11.05, n, i, 1), 0.44, 0.38, 0xb9b1a3)), e % 9 < 7) for (let e = 0; e < 4; e++) r.push(box(0.11, 0.05, 10.8 * (i - n) + 0.01, e % 2 ? 0xa87545 : 0x9a6a3c, ROUND[0] + Math.cos(a) * (10.62 + e * 0.135), 0.485, ROUND[1] + Math.sin(a) * (10.62 + e * 0.135), -a));
    else t.push(slab(arcBand(ROUND[0], ROUND[1], 10.56, 11.08, n, i, 1), 0.52, 0.08, 0xe2d9c9));
    c.push(box(0.03, 0.04, 10.6 * (i - n), 0xffe2b4, ROUND[0] + Math.cos(a) * 10.6, 0.36, ROUND[1] + Math.sin(a) * 10.6, -a));
  }
  e.add(turf(ROUND_BED, 0.42, 0x5f9a35), beds(ROUND_BED, 0.42, { seed: 77, colours: [MAGENTA, WHITE, CORAL], rim: 0.55, belt: 0.9, drift: 0.2, run: 6 }));
  coping(ROUND_BED, 0.34, t, { w: 0.2 });
  for (let e of [0.1, 0.5, 0.9]) {
    let t = A0 + (A1 - A0) * e;
    p.push({ x: ROUND[0] + Math.cos(t) * 12.2, y: 0.4, z: ROUND[1] + Math.sin(t) * 12.2, ry: t * 5, s: 0.66 });
  }
  for (let e of [0.66, 1.16]) m(ROUND[0] + Math.cos(e * Math.PI) * 11.4, ROUND[1] + Math.sin(e * Math.PI) * 11.4, 0.06);
  t.push(slab(PLAZA, 0.388, 0.4, 0x928b7f));
  PLAZA.forEach((e, n) => {
    let r = PLAZA[(n + 1) % PLAZA.length], i = Math.hypot(r[0] - e[0], r[1] - e[1]);
    t.push(box(0.36, 0.46, i + 0.12, 0x6d6a66, (e[0] + r[0]) / 2, 0.21, (e[1] + r[1]) / 2, Math.atan2(r[0] - e[0], r[1] - e[1])));
  });
  let x = 1.5;
  for (let e = -249; e * x < -338; e++) for (let t = Math.floor(Z0 / x); t * x < Z1; t++) {
    let r = e * x, i = t * x, a = 0.022, o = [[r + a, i + a], [r + x - a, i + a], [r + x - a, i + x - a], [r + a, i + x - a]];
    for (let e of [(e) => e[1] - Z0 - 0.24, (e) => 12.81 - e[1], (e) => e[0] - westX(e[1]) - 0.3, (e) => eastX(e[1]) - 0.24 - e[0]]) if (o.length) { o = clip(o, e); }
    if (o.length > 2) {
      n.push(flatShape(o.map(([e, t]) => walkSpot(e, t)), PLAZA_Y, t === -1 || t === 0 ? [0xcdc3b2, 0xc4b9a6][e + t & 1] : [0xe3ddd1, 0xdad3c6, 0xe8e3d8, 0xd3cbbd][Math.floor(u() * 4)]));
    }
  }
  STRIPS.forEach((n, r) => {
    e.add(turf(n, 0.45, 0x5f9a35), beds(n, 0.45, {
      seed: 80 + r,
      colours: [[CORAL], [GOLD], [WHITE], [MAGENTA], [CORAL], [GOLD]][r % 6],
      rim: 0.62,
      belt: 0.7,
      drift: 0.1
    }));
    coping(n, 0.37, t, { w: 0.2, foot: 0.36 });
    let i = n.reduce((e, t) => e + t[0], 0) / n.length, a = n.reduce((e, t) => e + t[1], 0) / n.length;
    if (r > 1 && edgeDist(n, i, a) > 0.9 && SPOTS.every(([e, t]) => Math.hypot(i - e, a - t) > 5.5)) { p.push({ x: i, y: PLAZA_Y, z: a, ry: r * 2, s: 0.78 }); }
  });
  let S = (e, t) => Math.atan2(-t, e), C = walkSpot(1, 0).map((e, t) => e - walkSpot(0, 0)[t]), w = walkSpot(0, 1).map((e, t) => e - walkSpot(0, 0)[t]);
  for (let [e, t] of [[-3.7, 8.05], [3.7, 8.05], [-3.7, 14.75], [3.7, 14.75]]) {
    let [n, a] = walkSpot(westX(e) + t, e), o = -Math.sign(e);
    bench(n, PLAZA_Y, a, S(w[0] * o, w[1] * o), r, i, 2.1);
  }
  for (let [e, t] of [[-8.6, 8.05], [-8.6, 14.75], [9.4, 8.05]]) m(...walkSpot(westX(e) + t, e), PLAZA_Y);
  {
    let [e, t] = walkSpot(-355.6, 0);
    n.push(flatShape(arcBand(e, t, 0, 2.3, 0, 6.2832, 48), 0.412, 0xb9a893), flatShape(arcBand(e, t, 0, 2.16, 0, 6.2832, 48), 0.418, 0xefe8da));
    for (let [r, i, a, o, s, c] of [[12, 2, 0.34, 0xc9705a, 0, 0.024], [12, 1.45, 0.26, 0xe0a64a, Math.PI / 12, 0.03]]) for (let l = 0; l < r; l++) {
      let u = l / r * 6.2832 + s, d = [Math.cos(u), Math.sin(u)], f = [-d[1], d[0]];
      n.push(flatShape([[0.4, 0], [i * 0.45, -a * 0.8], [i * 0.72, -a * 0.72], [i, 0], [i * 0.72, a * 0.72], [i * 0.45, a * 0.8]].map(([n, r]) => [e + d[0] * n + f[0] * r, t + d[1] * n + f[1] * r]), PLAZA_Y + c, o));
    }
    n.push(flatShape(arcBand(e, t, 0, 0.42, 0, 6.2832, 20), 0.436, 0x4f7f7a));
    l.push({ x: e, y: 0.45, z: t, r: 5, halo: 0 });
  }
  for (let e = -10.75; e < 12.25; e += 1.7) for (let t of [westX(e) + 0.95, eastX(e) - 0.75]) if (Math.abs(e) > 2.4) {
    let [n, r] = walkSpot(t, e);
    i.push(cyl(0.075, 0.09, 0.72, 0x3a4144, n, 0.76, r, 12), cyl(0.082, 0.082, 0.07, 0xc9ced0, n, 1, r, 12));
  }
  for (let [e, t] of SPOTS) for (let [r, i, a] of [[0.75, 0x8d7466, 0.014], [0.6, 0x4a3a2a, 0.022]]) n.push(flatShape([[-r, -r], [r, -r], [r, r], [-r, r]].map(([n, r]) => [e + C[0] * n + w[0] * r, t + C[1] * n + w[1] * r]), PLAZA_Y + a, i));
  for (let e = -338.6; e < -332.4; e += 1) {
    let [t, r] = walkSpot(e, 0);
    n.push(paint(box(0.5, 0.012, 3.4, 0xf0eee6, t, 0.318, r, Math.atan2(w[0], w[1])), 0xf0eee6));
  }
  e.add(plant(shadeTree(98, [0x4a9a22, 0x6aa828]), p, false));
  let T = (t, n) => { if (n.length) { e.add(farCopy(instances(t, leafMaterial, n, false))); } };
  T(shrub(2413, [0x2f6d24, 0x4a8c30]), f);
  Object.entries({ coral: CORAL, white: WHITE, gold: GOLD, pink: MAGENTA }).forEach(([e, t], n) => T(flowerClump(2414 + n, t), d[e]));
  let E = mesh(merge(n.map(noUv)), MAT.stone({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), false);
  e.add(E, mesh(merge(t.map(noUv)), MAT.stone()), mesh(merge(r.map(noUv)), std({ roughness: 0.65 })), mesh(merge(i.map(noUv)), std({
    roughness: 0.45,
    metalness: 0.4
  })), mesh(merge(a.map(noUv)), std({ roughness: 0.5, metalness: 0.4 })), mesh(merge(s.map(noUv)), std({ roughness: 0.5, metalness: 0.3 })), mesh(merge(o.map(noUv)), glowAtNight(std({ roughness: 0.4 }), 0xffd9a0, 1.2), false), mesh(merge(c.map(noUv)), glowAtNight(std(), 0xffd9a0, 2), false), lightPools(l, {
    power: 0.6,
    color: 0xffd9a0
  }));
  return e;
}
export function flagQuayPeople(e) {
  let t = 21300, n = { hat: null, backpack: false }, r = (n, r, i, a, o) => {
    let s = new THREE.Matrix4().makeRotationY(a).setPosition(r, o, i), c = t++;
    e.add(n, () => ({ matrix: s, phase: c }));
  }, i = (n, r, i) => {
    let a = [], o = 0;
    for (let e = 1; e < n.length; e++) {
      let t = n[e - 1], r = n[e], i = Math.hypot(r[0] - t[0], r[1] - t[1]);
      a.push([t, r, o, i]);
      o += i;
    }
    let s = new THREE.Matrix4(), c = t, l = 1.05 + t % 5 * 0.06;
    e.add(lookFor(t++, { pose: 'walk' }), (e) => {
      let t = (e * l + i * o) % (2 * o), n = t > o;
      if (n) { t = 2 * o - t; }
      let [u, d, f, p] = a.find((e) => t <= e[2] + e[3]) ?? a.at(-1), m = (t - f) / p, h = n ? -1 : 1;
      return {
        matrix: s.makeRotationY(Math.atan2((d[0] - u[0]) * h, (d[1] - u[1]) * h)).setPosition(u[0] + (d[0] - u[0]) * m, r, u[1] + (d[1] - u[1]) * m),
        phase: e * l * 4.6 + c
      };
    });
  }, a = (e) => [932, 940, 946, 952, 957.5, 966, 974].map((t) => [along(KERB, t, 1) - e, t]);
  i(a(1.5), 0.3, 0.1);
  i(a(2.4), 0.3, 0.8);
  i(a(2), 0.3, 1.4);
  r(lookFor(t, { pose: 'phone', ...n }), DISC[0] + 1.1, DISC[1], -Math.PI / 2, 0.4);
  r(lookFor(t, { pose: 'stand', ...n }), DISC[0] - 0.9, DISC[1] - 0.45, Math.PI / 2, 0.4);
  r(lookFor(t, { pose: 'stand' }), DISC[0] - 0.95, DISC[1] + 0.4, Math.PI / 2 - 0.1, 0.4);
  for (let e of [0.22, 0.265, 0.62]) {
    let i = A0 + (A1 - A0) * e;
    r(lookFor(t, { pose: 'sit', ...n }), ROUND[0] + Math.cos(i) * 10.72, ROUND[1] + Math.sin(i) * 10.72, Math.atan2(-Math.cos(i), -Math.sin(i)), 0.1);
  }
  r(lookFor(t, { pose: 'stand' }), -317.2, 917.4, 0.6, 0.08);
  r(lookFor(t, { pose: 'crossed', ...n }), -316.5, 918.4, 0.6 + Math.PI, 0.08);
  r(childLook(t), -318.6, 912.6, 1.3, 0.08);
  for (let e of [945.5, 961.5]) { let i = along(KERB, e, 1) - 3.5; r(lookFor(t, { pose: 'sit', ...n }), i, e, Math.PI / 2 - 0.29, along(KERB, e, 2) + 0.04); }
  i([walkSpot(-363, 0.9), walkSpot(-353, 1.9), walkSpot(-341, 1.2)], 0.41, 0.3);
  i([walkSpot(-341, -1.3), walkSpot(-352, -1.9), walkSpot(-363, -1)], 0.41, 1.2);
  {
    let e = -3.7, i = westX(e) + 8.05, a = walkSpot(0, 1).map((e, t) => e - walkSpot(0, 0)[t]), o = Math.atan2(a[0], a[1]);
    for (let a of [-0.45, 0.45]) r(lookFor(t, { pose: 'sit', ...n }), ...walkSpot(i + a, e), o, 0.44);
  }
  {
    let [e, i] = walkSpot(-347.4, 0.5), [a, o] = walkSpot(-347.4, -0.6), s = Math.atan2(a - e, o - i);
    r(lookFor(t, { pose: 'stand' }), e, i, s, 0.41);
    r(lookFor(t, { pose: 'stand', ...n }), a, o, s + Math.PI, 0.41);
  }
}
