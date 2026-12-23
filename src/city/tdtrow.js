// The Ton Duc Thang frontage south of Lotte Hotel, from the Google satellite view and Maps pins:
//   west side (city), going south: Every Half Coffee Roasters (a low cafe), the 4B office building with a motorbike-rescue shopfront,
//   The Landmark (5B, 16 floors, tiered tan block with dark window bands; Hyundai Merchant Marine has offices in it), a bus stop and
//   a plaza, then the Ton Duc Thang museum (a low modern white block with fins and a lawn);
//   east side (river): a long concrete riverside platform (the EDULaR / Bach Dang wharf deck) with orange paving patches, a dark
//   sunken rectangle, a rail, lamps and a band of trees on the bank.
// Local frame: origin on the road centre at world (-230, 139), +x toward the river, +z south along the road (bearing -0.253 rad).
import * as THREE from 'three';
import { box, cyl, ball, rod, paint, merge, mesh, canvasTexture, instances, festoon, v3 } from './kit.js';
import { glassMaterial } from './marina.js';
import { plant, shadeTree, palm, youngTree, shrub, flowerClump, climber, leafMaterial } from './plants.js';
import { glowAtNight } from './paint.js';
import { surfaced } from './textures.js';
import { lightPools } from './glow.js';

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
    const mid = (z0 + z1) / 2;
    // Recess the shop behind the stone piers, keeping the pavement clear.
    const front = (parts, x, y, offset, depth, height, width, color) =>
      parts.push(box(depth, height, width, color, FX + x, y, mid + offset));
    const stone = 0xc5a58e, bronze = 0x695247, ivory = 0xffebcb;
    front(P.wall, -8.5, 1.9, 0, 7, 3.8, d, stone);
    front(P.wall, -6, 6, 0, d, H - 3.8, d, stone);
    front(P.trim, -6, H, 0, d + 0.24, 0.18, d + 0.24, bronze);
    front(P.trim, -1, 3.78, 0, 2.16, 0.18, d, ivory);
    front(P.trim, -1, 0.17, 0, 2, 0.32, d, 0xbba997);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        front(P.wall, -0.98, 0.57 + i * 0.48, side * 5.45, 2.1, 0.473, 1.1, stone);
      front(P.trim, -1, 3.38, side * 5.45, 2.22, 0.14, 1.24, stone);
      front(P.trim, -1.8, 1.46, side * 0.14, 0.06, 0.54, 0.045, bronze);
    }
    // Shallow interior behind the glass. Keep the tower window shader off this shop.
    front(P.trim, -3.5, 0.18, 0, 3, 0.32, 12, 0xae9478);
    front(P.trim, -4.96, 1.98, 0, 0.1, 3.36, 12, 0x79503b);
    for (const side of [-1, 1])
      front(P.wall, -3.5, 2, side * 5.46, 3, 3.6, 1.08, stone);
    front(P.trim, -3.64, 0.82, 0, 0.74, 1, 6.6, 0xac7952);
    front(P.sill, -3.64, 1.34, 0, 0.88, 0.09, 6.74, ivory);
    for (const y of [1.65, 2.15]) {
      front(P.trim, -4.7, y, 0, 0.45, 0.05, 6.7, bronze);
      for (let i = -6; i <= 6; i++)
        front(P.trim, -4.63, y + 0.17, i * 0.46, 0.18, 0.29, 0.21, i % 3 ? ivory : 0xb36137);
    }
    for (const z of [-2.4, 0, 2.4]) {
      front(P.trim, -3.6, 3.26, z, 0.025, 1, 0.025, bronze);
      P.win.push(cyl(0.22, 0.38, 0.36, ivory, FX - 3.6, 2.6, mid + z, 16));
    }
    // Two small seating groups under the overhang, flanking the door.
    for (const side of [-1, 1]) {
      const z = mid + side * 3.18;
      P.sill.push(cyl(0.47, 0.47, 0.055, ivory, FX - 1, 1.09, z, 20),
        cyl(0.045, 0.045, 0.73, bronze, FX - 1, 0.7, z),
        cyl(0.25, 0.26, 0.04, bronze, FX - 1, 0.36, z, 16));
      for (const dir of [-1, 1]) {
        const seat = z + dir * 0.76;
        P.trim.push(cyl(0.24, 0.24, 0.06, 0xc99868, FX - 1, 0.8, seat, 16),
          box(0.45, 0.22, 0.05, 0xc99868, FX - 1, 1.13, seat + dir * 0.2));
        for (const dx of [-0.15, 0.15]) for (const dz of [-1, 1]) {
          const h = dz === dir ? 0.8 : 0.45;
          P.sill.push(box(0.035, h, 0.035, ivory, FX - 1 + dx, 0.33 + h / 2, seat + dz * 0.16));
        }
      }
    }
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.66),
      new THREE.MeshStandardMaterial({ color: 0x82a5b2, transparent: true, opacity: 0.16, depthWrite: false, roughness: 0.18 }));
    pane.rotation.y = Math.PI / 2;
    pane.position.set(FX - 1.95, 1.66, mid);
    G.add(pane);
    for (let i = -4; i <= 4; i++)
      front(P.trim, -1.87, 1.66, i * 1.22, 0.09, 2.68, 0.065, 0xc5afa0);
    front(P.sill, -1.86, 3.33, 0, 0.22, 0.72, 9.84, ivory);
    facade({ z0, z1, floors: 1, fl: 3.2, y0: 4.2, depth: d, pitch: 4.4, wh: 2.05, ww: 1.65 }, P);
    for (const z of [-2.2, 2.2]) {
      front(P.trim, 0.27, 5.8, z, 0.05, 0.045, 2, bronze);
      for (const side of [-1, 1])
        front(P.trim, 0.27, 5.3, z + side * 0.94, 0.04, 1, 0.04, bronze);
    }
    // Right-hand lightbox with round ends and a stacked wordmark.
    front(P.trim, 0.16, 3.94, -3.68, 0.2, 0.94, 1.52, bronze);
    for (const side of [-1, 1])
      P.trim.push(cyl(0.47, 0.47, 0.2, bronze, FX + 0.16, 3.94, mid - 3.68 + side * 0.76, 32, 0, Math.PI / 2));
    const logo = board(2.4, 0.88, 800, (ctx, w, h) => {
      ctx.fillStyle = '#ffebcb';
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, h / 2);
      ctx.fill();
      ctx.translate(144, -8);
      ctx.fillStyle = '#281d18';
      ctx.font = 'bold 111px Arial';
      ctx.fillText('EVERY', 50, 111);
      ctx.fillText('HALF', 50, 214);
      ctx.font = 'bold 36px Arial';
      ctx.fillText('COFFEE ROASTERS', 52, 265);
    });
    logo.material.transparent = true;
    logo.material.color.setScalar(0.48);
    logo.position.set(FX + 0.265, 3.94, mid - 3.68);
    G.add(logo);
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
    // the end wall toward Lotte: it was one blank grey sheet; floor bands and four window bays carry the front round the corner (a guess, the photos do not show it)
    for (let k = 0; k < NF; k++) {
      const y = y0 + fl * k + fl * 0.52; P.trim.push(box(d, 0.3, 0.3, 0xc4beb2, FX - d / 2, y - 1.75, z0 - 0.1));
      for (let j = 0; j < 4; j++) { const x = FX - 4.2 - j * 5.8; ((k * 7 + j * 5) % 9 < 4 ? P.win : P.dark).push(box(3.6, 1.9, 0.12, 0x4f9a98, x, y, z0 - 0.05)); P.sill.push(box(4, 0.18, 0.36, 0xd8d3c8, x, y - 1.05, z0 - 0.14)); for (const e of [-0.6, 0.6]) P.trim.push(box(0.08, 1.9, 0.18, 0xe4dfd4, x + e, y, z0 - 0.06)); }
    }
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
    // the sides and back carry the same frame (they showed as a plain blue-grey box from the street corners and the drone):
    // a slab edge on every floor round the whole block, a band of glass between, and piers at the corners and every ~8 m
    {
      const cx = FX - 1.8 - (d - 1.8) / 2, cw = d - 1.8, cl = L - 0.4, back = cx - cw / 2;
      for (let k = 0; k <= NF; k++) {
        const yb = y0 + fl * k;
        P.trim.push(box(cw + 0.5, 0.42, 0.5, 0xeeebe4, cx, yb, z0 + 0.2), box(cw + 0.5, 0.42, 0.5, 0xeeebe4, cx, yb, z1 - 0.2), box(0.5, 0.42, cl + 0.5, 0xeeebe4, back, yb, zc));
        if (k < NF) {
          const y = yb + fl * 0.5;
          P.win.push(box(cw - 2, fl - 0.9, 0.1, 0x9ec3d6, cx, y, z0 + 0.14), box(cw - 2, fl - 0.9, 0.1, 0x9ec3d6, cx, y, z1 - 0.14), box(0.1, fl - 0.9, cl - 2, 0x9ec3d6, back - 0.06, y, zc));
        }
      }
      const piers = Math.round(cw / 8), pb = Math.round(cl / 8);
      for (let j = 0; j <= piers; j++) { const x = back + j * cw / piers; P.trim.push(box(0.7, H - y0, 0.7, 0xf0ede6, x, y0 + (H - y0) / 2, z0 + 0.1), box(0.7, H - y0, 0.7, 0xf0ede6, x, y0 + (H - y0) / 2, z1 - 0.1)); }
      for (let j = 1; j < pb; j++) P.trim.push(box(0.7, H - y0, 0.7, 0xf0ede6, back - 0.1, y0 + (H - y0) / 2, z0 + 0.2 + j * cl / pb));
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
        P.win.push(box(0.14, 2.6, z1w - z0w - 2, 0x2a1d17, OX + 0.06, 1.9, zc), box(0.14, 1.8, z1w - z0w - 2, 0x2a3a44, OX + 0.06, 5.4, zc));
        for (let z = z0w + 1; z <= z1w - 0.9; z += 2.5) P.trim.push(box(0.2, 5.8, 0.3, 0x7a1a16, OX + 0.15, 3.3, z));
        P.wall.push(box(0.3, 0.9, 6.4, 0x2a1d17, OX + 0.35, 3.8, zc), box(0.32, 0.12, 6.7, 0xd9b345, OX + 0.37, 4.3, zc), box(0.32, 0.12, 6.7, 0xd9b345, OX + 0.37, 3.3, zc));
        // Carry the facade's timber framing and plinth around the exposed corner.
        P.trim.push(box(d, 0.38, 0.16, 0x77312a, OX - d / 2, 0.21, z1w + 0.07),
          box(d, 0.18, 0.24, 0x7a1a16, OX - d / 2, 3.8, z1w + 0.1));
        for (const dx of [1.65, 4.55, 7.45, 10.35]) {
          for (const [y, h] of [[1.92, 2.42], [5.4, 1.8]]) {
            P.trim.push(box(2.38, h + 0.2, 0.16, 0x572520, OX - dx, y, z1w + 0.06),
              box(0.075, h, 0.09, 0x633129, OX - dx, y, z1w + 0.2),
              box(2.48, 0.12, 0.32, 0xd7b991, OX - dx, y - h / 2, z1w + 0.14));
            P.win.push(box(2.16, h, 0.05, 0x33404a, OX - dx, y, z1w + 0.15));
          }
        }
        for (const sg of [-1, 1]) { // the bow: two lens-shaped loops and two hanging tails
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
  P.wall.push(box(4.2, 0.36, 160, 0xcfc9bb, FX + 2, 0.19, 124), box(4.2, 0.36, 90, 0xcfc9bb, FX + 2, 0.19, 249));
  // Ease down to the square's existing stone paving beside the red cafe.
  P.wall.push(box(4.2, 0.18, 6.02, 0xcfc9bb, FX + 2, 0.106, 297, 0, Math.atan(0.348 / 6)));
  P.trim.push(box(4.2, 0.12, 1.6, 0x4d6f86, FX + 2.4, 2.7, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 1.7, 1.5, 160), box(0.1, 2.6, 1.5, 0x9db6c4, FX + 3.1, 1.5, 160));

  G.add(mesh(merge(P.wall), glowAtNight(std({ roughness: 0.9 }), 0xff9a58, 0.12)), mesh(merge(P.trim), std({ roughness: 0.8 })),
    mesh(merge(P.win), glowAtNight(std({ roughness: 0.25, metalness: 0.2 }), 0xffd9a0, 0.5)), mesh(merge(P.sill), std({ roughness: 0.8 })), mesh(merge(P.dark), glassMaterial()));

  // shade trees and palms on the footway, king palms by the museum lawn
  const trees = [];
  for (let z = 56; z < 303; z += 13) trees.push({ x: FX + 3.3, y: 0.3, z: z + ((z * 7) % 5), ry: z, s: 0.95 + ((z * 3) % 4) * 0.06 });
  G.add(plant(shadeTree(83, [0x4a9a20, 0x5aa824]), trees));
  G.add(plant(palm(5), [182, 191, 199].map((z, i) => ({ x: FX - 4.4, y: 0.12, z, ry: i * 2, s: 0.8 }))));

  // ---------- the river side: the platform on piles, with a band of trees on the bank ----------
  {
    const X0 = 22.35, X1 = 55, Z0 = 72, Z1 = 142, TOP = 0.45;          // a smaller wharf: 32 m out from the bank, 70 m along it
    const deck = [], rail = [], piles = [], dark = [];
    const W = X1 - X0, L = Z1 - Z0, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2;
    const floor = TOP + 0.06;
    // A pale coping, recessed beam and exposed pile bays at the waterline.
    deck.push(box(W, 0.42, L, 0xc5bbaa, CX, TOP - 0.21, CZ),
      box(W - 0.36, 0.65, L - 0.36, 0x847e74, CX, TOP - 0.74, CZ));
    for (let z = Z0 + 2; z < Z1; z += 6) {
      deck.push(box(W - 0.48, 0.56, 0.84, 0x736e66, CX, TOP - 1.31, z));
      for (const x of [X0 + 1.5, CX, X1 - 1.5])
        piles.push(cyl(0.5, 0.54, 3.1, 0x68685f, x, -2.2, z, 12));
      dark.push(box(0.24, 1.88, 0.48, 0x383d3e, X1 + 0.04, -0.89, z));
    }
    // One continuous surface. The terracotta and slate fields are flush inlays.
    const lamps = [];
    for (let z = 81; z < Z1 - 4; z += 16)
      for (const x of [X0 + 3.1, X1 - 1.35]) lamps.push([x, z]);
    const paving = canvasTexture(1024, 2048, (ctx, w, h) => {
      ctx.scale(w / W, h / L);
      ctx.translate(-X0, -Z0);
      // Brick by brick on the same 0.44 x 0.22 m running bond the paver shader cuts (surfaced 'paver' below), so each brick keeps one
      // tone and the joints line up: warm pale grey with darker bricks mixed in, as on the real deck (Thanh Niên photos, Feb 2026).
      const field = (x, z, width, depth, colors) => {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, z, width, depth); ctx.clip();
        ctx.fillStyle = colors[0]; ctx.fillRect(x, z, width, depth);
        for (let r = Math.floor(z / 0.22); r * 0.22 < z + depth; r++) {
          const s = 0.5 * (r % 2);
          for (let k = Math.floor(x / 0.44) - 1; (k - s) * 0.44 < x + width; k++) {
            ctx.fillStyle = colors[1 + Math.floor(Math.abs(Math.sin(k * 12.9898 + r * 78.233) * 43758.5453)) % (colors.length - 1)];
            ctx.fillRect((k - s) * 0.44 + 0.008, r * 0.22 + 0.008, 0.424, 0.204);
          }
        }
        ctx.restore();
      };
      field(X0, Z0, W, L, ['#a39a8c', '#d8cfc0', '#cfc6b5', '#d2c9bc', '#d4cbba', '#d8cfc0', '#c2b9ab', '#bab2a5']);
      for (const [z, depth] of [[76, 12], [122, 14]]) {
        field(41, z, 9, depth, ['#96674e', '#d99a70', '#c98560', '#d79066', '#c47a55']);
      }
      field(38.5, 92, 9, 28, ['#414748', '#687275', '#616c70', '#657073', '#5a6467']);
      ctx.lineWidth = 0.1; ctx.strokeStyle = '#dfbd86';
      ctx.strokeRect(38.84, 92.34, 8.32, 27.32);
      // Three sweeping lines recall the river, set into the dark stone.
      for (let k = -1; k <= 1; k++) {
        const x = 43 + k * 0.59;
        ctx.beginPath(); ctx.moveTo(x, 94); ctx.bezierCurveTo(x - 6, 103, x + 6, 109, x, 118); ctx.stroke();
      }
      ctx.strokeStyle = '#978b7d'; ctx.lineWidth = 0.16;
      ctx.strokeRect(X0 + 0.52, Z0 + 0.52, W - 1.04, L - 1.04);
    }, { repeat: false });
    const pools = canvasTexture(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      ctx.scale(w / W, h / L); ctx.translate(-X0, -Z0);
      for (const [x, z] of lamps) {
        const glow = ctx.createRadialGradient(x, z, 0, x, z, 6.4);
        glow.addColorStop(0, '#fff'); glow.addColorStop(0.55, '#888'); glow.addColorStop(1, '#000');
        ctx.fillStyle = glow; ctx.fillRect(x - 6.5, z - 6.5, 13, 13);
      }
    }, { repeat: false });
    const slabs = new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2).translate(CX, floor, CZ);
    G.add(mesh(slabs, surfaced(glowAtNight(new THREE.MeshStandardMaterial({
      map: paving, roughness: 0.87, emissiveMap: pools,
    }), 0xffcd91, 0.42), 'paver'), false));
    // Rail posts share the same spacing at both corners.
    const edge = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az) - Math.PI / 2, mx = (ax + bx) / 2, mz = (az + bz) / 2;
      for (let t = 0; t <= L + 0.01; t += 2) rail.push(box(0.12, 1.15, 0.12, 0x3f4549, ax + (bx - ax) * t / L, TOP + 0.58, az + (bz - az) * t / L));
      for (let t = 0.5; t < L; t += 0.5) if (t % 2 > 0.01) rail.push(box(0.035, 0.95, 0.035, 0x6d757b, ax + (bx - ax) * t / L, TOP + 0.5, az + (bz - az) * t / L));
      rail.push(box(L, 0.07, 0.07, 0x8a9298, mx, TOP + 0.6, mz, ang), box(L, 0.1, 0.1, 0xb4bcc2, mx, TOP + 1.17, mz, ang), box(L, 0.05, 0.05, 0x6d757b, mx, TOP + 0.12, mz, ang));
    };
    edge(X1 - 0.3, Z0, X1 - 0.3, Z1); // The promenade already supplies the landward railing and entrance.
    edge(X0, Z0 + 0.3, X1, Z0 + 0.3); edge(X0, Z1 - 0.3, X1, Z1 - 0.3);
    G.add(mesh(merge(deck), std({ roughness: 0.95 })), mesh(merge(dark), std({ roughness: 0.6 })), mesh(merge(rail), std({ roughness: 0.4, metalness: 0.6 })), mesh(merge(piles), std({ roughness: 0.95 })));
    const dk = [];
    for (const z of [87, 103, 113, 133]) dk.push({ x: X0 + 4.4, y: floor, z, ry: z, s: 0.8 });
    G.add(plant(youngTree(35), dk));
    // dress the empty platform: planters of shrubs and flowers along both long sides, benches facing the water, lamps (glass house layering)
    const so = [], wood = [], post = [], lamp = [], green = [], reds = [], golds = [];
    const GATE = 120;      // the entrance axis from the riverside walk (the fence opening in riverwalk.js)
    for (let z = Z0 + 5; z < Z1 - 3; z += 8) {
      for (const x of [X0 + 1.6, X1 - 1.6]) {
        // the two landward planters next to the gate (z 117 and 125) stand evenly either side of it instead, both in red
        const gate = x < CX && Math.abs(z - GATE) < 6, zz = gate ? GATE + Math.sign(z - GATE) * 5.2 : z;
        so.push(box(1.3, 0.55, 3.2, 0xd8d2c2, x, TOP + 0.33, zz), box(1.1, 0.06, 3.0, 0x4a3626, x, TOP + 0.62, zz));
        // a pale coping lip round the rim, so the planter reads as a built trough and not a box
        for (const sx of [-1, 1]) so.push(box(0.16, 0.07, 3.32, 0xeee8da, x + sx * 0.63, TOP + 0.635, zz), box(1.42, 0.07, 0.16, 0xeee8da, x, TOP + 0.635, zz + sx * 1.58));
        for (const dz of [-0.9, 0.9]) green.push({ x, y: TOP + 0.55, z: zz + dz, ry: zz + dz, s: 0.75 });
        for (let k = 0; k < 3; k++) (gate || z % 16 < 8 ? reds : golds).push({ x, y: TOP + 0.6, z: zz - 0.5 + k * 0.5, ry: k * 2 + zz, s: 0.75 });
      }
    }
    // Raised tree beds leave the wharf entrance at z=120 unobstructed.
    const palms = [];
    for (const [x, z, rz] of [[33, 84, 5], [32, 105, 6.4], [33, 131, 4.8]]) {
      const oval = (rx, depth, height, y, color) => {
        const geo = cyl(1, 1, height, color, 0, 0, 0, 40);
        so.push(geo.scale(rx, 1, depth).translate(x, floor + y, z));
      };
      oval(3.1, rz, 0.38, 0.19, 0xb6a590);
      oval(3.24, rz + 0.14, 0.12, 0.44, 0xf2e3ca);
      oval(2.78, rz - 0.32, 0.05, 0.514, 0x598437);
      for (let i = 0; i < 30; i++) {
        const a = i * Math.PI / 15;
        (i % 10 < 6 ? golds : reds).push({ x: x + 2.33 * Math.cos(a), y: floor + 0.51,
          z: z + (rz - 0.79) * Math.sin(a), ry: a, s: 0.87 + 0.09 * Math.sin(7 * a) });
        if (i % 2 === 0) green.push({ x: x + 1.54 * Math.cos(a), y: floor + 0.47,
          z: z + (rz - 1.73) * Math.sin(a), ry: a, s: 1.16 });
      }
      palms.push({ x, y: floor + 0.5, z: z - 1.45, ry: z, s: 0.86 },
        { x: x + 0.42, y: floor + 0.5, z: z + 1.46, ry: z + 2.8, s: 0.66 });
    }
    G.add(plant(palm(76), palms));
    // Slatted timber seats, two steel frames and an open river view.
    for (let z = 81; z <= 137; z += 8) {
      const x = X1 - 3.5;
      for (let k = 0; k < 5; k++)
        wood.push(box(0.096, 0.065, 2.32, k % 2 ? 0xa66c3e : 0xb57946, x - 0.22 + k * 0.11, floor + 0.46, z));
      for (let k = 0; k < 3; k++)
        wood.push(box(0.06, 0.115, 2.32, 0xa6693a, x - 0.29 - k * 0.018, floor + 0.65 + k * 0.13, z));
      for (const dz of [-0.86, 0.86]) {
        post.push(box(0.55, 0.07, 0.08, 0x374342, x, floor + 0.4, z + dz),
          box(0.09, 0.39, 0.09, 0x374342, x + 0.18, floor + 0.195, z + dz),
          box(0.08, 0.96, 0.08, 0x374342, x - 0.26, floor + 0.48, z + dz, 0, 0, 0.15));
      }
    }
    for (const [x, z] of lamps) {
      const metal = 0x214b43;
      post.push(cyl(0.15, 0.24, 0.5, metal, x, floor + 0.25, z, 12),
        cyl(0.065, 0.11, 3.72, metal, x, floor + 2.34, z, 10),
        cyl(0.135, 0.16, 0.1, 0xbc965c, x, floor + 0.53, z, 12),
        box(0.095, 0.1, 1.25, metal, x, floor + 4.1, z));
      for (const dz of [-0.57, 0.57]) {
        post.push(cyl(0.06, 0.06, 0.36, metal, x, floor + 3.95, z + dz),
          cyl(0.1, 0.35, 0.25, metal, x, floor + 3.72, z + dz, 16),
          cyl(0.36, 0.36, 0.045, 0xb99050, x, floor + 3.59, z + dz, 16));
        lamp.push(ball(0.23, 0xfff2d5, x, floor + 3.52, z + dz, 1, 1, 0.78, 1));
      }
    }
    G.add(mesh(merge(so), std({ roughness: 0.8 })), mesh(merge(wood), std({ roughness: 0.7 })), mesh(merge(post), std({ roughness: 0.45, metalness: 0.5 })), mesh(merge(lamp), glowAtNight(std({ roughness: 0.4 }), 0xffe2a8, 0.82)),
      instances(shrub(58, [0x2f6d24, 0x4f9430]), leafMaterial, green), instances(flowerClump(33, 0xe8506a), leafMaterial, reds, false), instances(flowerClump(34, 0xf2c230), leafMaterial, golds, false));
    // beauty pass (2026-12-21, prettier than the real deck): warm string lights across the deck from each landward lamp to its river
    // twin, two frangipani in pale stone bowls on the terracotta fields (clear of the strings and the entrance at z 120), and brass
    // in-ground lights along the three river lines in the dark stone, which glow at night. All three are added, not on Street View.
    const cables = [], beads = [], dots = [], bowls = [], frang = [], cream = [];
    for (const z of [81, 97, 113, 129]) festoon(cables, beads, v3(X0 + 3.1, floor + 3.25, z), v3(X1 - 1.35, floor + 3.25, z), 0.9, 0.75);
    for (const z of [84.5, 133]) {
      bowls.push(cyl(1.3, 1.02, 0.7, 0xdcd5c6, 45.5, floor + 0.35, z, 32), cyl(1.36, 1.36, 0.08, 0xeee7d8, 45.5, floor + 0.7, z, 32), cyl(1.2, 1.2, 0.05, 0x4a3b2c, 45.5, floor + 0.72, z, 28));
      frang.push({ x: 45.5, y: floor + 0.72, z, s: 0.55, ry: z });
      for (let i = 0; i < 6; i++) cream.push({ x: 45.5 + Math.cos(i * 1.05) * 0.85, y: floor + 0.72, z: z + Math.sin(i * 1.05) * 0.85, s: 0.75, ry: i });
    }
    for (let k = -1; k <= 1; k++) {
      const x = 43 + k * 0.59, P = [[x, 94], [x - 6, 103], [x + 6, 109], [x, 118]];
      for (let t = 0.02; t < 1; t += 0.036) {
        const u = 1 - t, px = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
        const pz = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
        dots.push(cyl(0.055, 0.055, 0.02, 0xd8b878, px, floor + 0.01, pz, 8));
      }
    }
    // ---------- the wharf gate (beauty pass 2026-12-21, prettier than real) ----------
    // Where the riverside walk meets the deck (axis z 120): a short paved ramp with pale granite kerbs up from the walk, two pale granite
    // planter piers where the fence stops, a round-topped steel arch between them grown over with magenta bougainvillea (Saigon gate arches,
    // photos on Hoa Giấy Đẹp, Hata Landscape and afamily), fairy lights wound through it, a lantern under the crown, white flower beds on the
    // verge, and a terracotta herringbone runner with granite edges leading in. The arch, piers, beds, lights and runner are added (not on
    // the real wharf B); the grey brick pavers and the terracotta follow the Thanh Niên photos (Feb 2026).
    {
      const FXL = 22.77, WALK = 19.92, H0 = 0.342, SP = 1.85, SPRING = 1.55, RW = 2.8, GOLD = 0xb99050, IRON = 0x1f2a26, GRANITE = 0xe6e0d4;
      const stone = [], metal = [], glow = [], shrubs = [], whites = [], magentas = [], twinkle = [];
      // the ramp from the walk (0.34 m) up to the deck paving (0.51 m), paved like the deck, with a pale granite kerb along each side
      const rl = X0 + 0.01 - WALK, rise = floor - H0, slope = Math.atan2(rise, rl), rc = (WALK + X0 + 0.01) / 2, ry = (H0 + floor) / 2;
      const ramp = box(Math.hypot(rl, rise), 0.16, RW, 0xd2c9bc, rc, ry - 0.08, GATE, 0, 0, slope);
      for (const s of [-1, 1]) stone.push(box(Math.hypot(rl, rise) + 0.04, 0.2, 0.16, GRANITE, rc, ry - 0.07, GATE + s * (RW / 2 + 0.08), 0, 0, slope));
      // the planter piers: a dark plinth, pale granite body with a reveal line, a coping ring, soil, and magenta and white flowers on top
      for (const s of [-1, 1]) {
        const zc = GATE + s * SP;
        stone.push(box(0.96, 0.14, 0.96, 0x8f897d, FXL, 0.37, zc), box(0.9, 0.8, 0.9, 0xd9d2c4, FXL, 0.72, zc), box(0.92, 0.03, 0.92, 0xc2b9ab, FXL, 0.98, zc),
          box(0.76, 0.05, 0.76, 0x4a3b2c, FXL, 1.12, zc));
        for (const t of [-1, 1]) stone.push(box(1.04, 0.08, 0.16, 0xeee8dc, FXL, 1.16, zc + t * 0.44), box(0.16, 0.08, 0.72, 0xeee8dc, FXL + t * 0.44, 1.16, zc));
        magentas.push({ x: FXL - 0.2, y: 1.14, z: zc - s * 0.2, s: 0.8, ry: zc }, { x: FXL + 0.22, y: 1.14, z: zc + s * 0.18, s: 0.7, ry: zc * 2 });
        whites.push({ x: FXL + 0.2, y: 1.14, z: zc - s * 0.24, s: 0.6, ry: zc * 3 });
        // the verge bed beside each pier: granite edging, dark soil, a low row of shrubs against the fence and a drift of white flowers
        const b0 = GATE + s * (RW / 2 + 0.16), b1 = GATE + s * 5.2, bc = (b0 + b1) / 2, bl = Math.abs(b1 - b0);
        stone.push(box(2.2, 0.1, bl, 0x5a4634, 21.25, 0.33, bc), box(0.12, 0.16, bl + 0.12, GRANITE, 20.09, 0.36, bc), box(2.3, 0.16, 0.12, GRANITE, 21.2, 0.36, b1));
        for (let k = 0; k < 4; k++) shrubs.push({ x: 21.95, y: 0.36, z: GATE + s * (2.75 + k * 0.78), s: 0.72 + (k % 2) * 0.1, ry: k * 2.1 + s });
        for (let k = 0; k < 4; k++) shrubs.push({ x: 20.4 + k * 0.55, y: 0.36, z: GATE + s * (1.82 + (k % 2) * 0.08), s: 0.42 + (k % 2) * 0.05, ry: k * 1.3 + s });   // low green along the ramp kerb
        for (let k = 0; k < 14; k++) whites.push({ x: 20.45 + (k % 3) * 0.48 + ((k * 7) % 5) * 0.04, y: 0.36, z: GATE + s * (1.95 + Math.floor(k / 3) * 0.7 + (k % 3) * 0.2), s: 0.78 + (k % 4) * 0.06, ry: k * 1.7 });
      }
      // the arch: two round-topped steel hoops 0.4 m apart, legs set in the piers, tied by short rungs
      const arch = (x) => {
        const pts = [v3(x, 1.0, GATE - SP), v3(x, 1.45, GATE - SP)];
        for (let k = 0; k <= 16; k++) { const a = Math.PI - (k / 16) * Math.PI; pts.push(v3(x, SPRING + SP * Math.sin(a), GATE + SP * Math.cos(a))); }
        pts.push(v3(x, 1.45, GATE + SP), v3(x, 1.0, GATE + SP));
        return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      };
      for (const x of [FXL - 0.2, FXL + 0.2]) metal.push(paint(new THREE.TubeGeometry(arch(x), 120, 0.024, 6), IRON));
      const mid = arch(FXL), alen = mid.getLength();
      for (let t = 0.03; t < 0.98; t += 0.4 / alen) { const p = mid.getPointAt(t); metal.push(rod(v3(FXL - 0.2, p.y, p.z), v3(FXL + 0.2, p.y, p.z), 0.013, 0.013, IRON, 5)); }
      // fairy lights wound through the bougainvillea, front and back of the arch in turn
      for (let i = 0, t = 0.06; t < 0.95; t += 0.22 / alen, i++) { const p = mid.getPointAt(t); twinkle.push({ x: FXL + (i % 2 ? 0.26 : -0.26), y: p.y + 0.06, z: p.z }); }
      // a lantern hanging under the crown: chain, iron cap with a brass band, a warm glass globe and a finial
      const cy = SPRING + SP;
      metal.push(rod(v3(FXL, cy, GATE), v3(FXL, cy - 0.36, GATE), 0.008, 0.008, IRON, 4), cyl(0.05, 0.15, 0.1, IRON, FXL, cy - 0.41, GATE, 12),
        cyl(0.155, 0.155, 0.025, GOLD, FXL, cy - 0.47, GATE, 14), cyl(0.04, 0.012, 0.09, IRON, FXL, cy - 0.83, GATE, 8));
      glow.push(ball(0.15, 0xfff2d5, FXL, cy - 0.63, GATE, 2, 1, 1.12, 1));
      // the bougainvillea: grown along the middle of the arch from both piers, magenta with some white and pale pink
      const vine = [v3(FXL, 1.12, GATE - SP), v3(FXL, 1.5, GATE - SP)];
      for (let k = 0; k <= 12; k++) { const a = Math.PI - (k / 12) * Math.PI; vine.push(v3(FXL, SPRING + SP * Math.sin(a), GATE + SP * Math.cos(a))); }
      vine.push(v3(FXL, 1.5, GATE + SP), v3(FXL, 1.12, GATE + SP));
      G.add(plant(climber(vine, 641, [0x2f6d24, 0x3a7a28, 0x46852a], [0xd0287a, 0xd0287a, 0xe0409a, 0xc41e6e, 0xf7eef2, 0xf2a6c8]), [{ x: 0, y: 0, z: 0 }], false));
      // the runner: terracotta herringbone (the real deck's red brick, laid at 45 degrees) between two granite strips, ending in a granite band
      const RX1 = 37.8, rx0 = X0 + 0.01, rx1 = RX1 - 0.3;
      for (const s of [-1, 1]) stone.push(box(RX1 - rx0, 0.03, 0.14, GRANITE, (rx0 + RX1) / 2, floor + 0.005, GATE + s * (RW / 2 - 0.07)));
      stone.push(box(0.3, 0.03, RW, GRANITE, RX1 - 0.15, floor + 0.005, GATE));
      const herring = canvasTexture(256, 256, (c, w) => {
        const u = w / 8;   // one brick width (0.1 m); the bond repeats every 8 x 8 widths, so the tile wraps without a seam
        const tones = ['#c9774f', '#d28a5f', '#bf6c47', '#d9966a', '#c27d58', '#b5653f', '#cf8257'];
        c.fillStyle = '#9a6a52'; c.fillRect(0, 0, w, w);
        for (let a = -8; a <= 16; a++) for (let b = -6; b <= 8; b++) {
          const ox = a + 2 * b, oy = a - 2 * b, key = (((ox % 8) + 8) % 8) * 8 + (((oy % 8) + 8) % 8);
          [[ox, oy, 2, 1], [ox, oy + 1, 1, 2]].forEach(([x, y, bw, bh], j) => {
            c.fillStyle = tones[(key * 5 + j * 3 + ((key * key) % 7)) % tones.length];
            c.fillRect(x * u + 1, y * u + 1, bw * u - 2, bh * u - 2);
          });
        }
      });
      const rg = new THREE.PlaneGeometry(rx1 - rx0, RW - 0.28).rotateX(-Math.PI / 2).translate((rx0 + rx1) / 2, floor + 0.006, GATE);
      const ruv = rg.attributes.uv, rpos = rg.attributes.position, c45 = Math.SQRT1_2;
      for (let i = 0; i < ruv.count; i++) { const x = rpos.getX(i), z = rpos.getZ(i); ruv.setXY(i, (x + z) * c45 / 0.8, (z - x) * c45 / 0.8); }
      G.add(mesh(rg, new THREE.MeshStandardMaterial({ map: herring, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), false));
      G.add(mesh(ramp, surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 }), 'paver')), mesh(merge(stone)),
        mesh(merge(metal), std({ roughness: 0.45, metalness: 0.55 })), mesh(merge(glow), glowAtNight(std({ roughness: 0.3 }), 0xffd08a, 1.4), false),
        instances(new THREE.IcosahedronGeometry(0.028, 1), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d2, roughness: 0.35 }), 0xffc777, 1.8), twinkle, false),
        instances(shrub(642, [0x2f6d24, 0x3f8a2a]), leafMaterial, shrubs), instances(flowerClump(643, 0xf1e6d2), leafMaterial, whites, false),
        instances(flowerClump(644, 0xd0287a), leafMaterial, magentas, false),
        lightPools([{ x: FXL + 0.6, y: floor + 0.02, z: GATE, r: 5.5, hy: cy - 0.6, halo: 0 }], { power: 0.4, color: 0xffd9a0, falloff: 1.5 }));
    }
    G.add(mesh(merge(cables), undefined, false), mesh(merge(bowls), std({ roughness: 0.8 })),
      instances(new THREE.IcosahedronGeometry(0.055, 1), glowAtNight(new THREE.MeshStandardMaterial({ color: 0xfff1d2, roughness: 0.35 }), 0xffc777, 1.6), beads, false),
      mesh(merge(dots), glowAtNight(std({ roughness: 0.4, metalness: 0.4 }), 0xffd28a, 1.2), false),
      plant(shadeTree(614, [0x5a9a28, 0x76aa2c], [0xfff4e2, 0xf6cf5e]), frang, false), instances(flowerClump(623, 0xfaf3e6), leafMaterial, cream));
  }
  return G;
}
