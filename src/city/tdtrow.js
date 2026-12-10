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
  return lx > -62 && lx < -17 && lz > 36 && lz < 250;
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

  // ---------- the Ton Duc Thang museum (from Street View): a salmon-brick base under a boxy upper floor wrapped in white horizontal louvres,
  // a flower-mural hoarding along the footway, a gate with a guard booth, and a brown name board ----------
  {
    const z0 = 172, z1 = 204, zc = (z0 + z1) / 2, BX = FX - 8, UX = FX - 6.5, DB = 18, DU = 17, HB = 4.6, HT = 13.2;
    P.wall.push(box(DB, HB, z1 - z0 - 4, 0xc99a86, BX - DB / 2, HB / 2, zc));                                              // salmon brick base
    for (let y = 0.5; y < HB; y += 0.5) P.sill.push(box(0.06, 0.05, z1 - z0 - 4.2, 0xa87a68, BX + 0.02, y, zc));             // brick courses
    P.dark.push(box(0.14, 3.2, z1 - z0 - 8, 0x2d3d48, BX + 0.05, 2.4, zc));                                                  // dark glazed entrance wall
    P.trim.push(box(0.5, 0.2, z1 - z0 - 7.6, 0xd9d4ca, BX + 0.15, 4.0, zc), box(0.3, 0.2, 5, 0x8c5e48, BX + 0.1, 3.5, zc + 6)); // lintel, entrance canopy
    for (const z of [zc - 10, zc - 2, zc + 6, zc + 14]) P.trim.push(box(0.5, 3.3, 0.5, 0xe0d4c6, BX + 0.1, 1.8, z));          // slim columns
    P.wall.push(box(DU, HT - HB, z1 - z0, 0x8d9498, UX - DU / 2, (HT + HB) / 2, zc));                                       // the upper block: a dim core ...
    for (let y = HB + 0.3, k = 0; y < HT - 0.1; y += 0.62, k++) {                                                              // ... wrapped in horizontal louvres
      const c = k % 5 === 0 ? 0xd5d9dc : 0xe9ecee;
      P.trim.push(box(0.3, 0.36, z1 - z0 + 0.3, c, UX + 0.12, y, zc), box(DU + 0.3, 0.36, 0.3, c, UX - DU / 2, y, z0 - 0.12), box(DU + 0.3, 0.36, 0.3, c, UX - DU / 2, y, z1 + 0.12));
    }
    P.trim.push(box(DU + 0.6, 0.4, z1 - z0 + 0.6, 0xf1f3f4, UX - DU / 2, HT + 0.1, zc));                                      // roof edge
    for (const z of [zc - 6, zc + 6]) { P.sill.push(cyl(0.05, 0.05, 5.5, 0xcfd3d6, UX - 2, HT + 2.9, z, 6)); P.trim.push(box(0.04, 1.0, 1.6, 0xc8281e, UX - 2, HT + 5.2, z + 0.85)); } // flagpoles and flags
    P.wall.push(box(9, 0.1, 40, 0xc7b9aa, FX - 4.6, 0.07, zc - 4));                                                            // the paved forecourt behind the hoarding
    for (let z = z0 - 8; z < z1 + 4; z += 1.2) P.sill.push(box(9, 0.02, 0.1, 0xb99f92, FX - 4.6, 0.13, z));                      // paving joints
    // the hoarding: a yellow banner wall with flower panels, red wave and blue skirt, broken by the gate
    const hx = FX - 1.2, h0 = z0 + 4;
    P.wall.push(box(0.18, 3.1, z1 + 2 - h0, 0xf3c24c, hx, 1.55, (h0 + z1 + 2) / 2), box(0.2, 0.5, z1 + 2 - h0, 0xd23a2c, hx, 0.5, (h0 + z1 + 2) / 2), box(0.22, 0.2, z1 + 2 - h0, 0x2f78c0, hx, 0.12, (h0 + z1 + 2) / 2));
    const pan = [0xe8dcec, 0xd9809f, 0x86b650, 0xf1c232, 0xb88bd0, 0xe5a3b8, 0xf1c232];
    for (let z = h0 + 2.4, k = 0; z < z1 + 1; z += 4.4, k++) P.trim.push(box(0.06, 1.8, 3.6, pan[k % pan.length], hx + 0.12, 1.9, z));
    P.wall.push(box(0.3, 3.0, 0.3, 0x6e6a60, hx, 1.5, h0 - 0.2));
    // the gate: guard booth and the brown name board on the north side of the gate
    P.wall.push(box(2.6, 2.7, 3.2, 0xeeeae2, BX + 3, 1.35, z0 - 3.6), box(2.9, 0.3, 3.5, 0x9a9fa3, BX + 3, 2.8, z0 - 3.6));
    P.dark.push(box(0.12, 1.2, 2.2, 0x2d3d48, BX + 3 + 1.33, 1.7, z0 - 3.6));
    P.wall.push(box(0.5, 1.9, 4.4, 0x7a5a45, FX - 3.2, 0.95, z0 + 1.2));
    // the old ochre Ba Son building to the north, behind the hoarding, with arched upper windows and a grey hip roof
    { const oz0 = 146, oz1 = 170, ox = FX - 9, od = 22, oh = 7.4;
      P.wall.push(box(od, oh, oz1 - oz0, 0xe2b872, ox - od / 2, oh / 2, (oz0 + oz1) / 2), box(od + 0.6, 0.35, oz1 - oz0 + 0.6, 0xf0d6a4, ox - od / 2, oh + 0.1, (oz0 + oz1) / 2));
      P.trim.push(box(od, 0.9, oz1 - oz0, 0x6d7278, ox - od / 2, oh + 0.7, (oz0 + oz1) / 2));
      for (let z = oz0 + 1.6; z < oz1 - 1; z += 2.6) P.dark.push(box(0.12, 1.5, 1.1, 0x4b5a63, ox + 0.04, 5.2, z), box(0.12, 1.3, 1.0, 0x4b5a63, ox + 0.04, 2.2, z));
      // white building to the south of the museum: pale concrete bands with grey balcony rails
      const sz0 = 206, sz1 = 232, sx = FX - 8.5, sd = 18, sh = 22;
      P.wall.push(box(sd, sh, sz1 - sz0, 0xf1efe8, sx - sd / 2, sh / 2, (sz0 + sz1) / 2));
      for (let y = 3.2; y < sh; y += 3.2) { P.trim.push(box(0.9, 0.25, sz1 - sz0, 0xd9d6cc, sx + 0.3, y, (sz0 + sz1) / 2)); P.dark.push(box(0.12, 2.0, sz1 - sz0 - 3, 0x5f7f90, sx + 0.04, y + 1.4, (sz0 + sz1) / 2)); P.sill.push(box(0.1, 0.6, sz1 - sz0, 0x6b7075, sx + 0.9, y + 0.3, (sz0 + sz1) / 2)); }
      // the hoarding continues in front of the ochre building
      const nx = FX - 1.2;
      P.wall.push(box(0.18, 3.1, 20, 0xf3c24c, nx, 1.55, 157), box(0.2, 0.5, 20, 0xd23a2c, nx, 0.5, 157), box(0.22, 0.2, 20, 0x2f78c0, nx, 0.12, 157));
      [0xe8dcec, 0x86b650, 0xd9809f, 0xf1c232].forEach((c, k) => P.trim.push(box(0.06, 1.8, 3.6, c, nx + 0.12, 1.9, 149.4 + k * 4.4)));
      // vendors' umbrellas, a pink flower sculpture on a turf plinth, red patterned pavers at the corner
      [[0xd9899a, 181], [0xd8402e, 184], [0xcdb59a, 187]].forEach(([c, z]) => { P.sill.push(cyl(0.03, 0.03, 1.9, 0x8a8a8a, FX + 0.9, 1.0, z, 6)); P.trim.push(cyl(0.08, 1.15, 0.5, c, FX + 0.9, 2.1, z, 12)); });
      P.wall.push(box(1.3, 0.5, 1.3, 0x5a9a3c, FX + 1.2, 0.45, 160), box(0.5, 4.6, 0.25, 0xe7ebee, FX + 1.2, 2.8, 160), box(0.2, 4.4, 0.18, 0x3a62a8, FX + 1.22, 2.7, 160.2));
      [[3.9, 0.7], [4.7, -0.4], [5.4, 0.3]].forEach(([y, dz]) => P.trim.push(ball(0.38, 0xd8456f, FX + 1.2, y, 160 + dz, 1)));
      P.trim.push(box(4, 0.02, 12, 0xc27a72, FX + 2, 0.385, 200), box(0.5, 0.02, 12, 0xe0d4c6, FX + 3.6, 0.39, 200));
    }
    G.add(sign('TÔN ĐỨC THẮNG', 4.0, 0.6, 52, 0xf0e2c8)); const sb = G.children.at(-1); sb.position.set(FX - 2.93, 1.45, z0 + 1.2);
    G.add(sign('MUSEUM', 4.0, 0.5, 46, 0xf0e2c8)); const sc = G.children.at(-1); sc.position.set(FX - 2.93, 0.85, z0 + 1.2);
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
  G.add(plant(palm(5), [182, 191, 199].map((z, i) => ({ x: FX - 4.4, y: 0.12, z, ry: i * 2, s: 0.8 }))));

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
