// House of Paint: the small spray-paint and graffiti-supply shop by Đ. D5 in An Khánh
// (Google Maps pin 10.77633 N, 106.71142 E = about x 210, z 406). Only one interior
// photo is on the listing (a wall of plywood cubbies full of spray cans, pastel
// purple / pink / blue / green / orange, and a yellow moulded chair), so the outside
// is a black corrugated shopfront with a mural wall, built to go with that.
import * as THREE from 'three';
import { v3, box, cyl, rod, merge, mesh, solid, instances, canvasTexture, rng } from './kit.js';
import { soft, orb } from './shape3d.js';
import { shrub, leafMaterial } from './plants.js';
import { lightPools } from './glow.js';

const X = 198, Z = 399, RY = -0.1;      // beside the lane (the pin falls on the lane itself), turned to match it
const W = 6.4, L = 8.4, H = 3.2;       // depth (x), length along the lane (z), height
const BLACK = 0x23252b, PLY = 0xc9a26b, G = 0.31;

function muralMat(text, seed) {
  const map = canvasTexture(1024, 512, (c) => {
    const r = rng(seed);
    c.fillStyle = '#1d1f27'; c.fillRect(0, 0, 1024, 512);
    const cols = ['#ff4f9a', '#27c6e8', '#ffd23a', '#9ae24a', '#a66bff', '#ff8a3a'];
    for (let i = 0; i < 14; i++) {
      c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.8;
      c.beginPath(); c.ellipse(r() * 1024, r() * 512, 60 + r() * 150, 40 + r() * 100, r() * 3, 0, 6.28); c.fill();
    }
    c.globalAlpha = 1;
    c.font = '900 210px Impact, "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 14; c.strokeStyle = '#111'; c.strokeText(text, 512, 250);
    c.fillStyle = '#fff4d0'; c.fillText(text, 512, 250);
    c.strokeStyle = '#111'; c.lineWidth = 4; c.strokeText(text, 506, 244);
    for (let i = 0; i < 26; i++) {                        // paint drips under the letters
      c.fillStyle = cols[i % cols.length]; const x = 130 + r() * 770, y = 330 + r() * 20, h = 20 + r() * 90;
      c.fillRect(x, y, 7, h); c.beginPath(); c.arc(x + 3.5, y + h, 6, 0, 6.28); c.fill();
    }
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}
function signMat(w, h) {
  const px = Math.round(2048 * h / w);
  const map = canvasTexture(2048, px, (c) => {
    c.fillStyle = '#16171c'; c.fillRect(0, 0, 2048, px);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 ${Math.round(px * 0.72)}px Impact, "Arial Black", sans-serif`;
    c.lineWidth = Math.round(px * 0.06); c.strokeStyle = '#ff4f9a'; c.strokeText('HOUSE OF PAINT', 1024, px * 0.54, 1800);
    c.fillStyle = '#ffffff'; c.fillText('HOUSE OF PAINT', 1024, px * 0.54, 1800);
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.5, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 });
}
// splashes of spray paint, for the black plinth under the glass
function splashMat() {
  const map = canvasTexture(2048, 160, (c) => {
    const r = rng(77);
    c.fillStyle = '#1b1d23'; c.fillRect(0, 0, 2048, 160);
    const cols = ['#ff4f9a', '#27c6e8', '#ffd23a', '#9ae24a', '#a66bff', '#ff8a3a'];
    for (let i = 0; i < 70; i++) {
      c.fillStyle = cols[i % cols.length]; c.globalAlpha = 0.85;
      const x = r() * 2048, y = r() * 130, w = 30 + r() * 90;
      c.beginPath(); c.ellipse(x, y, w, 14 + r() * 24, r() * 3, 0, 6.28); c.fill();
      for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + (r() - 0.5) * 220, y + (r() - 0.5) * 100, 2 + r() * 5, 0, 6.28); c.fill(); }
      c.fillRect(x, y, 5, 20 + r() * 50);
    }
    c.globalAlpha = 1;
  }, { repeat: false });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.75 });
}

export function houseOfPaint() {
  const g = new THREE.Group(), random = rng(1306), parts = [], cans = [], bulbs = [];
  g.position.set(X, 0, Z);
  g.rotation.y = RY;

  // slab, black corrugated shell on three sides and a flat roof with a short canopy over the door
  parts.push(box(W + 1, 0.2, L + 1, 0x8d8f8c, 0, G + 0.1, 0));
  const F = G + 0.2;
  parts.push(box(0.2, H, L, BLACK, -W / 2, F + H / 2, 0), box(W, H, 0.2, BLACK, 0, F + H / 2, -L / 2), box(W, H, 0.2, BLACK, 0, F + H / 2, L / 2));
  for (let z = -L / 2 + 0.2; z < L / 2; z += 0.22) parts.push(box(0.05, H - 0.1, 0.07, 0x30333a, -W / 2 - 0.1, F + H / 2, z)); // corrugation on the back
  parts.push(box(W + 0.6, 0.3, L + 0.6, 0x1a1b20, 0, F + H + 0.15, 0), box(1.8, 0.1, L - 0.4, 0x1a1b20, W / 2 + 0.9, F + H - 0.2, 0));
  for (const z of [-L / 2 + 0.4, L / 2 - 0.4]) parts.push(rod(v3(W / 2 + 1.75, F, z), v3(W / 2 + 1.75, F + H - 0.2, z), 0.05, 0.05, 0x888b90, 6));
  // front: low riser, slim steel frames and a door; the rest is glass so the wall of cans shows
  parts.push(box(0.18, 0.7, L, BLACK, W / 2, F + 0.35, 0));
  for (let k = 0; k <= 6; k++) parts.push(box(0.1, H - 0.7, 0.08, 0x888b90, W / 2, F + 0.7 + (H - 0.7) / 2, -L / 2 + (L * k) / 6));
  parts.push(box(0.1, 0.08, L, 0x888b90, W / 2, F + H - 0.05, 0), box(0.1, 0.08, L, 0x888b90, W / 2, F + 0.72, 0));

  // inside: the wall of plywood cubbies (as in the photo), counter, a warm light
  const cw = 0.34, cols = 22, rows = 8, back = -W / 2 + 0.55;
  for (let r = 0; r <= rows; r++) parts.push(box(0.5, 0.025, cols * cw, PLY, back, F + 0.2 + r * cw, 0));
  for (let c = 0; c <= cols; c++) parts.push(box(0.5, rows * cw, 0.025, PLY, back, F + 0.2 + (rows * cw) / 2, -((cols * cw) / 2) + c * cw));
  const hues = [0xb48cff, 0xff8fc0, 0x6fb7ff, 0x8de3a0, 0xffb066, 0xe8e2d0];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const hue = hues[(Math.floor(c / 3) + r * 2 + Math.floor(random() * 2)) % hues.length];
    for (let k = 0; k < 2; k++) cans.push({ x: back + 0.08 + k * 0.06, y: F + 0.2 + r * cw + 0.12 + k * 0.05, z: -((cols * cw) / 2) + (c + 0.5) * cw + (k ? 0.03 : -0.05), s: 1, color: hue });
  }
  parts.push(box(0.9, 1.0, 3.6, PLY, 0.4, F + 0.52, 0), box(1.0, 0.06, 3.7, 0x2b2d33, 0.4, F + 1.05, 0));
  for (const z of [-2.2, 0, 2.2]) bulbs.push(orb(0.22, 0.1, 0.22, 0xfff0c8, 0, F + H - 0.2, z, 12));

  // outside: a yellow moulded chair, buckets, pallets and a big spray-can sculpture by the door
  const yellow = 0xf2c418;
  parts.push(soft(0.5, 0.06, 0.48, 0.03, yellow, W / 2 + 1.2, F + 0.45, L / 2 - 1.2, 0, 0.5), soft(0.05, 0.5, 0.46, 0.03, yellow, W / 2 + 1.1, F + 0.7, L / 2 - 1.2, 0, 0.5));
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) parts.push(rod(v3(W / 2 + 1.2 + dx, F, L / 2 - 1.2 + dz), v3(W / 2 + 1.2 + dx * 0.9, F + 0.45, L / 2 - 1.2 + dz * 0.9), 0.014, 0.014, 0xd9dadb, 6));
  parts.push(box(1.2, 0.12, 1.0, 0xa98457, W / 2 + 1.6, F + 0.06, -L / 2 + 1.2), box(1.2, 0.12, 1.0, 0xa98457, W / 2 + 1.6, F + 0.18, -L / 2 + 1.2, 0.3));
  for (const [dx, dz, c] of [[0, 0, 0xff4f9a], [0.45, 0.2, 0x27c6e8], [-0.1, 0.5, 0xffd23a]]) parts.push(cyl(0.18, 0.16, 0.36, c, W / 2 + 1.5 + dx, F + 0.42 + 0.0, -L / 2 + 1.2 + dz, 12));
  const canX = W / 2 + 1.7, canZ = 0.0;                       // the giant can
  parts.push(cyl(0.38, 0.38, 1.9, 0xa66bff, canX, F + 1.05, canZ, 20), cyl(0.38, 0.3, 0.18, 0xd9dadb, canX, F + 2.05, canZ, 20), cyl(0.2, 0.2, 0.22, 0xf2efe6, canX, F + 2.25, canZ, 14), cyl(0.38, 0.38, 0.06, 0xd9dadb, canX, F + 0.1, canZ, 20));
  parts.push(box(0.76, 0.9, 0.02, 0xfff4d0, canX + 0.381, F + 1.0, canZ, 0), cyl(0.04, 0.04, 0.1, 0x111111, canX, F + 2.4, canZ, 8));

  // a free-standing mural wall beside the shop
  parts.push(box(0.3, 2.5, 5.2, 0x3a3c42, W / 2 + 4.2, F + 1.25, L / 2 + 3.5), box(0.5, 0.12, 5.4, 0x55575d, W / 2 + 4.2, F + 2.55, L / 2 + 3.5));

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, H - 0.8, L - 0.2).translate(W / 2, F + 0.75 + (H - 0.8) / 2, 0), new THREE.MeshStandardMaterial({ color: 0xbfd8e0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  const can = cyl(0.033, 0.033, 0.2, 0xffffff, 0, 0, 0, 10, 0, Math.PI / 2);
  const warm = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd98a, emissiveIntensity: 0.7 });
  const pane = (w, h, mat, rotY, x, y, z) => new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(rotY).translate(x, y, z), mat);
  g.add(mesh(merge(parts)), glass, new THREE.Mesh(merge(bulbs), warm), instances(can, solid, cans, false));
  // lettering and murals, each single-sided and facing outward
  g.add(pane(L - 0.6, 0.95, signMat(L - 0.6, 0.95), Math.PI / 2, W / 2 + 1.96, F + H - 0.42, 0));
  g.add(pane(L - 0.2, 0.62, splashMat(), Math.PI / 2, W / 2 + 0.11, F + 0.36, 0));
  // glowing pink tube round the sign, and a warm strip and downlights under the canopy
  const tube = new THREE.MeshStandardMaterial({ color: 0xff7ab8, emissive: 0xff2a8a, emissiveIntensity: 1.4 });
  const frame = [box(0.05, 0.05, L - 0.5, 0xffffff, W / 2 + 1.99, F + H + 0.07, 0), box(0.05, 0.05, L - 0.5, 0xffffff, W / 2 + 1.99, F + H - 0.92, 0), box(0.05, 1.0, 0.05, 0xffffff, W / 2 + 1.99, F + H - 0.42, -(L - 0.5) / 2), box(0.05, 1.0, 0.05, 0xffffff, W / 2 + 1.99, F + H - 0.42, (L - 0.5) / 2)];
  g.add(new THREE.Mesh(merge(frame), tube));
  const downs = [];
  for (let k = 0; k < 9; k++) downs.push(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 12).translate(W / 2 + 1.1, F + H - 0.27, -L / 2 + 0.7 + k * ((L - 1.4) / 8)));
  g.add(new THREE.Mesh(merge(downs), warm));
  // a sliding glass door in the third bay, planters, a pallet bench with cushions, a bin and a bike rack
  const trim = [];
  for (const z of [1.5, 2.7]) trim.push(box(0.14, H - 0.75, 0.1, 0x2a2c31, W / 2 + 0.02, F + 0.7 + (H - 0.75) / 2, z));
  trim.push(box(0.14, 0.1, 1.3, 0x2a2c31, W / 2 + 0.02, F + H - 0.78, 2.1), box(0.05, 1.0, 0.05, 0xd9dadb, W / 2 + 0.1, F + 1.7, 1.95), box(0.05, 1.0, 0.05, 0xd9dadb, W / 2 + 0.1, F + 1.7, 2.25));
  const plant = [];
  for (const z of [-3.2, 3.2]) {
    trim.push(box(0.7, 0.55, 1.6, 0x3a3c42, W / 2 + 1.4, F + 0.28, z), box(0.76, 0.06, 1.66, 0xffd23a, W / 2 + 1.4, F + 0.58, z));
    for (const k of [-0.5, 0, 0.5]) plant.push({ x: W / 2 + 1.4, y: F + 0.55, z: z + k, s: 0.55, ry: k * 6 + z });
  }
  trim.push(box(1.4, 0.1, 0.5, 0xa98457, W / 2 + 2.2, F + 0.4, -1.5), box(1.4, 0.1, 0.5, 0xa98457, W / 2 + 2.2, F + 0.18, -1.5), box(1.4, 0.4, 0.06, 0xa98457, W / 2 + 2.45, F + 0.7, -1.5), box(0.6, 0.14, 0.46, 0xff4f9a, W / 2 + 2.1, F + 0.52, -1.3), box(0.6, 0.14, 0.46, 0x27c6e8, W / 2 + 2.1, F + 0.52, -1.75));
  trim.push(cyl(0.22, 0.2, 0.7, 0x2f343a, W / 2 + 2.3, F + 0.35, 3.8, 14), cyl(0.24, 0.24, 0.05, 0x23252a, W / 2 + 2.3, F + 0.72, 3.8, 14));
  for (let k = 0; k < 4; k++) trim.push(rod(v3(W / 2 + 2.9, F, -3.6 + k * 0.3), v3(W / 2 + 2.9, F + 0.75, -3.6 + k * 0.3), 0.02, 0.02, 0xd9dadb, 6));
  g.add(mesh(merge(trim)), instances(shrub(204, [0x3f8f24, 0x74b52e]), leafMaterial, plant));
  g.add(lightPools([{ x: W / 2 + 1.6, y: F + 0.04, z: 0, r: 5.5 }, { x: W / 2 + 1.6, y: F + 0.04, z: -3, r: 3.5 }, { x: W / 2 + 1.6, y: F + 0.04, z: 3, r: 3.5 }], { power: 0.5, color: 0xff9ad0 }));
  g.add(pane(L, H - 0.2, muralMat('HOP', 11), 0, 0, F + H / 2, L / 2 + 0.11));
  g.add(pane(L, H - 0.2, muralMat('PAINT', 12), Math.PI, 0, F + H / 2, -L / 2 - 0.11));
  g.add(pane(5.2, 2.4, muralMat('SPRAY', 13), Math.PI / 2, W / 2 + 4.06, F + 1.25, L / 2 + 3.5));
  return g;
}
