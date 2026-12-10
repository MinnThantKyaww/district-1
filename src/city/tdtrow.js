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

  // ---------- Every Half Coffee Roasters: a small two-storey cafe at the south corner of Lotte's wing ----------
  {
    const z0 = 40, z1 = 52, d = 12, H = 8.2;
    P.wall.push(box(d, H, z1 - z0, 0xe6dac7, FX - d / 2, H / 2, (z0 + z1) / 2));
    P.trim.push(box(d + 0.6, 0.5, z1 - z0 + 0.6, 0x8a6a4c, FX - d / 2, H + 0.25, (z0 + z1) / 2), box(2.6, 0.22, z1 - z0 - 1.2, 0x7a5a3c, FX + 1.0, 3.6, (z0 + z1) / 2));
    P.dark.push(box(0.14, 3.0, z1 - z0 - 2.4, 0x2a3a44, FX + 0.05, 1.8, (z0 + z1) / 2));
    facade({ z0, z1, floors: 1, fl: 3.2, y0: 4.2, depth: d, pitch: 3.2 }, P);
    G.add(sign('EVERY HALF COFFEE ROASTERS', 12, 0.9, 40, 0xfff3e0)); const s = G.children.at(-1); s.position.set(FX + 0.2, 5.2, (z0 + z1) / 2);
  }

  // ---------- Saigon Riverside Office Center (4B), the building between Lotte's wing and The Landmark (Street View, Jun 2024):
  // 14 floors in a grey stone-panel frame with teal-green glass ribbons, vertical louvres at the south end, an arched glass bay at the top
  // north corner, a blue bank band over the ground floor and a brown site board at the kerb ----------
  {
    const z0 = 54, z1 = 92, d = 26, NF = 14, fl = 3.5, y0 = 5.5, H = y0 + fl * NF, zc = (z0 + z1) / 2, L = z1 - z0;
    P.wall.push(box(d, H, L, 0xaea99e, FX - d / 2, H / 2, zc));
    P.trim.push(box(d + 0.6, 0.6, L + 0.6, 0x8d887d, FX - d / 2, H + 0.3, zc));
    for (let k = 0; k < NF; k++) {
      const y = y0 + fl * k + fl * 0.52;
      P.win.push(box(0.14, 2.2, L - 6.4, 0x4f9a98, FX + 0.05, y, zc - 1.4));                                          // teal glass ribbon
      P.sill.push(box(0.5, 0.34, L - 5.6, 0xd8d3c8, FX + 0.14, y - 1.28, zc - 1.4), box(0.4, 0.2, L - 5.6, 0xc4beb2, FX + 0.12, y + 1.2, zc - 1.4));
      P.dark.push(box(0.2, 1.7, 3.6, 0x4a4947, FX + 0.08, y, z1 - 2.2));                                              // louvre panels at the south end
    }
    for (let z = z0 + 1.5; z < z1 - 4; z += 3.2) P.trim.push(box(0.3, H - 5, 0.22, 0xe4dfd4, FX + 0.2, 5 + (H - 5) / 2, z));   // mullions
    // the curved glass bay at the top north corner
    for (let k = NF - 5; k < NF; k++) P.dark.push(box(0.5, fl - 0.4, 5.2, 0x2f7f86, FX + 0.35, y0 + fl * k + fl * 0.5, z0 + 3.2));
    P.dark.push(cyl(2.6, 2.6, 0.5, 0x2f7f86, FX + 0.35, H - 0.4, z0 + 3.2, 16, 0, Math.PI / 2));
    P.trim.push(box(12, 3.4, 10, 0xa8a398, FX - 14, H + 2.0, zc), box(0.5, 4.0, 0.5, 0x8a8a8a, FX - 16, H + 4.5, zc + 3));
    // ground floor: grey stone piers, dark glass, a blue bank band and its canopy
    P.dark.push(box(0.14, 3.6, L - 4, 0x2d3a42, FX + 0.05, 2.5, zc));
    for (let z = z0 + 1; z < z1; z += 6.2) P.trim.push(box(1.0, 5.2, 1.0, 0x9a948a, FX + 0.4, 2.6, z));
    P.trim.push(box(0.4, 1.7, 17, 0x1f5fb4, FX + 0.3, 4.8, z1 - 11), box(3.4, 0.3, 17, 0x9a948a, FX + 1.6, 3.9, z1 - 11));
    P.trim.push(box(0.3, 3.2, 14, 0x5a3c30, FX + 2.2, 1.9, z0 + 14));                                                   // the site board at the kerb
    G.add(sign('SAIGON RIVERSIDE OFFICE CENTER', 13, 1.1, 34, 0xf2eadf)); const sb = G.children.at(-1); sb.position.set(FX + 2.4, 2.4, z0 + 14);
  }

  // ---------- The Landmark (2-4 Ton Duc Thang, 16 floors; Street View Jun 2024): a white concrete frame with deep glazed bays, upper floors on the
  // south half opening to cantilevered balconies with tan rails and round columns, an open pergola frame on the roof, three storeys of big square
  // columns at the base with a dark fascia sign, the Vesper bar and a car-park opening ----------
  {
    const z0 = 92, z1 = 138, d = 34, NF = 16, fl = 3.5, y0 = 6.0, H = y0 + fl * NF, zc = (z0 + z1) / 2, L = z1 - z0, nb = 12, step = (L - 1.2) / nb;
    P.wall.push(box(d - 1.8, H, L - 0.4, 0x6f818c, FX - 1.8 - (d - 1.8) / 2, H / 2, zc));                         // the recessed glazed core
    const balc0 = z0 + L * 0.48;                                                                                      // balconies start here and run south
    for (let k = 0; k < NF; k++) {
      const yb = y0 + fl * k, y = yb + fl * 0.5;
      P.win.push(box(0.1, fl - 0.7, L - 1.4, 0x9ec3d6, FX - 1.75, y, zc));
      P.trim.push(box(2.0, 0.42, L, 0xeeebe4, FX - 1.0, yb, zc));                                                    // floor slabs, 2 m proud of the glass
      if (k >= 7) {
        const len = z1 - balc0, zm = (balc0 + z1) / 2;
        P.trim.push(box(2.4, 0.36, len, 0xe6e2da, FX + 1.1, yb + 0.02, zm));                                           // cantilevered balcony
        P.sill.push(box(0.07, 0.95, len, 0xd9a95c, FX + 2.25, yb + 0.7, zm), box(0.1, 0.1, len, 0xe9c77a, FX + 2.25, yb + 1.2, zm));   // tan rails
        if (k % 2 === 1) for (let j = 0; j < nb; j++) { const z = z0 + 0.6 + j * step; if (z > balc0) P.trim.push(cyl(0.22, 0.22, fl * 2 - 0.4, 0xf0ede6, FX + 1.9, yb - fl + fl, z, 10)); }   // round columns under the balconies
      }
    }
    for (let j = 0; j <= nb; j++) { const z = z0 + 0.6 + j * step; P.trim.push(box(0.8, H - 6, 0.7, 0xf0ede6, FX - 0.4, 6 + (H - 6) / 2, z)); }   // the frame's vertical piers
    // the roof pergola: piers, a long beam and cross beams
    for (let j = 0; j <= nb; j += 2) { const z = z0 + 0.6 + j * step; P.trim.push(box(0.7, 1.8, 0.7, 0xf0ede6, FX - 0.4, H + 0.9, z), box(d - 1, 0.4, 0.55, 0xeeebe4, FX - d / 2, H + 1.7, z)); }
    P.trim.push(box(0.7, 0.45, L, 0xf0ede6, FX - 0.4, H + 1.75, zc), box(0.7, 0.45, L, 0xf0ede6, FX - d + 1.5, H + 1.75, zc));
    // the base: big square columns, a dark fascia with the name, glazed lobby, the Vesper bar and the car-park opening
    for (let j = 0; j <= 6; j++) P.trim.push(box(1.3, 6, 1.3, 0xe2ded6, FX + 0.3, 3, z0 + 1 + j * (L - 2) / 6));
    P.trim.push(box(3.6, 0.5, 16, 0xd7d3ca, FX + 1.8, 5.7, z1 - 10));
    P.dark.push(box(0.14, 4.2, 14, 0x24323c, FX - 0.5, 2.5, z1 - 10), box(0.14, 3.0, 8, 0x24323c, FX - 0.5, 2.0, z0 + 17));
    P.wall.push(box(0.2, 3.2, 12, 0x15181c, FX - 0.4, 1.8, z0 + 7));                                                   // the dark car-park opening
    P.dark.push(box(0.5, 1.3, 9, 0x39434d, FX + 0.2, 5.2, z1 - 10));                                                   // fascia
    G.add(sign('The Landmark', 8, 1.0, 54, 0xe8e8ec)); const s1 = G.children.at(-1); s1.position.set(FX + 0.5, 5.2, z1 - 10);
    P.dark.push(box(0.4, 1.0, 7, 0x2a2024, FX + 0.1, 3.9, z0 + 17));
    G.add(sign('Vesper', 5, 0.9, 54, 0xe36a8e)); const s2 = G.children.at(-1); s2.position.set(FX + 0.4, 3.9, z0 + 17);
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
