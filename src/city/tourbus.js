// Ho Chi Minh City's red open-top sightseeing bus, after the user's picture:
// painted bronze drum, Bến Thành clock tower, lotus and skyline on the sides,
// glass rails round the top deck. The phone number and web address are left off.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, box, rod, paint, solid, canvasTexture, rng } from './kit.js';
import { soft } from './shape3d.js';
import { wheel, gloss, glass, metal, headlight, taillight } from './cars.js';
import { cabinGlass, seat, person, wheelOf } from './cabinglass.js';

export const DECK_FLOOR = 2.75;
export const DECK_SEATS = [];
for (let z = -4.6; z <= 2.6; z += 1.03) for (const x of [-0.76, -0.3, 0.3, 0.76]) DECK_SEATS.push([x, z]);
export const GUIDE_SPOT = [0.45, 3.85]; // standing at the front of the top deck

const HALF = 1.25, FRONT = 5.9, BACK = -5.9, FRONT_AXLE = 3.75, REAR_AXLE = -2.9, R = 0.55;
const RED = 0xf0281c, DARK = 0x14161a, CHROME = 0xd5dae0;

// the side outline as [z, y]: rounded nose, low sides on top, a high tail
const OUTLINE = [
  [BACK, 0.62], [BACK + 0.12, 0.46], [REAR_AXLE - 0.7, 0.46], [FRONT_AXLE + 0.7, 0.46], [FRONT - 0.25, 0.46], [FRONT, 0.7],
  [FRONT + 0.04, 1.35], [FRONT - 0.08, 2.35], [FRONT - 0.35, 3.08], [FRONT - 1.0, 3.72], [FRONT - 1.4, 3.85], [FRONT - 1.75, 3.32],
  [-3.9, 3.3], [-4.7, 3.55], [-5.25, 3.9], [BACK + 0.05, 3.9], [BACK, 3.6],
];

function sideShape() {
  const s = new THREE.Shape();
  s.moveTo(OUTLINE[0][0], OUTLINE[0][1]);
  for (const [z, y] of OUTLINE.slice(1)) s.lineTo(z, y);
  return s;
}

// ---- the paintwork ----
const ART = { z0: -6, z1: 6, y0: 0.3, y1: 4.1, w: 3072, h: 1024 };
function livery(frontLeft) {
  const random = rng(31);
  return canvasTexture(ART.w, ART.h, (c, w, h) => {
    const X = (z) => ((frontLeft ? ART.z1 - z : z - ART.z0) / 12) * w;
    const Y = (y) => ((ART.y1 - y) / (ART.y1 - ART.y0)) * h;
    const M = w / 12; // pixels per metre
    const back = frontLeft ? 1 : -1; // which way on the picture is the rear

    c.fillStyle = '#e3241a';
    c.fillRect(0, 0, w, h);

    // bronze drum: rings of gold patterns round a many-pointed star
    const cx = X(-3.7), cy = Y(2.35);
    const glow = c.createRadialGradient(cx, cy, 0, cx, cy, 2.6 * M);
    glow.addColorStop(0, '#f2560f');
    glow.addColorStop(1, '#e3241a');
    c.fillStyle = glow;
    c.fillRect(cx - 2.8 * M, 0, 5.6 * M, h);
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = c.fillStyle = '#ffc23a';
    const circle = (r, width) => { c.lineWidth = width; c.beginPath(); c.arc(0, 0, r * M, 0, 7); c.stroke(); };
    c.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2, r = (i % 2 ? 0.2 : 0.58) * M;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    for (const r of [0.64, 0.72, 0.98, 1.06, 1.46, 1.54, 1.86, 2.1]) circle(r, r > 1.4 ? 5 : 7);
    const ring = (r, count, draw) => {
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i / count) * Math.PI * 2);
        c.translate(0, -r * M);
        draw(i);
        c.restore();
      }
    };
    const dot = (size) => () => { c.beginPath(); c.arc(0, 0, size, 0, 7); c.fill(); };
    ring(0.85, 40, () => { c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.stroke(); dot(4)(); });
    ring(1.14, 90, dot(5));
    // flying birds with long beaks
    ring(1.3, 18, () => {
      c.beginPath();
      c.moveTo(-34, 4); c.lineTo(-6, -6); c.lineTo(-14, -26); c.lineTo(6, -6); c.lineTo(22, -8); c.lineTo(44, -2); c.lineTo(20, 2); c.lineTo(2, 12); c.lineTo(-10, 6);
      c.fill();
    });
    ring(1.66, 64, () => { c.beginPath(); c.moveTo(-14, 16); c.lineTo(0, -18); c.lineTo(14, 16); c.fill(); });
    ring(1.98, 34, (i) => { // dancers and boats
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, 22); c.lineTo(0, -8); c.moveTo(-18, i % 2 ? -20 : 6); c.lineTo(0, 0); c.lineTo(18, -18); c.moveTo(-12, 28); c.lineTo(0, 16); c.lineTo(12, 28);
      c.stroke();
      c.beginPath(); c.arc(0, -18, 8, 0, 7); c.fill();
    });
    ring(2.2, 120, () => c.fillRect(-4, -10, 8, 20));
    c.restore();

    // big lotus behind the middle
    const lx = X(0.2), ly = Y(0.55);
    for (const [turn, long, wide, colour] of [[-1.25, 1.2, 0.3, '#ff3d6e'], [1.25, 1.2, 0.3, '#ff3d6e'], [-0.78, 1.45, 0.34, '#ff6a3c'], [0.78, 1.45, 0.34, '#ff6a3c'], [-0.34, 1.6, 0.36, '#ff8a2a'], [0.34, 1.6, 0.36, '#ff8a2a'], [0, 1.72, 0.4, '#ffa51e']]) {
      c.save();
      c.translate(lx, ly);
      c.rotate(turn);
      const g = c.createLinearGradient(0, 0, 0, -long * M);
      g.addColorStop(0, '#ffb020');
      g.addColorStop(1, colour);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-wide * M * 1.3, -long * M * 0.45, -wide * M * 0.5, -long * M * 0.85, 0, -long * M);
      c.bezierCurveTo(wide * M * 0.5, -long * M * 0.85, wide * M * 1.3, -long * M * 0.45, 0, 0);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.lineWidth = 4;
      c.stroke();
      c.restore();
    }

    // sweeping ribbons under the front
    for (const [lift, width, colour] of [[0, 60, '#ffd21e'], [-0.2, 30, '#ffffff'], [-0.42, 44, '#ff4f8e']]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(X(5.95), Y(1.75 + lift));
      c.bezierCurveTo(X(4.9), Y(0.75 + lift), X(3.2), Y(0.45 + lift), X(1.4), Y(0.5 + lift * 0.3));
      c.stroke();
    }

    // a fan of city towers round the front wheel
    c.save();
    c.translate(X(FRONT_AXLE), Y(R));
    for (let i = 0; i < 34; i++) {
      const a = -1.45 + (i / 33) * 2.9, tall = (0.35 + random() * 0.6) * M, wide = (0.09 + random() * 0.09) * M;
      c.save();
      c.rotate(a);
      c.translate(0, -0.66 * M);
      c.fillStyle = ['#ffffff', '#e6eef6', '#cfe0ee', '#f4f4f4'][i % 4];
      c.fillRect(-wide / 2, -tall, wide, tall);
      if (i % 5 === 0) c.fillRect(-3, -tall - 40, 6, 40);
      c.fillStyle = ['#3a78b8', '#c0392b', '#2f8f6a', '#5a6b7c'][(i * 3) % 4];
      for (let y = -tall + 8; y < -6; y += 14) for (let x = -wide / 2 + 5; x < wide / 2 - 5; x += 10) c.fillRect(x, y, 5, 8);
      c.restore();
    }
    c.restore();

    // Bến Thành market with its clock tower, at the back
    const mx = X(-4.75);
    const block = (dz, y, wide, tall, fill) => { c.fillStyle = fill; c.fillRect(mx + dz * M * back - (wide * M) / 2, Y(y + tall), wide * M, tall * M); };
    const roofRed = '#c0432c', wall = '#f7f3ea', shade = '#9fb4cc';
    block(0, 0.4, 2.3, 0.75, wall);
    block(0, 1.15, 2.45, 0.1, roofRed);
    block(0, 1.25, 1.05, 0.9, wall);
    block(0, 2.15, 1.2, 0.08, shade);
    block(0, 2.23, 0.8, 0.28, wall);
    block(0, 2.51, 0.95, 0.07, roofRed);
    block(0, 2.58, 0.1, 0.22, wall);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#34495e';
    c.lineWidth = 8;
    c.beginPath(); c.arc(mx, Y(1.72), 0.24 * M, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(mx, Y(1.88)); c.lineTo(mx, Y(1.72)); c.lineTo(mx + 30, Y(1.65)); c.stroke();
    c.fillStyle = '#5a7ea6';
    for (const dz of [-0.85, -0.45, 0.45, 0.85]) {
      c.beginPath(); c.arc(mx + dz * M, Y(0.78), 0.12 * M, Math.PI, 0); c.fill();
      c.fillRect(mx + dz * M - 0.12 * M, Y(0.78), 0.24 * M, 0.34 * M);
    }
    c.beginPath(); c.arc(mx, Y(0.72), 0.24 * M, Math.PI, 0); c.fill();
    c.fillRect(mx - 0.24 * M, Y(0.72), 0.48 * M, 0.32 * M);

    // little landmarks beside the name
    for (let i = 0; i < 8; i++) {
      const x = X(4.4 - i * 0.12), tall = 18 + ((i * 47) % 70);
      c.fillStyle = ['#ffffff', '#ffd23c', '#7fd07a', '#8fd0ff'][i % 4];
      if (i % 5 === 2) { c.beginPath(); c.arc(x, Y(2.5) - tall, 17, 0, 7); c.fill(); c.fillRect(x - 3, Y(2.5) - tall, 6, tall); }
      else c.fillRect(x - 10, Y(2.5) - tall, 20, tall);
    }

    // lettering
    c.textBaseline = 'alphabetic';
    c.textAlign = 'center';
    const write = (text, z, y, size, fill, weight = 800) => {
      c.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
      c.lineJoin = 'round';
      c.lineWidth = size * 0.12;
      c.strokeStyle = '#b5160e';
      c.strokeText(text, X(z), Y(y));
      c.fillStyle = fill;
      c.fillText(text, X(z), Y(y));
    };
    write('HO CHI MINH', 1.7, 2.62, 126, '#ffffff');
    write('City SIGHTSEEING', -1.75, 2.64, 88, '#ffd51e');
    write('Hop on · Hop off city tour', 0.3, 2.41, 54, '#ffffff', 600);
    write('HOP ON - HOP OFF', 0.2, 0.9, 132, '#ffffff');
  }, { repeat: false });
}

// one painted side: the outline itself, with the picture laid on by position
function sidePanel(s) {
  const g = new THREE.ShapeGeometry(sideShape());
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), y = p.getY(i);
    const u = (z - ART.z0) / 12;
    uv.setXY(i, s > 0 ? 1 - u : u, (y - ART.y0) / (ART.y1 - ART.y0));
    p.setXYZ(i, s * (HALF + 0.004), y, z);
  }
  if (s > 0) g.index.array.reverse();
  g.computeVertexNormals();
  return g;
}

// a flat shape on the side, given as [z, y] points
function onSide(points, s, out, color) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ShapeGeometry(shape);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, s * (HALF + out), p.getY(i), p.getX(i));
  if (s > 0) g.index.array.reverse();
  g.computeVertexNormals();
  return paint(g, color);
}

// a band across the front or back that follows the outline, e.g. the windscreen
function across(points, width, color, out = 0) {
  const pos = [], idx = [], n = 20;
  points.forEach(([z, y]) => {
    for (let j = 0; j <= n; j++) {
      const u = (j / n) * 2 - 1;
      pos.push(u * width, y, z + out - Math.pow(Math.abs(u), 4) * 0.12 * Math.sign(z));
    }
  });
  for (let i = 0; i < points.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j, b = a + n + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return paint(g, color);
}

// the lower deck through its windows: the driver, rows of blue seats, a few passengers
const LOWER = cabinGlass(glass, 'Tour', [...person(0.62, 1.62, 4.6, 0xf2f2ee), ...wheelOf(0.62, 1.6, 5.2), ...[3.2, 1.0, -0.1, -1.2, -2.2].flatMap((z) => [-0.78, 0.78].map((x) => [x, 1.55, z, 0.42, 0.42, 0.1, 0x3f6fb0])), ...person(0.8, 1.6, 1.0, 0xe0c070), ...person(-0.8, 1.6, -1.2, 0xc86a5a), ...person(0.75, 1.6, -2.2, 0x7fa86a)], 0.6);
export function doubleDecker() {
  const painted = [], windows = [], trim = [], shine = [];
  // front, back and underside follow the outline; the top deck stays open
  painted.push(across([[FRONT - 0.25, 0.46], [FRONT, 0.7], [FRONT + 0.04, 1.35], [FRONT - 0.08, 2.35], [FRONT - 0.35, 3.08], [FRONT - 1.0, 3.72], [FRONT - 1.4, 3.85]], HALF, RED));
  painted.push(across([[BACK + 0.12, 0.46], [BACK, 0.62], [BACK, 3.6], [BACK + 0.05, 3.9]], HALF, RED));
  painted.push(box(HALF * 2, 0.12, 11.4, RED, 0, DECK_FLOOR - 0.08, -0.1));
  trim.push(box(HALF * 2 - 0.1, 0.02, 10.4, 0x4a4f57, 0, DECK_FLOOR, -0.55), box(HALF * 2 - 0.2, 0.1, 11.5, DARK, 0, 0.52, 0));

  // windscreens and rear window
  windows.push(across([[FRONT + 0.05, 1.12], [FRONT + 0.05, 1.5], [FRONT - 0.02, 2.0], [FRONT - 0.1, 2.38]], HALF - 0.09, 0x2b3a45, 0.02));
  windows.push(across([[FRONT - 0.36, 3.08], [FRONT - 0.66, 3.42], [FRONT - 1.0, 3.72]], HALF - 0.13, 0x2b3a45, 0.025));
  windows.push(across([[BACK, 1.7], [BACK, 2.45]], HALF - 0.2, 0x2b3a45, -0.015));
  trim.push(across([[FRONT - 0.09, 2.38], [FRONT - 0.2, 2.72]], HALF - 0.1, DARK, 0.02), box(1.35, 0.11, 0.02, 0xffb028, 0, 2.55, FRONT - 0.11, 0, -0.35));

  for (const s of [-1, 1]) {
    // black sweep of the front windows and the lower window band
    trim.push(onSide([[FRONT - 0.02, 1.15], [4.85, 1.15], [4.5, 2.2], [FRONT - 1.05, 3.05], [FRONT - 0.4, 3.02], [FRONT - 0.1, 2.3]], s, 0.012, DARK));
    trim.push(onSide([[-2.5, 1.28], [4.55, 1.28], [4.3, 2.3], [-2.5, 2.3]], s, 0.012, DARK));
    windows.push(onSide([[5.8, 1.25], [4.98, 1.25], [4.68, 2.15], [5.72, 2.15]], s, 0.02, 0x31424e));
    windows.push(onSide([[FRONT - 0.35, 2.92], [FRONT - 0.98, 2.96], [4.75, 2.4], [FRONT - 0.22, 2.5]], s, 0.02, 0x31424e));
    for (let z = -2.4; z < 3.7; z += 1.35) {
      windows.push(onSide([[z + 0.05, 1.36], [z + 1.28, 1.36], [z + 1.28, 2.22], [z + 0.05, 2.22]], s, 0.02, 0x31424e));
      shine.push(box(0.015, 0.025, 1.2, CHROME, s * (HALF + 0.025), 1.95, z + 0.66));
    }
    // wheel arches and wheels
    for (const axle of [FRONT_AXLE, REAR_AXLE]) {
      const arch = [];
      for (let i = 0; i <= 28; i++) arch.push([axle + Math.cos((i / 28) * Math.PI) * (R + 0.12), R + Math.sin((i / 28) * Math.PI) * (R + 0.12)]);
      trim.push(onSide(arch, s, 0.014, DARK), ...wheel(s * (HALF - 0.1), R, axle, R, 0.34));
      shine.push(paint(new THREE.TorusGeometry(R + 0.13, 0.022, 8, 48, Math.PI).rotateY(Math.PI / 2).translate(s * (HALF + 0.02), R, axle), CHROME));
    }
    // red coping along the low wall, then glass screen and a chrome rail
    const top = [[FRONT - 1.75, 3.32], [-3.9, 3.3], [-4.7, 3.55], [-5.25, 3.9]];
    for (let i = 0; i < top.length - 1; i++) painted.push(rod(v3(s * HALF, top[i][1], top[i][0]), v3(s * HALF, top[i + 1][1], top[i + 1][0]), 0.06, 0.06, RED, 12));
    shine.push(rod(v3(s * (HALF - 0.03), 3.72, FRONT - 1.55), v3(s * (HALF - 0.03), 3.72, -4.85), 0.03, 0.03, CHROME, 12));
    for (let z = FRONT - 1.75; z > -4.5; z -= 1.15) shine.push(rod(v3(s * (HALF - 0.03), 3.3, z), v3(s * (HALF - 0.03), 3.72, z), 0.018, 0.018, CHROME, 8));
    // the big drooping mirrors
    trim.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(s * 1.15, 2.55, FRONT - 0.25), v3(s * 1.48, 2.6, FRONT + 0.2), v3(s * 1.52, 2.25, FRONT + 0.34)]), 24, 0.04, 10), DARK), soft(0.14, 0.48, 0.18, 0.06, DARK, s * 1.52, 2.04, FRONT + 0.35));
    shine.push(box(0.11, 0.4, 0.006, 0xbfd2e2, s * 1.52, 2.04, FRONT + 0.258));
  }
  // the door, on the kerb side
  for (const z of [1.55, 2.3]) {
    trim.push(onSide([[z, 0.52], [z + 0.74, 0.52], [z + 0.74, 2.28], [z, 2.28]], -1, 0.026, DARK));
    windows.push(onSide([[z + 0.07, 0.68], [z + 0.67, 0.68], [z + 0.67, 2.18], [z + 0.07, 2.18]], -1, 0.032, 0x31424e));
  }

  // bumpers, grille, plates, wipers
  trim.push(soft(2.42, 0.3, 0.2, 0.09, 0x24272c, 0, 0.6, FRONT - 0.04), soft(2.42, 0.3, 0.2, 0.09, 0x24272c, 0, 0.6, BACK + 0.02), soft(0.9, 0.18, 0.05, 0.02, DARK, 0, 0.92, FRONT + 0.03));
  for (let i = 0; i < 3; i++) shine.push(box(0.8, 0.014, 0.012, CHROME, 0, 0.87 + i * 0.05, FRONT + 0.062));
  for (const z of [FRONT + 0.1, BACK - 0.1]) trim.push(box(0.44, 0.14, 0.015, 0xf6f6f2, 0, 0.62, z), box(0.32, 0.036, 0.004, DARK, 0, 0.62, z + Math.sign(z) * 0.01));
  for (const x of [-0.5, 0.35]) trim.push(rod(v3(x, 1.18, FRONT + 0.11), v3(x + 0.5, 1.9, FRONT + 0.06), 0.014, 0.012, DARK, 6));
  // top deck seats
  for (const [x, z] of DECK_SEATS) {
    trim.push(soft(0.4, 0.09, 0.42, 0.04, 0x23457a, x, DECK_FLOOR + 0.39, z), soft(0.4, 0.52, 0.08, 0.04, 0x23457a, x, DECK_FLOOR + 0.67, z - 0.25, -0.08));
    shine.push(rod(v3(x, DECK_FLOOR, z - 0.1), v3(x, DECK_FLOOR + 0.35, z - 0.1), 0.025, 0.025, CHROME, 8));
  }

  const lamps = [], tails = [];
  for (const s of [-1, 1]) {
    lamps.push(new THREE.SphereGeometry(1, 28, 16).scale(0.24, 0.1, 0.07).rotateZ(s * 0.18).translate(s * 0.86, 0.94, FRONT - 0.02));
    tails.push(new THREE.SphereGeometry(1, 24, 16).scale(0.09, 0.24, 0.06).translate(s * 0.98, 1.2, BACK - 0.01));
  }

  const screen = new THREE.MeshStandardMaterial({ color: 0xbfe4ff, roughness: 0.03, metalness: 0.4, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 2 });
  const panes = [-1, 1].map((s) => new THREE.PlaneGeometry(8.6, 0.38).rotateY(Math.PI / 2).translate(s * (HALF - 0.03), 3.52, -0.3));

  return [
    { geo: mergeGeometries(painted), mat: gloss },
    { geo: mergeGeometries(windows), mat: LOWER },
    { geo: mergeGeometries(trim), mat: solid },
    { geo: mergeGeometries(shine), mat: metal },
    { geo: mergeGeometries(lamps), mat: headlight },
    { geo: mergeGeometries(tails), mat: taillight },
    // the paint lights itself a little, so it stays bright on the shaded side
    ...[-1, 1].map((s) => {
      const map = livery(s > 0);
      return { geo: sidePanel(s), mat: new THREE.MeshPhysicalMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.32, roughness: 0.35, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05 }) };
    }),
    { geo: mergeGeometries(panes), mat: screen },
  ];
}
