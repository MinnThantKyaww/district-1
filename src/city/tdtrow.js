// The Ton Duc Thang frontage south of Lotte Hotel, from the Google satellite view and Maps pins:
//   west side (city), going south: Every Half Coffee Roasters (a low cafe), the 4B office building with a motorbike-rescue shopfront,
//   The Landmark (5B, 16 floors, tiered tan block with dark window bands; Hyundai Merchant Marine has offices in it), a bus stop and
//   a plaza, then the Ton Duc Thang museum (a low modern white block with fins and a lawn);
//   east side (river): a long concrete riverside platform (the EDULaR / Bach Dang wharf deck) with orange paving patches, a dark
//   sunken rectangle, a rail, lamps and a band of trees on the bank.
// Local frame: origin on the road centre at world (-230, 139), +x toward the river, +z south along the road (bearing -0.253 rad).
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, canvasTexture } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, shadeTree, palm, youngTree } from './plants.js';
import { glowAtNight } from './paint.js';

export const ROW = { x: -230, z: 139, ry: -0.253 };
export function inSouthRow(x, z) {
  const c = Math.cos(ROW.ry), s = Math.sin(ROW.ry), dx = x - ROW.x, dz = z - ROW.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -62 && lx < -17 && lz > 36 && lz < 205;
}

const std = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
const sign = (text, w, h, size, color = 0xffffff) => {
  const m = new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 96, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.fillStyle = '#ffffff'; c.font = `600 ${size}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, cw / 2, ch / 2 + 3); }, { repeat: false }),
    transparent: true, depthWrite: false, toneMapped: false,
  });
  m.color = new THREE.Color(color);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.rotation.y = Math.PI / 2;
  return p;
};
const FX = -21;           // the front line of the west-side blocks (a 4 m footway off the road edge)

// a floor-by-floor facade on the +x face: window bays over sills between solid end bays
function facade(o, parts) {
  const { z0, z1, floors, fl, y0, depth, x = FX, pitch = 3.0, wh = 1.5, ww = 1.35, winColor = 0x4f6f86, skip = () => false } = o;
  const bays = Math.floor((z1 - z0 - 2.4) / pitch);
  const zs = z0 + (z1 - z0 - (bays - 1) * pitch) / 2;
  for (let k = 0; k < floors; k++) {
    const y = y0 + fl * k + fl * 0.55;
    if (skip(k)) continue;
    for (let j = 0; j < bays; j++) {
      const z = zs + j * pitch;
      parts.win.push(box(0.12, wh, ww, winColor, x + 0.04, y, z));
      parts.sill.push(box(0.3, 0.14, ww + 0.35, 0xf5f0e6, x + 0.1, y - wh / 2 - 0.1, z));
    }
  }
}

export function southRow() {
  const G = new THREE.Group();
  G.position.set(ROW.x, 0, ROW.z); G.rotation.y = ROW.ry;
  const P = { wall: [], trim: [], win: [], sill: [], dark: [], glow: [] };

  // ---------- Every Half Coffee Roasters: a low two-storey cafe ----------
  {
    const z0 = 48, z1 = 68, d = 13, H = 8.2;
    P.wall.push(box(d, H, z1 - z0, 0xe6dac7, FX - d / 2, H / 2, (z0 + z1) / 2));
    P.trim.push(box(d + 0.6, 0.5, z1 - z0 + 0.6, 0x8a6a4c, FX - d / 2, H + 0.25, (z0 + z1) / 2), box(2.6, 0.22, z1 - z0 - 1.2, 0x7a5a3c, FX + 1.0, 3.6, (z0 + z1) / 2));
    P.dark.push(box(0.14, 3.0, z1 - z0 - 3, 0x2a3a44, FX + 0.05, 1.8, (z0 + z1) / 2));                       // the shopfront glass
    facade({ z0, z1, floors: 1, fl: 3.2, y0: 4.2, depth: d, pitch: 3.2 }, P);
    G.add(sign('EVERY HALF COFFEE ROASTERS', 12, 0.9, 40, 0xfff3e0)); const s = G.children.at(-1); s.position.set(FX + 0.2, 5.2, (z0 + z1) / 2);
  }

  // ---------- 4B: the pale pinkish mid-rise that stands just south of Lotte's wing (river-side night photo) ----------
  {
    const z0 = 72, z1 = 96, d = 24, NF = 11, fl = 3.3, y0 = 4.4, H = y0 + fl * NF;
    P.wall.push(box(d, H, z1 - z0, 0xe6d6cb, FX - d / 2, H / 2, (z0 + z1) / 2));
    P.dark.push(box(0.14, 3.6, z1 - z0 - 2, 0x2f3b44, FX + 0.05, 2.2, (z0 + z1) / 2));
    P.trim.push(box(1.8, 0.2, z1 - z0 - 1, 0xc7392b, FX + 0.9, 4.0, (z0 + z1) / 2 - 3));                          // red shop awning (rescue service)
    facade({ z0, z1, floors: NF, fl, y0, depth: d, pitch: 3.1 }, P);
    for (let k = 1; k < NF; k++) P.trim.push(box(0.4, 0.22, z1 - z0 + 0.4, 0xcfc0b4, FX + 0.1, y0 + fl * k - 0.15, (z0 + z1) / 2));
    for (let k = 3; k < NF; k += 2) for (let j = 0; j < 3; j++) P.dark.push(box(0.5, 0.7, 1.0, 0x9aa0a4, FX + 0.35, y0 + fl * k + 2.7, z0 + 4 + j * 7));   // air-con boxes
    P.trim.push(box(8, 2.2, 8, 0xd3c4b6, FX - 9, H + 1.1, (z0 + z1) / 2), box(0.3, 2.5, 0.3, 0x8a8a8a, FX - 9, H + 3.4, (z0 + z1) / 2));
    G.add(sign('4B', 2.2, 0.9, 80, 0x2b3a46)); const s = G.children.at(-1); s.position.set(FX + 0.2, 4.0, z0 + 3);
  }

  // ---------- the lower teal-glass wing at the north end of The Landmark (photo: a glazed block with a lit green-teal face) ----------
  {
    const z0 = 96, z1 = 109, d = 22, NF = 12, fl = 3.4, y0 = 4.6, H = y0 + fl * NF;
    P.wall.push(box(d, H, z1 - z0, 0x3e8c88, FX - d / 2, H / 2, (z0 + z1) / 2));
    for (let k = 0; k < NF; k++) { const y = y0 + fl * k + fl * 0.5; P.win.push(box(0.12, 2.1, z1 - z0 - 1.2, 0x3f7f88, FX + 0.05, y, (z0 + z1) / 2)); P.sill.push(box(0.35, 0.3, z1 - z0, 0xd9e6e4, FX + 0.1, y - 1.25, (z0 + z1) / 2)); }
    for (let z = z0 + 1.6; z < z1; z += 3.2) P.trim.push(box(0.4, H - 4, 0.25, 0xe8efee, FX + 0.12, 4.6 + (H - 4.6) / 2, z));       // white mullions
    P.dark.push(box(0.14, 3.6, z1 - z0 - 1.5, 0x2a3a40, FX + 0.05, 2.2, (z0 + z1) / 2));
  }

  // ---------- The Landmark (5B): 16 floors, a grey-brown concrete grid with dark glass bands, wider than Lotte (river-side night photo) ----------
  {
    const z0 = 109, z1 = 154, d = 34, NF = 16, fl = 3.4, y0 = 4.6, H = y0 + fl * NF;
    P.wall.push(box(d, H, z1 - z0, 0x8a7f70, FX - d / 2, H / 2, (z0 + z1) / 2));
    P.trim.push(box(d + 0.6, 0.6, z1 - z0 + 0.6, 0x655c50, FX - d / 2, H + 0.3, (z0 + z1) / 2));
    P.dark.push(box(0.14, 3.8, z1 - z0 - 4, 0x2a3640, FX + 0.05, 2.4, (z0 + z1) / 2));
    for (let k = 0; k < NF; k++) {
      const y = y0 + fl * k + fl * 0.55;
      P.win.push(box(0.12, 1.9, z1 - z0 - 2.4, 0x32485a, FX + 0.04, y, (z0 + z1) / 2));                              // continuous dark glass band
      P.sill.push(box(0.35, 0.34, z1 - z0, 0xc9bdab, FX + 0.12, y - 1.2, (z0 + z1) / 2));                              // pale spandrel
    }
    for (let z = z0 + 1.2; z < z1; z += 3.75) P.trim.push(box(0.42, H - 4, 0.3, 0xcbbfae, FX + 0.14, 4.6 + (H - 4.6) / 2, z));   // vertical mullions of the grid
    P.trim.push(box(14, 3.2, 20, 0x6f665a, FX - 12, H + 1.9, (z0 + z1) / 2), box(4, 4.5, 4, 0xa8a094, FX - 20, H + 2.8, z0 + 8));
    G.add(sign('THE LANDMARK', 12, 1.2, 56, 0xfff6e8)); const s = G.children.at(-1); s.position.set(FX + 0.25, 5.9, (z0 + z1) / 2);
    P.trim.push(box(7, 0.3, 12, 0x6b5a46, FX + 3, 4.4, (z0 + z1) / 2), box(0.3, 4.3, 0.3, 0xb9b2a4, FX + 6.2, 2.2, (z0 + z1) / 2 - 5.5), box(0.3, 4.3, 0.3, 0xb9b2a4, FX + 6.2, 2.2, (z0 + z1) / 2 + 5.5));   // entrance canopy
  }

  // ---------- the Ton Duc Thang museum: a low modern white block with vertical fins, over a lawn ----------
  {
    const z0 = 168, z1 = 202, d = 26, H = 13;
    P.wall.push(box(d, H, z1 - z0, 0xeeeae1, FX - 6 - d / 2, H / 2, (z0 + z1) / 2));
    P.trim.push(box(d + 1.2, 0.6, z1 - z0 + 1.2, 0xd8d2c4, FX - 6 - d / 2, H + 0.3, (z0 + z1) / 2));
    P.dark.push(box(0.14, 4.2, z1 - z0 - 6, 0x2d4452, FX - 6 + 0.05, 2.7, (z0 + z1) / 2), box(0.14, 4.2, z1 - z0 - 6, 0x2d4452, FX - 6 + 0.05, 7.8, (z0 + z1) / 2));
    for (let z = z0 + 1.5; z <= z1 - 1.4; z += 1.6) P.trim.push(box(0.5, 12.4, 0.22, 0xf6f3ea, FX - 6 + 0.35, 6.4, z));        // vertical fins
    P.trim.push(box(3.6, 0.3, z1 - z0 - 4, 0xe2dccc, FX - 6 + 1.8, 5.2, (z0 + z1) / 2));
    P.wall.push(box(5, 0.12, z1 - z0 + 4, 0x5aa83c, FX - 3.5, 0.06, (z0 + z1) / 2));                              // the front lawn
    G.add(sign('BẢO TÀNG TÔN ĐỨC THẮNG', 14, 1.0, 38, 0x2b3a46)); const s = G.children.at(-1); s.position.set(FX - 5.5, 10.6, (z0 + z1) / 2);
  }

  // the footway in front of the whole row, with a bus stop on the plaza between The Landmark and the museum
  P.wall.push(box(4.2, 0.36, 160, 0xcfc9bb, FX + 2, 0.19, 124));
  P.trim.push(box(4.2, 0.12, 1.6, 0x4d6f86, FX + 2.4, 2.7, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 1.7, 1.5, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 3.1, 1.5, 160));

  G.add(mesh(merge(P.wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.12)), mesh(merge(P.trim), std({ roughness: 0.8 })),
    mesh(merge(P.win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.5)), mesh(merge(P.sill), std({ roughness: 0.8 })), mesh(merge(P.dark), glassMaterial()));

  // shade trees and palms on the footway, king palms by the museum lawn
  const trees = [];
  for (let z = 56; z < 210; z += 13) trees.push({ x: FX + 3.3, y: 0.3, z: z + ((z * 7) % 5), ry: z, s: 0.95 + ((z * 3) % 4) * 0.06 });
  G.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees));
  G.add(plant(palm(5), [168, 175, 182, 189, 196].map((z, i) => ({ x: FX - 5, y: 0.1, z, ry: i * 2, s: 0.9 }))));

  // ---------- the river side: the platform on piles, with a band of trees on the bank ----------
  {
    const X0 = 23, X1 = 73, Z0 = 52, Z1 = 168, TOP = 0.45;
    const deck = [], pave = [], rail = [], piles = [], dark = [];
    deck.push(box(X1 - X0, 2.7, Z1 - Z0, 0xaeaca6, (X0 + X1) / 2, TOP - 1.35, (Z0 + Z1) / 2));
    pave.push(box(X1 - X0 - 1, 0.06, Z1 - Z0 - 1, 0xc9c5ba, (X0 + X1) / 2, TOP + 0.03, (Z0 + Z1) / 2));
    for (let z = Z0 + 6; z < Z1 - 2; z += 6) pave.push(box(X1 - X0 - 1, 0.04, 0.3, 0xa9a59a, (X0 + X1) / 2, TOP + 0.08, z));
    for (const [zc, w, d] of [[Z0 + 22, 14, 22], [Z0 + 78, 13, 24]]) pave.push(box(w, 0.07, d, 0xd8a173, X1 - 10, TOP + 0.1, zc));          // the orange paving patches
    dark.push(box(13, 0.08, 46, 0x3a3d40, X1 - 14, TOP + 0.1, Z0 + 58));                                                     // the big dark rectangle
    for (let z = Z0; z <= Z1; z += 4) rail.push(box(0.12, 1.0, 0.12, 0x4a4d50, X1 - 0.3, TOP + 0.55, z), box(0.12, 1.0, 0.12, 0x4a4d50, X0 + 0.3, TOP + 0.55, z));
    rail.push(box(0.1, 0.1, Z1 - Z0, 0x7c8084, X1 - 0.3, TOP + 1.05, (Z0 + Z1) / 2), box(0.1, 0.1, Z1 - Z0, 0x7c8084, X0 + 0.3, TOP + 1.05, (Z0 + Z1) / 2));
    for (let x = X0 + 4; x < X1; x += 8) for (let z = Z0 + 4; z < Z1; z += 12) piles.push(cyl(0.4, 0.4, 3.4, 0x8f8c85, x, -2.0, z, 8));
    G.add(mesh(merge(deck), std({ roughness: 0.95 })), mesh(merge(pave), std({ roughness: 0.9 })), mesh(merge(dark), std({ roughness: 0.6 })), mesh(merge(rail), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(piles), std({ roughness: 0.95 })));
    // a dense band of trees on the bank strip, and a few on the deck
    const bank = [];
    for (let z = Z0 - 6; z < Z1 + 24; z += 5.5) bank.push({ x: 19.5 + ((z * 5) % 3) * 0.4, y: 0.1, z, ry: z * 1.7, s: 0.9 + ((z * 7) % 5) * 0.08 });
    G.add(plant(youngTree(33), bank));
    const dk = [];
    for (let z = Z0 + 8; z < Z1 - 6; z += 18) dk.push({ x: X0 + 4, y: TOP, z, ry: z, s: 0.8 });
    G.add(plant(youngTree(35), dk));
  }
  return G;
}
