// The ridge ornament of Đình Thần An Khánh: two glazed dragons, green scales
// and gold bellies, facing a gourd-shaped pearl on a painted stand
// (lưỡng long chầu nguyệt). Modelled from the Google Maps photo of the gate.
// One dragon is built once, along +z from its head to its tail, and reused.
import * as THREE from 'three';
import { v3, merge, canvasTexture } from './kit.js';

const GLAZE = 0x6e9c74, GLAZE_DARK = 0x3a5f45, GOLD = 0xe2ad45, GOLD_DEEP = 0xb47d24;
const FIN = 0x33533f, CLOUD = 0x4d5a55, OCHRE = 0xc39a52, RED = 0xa52c1c, IVORY = 0xf3ead2, INK = 0x17120e;

const glaze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.15 });
const gold = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.65, emissive: 0x2c1c02 });

// ---- geometry helpers: everything ends as position + normal + colour
function tint(geo, color) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function sheet(rows, cols, point, colour, closed = true) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const p = point(i / rows, (closed && j === cols ? 0 : j) / cols);
      pos.push(p.x, p.y, p.z);
      c.set(colour(i / rows, j / cols));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// a smooth tapering horn, whisker or limb through the given points
function taper(points, r0, r1, color, radial = 8, rows = 22) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(rows, false);
  return sheet(rows, radial, (t, a) => {
    const i = Math.round(t * rows), r = t > 0.999 ? 0.001 : THREE.MathUtils.lerp(r0, r1, t), q = a * Math.PI * 2;
    return curve.getPointAt(t).addScaledVector(frames.normals[i], Math.cos(q) * r).addScaledVector(frames.binormals[i], Math.sin(q) * r);
  }, () => color);
}

// a flame-shaped blade standing out from `base`, its tip licking toward `along`
function flame(base, along, out, height, width, color, thick = 0.016) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, -0.02);
  s.bezierCurveTo(-width * 0.55, height * 0.35, -width * 0.05, height * 0.4, width * 0.05, height * 0.62);
  s.bezierCurveTo(width * 0.15, height * 0.85, width * 0.5, height * 0.88, width * 0.85, height);
  s.bezierCurveTo(width * 0.55, height * 0.72, width * 0.55, height * 0.6, width * 0.52, height * 0.5);
  s.bezierCurveTo(width * 0.75, height * 0.52, width * 0.85, height * 0.46, width * 0.92, height * 0.36);
  s.bezierCurveTo(width * 0.55, height * 0.34, width * 0.55, height * 0.12, width * 0.5, -0.02);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: thick * 0.35, bevelThickness: thick * 0.35, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -thick / 2);
  const y = out.clone().normalize();
  const x = along.clone().addScaledVector(y, -along.dot(y)).normalize();
  const z = x.clone().cross(y);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(base));
  return tint(g, color);
}

const ball = (r, color, p, sx = 1, sy = 1, sz = 1, seg = 14) => tint(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz).translate(p.x, p.y, p.z), color);

// ---- the body
// the spine seen from the front of the temple: [along the ridge, height, depth]
const SPINE = [
  [0.36, 0.76, 0], [0.52, 0.75, 0], [0.64, 0.56, 0.03], [0.68, 0.30, 0.04], [0.82, 0.16, 0.02], [1.00, 0.25, -0.03],
  [1.12, 0.50, -0.05], [1.30, 0.63, -0.02], [1.47, 0.52, 0.03], [1.57, 0.27, 0.05], [1.73, 0.15, 0.02],
  [1.92, 0.24, -0.03], [2.03, 0.46, -0.03], [1.99, 0.66, 0], [2.08, 0.82, 0.02], [2.21, 0.86, 0],
].map(([u, v, w]) => v3(w, v, u));
const spine = new THREE.CatmullRomCurve3(SPINE);
const radius = (t) => (t < 0.14 ? 0.092 + 0.03 * (t / 0.14) : 0.122 * (1 - ((t - 0.14) / 0.86) ** 1.5) + 0.016);
const SIDE = v3(1, 0, 0);
function frame(t) {
  const p = spine.getPointAt(t), T = spine.getTangentAt(t);
  const N = T.clone().cross(SIDE).normalize(); // the back of the dragon
  if (N.y * T.z < 0) N.negate();
  const B = T.clone().cross(N).normalize();
  return { p, T, N, B };
}

const SCALES = 44, AROUND = 11, BELLY = 0.29; // belly: this share of the way round
const mix = new THREE.Color(), light = new THREE.Color(0xc2b565);
function body(green, gilt) {
  const length = spine.getLength();
  const ring = (t, q, r) => {
    const f = frame(t);
    return f.p.addScaledVector(f.N, Math.cos(q) * r).addScaledVector(f.B, Math.sin(q) * r * 0.9);
  };
  // overlapping scales: each rises toward its free edge, rows offset by half
  const scale = (t, a) => {
    const row = t * SCALES * (length / 3), col = a * AROUND + (Math.floor(row) % 2) * 0.5;
    const x = (col - Math.floor(col)) * 2 - 1, y = row - Math.floor(row);
    const edge = 1 - 0.42 * x * x; // rounded lower edge
    return y < edge ? { h: 0.3 + 0.7 * (y / edge), y: y / edge, x } : { h: 0.22 + (y - edge) * 0.2, y: 0, x };
  };
  const from = -Math.PI * (1 - BELLY), to = Math.PI * (1 - BELLY);
  green.push(sheet(300, 66, (t, a) => {
    const q = from + (to - from) * a, s = scale(t, (q / (Math.PI * 2)) + 0.5), r = radius(t);
    return ring(t, q, r * (0.94 + 0.13 * s.h));
  }, (t, a) => {
    const q = from + (to - from) * a, s = scale(t, (q / (Math.PI * 2)) + 0.5);
    mix.set(GLAZE_DARK).lerp(new THREE.Color(GLAZE), Math.min(1, s.y * 1.8));
    if (s.y > 0.74) mix.lerp(light, (s.y - 0.74) * 3);
    return mix.getHex();
  }, false));
  // gold belly, laid in cross plates
  gilt.push(sheet(300, 16, (t, a) => {
    const q = to + (Math.PI * 2 * BELLY) * a, plate = (t * 70) % 1;
    return ring(t, q, radius(t) * (0.93 + 0.1 * Math.sin(plate * Math.PI * 0.9)));
  }, (t) => (((t * 70) % 1) < 0.14 ? GOLD_DEEP : GOLD), false));
  // the row of flames down the back
  for (let t = 0.045; t < 0.95; t += 0.0235) {
    const f = frame(t), r = radius(t), big = 0.55 + r * 5;
    green.push(flame(f.p.clone().addScaledVector(f.N, r * 0.9), f.T, f.N, 0.12 * big, 0.072 * big, FIN));
    gilt.push(taper([f.p.clone().addScaledVector(f.N, r * 0.98), f.p.clone().addScaledVector(f.N, r + 0.045 * big).addScaledVector(f.T, 0.025)], 0.011, 0.002, GOLD, 5, 3));
  }
  // the tail ends in a spray of flames
  const end = frame(0.985);
  for (const [lift, size] of [[1.2, 0.2], [0.55, 0.27], [0, 0.3], [-0.55, 0.24], [-1.15, 0.17]]) {
    const dir = end.T.clone().multiplyScalar(Math.cos(lift)).addScaledVector(end.N, Math.sin(lift));
    const side = end.N.clone().multiplyScalar(lift >= 0 ? 1 : -1);
    (lift === 0 ? gilt : green).push(flame(end.p, side, dir, size, size * 0.42, lift === 0 ? GOLD : FIN, 0.022));
  }
}

// ---- legs: bent, with a flame at the elbow and a four-clawed foot on the ridge
function leg(green, gilt, t, side, footU, footV = 0.035) {
  const f = frame(t);
  const hip = f.p.clone().add(v3(side * radius(t) * 0.7, 0, 0));
  const foot = v3(side * 0.14, footV, footU);
  const knee = hip.clone().lerp(foot, 0.48).add(v3(side * 0.08, 0.05, (hip.z - foot.z) * 0.5 + 0.07));
  // one scaled limb from shoulder to ankle, no separate joint balls
  const curve = new THREE.CatmullRomCurve3([hip, hip.clone().lerp(knee, 0.55).add(v3(side * 0.025, 0.02, 0)), knee, knee.clone().lerp(foot, 0.6).add(v3(0, 0.01, -0.02)), foot]);
  const rows = 44, frames = curve.computeFrenetFrames(rows, false);
  const thick = (t) => 0.026 + 0.058 * (1 - t) ** 2 + 0.014 * Math.exp(-(((t - 0.5) / 0.11) ** 2));
  const scaleAt = (t, a) => {
    const row = t * 15, col = a * 8 + (Math.floor(row) % 2) * 0.5, x = (col - Math.floor(col)) * 2 - 1;
    const y = (row - Math.floor(row)) / (1 - 0.4 * x * x);
    return y < 1 ? y : 0;
  };
  green.push(sheet(rows * 2, 40, (t, a) => {
    const i = Math.round(t * rows), q = a * Math.PI * 2, r = thick(t) * (0.93 + 0.15 * scaleAt(t, a));
    return curve.getPointAt(t).addScaledVector(frames.normals[i], Math.cos(q) * r).addScaledVector(frames.binormals[i], Math.sin(q) * r);
  }, (t, a) => mix.set(GLAZE_DARK).lerp(new THREE.Color(GLAZE), Math.min(1, scaleAt(t, a) * 1.8)).getHex()));
  green.push(flame(knee, v3(0, 0, 1), v3(side * 0.2, 0.5, 0.85), 0.15, 0.075, FIN));
  gilt.push(tint(new THREE.TorusGeometry(0.029, 0.011, 7, 18).rotateX(Math.PI / 2).translate(foot.x, foot.y + 0.034, foot.z), GOLD_DEEP));
  gilt.push(ball(0.034, GOLD, foot, 1.1, 0.75, 1.3));
  for (const a of [-0.9, -0.3, 0.3, 2.6]) {
    const d = v3(Math.sin(a) * 0.8, 0, -Math.cos(a));
    gilt.push(taper([foot, foot.clone().addScaledVector(d, 0.055).add(v3(0, 0.012, 0)), foot.clone().addScaledVector(d, 0.082).add(v3(0, -0.028, 0))], 0.017, 0.002, GOLD, 6, 6));
  }
}

// ---- the head, built looking along +z, then turned to look back down the ridge
function skull(sections, color, lower = color) {
  const curve = (k) => new THREE.CatmullRomCurve3(sections.map((s) => v3(s[k], s[k + 1] ?? 0, s[0])));
  const a = curve(1), b = curve(3); // [width, centre height] and [top, bottom]
  return sheet(26, 24, (t, w) => {
    const p = a.getPoint(t), q = b.getPoint(t), ang = w * Math.PI * 2, sin = Math.sin(ang), cos = Math.cos(ang);
    const soft = (v) => Math.sign(v) * Math.abs(v) ** 0.85;
    return v3(soft(cos) * p.x, p.y + soft(sin) * (sin > 0 ? q.x : q.y), p.z);
  }, (t, w) => (Math.sin(w * Math.PI * 2) < -0.55 ? lower : color));
}

function head(green, gilt) {
  const g = [], e = []; // gold parts, enamel parts
  // sections: [forward, half width, centre height, top, bottom]
  g.push(skull([[-0.13, 0.03, 0.01, 0.03, 0.03], [-0.08, 0.098, 0.02, 0.09, 0.07], [0.0, 0.11, 0.025, 0.1, 0.05], [0.07, 0.082, 0.012, 0.066, 0.034],
    [0.15, 0.058, 0.005, 0.045, 0.026], [0.23, 0.062, 0.012, 0.05, 0.026], [0.285, 0.05, 0.02, 0.042, 0.022], [0.305, 0.012, 0.02, 0.012, 0.01]], GOLD, RED));
  // lower jaw, dropped open
  const jaw = [skull([[-0.06, 0.02, 0, 0.02, 0.02], [0.0, 0.078, 0, 0.03, 0.042], [0.09, 0.052, -0.004, 0.018, 0.032], [0.18, 0.038, 0, 0.014, 0.022], [0.215, 0.01, 0.006, 0.008, 0.01]], GOLD)];
  jaw.push(skull([[-0.02, 0.015, 0.02, 0.01, 0.004], [0.05, 0.05, 0.024, 0.012, 0.004], [0.17, 0.027, 0.018, 0.009, 0.003], [0.19, 0.004, 0.018, 0.003, 0.002]], RED));
  jaw.push(taper([v3(0, 0.03, 0.03), v3(0, 0.052, 0.12), v3(0, 0.044, 0.19), v3(0, 0.074, 0.235)], 0.018, 0.005, 0xd2442e, 8, 12)); // tongue
  const teeth = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = 0.075 + i * 0.04, x = s * (0.052 - i * 0.005);
      teeth.push(taper([v3(x, -0.012, z), v3(x, -0.04 - (i === 4 ? 0.025 : 0), z + 0.004)], 0.009, 0.001, IVORY, 5, 3));
      if (i < 4) jaw.push(taper([v3(x * 0.85, 0.01, z), v3(x * 0.85, 0.036 + (i === 3 ? 0.022 : 0), z)], 0.008, 0.001, IVORY, 5, 3));
    }
    // eyes under heavy curling brows
    e.push(ball(0.03, IVORY, v3(s * 0.077, 0.08, 0.028)), ball(0.021, 0xc9701a, v3(s * 0.09, 0.081, 0.042)), ball(0.012, INK, v3(s * 0.102, 0.082, 0.054)), ball(0.004, 0xffffff, v3(s * 0.108, 0.09, 0.062), 1, 1, 1, 8));
    g.push(taper([v3(s * 0.078, 0.082, 0.064), v3(s * 0.098, 0.114, 0.04), v3(s * 0.102, 0.105, 0.0), v3(s * 0.09, 0.07, -0.012)], 0.011, 0.007, GOLD_DEEP, 7, 14)); // eyelid
    e.push(taper([v3(s * 0.05, 0.11, 0.075), v3(s * 0.098, 0.135, 0.035), v3(s * 0.12, 0.128, -0.025), v3(s * 0.14, 0.165, -0.065)], 0.022, 0.002, FIN, 8, 14));
    // nostrils and the curl on the nose
    g.push(ball(0.027, GOLD, v3(s * 0.038, 0.058, 0.262)), ball(0.011, INK, v3(s * 0.05, 0.063, 0.282), 1, 1, 1, 8));
    // antlers sweeping back, each with a tine
    g.push(taper([v3(s * 0.05, 0.1, -0.03), v3(s * 0.09, 0.21, -0.09), v3(s * 0.105, 0.275, -0.19), v3(s * 0.11, 0.3, -0.28), v3(s * 0.115, 0.36, -0.31)], 0.028, 0.003, IVORY, 9, 22));
    g.push(taper([v3(s * 0.098, 0.25, -0.14), v3(s * 0.12, 0.34, -0.15), v3(s * 0.13, 0.385, -0.19)], 0.015, 0.002, IVORY, 7, 10));
    // long whiskers
    g.push(taper([v3(s * 0.05, 0.03, 0.27), v3(s * 0.13, 0.02, 0.31), v3(s * 0.19, 0.09, 0.27), v3(s * 0.2, 0.17, 0.18), v3(s * 0.23, 0.15, 0.12), v3(s * 0.22, 0.12, 0.15)], 0.011, 0.002, GOLD, 6, 36));
    // ears, cheek flames and the mane streaming back
    e.push(flame(v3(s * 0.085, 0.075, -0.06), v3(0, -0.3, -1), v3(s * 0.8, 0.45, -0.45), 0.12, 0.07, GLAZE));
    for (const [y, z, up, size, colour] of [[0.07, -0.08, 0.85, 0.2, FIN], [0.025, -0.095, 0.4, 0.24, GOLD], [-0.025, -0.085, -0.05, 0.23, FIN], [-0.065, -0.045, -0.5, 0.19, GOLD], [-0.09, 0.01, -0.95, 0.15, FIN]]) {
      (colour === GOLD ? g : e).push(flame(v3(s * 0.075, y, z), v3(0, up > 0 ? 1 : -1, 0.2), v3(s * 0.28, up, -1), size, size * 0.42, colour, 0.018));
    }
  }
  // crest of small flames over the brow, and the beard
  for (let i = 0; i < 3; i++) e.push(flame(v3(0, 0.12 - i * 0.012, 0.02 - i * 0.05), v3(0, 0, -1), v3(0, 1, -0.35 - i * 0.25), 0.11 - i * 0.01, 0.065, i === 1 ? GOLD : FIN));
  const beard = [];
  for (let i = 0; i < 3; i++) beard.push(flame(v3(0, -0.025, 0.1 - i * 0.05), v3(0, 0, -1), v3(0, -1, -0.15 - i * 0.3), 0.1 + i * 0.015, 0.05, FIN));
  const open = new THREE.Matrix4().makeRotationX(0.42).setPosition(0, -0.05, -0.01);
  for (const part of [...jaw, ...beard]) part.applyMatrix4(open);

  // turn it to face the pearl (-z), chin up a little
  const place = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.14, Math.PI, 0, 'YXZ'))
    .scale(v3(1.3, 1.3, 1.3)).setPosition(0, 0.785, 0.34);
  for (const part of [...g, ...jaw, ...teeth]) gilt.push(part.applyMatrix4(place));
  for (const part of [...e, ...beard]) green.push(part.applyMatrix4(place));
}

let made;
function dragon() {
  if (made) return made;
  const green = [], gilt = [];
  body(green, gilt);
  head(green, gilt);
  for (const side of [-1, 1]) {
    leg(green, gilt, 0.1, side, side < 0 ? 0.45 : 0.55, side < 0 ? 0.3 : 0.2); // one claw raised to the pearl
    leg(green, gilt, 0.25, side, side < 0 ? 0.93 : 0.8);
    leg(green, gilt, 0.6, side, side < 0 ? 1.62 : 1.85);
  }
  for (const [u, top] of [[0.83, 0.075], [1.74, 0.09]]) {
    const rest = [[0.15, 0], [0.145, 0.025], [0.085, 0.04], [0.075, top - 0.02], [0.115, top], [0.001, top + 0.004]];
    gilt.push(tint(new THREE.LatheGeometry(rest.map(([x, y]) => new THREE.Vector2(x, y)), 20).scale(0.8, 1, 1).translate(0, 0, u), OCHRE));
  }
  made = [merge(green), merge(gilt)];
  return made;
}

// ---- the pearl between them: a painted stand, a golden gourd, a ring of fire
function pearl() {
  const g = new THREE.Group(), green = [], gilt = [];
  const half = [[0.34, 0], [0.34, 0.07], [0.24, 0.1], [0.17, 0.2], [0.165, 0.34], [0.22, 0.48], [0.33, 0.6], [0.33, 0.66]];
  const outline = new THREE.Shape();
  outline.moveTo(-half[0][0], 0);
  outline.lineTo(half[0][0], 0);
  outline.splineThru(half.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
  outline.lineTo(-half[7][0], 0.66);
  outline.splineThru(half.slice(0, 7).reverse().map(([x, y]) => new THREE.Vector2(-x, y)));
  const panel = new THREE.ExtrudeGeometry(outline, { depth: 0.2, bevelEnabled: false, curveSegments: 24 });
  panel.translate(0, 0, -0.1).rotateY(Math.PI / 2); // faces along x, width along z
  green.push(tint(panel, 0xe9dfc2));
  // raised border around the panel, front and back
  const edge = outline.getPoints(24).map((p) => v3(0, p.y, -p.x));
  for (const x of [-0.108, 0.108]) {
    const path = new THREE.CurvePath();
    for (let i = 0; i < edge.length; i++) path.add(new THREE.LineCurve3(edge[i].clone().setX(x), edge[(i + 1) % edge.length].clone().setX(x)));
    green.push(tint(new THREE.TubeGeometry(path, 240, 0.026, 7), OCHRE));
  }
  // flowering branch painted on both faces
  const art = canvasTexture(128, 128, (c) => {
    c.strokeStyle = '#2f2a24';
    c.lineCap = 'round';
    for (const [w, a] of [[10, [38, 118, 52, 80, 66, 70, 62, 36]], [6, [58, 78, 82, 70, 88, 48, 98, 42]], [5, [64, 54, 44, 44, 40, 30, 28, 28]]]) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.bezierCurveTo(...a.slice(2));
      c.stroke();
    }
    for (const [x, y, r] of [[62, 34, 14], [98, 42, 12], [28, 30, 11], [84, 72, 10], [42, 64, 10], [74, 98, 9]]) {
      c.fillStyle = '#b8402c';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(x + Math.cos(i * 1.257) * r * 0.62, y + Math.sin(i * 1.257) * r * 0.62, r * 0.5, 0, 7);
        c.fill();
      }
      c.fillStyle = '#e8b93c';
      c.beginPath();
      c.arc(x, y, r * 0.3, 0, 7);
      c.fill();
    }
  }, { repeat: false });
  const paintMat = new THREE.MeshStandardMaterial({ map: art, transparent: true, alphaTest: 0.3, roughness: 0.35 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.54), paintMat);
    m.position.set(s * 0.104, 0.33, 0);
    m.rotation.y = (s * Math.PI) / 2;
    g.add(m);
  }
  // gold lotus collar, then the gourd
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, out = v3(Math.cos(a), 0, Math.sin(a));
    gilt.push(ball(0.07, i % 2 ? GOLD : GOLD_DEEP, v3(out.x * 0.15, 0.7, out.z * 0.19), 0.8, 0.55, 0.8, 10));
  }
  const gourd = [[0, 0.68], [0.14, 0.69], [0.25, 0.77], [0.28, 0.87], [0.24, 0.97], [0.13, 1.04], [0.095, 1.08], [0.14, 1.13], [0.165, 1.2], [0.135, 1.28], [0.06, 1.33], [0.028, 1.38], [0.05, 1.42], [0.02, 1.47], [0.012, 1.56], [0.001, 1.64]];
  gilt.push(tint(new THREE.LatheGeometry(gourd.map(([x, y]) => new THREE.Vector2(x * 0.82, y)), 36), GOLD));
  for (const [y, r] of [[1.075, 0.108], [0.7, 0.165]]) gilt.push(tint(new THREE.TorusGeometry(r, 0.018, 8, 32).rotateX(Math.PI / 2).translate(0, y, 0), GOLD_DEEP));
  // the sunburst of flames behind the gourd, flat to the front
  const sun = v3(0, 1.2, 0);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, out = v3(0, Math.cos(a), Math.sin(a));
    if (out.y < -0.8) continue; // the lower gourd is below
    const along = v3(0, -Math.sin(a), Math.cos(a)).multiplyScalar(Math.sin(a) < 0 ? 1 : -1);
    const size = i % 2 ? 0.11 : 0.17;
    green.push(flame(sun.clone().addScaledVector(out, 0.19), along, out, size, size * 0.46, i % 2 ? FIN : CLOUD, 0.03));
    if (!(i % 2)) gilt.push(taper([sun.clone().addScaledVector(out, 0.19), sun.clone().addScaledVector(out, 0.29)], 0.014, 0.003, GOLD_DEEP, 5, 3));
  }
  green.push(tint(new THREE.TorusGeometry(0.19, 0.035, 8, 48).rotateY(Math.PI / 2).translate(0, sun.y, 0), CLOUD));
  g.add(new THREE.Mesh(merge(green), glaze), new THREE.Mesh(merge(gilt), gold));
  return g;
}

// curled cloud that finishes each end of the ridge
function curl() {
  const parts = [];
  parts.push(taper([v3(0, 0.02, -0.3), v3(0, 0.06, 0.02), v3(0, 0.2, 0.2), v3(0, 0.4, 0.2), v3(0, 0.46, 0.04), v3(0, 0.35, -0.05), v3(0, 0.28, 0.04), v3(0, 0.33, 0.09)], 0.085, 0.015, CLOUD, 10, 44));
  for (const [y, z, dy, dz, s] of [[0.14, 0.17, 0.2, 1, 0.22], [0.33, 0.24, 0.75, 0.8, 0.2], [0.47, 0.12, 1, 0.2, 0.17], [0.07, 0.05, -0.05, 1, 0.2]]) {
    parts.push(flame(v3(0, y, z), v3(0, 1, -dy), v3(0, dy, dz), s, s * 0.5, CLOUD, 0.05));
  }
  return merge(parts);
}

// the whole crest, centred on (x, y, z) where y is the top of the ridge beam.
// The ridge runs along z; `ridge` is its length, `k` the size of the figures.
export function ridgeCrest(x, y, z, k, ridge) {
  const crest = new THREE.Group();
  crest.position.set(x, y, z);
  const [green, gilt] = dragon();
  const end = curl();
  for (const s of [-1, 1]) {
    const one = new THREE.Group();
    one.add(new THREE.Mesh(green, glaze), new THREE.Mesh(gilt, gold));
    one.rotation.y = s > 0 ? 0 : Math.PI;
    one.position.z = s * 0.56 * k;
    one.scale.setScalar(k);
    const tip = new THREE.Mesh(end, glaze);
    tip.position.z = s * (ridge / 2);
    tip.rotation.y = s > 0 ? 0 : Math.PI;
    tip.scale.setScalar(k * 1.1);
    crest.add(one, tip);
  }
  const centre = pearl();
  centre.scale.setScalar(k);
  crest.add(centre);
  crest.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  // seen from the drone they are a few pixels, so they are not drawn at all
  const near = new THREE.LOD();
  near.position.copy(crest.position);
  crest.position.set(0, 0, 0);
  near.addLevel(crest, 0);
  near.addLevel(new THREE.Group(), 190);
  return near;
}
