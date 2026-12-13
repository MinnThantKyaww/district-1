// The Ton Duc Thang frontage south of Lotte Hotel, from the Google satellite view and Maps pins:
//   west side (city), going south: Every Half Coffee Roasters (a low cafe), the 4B office building with a motorbike-rescue shopfront,
//   The Landmark (5B, 16 floors, tiered tan block with dark window bands; Hyundai Merchant Marine has offices in it), a bus stop and
//   a plaza, then the Ton Duc Thang museum (a low modern white block with fins and a lawn);
//   east side (river): a long concrete riverside platform (the EDULaR / Bach Dang wharf deck) with orange paving patches, a dark
//   sunken rectangle, a rail, lamps and a band of trees on the bank.
// Local frame: origin on the road centre at world (-230, 139), +x toward the river, +z south along the road (bearing -0.253 rad).
import * as THREE from 'three';
import { box, cyl, ball, merge, mesh, canvasTexture, instances } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, shadeTree, palm, youngTree, shrub, flowerClump, leafMaterial } from './plants.js';
import { glowAtNight } from './paint.js';

export const ROW = { x: -230, z: 139, ry: -0.253 };
// the motorbikes parked in a row on the footway in front of the cream café block (Street View: a packed row under the café); world spots
// for life.js to build with parkedBikes(), the same way as BD_BIKES
export const TDT_BIKES = (() => {
  const c = Math.cos(ROW.ry), sn = Math.sin(ROW.ry), out = [];
  for (let i = 0; i < 15; i++) {
    const lx = -30 + 5.6 + (i % 2) * 0.5, lz = 275.2 + i * 1.12;
    out.push({ x: ROW.x + lx * c + lz * sn, y: 0.3, z: ROW.z - lx * sn + lz * c, ry: ROW.ry + Math.PI / 2 + (i % 3 - 1) * 0.12, base: ROW.ry + Math.PI / 2 });
  }
  return out;
})();
export function inSouthRow(x, z) {
  const c = Math.cos(ROW.ry), s = Math.sin(ROW.ry), dx = x - ROW.x, dz = z - ROW.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return lx > -62 && lx < -17 && lz > 36 && lz < 329;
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
// a flat board painted with a canvas (facing +x like sign()): backgrounds and text drawn by `paint`
const board = (w, h, px, paint) => {
  const m = new THREE.MeshBasicMaterial({ map: canvasTexture(px, Math.max(32, Math.round(px * h / w)), (c, cw, ch) => paint(c, cw, ch)), toneMapped: false });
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
    P.wall.push(box(2.6, 2.7, 3.2, 0xe8bc5a, BX + 3, 1.35, 213.5), box(2.9, 0.3, 3.5, 0xdcd2b8, BX + 3, 2.8, 213.5)); P.trim.push(cyl(0.2, 2.5, 1.1, 0xa8452f, BX + 3, 3.5, 213.5, 4, 0, 0, Math.PI / 4));
    P.dark.push(box(0.12, 1.2, 2.2, 0x2d3d48, BX + 3 + 1.33, 1.7, 213.5));
    P.wall.push(box(0.5, 1.9, 4.4, 0x7a5a45, FX - 3.2, 0.95, 205.8));
    // the old Ba Son barracks, one long street front (Street View, Mar 2026), north to south: the arched end wing with the pale hip roof, the
    // four-floor loggia block with the gate in its middle, the five-floor yellow window block, a tall cream block with dark vertical glazing,
    // and a low red cafe. All yellow ochre with cream bands, white balustrades, green shutters and anchor emblems.
    { const OX = FX - 9, YEL = 0xe9bd62, YEL2 = 0xedc673, CRM = 0xf4e8c8, GRN = 0x2f5a44, SHD = 0x7a6a50, GZ = 247;
      const arch = (x, y, z, w, h, c) => { P.dark.push(box(0.12, h, w, c, x, y, z)); P.dark.push(cyl(w / 2, w / 2, 0.12, c, x, y + h / 2, z, 14, 0, Math.PI / 2)); };
      // a window with real depth: cream frame, dark glass, a mullion, a sill and a lintel
      const win = (x, y, z, w, h, fc = CRM) => {
        P.trim.push(box(0.2, h + 0.3, w + 0.3, fc, x + 0.05, y, z), box(0.3, 0.14, w + 0.6, CRM, x + 0.1, y - h / 2 - 0.2, z), box(0.3, 0.14, w + 0.5, CRM, x + 0.1, y + h / 2 + 0.22, z));
        P.dark.push(box(0.12, h, w, 0x3d4f56, x + 0.16, y, z), box(0.1, h, 0.38, 0x3f6e52, x + 0.22, y, z - w / 2 - 0.24), box(0.1, h, 0.38, 0x3f6e52, x + 0.22, y, z + w / 2 + 0.24)); P.trim.push(box(0.08, h, 0.07, CRM, x + 0.2, y, z), box(0.08, 0.07, w, CRM, x + 0.2, y + h * 0.1, z), box(0.14, 0.3, 0.3, CRM, x + 0.14, y + h / 2 + 0.38, z));
      };
      const anchor = (x, y, z) => { P.dark.push(box(0.1, 0.9, 0.12, 0x3a3a3a, x + 0.1, y, z), box(0.1, 0.12, 0.6, 0x3a3a3a, x + 0.1, y + 0.2, z), box(0.1, 0.12, 0.8, 0x3a3a3a, x + 0.1, y - 0.3, z)); };
      const plinth = (d, z0w, z1w) => P.wall.push(box(0.9, 0.7, z1w - z0w, 0xd9caa0, OX + 0.2, 0.35, (z0w + z1w) / 2));
      // --- end wing z 214..232: two floors, arched windows, corner pilasters, pale pyramid roof
      { const z0w = 214, z1w = 232, d = 14, zc = (z0w + z1w) / 2;
        P.wall.push(box(d, 11, z1w - z0w, YEL, OX - d / 2, 5.5, zc));
        for (const y of [4.6, 8.8]) P.trim.push(box(0.5, 0.3, z1w - z0w + 0.4, CRM, OX + 0.2, y, zc));
        P.trim.push(box(0.8, 0.5, z1w - z0w + 0.6, CRM, OX + 0.3, 11.2, zc), box(0.5, 0.9, z1w - z0w + 0.3, CRM, OX + 0.15, 10.5, zc));
        for (const z of [z0w + 0.4, z1w - 0.4]) P.trim.push(box(0.6, 11, 0.8, CRM, OX + 0.3, 5.5, z));
        for (const z of [zc - 3.4, zc + 3.4]) { arch(OX + 0.08, 7.0, z, 1.7, 3.4, GRN); P.trim.push(box(0.3, 0.3, 2.6, CRM, OX + 0.2, 8.95, z), box(0.3, 0.2, 2.4, CRM, OX + 0.2, 5.2, z)); anchor(OX + 0.1, 9.9, z); }
        for (const z of [zc - 3.4, zc, zc + 3.4]) arch(OX + 0.08, 2.4, z, 1.7, 3.4, GRN);
        P.trim.push(cyl(0.3, 8.6, 3.2, 0xbfd3c6, OX - d / 2, 12.8, zc, 4, 0, 0, Math.PI / 4));
        plinth(d, z0w, z1w);
      }
      // --- loggia block z 232..272: four floors, open arcaded galleries, a raised central pavilion with the star emblem
      { const z0w = 232, z1w = 262, d = 13, zc = (z0w + z1w) / 2, H = 15.6;
        P.wall.push(box(d, H, z1w - z0w, YEL2, OX - d / 2, H / 2, zc));
        for (const y of [3.9, 7.8, 11.7, 15.5]) P.trim.push(box(0.5, 0.3, z1w - z0w + 0.4, CRM, OX + 0.2, y, zc));
        P.trim.push(box(0.7, 0.5, z1w - z0w + 0.6, CRM, OX + 0.3, 15.9, zc));
        for (const y of [3.7, 7.6, 11.5, 15.2]) for (let z = z0w + 0.3; z < z1w; z += 0.55) P.trim.push(box(0.4, 0.14, 0.26, CRM, OX + 0.2, y, z));   // dentils under each cornice
        for (let z = z0w; z <= z1w + 0.01; z += 3.4) P.trim.push(box(0.5, H, 0.5, CRM, OX + 0.3, H / 2, z), box(0.7, 0.4, 0.7, CRM, OX + 0.34, 0.5, z), box(0.7, 0.4, 0.7, CRM, OX + 0.34, H - 0.2, z));   // full-height pilasters
        for (let z = z0w + 1.7; z < z1w - 1; z += 3.4) {
          arch(OX + 0.08, 2.1, z, 1.4, 2.4, GRN);
          for (const [y0, y1] of [[3.9, 7.8], [7.8, 11.7], [11.7, 15.4]]) {
            P.dark.push(box(0.5, y1 - y0 - 0.9, 3.0, 0xd7924f, OX - 0.05, (y0 + y1) / 2 + 0.2, z), cyl(1.5, 1.5, 0.5, 0xb97440, OX - 0.05, y1 - 0.7, z, 14, 0, Math.PI / 2), cyl(1.5, 1.5, 0.08, 0xe9a867, OX + 0.12, y1 - 0.7, z, 14, 0, Math.PI / 2));
            P.trim.push(box(0.5, y1 - y0 - 0.4, 0.4, CRM, OX + 0.3, (y0 + y1) / 2, z - 1.7), box(0.6, 0.9, 3.4, CRM, OX + 0.3, y0 + 0.45, z));
            for (let k = -1.3; k <= 1.3; k += 0.43) P.trim.push(box(0.08, 0.7, 0.07, CRM, OX + 0.55, y0 + 0.95, z + k));                      // balusters
          }
          anchor(OX + 0.1, 14.6, z - 1.7);
        }
        const pz0 = GZ - 7, pz1 = GZ + 7;                                                                                                // central pavilion
        P.wall.push(box(d + 0.8, 3.0, pz1 - pz0, YEL2, OX - d / 2 + 0.4, 17.0, GZ), box(1.0, 0.4, pz1 - pz0 + 0.8, CRM, OX + 0.35, 18.6, GZ));
        P.trim.push(cyl(2.3, 2.3, 0.5, CRM, OX + 0.3, 19.0, GZ, 18, 0, Math.PI / 2));
        P.sill.push(cyl(1.5, 1.5, 0.12, 0xd9b345, OX + 0.5, 19.0, GZ, 20, 0, Math.PI / 2));                                                  // the gold star disc
        P.sill.push(cyl(1.0, 1.0, 0.1, 0xb8262c, OX + 0.58, 19.0, GZ, 5, 0, Math.PI / 2));
        plinth(d, z0w, z1w);
      }
      // --- yellow window block z 272..312: five floors of paired windows between white band courses, two floors with small balconies
      { const z0w = 262, z1w = 274, d = 14, zc = (z0w + z1w) / 2, FL = 3.5, NF = 4, H = FL * NF + 0.5;
        P.wall.push(box(d, H, z1w - z0w, YEL, OX - d / 2, H / 2, zc));
        for (let k = 1; k <= NF; k++) P.trim.push(box(0.6, 0.28, z1w - z0w + 0.3, CRM, OX + 0.22, k * FL, zc));
        P.trim.push(box(0.9, 0.5, z1w - z0w + 0.5, CRM, OX + 0.3, H + 0.15, zc), box(0.3, 0.9, z1w - z0w, YEL2, OX + 0.1, H - 0.7, zc));
        for (let k = 0; k < NF; k++) for (let z = z0w + 2.2; z < z1w - 1; z += 3.6) {
          win(OX + 0.04, k * FL + 1.95, z, 1.1, 1.7, 0x2f5a44); win(OX + 0.04, k * FL + 1.95, z + 1.4, 1.1, 1.7, 0x2f5a44);
          if ((k === 1 || k === 3) && z < z0w + 14) P.trim.push(box(0.7, 0.14, 2.6, CRM, OX + 0.5, k * FL + 0.9, z + 0.7), box(0.06, 0.8, 2.6, 0xdad0b6, OX + 0.82, k * FL + 1.4, z + 0.7));
        }
        for (const z of [z0w + 0.4, z1w - 0.4]) P.trim.push(box(0.5, H, 0.7, CRM, OX + 0.25, H / 2, z));
        plinth(d, z0w, z1w);
        P.wall.push(box(6, 2.4, 8, 0xc9c2b2, OX - 8, H + 1.2, zc));                                                                       // roof plant room
      }
      // --- tall cream block z 274..294 (Street View): eight floors, five tall arched dark-glass strips between wide cream piers, a ground floor of
      // open shops with festive red lanterns, pink flowers and umbrellas, a dark timber pergola on the roof and a blank red-and-white billboard
      { const z0w = 274, z1w = 294, d = 14, zc = (z0w + z1w) / 2, H = 27, GF = 4.6;
        P.wall.push(box(d, H, z1w - z0w, 0xebe5d0, OX - d / 2, H / 2, zc));   // Street View: off-white cream, not yellow
        const n = 5, pitch = (z1w - z0w) / n;
        for (let k = 0; k < n; k++) { const z = z0w + (k + 0.5) * pitch;
          P.dark.push(box(0.14, H - GF - 3.2, 2.3, 0x27384a, OX + 0.06, GF + (H - GF - 3.2) / 2, z), cyl(1.15, 1.15, 0.14, 0x27384a, OX + 0.06, H - 3.2, z, 16, 0, Math.PI / 2));
          for (let y = GF + 3.2; y < H - 3.2; y += 3.2) P.trim.push(box(0.1, 0.12, 2.3, 0xcfc6ac, OX + 0.12, y, z));
          P.trim.push(box(0.45, H - GF, 0.7, 0xf1ecda, OX + 0.22, GF + (H - GF) / 2, z0w + k * pitch)); }
        P.trim.push(box(0.45, H - GF, 0.7, 0xf4ead0, OX + 0.22, GF + (H - GF) / 2, z1w), box(0.9, 0.5, z1w - z0w + 0.5, 0xf4ead0, OX + 0.3, H + 0.2, zc), box(0.6, 0.25, z1w - z0w, 0xf4ead0, OX + 0.2, GF, zc));
        P.dark.push(box(0.14, 3.4, z1w - z0w - 1.6, 0x2d2622, OX + 0.06, 2.1, zc));
        // festive paper lanterns on a cord under the first-floor line: red drums with gold caps, bases and short tassels
        P.sill.push(box(0.04, 0.04, z1w - z0w - 1, 0x4a3426, OX + 1.0, 3.95, zc));
        for (let z = z0w + 0.9; z < z1w - 0.5; z += 1.1) { P.sill.push(cyl(0.3, 0.3, 0.6, 0xc9251c, OX + 1.0, 3.55, z, 12), cyl(0.12, 0.12, 0.1, 0xd9b345, OX + 1.0, 3.9, z, 8), cyl(0.12, 0.12, 0.08, 0xd9b345, OX + 1.0, 3.22, z, 8), cyl(0.025, 0.025, 0.4, 0xd9b345, OX + 1.0, 2.95, z, 4)); }
        // a long stone planter along the shopfront: a clipped green hedge dotted with small pink and white blossoms
        P.wall.push(box(1.0, 0.6, z1w - z0w - 3, 0xcfc4ae, OX + 1.7, 0.3, zc), box(0.8, 0.7, z1w - z0w - 3.4, 0x3f7a35, OX + 1.7, 0.95, zc));
        for (let k = 0; k < 46; k++) { const z = z0w + 2 + (k * 0.37) % (z1w - z0w - 4), o = ((k * 7) % 5 - 2) * 0.13; P.trim.push(ball(0.11, k % 3 ? 0xe86aa6 : 0xf7e6ee, OX + 1.7 + o, 1.38 + (k % 4) * 0.03, z, 0)); }
        for (const z of [z0w + 4, zc, z1w - 4]) { P.sill.push(cyl(0.04, 0.04, 2.4, 0xcfcfcf, OX + 3.6, 1.2, z, 6)); P.trim.push(cyl(0.06, 1.3, 0.55, [0xe9d3b0, 0xd4887f, 0xe9d3b0][Math.round(z) % 3], OX + 3.6, 2.5, z, 10)); }
        P.wall.push(box(d - 3, 0.8, z1w - z0w - 1, 0x4a3426, OX - d / 2 - 1.2, H + 0.6, zc));
        for (let z = z0w + 1; z < z1w; z += 1.2) P.wall.push(box(d - 2, 0.12, 0.2, 0x3a281c, OX - d / 2 - 1.2, H + 1.15, z));
        P.wall.push(box(0.3, 1.2, z1w - z0w - 6, 0x2c2c2c, OX - 1.4, H + 1.4, zc), box(0.25, 3.4, z1w - z0w - 5.5, 0x1d4e9e, OX - 1.2, H + 3.3, zc), box(0.3, 0.3, z1w - z0w - 5.4, 0xf6f0e4, OX - 1.2, H + 5.1, zc), box(0.3, 0.3, z1w - z0w - 5.4, 0xf6f0e4, OX - 1.2, H + 1.7, zc));
        for (let z = z0w + 3.6; z < z1w - 3; z += 1.7) { P.wall.push(box(1.0, 0.06, 0.06, 0x3a3a3a, OX - 0.7, H + 5.55, z)); P.trim.push(box(0.22, 0.14, 0.22, 0xfff3cf, OX - 0.15, H + 5.62, z)); }
        // Street View (Jun 2024): the roof carries a stack of boards: a big orange one, a strip of red and blue over a dark frame, and the GS25
        // letters at the left end; the ground floor has a black fascia with the café name. Brand names used: KIM NGÂN, itel, METRANG COFFEE, GS25
        // (no phone numbers or web addresses).
        const bw = z1w - z0w - 5.4, bd = z1w - z0w - 6;
        const orange = board(bw, 3.0, 1024, (c, cw, ch) => { c.fillStyle = '#ef8a22'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#fbe3b4'; c.fillRect(0, 0, cw, ch * 0.09); c.fillRect(0, ch * 0.91, cw, ch * 0.09);
          c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cw * 0.17, ch * 0.5); c.lineTo(cw * 0.25, ch * 0.2); c.lineTo(cw * 0.33, ch * 0.5); c.lineTo(cw * 0.25, ch * 0.8); c.closePath(); c.fill();
          c.fillStyle = '#c8202a'; c.beginPath(); c.moveTo(cw * 0.2, ch * 0.5); c.lineTo(cw * 0.25, ch * 0.34); c.lineTo(cw * 0.30, ch * 0.5); c.lineTo(cw * 0.25, ch * 0.66); c.closePath(); c.fill();
          c.fillStyle = '#ffffff'; c.font = `800 ${ch * 0.42}px "Helvetica Neue", Arial, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('KIM NGÂN', cw * 0.37, ch * 0.5); });
        orange.position.set(OX - 1.2 + 0.135, H + 3.3, zc);
        const strip = board(bd, 1.1, 1024, (c, cw, ch) => { c.fillStyle = '#d8232a'; c.fillRect(0, 0, cw * 0.4, ch); c.fillStyle = '#1d4e9e'; c.fillRect(cw * 0.4, 0, cw * 0.6, ch);
          c.fillStyle = '#ffffff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `italic 800 ${ch * 0.62}px "Helvetica Neue", Arial, sans-serif`; c.fillText('itel', cw * 0.2, ch * 0.52);
          c.font = `800 ${ch * 0.5}px "Helvetica Neue", Arial, sans-serif`; c.fillText('METRANG COFFEE', cw * 0.7, ch * 0.52); });
        strip.position.set(OX - 1.4 + 0.155, H + 1.4, zc);
        const gs = board(3.0, 1.3, 256, (c, cw, ch) => { c.clearRect(0, 0, cw, ch); c.font = `900 ${ch * 0.78}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = ch * 0.1; c.strokeStyle = '#ffffff'; c.strokeText('GS25', cw / 2, ch / 2); c.fillStyle = '#1aa3c7'; c.fillText('GS25', cw / 2, ch / 2); });
        gs.material.transparent = true; gs.material.depthWrite = false;
        gs.position.set(OX - 1.2 + 0.2, H + 1.9, z0w + 1.5);
        const fascia = board(z1w - z0w - 1.6, 0.8, 1024, (c, cw, ch) => { c.fillStyle = '#16120f'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#d9b345'; c.fillRect(0, 0, cw, 3); c.fillRect(0, ch - 3, cw, 3);
          c.strokeStyle = '#d9b345'; c.lineWidth = ch * 0.07; c.beginPath(); c.arc(cw * 0.1, ch / 2, ch * 0.34, 0, Math.PI * 2); c.stroke();
          c.fillStyle = '#d9b345'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = `700 ${ch * 0.4}px "Helvetica Neue", Arial, sans-serif`; c.fillText('M', cw * 0.1, ch * 0.54);
          c.fillStyle = '#f1ecda'; c.font = `800 ${ch * 0.5}px "Helvetica Neue", Arial, sans-serif`; c.fillText('METRANG COFFEE', cw * 0.55, ch * 0.54); });
        fascia.position.set(OX + 0.22, 4.2, zc);
        G.add(orange, strip, gs, fascia);
        // the side and the back (Street View, Thi Sách side): the same tall arched dark-glass strips between cream piers as the front, a cornice
        // all round under the roof, and a shop floor of glass with a black GS25 fascia on the back; the north end is hidden by the yellow neighbour
        { const xb = OX - d, CRM2 = 0xf1ecda, DK = 0x27384a;
          P.trim.push(box(d + 1.0, 0.5, z1w - z0w + 1.0, CRM2, OX - d / 2 + 0.1, H + 0.2, zc), box(d + 0.5, 0.3, z1w - z0w + 0.5, CRM2, OX - d / 2 + 0.1, H - 0.9, zc));
          // back face (faces -x)
          for (let k = 0; k < n; k++) { const z = z0w + (k + 0.5) * pitch;
            P.dark.push(box(0.14, H - GF - 3.2, 2.3, DK, xb - 0.06, GF + (H - GF - 3.2) / 2, z), cyl(1.15, 1.15, 0.14, DK, xb - 0.06, H - 3.2, z, 16, 0, Math.PI / 2));
            for (let y = GF + 3.2; y < H - 3.2; y += 3.2) P.trim.push(box(0.1, 0.12, 2.3, 0xcfc6ac, xb - 0.12, y, z));
            P.trim.push(box(0.45, H - GF, 0.7, CRM2, xb - 0.22, GF + (H - GF) / 2, z0w + k * pitch)); }
          P.trim.push(box(0.45, H - GF, 0.7, CRM2, xb - 0.22, GF + (H - GF) / 2, z1w), box(0.6, 0.25, z1w - z0w, CRM2, xb - 0.2, GF, zc));
          P.dark.push(box(0.14, 3.4, z1w - z0w - 1.6, 0x2d2622, xb - 0.06, 2.1, zc));
          for (let z = z0w + 1.4; z < z1w - 1; z += 3.2) P.trim.push(box(0.1, 3.4, 0.1, 0xe9eef0, xb - 0.12, 2.1, z));
          // south face above the red cafe (faces +z): three strips
          const sp = d / 3;
          for (let k = 0; k < 3; k++) { const x = xb + (k + 0.5) * sp;
            P.dark.push(box(2.3, H - 8.6 - 3.2, 0.14, DK, x, 8.6 + (H - 8.6 - 3.2) / 2, z1w + 0.06), cyl(1.15, 1.15, 0.14, DK, x, H - 3.2, z1w + 0.06, 16, Math.PI / 2, 0));
            for (let y = 11.8; y < H - 3.2; y += 3.2) P.trim.push(box(2.3, 0.12, 0.1, 0xcfc6ac, x, y, z1w + 0.12));
            P.trim.push(box(0.7, H - 8.6, 0.45, CRM2, xb + k * sp, 8.6 + (H - 8.6) / 2, z1w + 0.22)); }
          P.trim.push(box(0.7, H - 8.6, 0.45, CRM2, OX, 8.6 + (H - 8.6) / 2, z1w + 0.22));
          const gsb = board(6.0, 1.0, 512, (c, cw, ch) => { c.fillStyle = '#14171a'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#1aa3c7'; c.fillRect(0, 0, cw, ch * 0.08); c.fillStyle = '#ffffff'; c.font = `900 ${ch * 0.7}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GS25', cw / 2, ch * 0.54); });
          gsb.rotation.y = -Math.PI / 2; gsb.position.set(xb - 0.3, 4.3, z1w - 5);
          G.add(gsb);
          // heavier cornice: a projecting top slab and a row of small brackets under it on the back and south faces
          P.trim.push(box(d + 1.5, 0.35, z1w - z0w + 1.5, 0xe9e2cc, OX - d / 2 + 0.1, H + 0.55, zc), box(d + 0.9, 0.22, z1w - z0w + 0.9, 0xd9d0b6, OX - d / 2 + 0.1, H - 0.2, zc));
          for (let z = z0w + 0.4; z < z1w; z += 0.9) P.trim.push(box(0.35, 0.4, 0.3, 0xf1ecda, xb - 0.5, H - 0.55, z));
          for (let x = xb + 0.4; x < OX; x += 0.9) P.trim.push(box(0.3, 0.4, 0.35, 0xf1ecda, x, H - 0.55, z1w + 0.5));
          // Street View (Jun 2024): on the corner side the roof carries a big blue HYOSUNG board with a green strip, and white KHAI HOAN LAND
          // boards lie along the cornice (guess: put on the back and south faces; real brand names, no phone numbers or web addresses)
          const hy = board(bd * 0.8, 3.2, 1024, (c, cw, ch) => { c.fillStyle = '#1b4fa3'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#2f9a4a'; c.fillRect(0, ch * 0.9, cw, ch * 0.1);
            c.fillStyle = '#ffffff'; c.font = `600 ${ch * 0.5}px Georgia, "Times New Roman", serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HYOSUNG', cw * 0.5, ch * 0.48); });
          hy.rotation.y = -Math.PI / 2; hy.position.set(xb + 1.3, H + 3.4, zc);
          P.wall.push(box(0.25, 3.4, bd * 0.8 + 0.2, 0x1d2f5a, xb + 1.6 - 0.02, H + 3.4, zc));
          const khl = (w) => board(w, 0.9, 512, (c, cw, ch) => { c.fillStyle = '#f3f0e6'; c.fillRect(0, 0, cw, ch); c.fillStyle = '#26323f'; c.fillRect(0, ch - 5, cw, 5); c.fillStyle = '#26323f'; c.font = `900 ${ch * 0.55}px "Helvetica Neue", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KHAI HOAN LAND', cw / 2, ch * 0.47); });
          const k1 = khl(8.5); k1.rotation.y = -Math.PI / 2; k1.position.set(xb - 0.62, H + 0.25, z0w + 6.5);
          const k2 = khl(8.0); k2.position.set(xb + 5.5, H + 0.25, z1w + 0.62);
          G.add(hy, k1, k2); }
      }
      // --- red cafe z 294..306: two floors in red, a big red ribbon bow on the roof, a dark gold-framed board, wide dark-wood windows, planters
      const cafeShrubs = [], cafeFlowers = [];
      { const z0w = 294, z1w = 306, d = 12, zc = (z0w + z1w) / 2, H = 7.2;
        P.wall.push(box(d, H, z1w - z0w, 0xc9302a, OX - d / 2, H / 2, zc), box(d + 0.5, 0.35, z1w - z0w + 0.5, 0xe8e0d0, OX - d / 2, H + 0.18, zc));
        P.dark.push(box(0.14, 2.6, z1w - z0w - 2, 0x2a1d17, OX + 0.06, 1.9, zc), box(0.14, 1.8, z1w - z0w - 2, 0x2a3a44, OX + 0.06, 5.4, zc));
        for (let z = z0w + 1; z <= z1w - 0.9; z += 2.5) P.trim.push(box(0.2, 5.8, 0.3, 0x7a1a16, OX + 0.15, 3.3, z));
        P.wall.push(box(0.3, 0.9, 6.4, 0x2a1d17, OX + 0.35, 3.8, zc), box(0.32, 0.12, 6.7, 0xd9b345, OX + 0.37, 4.3, zc), box(0.32, 0.12, 6.7, 0xd9b345, OX + 0.37, 3.3, zc));
        for (const sg of [-1, 1]) {                                                                                                           // the bow: two lens-shaped loops and two hanging tails
          P.wall.push(ball(1.0, 0xd02a22, OX - 4.5, H + 1.1, zc + sg * 1.9, 2, 0.45, 0.85, 1.9));
          P.trim.push(ball(0.7, 0xe6453c, OX - 4.5, H + 1.15, zc + sg * 1.9, 2, 0.3, 0.6, 1.5));
          P.wall.push(box(0.14, 2.4, 0.7, 0xc9302a, OX + 0.4, H - 1.3, zc + sg * 0.9, 0, 0, 0)); }
        P.wall.push(ball(0.85, 0xb52620, OX - 4.5, H + 1.0, zc, 2, 0.7, 0.8, 0.8));
        // planters on the pavement: a stone trough with a moulded rim and plinth, filled with a real leafy shrub and a pink flower clump
        for (const z of [z0w + 1.4, zc, z1w - 1.4]) {
          P.wall.push(box(1.5, 0.12, 1.5, 0x9d9484, OX + 1.5, 0.06, z), box(1.2, 0.62, 1.2, 0xd8cdb6, OX + 1.5, 0.43, z), box(1.4, 0.1, 1.4, 0xe9dfc9, OX + 1.5, 0.79, z), box(1.0, 0.04, 1.0, 0x4a3b2c, OX + 1.5, 0.83, z));
          cafeShrubs.push({ x: OX + 1.5, y: 0.82, z, s: 0.95, ry: z }, { x: OX + 1.5, y: 0.82, z: z + 0.15, s: 0.6, ry: z * 3 });
          cafeFlowers.push({ x: OX + 1.9, y: 0.82, z: z - 0.25, s: 0.7, ry: z });
        }
      }
      G.add(instances(shrub(61, [0x4a9a2a, 0x62ad34]), leafMaterial, cafeShrubs), instances(flowerClump(62, 0xe8559b), leafMaterial, cafeFlowers));
      G.add(plant(shadeTree(91, [0xd83a8c, 0xea62a8]), [{ x: FX - 3.2, y: 0.3, z: 299, ry: 1, s: 1.15 }]));      // the flowering bougainvillea tree in front of the cafe
      // --- the low yellow perimeter wall along the footway: dark brick plinth, white piers, framed panels with lotus and anchor roundels; gate gap in the middle
      { const wx = FX - 2.4, segs = [[216, GZ - 5], [GZ + 5, 276]];
        for (const [w0, w1] of segs) {
          const wl = w1 - w0, wc = (w0 + w1) / 2;
          P.wall.push(box(0.5, 2.5, wl, YEL, wx, 1.25, wc), box(0.62, 0.5, wl, 0x4a3f36, wx, 0.25, wc));
          P.trim.push(box(0.8, 0.22, wl + 0.2, CRM, wx, 2.62, wc));
          const n = Math.max(1, Math.round(wl / 5.6)), step = wl / n;
          for (let i = 0; i <= n; i++) { const z = w0 + i * step; P.trim.push(box(0.85, 3.1, 0.85, CRM, wx, 1.55, z), box(1.0, 0.25, 1.0, CRM, wx, 3.2, z)); }
          for (let i = 0; i < n; i++) { const z = w0 + (i + 0.5) * step;
            P.trim.push(box(0.06, 1.5, step - 1.4, CRM, wx + 0.28, 1.5, z)); P.wall.push(box(0.06, 1.34, step - 1.6, YEL, wx + 0.31, 1.5, z));
            P.trim.push(cyl(0.62, 0.62, 0.06, CRM, wx + 0.34, 1.5, z, 18, 0, Math.PI / 2));
            P.sill.push(cyl(0.38, 0.38, 0.06, i % 2 ? 0x2c2c2c : 0xd9728f, wx + 0.38, 1.5, z, 14, 0, Math.PI / 2)); }
        }
        // the gate: tall piers with white caps, a lintel carrying the red name board, green iron gates, a red and white barrier, bollards
        for (const z of [GZ - 4.2, GZ + 4.2]) { P.wall.push(box(1.5, 4.6, 1.5, YEL, wx, 2.3, z)); P.trim.push(box(1.9, 0.3, 1.9, CRM, wx, 4.75, z), box(1.7, 0.4, 1.7, CRM, wx, 0.2, z)); }
        P.wall.push(box(0.9, 1.0, 9.6, YEL, wx, 5.1, GZ), box(1.1, 0.25, 9.8, CRM, wx, 5.75, GZ), box(0.12, 1.1, 9.2, 0xa8262c, wx + 0.5, 5.1, GZ));
        P.dark.push(box(0.1, 2.7, 2.0, 0x1f5c3a, wx + 0.2, 1.4, GZ - 2.9), box(0.1, 2.7, 2.0, 0x1f5c3a, wx + 0.2, 1.4, GZ + 2.9));
        P.trim.push(box(0.1, 0.12, 5.6, 0xf2f2f2, wx + 0.8, 1.05, GZ), ...[0, 1, 2, 3, 4, 5].map((k) => box(0.12, 0.14, 0.5, 0xd13a30, wx + 0.82, 1.05, GZ - 2.6 + k * 1.05)));
        P.wall.push(box(0.4, 1.0, 0.4, 0xe9b58a, wx + 0.8, 0.5, GZ - 2.9));
        for (const z of [GZ - 2.2, GZ - 0.4, GZ + 1.4]) P.sill.push(cyl(0.06, 0.06, 1.0, 0xf2f2f2, wx + 1.6, 0.55, z, 6), ball(0.1, 0xd13a30, wx + 1.6, 1.1, z, 1));
        G.add(sign('DOANH TRẠI QUÂN ĐỘI NHÂN DÂN VIỆT NAM', 9, 0.9, 40, 0xf4ead0)); const gs = G.children.at(-1); gs.position.set(wx + 0.58, 5.1, GZ);
        // the guard booth south of the gate: pale-wood panel, big dark window, red pyramid roof
        P.wall.push(box(3.2, 2.9, 3.6, 0xe8bc5a, wx - 0.9, 1.45, GZ + 8.6), box(3.5, 0.3, 3.9, 0xdcd2b8, wx - 0.9, 3.0, GZ + 8.6));
        P.trim.push(cyl(0.3, 2.8, 1.2, 0xa8452f, wx - 0.9, 3.7, GZ + 8.6, 4, 0, 0, Math.PI / 4));
        P.dark.push(box(0.12, 1.5, 2.6, 0x2d3d48, wx + 0.8, 1.9, GZ + 8.6), box(0.2, 0.8, 3.5, 0xb59a6c, wx + 0.8, 0.5, GZ + 8.6));
        P.wall.push(box(1.2, 1.7, 0.9, 0xa9acaf, FX + 1.6, 0.85, GZ - 9.6));                                                               // grey utility cabinet
        P.sill.push(cyl(0.05, 0.05, 2.8, 0x2f6fb8, FX + 1.5, 1.4, GZ + 14, 6), cyl(0.05, 0.05, 2.8, 0x2f6fb8, FX + 1.5, 1.4, GZ + 16, 6));
        P.trim.push(box(0.1, 1.5, 2.2, 0x2f6fb8, FX + 1.5, 2.2, GZ + 15));                                                                // the blue bike-share board
      }
      // white building to the south of the museum: pale concrete bands with grey balcony rails
      const sz0 = 144, sz1 = 168, sx = FX - 8.5, sd = 18, sh = 22;
      P.wall.push(box(sd, sh, sz1 - sz0, 0xf1efe8, sx - sd / 2, sh / 2, (sz0 + sz1) / 2));
      for (let y = 3.2; y < sh; y += 3.2) { P.trim.push(box(0.9, 0.25, sz1 - sz0, 0xd9d6cc, sx + 0.3, y, (sz0 + sz1) / 2)); P.dark.push(box(0.12, 2.0, sz1 - sz0 - 3, 0x5f7f90, sx + 0.04, y + 1.4, (sz0 + sz1) / 2)); P.sill.push(box(0.1, 0.6, sz1 - sz0, 0x6b7075, sx + 0.9, y + 0.3, (sz0 + sz1) / 2)); }
      // vendors' umbrellas, a pink flower sculpture on a turf plinth, red patterned pavers at the corner
      [[0xd9899a, 181], [0xd8402e, 184], [0xcdb59a, 187]].forEach(([c, z]) => { P.sill.push(cyl(0.03, 0.03, 1.9, 0x8a8a8a, FX + 0.9, 1.0, z, 6)); P.trim.push(cyl(0.08, 1.15, 0.5, c, FX + 0.9, 2.1, z, 12)); });
      P.wall.push(box(1.3, 0.5, 1.3, 0x5a9a3c, FX + 1.2, 0.45, 160), box(0.5, 4.6, 0.25, 0xe7ebee, FX + 1.2, 2.8, 160), box(0.2, 4.4, 0.18, 0x3a62a8, FX + 1.22, 2.7, 160.2));
      [[3.9, 0.7], [4.7, -0.4], [5.4, 0.3]].forEach(([y, dz]) => P.trim.push(ball(0.38, 0xd8456f, FX + 1.2, y, 160 + dz, 1)));
      P.trim.push(box(4, 0.02, 12, 0xc27a72, FX + 2, 0.385, 200), box(0.5, 0.02, 12, 0xe0d4c6, FX + 3.6, 0.39, 200));
    }
    G.add(sign('TÔN ĐỨC THẮNG', 4.0, 0.6, 52, 0xf0e2c8)); const sb = G.children.at(-1); sb.position.set(FX - 2.93, 1.45, 205.8);
    G.add(sign('MUSEUM', 4.0, 0.5, 46, 0xf0e2c8)); const sc = G.children.at(-1); sc.position.set(FX - 2.93, 0.85, 205.8);
  }

  // the footway in front of the whole row, with a bus stop on the plaza between The Landmark and the museum
  P.wall.push(box(4.2, 0.36, 160, 0xcfc9bb, FX + 2, 0.19, 124), box(4.2, 0.36, 117.2, 0xcfc9bb, FX + 2, 0.19, 262.6));   // ends at the lot's kerb instead of running on over the road
  P.trim.push(box(4.2, 0.12, 1.6, 0x4d6f86, FX + 2.4, 2.7, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 1.7, 1.5, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 3.1, 1.5, 160));

  G.add(mesh(merge(P.wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.12)), mesh(merge(P.trim), std({ roughness: 0.8 })),
    mesh(merge(P.win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.5)), mesh(merge(P.sill), std({ roughness: 0.8 })), mesh(merge(P.dark), glassMaterial()));

  // shade trees and palms on the footway, king palms by the museum lawn
  const trees = [];
  for (let z = 56; z < 324; z += 13) trees.push({ x: FX + 3.3, y: 0.3, z: z + ((z * 7) % 5), ry: z, s: 0.95 + ((z * 3) % 4) * 0.06 });
  G.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees));
  G.add(plant(palm(5), [182, 191, 199].map((z, i) => ({ x: FX - 4.4, y: 0.12, z, ry: i * 2, s: 0.8 }))));

  // ---------- the river side: the platform on piles, with a band of trees on the bank ----------
  {
    const X0 = 23, X1 = 55, Z0 = 72, Z1 = 142, TOP = 0.45;          // a smaller wharf: 32 m out from the bank, 70 m along it
    const deck = [], pave = [], rail = [], piles = [], dark = [];
    deck.push(box(X1 - X0, 2.7, Z1 - Z0, 0xaeaca6, (X0 + X1) / 2, TOP - 1.35, (Z0 + Z1) / 2));
    pave.push(box(X1 - X0 - 1, 0.06, Z1 - Z0 - 1, 0xc9c5ba, (X0 + X1) / 2, TOP + 0.03, (Z0 + Z1) / 2));
    for (let z = Z0 + 6; z < Z1 - 2; z += 6) pave.push(box(X1 - X0 - 1, 0.04, 0.3, 0xa9a59a, (X0 + X1) / 2, TOP + 0.08, z));
    for (const [zc, w, d] of [[Z0 + 10, 10, 12], [Z0 + 57, 10, 14]]) pave.push(box(w, 0.07, d, 0xd8a173, X1 - 8, TOP + 0.1, zc));          // the orange paving patches
    dark.push(box(9, 0.08, 28, 0x3a3d40, X1 - 12, TOP + 0.1, Z0 + 34));                                                     // the big dark rectangle
    // a proper guard fence round all four edges: posts every 2 m, close balusters, a mid rail and a capped top rail
    const edge = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az) - Math.PI / 2, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (let t = 0; t <= L + 0.01; t += 2) rail.push(box(0.12, 1.15, 0.12, 0x3f4549, ax + (bx - ax) * t / L, TOP + 0.58, az + (bz - az) * t / L));
      for (let t = 0.5; t < L; t += 0.5) if (t % 2 > 0.01) rail.push(box(0.035, 0.95, 0.035, 0x6d757b, ax + (bx - ax) * t / L, TOP + 0.5, az + (bz - az) * t / L));
      rail.push(box(L, 0.07, 0.07, 0x8a9298, mx, TOP + 0.6, mz, ang + Math.PI / 2 * 0 , 0, 0), box(L, 0.1, 0.1, 0xb4bcc2, mx, TOP + 1.17, mz, ang + Math.PI / 2 * 0), box(L, 0.05, 0.05, 0x6d757b, mx, TOP + 0.12, mz, ang));
    };
    edge(X1 - 0.3, Z0, X1 - 0.3, Z1); edge(X0 + 0.3, Z0, X0 + 0.3, Z1); edge(X0, Z0 + 0.3, X1, Z0 + 0.3); edge(X0, Z1 - 0.3, X1, Z1 - 0.3);
    for (let x = X0 + 4; x < X1; x += 8) for (let z = Z0 + 4; z < Z1; z += 12) piles.push(cyl(0.4, 0.4, 3.4, 0x8f8c85, x, -2.0, z, 8));
    G.add(mesh(merge(deck), std({ roughness: 0.95 })), mesh(merge(pave), std({ roughness: 0.9 })), mesh(merge(dark), std({ roughness: 0.6 })), mesh(merge(rail), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(piles), std({ roughness: 0.95 })));
    const dk = [];
    for (let z = Z0 + 8; z < Z1 - 6; z += 18) dk.push({ x: X0 + 4, y: TOP, z, ry: z, s: 0.8 });
    G.add(plant(youngTree(35), dk));
    // dress the empty platform: planters of shrubs and flowers along both long sides, benches facing the water, lamps (glass house layering)
    const so = [], wood = [], post = [], lamp = [], green = [], reds = [], golds = [];
    for (let z = Z0 + 5; z < Z1 - 3; z += 8) {
      for (const x of [X0 + 1.6, X1 - 1.6]) {
        so.push(box(1.3, 0.55, 3.2, 0xd8d2c2, x, TOP + 0.33, z), box(1.1, 0.06, 3.0, 0x4a3626, x, TOP + 0.62, z));
        for (const dz of [-0.9, 0.9]) green.push({ x, y: TOP + 0.55, z: z + dz, ry: z + dz, s: 0.75 });
        for (let k = 0; k < 3; k++) (z % 16 < 8 ? reds : golds).push({ x, y: TOP + 0.6, z: z - 0.5 + k * 0.5, ry: k * 2 + z, s: 0.75 });
      }
      wood.push(box(0.55, 0.1, 2.2, 0x9a6a3c, X1 - 3.4, TOP + 0.55, z + 4), box(0.08, 0.5, 2.2, 0x9a6a3c, X1 - 3.7, TOP + 0.85, z + 4));
      for (const dz of [-0.9, 0.9]) post.push(box(0.5, 0.45, 0.1, 0x2b3033, X1 - 3.4, TOP + 0.3, z + 4 + dz));
    }
    for (let z = Z0 + 9; z < Z1 - 4; z += 16) for (const x of [X0 + 3, X1 - 2.8]) { post.push(cyl(0.06, 0.1, 4.4, 0x2b3033, x, TOP + 2.2, z, 8)); lamp.push(ball(0.22, 0xfff0d0, x, TOP + 4.55, z, 1)); }
    G.add(mesh(merge(so), std({ roughness: 0.8 })), mesh(merge(wood), std({ roughness: 0.7 })), mesh(merge(post), std({ roughness: 0.45, metalness: 0.5 })), mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffe2a8, 1.6)),
      instances(shrub(58, [0x2f6d24, 0x4f9430]), leafMaterial, green), instances(flowerClump(33, 0xe8506a), leafMaterial, reds, false), instances(flowerClump(34, 0xf2c230), leafMaterial, golds, false));
  }
  return G;
}
