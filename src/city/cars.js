// Polished cars: smooth curved bodies with real wheel arches, a glass cabin
// with painted pillars, alloy wheels, lamps, mirrors, handles and door lines.
import { weather } from './materials.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, cyl, rod, paint, solid } from './kit.js';
import { soft } from './shape3d.js';

const W = 0xffffff, DARK = 0x15171a, RUBBER = 0x17181a, CHROME = 0xd5dae0, ALLOY = 0xb9c0c8;
// car paint: clear-coated, with road dirt thrown up the lower body and slightly uneven gloss
export const gloss = weather(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide }), 'carpaint', { grime: 0.55, mottle: 0.15, rough: 0.06 });
export const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.03, metalness: 0.85, envMapIntensity: 1.9, side: THREE.DoubleSide });
export const metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.92 });
export const headlight = new THREE.MeshStandardMaterial({ color: 0xf2f8ff, emissive: 0xaab4c0, emissiveIntensity: 0.55, roughness: 0.05, metalness: 0.5 });
export const taillight = new THREE.MeshStandardMaterial({ color: 0xe0241c, emissive: 0x8a0c08, emissiveIntensity: 0.8, roughness: 0.15 });

// a tyre with a rounded wall, a dished alloy rim and five twin spokes
export function wheel(x, y, z, r = 0.34, width = 0.22) {
  const side = Math.sign(x) || 1, half = width / 2;
  const profile = [[r * 0.64, -half * 0.8], [r * 0.82, -half], [r * 0.95, -half * 0.88], [r, -half * 0.55], [r * 0.98, -half * 0.42], [r, -half * 0.3], [r, half * 0.3], [r * 0.98, half * 0.42], [r, half * 0.55], [r * 0.95, half * 0.88], [r * 0.82, half], [r * 0.64, half * 0.8]];
  const tyre = new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a, b)), 40).rotateZ(Math.PI / 2).translate(x, y, z);
  const face = x + side * half * 0.72;
  const ring = (radius, tube, color, at) => paint(new THREE.TorusGeometry(radius, tube, 8, 40).rotateY(Math.PI / 2).translate(at, y, z), color);
  const list = [
    paint(tyre, RUBBER),
    cyl(r * 0.62, r * 0.62, width * 0.4, 0x3b3f45, x, y, z, 32, 0, Math.PI / 2),
    ring(r * 0.62, r * 0.045, ALLOY, face),
    cyl(r * 0.2, r * 0.17, width * 0.16, ALLOY, face, y, z, 20, 0, Math.PI / 2),
    cyl(r * 0.07, r * 0.07, width * 0.04, DARK, face + side * width * 0.09, y, z, 12, 0, Math.PI / 2),
  ];
  for (let i = 0; i < 5; i++) {
    for (const lean of [-0.16, 0.16]) {
      const a = (i / 5) * Math.PI * 2, b = a + lean;
      list.push(rod(v3(face, y + Math.cos(a) * r * 0.16, z + Math.sin(a) * r * 0.16), v3(face - side * 0.012, y + Math.cos(b) * r * 0.6, z + Math.sin(b) * r * 0.6), r * 0.055, r * 0.04, ALLOY, 8));
    }
  }
  return list;
}

// straight lines between [z, value] points, eased at each point
function along(points, z) {
  let i = 0;
  while (i < points.length - 2 && z > points[i + 1][0]) i++;
  const [z0, a] = points[i], [z1, b] = points[i + 1];
  const k = THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1);
  return THREE.MathUtils.lerp(a, b, k * 0.6 + k * k * (3 - 2 * k) * 0.4);
}

// a skin stretched over cross-sections: at(i, j) gives a point; keep(i, j) picks faces
function skin(rows, cols, at, color, keep = () => true) {
  const pos = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) pos.push(...at(i, j));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (!keep(i, j)) continue;
      const a = i * (cols + 1) + j, b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals(); // shared points give a smooth shine
  return paint(g, color);
}

const R = 0.35, AXLE = 1.4, LENGTH = 2.28;

function passengerCar(suv) {
  const belt = suv
    ? [[-2.28, 0.9], [-2.0, 1.1], [-1.0, 1.1], [0.9, 1.06], [1.5, 0.95], [2.1, 0.84], [2.28, 0.66]]
    : [[-2.28, 0.82], [-2.05, 1.02], [-1.4, 1.03], [0.2, 0.98], [1.2, 0.93], [2.0, 0.8], [2.28, 0.62]];
  const roof = suv
    ? [[-2.1, 1.1], [-1.9, 1.66], [-1.0, 1.76], [0.1, 1.74], [0.55, 1.62], [1.3, 1.02]]
    : [[-1.68, 1.02], [-0.95, 1.4], [-0.45, 1.48], [0.15, 1.47], [0.5, 1.36], [1.28, 0.95]];
  const widthAt = (z) => 0.92 * (1 - 0.13 * Math.pow(Math.abs(z) / LENGTH, 6));

  // half of a cross-section from the floor round to the middle of the hood
  const section = (z) => {
    const w = widthAt(z), top = along(belt, z);
    const end = THREE.MathUtils.clamp((Math.abs(z) - (LENGTH - 0.2)) / 0.2, 0, 1);
    const shrink = Math.sqrt(1 - end * end * 0.82);
    const curve = new THREE.SplineCurve([[0, 0.3], [w * 0.8, 0.3], [w * 0.97, 0.38], [w, 0.58], [w * 0.985, top - 0.16], [w * 0.95, top - 0.04], [w * 0.82, top], [w * 0.45, top + 0.035], [0, top + 0.045]].map(([a, b]) => new THREE.Vector2(a, b)));
    const arch = [AXLE, -AXLE].reduce((m, a) => (Math.abs(z - a) < R + 0.07 ? R + Math.sqrt((R + 0.07) ** 2 - (z - a) ** 2) : m), 0);
    const mid = (0.3 + top) / 2;
    return curve.getSpacedPoints(26).map((p) => {
      let { x, y } = p;
      if (x > w * 0.5 && y < arch) y = arch; // cut the wheel arch
      return [x * shrink, mid + (y - mid) * (1 - end * 0.35)];
    });
  };
  const ROWS = 110;
  const zs = Array.from({ length: ROWS + 1 }, (_, i) => -Math.cos((i / ROWS) * Math.PI) * LENGTH);
  const sections = zs.map(section);
  const painted = [], windows = [], trim = [], shine = [];
  for (const s of [-1, 1]) painted.push(skin(ROWS, 26, (i, j) => [s * sections[i][j][0], sections[i][j][1], zs[i]], W));
  // close both ends
  for (const i of [0, ROWS]) {
    const mid = (0.3 + along(belt, zs[i])) / 2;
    for (const s of [-1, 1]) painted.push(skin(26, 1, (j, k) => (k ? [0, mid, zs[i]] : [s * sections[i][j][0], sections[i][j][1], zs[i]]), W));
  }

  // ---- the cabin ----
  const z0 = roof[0][0], z1 = roof.at(-1)[0];
  const CR = 80, CC = 16;
  const cz = (i) => z0 + ((z1 - z0) * i) / CR;
  const cabin = (z, j) => {
    const base = along(belt, z) - 0.02, top = Math.max(base + 0.03, along(roof, z)), w = widthAt(z) * 0.9, h = top - base;
    const t = j / CC;
    // side glass leans inward, then rounds over into the roof
    const pts = new THREE.SplineCurve([[w, base], [w * 0.94, base + h * 0.45], [w * 0.84, base + h * 0.82], [w * 0.72, base + h * 0.97], [w * 0.4, top + 0.02], [0, top + 0.03]].map(([a, b]) => new THREE.Vector2(a, b)));
    const p = pts.getPoint(t);
    return [p.x, p.y];
  };
  const roofFront = suv ? 0.3 : 0.2, roofRear = suv ? -1.82 : -0.9;
  const pillar = (z) => Math.abs(z + 0.2) < 0.065 || (suv && Math.abs(z + 1.2) < 0.06) || z < roofRear + 0.14 && z > roofRear - 0.1;
  const isGlass = (i, j) => {
    const z = cz(i + 0.5), slope = z > roofFront || z < roofRear;
    if (slope) return j !== 9 && j !== 10 && i > 1 && i < CR - 2; // windscreens, framed by the corner pillar
    return j > 0 && j < 9 && !pillar(z);
  };
  for (const s of [-1, 1]) {
    const point = (i, j) => { const [x, y] = cabin(cz(i), j); return [s * x, y, cz(i)]; };
    painted.push(skin(CR, CC, point, W, (i, j) => !isGlass(i, j)));
    windows.push(skin(CR, CC, point, 0x4a6a86, isGlass));
    // chrome strip under the windows, door lines and handles
    const line = (points, radius, color) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, radius, 6), color);
    shine.push(line(Array.from({ length: 24 }, (_, i) => { const z = z0 + 0.1 + (i / 23) * (z1 - z0 - 0.2); return v3(s * widthAt(z) * 0.915, along(belt, z) + 0.005, z); }), 0.011, CHROME));
    for (const z of [0.92, -0.2, -1.12]) {
      const sec = section(z).slice(7, 21).map(([x, y]) => v3(s * (x + 0.002), y, z));
      trim.push(line(sec, 0.006, DARK));
    }
    for (const z of [0.14, -0.88]) shine.push(soft(0.035, 0.032, 0.16, 0.014, CHROME, s * widthAt(z) * 1.003, along(belt, z) - 0.17, z));
    trim.push(soft(0.06, 0.11, 1.9, 0.025, 0x24272c, s * 0.885, 0.36, 0));
    // mirrors
    painted.push(soft(0.2, 0.13, 0.13, 0.055, W, s * 1.01, along(belt, 1.02) + 0.13, 1.02));
    trim.push(rod(v3(s * 0.84, along(belt, 1.05) + 0.04, 1.05), v3(s * 0.96, along(belt, 1.02) + 0.1, 1.02), 0.025, 0.02, DARK, 8));
    shine.push(box(0.15, 0.09, 0.006, 0xbfd2e2, s * 1.01, along(belt, 1.02) + 0.13, 0.953));
    // black flare round each arch
    for (const a of [AXLE, -AXLE]) trim.push(paint(new THREE.TorusGeometry(R + 0.075, 0.022, 8, 36, Math.PI).rotateY(Math.PI / 2).translate(s * widthAt(a) * 0.985, R, a), 0x222529));
    trim.push(...wheel(s * 0.83, R, AXLE, R, 0.23), ...wheel(s * 0.83, R, -AXLE, R, 0.23));
  }
  // wipers
  for (const x of [-0.35, 0.3]) trim.push(rod(v3(x, along(belt, 1.24) + 0.04, 1.25), v3(x + 0.42, along(roof, 1.05) + 0.045, 1.07), 0.01, 0.008, DARK, 6));
  // grille, bumpers, plates
  trim.push(soft(0.82, 0.17, 0.07, 0.03, DARK, 0, 0.58, LENGTH - 0.03), soft(1.2, 0.11, 0.1, 0.04, 0x202327, 0, 0.38, LENGTH - 0.08), soft(1.3, 0.14, 0.1, 0.04, 0x202327, 0, 0.42, -LENGTH + 0.07));
  for (let i = 0; i < 4; i++) shine.push(box(0.74 - i * 0.03, 0.012, 0.012, CHROME, 0, 0.525 + i * 0.037, LENGTH + 0.008));
  shine.push(paint(new THREE.TorusGeometry(0.055, 0.012, 8, 28).translate(0, 0.72, LENGTH - 0.005), CHROME));
  for (const z of [LENGTH + 0.02, -LENGTH - 0.02]) trim.push(box(0.36, 0.115, 0.012, 0xf6f6f2, 0, z > 0 ? 0.43 : 0.62, z), box(0.26, 0.03, 0.004, DARK, 0, z > 0 ? 0.43 : 0.62, z + Math.sign(z) * 0.008));
  if (suv) for (const x of [-0.55, 0.55]) shine.push(rod(v3(x, 1.8, -1.5), v3(x, 1.8, 0.0), 0.022, 0.022, CHROME, 10), box(0.05, 0.07, 0.06, CHROME, x, 1.765, -1.45), box(0.05, 0.07, 0.06, CHROME, x, 1.765, -0.05));

  const lamps = [], tails = [];
  for (const s of [-1, 1]) {
    lamps.push(new THREE.SphereGeometry(1, 28, 16).scale(0.17, 0.043, 0.05).rotateZ(s * 0.14).rotateY(s * 0.3).translate(s * 0.56, 0.665, LENGTH - 0.115));
    tails.push(new THREE.SphereGeometry(1, 28, 16).scale(0.17, 0.065, 0.06).rotateY(-s * 0.25).translate(s * 0.6, 0.82, -LENGTH + 0.07));
  }
  return [
    { geo: mergeGeometries(painted), mat: gloss, tinted: true },
    { geo: mergeGeometries(windows), mat: glass },
    { geo: mergeGeometries(trim), mat: solid },
    { geo: mergeGeometries(shine), mat: metal },
    { geo: mergeGeometries(lamps), mat: headlight },
    { geo: mergeGeometries(tails), mat: taillight },
  ];
}
export const sedan = () => passengerCar(false);
export const suv = () => passengerCar(true);
