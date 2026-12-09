// Starbucks at the Thủ Thiêm waterbus station, from the user's photos (Dec 2026):
// a pill-shaped glass pavilion under the hall's mirror canopy. Upper band: gold fish-scale perforated
// metal lit warm from behind, LED line on top. A timber bar ledge runs all round with stools; below it a
// gold perforated panel (the real one carries a mythical creature: drawn here as abstract gold leaves and
// waves, per the project's no-Chinese-motif rule). Warm wood ceiling with downlights, wood back wall with
// shelves, white counter. The pavilion stands on a plank deck; black tables, chairs and parasols outside,
// white planters with white-flowering shrubs.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';

const X0 = -3.6, X1 = 4.4, Z0 = -23.5, Z1 = -6.5, R = 2.6;
const GOLD = 0xd6ad5c, BLACK = 0x1c1e21, WOODW = 0x9a6b44;

// closed rounded rectangle, counter-clockwise, offset by d
function outline(d = 0, seg = 10) {
  const r = R + d, pts = [];
  const corners = [[X1 - R, Z1 - R, 0], [X0 + R, Z1 - R, Math.PI / 2], [X0 + R, Z0 + R, Math.PI], [X1 - R, Z0 + R, Math.PI * 1.5]];
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
  return pts;
}
// vertical band following a closed outline; u runs in metres / tile so patterns keep their size round the curves
function band(pts, y0, y1, mat, tile = 1) {
  const pos = [], uv = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, bz - az);
    const u0 = run / tile, u1 = (run + len) / tile, v1 = (y1 - y0) / tile;
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
    run += len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
// flat slab in the outline (optionally with the inner outline cut out)
function slab(y, h, d, mat, hole = null) {
  const sh = new THREE.Shape(outline(d).map(([x, z]) => new THREE.Vector2(x, z)));
  if (hole !== null) sh.holes.push(new THREE.Path(outline(hole).reverse().map(([x, z]) => new THREE.Vector2(x, z))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, y + h, 0);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function scaleMat() {
  const map = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.strokeStyle = '#ffffff'; c.lineWidth = 14;
    for (let row = -1; row < 5; row++) for (let col = -1; col < 3; col++) {
      const x = col * 128 + (row % 2 ? 64 : 0), y = row * 64;
      c.beginPath(); c.arc(x + 64, y, 64, 0, Math.PI); c.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({ color: GOLD, alphaMap: map, alphaTest: 0.5, metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide, emissive: 0x8a5a18, emissiveIntensity: 0.6 });
}
function meshMat() {
  const map = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#000000';
    for (let y = 6; y < 512; y += 16) for (let x = (y / 16) % 2 ? 14 : 6; x < 512; x += 16) c.fillRect(x, y, 6, 6); // perforations
    // abstract gold leaves and waves (solid, so they read through the perforation)
    c.fillStyle = '#ffffff'; c.strokeStyle = '#ffffff'; c.lineWidth = 18;
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 0; x <= 512; x += 16) { const y = 140 + k * 120 + Math.sin(x / 60 + k) * 40; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(60 + i * 80, 90 + (i % 2) * 300, 34, 14, i, 0, Math.PI * 2); c.fill(); }
  });
  map.repeat.set(1, 1);
  return new THREE.MeshStandardMaterial({ color: GOLD, alphaMap: map, alphaTest: 0.5, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide });
}
function deckMat() {
  const map = canvasTexture(512, 512, (c) => {
    for (let i = 0; i < 16; i++) {
      c.fillStyle = `hsl(26, 38%, ${44 + ((i * 37) % 9)}%)`; c.fillRect(0, i * 32, 512, 30);
      c.fillStyle = 'rgba(40,20,10,0.5)'; c.fillRect(0, i * 32 + 30, 512, 2);
      for (let k = 0; k < 10; k++) { c.fillStyle = 'rgba(70,35,15,0.12)'; c.fillRect((k * 97 + i * 53) % 512, i * 32 + 5 + (k % 5) * 5, 70, 1.5); }
    }
  });
  map.repeat.set(4, 6);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}
function wordMat(text, w, h) {
  const map = canvasTexture(1024, Math.round(1024 * h / w), (c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `700 ${Math.round(H * 0.72)}px "Helvetica Neue", Arial, sans-serif`; c.fillText(text, W / 2, H * 0.54, W * 0.95);
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.5 });
}

export function starbucks(g, ground) {
  const parts = [], rnd = rng(808);
  const deckY = ground + 0.12, F = deckY + 0.02;
  const H1 = F + 1.0, H2 = F + 2.9, H3 = F + 4.1;
  // plank deck with a concrete kerb round the pavilion
  g.add(slab(ground, 0.12, 1.6, deckMat()), slab(ground - 0.02, 0.14, 1.75, new THREE.MeshStandardMaterial({ color: 0x8e918f, roughness: 0.9 }), 1.6));
  const floor = slab(deckY, 0.02, -0.1, new THREE.MeshStandardMaterial({ color: 0xb08a62, roughness: 0.5 }));
  // lower: gold perforated panel under a timber bar ledge that runs all round (inside and out)
  const lower = band(outline(0), F, H1, meshMat(), 1.0);
  const ledge = slab(H1, 0.06, 0.32, new THREE.MeshStandardMaterial({ color: WOODW, roughness: 0.45 }), -0.3);
  // glass with slim black mullions
  const glass = band(outline(0), H1 + 0.06, H2, new THREE.MeshStandardMaterial({ color: 0x9fb8bd, roughness: 0.04, metalness: 0.5, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  const ring = outline(0, 6);
  ring.forEach(([x, z], i) => { if (i % 3 === 0) parts.push(box(0.05, H2 - H1, 0.05, BLACK, x, (H1 + H2) / 2, z)); });
  // upper: gold fish-scale screen in front of a warm-lit band, LED line on top, dark cap
  const scales = band(outline(0.06), H2, H3, scaleMat(), 0.5);
  const glow = band(outline(-0.08), H2, H3, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffb860, emissiveIntensity: 1.1, side: THREE.DoubleSide }));
  const led = band(outline(0.07), H3, H3 + 0.06, new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd08a, emissiveIntensity: 1.5, side: THREE.DoubleSide }));
  const cap = slab(H3 + 0.06, 0.12, 0.1, new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: 0.6 }));
  // warm timber ceiling with downlights
  const ceiling = slab(H3 - 0.05, 0.04, -0.15, new THREE.MeshStandardMaterial({ color: 0xa8774c, roughness: 0.6, emissive: 0xb06a28, emissiveIntensity: 1.0 }));
  const downs = [];
  for (let x = X0 + 1.2; x < X1 - 0.8; x += 1.6) for (let z = Z0 + 1.5; z < Z1 - 1; z += 1.8) downs.push(cyl(0.07, 0.07, 0.02, 0xffffff, x, H3 - 0.06, z, 10));
  g.add(floor, lower, ledge, glass, scales, glow, led, cap, ceiling,
    new THREE.Mesh(merge(downs), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d0, emissiveIntensity: 2 })));

  // interior: wood back wall with lit shelves of colourful goods, white counter with a timber top, menu boards
  const bx = X1 - 0.5;
  const warm = [box(0.2, H3 - F - 0.1, Z1 - Z0 - 2 * R, 0xa36c40, bx + 0.1, (F + H3) / 2, (Z0 + Z1) / 2), box(1.0, 1.05, 6.5, 0xf2f2ee, X1 - 2.0, F + 0.52, -12.5)];
  g.add(new THREE.Mesh(merge(warm), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x9a5a22, emissiveIntensity: 0.55 })));
  for (let k = 0; k < 4; k++) parts.push(box(0.35, 0.04, 4.6, 0xd9b98a, bx - 0.1, F + 1.0 + k * 0.45, -18.5));
  for (let i = 0; i < 60; i++) parts.push(box(0.12, 0.2 + rnd() * 0.12, 0.1, [0xe86a4a, 0xf0c050, 0x2f8f6a, 0xffffff, 0x3a6ab0][i % 5], bx - 0.12, F + 1.14 + (i % 4) * 0.45, -20.6 + (i * 0.27) % 4.4));
  parts.push(box(1.1, 0.05, 6.6, 0xc49a6c, X1 - 2.0, F + 1.07, -12.5));
  for (const z of [-14.5, -12.5, -10.5]) parts.push(box(0.05, 0.75, 1.3, 0x202326, bx - 0.02, F + 2.45, z), box(0.02, 0.62, 1.15, 0xf3e3c2, bx - 0.05, F + 2.45, z));
  // stools along the outside ledge
  const stool = merge([cyl(0.17, 0.17, 0.05, 0xc49a6c, 0, 0.74, 0, 14), ...[0, 1, 2, 3].map((k) => rod(v3(Math.cos(k * 1.57) * 0.13, 0, Math.sin(k * 1.57) * 0.13), v3(Math.cos(k * 1.57) * 0.1, 0.72, Math.sin(k * 1.57) * 0.1), 0.012, 0.012, BLACK, 4)), cyl(0.12, 0.12, 0.015, BLACK, 0, 0.3, 0, 12)]);
  const stools = [];
  outline(0.75, 4).forEach(([x, z], i) => { if (i % 2 === 0 && x < X1 - 1) stools.push({ x, y: deckY, z, ry: i }); });
  g.add(instances(stool, solid, stools));
  // STARBUCKS letters on the scale band, facing the terrace (-x)
  const word = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.75).rotateY(-Math.PI / 2).translate(X0 - 0.22, (H2 + H3) / 2, -15), wordMat('STARBUCKS', 6.5, 0.75));
  word.renderOrder = 2;
  g.add(word);

  // outside: black metal tables and chairs, furled black parasols, white planters with white-flowering shrubs
  const chair = merge([
    box(0.44, 0.03, 0.44, BLACK, 0, 0.46, 0), box(0.03, 0.34, 0.42, BLACK, -0.22, 0.66, 0, 0, 0, 0.08),
    ...[[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]].map(([x, z]) => rod(v3(x, 0, z), v3(x, 0.45, z), 0.013, 0.013, BLACK, 4)),
  ]);
  const table = merge([cyl(0.36, 0.36, 0.03, BLACK, 0, 0.74, 0, 24), rod(v3(0, 0.05, 0), v3(0, 0.72, 0), 0.025, 0.025, BLACK, 6), ...[0, 1, 2].map((k) => rod(v3(0, 0.05, 0), v3(Math.cos(k * 2.09) * 0.3, 0, Math.sin(k * 2.09) * 0.3), 0.015, 0.015, BLACK, 4))]);
  const T = [], C = [];
  for (const z of [-24.2, -21.0, -17.8, -14.6, -11.4, -8.2]) for (const x of [-6.4]) { T.push({ x, y: ground, z, ry: z }); C.push({ x: x - 0.65, y: ground, z, ry: 0 }, { x: x + 0.65, y: ground, z, ry: Math.PI }); }
  g.add(instances(table, solid, T), instances(chair, solid, C));
  for (const z of [-22.6, -16.2, -9.8]) parts.push(box(0.45, 0.1, 0.45, 0x333538, -7.6, ground + 0.05, z), cyl(0.025, 0.025, 2.8, BLACK, -7.6, ground + 1.45, z, 6), cyl(0.04, 0.22, 1.6, BLACK, -7.6, ground + 2.1, z, 8));
  const blooms = [], leafy = [];
  for (const z of [-25.4, -19.4, -13.0, -7.4]) {
    parts.push(box(1.6, 0.6, 0.6, 0xf2f1ec, -5.0, ground + 0.3, z), box(1.5, 0.04, 0.5, 0x3a2c20, -5.0, ground + 0.59, z));
    for (let i = 0; i < 14; i++) {
      const x = -5.7 + rnd() * 1.4, zz = z - 0.22 + rnd() * 0.44, y = ground + 0.7 + rnd() * 0.25;
      leafy.push(new THREE.IcosahedronGeometry(0.13 + rnd() * 0.07, 1).scale(1, 0.8, 1).translate(x, y, zz));
      for (let k = 0; k < 3; k++) blooms.push(new THREE.IcosahedronGeometry(0.03, 0).translate(x + (rnd() - 0.5) * 0.2, y + 0.06 + rnd() * 0.08, zz + (rnd() - 0.5) * 0.2));
    }
  }
  g.add(mesh(merge(parts)),
    new THREE.Mesh(merge(leafy), new THREE.MeshStandardMaterial({ color: 0x3d7a33, roughness: 0.8, flatShading: true })),
    new THREE.Mesh(merge(blooms), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x777777, roughness: 0.6 })));
}
