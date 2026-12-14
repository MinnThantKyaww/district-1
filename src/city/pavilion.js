// A little bell house: red lacquer columns, painted beams and brackets, a
// curved tiled roof, a bronze bell, hanging lanterns and two stone lamps.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, box, cyl, rod, mesh, paint, canvasTexture } from './kit.js';
import { orb } from './shape3d.js';
import { grain3d } from './textures.js';

export const PAVILION = { x: 9.2, z: 2.4, ry: -0.55, clear: 3.9 };

const random = rng(777);
const stone = grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'mossy_rock', 1.6, 0.32);
const lacquer = new THREE.MeshStandardMaterial({ color: 0xd41c0e, roughness: 0.22, metalness: 0.05, emissive: 0x3c0602 });
const gold = new THREE.MeshStandardMaterial({ color: 0xe0ac3c, roughness: 0.28, metalness: 0.85 });
const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, roughness: 0.3, metalness: 0.9 });
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const glaze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.1 });
const glow = new THREE.MeshStandardMaterial({ color: 0xffd58a, emissive: 0xffa63c, emissiveIntensity: 1.1, roughness: 0.6 });

const lathe = (points, seg = 64) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const at = (geometry, material, x, y, z, cast = true) => {
  const m = mesh(geometry, material, cast);
  m.position.set(x, y, z);
  return m;
};

// the flowers and gold borders painted along every beam
function beamArt() {
  return canvasTexture(2048, 192, (ctx, w, h) => {
    ctx.fillStyle = '#14346e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d8a63a';
    for (const y of [4, h - 14]) ctx.fillRect(0, y, w, 10);
    ctx.fillStyle = '#17705c';
    for (const y of [18, h - 36]) ctx.fillRect(0, y, w, 18);
    for (let x = 0; x < w; x += 512) {
      ctx.strokeStyle = '#f0c456';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + 90, h / 2);
      ctx.lineTo(x + 140, 44);
      ctx.lineTo(x + 400, 44);
      ctx.lineTo(x + 450, h / 2);
      ctx.lineTo(x + 400, h - 44);
      ctx.lineTo(x + 140, h - 44);
      ctx.closePath();
      ctx.fillStyle = '#8e1a14';
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const cx = x + 165 + i * 52, cy = h / 2 + (i % 2 ? 11 : -11);
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * Math.PI * 2;
          ctx.fillStyle = i % 2 ? '#f6d776' : '#ef8a6a';
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 10, 5, a, 0, 7);
          ctx.fill();
        }
        ctx.fillStyle = '#fff0c0';
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, 7);
        ctx.fill();
      }
      for (const r of [40, 26, 12]) {
        ctx.strokeStyle = r === 26 ? '#4fb89a' : '#f0c456';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(x, h / 2, r, 0, 7);
        ctx.stroke();
      }
    }
  });
}

// stone floor in two tiers, steps in front, a low carved rail round three sides
function platform(g) {
  const parts = [
    box(4.6, 0.7, 4.6, 0xb9ad98, 0, -0.1, 0), box(4.75, 0.12, 4.75, 0xd2c8b2, 0, 0.31, 0),
    box(4.8, 0.18, 4.8, 0xa59a86, 0, -0.3, 0),
  ];
  for (let i = 0; i < 4; i++) parts.push(box(1.8, 0.1, 0.34, i % 2 ? 0xc9bea8 : 0xd8ceb8, 0, 0.32 - i * 0.12, 2.5 + i * 0.3), box(1.8, 0.4, 0.32, 0xa89d89, 0, 0.06 - i * 0.12, 2.49 + i * 0.3));
  const posts = [];
  for (const s of [-1, 1]) for (let z = -2.2; z <= 2.2; z += 0.88) posts.push([s * 2.22, z]);
  for (let x = -1.32; x <= 1.32; x += 0.88) posts.push([x, -2.22]);
  for (const x of [-1.2, 1.2]) posts.push([x, 2.22]);
  for (const [x, z] of posts) {
    parts.push(box(0.14, 0.56, 0.14, 0xd8cfbc, x, 0.65, z), box(0.19, 0.05, 0.19, 0xe6ddca, x, 0.95, z), orb(0.075, 0.1, 0.075, 0xe6ddca, x, 1.06, z, 20));
  }
  for (const y of [0.56, 0.86]) {
    for (const s of [-1, 1]) parts.push(box(0.07, 0.07, 4.4, 0xcfc5b0, s * 2.22, y, 0), box(1.0, 0.07, 0.07, 0xcfc5b0, s * 1.72, y, 2.22));
    parts.push(box(4.4, 0.07, 0.07, 0xcfc5b0, 0, y, -2.22));
  }
  g.add(mesh(mergeGeometries(parts), stone));
}

const COL = 1.55, EAVE = 3.75;
function frame(g) {
  const column = new THREE.CylinderGeometry(0.15, 0.17, 3.05, 64);
  const foot = paint(lathe([[0, 0], [0.27, 0], [0.28, 0.05], [0.23, 0.09], [0.25, 0.14], [0.19, 0.2], [0, 0.2]]), 0xcfc5b0);
  const band = new THREE.TorusGeometry(0.163, 0.018, 12, 64).rotateX(Math.PI / 2);
  for (const x of [-COL, COL]) {
    for (const z of [-COL, COL]) {
      g.add(at(column, lacquer, x, 1.9, z), at(foot, stone, x, 0.37, z));
      for (const y of [0.62, 0.7, 3.0, 3.34]) g.add(at(band, gold, x, y, z, false));
    }
  }
  const art = beamArt();
  const face = new THREE.MeshStandardMaterial({ map: art, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6e1409, roughness: 0.5 });
  const beam = new THREE.BoxGeometry(COL * 2 + 0.7, 0.3, 0.2);
  const small = new THREE.BoxGeometry(COL * 2 + 0.2, 0.14, 0.12);
  for (let side = 0; side < 4; side++) {
    const turn = new THREE.Group();
    turn.rotation.y = (side * Math.PI) / 2;
    turn.add(at(beam, [wood, wood, wood, wood, face, face], 0, 3.2, COL), at(small, [wood, wood, wood, wood, face, face], 0, 2.82, COL));
    // brackets stacked up to carry the eaves
    const blocks = [];
    for (let x = -COL; x <= COL + 0.01; x += COL / 3) {
      blocks.push(box(0.16, 0.08, 0.2, 0x1c6b5a, x, 3.39, COL), box(0.32, 0.06, 0.1, 0xd8a63a, x, 3.46, COL));
      blocks.push(box(0.1, 0.07, 0.46, 0x1c4a8e, x, 3.52, COL + 0.1), box(0.15, 0.06, 0.12, 0xd8a63a, x, 3.585, COL + 0.32));
      blocks.push(box(0.42, 0.05, 0.09, 0x8e1a14, x, 3.585, COL));
      for (const s of [-0.17, 0.17]) blocks.push(box(0.07, 0.05, 0.12, 0xf0c456, x + s, 3.64, COL));
    }
    blocks.push(box(COL * 2 + 0.9, 0.12, 0.16, 0x8e1a14, 0, 3.7, COL), box(COL * 2 + 0.9, 0.03, 0.2, 0xd8a63a, 0, 3.775, COL));
    turn.add(mesh(mergeGeometries(blocks), painted));
    g.add(turn);
  }
}

// one face of the hip roof: u across (-1..1), v from eave (0) to the top (1)
const OUT = 2.75, TOP = 5.45;
function roofPoint(u, v, lift = 0) {
  const half = OUT * Math.pow(1 - v, 0.92) + 0.12;
  const corner = Math.pow(Math.abs(u), 3.5) * Math.pow(1 - v, 3);
  const y = EAVE + (TOP - EAVE) * Math.pow(v, 1.55) + corner * 0.55 + lift;
  const stretch = 1 + corner * 0.1;
  return v3(u * half * stretch, y, half * stretch);
}
function roof(g) {
  const skin = [];
  const pos = [], idx = [];
  const N = 48;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pos.push(...roofPoint((j / N) * 2 - 1, i / N).toArray());
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j, b = a + N + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  sheet.setIndex(idx);
  sheet.computeVertexNormals();
  skin.push(paint(sheet, 0x6e2412));
  // rows of round tiles running down the slope, with a gold cap at each end
  for (let x = -OUT + 0.1; x <= OUT - 0.05; x += 0.17) {
    const pts = [];
    const reach = 1 - Math.pow((Math.abs(x) + 0.02) / (OUT + 0.12), 1 / 0.92);
    if (reach < 0.04) continue;
    for (let i = 0; i <= 18; i++) {
      const v = (i / 18) * reach, half = OUT * Math.pow(1 - v, 0.92) + 0.12;
      pts.push(roofPoint(THREE.MathUtils.clamp(x / half, -1, 1), v, 0.03));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const colour = random.pick([0xb4481c, 0xa63e18, 0xc05422]);
    skin.push(paint(new THREE.TubeGeometry(curve, 36, 0.046, 10), colour));
    const cap = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 24).rotateX(Math.PI / 2).translate(pts[0].x, pts[0].y, pts[0].z + 0.01);
    skin.push(paint(cap, 0xe2ae3e));
  }
  // ridge beam up each corner, ending in an upward hook
  const hip = [];
  for (let i = 0; i <= 20; i++) hip.push(roofPoint(1, i / 20, 0.08));
  const tip = hip[0].clone();
  hip.unshift(tip.clone().add(v3(0.16, 0.09, 0.16)), tip.clone().add(v3(0.25, 0.3, 0.25)));
  hip.splice(0, 2, hip[1], hip[0]); // outermost point first
  skin.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hip), 60, 0.085, 14), 0x2f6b52));
  skin.push(orb(0.09, 0.09, 0.09, 0xe2ae3e, tip.x + 0.25, tip.y + 0.3, tip.z + 0.25, 24));
  const one = mergeGeometries(skin);
  for (let side = 0; side < 4; side++) {
    const m = mesh(one, glaze);
    m.rotation.y = (side * Math.PI) / 2;
    g.add(m);
  }
  const finial = lathe([[0, 0], [0.3, 0], [0.32, 0.08], [0.18, 0.14], [0.14, 0.22], [0.24, 0.34], [0.23, 0.45], [0.08, 0.56], [0.06, 0.62], [0.13, 0.7], [0.11, 0.79], [0.02, 0.98], [0, 1]]);
  g.add(at(finial, gold, 0, TOP - 0.05, 0));
  // dark ceiling with rafters
  const under = [box(4, 0.05, 4, 0x4a1008, 0, 3.8, 0)];
  for (let x = -1.8; x <= 1.8; x += 0.3) under.push(box(0.07, 0.07, 4, 0x1c4a8e, x, 3.75, 0));
  g.add(mesh(mergeGeometries(under), painted, false));
}

function bell(g) {
  const hang = new THREE.Group();
  hang.position.set(0, 3.72, 0);
  const body = lathe([
    [0, -0.55], [0.14, -0.56], [0.27, -0.64], [0.33, -0.8], [0.36, -1.05], [0.39, -1.3], [0.44, -1.5], [0.5, -1.6], [0.505, -1.65], [0.46, -1.66], [0.42, -1.58], [0.34, -1.2], [0.3, -0.85], [0, -0.62],
  ], 96);
  hang.add(mesh(body, bronze));
  for (const [r, y] of [[0.335, -0.82], [0.362, -1.05], [0.37, -1.11], [0.43, -1.47], [0.5, -1.61]]) {
    hang.add(at(new THREE.TorusGeometry(r, 0.014, 12, 96).rotateX(Math.PI / 2), gold, 0, y, 0, false));
  }
  const studs = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (const [r, y] of [[0.35, -0.92], [0.4, -1.35]]) studs.push(new THREE.SphereGeometry(0.022, 14, 10).translate(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  hang.add(mesh(mergeGeometries(studs), gold, false));
  hang.add(at(new THREE.TorusGeometry(0.09, 0.028, 14, 40), bronze, 0, -0.48, 0), at(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 12), bronze, 0, -0.2, 0));
  g.add(hang);
  // the wooden striker on two ropes
  const log = new THREE.Group();
  log.position.set(0.95, 3.72, 0);
  log.add(mesh(cyl(0.075, 0.075, 0.85, 0x9c2412, 0, -1.25, 0, 32, 0, Math.PI / 2), painted));
  for (const x of [-0.25, 0.25]) log.add(mesh(rod(v3(x, 0, 0), v3(x, -1.2, 0), 0.009, 0.009, 0xc9a56a), painted, false));
  g.add(log);
  return (t) => {
    hang.rotation.z = Math.sin(t * 1.3) * 0.018;
    log.rotation.z = Math.sin(t * 1.3 + 1.2) * 0.07;
  };
}

function hangingLanterns(g) {
  const silk = new THREE.MeshStandardMaterial({ color: 0xff5a14, emissive: 0xd8360a, emissiveIntensity: 0.75, roughness: 0.55 });
  const globe = new THREE.SphereGeometry(0.25, 96, 48);
  const p = globe.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), rib = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 9)), 0.5) + 0.045;
    p.setXYZ(i, p.getX(i) * rib, p.getY(i) * 0.82, p.getZ(i) * rib);
  }
  globe.computeVertexNormals();
  const capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.06, 40);
  const swing = [];
  for (const [x, z] of [[-2.15, 2.15], [2.15, 2.15], [-2.15, -2.15], [2.15, -2.15]]) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 3.95, z);
    lamp.add(at(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8), gold, 0, -0.25, 0, false));
    lamp.add(at(globe, silk, 0, -0.72, 0), at(capGeo, gold, 0, -0.51, 0), at(capGeo, gold, 0, -0.93, 0));
    const tassel = [];
    for (let i = 0; i < 40; i++) {
      const a = random() * 6.3, r = random() * 0.03;
      tassel.push(rod(v3(Math.cos(a) * r * 0.4, -1.03, Math.sin(a) * r * 0.4), v3(Math.cos(a) * r * 1.7, -1.38 - random() * 0.05, Math.sin(a) * r * 1.7), 0.004, 0.003, 0xd81c10, 4));
    }
    lamp.add(mesh(mergeGeometries(tassel), painted, false), at(new THREE.SphereGeometry(0.035, 20, 14), gold, 0, -1.01, 0, false));
    g.add(lamp);
    swing.push(lamp);
  }
  return (t) => swing.forEach((lamp, i) => (lamp.rotation.x = Math.sin(t * 1.1 + i * 1.7) * 0.05));
}

// the carved stone lamps either side of the steps
function stoneLamp(g, x, z, y) {
  const parts = [
    lathe([[0, 0], [0.32, 0], [0.33, 0.09], [0.24, 0.13], [0.26, 0.2], [0.17, 0.24], [0, 0.24]], 48),
    lathe([[0, 0.22], [0.13, 0.22], [0.16, 0.36], [0.1, 0.5], [0.09, 0.62], [0.14, 0.66], [0.1, 0.72], [0.15, 0.82], [0, 0.82]], 48),
    new THREE.CylinderGeometry(0.3, 0.2, 0.12, 8).translate(0, 0.87, 0),
    new THREE.CylinderGeometry(0.31, 0.31, 0.05, 8).translate(0, 0.955, 0),
    // the roof of the lamp, curving up at its edge
    lathe([[0, 1.31], [0.2, 1.31], [0.4, 1.34], [0.47, 1.42], [0.45, 1.44], [0.3, 1.44], [0.17, 1.52], [0.1, 1.6], [0, 1.62]], 8),
    new THREE.SphereGeometry(0.085, 24, 16).translate(0, 1.69, 0),
    new THREE.ConeGeometry(0.04, 0.09, 24).translate(0, 1.8, 0),
  ];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    parts.push(new THREE.BoxGeometry(0.07, 0.34, 0.07).translate(Math.cos(a) * 0.22, 1.145, Math.sin(a) * 0.22));
  }
  const lamp = mesh(mergeGeometries(parts.map((p) => paint(p, 0xd6ccb4))), stone);
  const light = mesh(new THREE.BoxGeometry(0.27, 0.32, 0.27), glow, false);
  light.position.y = 1.14;
  const bars = [box(0.29, 0.025, 0.29, 0x8a7a5c, 0, 1.14, 0), box(0.025, 0.34, 0.29, 0x8a7a5c, 0, 1.14, 0), box(0.29, 0.34, 0.025, 0x8a7a5c, 0, 1.14, 0)];
  lamp.add(light, mesh(mergeGeometries(bars), painted, false));
  lamp.position.set(x, y, z);
  g.add(lamp);
}

export function pavilion(group, height) {
  const g = new THREE.Group();
  g.position.set(PAVILION.x, height(PAVILION.x, PAVILION.z) + 0.12, PAVILION.z);
  g.rotation.y = PAVILION.ry;
  platform(g);
  frame(g);
  roof(g);
  const ring = bell(g);
  const sway = hangingLanterns(g);
  for (const x of [-1.5, 1.5]) stoneLamp(g, x, 3.35, -0.22);
  group.add(g);
  return (t) => {
    ring(t);
    sway(t);
  };
}
