// A Vietnamese pagoda bell house (gác chuông, as at Bút Tháp and other northern pagodas): dark ironwood (gỗ lim)
// columns on stone feet, plain carved timber beams and brackets, an unglazed terracotta tile roof whose corners curl
// up into đầu đao, a terracotta lotus-bud finial, a bronze bell, Hội An silk lanterns and two stone lamps.
// (It was a red-lacquer, gold and painted-bracket Chinese-style pavilion; the art rules ask for no Chinese motifs.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v3, rng, box, cyl, rod, mesh, paint, canvasTexture } from './kit.js';
import { orb } from './shape3d.js';
import { grain3d } from './textures.js';

export const PAVILION = { x: 9.2, z: 2.4, ry: -0.55, clear: 3.9 };

const random = rng(777);
const stone = grain3d(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'mossy_rock', 1.6, 0.32);
const lacquer = grain3d(new THREE.MeshStandardMaterial({ color: 0x8a6448, roughness: 0.62 }), 'bark_brown_02', 2.4, 0.35);   // oiled ironwood
const gold = new THREE.MeshStandardMaterial({ color: 0x6f5a34, roughness: 0.45, metalness: 0.75 });   // dark aged bronze, no gilding
const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6a2c, roughness: 0.3, metalness: 0.9 });
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
const glaze = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });   // unglazed terracotta
const glow = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb44c, emissiveIntensity: 0.9, roughness: 0.6 });

const lathe = (points, seg = 64) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const at = (geometry, material, x, y, z, cast = true) => {
  const m = mesh(geometry, material, cast);
  m.position.set(x, y, z);
  return m;
};

// stone floor in two tiers, steps in front, a low brick wall round three sides
// old red brick in stretcher bond, four courses and two bricks per repeat, lime mortar
const bricks = canvasTexture(256, 128, (ctx, w, h) => {
  ctx.fillStyle = '#b9a88a';
  ctx.fillRect(0, 0, w, h);
  const tone = ['#9a4a30', '#8c4229', '#a65436', '#7e3c26', '#a04e32'];
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    const x = c * 128 + (r % 2) * 64, y = r * 32;
    ctx.fillStyle = tone[(r * 3 + c + 5) % tone.length];
    ctx.fillRect(x + 3, y + 3, 122, 26);
    ctx.fillStyle = 'rgba(40,20,10,0.18)';
    ctx.fillRect(x + 3, y + 22, 122, 7);
  }
});
function platform(g) {
  const parts = [
    box(4.6, 0.7, 4.6, 0xb9ad98, 0, -0.1, 0), box(4.75, 0.12, 4.75, 0xd2c8b2, 0, 0.31, 0),
    box(4.8, 0.18, 4.8, 0xa59a86, 0, -0.3, 0),
  ];
  for (let i = 0; i < 4; i++) parts.push(box(1.8, 0.1, 0.34, i % 2 ? 0xc9bea8 : 0xd8ceb8, 0, 0.32 - i * 0.12, 2.5 + i * 0.3), box(1.8, 0.4, 0.32, 0xa89d89, 0, 0.06 - i * 0.12, 2.49 + i * 0.3));
  // a low wall of old red brick round three sides, open at the steps, with a lime-plaster coping (as round a pagoda yard)
  const walls = [[0.24, 4.68, -2.22, 0], [0.24, 4.68, 2.22, 0], [4.2, 0.24, 0, -2.22], [1.0, 0.24, -1.72, 2.22], [1.0, 0.24, 1.72, 2.22]];
  for (const [sx, sz, x, z] of walls) {
    const len = Math.max(sx, sz), brick = bricks.clone();
    brick.repeat.set(len / 0.9, 0.62 / 0.36);
    brick.needsUpdate = true;
    const w = mesh(new THREE.BoxGeometry(sx, 0.62, sz), new THREE.MeshStandardMaterial({ map: brick, bumpMap: brick, bumpScale: 1.5, roughness: 0.92 }));
    w.position.set(x, 0.68, z);
    g.add(w);
    parts.push(box(sx + 0.08, 0.07, sz + 0.08, 0xddd4c0, x, 1.02, z));   // plaster coping
  }
  g.add(mesh(mergeGeometries(parts), stone));
}

// flat fish-scale tiles (ngói vảy cá): each row's rounded ends lie over the row below
function fishScales() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5a2a18';
    ctx.fillRect(0, 0, w, h);
    const tone = ['#a65a3a', '#9a5034', '#b0653f', '#94502f', '#a85f3c'];
    let k = 0;
    for (let r = 3; r >= -1; r--) {             // from the eave (bottom of the picture) up: upper rows overlap lower ones
      const top = r * 128, shift = (r & 1) * 64;
      for (let x = -128 + shift; x < w + 128; x += 128) {
        const cx = x + 64, cy = top + 128 - 58;
        ctx.fillStyle = 'rgba(30,12,6,0.55)';   // the shadow the tile end casts on the row below
        ctx.beginPath(); ctx.arc(cx, cy + 10, 60, 0, Math.PI); ctx.fill();
        ctx.fillStyle = tone[(k++ * 7) % tone.length];
        ctx.beginPath(); ctx.moveTo(cx - 60, top - 40); ctx.lineTo(cx + 60, top - 40); ctx.lineTo(cx + 60, cy); ctx.arc(cx, cy, 60, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(60,24,12,0.6)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 59, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = 'rgba(255,220,180,0.12)';  // worn lighter crown on each tile
        ctx.beginPath(); ctx.ellipse(cx, cy - 20, 34, 26, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
}

const COL = 1.55, EAVE = 3.75;
function frame(g) {
  const column = new THREE.CylinderGeometry(0.15, 0.17, 3.05, 64);
  const foot = paint(lathe([[0, 0], [0.27, 0], [0.28, 0.05], [0.23, 0.09], [0.25, 0.14], [0.19, 0.2], [0, 0.2]]), 0xcfc5b0);
  const band = new THREE.TorusGeometry(0.163, 0.018, 12, 64).rotateX(Math.PI / 2);
  for (const x of [-COL, COL]) {
    for (const z of [-COL, COL]) {
      g.add(at(column, lacquer, x, 1.9, z), at(foot, stone, x, 0.37, z));
      g.add(at(band, gold, x, 0.62, z, false));
    }
  }
  const wood = lacquer, face = grain3d(new THREE.MeshStandardMaterial({ color: 0x9a7252, roughness: 0.6 }), 'bark_brown_02', 2.4, 0.35);
  const beam = new THREE.BoxGeometry(COL * 2 + 0.7, 0.3, 0.2);
  const small = new THREE.BoxGeometry(COL * 2 + 0.2, 0.14, 0.12);
  for (let side = 0; side < 4; side++) {
    const turn = new THREE.Group();
    turn.rotation.y = (side * Math.PI) / 2;
    turn.add(at(beam, [wood, wood, wood, wood, face, face], 0, 3.2, COL), at(small, [wood, wood, wood, wood, face, face], 0, 2.82, COL));
    // brackets stacked up to carry the eaves
    const blocks = [];
    for (let x = -COL; x <= COL + 0.01; x += COL / 3) {
      blocks.push(box(0.16, 0.08, 0.2, 0x4a2e1c, x, 3.39, COL), box(0.32, 0.06, 0.1, 0x5c3a22, x, 3.46, COL));
      blocks.push(box(0.1, 0.07, 0.46, 0x4a2e1c, x, 3.52, COL + 0.1), box(0.15, 0.06, 0.12, 0x5c3a22, x, 3.585, COL + 0.32));   // bẩy: the timber arm reaching out under the eave
      blocks.push(box(0.42, 0.05, 0.09, 0x553420, x, 3.585, COL));
    }
    blocks.push(box(COL * 2 + 0.9, 0.12, 0.16, 0x4a2e1c, 0, 3.7, COL), box(COL * 2 + 0.9, 0.03, 0.2, 0x5c3a22, 0, 3.775, COL));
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
  // the uv runs in metres: across the face and up the slope, so the tiles keep one size as the face narrows
  const uvs = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const v = i / N, half = OUT * Math.pow(1 - v, 0.92) + 0.12;
    uvs.push((((j / N) * 2 - 1) * half) / 0.4, (v * 3.2) / 0.28);
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sheet.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  sheet.setIndex(idx);
  sheet.computeVertexNormals();
  const scales = fishScales();
  const tiles = new THREE.MeshStandardMaterial({ map: scales, bumpMap: scales, bumpScale: 2.5, roughness: 0.85 });
  for (let side = 0; side < 4; side++) {
    const m = mesh(sheet, tiles);
    m.rotation.y = (side * Math.PI) / 2;
    g.add(m);
  }
  // the eave edge: a row of rounded tile ends (ngói mũi hài) hanging over the fascia, for the scalloped silhouette
  for (let x = -OUT + 0.1; x <= OUT - 0.1; x += 0.2) {
    const p0 = roofPoint(x / (OUT + 0.12), 0, 0.02);
    const end = new THREE.CircleGeometry(0.1, 10, Math.PI, Math.PI).rotateX(-0.35).translate(p0.x, p0.y + 0.02, p0.z + 0.03);
    skin.push(paint(end, random.pick([0x9a5236, 0x8e4a30, 0xa65c3e])));
  }
  // ridge beam up each corner, ending in an upward hook
  const hip = [];
  for (let i = 0; i <= 20; i++) hip.push(roofPoint(1, i / 20, 0.08));
  const tip = hip[0].clone();
  hip.unshift(tip.clone().add(v3(0.2, 0.1, 0.2)), tip.clone().add(v3(0.36, 0.3, 0.36)), tip.clone().add(v3(0.46, 0.55, 0.46)));
  hip.splice(0, 3, hip[2], hip[1], hip[0]); // outermost point first: the đầu đao curls up like a flame
  skin.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hip), 60, 0.085, 14), 0x7a4a34));
  skin.push(orb(0.09, 0.11, 0.09, 0x7a4a34, tip.x + 0.47, tip.y + 0.6, tip.z + 0.47, 20));
  const one = mergeGeometries(skin);
  for (let side = 0; side < 4; side++) {
    const m = mesh(one, glaze);
    m.rotation.y = (side * Math.PI) / 2;
    g.add(m);
  }
  // a terracotta lotus bud on a stepped base (búp sen), not a gilded spire
  const finial = paint(lathe([[0, 0], [0.32, 0], [0.33, 0.1], [0.24, 0.14], [0.25, 0.22], [0.16, 0.26], [0.22, 0.36], [0.27, 0.48], [0.24, 0.62], [0.15, 0.76], [0.05, 0.9], [0, 0.96]], 32), 0x9a5a3c);
  g.add(at(finial, glaze, 0, TOP - 0.05, 0));
  // dark ceiling with rafters
  const under = [box(4, 0.05, 4, 0x3a2416, 0, 3.8, 0)];
  for (let x = -1.8; x <= 1.8; x += 0.3) under.push(box(0.07, 0.07, 4, 0x553420, x, 3.75, 0));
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
  log.add(mesh(cyl(0.075, 0.075, 0.85, 0x8a6a48, 0, -1.25, 0, 32, 0, Math.PI / 2), painted));
  for (const x of [-0.25, 0.25]) log.add(mesh(rod(v3(x, 0, 0), v3(x, -1.2, 0), 0.009, 0.009, 0xc9a56a), painted, false));
  g.add(log);
  return (t) => {
    hang.rotation.z = Math.sin(t * 1.3) * 0.018;
    log.rotation.z = Math.sin(t * 1.3 + 1.2) * 0.07;
  };
}

function hangingLanterns(g) {
  // Hội An silk lanterns: warm yellow silk on bamboo ribs, wooden caps, a short golden tassel
  const silk = new THREE.MeshStandardMaterial({ color: 0xffc04a, emissive: 0xe8902a, emissiveIntensity: 0.6, roughness: 0.6 });
  const cap = new THREE.MeshStandardMaterial({ color: 0x5c3a22, roughness: 0.6 });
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
    lamp.add(at(globe, silk, 0, -0.72, 0), at(capGeo, cap, 0, -0.51, 0), at(capGeo, cap, 0, -0.93, 0));
    const tassel = [];
    for (let i = 0; i < 40; i++) {
      const a = random() * 6.3, r = random() * 0.03;
      tassel.push(rod(v3(Math.cos(a) * r * 0.4, -1.03, Math.sin(a) * r * 0.4), v3(Math.cos(a) * r * 1.7, -1.38 - random() * 0.05, Math.sin(a) * r * 1.7), 0.004, 0.003, 0xc8922c, 4));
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
    // a square stone cap carrying a lotus bud, as on Vietnamese pagoda lamp posts (not a curved lamp roof)
    new THREE.BoxGeometry(0.42, 0.08, 0.42).translate(0, 1.35, 0),
    lathe([[0, 1.39], [0.14, 1.39], [0.2, 1.44], [0.17, 1.53], [0.1, 1.62], [0.03, 1.7], [0, 1.72]], 24),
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
